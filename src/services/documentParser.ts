import JSZip from 'jszip';
import mammoth from 'mammoth';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type {
  ParsedDocumentResult,
  ParsedDocumentSection,
  SupportedDocFormat,
} from '../types';
import { logger } from './logger';

export const MAX_DOCUMENT_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export type DocumentErrorCode =
  | 'NO_FILE'
  | 'EMPTY_FILE'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FORMAT'
  | 'CORRUPT_OR_EMPTY_CONTENT';

export class DocumentParseError extends Error {
  public readonly code: DocumentErrorCode;

  constructor(code: DocumentErrorCode, message: string) {
    super(message);
    this.name = 'DocumentParseError';
    this.code = code;
  }
}

const EXTENSION_MAP: Record<string, SupportedDocFormat> = {
  pdf: 'pdf',
  docx: 'docx',
  pptx: 'pptx',
  txt: 'txt',
  md: 'md',
  markdown: 'md',
  csv: 'csv',
  json: 'json',
};

/**
 * Validates and extracts structured text and logical sections from uploaded
 * PDF, Word (.docx), PowerPoint (.pptx), Markdown, CSV, JSON, and plain text files.
 */
export class DocumentParserService {
  public getSupportedFormatsLabel(): string {
    return '.pdf, .docx, .pptx, .txt, .md, .csv, .json';
  }

  public detectFormat(fileName: string, mimeType = ''): SupportedDocFormat | null {
    const ext = fileName.split('.').pop()?.toLowerCase().trim() || '';
    if (ext && EXTENSION_MAP[ext]) {
      return EXTENSION_MAP[ext];
    }

    const mime = mimeType.toLowerCase();
    if (mime === 'application/pdf') return 'pdf';
    if (mime.includes('wordprocessingml')) return 'docx';
    if (mime.includes('presentationml')) return 'pptx';
    if (mime === 'text/markdown') return 'md';
    if (mime === 'text/csv') return 'csv';
    if (mime === 'application/json') return 'json';
    if (mime === 'text/plain') return 'txt';

    return null;
  }

  public async parseFile(file: File | null | undefined): Promise<ParsedDocumentResult> {
    if (!file) {
      throw new DocumentParseError('NO_FILE', 'No file was provided for upload.');
    }

    if (file.size <= 0) {
      throw new DocumentParseError(
        'EMPTY_FILE',
        `File "${file.name}" is empty (0 bytes). Please upload a file containing text or slides.`
      );
    }

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      throw new DocumentParseError(
        'FILE_TOO_LARGE',
        `File "${file.name}" exceeds the 15 MB upload limit.`
      );
    }

    const format = this.detectFormat(file.name, file.type);
    if (!format) {
      throw new DocumentParseError(
        'UNSUPPORTED_FORMAT',
        `Unsupported format for "${file.name}". Supported files: ${this.getSupportedFormatsLabel()}`
      );
    }

    const buffer = await this.readAsArrayBuffer(file);
    return this.parseArrayBuffer(file.name, format, buffer);
  }

  public async parseArrayBuffer(
    fileName: string,
    format: SupportedDocFormat,
    buffer: ArrayBuffer
  ): Promise<ParsedDocumentResult> {
    if (!buffer || buffer.byteLength <= 0) {
      throw new DocumentParseError('EMPTY_FILE', `File "${fileName}" has no readable bytes.`);
    }

    let sections: ParsedDocumentSection[] = [];
    let pageCount = 1;

    try {
      if (format === 'pdf') {
        const pdfParsed = await this.parsePdf(buffer);
        sections = pdfParsed.sections;
        pageCount = pdfParsed.pageCount;
      } else if (format === 'docx') {
        sections = await this.parseDocx(buffer);
        pageCount = Math.max(1, sections.length);
      } else if (format === 'pptx') {
        sections = await this.parsePptx(buffer);
        pageCount = Math.max(1, sections.length);
      } else {
        const rawText = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
        sections = this.parseTextFormat(rawText, format, fileName);
        pageCount = Math.max(1, sections.length);
      }
    } catch (err) {
      if (err instanceof DocumentParseError) throw err;
      logger.error('DocumentParser', `Failed parsing ${format.toUpperCase()} "${fileName}"`, err);
      throw new DocumentParseError(
        'CORRUPT_OR_EMPTY_CONTENT',
        `Could not read "${fileName}" as a valid ${format.toUpperCase()} document.`
      );
    }

    const cleanSections = sections
      .map((s) => ({
        ...s,
        content: s.content.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
      }))
      .filter((s) => s.content.length > 0);

    const combinedText = cleanSections
      .map((s) => (s.title && !s.content.startsWith('#') ? `## ${s.title}\n${s.content}` : s.content))
      .join('\n\n')
      .trim();
    const wordCount = combinedText ? combinedText.split(/\s+/).filter(Boolean).length : 0;

    if (!combinedText || wordCount < 2) {
      throw new DocumentParseError(
        'CORRUPT_OR_EMPTY_CONTENT',
        `No readable text could be extracted from "${fileName}". If it is a scanned image PDF, please upload a text-based PDF, DOCX, PPTX, or TXT file.`
      );
    }

    logger.info('DocumentParser', `Parsed ${format.toUpperCase()} "${fileName}"`, {
      sections: cleanSections.length,
      pageCount,
      wordCount,
    });

    return {
      fileName,
      format,
      fileSizeBytes: buffer.byteLength,
      text: combinedText,
      sections: cleanSections,
      pageCount,
      wordCount,
    };
  }

  private async readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
    if (typeof file.arrayBuffer === 'function') {
      return file.arrayBuffer();
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });
  }

  private async parsePdf(
    buffer: ArrayBuffer
  ): Promise<{ sections: ParsedDocumentSection[]; pageCount: number }> {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    if (typeof Worker !== 'undefined') {
      pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    }

    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
    });
    const pdf = await loadingTask.promise;
    const sections: ParsedDocumentSection[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = (textContent.items as Array<{ str?: string }>)
        .map((item) => item.str || '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (pageText) {
        sections.push({
          title: `Page ${pageNum}`,
          indexLabel: `Page ${pageNum}`,
          content: pageText,
        });
      }
    }

    return { sections, pageCount: pdf.numPages };
  }

  private async parseDocx(buffer: ArrayBuffer): Promise<ParsedDocumentSection[]> {
    let rawText = '';

    try {
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      rawText = (result?.value || '').trim();
    } catch {
      // Fall back to direct OOXML extraction below
    }

    if (!rawText) {
      const zip = await JSZip.loadAsync(buffer);
      const docXmlFile = zip.file('word/document.xml');
      if (!docXmlFile) {
        throw new DocumentParseError(
          'CORRUPT_OR_EMPTY_CONTENT',
          'Invalid DOCX archive: missing word/document.xml.'
        );
      }
      const xml = await docXmlFile.async('string');
      rawText = this.extractXmlParagraphs(xml, 'w:p', 'w:t');
    }

    return this.splitParagraphBlocks(rawText, 'Section');
  }

  private async parsePptx(buffer: ArrayBuffer): Promise<ParsedDocumentSection[]> {
    const zip = await JSZip.loadAsync(buffer);
    const slideEntries: { index: number; path: string }[] = [];

    zip.forEach((relativePath) => {
      const match = relativePath.match(/^ppt\/slides\/slide(\d+)\.xml$/i);
      if (match) {
        slideEntries.push({
          index: parseInt(match[1], 10),
          path: relativePath,
        });
      }
    });

    if (slideEntries.length === 0) {
      throw new DocumentParseError(
        'CORRUPT_OR_EMPTY_CONTENT',
        'Invalid PPTX archive: no slides found.'
      );
    }

    slideEntries.sort((a, b) => a.index - b.index);
    const sections: ParsedDocumentSection[] = [];

    for (const entry of slideEntries) {
      const file = zip.file(entry.path);
      if (!file) continue;
      const xml = await file.async('string');
      const slideText = this.extractXmlParagraphs(xml, 'a:p', 'a:t');
      if (slideText.trim()) {
        const lines = slideText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        const heading = lines[0] ? `${lines[0]} (Slide ${entry.index})` : `Slide ${entry.index}`;
        const body = lines.length > 1 ? lines.slice(1).join('\n') : slideText;
        sections.push({
          title: heading,
          indexLabel: `Slide ${entry.index}`,
          content: body,
        });
      }
    }

    return sections;
  }

  private extractXmlParagraphs(xml: string, paragraphTag: string, textTag: string): string {
    const pRegex = new RegExp(`<${paragraphTag}\\b[^>]*>([\\s\\S]*?)<\\/${paragraphTag}>`, 'gi');
    const tRegex = new RegExp(`<${textTag}\\b[^>]*>([\\s\\S]*?)<\\/${textTag}>`, 'gi');
    const paragraphs: string[] = [];

    let pMatch: RegExpExecArray | null;
    while ((pMatch = pRegex.exec(xml)) !== null) {
      const inner = pMatch[1];
      const runs: string[] = [];
      let tMatch: RegExpExecArray | null;
      while ((tMatch = tRegex.exec(inner)) !== null) {
        const decoded = tMatch[1]
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");
        if (decoded) runs.push(decoded);
      }
      const line = runs.join('').replace(/\s+/g, ' ').trim();
      if (line) paragraphs.push(line);
    }

    if (paragraphs.length > 0) {
      return paragraphs.join('\n');
    }

    // Fallback: grab any text tags directly
    const directRuns: string[] = [];
    let dMatch: RegExpExecArray | null;
    while ((dMatch = tRegex.exec(xml)) !== null) {
      if (dMatch[1].trim()) directRuns.push(dMatch[1].trim());
    }
    return directRuns.join(' ');
  }

  private parseTextFormat(
    rawText: string,
    format: SupportedDocFormat,
    fileName: string
  ): ParsedDocumentSection[] {
    const trimmed = rawText.trim();
    if (!trimmed) return [];

    if (format === 'json') {
      const parsed = JSON.parse(trimmed);
      const summaryLines = this.flattenJsonToStatements(parsed);
      return [
        {
          title: fileName.replace(/\.[^.]+$/, ''),
          indexLabel: 'JSON Structure',
          content: summaryLines.join('. '),
        },
      ];
    }

    if (format === 'csv') {
      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) return [];
      const headers = lines[0].split(',').map((h) => h.trim());
      const rows = lines.slice(1, 30).map((row, idx) => {
        const cols = row.split(',').map((c) => c.trim());
        const pairs = headers
          .map((h, i) => (cols[i] ? `${h} is ${cols[i]}` : ''))
          .filter(Boolean);
        return `Record ${idx + 1} includes ${pairs.join(', ')}.`;
      });
      return [
        {
          title: `${fileName.replace(/\.[^.]+$/, '')} Columns`,
          indexLabel: 'CSV Table',
          content: `Dataset includes ${headers.join(', ')}.\n${rows.join('\n')}`,
        },
      ];
    }

    // Markdown or TXT with heading detection
    const lines = trimmed.split(/\r?\n/);
    const sections: ParsedDocumentSection[] = [];
    let currentTitle = fileName.replace(/\.[^.]+$/, '');
    let bufferLines: string[] = [];

    const flush = () => {
      const content = bufferLines.join('\n').trim();
      if (content) {
        sections.push({
          title: currentTitle,
          indexLabel: `Section ${sections.length + 1}`,
          content,
        });
      }
      bufferLines = [];
    };

    for (const line of lines) {
      const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
      if (headingMatch) {
        flush();
        currentTitle = headingMatch[1].trim();
      } else {
        bufferLines.push(line);
      }
    }
    flush();

    return sections.length > 0 ? sections : this.splitParagraphBlocks(trimmed, 'Section');
  }

  private splitParagraphBlocks(text: string, labelPrefix: string): ParsedDocumentSection[] {
    const blocks = text
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    if (blocks.length <= 1) {
      return [
        {
          title: `${labelPrefix} 1`,
          indexLabel: `${labelPrefix} 1`,
          content: text,
        },
      ];
    }

    const grouped: ParsedDocumentSection[] = [];
    let acc = '';
    for (const block of blocks) {
      if ((acc + '\n' + block).length > 900 && acc) {
        grouped.push({
          title: `${labelPrefix} ${grouped.length + 1}`,
          indexLabel: `${labelPrefix} ${grouped.length + 1}`,
          content: acc.trim(),
        });
        acc = block;
      } else {
        acc = acc ? `${acc}\n${block}` : block;
      }
    }
    if (acc.trim()) {
      grouped.push({
        title: `${labelPrefix} ${grouped.length + 1}`,
        indexLabel: `${labelPrefix} ${grouped.length + 1}`,
        content: acc.trim(),
      });
    }
    return grouped;
  }

  private flattenJsonToStatements(val: unknown, prefix = 'Root'): string[] {
    if (val === null || val === undefined) return [];
    if (Array.isArray(val)) {
      return val.slice(0, 12).flatMap((item, i) =>
        typeof item === 'object'
          ? this.flattenJsonToStatements(item, `${prefix} Item ${i + 1}`)
          : [`${prefix} includes ${String(item)}`]
      );
    }
    if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>);
      const keys = entries.map(([k]) => k).slice(0, 8);
      const out: string[] = keys.length ? [`${prefix} comprises ${keys.join(', ')}`] : [];
      entries.slice(0, 8).forEach(([k, v]) => {
        if (typeof v === 'object' && v !== null) {
          out.push(...this.flattenJsonToStatements(v, k));
        } else if (v !== undefined && v !== null && String(v).trim()) {
          out.push(`${k} is ${String(v)}`);
        }
      });
      return out;
    }
    return [`${prefix} is ${String(val)}`];
  }
}

export const documentParser = new DocumentParserService();
