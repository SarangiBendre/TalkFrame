import type { ConceptNode, ConceptEdge, LayoutMode, TranscriptSegment } from '../types';
import { layoutEngine } from './layoutEngine';
import { toastService } from './toastService';
import confetti from 'canvas-confetti';

export class ExportService {
  /**
   * Exports diagram as high-resolution PNG image
   */
  public async exportAsPNG(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    layoutMode: LayoutMode,
    title: string = 'lecture-concept-map'
  ) {
    if (nodes.length === 0) {
      toastService.warning('Canvas is empty', 'Add or speak concepts before exporting.');
      return;
    }

    const layouted = layoutEngine.calculateLayout(nodes, edges, layoutMode);
    const { minX, maxX, minY, maxY } = layouted.bounds;

    const padding = 60;
    const width = Math.max(800, maxX - minX + padding * 2);
    const height = Math.max(600, maxY - minY + padding * 2);

    const canvas = document.createElement('canvas');
    const pixelRatio = 2; // High DPI
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(pixelRatio, pixelRatio);

    // Draw dark studio background
    ctx.fillStyle = '#0a0e1a';
    ctx.fillRect(0, 0, width, height);

    // Draw subtle grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Offset transformation to center graph in export canvas
    const offsetX = padding - minX;
    const offsetY = padding - minY;

    const nodeMap = new Map(layouted.nodes.map((n) => [n.id, n]));

    // Draw edges
    edges.forEach((edge) => {
      const src = nodeMap.get(edge.source);
      const tgt = nodeMap.get(edge.target);
      if (!src || !tgt) return;

      const isLR = layoutMode === 'flowchart';
      const x1 = (isLR ? src.x + src.width / 2 : src.x) + offsetX;
      const y1 = (isLR ? src.y : src.y + src.height / 2) + offsetY;
      const x2 = (isLR ? tgt.x - tgt.width / 2 : tgt.x) + offsetX;
      const y2 = (isLR ? tgt.y : tgt.y - tgt.height / 2) + offsetY;

      ctx.strokeStyle = 'rgba(96, 165, 250, 0.7)';
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const dx = Math.abs(x2 - x1);
      const dy = Math.abs(y2 - y1);
      if (isLR) {
        ctx.bezierCurveTo(x1 + dx * 0.45, y1, x2 - dx * 0.45, y2, x2, y2);
      } else {
        ctx.bezierCurveTo(x1, y1 + dy * 0.45, x2, y2 - dy * 0.45, x2, y2);
      }
      ctx.stroke();

      // Draw arrowhead
      this.drawArrowhead(ctx, x2, y2, isLR ? 0 : Math.PI / 2);

      // Edge label
      if (edge.label) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(mx - 35, my - 10, 70, 20);
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(mx - 35, my - 10, 70, 20);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edge.label, mx, my);
      }
    });

    // Draw nodes
    layouted.nodes.forEach((node) => {
      const nx = node.x - node.width / 2 + offsetX;
      const ny = node.y - node.height / 2 + offsetY;
      const nw = node.width;
      const nh = node.height;
      const radius = 10;

      // Card background
      ctx.fillStyle = '#0f172a';
      this.roundRect(ctx, nx, ny, nw, nh, radius);
      ctx.fill();

      // Border
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      this.roundRect(ctx, nx, ny, nw, nh, radius);
      ctx.stroke();

      // Colored left stripe
      ctx.fillStyle = node.color || '#6366f1';
      ctx.beginPath();
      ctx.roundRect(nx, ny, 6, nh, [radius, 0, 0, radius]);
      ctx.fill();

      // Label text
      ctx.fillStyle = '#f8fafc';
      ctx.font = node.type === 'root' ? 'bold 15px sans-serif' : '500 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      // Truncate or wrap label
      const maxTextWidth = nw - 24;
      let displayLabel = node.label;
      if (ctx.measureText(displayLabel).width > maxTextWidth) {
        while (displayLabel.length > 3 && ctx.measureText(displayLabel + '...').width > maxTextWidth) {
          displayLabel = displayLabel.slice(0, -1);
        }
        displayLabel += '...';
      }

      ctx.fillText(displayLabel, nx + 16, ny + nh / 2);
    });

    // Watermark / Header
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TalkFrame • Voice to Concept Framework', padding, 35);

    // Trigger download
    const link = document.createElement('a');
    link.download = `${title}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    this.triggerCelebration();
    toastService.success('PNG Exported', 'High-resolution diagram downloaded.');
  }

  /**
   * Exports diagram as standalone vector SVG
   */
  public exportAsSVG(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    layoutMode: LayoutMode,
    title: string = 'lecture-concept-map'
  ) {
    if (nodes.length === 0) {
      toastService.warning('Canvas is empty', 'Add or speak concepts before exporting.');
      return;
    }

    const layouted = layoutEngine.calculateLayout(nodes, edges, layoutMode);
    const { minX, maxX, minY, maxY } = layouted.bounds;
    const padding = 60;
    const width = Math.max(800, maxX - minX + padding * 2);
    const height = Math.max(600, maxY - minY + padding * 2);

    const offsetX = padding - minX;
    const offsetY = padding - minY;
    const nodeMap = new Map(layouted.nodes.map((n) => [n.id, n]));

    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <style>
    .bg { fill: #0a0e1a; }
    .node-box { fill: #0f172a; stroke: #334155; stroke-width: 1.5; rx: 10px; }
    .node-text { fill: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 13px; font-weight: 600; dominant-baseline: middle; }
    .edge-line { fill: none; stroke: #60a5fa; stroke-width: 2.5; stroke-dasharray: 6 4; }
    .edge-label-box { fill: #1e293b; stroke: #334155; stroke-width: 1; rx: 6px; }
    .edge-label-text { fill: #94a3b8; font-family: sans-serif; font-size: 10px; text-anchor: middle; dominant-baseline: middle; }
  </style>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="#60a5fa" />
    </marker>
  </defs>
  <rect width="100%" height="100%" class="bg" />`;

    // Edges
    edges.forEach((edge) => {
      const src = nodeMap.get(edge.source);
      const tgt = nodeMap.get(edge.target);
      if (!src || !tgt) return;

      const isLR = layoutMode === 'flowchart';
      const x1 = (isLR ? src.x + src.width / 2 : src.x) + offsetX;
      const y1 = (isLR ? src.y : src.y + src.height / 2) + offsetY;
      const x2 = (isLR ? tgt.x - tgt.width / 2 : tgt.x) + offsetX;
      const y2 = (isLR ? tgt.y : tgt.y - tgt.height / 2) + offsetY;

      const dx = Math.abs(x2 - x1);
      const dy = Math.abs(y2 - y1);
      const cx1 = isLR ? x1 + dx * 0.45 : x1;
      const cy1 = isLR ? y1 : y1 + dy * 0.45;
      const cx2 = isLR ? x2 - dx * 0.45 : x2;
      const cy2 = isLR ? y2 : y2 - dy * 0.45;

      svgContent += `\n  <path d="M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}" class="edge-line" marker-end="url(#arrow)" />`;

      if (edge.label) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        svgContent += `\n  <g transform="translate(${mx}, ${my})">
    <rect x="-35" y="-10" width="70" height="20" class="edge-label-box" />
    <text class="edge-label-text">${this.escapeXml(edge.label)}</text>
  </g>`;
      }
    });

    // Nodes
    layouted.nodes.forEach((node) => {
      const nx = node.x - node.width / 2 + offsetX;
      const ny = node.y - node.height / 2 + offsetY;
      const nw = node.width;
      const nh = node.height;

      svgContent += `\n  <g transform="translate(${nx}, ${ny})">
    <rect width="${nw}" height="${nh}" class="node-box" />
    <rect width="6" height="${nh}" fill="${node.color || '#6366f1'}" rx="3" />
    <text x="16" y="${nh / 2}" class="node-text">${this.escapeXml(node.label)}</text>
  </g>`;
    });

    svgContent += '\n</svg>';

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${title}-${Date.now()}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    this.triggerCelebration();
    toastService.success('SVG Exported', 'Slide-ready vector asset downloaded.');
  }

  /**
   * Exports full JSON concept map state
   */
  public exportAsJSON(
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    layoutMode: LayoutMode,
    title: string = 'concept-map'
  ) {
    if (nodes.length === 0) {
      toastService.warning('Canvas is empty', 'Add or speak concepts before exporting.');
      return;
    }

    const data = {
      title,
      exportedAt: new Date().toISOString(),
      layoutMode,
      nodeCount: nodes.length,
      edgeCount: edges.length,
      nodes,
      edges,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${title}-${Date.now()}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    this.triggerCelebration();
    toastService.success('JSON Exported', 'Concept map state downloaded.');
  }

  /**
   * Exports timestamped lecture notes and summary
   */
  public exportLectureNotes(
    title: string,
    nodes: ConceptNode[],
    edges: ConceptEdge[],
    transcriptHistory: TranscriptSegment[]
  ) {
    let md = `# Lecture Notes: ${title}\n`;
    md += `**Date:** ${new Date().toLocaleString()}\n`;
    md += `**Key Entities Discovered:** ${nodes.length}\n`;
    md += `**Relationships Identified:** ${edges.length}\n\n`;

    md += `## 1. Concept Summary\n`;
    nodes.forEach((n) => {
      md += `- **[${n.type.toUpperCase()}]** ${n.label}\n`;
    });

    md += `\n## 2. Identified Relationships\n`;
    const nodeMap = new Map(nodes.map((n) => [n.id, n.label]));
    edges.forEach((e) => {
      const src = nodeMap.get(e.source) || e.source;
      const tgt = nodeMap.get(e.target) || e.target;
      md += `- **${src}** --(${e.label || e.relationType})--> **${tgt}**\n`;
    });

    md += `\n## 3. Spoken Transcript Log\n`;
    transcriptHistory.forEach((t) => {
      const timeStr = new Date(t.timestamp).toLocaleTimeString();
      md += `> [${timeStr}] ${t.text}\n`;
      if (t.patternType) {
        md += `*Pattern: ${t.patternType} (${t.extractedCount} concepts visualised)*\n\n`;
      }
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `lecture-notes-${Date.now()}.md`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    this.triggerCelebration();
    toastService.success('Lecture Notes Exported', 'Markdown study guide downloaded.');
  }

  private triggerCelebration() {
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
      });
    } catch {}
  }

  private drawArrowhead(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
    const size = 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size / 2);
    ctx.lineTo(-size, size / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, (c) => {
      switch (c) {
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '&':
          return '&amp;';
        case '\'':
          return '&apos;';
        case '"':
          return '&quot;';
        default:
          return c;
      }
    });
  }
}

export const exportService = new ExportService();
