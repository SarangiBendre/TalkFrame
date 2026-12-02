import { describe, it, expect, beforeEach } from 'vitest';
import { ragService } from '../ragService';
import type { ParsedDocumentResult } from '../../types';

function makeDoc(
  fileName: string,
  sections: Array<{ title: string; indexLabel: string; content: string }>
): ParsedDocumentResult {
  const text = sections.map((s) => `${s.title}\n${s.content}`).join('\n\n');
  return {
    fileName,
    format: 'md',
    fileSizeBytes: text.length,
    text,
    sections,
    pageCount: sections.length,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  };
}

describe('RagService (Positive & Negative Testing)', () => {
  beforeEach(() => {
    ragService.clearAll();
  });

  describe('Positive RAG Indexing & Retrieval', () => {
    it('indexes multiple documents and ranks relevant vector matches highest', () => {
      ragService.indexDocument(
        makeDoc('transformers.pptx', [
          {
            title: 'Self Attention',
            indexLabel: 'Slide 1',
            content:
              'Transformer models use multi-head self-attention to weigh token relationships across sequences.',
          },
          {
            title: 'Positional Encoding',
            indexLabel: 'Slide 2',
            content:
              'Sinusoidal positional encodings inject token order awareness into transformer embeddings.',
          },
        ])
      );

      ragService.indexDocument(
        makeDoc('botany.pdf', [
          {
            title: 'Chloroplast',
            indexLabel: 'Page 1',
            content:
              'Photosynthesis converts sunlight and carbon dioxide into glucose inside plant chloroplasts.',
          },
        ])
      );

      const stats = ragService.getStats();
      expect(stats.documentCount).toBe(2);
      expect(stats.chunkCount).toBeGreaterThanOrEqual(3);

      const hits = ragService.retrieve('How do transformer embeddings handle self attention?', 2);
      expect(hits.length).toBeGreaterThanOrEqual(1);
      expect(hits[0].chunk.fileName).toBe('transformers.pptx');
      expect(hits[0].score).toBeGreaterThan(0.05);
    });

    it('builds RAG context with accurate source citations and removes documents cleanly', () => {
      const doc = ragService.indexDocument(
        makeDoc('databases.docx', [
          {
            title: 'Indexing',
            indexLabel: 'Section 1',
            content: 'B-Tree indexes speed up relational database range queries significantly.',
          },
        ])
      );

      const ctx = ragService.buildRagContextText('database B-Tree range queries', 2);
      expect(ctx.contextText).toContain('B-Tree indexes');
      expect(ctx.sources).toContain('databases.docx (Section 1)');

      expect(ragService.removeDocument(doc.id)).toBe(true);
      expect(ragService.getDocuments()).toHaveLength(0);
    });

    it('retrieves sections accurately when query matches section heading title', () => {
      ragService.indexDocument(
        makeDoc('arch.md', [
          {
            title: 'Pipeline Stages',
            indexLabel: 'Section 1',
            content:
              'First the parser extracts raw text, then the chunker splits paragraphs and embeds vectors.',
          },
        ])
      );

      const hits = ragService.retrieve('How does the pipeline work?', 2);
      expect(hits.length).toBeGreaterThanOrEqual(1);
      expect(hits[0].chunk.text).toContain('Pipeline Stages:');
    });
  });

  describe('Negative Boundaries & Defensive Storage Recovery', () => {
    it('throws when indexing an empty document', () => {
      expect(() =>
        ragService.indexDocument({
          fileName: 'blank.txt',
          format: 'txt',
          fileSizeBytes: 0,
          text: '   ',
          sections: [],
          pageCount: 1,
          wordCount: 0,
        })
      ).toThrow();
    });

    it('returns empty results for blank queries, invalid topK, or unrelated noise terms', () => {
      ragService.indexDocument(
        makeDoc('physics.txt', [
          { title: 'Optics', indexLabel: 'Section 1', content: 'Refraction bends light across glass boundaries.' },
        ])
      );

      expect(ragService.retrieve('', 4)).toEqual([]);
      expect(ragService.retrieve('light', 0)).toEqual([]);
      expect(ragService.retrieve('zxqvbnm12345nonexistent', 4, 0.05)).toEqual([]);
      expect(ragService.removeDocument('does-not-exist')).toBe(false);
    });

    it('safely handles corrupted localStorage JSON without throwing', () => {
      localStorage.setItem('mindlinks_rag_store_v1', '{invalid-json');
      expect(() => {
        // Re-verify existing singleton remains operational and retrieval does not throw
        ragService.retrieve('anything');
      }).not.toThrow();
    });
  });
});
