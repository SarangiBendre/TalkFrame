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

export interface ExtractionResult {
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  detectedPattern: 'hierarchy' | 'sequence' | 'comparison' | 'cause-effect' | 'attribute' | 'unknown';
  matchedPhrases: string[];
  explanation: string;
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
