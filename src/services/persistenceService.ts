import type { ConceptNode, ConceptEdge, LayoutMode, TranscriptSegment } from '../types';
import { logger } from './logger';

export interface PersistedSession {
  schemaVersion: number;
  lastUpdated: number;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  transcriptHistory: TranscriptSegment[];
  layoutMode: LayoutMode;
  backgroundColor?: string;
  gridStyle?: 'dots' | 'grid' | 'none';
}

export class PersistenceService {
  private static instance: PersistenceService;
  private readonly STORAGE_KEY = 'talkframe_active_session';
  private readonly CURRENT_SCHEMA_VERSION = 1;
  private debounceTimer: any = null;
  private memoryFallback: string | null = null;

  private constructor() {}

  public static getInstance(): PersistenceService {
    if (!PersistenceService.instance) {
      PersistenceService.instance = new PersistenceService();
    }
    return PersistenceService.instance;
  }

  /**
   * Debounced auto-save of current lecture session
   */
  public queueAutoSave(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    transcriptHistory: TranscriptSegment[],
    layoutMode: LayoutMode,
    backgroundColor?: string,
    gridStyle?: 'dots' | 'grid' | 'none'
  ) {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.saveSessionImmediate(nodes, edges, transcriptHistory, layoutMode, backgroundColor, gridStyle);
    }, 750);
  }

  /**
   * Immediately saves session to storage
   */
  public saveSessionImmediate(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    transcriptHistory: TranscriptSegment[],
    layoutMode: LayoutMode,
    backgroundColor?: string,
    gridStyle?: 'dots' | 'grid' | 'none'
  ): boolean {
    const sessionData: PersistedSession = {
      schemaVersion: this.CURRENT_SCHEMA_VERSION,
      lastUpdated: Date.now(),
      nodes: this.sanitizeNodes(nodes),
      edges: this.sanitizeEdges(edges),
      transcriptHistory: transcriptHistory.slice(0, 50), // keep last 50
      layoutMode,
      backgroundColor,
      gridStyle,
    };

    try {
      const serialized = JSON.stringify(sessionData);
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(this.STORAGE_KEY, serialized);
      } else {
        this.memoryFallback = serialized;
      }
      logger.debug('PersistenceService', 'Session auto-saved successfully', {
        nodeCount: nodes.length,
        edgeCount: edges.length,
      });
      return true;
    } catch (err) {
      logger.warn('PersistenceService', 'LocalStorage write failed (falling back to memory)', err);
      try {
        this.memoryFallback = JSON.stringify(sessionData);
      } catch {}
      return false;
    }
  }

  /**
   * Recovers existing session from storage if available
   */
  public loadSavedSession(): PersistedSession | null {
    try {
      let rawData: string | null = null;
      if (typeof window !== 'undefined' && window.localStorage) {
        rawData = localStorage.getItem(this.STORAGE_KEY);
      }
      if (!rawData) {
        rawData = this.memoryFallback;
      }

      if (!rawData) return null;

      const parsed: unknown = JSON.parse(rawData);
      if (!this.isValidSession(parsed)) {
        logger.warn('PersistenceService', 'Stored session failed schema validation; discarding corrupt data');
        this.clearSession();
        return null;
      }

      logger.info('PersistenceService', 'Restored persisted session', {
        nodeCount: parsed.nodes.length,
        lastUpdated: new Date(parsed.lastUpdated).toISOString(),
      });

      return parsed;
    } catch (err) {
      logger.error('PersistenceService', 'Failed to deserialize stored session', err);
      this.clearSession();
      return null;
    }
  }

  public clearSession() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(this.STORAGE_KEY);
      }
      this.memoryFallback = null;
      logger.debug('PersistenceService', 'Cleared session storage');
    } catch (err) {
      logger.warn('PersistenceService', 'Failed to clear session storage', err);
    }
  }

  private isValidSession(obj: unknown): obj is PersistedSession {
    if (!obj || typeof obj !== 'object') return false;
    const session = obj as Record<string, unknown>;
    return (
      typeof session.schemaVersion === 'number' &&
      typeof session.lastUpdated === 'number' &&
      Array.isArray(session.nodes) &&
      Array.isArray(session.edges) &&
      Array.isArray(session.transcriptHistory)
    );
  }

  private sanitizeNodes(nodes: ConceptNode[]): ConceptNode[] {
    return nodes.map((n) => ({
      id: String(n.id || `node-${Date.now()}`),
      label: String(n.label || 'Untitled'),
      type: n.type || 'category',
      depth: typeof n.depth === 'number' ? n.depth : 0,
      createdAt: n.createdAt || Date.now(),
      color: n.color,
      metadata: n.metadata,
    }));
  }

  private sanitizeEdges(edges: ConceptEdge[]): ConceptEdge[] {
    return edges.map((e) => ({
      id: String(e.id || `edge-${Date.now()}`),
      source: String(e.source),
      target: String(e.target),
      label: e.label ? String(e.label) : undefined,
      relationType: e.relationType || 'parent-child',
      animated: !!e.animated,
    }));
  }
}

export const persistenceService = PersistenceService.getInstance();
