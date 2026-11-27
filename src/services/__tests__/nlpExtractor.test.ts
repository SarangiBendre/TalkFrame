import { describe, it, expect, beforeEach } from 'vitest';
import { nlpExtractor } from '../nlpExtractor';
import type { ConceptNode, ConceptEdge } from '../../types';

describe('NLPExtractor (Intent & Relation Extraction Engine)', () => {
  beforeEach(() => {
    nlpExtractor.resetMemory();
  });

  describe('Problem Statement Exact Requirement', () => {
    it('extracts "Database" root with "Relational" and "Non-relational" children', () => {
      const text = 'there are 2 main types of database, relational and non-relational';
      const result = nlpExtractor.extract(text, [], []);

      expect(result.detectedPattern).toBe('hierarchy');
      expect(result.nodes).toHaveLength(3);

      const root = result.nodes.find((n) => n.label.toLowerCase() === 'database');
      const rel = result.nodes.find((n) => n.label.toLowerCase() === 'relational');
      const nonRel = result.nodes.find((n) => n.label.toLowerCase() === 'non-relational');

      expect(root).toBeDefined();
      expect(root?.type).toBe('root');
      expect(rel).toBeDefined();
      expect(nonRel).toBeDefined();

      expect(result.edges).toHaveLength(2);
      expect(result.edges.every((e) => e.source === root?.id)).toBe(true);
    });
  });

  describe('Sequential Process Flows & Pipelines', () => {
    it('extracts ordered pipeline steps with directional sequential links', () => {
      const text = 'First we ingest the dataset, then we clean the data, and finally we deploy the model';
      const result = nlpExtractor.extract(text, [], []);

      expect(result.detectedPattern).toBe('sequence');
      expect(result.nodes.length).toBeGreaterThanOrEqual(3);
      expect(result.nodes[0].type).toBe('step');
      expect(result.edges).toHaveLength(result.nodes.length - 1);
      expect(result.edges[0].relationType).toBe('sequence');
    });
  });

  describe('Side-by-Side Comparisons & Contrast', () => {
    it('detects "A vs B" comparison structure', () => {
      const text = 'Monolith vs Microservices';
      const result = nlpExtractor.extract(text, [], []);

      expect(result.detectedPattern).toBe('comparison');
      expect(result.nodes).toHaveLength(2);
      expect(result.nodes.some((n) => n.label.toLowerCase() === 'monolith')).toBe(true);
      expect(result.nodes.some((n) => n.label.toLowerCase() === 'microservices')).toBe(true);
      expect(result.edges).toHaveLength(1);
      expect(result.edges[0].relationType).toBe('comparison');
    });

    it('detects "difference between A and B"', () => {
      const text = 'The difference between Relational and Non-relational is schema flexibility';
      const result = nlpExtractor.extract(text, [], []);

      expect(result.detectedPattern).toBe('comparison');
      expect(result.nodes).toHaveLength(2);
    });
  });

  describe('Cause and Effect Chains', () => {
    it('detects causal chains "A causes B, which leads to C"', () => {
      const text = 'High latency causes request timeouts, which leads to service downtime';
      const result = nlpExtractor.extract(text, [], []);

      expect(result.detectedPattern).toBe('cause-effect');
      expect(result.nodes.length).toBeGreaterThanOrEqual(2);

      const causeNode = result.nodes.find((n) => n.type === 'cause');
      expect(causeNode).toBeDefined();
      expect(causeNode?.label.toLowerCase()).toContain('latency');
    });
  });

  describe('Edge Cases & Defensive Input Handling', () => {
    it('gracefully handles empty string without throwing', () => {
      const result = nlpExtractor.extract('', [], []);
      expect(result.nodes).toEqual([]);
      expect(result.edges).toEqual([]);
      expect(result.detectedPattern).toBe('unknown');
    });

    it('gracefully handles short or noise words without crashing', () => {
      const result = nlpExtractor.extract('um uh yes ok', [], []);
      expect(result.nodes).toEqual([]);
    });

    it('filters out spoken filler words cleanly', () => {
      const text = 'basically um there are 2 main types of database, relational and uh non-relational';
      const result = nlpExtractor.extract(text, [], []);

      expect(result.detectedPattern).toBe('hierarchy');
      const root = result.nodes.find((n) => n.label.toLowerCase() === 'database');
      expect(root).toBeDefined();
    });

    it('avoids re-adding duplicate nodes if they already exist in canvas', () => {
      const existingNode: ConceptNode = {
        id: 'node-database-123',
        label: 'Database',
        type: 'root',
        depth: 0,
        createdAt: Date.now(),
      };
      const existingEdges: ConceptEdge[] = [];

      const text = 'there are 2 types of database, relational and non-relational';
      const result = nlpExtractor.extract(text, [existingNode], existingEdges);

      // Root node already existed so it shouldn't be duplicated in newNodes
      const rootMatches = result.nodes.filter((n) => n.label.toLowerCase() === 'database');
      expect(rootMatches).toHaveLength(0);
      expect(result.nodes.length).toBe(2); // Only Relational and Non-relational
    });
  });
});
