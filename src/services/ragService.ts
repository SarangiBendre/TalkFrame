import type {
  ParsedDocumentResult,
  RagChunk,
  RagDocument,
  RagSearchResult,
} from '../types';
import { logger } from './logger';

const RAG_STORAGE_KEY = 'mindlinks_rag_store_v1';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
  'can', 'could', 'may', 'might', 'to', 'of', 'in', 'for', 'on', 'with',
  'at', 'by', 'from', 'as', 'into', 'about', 'it', 'its', 'this', 'that',
  'these', 'those', 'and', 'or', 'but', 'if', 'then', 'than', 'so', 'such',
  'we', 'you', 'they', 'he', 'she', 'i', 'our', 'your', 'their', 'what',
  'which', 'who', 'whom', 'how', 'why', 'when', 'where', 'there', 'here',
]);

interface PersistedRagState {
  documents: RagDocument[];
  rawChunks: Array<{
    id: string;
    documentId: string;
    fileName: string;
    sectionLabel: string;
    text: string;
  }>;
}

/**
 * Browser-native Retrieval-Augmented Generation (RAG) knowledge store.
 * Chunks uploaded documents semantically, computes normalized TF-IDF + bigram
 * sparse embeddings, persists indexed knowledge locally, and retrieves top-k
 * relevant passages via cosine similarity.
 */
export class RagService {
  private documents: RagDocument[] = [];
  private chunks: RagChunk[] = [];
  private idfMap: Map<string, number> = new Map();
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  public getDocuments(): RagDocument[] {
    return [...this.documents].sort((a, b) => b.uploadedAt - a.uploadedAt);
  }

  public getChunks(documentId?: string): RagChunk[] {
    if (documentId) {
      return this.chunks.filter((c) => c.documentId === documentId);
    }
    return [...this.chunks];
  }

  public getStats() {
    return {
      documentCount: this.documents.length,
      chunkCount: this.chunks.length,
      vocabularySize: this.idfMap.size,
      totalWords: this.documents.reduce((sum, d) => sum + d.wordCount, 0),
    };
  }

  /**
   * Indexes a parsed PDF, DOCX, PPTX, MD, TXT, CSV, or JSON document into the RAG store.
   */
  public indexDocument(parsed: ParsedDocumentResult): RagDocument {
    if (!parsed || !parsed.text || !parsed.text.trim()) {
      throw new Error('Cannot index an empty document into the RAG store.');
    }

    const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const chunkTexts = this.createChunksFromSections(parsed);

    if (chunkTexts.length === 0) {
      throw new Error(`No usable semantic chunks produced from "${parsed.fileName}".`);
    }

    const firstSentence = parsed.text
      .split(/(?<=[.!?])\s+/)
      .find((s) => s.trim().length > 12)
      ?.trim() || parsed.text.slice(0, 140);

    const docRecord: RagDocument = {
      id: docId,
      fileName: parsed.fileName,
      format: parsed.format,
      fileSizeBytes: parsed.fileSizeBytes,
      pageCount: parsed.pageCount,
      wordCount: parsed.wordCount,
      chunkCount: chunkTexts.length,
      uploadedAt: Date.now(),
      summary: firstSentence.slice(0, 180),
    };

    const newChunks: RagChunk[] = chunkTexts.map((ct, idx) => ({
      id: `${docId}-chunk-${idx}`,
      documentId: docId,
      fileName: parsed.fileName,
      sectionLabel: ct.sectionLabel,
      text: ct.text,
      vector: {},
      norm: 0,
    }));

    this.documents = [docRecord, ...this.documents];
    this.chunks = [...this.chunks, ...newChunks];
    this.rebuildIndex();
    this.saveToStorage();
    this.notify();

    logger.info('RagService', `Indexed "${parsed.fileName}" into RAG store`, {
      chunks: newChunks.length,
      vocabulary: this.idfMap.size,
    });

    return docRecord;
  }

  public removeDocument(documentId: string): boolean {
    const before = this.documents.length;
    this.documents = this.documents.filter((d) => d.id !== documentId);
    this.chunks = this.chunks.filter((c) => c.documentId !== documentId);
    if (this.documents.length === before) return false;

    this.rebuildIndex();
    this.saveToStorage();
    this.notify();
    logger.info('RagService', `Removed document ${documentId} from RAG store`);
    return true;
  }

  public clearAll(): void {
    this.documents = [];
    this.chunks = [];
    this.idfMap.clear();
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(RAG_STORAGE_KEY);
    }
    this.notify();
  }

  /**
   * Retrieves the top-k matching document chunks for a natural-language query.
   */
  public retrieve(
    query: string,
    topK = 4,
    minScore = 0.03
  ): RagSearchResult[] {
    const cleanQuery = (query || '').trim();
    if (!cleanQuery || this.chunks.length === 0 || topK <= 0) {
      return [];
    }

    const queryTokens = this.tokenizeWithBigrams(cleanQuery);
    if (queryTokens.length === 0) return [];

    const tf = this.termFrequency(queryTokens);
    const qVec: Record<string, number> = {};
    let qSqSum = 0;

    for (const [term, freq] of Object.entries(tf)) {
      const idf = this.idfMap.get(term) ?? Math.log((this.chunks.length + 1) / 1.5) + 1;
      const weight = freq * idf;
      qVec[term] = weight;
      qSqSum += weight * weight;
    }

    const qNorm = Math.sqrt(qSqSum);
    if (qNorm === 0) return [];

    const results: RagSearchResult[] = [];
    for (const chunk of this.chunks) {
      if (chunk.norm === 0) continue;
      let dot = 0;
      for (const [term, qWeight] of Object.entries(qVec)) {
        const cWeight = chunk.vector[term];
        if (cWeight) {
          dot += qWeight * cWeight;
        }
      }
      const cosine = dot / (qNorm * chunk.norm);
      if (cosine >= minScore) {
        results.push({ chunk, score: Number(cosine.toFixed(4)) });
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  /**
   * Concatenates retrieved chunk contexts cleanly for visualization or QA.
   */
  public buildRagContextText(query: string, topK = 4): {
    contextText: string;
    sources: string[];
    results: RagSearchResult[];
  } {
    const results = this.retrieve(query, topK);
    const contextText = results.map((r) => r.chunk.text).join('\n\n');
    const sources = Array.from(
      new Set(results.map((r) => `${r.chunk.fileName} (${r.chunk.sectionLabel})`))
    );
    return { contextText, sources, results };
  }

  private createChunksFromSections(
    parsed: ParsedDocumentResult,
    maxChars = 420,
    overlapChars = 80
  ): Array<{ sectionLabel: string; text: string }> {
    const out: Array<{ sectionLabel: string; text: string }> = [];

    for (const section of parsed.sections) {
      const rawContent = section.content.trim();
      if (!rawContent) continue;

      const title = (section.title || '').trim();
      const shouldPrefixTitle =
        title.length > 0 &&
        title.toLowerCase() !== section.indexLabel.toLowerCase() &&
        !rawContent.toLowerCase().startsWith(title.toLowerCase());

      const text = shouldPrefixTitle ? `${title}: ${rawContent}` : rawContent;

      if (text.length <= maxChars) {
        out.push({ sectionLabel: section.indexLabel, text });
        continue;
      }

      // Split along sentence boundaries while maintaining overlap window
      const sentences = text.split(/(?<=[.!?;\n])\s+/).filter((s) => s.trim().length > 0);
      let current = '';

      for (const sentence of sentences) {
        if (sentence.length > maxChars) {
          if (current) {
            out.push({ sectionLabel: section.indexLabel, text: current.trim() });
            current = '';
          }
          for (let start = 0; start < sentence.length; start += maxChars - overlapChars) {
            const slice = sentence.slice(start, start + maxChars).trim();
            if (slice) {
              out.push({ sectionLabel: section.indexLabel, text: slice });
            }
          }
          continue;
        }

        if ((current + ' ' + sentence).length > maxChars && current) {
          out.push({ sectionLabel: section.indexLabel, text: current.trim() });
          const tail = current.slice(-overlapChars);
          current = `${tail} ${sentence}`.trim();
        } else {
          current = current ? `${current} ${sentence}` : sentence;
        }
      }

      if (current.trim()) {
        out.push({ sectionLabel: section.indexLabel, text: current.trim() });
      }
    }

    return out;
  }

  private rebuildIndex(): void {
    this.idfMap.clear();
    if (this.chunks.length === 0) return;

    const docFreq = new Map<string, number>();
    const chunkTokenLists = this.chunks.map((chunk) => {
      const tokens = this.tokenizeWithBigrams(`${chunk.sectionLabel} ${chunk.text}`);
      const unique = new Set(tokens);
      unique.forEach((t) => {
        docFreq.set(t, (docFreq.get(t) || 0) + 1);
      });
      return tokens;
    });

    const N = this.chunks.length;
    docFreq.forEach((df, term) => {
      this.idfMap.set(term, Math.log((N + 1) / (df + 1)) + 1);
    });

    this.chunks.forEach((chunk, idx) => {
      const tf = this.termFrequency(chunkTokenLists[idx]);
      const vec: Record<string, number> = {};
      let sqSum = 0;

      for (const [term, freq] of Object.entries(tf)) {
        const weight = freq * (this.idfMap.get(term) || 1);
        vec[term] = weight;
        sqSum += weight * weight;
      }

      chunk.vector = vec;
      chunk.norm = Math.sqrt(sqSum);
    });
  }

  public tokenizeWithBigrams(text: string): string[] {
    const rawWords = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .map((w) => w.replace(/^-+|-+$/g, ''))
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
      .map((w) => this.stemWord(w));

    const result = [...rawWords];
    for (let i = 0; i < rawWords.length - 1; i++) {
      result.push(`${rawWords[i]}_${rawWords[i + 1]}`);
    }
    return result;
  }

  private stemWord(word: string): string {
    if (word.length <= 4) return word;
    if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
    if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
    if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('s') && !word.endsWith('ss') && word.length > 4) return word.slice(0, -1);
    return word;
  }

  private termFrequency(tokens: string[]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const t of tokens) {
      counts[t] = (counts[t] || 0) + 1;
    }
    const maxCount = Math.max(1, ...Object.values(counts));
    const normalized: Record<string, number> = {};
    for (const [t, c] of Object.entries(counts)) {
      // Sublinear TF scaling
      normalized[t] = 0.5 + (0.5 * c) / maxCount;
    }
    return normalized;
  }

  private saveToStorage(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const payload: PersistedRagState = {
        documents: this.documents,
        rawChunks: this.chunks.map((c) => ({
          id: c.id,
          documentId: c.documentId,
          fileName: c.fileName,
          sectionLabel: c.sectionLabel,
          text: c.text,
        })),
      };
      localStorage.setItem(RAG_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      logger.warn('RagService', 'Failed to persist RAG store cleanly', err);
    }
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(RAG_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedRagState;
      if (Array.isArray(parsed.documents) && Array.isArray(parsed.rawChunks)) {
        this.documents = parsed.documents;
        this.chunks = parsed.rawChunks.map((rc) => ({
          ...rc,
          vector: {},
          norm: 0,
        }));
        this.rebuildIndex();
      }
    } catch (err) {
      logger.error('RagService', 'Corrupted RAG storage detected, resetting index cleanly', err);
      this.documents = [];
      this.chunks = [];
    }
  }
}

export const ragService = new RagService();
