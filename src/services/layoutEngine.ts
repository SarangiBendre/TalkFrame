import dagre from 'dagre';
import type { ConceptNode, ConceptEdge, LayoutMode } from '../types';

export interface LayoutedGraph {
  nodes: (ConceptNode & { x: number; y: number; width: number; height: number })[];
  edges: ConceptEdge[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number; width: number; height: number };
}

export class LayoutEngine {
  /**
   * Calculates non-overlapping coordinates for all nodes and edges
   */
  public calculateLayout(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    mode: LayoutMode = 'auto'
  ): LayoutedGraph {
    if (nodes.length === 0) {
      return {
        nodes: [],
        edges,
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 },
      };
    }

    const effectiveMode = mode === 'auto' ? this.detectBestLayout(nodes, edges) : mode;

    switch (effectiveMode) {
      case 'comparison':
        return this.calculateComparisonLayout(nodes, edges);
      case 'flowchart':
        return this.calculateDagreLayout(nodes, edges, 'LR', 90, 70);
      case 'tree':
      default:
        return this.calculateDagreLayout(nodes, edges, 'TB', 100, 60);
    }
  }

  /**
   * Intelligently selects the best visual layout given the current node distribution
   */
  private detectBestLayout(nodes: ConceptNode[], _edges: ConceptEdge[]): LayoutMode {
    const stepCount = nodes.filter((n) => n.type === 'step').length;
    if (stepCount >= 2 && stepCount >= nodes.length * 0.45) return 'flowchart';

    const compCount = nodes.filter((n) => n.type === 'comparison').length;
    if (compCount >= 2 && compCount >= nodes.length * 0.35) return 'comparison';

    return 'tree';
  }

  /**
   * Dagre-based hierarchical non-overlapping layout (TB or LR)
   */
  private calculateDagreLayout(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    rankdir: 'TB' | 'LR',
    ranksep: number = 90,
    nodesep: number = 60
  ): LayoutedGraph {
    const g = new dagre.graphlib.Graph();
    g.setGraph({
      rankdir,
      nodesep,
      ranksep,
      marginx: 40,
      marginy: 40,
      align: 'UL',
    });
    g.setDefaultEdgeLabel(() => ({}));

    // Add nodes with calculated dimension based on text length
    nodes.forEach((node) => {
      const dimensions = this.getNodeDimensions(node);
      g.setNode(node.id, {
        width: dimensions.width,
        height: dimensions.height,
        label: node.label,
      });
    });

    // Add edges
    edges.forEach((edge) => {
      // Ensure both source and target exist in the graph
      if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
        g.setEdge(edge.source, edge.target);
      }
    });

    // Run dagre layout computation
    dagre.layout(g);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    const layoutedNodes = nodes.map((node) => {
      const dagreNode = g.node(node.id);
      const dimensions = this.getNodeDimensions(node);

      // Prioritize manual user drag position if set, otherwise use Dagre computed coordinate
      const x = typeof node.x === 'number' ? node.x : dagreNode ? dagreNode.x : 200;
      const y = typeof node.y === 'number' ? node.y : dagreNode ? dagreNode.y : 200;

      minX = Math.min(minX, x - dimensions.width / 2);
      maxX = Math.max(maxX, x + dimensions.width / 2);
      minY = Math.min(minY, y - dimensions.height / 2);
      maxY = Math.max(maxY, y + dimensions.height / 2);

      return {
        ...node,
        x,
        y,
        width: dimensions.width,
        height: dimensions.height,
      };
    });

    return {
      nodes: layoutedNodes,
      edges,
      bounds: {
        minX,
        maxX,
        minY,
        maxY,
        width: Math.max(200, maxX - minX),
        height: Math.max(200, maxY - minY),
      },
    };
  }

  /**
   * Dual-column layout for side-by-side comparison ("SQL vs NoSQL")
   */
  private calculateComparisonLayout(
    nodes: ConceptNode[],
    edges: ConceptEdge[]
  ): LayoutedGraph {
    const compNodes = nodes.filter((n) => n.type === 'comparison');
    const entityA = compNodes[0];
    const entityB = compNodes[1];

    if (!entityA || !entityB) {
      return this.calculateDagreLayout(nodes, edges, 'TB');
    }

    const columnAChildren = this.findChildren(entityA.id, nodes, edges).filter(
      (c) => c.id !== entityB.id && c.id !== entityA.id
    );
    const columnBChildren = this.findChildren(entityB.id, nodes, edges).filter(
      (c) =>
        c.id !== entityA.id &&
        c.id !== entityB.id &&
        !columnAChildren.some((a) => a.id === c.id)
    );
    const otherNodes = nodes.filter(
      (n) =>
        n.id !== entityA.id &&
        n.id !== entityB.id &&
        !columnAChildren.some((c) => c.id === n.id) &&
        !columnBChildren.some((c) => c.id === n.id)
    );

    const layoutedNodes: (ConceptNode & { x: number; y: number; width: number; height: number })[] = [];
    const colWidth = 240;
    const colGap = 200;
    const startY = 120;
    const rowHeight = 90;

    // Header A & B
    const dimA = this.getNodeDimensions(entityA);
    const dimB = this.getNodeDimensions(entityB);

    const posA = { x: -colGap / 2 - colWidth / 2, y: startY };
    const posB = { x: colGap / 2 + colWidth / 2, y: startY };

    layoutedNodes.push({
      ...entityA,
      x: typeof entityA.x === 'number' ? entityA.x : posA.x,
      y: typeof entityA.y === 'number' ? entityA.y : posA.y,
      width: dimA.width,
      height: dimA.height,
    });

    layoutedNodes.push({
      ...entityB,
      x: typeof entityB.x === 'number' ? entityB.x : posB.x,
      y: typeof entityB.y === 'number' ? entityB.y : posB.y,
      width: dimB.width,
      height: dimB.height,
    });

    // Column A items
    columnAChildren.forEach((child, i) => {
      const dim = this.getNodeDimensions(child);
      layoutedNodes.push({
        ...child,
        x: typeof child.x === 'number' ? child.x : posA.x,
        y: typeof child.y === 'number' ? child.y : startY + (i + 1) * rowHeight,
        width: dim.width,
        height: dim.height,
      });
    });

    // Column B items
    columnBChildren.forEach((child, i) => {
      const dim = this.getNodeDimensions(child);
      layoutedNodes.push({
        ...child,
        x: typeof child.x === 'number' ? child.x : posB.x,
        y: typeof child.y === 'number' ? child.y : startY + (i + 1) * rowHeight,
        width: dim.width,
        height: dim.height,
      });
    });

    // Remaining items placed on top as topic or bottom
    otherNodes.forEach((node, i) => {
      const dim = this.getNodeDimensions(node);
      layoutedNodes.push({
        ...node,
        x: typeof node.x === 'number' ? node.x : 0,
        y: typeof node.y === 'number' ? node.y : 40 + i * 70,
        width: dim.width,
        height: dim.height,
      });
    });

    // Calculate bounds
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    layoutedNodes.forEach((n) => {
      minX = Math.min(minX, n.x - n.width / 2);
      maxX = Math.max(maxX, n.x + n.width / 2);
      minY = Math.min(minY, n.y - n.height / 2);
      maxY = Math.max(maxY, n.y + n.height / 2);
    });

    return {
      nodes: layoutedNodes,
      edges,
      bounds: {
        minX,
        maxX,
        minY,
        maxY,
        width: Math.max(200, maxX - minX),
        height: Math.max(200, maxY - minY),
      },
    };
  }

  private findChildren(parentId: string, nodes: ConceptNode[], edges: ConceptEdge[]): ConceptNode[] {
    const childIds = edges
      .filter((e) => e.source === parentId && e.relationType !== 'comparison')
      .map((e) => e.target);
    return nodes.filter((n) => childIds.includes(n.id));
  }

  public getNodeDimensions(node: ConceptNode): { width: number; height: number } {
    const textLength = node.label.length;
    // Dynamic width with minimum and maximum bounds
    const width = Math.min(260, Math.max(160, textLength * 9.5 + 44));
    const height = node.type === 'root' ? 76 : node.type === 'step' ? 70 : 64;
    return { width, height };
  }
}

export const layoutEngine = new LayoutEngine();
