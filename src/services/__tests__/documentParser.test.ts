import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import {
  documentParser,
  DocumentParseError,
  MAX_DOCUMENT_SIZE_BYTES,
} from '../documentParser';

async function buildMockDocxBuffer(paragraphs: string[]): Promise<ArrayBuffer> {
  const zip = new JSZip();
  const body = paragraphs
    .map((p) => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`)
    .join('');
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
     <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
       <w:body>${body}</w:body>
     </w:document>`
  );
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
     <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
       <Default Extension="xml" ContentType="application/xml"/>
     </Types>`
  );
  return zip.generateAsync({ type: 'arraybuffer' });
}

async function buildMockPptxBuffer(slides: string[][]): Promise<ArrayBuffer> {
  const zip = new JSZip();
  slides.forEach((lines, idx) => {
    const pXml = lines
      .map((line) => `<a:p><a:r><a:t>${line}</a:t></a:r></a:p>`)
      .join('');
    zip.file(
      `ppt/slides/slide${idx + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
       <p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
         <p:cSld><p:spTree><p:sp><p:txBody>${pXml}</p:txBody></p:sp></p:spTree></p:cSld>
       </p:sld>`
    );
  });
  return zip.generateAsync({ type: 'arraybuffer' });
}

function buildMinimalPdfBuffer(textContent: string): ArrayBuffer {
  const escaped = textContent.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const streamBody = `BT\n/F1 14 Tf\n72 720 Td\n(${escaped}) Tj\nET`;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${offsets[i].toString().padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const bytes = new TextEncoder().encode(pdf);
  return bytes.buffer;
}

describe('DocumentParserService (Positive & Negative Testing)', () => {
  describe('Positive Parsing Flows', () => {
    it('parses Markdown files into structured heading sections', async () => {
      const md = '# Neural Networks\nNeural networks learn patterns from examples.\n\n## Layers\nInput layers feed hidden layers.';
      const buf = new TextEncoder().encode(md).buffer;
      const res = await documentParser.parseArrayBuffer('ai-notes.md', 'md', buf);

      expect(res.format).toBe('md');
      expect(res.sections.length).toBeGreaterThanOrEqual(2);
      expect(res.sections[0].title).toBe('Neural Networks');
      expect(res.wordCount).toBeGreaterThan(8);
    });

    it('parses CSV and JSON documents into conceptual statements', async () => {
      const csvBuf = new TextEncoder().encode('Engine,Latency\nPersonalLLM,12ms\nCloudGemini,420ms').buffer;
      const csvRes = await documentParser.parseArrayBuffer('metrics.csv', 'csv', csvBuf);
      expect(csvRes.text).toContain('PersonalLLM');

      const jsonBuf = new TextEncoder().encode(JSON.stringify({ Architecture: { Components: ['Parser', 'RAG', 'Graph'] } })).buffer;
      const jsonRes = await documentParser.parseArrayBuffer('spec.json', 'json', jsonBuf);
      expect(jsonRes.text).toContain('Architecture');
      expect(jsonRes.text).toContain('RAG');
    });

    it('parses multi-slide PowerPoint (.pptx) decks preserving slide order', async () => {
      const pptxBuf = await buildMockPptxBuffer([
        ['RAG Pipeline Overview', 'Chunking splits documents before embedding vectors'],
        ['Concept Synthesis', 'First retrieve relevant chunks, then generate connected diagrams'],
      ]);
      const res = await documentParser.parseArrayBuffer('lecture.pptx', 'pptx', pptxBuf);

      expect(res.format).toBe('pptx');
      expect(res.pageCount).toBe(2);
      expect(res.sections[0].indexLabel).toBe('Slide 1');
      expect(res.sections[1].indexLabel).toBe('Slide 2');
      expect(res.text).toContain('Chunking splits documents');
    });

    it('parses Word (.docx) OOXML documents cleanly', async () => {
      const docxBuf = await buildMockDocxBuffer([
        'Cloud architecture comprises compute, storage, and networking.',
        'Microservices scale independently compared to monoliths.',
      ]);
      const res = await documentParser.parseArrayBuffer('architecture.docx', 'docx', docxBuf);

      expect(res.format).toBe('docx');
      expect(res.text).toContain('Microservices scale independently');
    });

    it('parses valid PDF documents and extracts text streams', async () => {
      const pdfBuf = buildMinimalPdfBuffer('MindLinks PDF Vector Extraction Works');
      const res = await documentParser.parseArrayBuffer('guide.pdf', 'pdf', pdfBuf);

      expect(res.format).toBe('pdf');
      expect(res.pageCount).toBe(1);
      expect(res.text).toContain('MindLinks PDF Vector Extraction Works');
    });
  });

  describe('Negative Validation & Corrupt Input Handling', () => {
    it('rejects null/undefined file input with NO_FILE', async () => {
      await expect(documentParser.parseFile(null)).rejects.toMatchObject({
        code: 'NO_FILE',
      });
    });

    it('rejects empty 0-byte file with EMPTY_FILE', async () => {
      const emptyFile = new File([], 'empty.txt', { type: 'text/plain' });
      await expect(documentParser.parseFile(emptyFile)).rejects.toMatchObject({
        code: 'EMPTY_FILE',
      });
    });

    it('rejects oversized files (>15 MB) with FILE_TOO_LARGE', async () => {
      const fakeBigFile = {
        name: 'huge.pdf',
        type: 'application/pdf',
        size: MAX_DOCUMENT_SIZE_BYTES + 1024,
      } as File;

      await expect(documentParser.parseFile(fakeBigFile)).rejects.toMatchObject({
        code: 'FILE_TOO_LARGE',
      });
    });

    it('rejects unsupported binary file extensions (.exe, .png)', async () => {
      const exeFile = new File([new Uint8Array([0x4d, 0x5a])], 'installer.exe', {
        type: 'application/octet-stream',
      });
      await expect(documentParser.parseFile(exeFile)).rejects.toMatchObject({
        code: 'UNSUPPORTED_FORMAT',
      });
    });

    it('rejects corrupted DOCX, PPTX, malformed JSON, and invalid PDF bytes safely', async () => {
      const garbage = new TextEncoder().encode('not-a-valid-zip-or-pdf-stream').buffer;

      await expect(
        documentParser.parseArrayBuffer('broken.docx', 'docx', garbage)
      ).rejects.toBeInstanceOf(DocumentParseError);

      await expect(
        documentParser.parseArrayBuffer('broken.pptx', 'pptx', garbage)
      ).rejects.toBeInstanceOf(DocumentParseError);

      await expect(
        documentParser.parseArrayBuffer('broken.pdf', 'pdf', garbage)
      ).rejects.toBeInstanceOf(DocumentParseError);

      await expect(
        documentParser.parseArrayBuffer('bad.json', 'json', new TextEncoder().encode('{broken').buffer)
      ).rejects.toMatchObject({ code: 'CORRUPT_OR_EMPTY_CONTENT' });
    });
  });
});
