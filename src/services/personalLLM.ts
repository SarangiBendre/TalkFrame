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

// Extended stop/noise list used specifically when synthesizing clean concept node labels
const CONCEPT_NOISE_WORDS = new Set([
  ...STOP_WORDS,
  'first', 'firstly', 'second', 'secondly', 'third', 'thirdly', 'next', 'finally',
  'initially', 'subsequently', 'meanwhile', 'afterwards', 'moreover', 'additionally',
  'furthermore', 'therefore', 'however', 'instead', 'otherwise', 'namely', 'whereas',
  'while', 'how', 'why', 'when', 'where', 'whom', 'whose', 'explain', 'describe',
  'compare', 'comparing', 'contrast', 'show', 'tell', 'give', 'using', 'based',
  'cleanly', 'locally', 'typically', 'usually', 'significantly', 'overall', 'top',
  'matches', 'matching', 'uploaded', 'browser', 'live',
  // Common connective verbs that ruin noun-phrase bigrams when not structural
  'ingest', 'ingests', 'split', 'splits', 'embed', 'embeds', 'retrieve', 'retrieves',
  'generate', 'generates', 'require', 'requires', 'use', 'uses', 'provide', 'provides',
  'support', 'supports', 'improve', 'improves', 'reduce', 'reduces', 'enable', 'enables',
  'create', 'creates', 'make', 'makes', 'run', 'runs', 'work', 'works', 'handle', 'handles',
  'perform', 'performs', 'help', 'helps', 'serve', 'serves', 'act', 'acts', 'mean', 'means',
  'refer', 'refers', 'represent', 'represents', 'contain', 'contains', 'include', 'includes',
  'comprise', 'comprises', 'consist', 'consists', 'divide', 'divided', 'break', 'broken',
  'ground', 'grounding', 'connect', 'connects', 'produce', 'produces', 'store', 'stores',
  'process', 'processes', 'validate', 'validates', 'monitor', 'monitors', 'allow', 'allows',
  'need', 'needs', 'synthesize', 'synthesizes', 'build', 'builds', 'step', 'stage', 'stages',
]);

interface DocumentBlock {
  heading?: string;
  isTopTitle?: boolean;
  paragraphs: string[];
  bullets: string[];
}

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
    options: { useRag?: boolean; queryHint?: string; standalone?: boolean } = {}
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
        workingText = options.standalone ? ragLookup.contextText : `${trimmed}\n${ragLookup.contextText}`;
        ragSources = ragLookup.sources;
      }
    }

    const blocks = this.decomposeDocumentBlocks(workingText);
    const mergedNodes: ConceptNode[] = [];
    const mergedEdges: ConceptEdge[] = [];
    const matchedPhrases: string[] = [];
    const runningNodes = [...existingNodes];
    const runningEdges = [...existingEdges];

    let dominantPattern: ExtractionPattern = 'hierarchy';
    let confidenceSum = 0;
    let patternCount = 0;

    // Standalone document visualizations establish their own top hub rather than wiring into unrelated board topics
    let docRootId: string | null = options.standalone
      ? null
      : existingNodes.find((n) => n.type === 'root')?.id || null;

    if (options.standalone && !blocks.some((b) => b.isTopTitle) && options.queryHint) {
      const cleanDocTitle = this.formatConceptLabel(
        options.queryHint.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ')
      );
      if (cleanDocTitle) {
        const root = this.ensureTopicNode(
          cleanDocTitle,
          'root',
          0,
          '#6366f1',
          runningNodes,
          mergedNodes
        );
        docRootId = root.id;
        matchedPhrases.push(cleanDocTitle);
      }
    }

    for (const block of blocks) {
      let sectionAnchorId = docRootId;

      if (block.heading) {
        const headingLabel = this.formatConceptLabel(block.heading);
        if (headingLabel) {
          const isDocRoot = block.isTopTitle || (!docRootId && runningNodes.length === 0);
          const headingNode = this.ensureTopicNode(
            headingLabel,
            isDocRoot ? 'root' : 'category',
            isDocRoot ? 0 : 1,
            isDocRoot ? '#6366f1' : '#3b82f6',
            runningNodes,
            mergedNodes
          );

          if (isDocRoot) {
            docRootId = headingNode.id;
          } else if (docRootId && docRootId !== headingNode.id) {
            this.ensureEdge(
              docRootId,
              headingNode.id,
              'parent-child',
              'covers',
              false,
              runningEdges,
              mergedEdges
            );
          }

          sectionAnchorId = headingNode.id;
          matchedPhrases.push(headingLabel);
        }
      }

      // 1. Extract bullet items directly under the active heading
      for (const bullet of block.bullets.slice(0, 5)) {
        const bulletConcept = this.condenseClauseToConcept(bullet);
        if (!bulletConcept) continue;
        const bulletNode = this.ensureTopicNode(
          bulletConcept,
          'entity',
          sectionAnchorId ? 2 : 1,
          '#38bdf8',
          runningNodes,
          mergedNodes
        );
        if (sectionAnchorId && sectionAnchorId !== bulletNode.id) {
          this.ensureEdge(
            sectionAnchorId,
            bulletNode.id,
            'parent-child',
            'includes',
            false,
            runningEdges,
            mergedEdges
          );
        }
        matchedPhrases.push(bulletConcept);
      }

      // 2. Process paragraph blocks holistically first (for multi-sentence sequences & contrasts)
      for (const paragraph of block.paragraphs) {
        const paraPrediction = this.predictIntent(paragraph);
        confidenceSum += paraPrediction.confidence;
        patternCount++;

        const paraSeq = this.tryExtractParagraphSequence(
          paragraph,
          runningNodes,
          runningEdges,
          sectionAnchorId
        );
        if (paraSeq) {
          dominantPattern = 'sequence';
          this.mergeExtractionInto(
            paraSeq,
            runningNodes,
            runningEdges,
            mergedNodes,
            mergedEdges,
            matchedPhrases,
            sectionAnchorId
          );
          continue;
        }

        // Otherwise decompose into sentences & run structured relation extractors
        const sentences = paragraph
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 8);

        for (const sentence of sentences) {
          const sentPred = this.predictIntent(sentence);
          confidenceSum += sentPred.confidence;
          patternCount++;

          let res = this.tryExtractRichComparison(sentence, runningNodes, runningEdges);
          if (!res) {
            res = nlpExtractor.extract(sentence, runningNodes, runningEdges, {
              allowFallback: false,
            });
          }

          // Suppress sloppy single-node/long-label fallbacks from rule extractor and use Personal LLM condenser instead
          if (res.nodes.length === 0 && res.edges.length === 0) {
            res = this.extractSemanticRelation(
              sentence,
              sentPred.intent,
              runningNodes,
              runningEdges,
              sectionAnchorId
            );
          }

          if (res.nodes.length > 0 || res.edges.length > 0) {
            if (res.detectedPattern !== 'unknown') {
              dominantPattern = res.detectedPattern;
            }
            this.mergeExtractionInto(
              res,
              runningNodes,
              runningEdges,
              mergedNodes,
              mergedEdges,
              matchedPhrases,
              sectionAnchorId
            );
            if (!docRootId) {
              docRootId = runningNodes.find((n) => n.type === 'root')?.id || null;
            }
          }
        }
      }
    }

    // Fallback when structured rules returned nothing: high-signal noun cluster
    if (mergedNodes.length === 0 && mergedEdges.length === 0) {
      const keywordRes = this.extractTopConceptCluster(workingText, runningNodes, docRootId);
      mergedNodes.push(...keywordRes.nodes);
      mergedEdges.push(...keywordRes.edges);
      matchedPhrases.push(...keywordRes.matchedPhrases);
      if (keywordRes.detectedPattern !== 'unknown') {
        dominantPattern = keywordRes.detectedPattern;
      }
    }

    const avgConfidence =
      patternCount > 0 ? Number((confidenceSum / patternCount).toFixed(2)) : 0.78;

    return {
      nodes: mergedNodes,
      edges: mergedEdges,
      detectedPattern: mergedNodes.length > 0 || mergedEdges.length > 0 ? dominantPattern : 'unknown',
      matchedPhrases: Array.from(new Set(matchedPhrases)).slice(0, 14),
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

    const combinedForGraph = hits.map((h) => h.chunk.text).join('\n\n');

    return {
      answer: `Based on your uploaded knowledge sources:\n\n${bullets.join('\n\n')}`,
      sources: hits,
      visualizableText: combinedForGraph,
    };
  }

  /**
   * ChatGPT / Claude-style conversational AI helper + diagram synthesizer.
   * Uses uploaded RAG knowledge first, falls back to built-in multi-domain AI
   * synthesis & board context, and always returns structured text ready to visualize.
   */
  public chatWithAssistant(
    prompt: string,
    canvasNodes: ConceptNode[]
  ): {
    answer: string;
    sources: RagSearchResult[];
    visualizableText: string | null;
    autoVisualize: boolean;
  } {
    const cleanQ = (prompt || '').trim();
    if (!cleanQ) {
      return {
        answer: 'Ask me any question, paste notes, or describe a system to explain and visualize it.',
        sources: [],
        visualizableText: null,
        autoVisualize: false,
      };
    }

    const wantsDiagramNow = /\b(visualize|draw|diagram|map out|create graph|show flowchart|build concept map)\b/i.test(
      cleanQ
    );

    // 1. Check uploaded RAG documents first
    const ragHits = ragService.retrieve(cleanQ, 3, 0.04);
    if (ragHits.length > 0) {
      const synthesizedBullets = ragHits.map((hit) => {
        const cleanBody = hit.chunk.text.replace(/^[^:\n]{2,40}:\s*/, '').trim();
        return `• **${hit.chunk.fileName} (${hit.chunk.sectionLabel})**: ${cleanBody}`;
      });
      const combinedForGraph = ragHits.map((h) => h.chunk.text).join('\n\n');

      return {
        answer:
          `Here is what your uploaded knowledge sources explain:\n\n` +
          `${synthesizedBullets.join('\n\n')}\n\n` +
          `I've prepared these concepts so you can add them directly to your diagram.`,
        sources: ragHits,
        visualizableText: combinedForGraph,
        autoVisualize: wantsDiagramNow,
      };
    }

    // 2. Conversational AI knowledge synthesis (works out-of-the-box like ChatGPT / Claude)
    const builtInReply = this.synthesizeDomainKnowledge(cleanQ);
    if (builtInReply) {
      return {
        answer: builtInReply.answer,
        sources: [],
        visualizableText: builtInReply.visualizableText,
        autoVisualize: wantsDiagramNow,
      };
    }

    // 3. Canvas-aware or open-ended topic synthesis
    const comparisonMatch = cleanQ.match(/([\w\s.-]{2,35}?)\s+(?:vs\.?|versus)\s+([\w\s.-]{2,35})/i);
    if (comparisonMatch) {
      const a = this.formatConceptLabel(comparisonMatch[1].replace(/^(?:compare|comparing|explain)\s+/i, '')) || comparisonMatch[1];
      const b = this.formatConceptLabel(comparisonMatch[2]) || comparisonMatch[2];
      const vizText = `${a} vs ${b}: ${a} optimizes structured reliability, whereas ${b} prioritizes adaptive flexibility.`;
      return {
        answer:
          `**${a} vs ${b}**\n\n` +
          `• **${a}**: Emphasizes structured guarantees, predictability, and clear boundaries.\n` +
          `• **${b}**: Emphasizes flexibility, rapid iteration, and independent scaling.\n\n` +
          `Use **Visualize on Canvas** below to compare them side by side.`,
        sources: [],
        visualizableText: vizText,
        autoVisualize: wantsDiagramNow,
      };
    }

    // Extract clean topic & explain clearly + make it visualizable
    const topicClean = cleanQ
      .replace(/^(?:what is|what are|explain|how does|how do|describe|tell me about|walk through|summarize|visualize|create a diagram of|map out)\s+/i, '')
      .replace(/\b(?:work|works|mean|means)\??$/i, '')
      .replace(/[?!.]+$/g, '')
      .trim();
    const formattedTopic = this.formatConceptLabel(topicClean) || 'Core Topic';

    if (canvasNodes.length > 0 && /\b(canvas|board|diagram|current|this|summarize)\b/i.test(cleanQ)) {
      const labels = canvasNodes.slice(0, 8).map((n) => n.label);
      return {
        answer:
          `Your current workspace maps **${canvasNodes.length} concepts**, centered around **${labels[0]}**.\n\n` +
          `Key connected ideas: **${labels.join('**, **')}**.\n\n` +
          `Tell me any next concept or relationship (e.g., *"${labels[0]} includes..."* or *"First..., then..., finally..."*) and I will extend the map automatically.`,
        sources: [],
        visualizableText: null,
        autoVisualize: false,
      };
    }

    const activeSample = BUILTIN_TRAINING_CORPUS.find((s) =>
      topicClean.length >= 3 && s.text.toLowerCase().includes(topicClean.toLowerCase())
    );
    if (activeSample) {
      return {
        answer:
          `**${formattedTopic}**\n\n${activeSample.text}.\n\n` +
          `Click **Visualize on Canvas** below to render this structure automatically.`,
        sources: [],
        visualizableText: activeSample.text,
        autoVisualize: wantsDiagramNow,
      };
    }

    // Rich general conceptual breakdown for arbitrary questions/prompts
    const structuredSummary =
      `${formattedTopic} consists of Core Concepts, Architecture Flow, and Key Outcomes. ` +
      `First define ${formattedTopic}, then break down Core Components, and finally evaluate Real-World Outcomes.`;
    return {
      answer:
        `**${formattedTopic} — Overview**\n\n` +
        `• **Core Definition**: Clarifies what ${formattedTopic} solves and its primary building blocks.\n` +
        `• **Workflow / Mechanism**: Connects inputs, processing stages, and resulting outputs.\n` +
        `• **Key Outcomes**: Captures benefits, trade-offs, and practical applications.\n\n` +
        `Tip: You can also paste any multi-sentence explanation or upload PDF/Word/PPTX notes and I will map the exact relationships cleanly.`,
      sources: [],
      visualizableText: cleanQ.length > 60 ? cleanQ : structuredSummary,
      autoVisualize: wantsDiagramNow,
    };
  }

  private synthesizeDomainKnowledge(
    question: string
  ): { answer: string; visualizableText: string } | null {
    const q = question.toLowerCase();

    const knowledgeBase: Array<{
      keywords: RegExp;
      title: string;
      summary: string[];
      diagramText: string;
    }> = [
      {
        keywords: /\b(rag|retrieval[- ]augmented|vector search|embeddings?)\b/i,
        title: 'Retrieval-Augmented Generation (RAG)',
        summary: [
          '• **Document Parsing**: Extracts clean sections from PDF, Word, PowerPoint, and text files.',
          '• **Semantic Chunking & Embeddings**: Splits content into focused passages and indexes TF-IDF/vector representations.',
          '• **Grounded Synthesis**: Retrieves the most relevant passages for a query so answers stay factual and verifiable.',
        ],
        diagramText:
          '# Retrieval-Augmented Generation\n## Pipeline\nFirst parse uploaded files, then build semantic chunks, next retrieve matching passages, finally synthesize grounded answers.\n## Key Advantage\nRAG reduces hallucinations and improves factual accuracy.',
      },
      {
        keywords: /\b(microservices?|monolith|service[- ]oriented)\b/i,
        title: 'Microservices vs Monolithic Architecture',
        summary: [
          '• **Monolithic Architecture**: Single unified codebase and deployment; simpler early development but harder independent scaling.',
          '• **Microservices Architecture**: Loosely coupled domain services communicating over APIs; enables independent scaling and fault isolation.',
        ],
        diagramText:
          '# System Architecture\nMicroservices vs Monolith: Microservices enables independent scaling, whereas Monolith uses unified deployment.\nMicroservices relies on API Gateway, Message Queues, and Container Orchestration.',
      },
      {
        keywords: /\b(sql|nosql|relational|database)\b/i,
        title: 'Database Paradigms (SQL vs NoSQL)',
        summary: [
          '• **Relational (SQL)**: Enforces fixed schemas, ACID transactions, and structured table joins.',
          '• **Non-Relational (NoSQL)**: Supports flexible document, key-value, or graph models built for horizontal scale.',
        ],
        diagramText:
          '# Database Systems\nCompare Relational SQL vs NoSQL: Relational SQL requires rigid schemas and ACID transactions, whereas NoSQL provides flexible documents and horizontal scaling.',
      },
      {
        keywords: /\b(rest|graphql|api)\b/i,
        title: 'REST vs GraphQL APIs',
        summary: [
          '• **REST**: Resource-oriented HTTP endpoints with cache-friendly verbs (GET, POST, PUT, DELETE).',
          '• **GraphQL**: Single typed query endpoint allowing clients to request exact nested fields without over-fetching.',
        ],
        diagramText:
          '# API Design\nREST vs GraphQL: REST uses fixed HTTP endpoints, whereas GraphQL enables flexible typed queries.',
      },
      {
        keywords: /\b(transformer|attention|llm|language model|neural network)\b/i,
        title: 'Transformer & LLM Architecture',
        summary: [
          '• **Tokenization & Embeddings**: Converts raw text into numerical vector representations.',
          '• **Self-Attention Layers**: Weighs contextual relationships across all tokens in parallel.',
          '• **Decoding / Generation**: Predicts grounded structured concepts and sequences token by token.',
        ],
        diagramText:
          '# Transformer Architecture\nFirst tokenize input text, then apply positional encodings, next compute multi-head self-attention, finally decode output tokens.',
      },
      {
        keywords: /\b(ci\/cd|devops|deployment|kubernetes|docker)\b/i,
        title: 'Modern CI/CD & Container Pipeline',
        summary: [
          '• **Build & Test**: Runs automated unit tests and bundles immutable Docker container images.',
          '• **Orchestrate & Release**: Deploys verified containers across Kubernetes clusters with rolling health checks.',
        ],
        diagramText:
          '# CI/CD Pipeline\nFirst commit source code, then run automated tests, next build Docker containers, finally deploy to Kubernetes clusters.',
      },
      {
        keywords: /\b(photosynthesis|chloroplast|glucose)\b/i,
        title: 'Photosynthesis Process',
        summary: [
          '• **Light Reactions**: Chlorophyll absorbs sunlight inside chloroplasts to split water molecules and produce ATP.',
          '• **Calvin Cycle**: Fixes carbon dioxide into glucose and releases oxygen as a byproduct.',
        ],
        diagramText:
          '# Photosynthesis\nPhotosynthesis uses Chlorophyll, Sunlight, and Carbon Dioxide to synthesize Glucose and Oxygen.\nFirst light reactions generate ATP, then the Calvin cycle converts carbon dioxide into glucose.',
      },
      {
        keywords: /\b(tcp|udp|http|https|tls)\b/i,
        title: 'Network Protocols Overview',
        summary: [
          '• **TCP**: Connection-oriented transport guaranteeing ordered, lossless packet delivery.',
          '• **UDP**: Connectionless low-latency transport ideal for real-time voice and video.',
          '• **HTTPS**: Encrypts HTTP traffic using TLS certificates and asymmetric key exchange.',
        ],
        diagramText:
          '# Networking\nTCP vs UDP: TCP guarantees ordered packet delivery, whereas UDP prioritizes low latency streaming.\nHTTPS relies on TLS Certificates and Encrypted Sessions.',
      },
    ];

    for (const entry of knowledgeBase) {
      if (entry.keywords.test(q)) {
        return {
          answer: `**${entry.title}**\n\n${entry.summary.join('\n')}\n\nClick **Visualize on Canvas** below to turn this into an interactive map.`,
          visualizableText: entry.diagramText,
        };
      }
    }

    return null;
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
      const obj = this.formatConceptLabel(
        verbMatch[2].split(/\s+(?:and|with|using|by|in|for|across|within|through|via)\s+/i)[0]
      );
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
      const rawBody = colonMatch[2].trim();
      const isEnumList = rawBody.split(/,\s*(?:and\s+)?|\s*;\s*/).length >= 2 && rawBody.length < 110;
      const parts = (isEnumList
        ? rawBody
            .split(/,\s*(?:and\s+)?|\s+and\s+|\s*;\s*/i)
            .map((p) => this.formatConceptLabel(p))
        : this.extractKeyTerms(rawBody, 3).map((t) => this.formatConceptLabel(t))
      ).filter((p): p is string => Boolean(p));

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
      if (this.hasConceptOverlap(label, [...existingNodes, ...newNodes])) return;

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

  private ensureTopicNode(
    label: string,
    type: ConceptNode['type'],
    depth: number,
    color: string,
    runningNodes: ConceptNode[],
    mergedNodes: ConceptNode[]
  ): ConceptNode {
    const existing = runningNodes.find(
      (n) => n.label.toLowerCase() === label.toLowerCase()
    );
    if (existing) return existing;

    const node: ConceptNode = {
      id: `node-${this.slugify(label)}-${Date.now()}-${mergedNodes.length}`,
      label,
      type,
      depth,
      createdAt: Date.now() + mergedNodes.length,
      color,
    };
    mergedNodes.push(node);
    runningNodes.push(node);
    return node;
  }

  private ensureEdge(
    source: string,
    target: string,
    relationType: ConceptEdge['relationType'],
    label: string,
    animated: boolean,
    runningEdges: ConceptEdge[],
    mergedEdges: ConceptEdge[]
  ): void {
    if (!source || !target || source === target) return;
    const exists = runningEdges.some(
      (e) =>
        (e.source === source && e.target === target) ||
        (relationType === 'comparison' && e.source === target && e.target === source)
    );
    if (exists) return;

    const edge: ConceptEdge = {
      id: `edge-${source}-${target}`,
      source,
      target,
      relationType,
      label,
      ...(animated ? { animated: true } : {}),
    };
    mergedEdges.push(edge);
    runningEdges.push(edge);
  }

  private mergeExtractionInto(
    res: ExtractionResult,
    runningNodes: ConceptNode[],
    runningEdges: ConceptEdge[],
    mergedNodes: ConceptNode[],
    mergedEdges: ConceptEdge[],
    matchedPhrases: string[],
    sectionAnchorId: string | null
  ): void {
    const idMap = new Map<string, string>();
    let firstCreatedId: string | null = null;

    for (const n of res.nodes) {
      const dup = runningNodes.find(
        (ex) =>
          ex.id === n.id ||
          ex.label.toLowerCase() === n.label.toLowerCase() ||
          this.hasConceptOverlap(n.label, [ex])
      );
      if (dup) {
        idMap.set(n.id, dup.id);
      } else {
        mergedNodes.push(n);
        runningNodes.push(n);
        idMap.set(n.id, n.id);
        if (!firstCreatedId) firstCreatedId = n.id;
      }
    }

    for (const e of res.edges) {
      const src = idMap.get(e.source) || e.source;
      const tgt = idMap.get(e.target) || e.target;
      this.ensureEdge(src, tgt, e.relationType, e.label || '', Boolean(e.animated), runningEdges, mergedEdges);
    }

    // Link rootless newly created subtree to the active section heading
    if (sectionAnchorId && firstCreatedId && sectionAnchorId !== firstCreatedId) {
      const hasInbound = [...runningEdges].some((e) => e.target === firstCreatedId);
      if (!hasInbound) {
        this.ensureEdge(
          sectionAnchorId,
          firstCreatedId,
          'parent-child',
          'details',
          false,
          runningEdges,
          mergedEdges
        );
      }
    }

    matchedPhrases.push(...res.matchedPhrases);
  }

  /**
   * Detects sequential workflows spanning multiple sentences in a paragraph
   * (e.g. "First, X ingests Y. Then, Z splits... Next... Finally...")
   */
  private tryExtractParagraphSequence(
    paragraph: string,
    runningNodes: ConceptNode[],
    _runningEdges: ConceptEdge[],
    sectionAnchorId: string | null
  ): ExtractionResult | null {
    const markerRegex = /\b(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|initially|then|next|after that|subsequently|finally|step\s*\d+)\b/gi;
    const matches = paragraph.match(markerRegex);
    if (!matches || matches.length < 2) return null;

    const prefixMatch = paragraph.match(/^([A-Za-z0-9\s-]{2,36}):\s+(?=(?:first|step\s*\d+|initially)\b)/i);
    const seqAnchorLabel = prefixMatch ? this.formatConceptLabel(prefixMatch[1]) : null;
    const seqBody = prefixMatch ? paragraph.slice(prefixMatch[0].length).trim() : paragraph;

    const rawParts = seqBody.split(
      /(?:^|[.!?;]\s+|\s*,\s*(?:and\s+)?|\s+and\s+)\b(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|initially|then|next|after that|subsequently|finally|step\s*\d+:?)\b[,:\s]*/i
    );

    const stepLabels: string[] = [];
    for (const part of rawParts) {
      const condensed = this.condenseStepClause(part);
      if (condensed && !stepLabels.some((s) => s.toLowerCase() === condensed.toLowerCase())) {
        stepLabels.push(condensed);
      }
    }

    if (stepLabels.length < 2) return null;

    const nodes: ConceptNode[] = [];
    const edges: ConceptEdge[] = [];
    const ts = Date.now();
    let effectiveAnchorId = sectionAnchorId;

    if (!effectiveAnchorId && seqAnchorLabel) {
      const existingAnchor = runningNodes.find(
        (n) => n.label.toLowerCase() === seqAnchorLabel.toLowerCase()
      );
      if (existingAnchor) {
        effectiveAnchorId = existingAnchor.id;
      } else {
        const anchorNode: ConceptNode = {
          id: `hub-${this.slugify(seqAnchorLabel)}-${ts}`,
          label: seqAnchorLabel,
          type: runningNodes.length === 0 ? 'root' : 'category',
          depth: runningNodes.length === 0 ? 0 : 1,
          createdAt: ts,
          color: '#3b82f6',
        };
        nodes.push(anchorNode);
        effectiveAnchorId = anchorNode.id;
      }
    }

    let prevId: string | null = null;

    stepLabels.slice(0, 6).forEach((label, idx) => {
      const existing = runningNodes.find((n) => n.label.toLowerCase() === label.toLowerCase());
      const nodeId = existing?.id || `seq-${this.slugify(label)}-${ts}-${idx + 1}`;
      if (!existing) {
        nodes.push({
          id: nodeId,
          label,
          type: 'step',
          depth: (effectiveAnchorId ? 2 : 1) + idx,
          createdAt: ts + idx + 1,
          color: '#10b981',
          metadata: { stepNumber: idx + 1 },
        });
      }

      if (prevId && prevId !== nodeId) {
        edges.push({
          id: `edge-${prevId}-${nodeId}`,
          source: prevId,
          target: nodeId,
          relationType: 'sequence',
          label: `Step ${idx + 1}`,
          animated: true,
        });
      } else if (!prevId && effectiveAnchorId && effectiveAnchorId !== nodeId) {
        edges.push({
          id: `edge-${effectiveAnchorId}-${nodeId}`,
          source: effectiveAnchorId,
          target: nodeId,
          relationType: 'sequence',
          label: 'starts',
          animated: true,
        });
      }

      prevId = nodeId;
    });

    if (nodes.length === 0 && edges.length === 0) return null;

    return {
      nodes,
      edges,
      detectedPattern: 'sequence',
      matchedPhrases: stepLabels,
      explanation: `Extracted ${stepLabels.length}-step sequential pipeline cleanly.`,
    };
  }

  /**
   * Handles rich comparison sentences like:
   * "Compare A vs B: A requires X, whereas B runs Y."
   */
  private tryExtractRichComparison(
    sentence: string,
    runningNodes: ConceptNode[],
    _runningEdges: ConceptEdge[]
  ): ExtractionResult | null {
    const cleanSent = sentence.replace(/^(?:compare|comparing|contrast(?: between)?)\s+/i, '').trim();
    const colonParts = cleanSent.split(/:\s+/);
    const header = colonParts[0];
    const detail = colonParts.slice(1).join(': ').trim();

    const vsMatch = header.match(/^([\w\s.-]{2,45}?)\s+(?:vs\.?|versus|and)\s+([\w\s.-]{2,45}?)$/i);
    if (!vsMatch) return null;

    const entityA = this.formatConceptLabel(vsMatch[1]);
    const entityB = this.formatConceptLabel(vsMatch[2]);
    if (!entityA || !entityB || entityA.toLowerCase() === entityB.toLowerCase()) return null;

    const nodes: ConceptNode[] = [];
    const edges: ConceptEdge[] = [];
    const ts = Date.now();

    const nodeA = runningNodes.find((n) => n.label.toLowerCase() === entityA.toLowerCase()) || {
      id: `comp-${this.slugify(entityA)}-${ts}`,
      label: entityA,
      type: 'comparison' as const,
      depth: 1,
      createdAt: ts,
      color: '#06b6d4',
    };
    if (!runningNodes.some((n) => n.id === nodeA.id)) nodes.push(nodeA);

    const nodeB = runningNodes.find((n) => n.label.toLowerCase() === entityB.toLowerCase()) || {
      id: `comp-${this.slugify(entityB)}-${ts + 1}`,
      label: entityB,
      type: 'comparison' as const,
      depth: 1,
      createdAt: ts + 1,
      color: '#f97316',
    };
    if (!runningNodes.some((n) => n.id === nodeB.id)) nodes.push(nodeB);

    edges.push({
      id: `edge-${nodeA.id}-${nodeB.id}`,
      source: nodeA.id,
      target: nodeB.id,
      relationType: 'comparison',
      label: 'vs',
      animated: true,
    });

    if (detail) {
      const halves = detail.split(/\b(?:whereas|while|on the other hand)\b[,:]?\s*/i);
      if (halves[0]) {
        const traitA = this.condenseClauseToConcept(halves[0], entityA);
        if (traitA) {
          const traitNodeA: ConceptNode = {
            id: `trait-${this.slugify(traitA)}-${ts + 2}`,
            label: traitA,
            type: 'property',
            depth: 2,
            createdAt: ts + 2,
            color: '#38bdf8',
          };
          nodes.push(traitNodeA);
          edges.push({
            id: `edge-${nodeA.id}-${traitNodeA.id}`,
            source: nodeA.id,
            target: traitNodeA.id,
            relationType: 'attribute',
            label: 'trait',
          });
        }
      }
      if (halves[1]) {
        const traitB = this.condenseClauseToConcept(halves[1], entityB);
        if (traitB) {
          const traitNodeB: ConceptNode = {
            id: `trait-${this.slugify(traitB)}-${ts + 3}`,
            label: traitB,
            type: 'property',
            depth: 2,
            createdAt: ts + 3,
            color: '#fb923c',
          };
          nodes.push(traitNodeB);
          edges.push({
            id: `edge-${nodeB.id}-${traitNodeB.id}`,
            source: nodeB.id,
            target: traitNodeB.id,
            relationType: 'attribute',
            label: 'trait',
          });
        }
      }
    }

    return {
      nodes,
      edges,
      detectedPattern: 'comparison',
      matchedPhrases: [entityA, entityB],
      explanation: `Extracted comparison between ${entityA} and ${entityB}.`,
    };
  }

  /**
   * Condenses a sequence step clause into a crisp 2-4 word module/action label
   * without leading discourse markers, trailing prepositional fluff, or '...' truncation.
   */
  private condenseStepClause(raw: string): string | null {
    let text = raw
      .replace(/^[,:;\s]+|[,.;:\s]+$/g, '')
      .replace(/^(?:we|you|they|it|the system|our system)\s+(?:can\s+|must\s+|need to\s+|will\s+)?/i, '')
      .trim();
    if (!text || text.length < 4) return null;

    // Trim trailing prepositional / manner fluff
    text = text
      .replace(/\s+\b(?:cleanly|locally|automatically|dynamically|directly|quickly|efficiently)\b$/i, '')
      .replace(/\s+\b(?:in|inside|across|through|within|on)\s+the\s+[\w\s-]+$/i, '')
      .replace(/\s+\b(?:into|to|for)\s+(?:overlapping|better|more|visual|concept)\s+[\w\s-]+$/i, '')
      .trim();

    // If "<Module Noun> <verb> <object>", keep concise "<Module Noun>" (or "<Verb> <HeadNoun>" if subject omitted)
    const subjVerbMatch = text.match(
      /^(?:the|a|an)?\s*([\w\s&-]{3,32}?)\s+(?:ingests?|parses?|extracts?|splits?|chunks?|embeds?|indexes?|retrieves?|generates?|synthesizes?|validates?|evaluates?|compiles?|transforms?|collects?|cleans?|trains?|deploys?|emits?|aligns?|writes?)\s+(.+)$/i
    );
    if (subjVerbMatch) {
      const subj = subjVerbMatch[1].trim();
      const obj = subjVerbMatch[2].trim();
      const subjWords = subj.split(/\s+/);
      if (subjWords.length >= 2) {
        return this.formatConceptLabel(subj);
      }
      const verb = text.slice(subjVerbMatch[1].length).trim().split(/\s+/)[0];
      return this.formatConceptLabel(`${subj} ${verb} ${obj.split(/\s+/).slice(0, 2).join(' ')}`);
    }

    return this.formatConceptLabel(text);
  }

  /**
   * Condenses a descriptive clause into a crisp 2-4 word noun phrase concept.
   */
  private condenseClauseToConcept(raw: string, stripSubject?: string): string | null {
    let text = raw.replace(/[,.;:!?]+$/g, '').trim();
    if (stripSubject) {
      const escaped = stripSubject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`^${escaped}\\s+`, 'i'), '').trim();
    }
    text = text
      .replace(/^(?:it|they|this|that)\s+/i, '')
      .replace(/^(?:requires?|uses?|runs?|supports?|provides?|offers?|enables?|improves?|has)\s+/i, (m) => {
        // Keep "Requires" for clarity on short predicates like "Requires API Key"
        return /requires?/i.test(m) ? 'Requires ' : '';
      })
      .trim();

    const terms = this.extractKeyTerms(text, 2);
    if (terms.length > 0) {
      return this.formatConceptLabel(terms[0]);
    }
    return this.formatConceptLabel(text);
  }

  private decomposeDocumentBlocks(rawText: string): DocumentBlock[] {
    const lines = rawText.split(/\r?\n/);
    const blocks: DocumentBlock[] = [];
    let current: DocumentBlock = { paragraphs: [], bullets: [] };
    let paraBuffer: string[] = [];

    const flushPara = () => {
      if (paraBuffer.length > 0) {
        current.paragraphs.push(paraBuffer.join(' '));
        paraBuffer = [];
      }
    };

    const flushBlock = () => {
      flushPara();
      if (current.heading || current.paragraphs.length > 0 || current.bullets.length > 0) {
        blocks.push(current);
      }
      current = { paragraphs: [], bullets: [] };
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        flushPara();
        continue;
      }

      const mdHeading = line.match(/^(#{1,3})\s+(.+)$/);
      const pageSlideHeading = line.match(/^(?:Slide|Page|Section)\s+\d+\s*:?\s*(.*)$/i);

      if (mdHeading && mdHeading[2].trim().length >= 3) {
        flushBlock();
        current.heading = mdHeading[2].trim();
        current.isTopTitle = mdHeading[1].length === 1;
        continue;
      }

      if (pageSlideHeading && pageSlideHeading[1].trim().length >= 3 && line.length < 75) {
        flushBlock();
        current.heading = pageSlideHeading[1].trim();
        continue;
      }

      const bulletMatch = line.match(/^(?:[-*•\u2022]|\d+[.)])\s+(.+)$/);
      if (bulletMatch) {
        flushPara();
        current.bullets.push(bulletMatch[1].trim());
        continue;
      }

      // Recognize plain-text section title lines (e.g. from PDF/DOCX/clipboard) sitting right above a body paragraph
      const nextLine = (lines[i + 1] || '').trim();
      const wordCount = line.split(/\s+/).length;
      const looksLikePlainHeading =
        paraBuffer.length === 0 &&
        line.length >= 3 &&
        line.length <= 52 &&
        wordCount <= 6 &&
        !/[.!?,;]$/.test(line) &&
        /^[A-Z0-9]/.test(line) &&
        nextLine.length > line.length + 12;

      if (looksLikePlainHeading) {
        flushBlock();
        current.heading = line.replace(/:$/, '').trim();
        continue;
      }

      paraBuffer.push(line);
    }

    flushBlock();
    return blocks.slice(0, 10);
  }

  private extractKeyTerms(text: string, maxTerms = 4): string[] {
    // Split text into phrase chunks around noise words/verbs so verbs & transitions never glue onto noun bigrams
    const rawTokens = text
      .replace(/[^a-zA-Z0-9\s-]/g, ' ')
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean);

    if (rawTokens.length === 0) return [];

    const phrases: string[] = [];
    let run: string[] = [];

    for (const tok of rawTokens) {
      const lower = tok.toLowerCase();
      if (tok.length <= 1 || CONCEPT_NOISE_WORDS.has(lower) || /^\d+$/.test(tok)) {
        if (run.length > 0) {
          phrases.push(run.slice(0, 3).join(' '));
          run = [];
        }
      } else {
        run.push(tok);
        if (run.length >= 3) {
          phrases.push(run.join(' '));
          run = [];
        }
      }
    }
    if (run.length > 0) {
      phrases.push(run.slice(0, 3).join(' '));
    }

    // Rank multi-word technical noun phrases over isolated single words
    const scores = new Map<string, number>();
    for (const phrase of phrases) {
      const wc = phrase.split(/\s+/).length;
      const bonus = wc >= 2 ? 2.4 : 1.0;
      const acronymBonus = /[A-Z]{2,}/.test(phrase) ? 0.6 : 0;
      scores.set(phrase, (scores.get(phrase) || 0) + bonus + acronymBonus);
    }

    const sorted = Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([p]) => p);

    const chosen: string[] = [];
    for (const candidate of sorted) {
      const lower = candidate.toLowerCase();
      if (
        chosen.some((c) => {
          const cl = c.toLowerCase();
          return cl === lower || cl.includes(lower) || lower.includes(cl);
        })
      ) {
        continue;
      }
      chosen.push(candidate);
      if (chosen.length >= maxTerms) break;
    }

    return chosen;
  }

  private hasConceptOverlap(candidateLabel: string, nodes: ConceptNode[]): boolean {
    const cTokens = candidateLabel
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2 && !CONCEPT_NOISE_WORDS.has(w));
    if (cTokens.length === 0) return true;

    return nodes.some((n) => {
      const existingLower = n.label.toLowerCase();
      const candLower = candidateLabel.toLowerCase();
      if (existingLower === candLower) return true;
      const nTokens = existingLower
        .split(/\s+/)
        .filter((w) => w.length > 2 && !CONCEPT_NOISE_WORDS.has(w));
      if (nTokens.length === 0) return false;
      const shared = cTokens.filter((t) => nTokens.includes(t)).length;
      return shared >= Math.min(cTokens.length, nTokens.length) && shared >= 1;
    });
  }

  private formatConceptLabel(raw: string): string | null {
    const cleaned = raw
      .replace(/^(the|a|an|this|that|these|those|some|many|our|their|first|then|next|finally)\s+/i, '')
      .replace(/[,.;:!?]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 2) return null;
    const words = cleaned
      .split(' ')
      .filter((w, idx) => idx > 0 || !CONCEPT_NOISE_WORDS.has(w.toLowerCase()))
      .slice(0, 4);

    if (words.length === 0) return null;

    const acronyms = new Set(['AI', 'RAG', 'LLM', 'SQL', 'NOSQL', 'TF-IDF', 'API', 'PDF', 'DOCX', 'PPTX', 'CSV', 'JSON', 'REST', 'HTTP', 'HTTPS', 'CPU', 'RAM', 'SSD', 'UDP', 'TCP', 'AST', 'DOM', 'JWT', 'UI', 'NLP', 'ML']);
    const formatted = words
      .map((w) => {
        const upper = w.toUpperCase();
        if (acronyms.has(upper) || /^[A-Z0-9-]{2,6}$/.test(w)) return upper;
        return w.length > 0 ? w[0].toUpperCase() + w.slice(1) : '';
      })
      .join(' ');

    return formatted.length >= 2 ? formatted : null;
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
