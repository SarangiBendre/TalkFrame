import { describe, it, expect } from 'vitest';
import { layoutEngine } from '../layoutEngine';
import type { ConceptNode, ConceptEdge } from '../../types';

describe('LayoutEngine (Non-overlapping Coordinate Layout)', () => {
  it('handles empty graph without throwing and returns zero bounds', () => {
    const result = layoutEngine.calculateLayout([], []);
    expect(result.nodes).toEqual([]);
    expect(result.bounds.width).toBe(0);
    expect(result.bounds.height).toBe(0);
  });

  it('calculates finite non-NaN coordinates for a single node', () => {
    const node: ConceptNode = {
      id: 'node-1',
      label: 'Root Topic',
      type: 'root',
      depth: 0,
      createdAt: Date.now(),
    };

    const result = layoutEngine.calculateLayout([node], []);
    expect(result.nodes).toHaveLength(1);
    expect(Number.isFinite(result.nodes[0].x)).toBe(true);
    expect(Number.isFinite(result.nodes[0].y)).toBe(true);
    expect(result.nodes[0].width).toBeGreaterThan(50);
    expect(result.nodes[0].height).toBeGreaterThan(30);
  });

  it('guarantees non-overlapping positions for multiple parallel nodes', () => {
    const root: ConceptNode = {
      id: 'root',
      label: 'Database Systems',
      type: 'root',
      depth: 0,
      createdAt: Date.now(),
    };
    const child1: ConceptNode = {
      id: 'c1',
      label: 'Relational Database',
      type: 'category',
      depth: 1,
      createdAt: Date.now(),
    };
    const child2: ConceptNode = {
      id: 'c2',
      label: 'Non-Relational NoSQL',
      type: 'category',
      depth: 1,
      createdAt: Date.now(),
    };

    const edges: ConceptEdge[] = [
      { id: 'e1', source: 'root', target: 'c1', relationType: 'parent-child' },
      { id: 'e2', source: 'root', target: 'c2', relationType: 'parent-child' },
    ];

    const result = layoutEngine.calculateLayout([root, child1, child2], edges, 'tree');

    expect(result.nodes).toHaveLength(3);

    // Root should be on top (lower Y in top-down layout)
    const rootPos = result.nodes.find((n) => n.id === 'root')!;
    const c1Pos = result.nodes.find((n) => n.id === 'c1')!;
    const c2Pos = result.nodes.find((n) => n.id === 'c2')!;

    expect(rootPos.y).toBeLessThan(c1Pos.y);
    expect(rootPos.y).toBeLessThan(c2Pos.y);

    // Child 1 and Child 2 must not collide horizontally
    const distanceX = Math.abs(c1Pos.x - c2Pos.x);
    const minRequiredSeparation = (c1Pos.width + c2Pos.width) / 2;
    expect(distanceX).toBeGreaterThanOrEqual(minRequiredSeparation);
  });

  it('adapts node dimensions dynamically based on label length', () => {
    const shortNode: ConceptNode = {
      id: 'short',
      label: 'SQL',
      type: 'category',
      depth: 1,
      createdAt: Date.now(),
    };
    const longNode: ConceptNode = {
      id: 'long',
      label: 'High-Throughput Distributed Microservices Architecture',
      type: 'category',
      depth: 1,
      createdAt: Date.now(),
    };

    const dimShort = layoutEngine.getNodeDimensions(shortNode);
    const dimLong = layoutEngine.getNodeDimensions(longNode);

    expect(dimLong.width).toBeGreaterThan(dimShort.width);
  });
});
