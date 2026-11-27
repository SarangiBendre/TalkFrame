import type { LectureHistoryItem, ConceptNode, ConceptEdge, TranscriptSegment, LayoutMode } from '../types';

const STORAGE_KEY = 'talkframe_lecture_history';

const SEED_HISTORY: LectureHistoryItem[] = [
  {
    id: 'hist-01',
    title: 'Database Architecture & SQL vs NoSQL',
    subject: 'Computer Science',
    createdAt: Date.now() - 3600000 * 24 * 2, // 2 days ago
    durationSecs: 245,
    nodes: [
      { id: 'db-1', label: 'Database Systems', type: 'root', depth: 0, createdAt: 1000, color: '#6366f1' },
      { id: 'db-2', label: 'Relational (SQL)', type: 'category', depth: 1, createdAt: 2000, color: '#3b82f6' },
      { id: 'db-3', label: 'Non-Relational (NoSQL)', type: 'category', depth: 1, createdAt: 3000, color: '#06b6d4' },
      { id: 'db-4', label: 'PostgreSQL / MySQL', type: 'entity', depth: 2, createdAt: 4000, color: '#10b981' },
      { id: 'db-5', label: 'MongoDB / DynamoDB', type: 'entity', depth: 2, createdAt: 5000, color: '#f59e0b' },
    ],
    edges: [
      { id: 'e1', source: 'db-1', target: 'db-2', relationType: 'parent-child' },
      { id: 'e2', source: 'db-1', target: 'db-3', relationType: 'parent-child' },
      { id: 'e3', source: 'db-2', target: 'db-4', relationType: 'parent-child' },
      { id: 'e4', source: 'db-3', target: 'db-5', relationType: 'parent-child' },
      { id: 'e5', source: 'db-2', target: 'db-3', relationType: 'comparison', label: 'vs' },
    ],
    transcriptHistory: [
      { id: 't1', text: 'There are two main types of database: relational and non-relational.', timestamp: 1000, extractedCount: 3, isConfirmed: true },
      { id: 't2', text: 'Relational databases use SQL schema, whereas non-relational databases use flexible document stores.', timestamp: 2000, extractedCount: 2, isConfirmed: true },
    ],
    layoutMode: 'tree',
    nodeCount: 5,
    wordCount: 168,
    thumbnailColor: '#6366f1',
  },
  {
    id: 'hist-02',
    title: 'Machine Learning Training Pipeline',
    subject: 'Data Science',
    createdAt: Date.now() - 3600000 * 24 * 5, // 5 days ago
    durationSecs: 380,
    nodes: [
      { id: 'ml-1', label: 'Data Ingestion', type: 'step', depth: 0, createdAt: 1000, color: '#10b981' },
      { id: 'ml-2', label: 'Feature Preprocessing', type: 'step', depth: 1, createdAt: 2000, color: '#10b981' },
      { id: 'ml-3', label: 'Model Training', type: 'step', depth: 2, createdAt: 3000, color: '#3b82f6' },
      { id: 'ml-4', label: 'Evaluation & Testing', type: 'step', depth: 3, createdAt: 4000, color: '#a855f7' },
    ],
    edges: [
      { id: 'mle-1', source: 'ml-1', target: 'ml-2', relationType: 'sequence', label: 'then' },
      { id: 'mle-2', source: 'ml-2', target: 'ml-3', relationType: 'sequence', label: 'then' },
      { id: 'mle-3', source: 'ml-3', target: 'ml-4', relationType: 'sequence', label: 'finally' },
    ],
    transcriptHistory: [
      { id: 'mt1', text: 'First we ingest raw data, then preprocess tokens, and finally train neural network weights.', timestamp: 1000, extractedCount: 4, isConfirmed: true },
    ],
    layoutMode: 'flowchart',
    nodeCount: 4,
    wordCount: 240,
    thumbnailColor: '#10b981',
  },
];

export class HistoryService {
  private static instance: HistoryService;
  private items: LectureHistoryItem[] = [];

  private constructor() {
    this.items = this.loadHistory();
  }

  public static getInstance(): HistoryService {
    if (!HistoryService.instance) {
      HistoryService.instance = new HistoryService();
    }
    return HistoryService.instance;
  }

  public getAllHistory(): LectureHistoryItem[] {
    return [...this.items];
  }

  public saveLectureSession(
    title: string,
    subject: string,
    durationSecs: number,
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    transcriptHistory: TranscriptSegment[],
    layoutMode: LayoutMode,
    backgroundColor?: string,
    gridStyle?: 'dots' | 'grid' | 'none',
    authorRole?: 'user' | 'admin',
    authorName?: string
  ): LectureHistoryItem {
    const totalWords = transcriptHistory.reduce((acc, t) => acc + t.text.split(' ').length, 0);
    const item: LectureHistoryItem = {
      id: `hist-${Date.now()}`,
      title: title.trim() || `Lecture Recording - ${new Date().toLocaleDateString()}`,
      subject: subject || 'General Teaching',
      createdAt: Date.now(),
      durationSecs,
      nodes,
      edges,
      transcriptHistory,
      layoutMode,
      nodeCount: nodes.length,
      wordCount: totalWords,
      thumbnailColor: nodes[0]?.color || '#6366f1',
      backgroundColor,
      gridStyle,
      authorRole,
      authorName,
    };

    this.items = [item, ...this.items.filter((i) => i.id !== item.id)];
    this.persistHistory();
    return item;
  }

  public saveSession(params: {
    title: string;
    nodes: ConceptNode[];
    edges: ConceptEdge[];
    transcriptHistory: TranscriptSegment[];
    layoutMode: LayoutMode;
    backgroundColor?: string;
    gridStyle?: 'dots' | 'grid' | 'none';
    authorRole?: 'user' | 'admin';
    authorName?: string;
    durationSecs?: number;
    subject?: string;
  }): LectureHistoryItem {
    return this.saveLectureSession(
      params.title,
      params.subject || 'General Teaching',
      params.durationSecs || 120,
      params.nodes,
      params.edges,
      params.transcriptHistory,
      params.layoutMode,
      params.backgroundColor,
      params.gridStyle,
      params.authorRole,
      params.authorName
    );
  }

  public deleteHistoryItem(id: string): void {
    this.items = this.items.filter((i) => i.id !== id);
    this.persistHistory();
  }

  public clearAllHistory(): void {
    this.items = [];
    this.persistHistory();
  }

  private persistHistory(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
      } catch (e) {
        console.warn('Failed to persist history', e);
      }
    }
  }

  private loadHistory(): LectureHistoryItem[] {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('Failed to load history', e);
      }
    }
    return SEED_HISTORY;
  }
}

export const historyService = HistoryService.getInstance();
