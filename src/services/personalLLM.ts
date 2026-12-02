import type {
  ConceptEdge,
  ConceptNode,
  ExtractionPattern,
  ExtractionResult,
  LLMTrainingStats,
  RagSearchResult,
  TrainableIntent,
  TrainingSample,
} from '../types';
import { logger } from './logger';
import { nlpExtractor } from './nlpExtractor';
import { ragService } from './ragService';

const CUSTOM_TRAINING_KEY = 'mindlinks_personal_llm_samples_v1';

const ALL_INTENTS: TrainableIntent[] = [
  'hierarchy',
  'sequence',
  'comparison',
  'cause-effect',
  'attribute',
  'definition',
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
  'can', 'could', 'may', 'might', 'to', 'of', 'in', 'for', 'on', 'with',
  'at', 'by', 'from', 'as', 'into', 'about', 'it', 'its', 'this', 'that',
  'these', 'those', 'and', 'or', 'but', 'if', 'then', 'than', 'so', 'such',
  'we', 'you', 'they', 'he', 'she', 'i', 'our', 'your', 'their', 'which',
  'what', 'who', 'very', 'just', 'also', 'well', 'now', 'here', 'there',
]);

const BUILTIN_TRAINING_CORPUS: TrainingSample[] = [
  // Hierarchy / Taxonomy (12)
  { intent: 'hierarchy', source: 'builtin', text: 'There are 3 main layers of web architecture: presentation, application, and data layer' },
  { intent: 'hierarchy', source: 'builtin', text: 'Types of machine learning include supervised, unsupervised, and reinforcement learning' },
  { intent: 'hierarchy', source: 'builtin', text: 'Cloud computing can be divided into IaaS, PaaS, and SaaS models' },
  { intent: 'hierarchy', source: 'builtin', text: 'A neural network consists of an input layer, hidden layers, and an output layer' },
  { intent: 'hierarchy', source: 'builtin', text: 'Categories of memory include RAM, cache memory, and solid state storage' },
  { intent: 'hierarchy', source: 'builtin', text: 'Database systems comprise relational engines, document stores, and graph databases' },
  { intent: 'hierarchy', source: 'builtin', text: 'The nervous system is divided into central and peripheral nervous systems' },
  { intent: 'hierarchy', source: 'builtin', text: 'Software testing includes unit tests, integration tests, and end to end tests' },
  { intent: 'hierarchy', source: 'builtin', text: 'Data structures include arrays, linked lists, trees, and hash tables' },
  { intent: 'hierarchy', source: 'builtin', text: 'HTTP methods comprise GET, POST, PUT, PATCH, and DELETE' },
  { intent: 'hierarchy', source: 'builtin', text: 'The water cycle includes evaporation, condensation, precipitation, and collection' },
  { intent: 'hierarchy', source: 'builtin', text: 'RAG systems consist of document parsing, chunk indexing, vector retrieval, and generation' },

  // Sequence / Workflow (12)
  { intent: 'sequence', source: 'builtin', text: 'First we ingest raw documents, then we clean text, next we embed chunks, and finally we query' },
  { intent: 'sequence', source: 'builtin', text: 'Step 1 capture speech audio, Step 2 transcribe text, Step 3 extract visual concepts' },
  { intent: 'sequence', source: 'builtin', text: 'Initially collect user feedback, subsequently prioritize roadmap items, finally ship updates' },
  { intent: 'sequence', source: 'builtin', text: 'During compilation first tokenize source code, then build an AST, finally emit machine instructions' },
  { intent: 'sequence', source: 'builtin', text: 'To train an LLM first curate datasets, next tokenize inputs, then optimize weights, finally evaluate' },
  { intent: 'sequence', source: 'builtin', text: 'The request pipeline authenticates headers, then validates payloads, and finally writes records' },
  { intent: 'sequence', source: 'builtin', text: 'Upload PDF files, then split into chunks, next store vectors, and finally render the diagram' },
  { intent: 'sequence', source: 'builtin', text: 'First cells replicate DNA, then chromosomes align, and finally mitosis divides the nuclei' },
  { intent: 'sequence', source: 'builtin', text: 'Begin with problem framing, then explore prototypes, next test hypotheses, finally launch' },
  { intent: 'sequence', source: 'builtin', text: 'Before deploying first run unit tests, then build artifacts, finally publish to production' },
  { intent: 'sequence', source: 'builtin', text: 'First glucose enters glycolysis, then pyruvate feeds the Krebs cycle, finally ATP synthesis occurs' },
  { intent: 'sequence', source: 'builtin', text: 'Step 1 parse slides, Step 2 compute embeddings, Step 3 match queries, Step 4 synthesize graph' },

  // Comparison / Contrast (12)
  { intent: 'comparison', source: 'builtin', text: 'SQL vs NoSQL scalability and consistency models' },
  { intent: 'comparison', source: 'builtin', text: 'The difference between REST and GraphQL is fixed endpoints versus flexible queries' },
  { intent: 'comparison', source: 'builtin', text: 'TCP uses reliable ordered delivery whereas UDP prioritizes low latency speed' },
  { intent: 'comparison', source: 'builtin', text: 'Monolithic apps use shared deployment while microservices enable independent scaling' },
  { intent: 'comparison', source: 'builtin', text: 'Supervised learning vs Unsupervised learning for unlabeled clustering' },
  { intent: 'comparison', source: 'builtin', text: 'Fine-tuning updates model parameters whereas RAG retrieves external knowledge dynamically' },
  { intent: 'comparison', source: 'builtin', text: 'Client-side rendering vs Server-side rendering performance comparison' },
  { intent: 'comparison', source: 'builtin', text: 'Mitosis produces identical diploid cells whereas meiosis creates diverse gametes' },
  { intent: 'comparison', source: 'builtin', text: 'RAM offers volatile fast access while SSD provides persistent slower storage' },
  { intent: 'comparison', source: 'builtin', text: 'Comparing synchronous queues and asynchronous event streams' },
  { intent: 'comparison', source: 'builtin', text: 'Contrast between dense neural embeddings and sparse TF-IDF vectors' },
  { intent: 'comparison', source: 'builtin', text: 'Compiled languages run native binaries while interpreted languages execute line by line' },

  // Cause and Effect (12)
  { intent: 'cause-effect', source: 'builtin', text: 'High database latency causes request timeouts, which leads to service degradation' },
  { intent: 'cause-effect', source: 'builtin', text: 'Lack of indexing triggers full table scans and slow query response' },
  { intent: 'cause-effect', source: 'builtin', text: 'Rising greenhouse emissions lead to ocean warming and extreme weather shifts' },
  { intent: 'cause-effect', source: 'builtin', text: 'Memory leaks result in heap exhaustion, which causes container restarts' },
  { intent: 'cause-effect', source: 'builtin', text: 'Overfitting causes poor generalization on unseen validation benchmarks' },
  { intent: 'cause-effect', source: 'builtin', text: 'Caching reduces origin load, which improves application throughput' },
  { intent: 'cause-effect', source: 'builtin', text: 'Insulin resistance triggers elevated blood glucose levels' },
  { intent: 'cause-effect', source: 'builtin', text: 'Insufficient training examples leads to brittle predictions' },
  { intent: 'cause-effect', source: 'builtin', text: 'Thread contention causes lock stalls and lower CPU utilization' },
  { intent: 'cause-effect', source: 'builtin', text: 'Deforestation increases atmospheric carbon and reduces biodiversity' },
  { intent: 'cause-effect', source: 'builtin', text: 'Vector chunking improves recall, which produces more accurate answers' },
  { intent: 'cause-effect', source: 'builtin', text: 'DNS failure triggers connection timeouts across downstream clients' },

  // Attribute / Functional Role (12)
  { intent: 'attribute', source: 'builtin', text: 'Docker containers use Linux namespaces and cgroups for process isolation' },
  { intent: 'attribute', source: 'builtin', text: 'Transformers rely on self-attention mechanisms and positional encoding' },
  { intent: 'attribute', source: 'builtin', text: 'PostgreSQL supports ACID transactions, JSONB indexing, and foreign keys' },
  { intent: 'attribute', source: 'builtin', text: 'Photosynthesis uses chlorophyll pigments and sunlight to produce glucose' },
  { intent: 'attribute', source: 'builtin', text: 'React hooks provide state management, side effects, and memoization' },
  { intent: 'attribute', source: 'builtin', text: 'Kubernetes requires pod manifests, ingress controllers, and worker nodes' },
  { intent: 'attribute', source: 'builtin', text: 'HTTPS relies on TLS certificates and asymmetric encryption keys' },
  { intent: 'attribute', source: 'builtin', text: 'A RAG pipeline connects vector stores with language synthesis models' },
  { intent: 'attribute', source: 'builtin', text: 'MindLinks.ai features pause detection, drag canvas editing, and SVG export' },
  { intent: 'attribute', source: 'builtin', text: 'Graph engines require vertices, directional edges, and layout coordinates' },
  { intent: 'attribute', text: 'Browsers use DOM trees and CSSOM render layers', source: 'builtin' },
  { intent: 'attribute', text: 'JWT authentication provides stateless signed claims', source: 'builtin' },

  // Definition / Conceptual Meaning (12)
  { intent: 'definition', source: 'builtin', text: 'Retrieval-Augmented Generation is defined as grounding responses with retrieved documents' },
  { intent: 'definition', source: 'builtin', text: 'Photosynthesis refers to converting light energy into chemical carbohydrates' },
  { intent: 'definition', source: 'builtin', text: 'Polymorphism means a shared interface supporting diverse underlying types' },
  { intent: 'definition', source: 'builtin', text: 'Latency acts as the delay between sending a request and receiving a response' },
  { intent: 'definition', source: 'builtin', text: 'An API gateway serves as the single entry point for backend microservices' },
  { intent: 'definition', source: 'builtin', text: 'Cosine similarity measures semantic closeness between high-dimensional vectors' },
  { intent: 'definition', source: 'builtin', text: 'Entropy represents the measure of disorder within a thermodynamic system' },
  { intent: 'definition', source: 'builtin', text: 'Tokenization is the process of splitting raw text into model vocabulary units' },
  { intent: 'definition', source: 'builtin', text: 'Normalization means structuring relational tables to minimize data redundancy' },
  { intent: 'definition', source: 'builtin', text: 'A webhook acts as an automated HTTP callback triggered by system events' },
  { intent: 'definition', source: 'builtin', text: 'Microlearning refers to delivering focused concepts in short visual modules' },
  { intent: 'definition', source: 'builtin', text: 'Gradient descent is an optimization algorithm for minimizing neural loss' },
];

export interface IntentPrediction {
  intent: TrainableIntent;
  confidence: number;
  probabilities: Record<TrainableIntent, number>;
}

/**
 * MindLinks Personal LLM Engine:
 * A trainable client-side language understanding & concept-graph synthesizer.
 * Combines a supervised Multinomial Naive-Bayes classifier (unigrams + bigrams)
 * with structural & semantic decomposition plus RAG context retrieval.
 */
export class PersonalMindLinksLLM {
  private customSamples: TrainingSample[] = [];
  private vocab: Set<string> = new Set();
  private intentDocCounts: Record<TrainableIntent, number> = {
    hierarchy: 0,
    sequence: 0,
    comparison: 0,
    'cause-effect': 0,
    attribute: 0,
    definition: 0,
  };
  private intentTokenCounts: Record<TrainableIntent, Record<string, number>> = {
    hierarchy: {},
    sequence: {},
    comparison: {},
    'cause-effect': {},
    attribute: {},
    definition: {},
  };
  private intentTotalTokens: Record<TrainableIntent, number> = {
    hierarchy: 0,
    sequence: 0,
    comparison: 0,
    'cause-effect': 0,
    attribute: 0,
    definition: 0,
  };
  private lastTrainedAt = Date.now();
  private accuracyEstimate = 0.88;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadCustomTraining();
    this.trainModel();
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

  public getStats(): LLMTrainingStats {
    return {
      totalSamples: BUILTIN_TRAINING_CORPUS.length + this.customSamples.length,
      builtinCount: BUILTIN_TRAINING_CORPUS.length,
      customCount: this.customSamples.length,
      vocabularySize: this.vocab.size,
      intentCounts: { ...this.intentDocCounts },
      lastTrainedAt: this.lastTrainedAt,
      accuracyEstimate: this.accuracyEstimate,
    };
  }

  public getCustomSamples(): TrainingSample[] {
    return [...this.customSamples];
  }

  /**
   * Trains the Personal LLM on a new labeled sentence and persists weights locally.
   */
  public trainExample(
    text: string,
    intent: TrainableIntent,
    source: 'custom' | 'rag' = 'custom'
  ): LLMTrainingStats {
    const clean = (text || '').trim();
    if (clean.length < 5) {
      throw new Error('Training text must be at least 5 characters long.');
    }
    if (!ALL_INTENTS.includes(intent)) {
      throw new Error(`Unsupported training intent: ${String(intent)}`);
    }

    const exists = this.customSamples.some(
      (s) => s.text.toLowerCase() === clean.toLowerCase() && s.intent === intent
    );
    if (!exists) {
      this.customSamples.push({
        id: `train-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: clean,
        intent,
        source,
        createdAt: Date.now(),
      });
      this.saveCustomTraining();
    }

    this.trainModel();
    this.notify();
    logger.info('PersonalLLM', `Trained new ${intent} sample (${source})`, {
      totalSamples: BUILTIN_TRAINING_CORPUS.length + this.customSamples.length,
    });
    return this.getStats();
  }

  /**
   * Automatically extracts structural training sentences from uploaded RAG documents
   * and trains the Personal LLM to adapt to the user's domain terminology.
   */
  public trainOnRagDocuments(): { addedCount: number; stats: LLMTrainingStats } {
    const chunks = ragService.getChunks();
    if (chunks.length === 0) {
      return { addedCount: 0, stats: this.getStats() };
    }

    let addedCount = 0;
    const seen = new Set(
      [...BUILTIN_TRAINING_CORPUS, ...this.customSamples].map((s) => s.text.toLowerCase())
    );

    for (const chunk of chunks) {
      const sentences = chunk.text
        .split(/(?<=[.!?;\n])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 18 && s.length <= 240);

      for (const sentence of sentences) {
        if (seen.has(sentence.toLowerCase())) continue;
        const detected = this.inferHeuristicIntent(sentence);
        if (detected) {
          seen.add(sentence.toLowerCase());
          this.customSamples.push({
            id: `rag-train-${Date.now()}-${addedCount}`,
            text: sentence,
            intent: detected,
            source: 'rag',
            createdAt: Date.now(),
          });
          addedCount++;
          if (addedCount >= 40) break;
        }
      }
      if (addedCount >= 40) break;
    }

    if (addedCount > 0) {
      this.saveCustomTraining();
      this.trainModel();
      this.notify();
      logger.info('PersonalLLM', `Trained on ${addedCount} sentences mined from RAG documents`);
    }

    return { addedCount, stats: this.getStats() };
  }

  public resetCustomTraining(): LLMTrainingStats {
    this.customSamples = [];
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(CUSTOM_TRAINING_KEY);
    }
    this.trainModel();
    this.notify();
    return this.getStats();
  }

  /**
   * Predicts the structural visualization intent of any text using Naive-Bayes + signal boosting.
   */
  public predictIntent(text: string): IntentPrediction {
    const clean = (text || '').trim();
    const tokens = this.featurize(clean);

    const corpus = [...BUILTIN_TRAINING_CORPUS, ...this.customSamples];
    const totalDocs = Math.max(1, corpus.length);
    const vocabSize = Math.max(1, this.vocab.size);

    const logScores: Record<TrainableIntent, number> = {
      hierarchy: 0,
      sequence: 0,
      comparison: 0,
      'cause-effect': 0,
      attribute: 0,
      definition: 0,
    };

    for (const intent of ALL_INTENTS) {
      const prior = Math.log((this.intentDocCounts[intent] + 0.5) / (totalDocs + 3));
      let score = prior;
      const denom = this.intentTotalTokens[intent] + vocabSize;
      const counts = this.intentTokenCounts[intent];

      for (const tok of tokens) {
        const count = counts[tok] || 0;
        score += Math.log((count + 1) / denom);
      }

      // Apply calibrated structural keyword boost for crisp disambiguation
      score += this.structuralBoost(clean, intent);
      logScores[intent] = score;
    }

    // Softmax normalization
    const maxLog = Math.max(...Object.values(logScores));
    let expSum = 0;
    const probs = {} as Record<TrainableIntent, number>;
    for (const intent of ALL_INTENTS) {
      const e = Math.exp(logScores[intent] - maxLog);
      probs[intent] = e;
      expSum += e;
    }

    let bestIntent: TrainableIntent = 'hierarchy';
    let bestProb = 0;
    for (const intent of ALL_INTENTS) {
      probs[intent] = Number((probs[intent] / (expSum || 1)).toFixed(4));
      if (probs[intent] > bestProb) {
        bestProb = probs[intent];
        bestIntent = intent;
      }
    }

    return {
      intent: bestIntent,
      confidence: bestProb,
      probabilities: probs,
    };
  }

  /**
   * Primary visualization generator combining Personal LLM intent prediction,
   * multi-sentence / multi-section decomposition, fallback concept-phrase mining,
   * and optional RAG knowledge retrieval.
   */
  public generateVisualization(
    inputText: string,
    existingNodes: ConceptNode[],
    existingEdges: ConceptEdge[],
    options: { useRag?: boolean; queryHint?: string } = {}
  ): ExtractionResult {
    const trimmed = (inputText || '').trim();
    if (!trimmed || trimmed.length < 3) {
      return {
        nodes: [],
        edges: [],
        detectedPattern: 'unknown',
        matchedPhrases: [],
        explanation: 'Input text is too short to generate concepts.',
        confidence: 0,
      };
    }

    const useRag = options.useRag ?? true;
    let workingText = trimmed;
    let ragSources: string[] = [];

    // If user entered a short query/topic and RAG docs exist, enrich with retrieved passages
    if (useRag && ragService.getDocuments().length > 0 && trimmed.length < 180) {
      const ragLookup = ragService.buildRagContextText(options.queryHint || trimmed, 4);
      if (ragLookup.contextText.trim()) {
        workingText = `${trimmed}\n${ragLookup.contextText}`;
        ragSources = ragLookup.sources;
      }
    }

    const segments = this.decomposeDocumentSegments(workingText);
    const mergedNodes: ConceptNode[] = [];
    const mergedEdges: ConceptEdge[] = [];
    const matchedPhrases: string[] = [];
    const runningNodes = [...existingNodes];
    const runningEdges = [...existingEdges];

    let dominantPattern: ExtractionPattern = 'hierarchy';
    let confidenceSum = 0;
    let patternCount = 0;
    let sectionRootId: string | null =
      existingNodes.find((n) => n.type === 'root')?.id || null;

    for (const seg of segments) {
      if (seg.isHeading) {
        const headingLabel = this.formatConceptLabel(seg.text);
        if (!headingLabel) continue;
        let headingNode = runningNodes.find(
          (n) => n.label.toLowerCase() === headingLabel.toLowerCase()
        );
        if (!headingNode) {
          const isTopRoot = runningNodes.length === 0 && !sectionRootId;
          headingNode = {
            id: `hub-${this.slugify(headingLabel)}-${Date.now()}-${mergedNodes.length}`,
            label: headingLabel,
            type: isTopRoot ? 'root' : 'category',
            depth: isTopRoot ? 0 : 1,
            createdAt: Date.now() + mergedNodes.length,
            color: isTopRoot ? '#6366f1' : '#3b82f6',
          };
          mergedNodes.push(headingNode);
          runningNodes.push(headingNode);

          if (!isTopRoot && sectionRootId && sectionRootId !== headingNode.id) {
            const edge: ConceptEdge = {
              id: `edge-${sectionRootId}-${headingNode.id}`,
              source: sectionRootId,
              target: headingNode.id,
              relationType: 'parent-child',
              label: 'covers',
            };
            mergedEdges.push(edge);
            runningEdges.push(edge);
          }
          if (isTopRoot) sectionRootId = headingNode.id;
        }
        matchedPhrases.push(headingLabel);
        continue;
      }

      const prediction = this.predictIntent(seg.text);
      confidenceSum += prediction.confidence;
      patternCount++;

      // 1. Try upgraded rule-based structural extractor first
      let res = nlpExtractor.extract(seg.text, runningNodes, runningEdges);

      // 2. Try Personal LLM definition / architectural relation patterns if rule extractor missed
      if (res.nodes.length === 0 && res.edges.length === 0) {
        res = this.extractSemanticRelation(
          seg.text,
          prediction.intent,
          runningNodes,
          runningEdges,
          sectionRootId
        );
      }

      if (res.nodes.length > 0 || res.edges.length > 0) {
        if (res.detectedPattern !== 'unknown') {
          dominantPattern = res.detectedPattern;
        }

        // Link newly created rootless categories back to active sectionRootId if helpful
        for (const n of res.nodes) {
          const dup = runningNodes.find(
            (ex) => ex.id === n.id || ex.label.toLowerCase() === n.label.toLowerCase()
          );
          if (!dup) {
            mergedNodes.push(n);
            runningNodes.push(n);
            if (n.type === 'root' && !sectionRootId) {
              sectionRootId = n.id;
            }
          }
        }

        for (const e of res.edges) {
          if (e.source === e.target) continue;
          const dupEdge = runningEdges.some(
            (ex) =>
              (ex.source === e.source && ex.target === e.target) ||
              (ex.relationType === 'comparison' &&
                ex.source === e.target &&
                ex.target === e.source)
          );
          if (!dupEdge) {
            mergedEdges.push(e);
            runningEdges.push(e);
          }
        }

        matchedPhrases.push(...res.matchedPhrases);
      }
    }

    // Ensure non-empty visualization if meaningful multi-word input had no strict pattern
    if (mergedNodes.length === 0 && mergedEdges.length === 0) {
      const keywordRes = this.extractTopConceptCluster(workingText, runningNodes, sectionRootId);
      mergedNodes.push(...keywordRes.nodes);
      mergedEdges.push(...keywordRes.edges);
      matchedPhrases.push(...keywordRes.matchedPhrases);
      if (keywordRes.detectedPattern !== 'unknown') {
        dominantPattern = keywordRes.detectedPattern;
      }
    }

    const avgConfidence =
      patternCount > 0 ? Number((confidenceSum / patternCount).toFixed(2)) : 0.72;

    return {
      nodes: mergedNodes,
      edges: mergedEdges,
      detectedPattern: mergedNodes.length > 0 || mergedEdges.length > 0 ? dominantPattern : 'unknown',
      matchedPhrases: Array.from(new Set(matchedPhrases)).slice(0, 12),
      confidence: avgConfidence,
      ragSources: ragSources.length > 0 ? ragSources : undefined,
      explanation:
        mergedNodes.length > 0
          ? `Personal LLM synthesized ${mergedNodes.length} concepts (${dominantPattern}, ${(
              avgConfidence * 100
            ).toFixed(0)}% confidence)${
              ragSources.length > 0 ? ` grounded in ${ragSources.length} RAG source(s).` : '.'
            }`
          : 'No structural concepts could be isolated from the input.',
    };
  }

  /**
   * Answers educator/student questions using RAG passages + active workspace context,
   * returning both the cited reply and a concise visualizable summary.
   */
  public answerQuestionWithRag(
    question: string,
    canvasNodes: ConceptNode[]
  ): {
    answer: string;
    sources: RagSearchResult[];
    visualizableText: string | null;
  } {
    const cleanQ = (question || '').trim();
    if (!cleanQ) {
      return {
        answer: 'Please enter a question to query your uploaded documents or board.',
        sources: [],
        visualizableText: null,
      };
    }

    const hits = ragService.retrieve(cleanQ, 3, 0.04);
    if (hits.length === 0) {
      if (canvasNodes.length > 0) {
        const topics = canvasNodes
          .slice(0, 6)
          .map((n) => n.label)
          .join(', ');
        return {
          answer:
            `No uploaded RAG document passages matched "${cleanQ}" closely.\n\n` +
            `On your active board (${canvasNodes.length} concepts), you currently map: **${topics}**.\n\n` +
            `Upload a PDF, Word (.docx), PowerPoint (.pptx), or Markdown file in the **Docs & RAG** tab to enable document-grounded Q&A.`,
          sources: [],
          visualizableText: null,
        };
      }
      return {
        answer:
          `I couldn't find matching content in the Knowledge Base yet. Upload a PDF, Word (.docx), PowerPoint (.pptx), or text file so I can answer with citations and build diagrams from it.`,
        sources: [],
        visualizableText: null,
      };
    }

    const bullets = hits.map((hit, idx) => {
      const snippet = hit.chunk.text.length > 210
        ? `${hit.chunk.text.slice(0, 207).trim()}...`
        : hit.chunk.text;
      return `${idx + 1}. **[${hit.chunk.fileName} • ${hit.chunk.sectionLabel}]** (${Math.round(
        hit.score * 100
      )}% match): ${snippet}`;
    });

    const combinedForGraph = hits.map((h) => h.chunk.text).join(' ');

    return {
      answer: `Based on your uploaded knowledge sources:\n\n${bullets.join('\n\n')}`,
      sources: hits,
      visualizableText: combinedForGraph,
    };
  }

  private extractSemanticRelation(
    sentence: string,
    predictedIntent: TrainableIntent,
    runningNodes: ConceptNode[],
    runningEdges: ConceptEdge[],
    anchorRootId: string | null
  ): ExtractionResult {
    // 1. Definition patterns: "X is defined as Y", "X refers to Y", "X acts as Y", "X means Y"
    const defMatch = sentence.match(
      /^([\w\s-]{2,42}?)\s+(?:is defined as|refers to|means|acts as|serves as|represents)\s+(.+)$/i
    );
    if (defMatch) {
      const subj = this.formatConceptLabel(defMatch[1]);
      const obj = this.formatConceptLabel(defMatch[2]);
      if (subj && obj && subj.toLowerCase() !== obj.toLowerCase()) {
        return this.createBinaryPair(
          subj,
          obj,
          'definition',
          'defined as',
          'entity',
          'property',
          '#6366f1',
          '#22d3ee',
          runningNodes
        );
      }
    }

    // 2. Functional / Interaction verbs: "X improves/reduces/enables/transforms/sends/connects Y"
    const verbMatch = sentence.match(
      /^([\w\s-]{2,42}?)\s+(?:enables|improves|reduces|transforms|connects to|connects|generates|produces|stores|processes|validates|monitors)\s+(.+)$/i
    );
    if (verbMatch) {
      const subj = this.formatConceptLabel(verbMatch[1]);
      const obj = this.formatConceptLabel(verbMatch[2].split(/\s+(?:and|with|using)\s+/i)[0]);
      if (subj && obj && subj.toLowerCase() !== obj.toLowerCase()) {
        const isCausal = predictedIntent === 'cause-effect';
        return this.createBinaryPair(
          subj,
          obj,
          isCausal ? 'cause-effect' : 'attribute',
          isCausal ? 'leads to' : 'enables',
          isCausal ? 'cause' : 'entity',
          isCausal ? 'effect' : 'property',
          isCausal ? '#f43f5e' : '#6366f1',
          isCausal ? '#fbbf24' : '#38bdf8',
          runningNodes
        );
      }
    }

    // 3. Colon list or sub-heading breakdown: "Topic: Point A, Point B, Point C"
    const colonMatch = sentence.match(/^([\w\s-]{2,40}):\s+(.+)$/);
    if (colonMatch) {
      const rootLabel = this.formatConceptLabel(colonMatch[1]);
      const parts = colonMatch[2]
        .split(/,\s*(?:and\s+)?|\s+and\s+|\s*;\s*/i)
        .map((p) => this.formatConceptLabel(p))
        .filter((p): p is string => Boolean(p));

      if (rootLabel && parts.length >= 1) {
        const nodes: ConceptNode[] = [];
        const edges: ConceptEdge[] = [];
        let root = runningNodes.find(
          (n) => n.label.toLowerCase() === rootLabel.toLowerCase()
        );
        if (!root) {
          root = {
            id: `node-${this.slugify(rootLabel)}-${Date.now()}`,
            label: rootLabel,
            type: runningNodes.length === 0 ? 'root' : 'category',
            depth: runningNodes.length === 0 ? 0 : 1,
            createdAt: Date.now(),
            color: '#6366f1',
          };
          nodes.push(root);
          if (anchorRootId && anchorRootId !== root.id) {
            edges.push({
              id: `edge-${anchorRootId}-${root.id}`,
              source: anchorRootId,
              target: root.id,
              relationType: 'parent-child',
              label: 'includes',
            });
          }
        }

        parts.slice(0, 5).forEach((childLabel, idx) => {
          const existing = runningNodes.find(
            (n) => n.label.toLowerCase() === childLabel.toLowerCase()
          );
          const child = existing || {
            id: `node-${this.slugify(childLabel)}-${Date.now()}-${idx}`,
            label: childLabel,
            type: 'entity' as const,
            depth: root!.depth + 1,
            createdAt: Date.now() + idx + 1,
            color: '#38bdf8',
          };
          if (!existing) nodes.push(child);
          if (
            !runningEdges.some(
              (e) => e.source === root!.id && e.target === child.id
            )
          ) {
            edges.push({
              id: `edge-${root!.id}-${child.id}`,
              source: root!.id,
              target: child.id,
              relationType: 'parent-child',
              label: 'covers',
            });
          }
        });

        return {
          nodes,
          edges,
          detectedPattern: 'hierarchy',
          matchedPhrases: [rootLabel, ...parts],
          explanation: `Extracted list structure under ${rootLabel}.`,
        };
      }
    }

    return this.extractTopConceptCluster(sentence, runningNodes, anchorRootId);
  }

  private extractTopConceptCluster(
    text: string,
    existingNodes: ConceptNode[],
    anchorRootId: string | null
  ): ExtractionResult {
    const keywords = this.extractKeyTerms(text, 4);
    if (keywords.length === 0) {
      return {
        nodes: [],
        edges: [],
        detectedPattern: 'unknown',
        matchedPhrases: [],
        explanation: 'No domain concepts identified.',
      };
    }

    const newNodes: ConceptNode[] = [];
    const newEdges: ConceptEdge[] = [];
    const baseTime = Date.now();

    // Reuse active root or create primary concept from strongest phrase
    let parentNode =
      (anchorRootId && existingNodes.find((n) => n.id === anchorRootId)) ||
      existingNodes.find((n) => n.type === 'root') ||
      existingNodes[0];

    const firstLabel = this.formatConceptLabel(keywords[0]);
    if (!parentNode && firstLabel) {
      parentNode = {
        id: `root-${this.slugify(firstLabel)}-${baseTime}`,
        label: firstLabel,
        type: 'root',
        depth: 0,
        createdAt: baseTime,
        color: '#6366f1',
      };
      newNodes.push(parentNode);
    }

    const remainingTerms =
      parentNode && firstLabel && parentNode.label.toLowerCase() === firstLabel.toLowerCase()
        ? keywords.slice(1)
        : keywords;

    remainingTerms.slice(0, 3).forEach((term, idx) => {
      const label = this.formatConceptLabel(term);
      if (!label) return;
      const alreadyExists = [...existingNodes, ...newNodes].some(
        (n) => n.label.toLowerCase() === label.toLowerCase()
      );
      if (alreadyExists) return;

      const child: ConceptNode = {
        id: `concept-${this.slugify(label)}-${baseTime + idx + 1}`,
        label,
        type: 'entity',
        depth: parentNode ? parentNode.depth + 1 : 1,
        createdAt: baseTime + idx + 1,
        color: '#8b5cf6',
      };
      newNodes.push(child);

      if (parentNode) {
        newEdges.push({
          id: `edge-${parentNode.id}-${child.id}`,
          source: parentNode.id,
          target: child.id,
          relationType: 'parent-child',
          label: 'relates to',
        });
      }
    });

    return {
      nodes: newNodes,
      edges: newEdges,
      detectedPattern: newNodes.length > 0 ? 'hierarchy' : 'unknown',
      matchedPhrases: newNodes.map((n) => n.label),
      explanation:
        newNodes.length > 0
          ? `Connected ${newNodes.length} key concepts.`
          : 'All extracted terms are already on the canvas.',
    };
  }

  private createBinaryPair(
    subjLabel: string,
    objLabel: string,
    pattern: ExtractionPattern,
    edgeLabel: string,
    subjType: ConceptNode['type'],
    objType: ConceptNode['type'],
    subjColor: string,
    objColor: string,
    existingNodes: ConceptNode[]
  ): ExtractionResult {
    const newNodes: ConceptNode[] = [];
    const newEdges: ConceptEdge[] = [];
    const ts = Date.now();

    let sNode = existingNodes.find(
      (n) => n.label.toLowerCase() === subjLabel.toLowerCase()
    );
    if (!sNode) {
      sNode = {
        id: `llm-${this.slugify(subjLabel)}-${ts}`,
        label: subjLabel,
        type: existingNodes.length === 0 ? 'root' : subjType,
        depth: existingNodes.length === 0 ? 0 : 1,
        createdAt: ts,
        color: existingNodes.length === 0 ? '#6366f1' : subjColor,
      };
      newNodes.push(sNode);
    }

    let oNode = existingNodes.find(
      (n) => n.label.toLowerCase() === objLabel.toLowerCase()
    );
    if (!oNode) {
      oNode = {
        id: `llm-${this.slugify(objLabel)}-${ts + 1}`,
        label: objLabel,
        type: objType,
        depth: sNode.depth + 1,
        createdAt: ts + 1,
        color: objColor,
      };
      newNodes.push(oNode);
    }

    newEdges.push({
      id: `edge-${sNode.id}-${oNode.id}`,
      source: sNode.id,
      target: oNode.id,
      relationType: pattern === 'cause-effect' ? 'cause-effect' : 'attribute',
      label: edgeLabel,
      animated: pattern === 'cause-effect',
    });

    return {
      nodes: newNodes,
      edges: newEdges,
      detectedPattern: pattern,
      matchedPhrases: [subjLabel, objLabel],
      explanation: `Mapped ${subjLabel} -> ${edgeLabel} -> ${objLabel}`,
    };
  }

  private decomposeDocumentSegments(
    rawText: string
  ): Array<{ isHeading: boolean; text: string }> {
    const lines = rawText.split(/\r?\n/);
    const out: Array<{ isHeading: boolean; text: string }> = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const mdHeading = line.match(/^#{1,3}\s+(.+)$/);
      const pageSlideHeading = line.match(/^(?:Slide|Page|Section)\s+\d+\s*:?\s*(.*)$/i);

      if (mdHeading && mdHeading[1].trim().length >= 3) {
        out.push({ isHeading: true, text: mdHeading[1].trim() });
        continue;
      }

      if (pageSlideHeading && pageSlideHeading[1].trim().length >= 3 && line.length < 70) {
        out.push({ isHeading: true, text: pageSlideHeading[1].trim() });
        continue;
      }

      // Clean bullet markers before sentence splitting
      const strippedBullet = line.replace(/^[-*•\u2022]\s+/, '').trim();
      const sentences = strippedBullet
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 6);

      for (const s of sentences) {
        out.push({ isHeading: false, text: s });
      }
    }

    return out.slice(0, 18); // Cap graph explosion on huge docs to clean readable size
  }

  private extractKeyTerms(text: string, maxTerms = 4): string[] {
    const words = text
      .replace(/[^a-zA-Z0-9\s-]/g, ' ')
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));

    if (words.length === 0) return [];

    // Score word pairs & distinct strong nouns
    const counts = new Map<string, number>();
    for (let i = 0; i < words.length; i++) {
      const single = words[i];
      if (!/^\d+$/.test(single)) {
        counts.set(single, (counts.get(single) || 0) + 1);
      }
      if (i + 1 < words.length) {
        const bigram = `${words[i]} ${words[i + 1]}`;
        counts.set(bigram, (counts.get(bigram) || 0) + 1.5);
      }
    }

    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([term]) => term);

    const chosen: string[] = [];
    for (const candidate of sorted) {
      const lower = candidate.toLowerCase();
      if (chosen.some((c) => c.toLowerCase().includes(lower) || lower.includes(c.toLowerCase()))) {
        continue;
      }
      chosen.push(candidate);
      if (chosen.length >= maxTerms) break;
    }

    return chosen;
  }

  private formatConceptLabel(raw: string): string | null {
    const cleaned = raw
      .replace(/^(the|a|an|this|that|these|those|some|many|our|their)\s+/i, '')
      .replace(/[,.;:!?]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 2) return null;
    const words = cleaned.split(' ').slice(0, 5);
    const capitalized = words
      .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
    return capitalized.length > 38 ? `${capitalized.slice(0, 35)}...` : capitalized;
  }

  private slugify(str: string): string {
    return (
      str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 18) || 'node'
    );
  }

  private featurize(text: string): string[] {
    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
    const feats = [...words];
    for (let i = 0; i < words.length - 1; i++) {
      feats.push(`${words[i]}_${words[i + 1]}`);
    }
    return feats;
  }

  private structuralBoost(text: string, intent: TrainableIntent): number {
    const lower = text.toLowerCase();
    switch (intent) {
      case 'hierarchy':
        return /\b(types of|categories|consists of|comprises|divided into|includes|layers)\b/.test(lower)
          ? 2.2
          : 0;
      case 'sequence':
        return /\b(first|then|next|finally|step \d+|pipeline|subsequently)\b/.test(lower)
          ? 2.2
          : 0;
      case 'comparison':
        return /\b(vs\.?|versus|difference between|whereas|while|contrast)\b/.test(lower)
          ? 2.4
          : 0;
      case 'cause-effect':
        return /\b(causes|leads to|triggers|results in|reduces|improves)\b/.test(lower)
          ? 2.2
          : 0;
      case 'attribute':
        return /\b(uses|requires|provides|supports|relies on|connects|features)\b/.test(lower)
          ? 2.0
          : 0;
      case 'definition':
        return /\b(defined as|refers to|means|acts as|serves as|represents)\b/.test(lower)
          ? 2.2
          : 0;
    }
  }

  private inferHeuristicIntent(sentence: string): TrainableIntent | null {
    const lower = sentence.toLowerCase();
    if (/\b(vs\.?|versus|whereas|difference between)\b/.test(lower)) return 'comparison';
    if (/\b(first|then|next|finally|step \d+)\b/.test(lower)) return 'sequence';
    if (/\b(causes|leads to|triggers|results in)\b/.test(lower)) return 'cause-effect';
    if (/\b(types of|categories of|consists of|comprises|divided into|includes)\b/.test(lower))
      return 'hierarchy';
    if (/\b(is defined as|refers to|acts as|serves as)\b/.test(lower)) return 'definition';
    if (/\b(uses|requires|provides|supports|relies on)\b/.test(lower)) return 'attribute';
    return null;
  }

  private trainModel(): void {
    this.vocab.clear();
    ALL_INTENTS.forEach((intent) => {
      this.intentDocCounts[intent] = 0;
      this.intentTokenCounts[intent] = {};
      this.intentTotalTokens[intent] = 0;
    });

    const corpus = [...BUILTIN_TRAINING_CORPUS, ...this.customSamples];

    for (const sample of corpus) {
      this.intentDocCounts[sample.intent]++;
      const tokens = this.featurize(sample.text);
      for (const tok of tokens) {
        this.vocab.add(tok);
        this.intentTokenCounts[sample.intent][tok] =
          (this.intentTokenCounts[sample.intent][tok] || 0) + 1;
        this.intentTotalTokens[sample.intent]++;
      }
    }

    // Evaluate training self-consistency accuracy on built-in benchmark subset
    let correct = 0;
    const evalSubset = corpus.slice(0, Math.min(corpus.length, 48));
    for (const sample of evalSubset) {
      const pred = this.predictIntentRaw(sample.text);
      if (pred === sample.intent) correct++;
    }
    this.accuracyEstimate =
      evalSubset.length > 0 ? Number((correct / evalSubset.length).toFixed(3)) : 0.9;
    this.lastTrainedAt = Date.now();
  }

  private predictIntentRaw(text: string): TrainableIntent {
    const tokens = this.featurize(text);
    const totalDocs = Math.max(
      1,
      BUILTIN_TRAINING_CORPUS.length + this.customSamples.length
    );
    const vocabSize = Math.max(1, this.vocab.size);
    let bestIntent: TrainableIntent = 'hierarchy';
    let bestScore = -Infinity;

    for (const intent of ALL_INTENTS) {
      let score = Math.log((this.intentDocCounts[intent] + 0.5) / (totalDocs + 3));
      const denom = this.intentTotalTokens[intent] + vocabSize;
      const counts = this.intentTokenCounts[intent];
      for (const tok of tokens) {
        score += Math.log(((counts[tok] || 0) + 1) / denom);
      }
      if (score > bestScore) {
        bestScore = score;
        bestIntent = intent;
      }
    }
    return bestIntent;
  }

  private saveCustomTraining(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(CUSTOM_TRAINING_KEY, JSON.stringify(this.customSamples));
    } catch (err) {
      logger.warn('PersonalLLM', 'Could not persist custom training samples', err);
    }
  }

  private loadCustomTraining(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(CUSTOM_TRAINING_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.customSamples = parsed.filter(
          (item) =>
            item &&
            typeof item.text === 'string' &&
            ALL_INTENTS.includes(item.intent)
        );
      }
    } catch (err) {
      logger.error('PersonalLLM', 'Failed loading persisted training samples, resetting', err);
      this.customSamples = [];
    }
  }
}

export const personalLLM = new PersonalMindLinksLLM();
