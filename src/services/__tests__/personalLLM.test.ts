import { describe, it, expect, beforeEach } from 'vitest';
import { personalLLM } from '../personalLLM';
import { ragService } from '../ragService';

describe('PersonalMindLinksLLM (Training, Visualization & RAG Negative/Positive Tests)', () => {
  beforeEach(() => {
    personalLLM.resetCustomTraining();
    ragService.clearAll();
  });

  describe('Positive Training & Intent Classification', () => {
    it('classifies structural intents accurately using trained Naive-Bayes + signal weights', () => {
      expect(
        personalLLM.predictIntent(
          'Types of databases include relational stores, document stores, and graph databases'
        ).intent
      ).toBe('hierarchy');

      expect(
        personalLLM.predictIntent(
          'First we parse the file, then we split chunks, finally we build vectors'
        ).intent
      ).toBe('sequence');

      expect(
        personalLLM.predictIntent(
          'REST uses fixed endpoints whereas GraphQL offers flexible queries'
        ).intent
      ).toBe('comparison');

      expect(
        personalLLM.predictIntent(
          'High thread contention causes CPU stalls which leads to timeouts'
        ).intent
      ).toBe('cause-effect');

      expect(
        personalLLM.predictIntent(
          'Vector quantization is defined as compressing high dimensional embeddings'
        ).intent
      ).toBe('definition');
    });

    it('learns new domain examples dynamically via trainExample and updates vocabulary stats', () => {
      const before = personalLLM.getStats();
      const updated = personalLLM.trainExample(
        'Quantum entanglement triggers correlated spin collapse across distant qubits',
        'cause-effect',
        'custom'
      );

      expect(updated.customCount).toBe(before.customCount + 1);
      expect(updated.totalSamples).toBe(before.totalSamples + 1);
      expect(
        personalLLM.predictIntent('Correlated spin collapse across entangled qubits causes synchronization')
          .intent
      ).toBe('cause-effect');
    });

    it('generates rich connected graphs from multi-sentence Markdown & prose paragraphs', () => {
      const doc = [
        '# RAG Architecture',
        'RAG systems consist of Document Ingestion, Vector Indexing, and Synthesis.',
        'First parse uploaded slides, then embed chunks, finally answer user prompts.',
        'Cosine similarity enables fast retrieval of relevant passages.',
      ].join('\n');

      const result = personalLLM.generateVisualization(doc, [], []);
      expect(result.nodes.length).toBeGreaterThanOrEqual(4);
      expect(result.edges.length).toBeGreaterThanOrEqual(3);
      expect(result.explanation).toContain('Personal LLM');
    });

    it('grounds sparse visualization prompts & Q&A in uploaded RAG documents and trains on docs', () => {
      ragService.indexDocument({
        fileName: 'kubernetes-notes.pdf',
        format: 'pdf',
        fileSizeBytes: 512,
        text: 'Kubernetes comprises Control Plane, Worker Nodes, and Ingress Controllers. Scheduler triggers pod placement on worker nodes.',
        sections: [
          {
            title: 'Cluster Core',
            indexLabel: 'Page 1',
            content:
              'Kubernetes comprises Control Plane, Worker Nodes, and Ingress Controllers. Scheduler triggers pod placement on worker nodes.',
          },
        ],
        pageCount: 1,
        wordCount: 18,
      });

      const ragViz = personalLLM.generateVisualization('Kubernetes cluster architecture', [], [], {
        useRag: true,
      });
      expect(ragViz.nodes.length).toBeGreaterThanOrEqual(2);
      expect(ragViz.ragSources).toContain('kubernetes-notes.pdf (Page 1)');

      const qa = personalLLM.answerQuestionWithRag('What comprises Kubernetes?', ragViz.nodes);
      expect(qa.sources.length).toBeGreaterThanOrEqual(1);
      expect(qa.answer).toContain('kubernetes-notes.pdf');
      expect(qa.visualizableText).toBeTruthy();

      const trained = personalLLM.trainOnRagDocuments();
      expect(trained.addedCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Negative Edge Cases & Defensive Constraints', () => {
    it('rejects too-short training samples and invalid intent labels', () => {
      expect(() => personalLLM.trainExample('hi', 'hierarchy')).toThrow();
      expect(() =>
        personalLLM.trainExample('Valid training sentence here', 'not-an-intent' as any)
      ).toThrow();
    });

    it('handles empty, whitespace, or punctuation-only visualization input without crashing', () => {
      expect(personalLLM.generateVisualization('', [], []).nodes).toEqual([]);
      expect(personalLLM.generateVisualization('   ', [], []).detectedPattern).toBe('unknown');
      expect(personalLLM.generateVisualization('...!!??', [], []).nodes).toEqual([]);
    });

    it('returns non-hallucinating guidance when RAG Q&A finds no indexed files', () => {
      const qa = personalLLM.answerQuestionWithRag('Explain quantum tunneling', []);
      expect(qa.sources).toEqual([]);
      expect(qa.visualizableText).toBeNull();
      expect(qa.answer).toContain('Upload');

      const emptyQ = personalLLM.answerQuestionWithRag('   ', []);
      expect(emptyQ.sources).toEqual([]);
    });
  });
});
