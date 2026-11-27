import type { ConceptNode, ConceptEdge, ExtractionResult } from '../types';

export class GeminiService {
  private apiKey: string = '';

  constructor() {
    this.apiKey = localStorage.getItem('gemini_api_key') || '';
  }

  public setApiKey(key: string) {
    this.apiKey = key.trim();
    if (this.apiKey) {
      localStorage.setItem('gemini_api_key', this.apiKey);
    } else {
      localStorage.removeItem('gemini_api_key');
    }
  }

  public getApiKey(): string {
    return this.apiKey;
  }

  public hasApiKey(): boolean {
    return !!this.apiKey && this.apiKey.length > 10;
  }

  public async extractWithGemini(
    sentence: string,
    existingNodes: ConceptNode[],
    _existingEdges: ConceptEdge[]
  ): Promise<ExtractionResult | null> {
    if (!this.hasApiKey()) return null;

    const existingSummary = existingNodes
      .map((n) => `${n.id} ("${n.label}", type: ${n.type})`)
      .join(', ');

    const prompt = `You are a real-time visual teaching assistant for an educator recording an online lesson.
Your goal is to parse the educator's spoken statement into visual concept nodes and directional relationships for an interactive concept map or flowchart.

EDUCATOR SPOKE: "${sentence}"

CURRENT DIAGRAM NODES: [${existingSummary || 'empty canvas'}]

RULES:
1. Identify if this statement introduces:
   - Hierarchy/Taxonomy (types of, categories, breakdown)
   - Sequence/Pipeline (first, next, then, pipeline steps)
   - Comparison/Contrast (vs, differences between two concepts)
   - Cause and Effect (leads to, causes, triggers)
   - Attribute/Feature (uses, features, contains)
2. Extract concise, clean labels (2-4 words maximum per box). Avoid filler words.
3. If referencing existing nodes, reuse the existing node id.
4. Output ONLY strict JSON in the exact schema below, with no markdown fences:
{
  "detectedPattern": "hierarchy" | "sequence" | "comparison" | "cause-effect" | "attribute" | "unknown",
  "matchedPhrases": ["string"],
  "explanation": "brief 1-sentence note for presenter",
  "nodes": [
    {
      "id": "unique-slug",
      "label": "Short Title",
      "type": "root" | "category" | "entity" | "property" | "step" | "comparison" | "cause" | "effect",
      "depth": 0
    }
  ],
  "edges": [
    {
      "id": "edge-slug",
      "source": "source-id",
      "target": "target-id",
      "label": "relation label",
      "relationType": "parent-child" | "sequence" | "comparison" | "cause-effect" | "attribute"
    }
  ]
}`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) {
        console.warn('Gemini API call failed with status:', response.status);
        return null;
      }

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;

      const parsed = JSON.parse(rawText);
      const timestamp = Date.now();

      // Ensure proper node timestamps and styling
      const processedNodes: ConceptNode[] = (parsed.nodes || []).map((n: any, idx: number) => ({
        id: n.id || `node-${Date.now()}-${idx}`,
        label: n.label,
        type: n.type || 'entity',
        depth: n.depth || 1,
        createdAt: timestamp + idx,
        color: this.getNodeColorByType(n.type),
      }));

      const processedEdges: ConceptEdge[] = (parsed.edges || []).map((e: any, idx: number) => ({
        id: e.id || `edge-${Date.now()}-${idx}`,
        source: e.source,
        target: e.target,
        label: e.label || '',
        relationType: e.relationType || 'parent-child',
        animated: e.relationType === 'sequence' || e.relationType === 'cause-effect',
      }));

      return {
        nodes: processedNodes,
        edges: processedEdges,
        detectedPattern: parsed.detectedPattern || 'unknown',
        matchedPhrases: parsed.matchedPhrases || [],
        explanation: parsed.explanation || 'Extracted with Gemini Flash AI.',
      };
    } catch (err) {
      console.error('Error invoking Gemini for visual concept extraction:', err);
      return null;
    }
  }

  private getNodeColorByType(type: string): string {
    switch (type) {
      case 'root':
        return '#6366f1';
      case 'category':
        return '#3b82f6';
      case 'step':
        return '#10b981';
      case 'comparison':
        return '#06b6d4';
      case 'cause':
        return '#f43f5e';
      case 'effect':
        return '#fbbf24';
      case 'property':
        return '#38bdf8';
      default:
        return '#8b5cf6';
    }
  }
}

export const geminiService = new GeminiService();
