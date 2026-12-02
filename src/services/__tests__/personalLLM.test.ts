import { describe, it, expect, beforeEach } from 'vitest';
import { personalLLM } from '../personalLLM';
import { ragService } from '../ragService';
import { layoutEngine } from '../layoutEngine';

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

    it('produces crisp non-noisy concept nodes for multi-sentence pipelines, comparisons, and standalone docs', () => {
      const sampleDoc = [
        '# Retrieval-Augmented Generation Architecture',
        '',
        '## Pipeline Stages',
        'First, the document parser ingests PDF, Word, and PowerPoint files cleanly. Then, the semantic chunker splits sections into overlapping paragraphs. Next, the TF-IDF vector indexer embeds chunks locally in the browser. Finally, the Personal MindLinks LLM retrieves top matches and generates visual concept maps.',
        '',
        '## Model Comparison',
        'Compare Cloud Gemini vs Personal MindLinks LLM: Cloud Gemini requires an API key, whereas Personal MindLinks LLM runs locally with zero latency and supports live incremental training.',
      ].join('\n');

      const unrelatedBoard = [
        {
          id: 'root-unrelated',
          label: 'Cloud Computing',
          type: 'root' as const,
          depth: 0,
          createdAt: 1,
        },
      ];

      const viz = personalLLM.generateVisualization(sampleDoc, unrelatedBoard, [], {
        standalone: true,
        queryHint: 'ai-rag-demo.md',
      });

      const labels = viz.nodes.map((n) => n.label);
      expect(labels.some((l) => /Document Parser/i.test(l))).toBe(true);
      expect(labels.some((l) => /Semantic Chunker/i.test(l))).toBe(true);
      expect(labels.some((l) => /TF-IDF Vector Indexer/i.test(l))).toBe(true);
      expect(labels.some((l) => /Cloud Gemini/i.test(l))).toBe(true);

      // Must NOT contain noisy verb/transition bigrams or mid-sentence ellipses
      for (const lbl of labels) {
        expect(lbl).not.toMatch(/^(First|Then|Next|Finally|Splits|How)\b/i);
        expect(lbl).not.toContain('...');
      }

      // Standalone upload must NOT attach edges onto unrelated existing root "Cloud Computing"
      expect(viz.edges.some((e) => e.source === 'root-unrelated')).toBe(false);
    });

    it('never duplicates comparison nodes when LayoutEngine lays out synthesized contrast graphs', () => {
      const chat = personalLLM.chatWithAssistant('Compare SQL vs NoSQL', []);
      expect(chat.visualizableText).toBeTruthy();

      const graph = personalLLM.generateVisualization(chat.visualizableText!, [], []);
      const layout = layoutEngine.calculateLayout(graph.nodes, graph.edges, 'auto');

      const ids = layout.nodes.map((n) => n.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(layout.nodes.some((n) => /Relational SQL/i.test(n.label))).toBe(true);
      expect(layout.nodes.filter((n) => /^NOSQL$/i.test(n.label))).toHaveLength(1);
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
