import { describe, it, expect, beforeEach } from 'vitest';
import { persistenceService } from '../persistenceService';
import type { ConceptNode, ConceptEdge, TranscriptSegment } from '../../types';

describe('PersistenceService (Auto-Save & Crash Recovery)', () => {
  beforeEach(() => {
    persistenceService.clearSession();
  });

  it('saves and successfully restores a valid lecture session', () => {
    const nodes: ConceptNode[] = [
      { id: 'n1', label: 'Database', type: 'root', depth: 0, createdAt: 1000 },
      { id: 'n2', label: 'Relational', type: 'category', depth: 1, createdAt: 2000 },
    ];
    const edges: ConceptEdge[] = [
      { id: 'e1', source: 'n1', target: 'n2', relationType: 'parent-child' },
    ];
    const transcripts: TranscriptSegment[] = [
      { id: 't1', text: 'there are 2 types of database', timestamp: 1000, extractedCount: 2, isConfirmed: true },
    ];

    const saved = persistenceService.saveSessionImmediate(nodes, edges, transcripts, 'tree');
    expect(saved).toBe(true);

    const loaded = persistenceService.loadSavedSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.nodes).toHaveLength(2);
    expect(loaded?.edges).toHaveLength(1);
    expect(loaded?.transcriptHistory).toHaveLength(1);
    expect(loaded?.layoutMode).toBe('tree');
  });

  it('gracefully handles missing or empty storage', () => {
    const loaded = persistenceService.loadSavedSession();
    expect(loaded).toBeNull();
  });

  it('safely recovers when corrupted JSON is stored in localStorage', () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('talkframe_active_session', '{ invalid json corrupt ...');
    }
    const loaded = persistenceService.loadSavedSession();
    expect(loaded).toBeNull(); // Graceful degradation, no thrown exceptions
  });
});
