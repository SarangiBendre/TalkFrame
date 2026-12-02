export type NodeType =
  | 'root'
  | 'category'
  | 'entity'
  | 'property'
  | 'step'
  | 'comparison'
  | 'cause'
  | 'effect';

export type RelationType =
  | 'parent-child'
  | 'sequence'
  | 'comparison'
  | 'cause-effect'
  | 'attribute';

export interface ConceptNode {
  id: string;
  label: string;
  type: NodeType;
  category?: string;
  sublabel?: string;
  depth: number;
  createdAt: number;
  highlighted?: boolean;
  color?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  metadata?: Record<string, any>;
}

export interface ConceptEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  relationType: RelationType;
  animated?: boolean;
}

export type LayoutMode = 'auto' | 'tree' | 'flowchart' | 'comparison' | 'network';

export type PresentationMode = 'side-by-side' | 'canvas-only' | 'presenter-overlay' | 'obs-chroma';

export interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: number;
  extractedCount: number;
  patternType?: string;
  isConfirmed: boolean;
}

export type ExtractionPattern =
  | 'hierarchy'
  | 'sequence'
  | 'comparison'
  | 'cause-effect'
  | 'attribute'
  | 'definition'
  | 'unknown';

export type EngineMode = 'personal-llm' | 'local' | 'gemini';

export interface ExtractionResult {
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  detectedPattern: ExtractionPattern;
  matchedPhrases: string[];
  explanation: string;
  confidence?: number;
  ragSources?: string[];
}

export type SupportedDocFormat = 'pdf' | 'docx' | 'pptx' | 'txt' | 'md' | 'csv' | 'json';

export interface ParsedDocumentSection {
  title: string;
  content: string;
  indexLabel: string;
}

export interface ParsedDocumentResult {
  fileName: string;
  format: SupportedDocFormat;
  fileSizeBytes: number;
  text: string;
  sections: ParsedDocumentSection[];
  pageCount: number;
  wordCount: number;
}

export interface RagDocument {
  id: string;
  fileName: string;
  format: SupportedDocFormat;
  fileSizeBytes: number;
  pageCount: number;
  wordCount: number;
  chunkCount: number;
  uploadedAt: number;
  summary: string;
}

export interface RagChunk {
  id: string;
  documentId: string;
  fileName: string;
  sectionLabel: string;
  text: string;
  vector: Record<string, number>;
  norm: number;
}

export interface RagSearchResult {
  chunk: RagChunk;
  score: number;
}

export type TrainableIntent = Exclude<ExtractionPattern, 'unknown'>;

export interface TrainingSample {
  id?: string;
  text: string;
  intent: TrainableIntent;
  source: 'builtin' | 'custom' | 'rag';
  createdAt?: number;
}

export interface LLMTrainingStats {
  totalSamples: number;
  builtinCount: number;
  customCount: number;
  vocabularySize: number;
  intentCounts: Record<TrainableIntent, number>;
  lastTrainedAt: number;
  accuracyEstimate: number;
}

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  institution?: string;
  status?: 'active' | 'suspended';
  createdAt: number;
  lastLoginAt?: number;
}

export interface LectureHistoryItem {
  id: string;
  title: string;
  subject?: string;
  createdAt: number;
  durationSecs: number;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  transcriptHistory: TranscriptSegment[];
  layoutMode: LayoutMode;
  nodeCount: number;
  wordCount: number;
  thumbnailColor?: string;
  backgroundColor?: string;
  gridStyle?: 'dots' | 'grid' | 'none';
  authorRole?: UserRole;
  authorName?: string;
}

export interface LectureScenario {
  id: string;
  title: string;
  subject: string;
  description: string;
  durationApprox: string;
  defaultLayout: LayoutMode;
  sentences: {
    text: string;
    pauseAfterMs: number;
    explanation?: string;
  }[];
}
