import type { ConceptNode, ConceptEdge, ExtractionResult } from '../types';

interface ContextMemory {
  activeRootId: string | null;
  activeEntityIds: string[];
  lastSubject: string | null;
  currentSequenceStep: number;
}

export class NLPExtractor {
  private memory: ContextMemory = {
    activeRootId: null,
    activeEntityIds: [],
    lastSubject: null,
    currentSequenceStep: 0,
  };

  public resetMemory() {
    this.memory = {
      activeRootId: null,
      activeEntityIds: [],
      lastSubject: null,
      currentSequenceStep: 0,
    };
  }

  /**
   * Main entry point to extract visual concepts from spoken sentence
   */
  public extract(
    text: string,
    existingNodes: ConceptNode[],
    existingEdges: ConceptEdge[],
    options: { allowFallback?: boolean } = {}
  ): ExtractionResult {
    const cleanText = this.sanitizeSpokenText(text);
    if (!cleanText || cleanText.length < 5) {
      return {
        nodes: [],
        edges: [],
        detectedPattern: 'unknown',
        matchedPhrases: [],
        explanation: 'Transcript segment too short to extract structural concepts.',
      };
    }

    // Try detecting distinct structural patterns in order of specificity
    const hierarchyRes = this.tryHierarchyPattern(cleanText, existingNodes, existingEdges);
    if (hierarchyRes) return hierarchyRes;

    const sequenceRes = this.trySequencePattern(cleanText, existingNodes);
    if (sequenceRes) return sequenceRes;

    const comparisonRes = this.tryComparisonPattern(cleanText, existingNodes, existingEdges);
    if (comparisonRes) return comparisonRes;

    const causeEffectRes = this.tryCauseEffectPattern(cleanText, existingNodes);
    if (causeEffectRes) return causeEffectRes;

    const attributeRes = this.tryAttributePattern(cleanText, existingNodes);
    if (attributeRes) return attributeRes;

    const definitionRes = this.tryDefinitionPattern(cleanText, existingNodes);
    if (definitionRes) return definitionRes;

    if (options.allowFallback === false) {
      return {
        nodes: [],
        edges: [],
        detectedPattern: 'unknown',
        matchedPhrases: [],
        explanation: 'No strict structural pattern matched.',
      };
    }

    // Fallback: general entity association or topic sentence
    return this.fallbackTopicExtraction(cleanText, existingNodes);
  }

  /**
   * 6. Definition / Functional Role Pattern
   * e.g. "Vector embeddings are defined as numerical representations of semantic meaning"
   */
  private tryDefinitionPattern(
    text: string,
    existingNodes: ConceptNode[]
  ): ExtractionResult | null {
    const defRegex = /^([\w\s-]{2,40}?)\s+(?:is defined as|are defined as|refers to|acts as|serves as|means)\s+(.+)$/i;
    const match = text.match(defRegex);
    if (!match) return null;

    const subj = this.cleanEntityName(match[1]);
    const rawDesc = match[2].replace(/[,.;\s]+$/, '').trim();
    const descWords = rawDesc.split(/\s+/).slice(0, 5).join(' ');
    const obj = this.cleanEntityName(descWords);

    if (!subj || !obj || this.isWeakWord(subj) || this.isWeakWord(obj)) return null;
    if (subj.toLowerCase() === obj.toLowerCase()) return null;

    const newNodes: ConceptNode[] = [];
    const ts = Date.now();
    let subjNode = existingNodes.find((n) => n.label.toLowerCase() === subj.toLowerCase());
    if (!subjNode) {
      subjNode = {
        id: `def-${this.slugify(subj)}-${ts}`,
        label: this.capitalizeWords(subj),
        type: existingNodes.length === 0 ? 'root' : 'entity',
        depth: existingNodes.length === 0 ? 0 : 1,
        createdAt: ts,
        color: '#6366f1',
      };
      newNodes.push(subjNode);
    }

    let objNode = existingNodes.find((n) => n.label.toLowerCase() === obj.toLowerCase());
    if (!objNode) {
      objNode = {
        id: `def-${this.slugify(obj)}-${ts + 1}`,
        label: this.capitalizeWords(obj),
        type: 'property',
        depth: subjNode.depth + 1,
        createdAt: ts + 1,
        color: '#22d3ee',
      };
      newNodes.push(objNode);
    }

    return {
      nodes: newNodes,
      edges: [
        {
          id: `edge-${subjNode.id}-${objNode.id}`,
          source: subjNode.id,
          target: objNode.id,
          relationType: 'attribute',
          label: 'defined as',
        },
      ],
      detectedPattern: 'definition',
      matchedPhrases: [subj, obj],
      explanation: `Extracted definition: ${subj} -> ${obj}`,
    };
  }

  /**
   * Strips filler speech words common in spoken lectures
   */
  private sanitizeSpokenText(text: string): string {
    return text
      .replace(/\b(um|uh|you know|basically|so to speak|like I said|as we can see|actually|literally)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * 1. Hierarchy / Taxonomy Pattern
   * e.g. "There are 2 main types of database, relational and non-relational"
   * e.g. "Types of cloud computing include IaaS, PaaS, and SaaS"
   * e.g. "Under relational, we have PostgreSQL and MySQL"
   */
  private tryHierarchyPattern(
    text: string,
    existingNodes: ConceptNode[],
    existingEdges: ConceptEdge[]
  ): ExtractionResult | null {
    // Pattern A: "there are (N) (main/major) types/kinds/categories of [ROOT], [A] and [B] / [A], [B], and [C]"
    const typeRegex = /(?:there are\s+(?:\w+\s+)?(?:types|categories|kinds|branches|classes|forms)\s+of\s+|types\s+of\s+|categories\s+of\s+)([\w\s-]+?)(?:\s+are|\s+include|\s*[:,])\s+(.+)/i;
    const matchA = text.match(typeRegex);

    if (matchA) {
      const rawRoot = matchA[1].trim();
      const rawChildren = matchA[2].trim();
      const rootLabel = this.capitalizeWords(this.cleanEntityName(rawRoot));
      const childLabels = this.splitItems(rawChildren);

      if (rootLabel && childLabels.length > 0) {
        return this.buildHierarchyGraph(rootLabel, childLabels, existingNodes, existingEdges, 'Detected taxonomy / type breakdown');
      }
    }

    // Pattern B: "[ROOT] can be divided / classified / broken down into [A], [B]..."
    const divideRegex = /([\w\s-]+?)\s+(?:can be|is|are)\s+(?:divided|classified|categorized|split|broken down)\s+into\s+(.+)/i;
    const matchB = text.match(divideRegex);
    if (matchB) {
      const rootLabel = this.capitalizeWords(this.cleanEntityName(matchB[1]));
      const childLabels = this.splitItems(matchB[2]);
      if (rootLabel && childLabels.length > 0) {
        return this.buildHierarchyGraph(rootLabel, childLabels, existingNodes, existingEdges, 'Detected structural classification');
      }
    }

    // Pattern C: "[ROOT] consists of / includes / comprises [A], [B], and [C]"
    const consistsRegex = /([\w\s-]+?)\s+(?:consists of|is composed of|comprises|includes)\s+(.+)/i;
    const matchC = text.match(consistsRegex);
    if (matchC) {
      const rawSubject = this.cleanEntityName(matchC[1]);
      if (!this.isWeakWord(rawSubject)) {
        const rootLabel = this.capitalizeWords(rawSubject);
        const childLabels = this.splitItems(matchC[2]);
        if (rootLabel && childLabels.length >= 2) {
          return this.buildHierarchyGraph(rootLabel, childLabels, existingNodes, existingEdges, 'Detected component breakdown');
        }
      }
    }

    // Pattern D: "Under [EXISTING NODE], we have / examples are [A] and [B]"
    const subRegex = /(?:under|in|for)\s+([\w\s-]+?)[,:]\s+(?:we have|examples include|such as|we see)\s+(.+)/i;
    const matchD = text.match(subRegex);
    if (matchD) {
      const parentLabel = this.capitalizeWords(this.cleanEntityName(matchD[1]));
      const childLabels = this.splitItems(matchD[2]);
      if (childLabels.length > 0) {
        // Try to match parent in existing nodes
        return this.buildHierarchyGraph(parentLabel, childLabels, existingNodes, existingEdges, 'Detected sub-category / examples');
      }
    }

    return null;
  }

  /**
   * 2. Sequence / Process Flow Pattern
   * e.g. "First we collect the raw data, then we preprocess it, next we train the model, and finally we evaluate the accuracy"
   * e.g. "Step 1: ingest data, Step 2: process data, Step 3: visualize output"
   */
  private trySequencePattern(
    text: string,
    existingNodes: ConceptNode[]
  ): ExtractionResult | null {
    // Check for sequence transition markers
    const sequenceKeywords = [
      /\bfirst(?:ly)?\b/i,
      /\bthen\b/i,
      /\bnext\b/i,
      /\bafter that\b/i,
      /\bfinally\b/i,
      /\bstep\s*\d+\b/i,
      /\bpipeline\b/i,
    ];

    const matchCount = sequenceKeywords.filter((r) => r.test(text)).length;
    const hasFlowMarkers = matchCount >= 2 || /\b(first|step 1)\b/i.test(text) || /\bpipeline\b/i.test(text);

    if (!hasFlowMarkers) return null;

    // Split sentence by sequence conjunctions
    const parts = text.split(/\b(?:first(?:ly)?|second(?:ly)?|third(?:ly)?|then|next|after that|finally|subsequently)\b/i);
    const steps: string[] = [];

    parts.forEach((p) => {
      let cleaned = p
        .replace(/^[,:\s]+/, '')
        .replace(/[,.;\s]+$/, '')
        .replace(/[,;\s]+\b(?:and|also|then)\b\s*$/i, '')
        .trim();
      // Remove leading filler like "we", "you", "the teacher"
      const action = cleaned.replace(/^(we\s+(?:need to\s+|must\s+|can\s+|have to\s+)?|you\s+|it\s+)/i, '').trim();
      if (action.length > 3 && !this.isWeakWord(action)) {
        steps.push(this.formatStepLabel(action));
      }
    });

    if (steps.length >= 2) {
      const newNodes: ConceptNode[] = [];
      const newEdges: ConceptEdge[] = [];
      let previousNodeId: string | null = null;

      // Check if we already have an existing sequence to append to
      const lastStepNode = existingNodes.filter((n) => n.type === 'step').pop();
      let stepIndex = lastStepNode ? (lastStepNode.metadata?.stepNumber || existingNodes.length) + 1 : 1;

      steps.forEach((stepText) => {
        const nodeId = `step-${this.slugify(stepText)}-${Date.now()}`;
        const node: ConceptNode = {
          id: nodeId,
          label: stepText,
          type: 'step',
          depth: stepIndex,
          createdAt: Date.now(),
          color: '#10b981', // green for steps
          metadata: { stepNumber: stepIndex },
        };
        newNodes.push(node);

        const sourceId = previousNodeId || (lastStepNode ? lastStepNode.id : null);
        if (sourceId) {
          newEdges.push({
            id: `edge-${sourceId}-${nodeId}`,
            source: sourceId,
            target: nodeId,
            relationType: 'sequence',
            label: `Step ${stepIndex}`,
            animated: true,
          });
        }

        previousNodeId = nodeId;
        stepIndex++;
      });

      this.memory.currentSequenceStep = stepIndex;

      return {
        nodes: newNodes,
        edges: newEdges,
        detectedPattern: 'sequence',
        matchedPhrases: steps,
        explanation: `Extracted ${steps.length}-stage sequential workflow / pipeline.`,
      };
    }

    return null;
  }

  /**
   * 3. Comparison / Contrast Pattern
   * e.g. "SQL vs NoSQL"
   * e.g. "The difference between Relational and Non-relational is that Relational uses tables whereas Non-relational uses documents"
   */
  private tryComparisonPattern(
    text: string,
    existingNodes: ConceptNode[],
    existingEdges: ConceptEdge[]
  ): ExtractionResult | null {
    // Pattern A: "[A] vs [B]" or "[A] versus [B]"
    const vsRegex = /(?:compare\s+|comparing\s+|contrast\s+)?([\w\s-]+?)\s+(?:vs\.?|versus)\s+([\w\s-]+)/i;
    const matchVs = text.match(vsRegex);

    if (matchVs) {
      const entityA = this.capitalizeWords(this.cleanEntityName(matchVs[1].replace(/^(?:compare|comparing)\s+/i, '')));
      const entityB = this.capitalizeWords(this.cleanEntityName(matchVs[2].split(/[,.;:]|\b(?:where|while|whereas)\b/i)[0]));

      if (entityA && entityB && entityA !== entityB) {
        return this.buildComparisonGraph(entityA, entityB, text, existingNodes, existingEdges);
      }
    }

    // Pattern B: "difference between [A] and [B] is..."
    const diffRegex = /(?:difference between|comparing|contrast between)\s+([\w\s-]+?)\s+and\s+([\w\s-]+?)(?:\s+is|\s*[,:])/i;
    const matchDiff = text.match(diffRegex);
    if (matchDiff) {
      const entityA = this.capitalizeWords(this.cleanEntityName(matchDiff[1]));
      const entityB = this.capitalizeWords(this.cleanEntityName(matchDiff[2]));
      if (entityA && entityB) {
        return this.buildComparisonGraph(entityA, entityB, text, existingNodes, existingEdges);
      }
    }

    // Pattern C: "[A] uses/has [X], while/whereas [B] uses/has [Y]"
    const whileRegex = /([\w\s-]+?)\s+(?:uses|has|features|is)\s+([\w\s-]+?)[,;]?\s+(?:while|whereas|on the other hand)\s+([\w\s-]+?)\s+(?:uses|has|features|is)\s+([\w\s-]+)/i;
    const matchWhile = text.match(whileRegex);
    if (matchWhile) {
      const entityA = this.capitalizeWords(this.cleanEntityName(matchWhile[1]));
      const traitA = this.cleanEntityName(matchWhile[2]);
      const entityB = this.capitalizeWords(this.cleanEntityName(matchWhile[3]));
      const traitB = this.cleanEntityName(matchWhile[4]);

      const result = this.buildComparisonGraph(entityA, entityB, text, existingNodes, existingEdges);
      if (traitA && traitB) {
        // Add contrasting trait nodes
        const nodeAId = result.nodes.find((n) => n.label === entityA)?.id;
        const nodeBId = result.nodes.find((n) => n.label === entityB)?.id;
        if (nodeAId && nodeBId) {
          const traitANode: ConceptNode = {
            id: `trait-${this.slugify(traitA)}-${Date.now()}`,
            label: this.capitalizeWords(traitA),
            type: 'property',
            depth: 2,
            createdAt: Date.now(),
            color: '#38bdf8',
          };
          const traitBNode: ConceptNode = {
            id: `trait-${this.slugify(traitB)}-${Date.now()}`,
            label: this.capitalizeWords(traitB),
            type: 'property',
            depth: 2,
            createdAt: Date.now(),
            color: '#fb923c',
          };
          result.nodes.push(traitANode, traitBNode);
          result.edges.push(
            {
              id: `edge-${nodeAId}-${traitANode.id}`,
              source: nodeAId,
              target: traitANode.id,
              relationType: 'attribute',
              label: 'features',
            },
            {
              id: `edge-${nodeBId}-${traitBNode.id}`,
              source: nodeBId,
              target: traitBNode.id,
              relationType: 'attribute',
              label: 'features',
            }
          );
        }
      }
      return result;
    }

    return null;
  }

  /**
   * 4. Cause and Effect Pattern
   * e.g. "High latency causes request timeouts, which leads to system downtime"
   */
  private tryCauseEffectPattern(
    text: string,
    existingNodes: ConceptNode[]
  ): ExtractionResult | null {
    // Check if sentence has cause-effect keywords
    const causeVerbRegex = /\b(?:causes|leads to|results in|triggers|produces|brings about)\b/i;
    if (!causeVerbRegex.test(text)) return null;

    // Split on "which leads to" or "which causes" for chained effects
    const chainParts = text.split(/,\s*which\s+(?:causes|leads to|results in|triggers)\s+/i);
    const primaryPart = chainParts[0];
    const secondaryPart = chainParts[1] ? chainParts[1].replace(/[,.;\s]+$/, '').trim() : null;

    const match = primaryPart.match(/([\w\s-]+?)\s+(?:causes|leads to|results in|triggers|produces|brings about)\s+(.+)/i);

    if (match) {
      const cause = this.cleanEntityName(match[1]);
      const effect1 = this.cleanEntityName(match[2].replace(/[,.;\s]+$/, ''));
      const effect2 = secondaryPart ? this.cleanEntityName(secondaryPart) : null;

      if (cause && effect1 && !this.isWeakWord(cause) && !this.isWeakWord(effect1)) {
        const newNodes: ConceptNode[] = [];
        const newEdges: ConceptEdge[] = [];

        // Check if cause exists
        let causeNode = existingNodes.find((n) => n.label.toLowerCase() === cause.toLowerCase());
        if (!causeNode) {
          causeNode = {
            id: `cause-${this.slugify(cause)}-${Date.now()}`,
            label: this.capitalizeWords(cause),
            type: 'cause',
            depth: 0,
            createdAt: Date.now(),
            color: '#f43f5e', // red/coral for cause
          };
          newNodes.push(causeNode);
        }

        const effect1Node: ConceptNode = {
          id: `effect-${this.slugify(effect1)}-${Date.now()}`,
          label: this.capitalizeWords(effect1),
          type: 'effect',
          depth: 1,
          createdAt: Date.now(),
          color: '#fbbf24', // amber for effect
        };
        newNodes.push(effect1Node);

        newEdges.push({
          id: `edge-${causeNode.id}-${effect1Node.id}`,
          source: causeNode.id,
          target: effect1Node.id,
          relationType: 'cause-effect',
          label: 'leads to',
          animated: true,
        });

        if (effect2 && !this.isWeakWord(effect2)) {
          const effect2Node: ConceptNode = {
            id: `effect-${this.slugify(effect2)}-${Date.now() + 1}`,
            label: this.capitalizeWords(effect2),
            type: 'effect',
            depth: 2,
            createdAt: Date.now() + 1,
            color: '#ef4444',
          };
          newNodes.push(effect2Node);

          newEdges.push({
            id: `edge-${effect1Node.id}-${effect2Node.id}`,
            source: effect1Node.id,
            target: effect2Node.id,
            relationType: 'cause-effect',
            label: 'leads to',
            animated: true,
          });
        }

        return {
          nodes: newNodes,
          edges: newEdges,
          detectedPattern: 'cause-effect',
          matchedPhrases: [cause, effect1, ...(effect2 ? [effect2] : [])],
          explanation: `Identified causal chain: ${cause} -> ${effect1}${effect2 ? ` -> ${effect2}` : ''}`,
        };
      }
    }

    return null;
  }

  /**
   * 5. Attribute / Property Pattern
   * e.g. "Relational databases use ACID transactions and SQL schemas"
   */
  private tryAttributePattern(
    text: string,
    existingNodes: ConceptNode[]
  ): ExtractionResult | null {
    const attrRegex = /([\w\s-]+?)\s+(?:uses|features|requires|provides|supports|relies on)\s+(.+)/i;
    const match = text.match(attrRegex);

    if (match) {
      const subject = this.cleanEntityName(match[1]);
      const properties = this.splitItems(match[2]);

      if (subject && properties.length > 0 && !this.isWeakWord(subject)) {
        // Find existing subject or memory root
        let targetSubjectNode = existingNodes.find(
          (n) => n.label.toLowerCase() === subject.toLowerCase() || subject.toLowerCase().includes(n.label.toLowerCase())
        );

        const newNodes: ConceptNode[] = [];
        const newEdges: ConceptEdge[] = [];

        if (!targetSubjectNode) {
          targetSubjectNode = {
            id: `entity-${this.slugify(subject)}-${Date.now()}`,
            label: this.capitalizeWords(subject),
            type: 'entity',
            depth: 1,
            createdAt: Date.now(),
            color: '#818cf8',
          };
          newNodes.push(targetSubjectNode);
        }

        properties.forEach((prop, idx) => {
          if (!this.isWeakWord(prop)) {
            const propNode: ConceptNode = {
              id: `prop-${this.slugify(prop)}-${Date.now() + idx}`,
              label: this.capitalizeWords(prop),
              type: 'property',
              depth: targetSubjectNode!.depth + 1,
              createdAt: Date.now() + idx,
              color: '#38bdf8',
            };
            newNodes.push(propNode);

            newEdges.push({
              id: `edge-${targetSubjectNode!.id}-${propNode.id}`,
              source: targetSubjectNode!.id,
              target: propNode.id,
              relationType: 'attribute',
              label: 'uses',
            });
          }
        });

        if (newNodes.length > 0) {
          return {
            nodes: newNodes,
            edges: newEdges,
            detectedPattern: 'attribute',
            matchedPhrases: properties,
            explanation: `Associated properties/features with ${targetSubjectNode.label}`,
          };
        }
      }
    }

    return null;
  }

  /**
   * Fallback: Top-level topic sentence or general entity
   */
  private fallbackTopicExtraction(
    text: string,
    existingNodes: ConceptNode[]
  ): ExtractionResult {
    // If text mentions an existing node, attach a note or sub-concept
    const lower = text.toLowerCase();
    for (const node of existingNodes) {
      if (lower.includes(node.label.toLowerCase()) && node.label.length > 3) {
        // Found relevant entity
        const extracted = this.extractNounPhrases(text);
        const novelTerms = extracted.filter(
          (t) => !existingNodes.some((en) => en.label.toLowerCase() === t.toLowerCase())
        );

        if (novelTerms.length > 0) {
          const newTerm = novelTerms[0];
          const newNode: ConceptNode = {
            id: `entity-${this.slugify(newTerm)}-${Date.now()}`,
            label: this.capitalizeWords(newTerm),
            type: 'entity',
            depth: node.depth + 1,
            createdAt: Date.now(),
            color: '#a78bfa',
          };
          return {
            nodes: [newNode],
            edges: [
              {
                id: `edge-${node.id}-${newNode.id}`,
                source: node.id,
                target: newNode.id,
                relationType: 'parent-child',
                label: 'relates to',
              },
            ],
            detectedPattern: 'hierarchy',
            matchedPhrases: [newTerm],
            explanation: `Connected ${newTerm} to existing topic ${node.label}`,
          };
        }
      }
    }

    // If completely new and canvas is empty or fresh topic
    if (existingNodes.length === 0) {
      const topicMatches = text.match(/(?:today we are talking about|let's discuss|introduction to|overview of|focus on)\s+([\w\s-]+)/i);
      const rawTopic = topicMatches ? topicMatches[1] : this.extractNounPhrases(text)[0];

      if (rawTopic && !this.isWeakWord(rawTopic)) {
        const rootNode: ConceptNode = {
          id: `root-${this.slugify(rawTopic)}-${Date.now()}`,
          label: this.capitalizeWords(rawTopic),
          type: 'root',
          depth: 0,
          createdAt: Date.now(),
          color: '#6366f1', // Indigo primary
        };
        this.memory.activeRootId = rootNode.id;
        return {
          nodes: [rootNode],
          edges: [],
          detectedPattern: 'hierarchy',
          matchedPhrases: [rawTopic],
          explanation: `Established root lecture topic: ${rootNode.label}`,
        };
      }
    }

    return {
      nodes: [],
      edges: [],
      detectedPattern: 'unknown',
      matchedPhrases: [],
      explanation: 'No structural patterns matched this sentence.',
    };
  }

  // --- Helper graph construction methods ---

  private buildHierarchyGraph(
    rootLabel: string,
    children: string[],
    existingNodes: ConceptNode[],
    existingEdges: ConceptEdge[],
    explanation: string
  ): ExtractionResult {
    const newNodes: ConceptNode[] = [];
    const newEdges: ConceptEdge[] = [];

    // Check if root already exists
    let rootNode = existingNodes.find((n) => n.label.toLowerCase() === rootLabel.toLowerCase());
    if (!rootNode) {
      rootNode = {
        id: `node-${this.slugify(rootLabel)}-${Date.now()}`,
        label: rootLabel,
        type: existingNodes.length === 0 ? 'root' : 'category',
        depth: existingNodes.length === 0 ? 0 : 1,
        createdAt: Date.now(),
        color: existingNodes.length === 0 ? '#6366f1' : '#3b82f6',
      };
      newNodes.push(rootNode);
    }
    this.memory.activeRootId = rootNode.id;

    children.forEach((child, idx) => {
      const cleanedChild = this.capitalizeWords(this.cleanEntityName(child));
      if (!cleanedChild || this.isWeakWord(cleanedChild)) return;

      // Check if child already exists
      const existingChild = existingNodes.find((n) => n.label.toLowerCase() === cleanedChild.toLowerCase());
      if (existingChild) {
        // Connect if edge doesn't exist
        const hasEdge = existingEdges.some((e) => e.source === rootNode!.id && e.target === existingChild.id);
        if (!hasEdge) {
          newEdges.push({
            id: `edge-${rootNode!.id}-${existingChild.id}`,
            source: rootNode!.id,
            target: existingChild.id,
            relationType: 'parent-child',
            label: 'type of',
          });
        }
      } else {
        const childNode: ConceptNode = {
          id: `node-${this.slugify(cleanedChild)}-${Date.now() + idx}`,
          label: cleanedChild,
          type: 'category',
          depth: rootNode!.depth + 1,
          createdAt: Date.now() + idx,
          color: '#3b82f6',
        };
        newNodes.push(childNode);

        newEdges.push({
          id: `edge-${rootNode!.id}-${childNode.id}`,
          source: rootNode!.id,
          target: childNode.id,
          relationType: 'parent-child',
          label: 'type of',
        });
      }
    });

    return {
      nodes: newNodes,
      edges: newEdges,
      detectedPattern: 'hierarchy',
      matchedPhrases: [rootLabel, ...children],
      explanation,
    };
  }

  private buildComparisonGraph(
    entityA: string,
    entityB: string,
    _context: string,
    existingNodes: ConceptNode[],
    existingEdges: ConceptEdge[]
  ): ExtractionResult {
    const newNodes: ConceptNode[] = [];
    const newEdges: ConceptEdge[] = [];

    let nodeA = existingNodes.find((n) => n.label.toLowerCase() === entityA.toLowerCase());
    if (!nodeA) {
      nodeA = {
        id: `comp-${this.slugify(entityA)}-${Date.now()}`,
        label: entityA,
        type: 'comparison',
        depth: 0,
        createdAt: Date.now(),
        color: '#06b6d4', // Cyan
      };
      newNodes.push(nodeA);
    }

    let nodeB = existingNodes.find((n) => n.label.toLowerCase() === entityB.toLowerCase());
    if (!nodeB) {
      nodeB = {
        id: `comp-${this.slugify(entityB)}-${Date.now() + 1}`,
        label: entityB,
        type: 'comparison',
        depth: 0,
        createdAt: Date.now() + 1,
        color: '#f97316', // Orange
      };
      newNodes.push(nodeB);
    }

    // Add bidirectional or comparison edge
    const hasEdge = existingEdges.some(
      (e) => (e.source === nodeA!.id && e.target === nodeB!.id) || (e.source === nodeB!.id && e.target === nodeA!.id)
    );

    if (!hasEdge) {
      newEdges.push({
        id: `edge-comp-${nodeA.id}-${nodeB.id}`,
        source: nodeA.id,
        target: nodeB.id,
        relationType: 'comparison',
        label: 'vs / compare',
        animated: true,
      });
    }

    return {
      nodes: newNodes,
      edges: newEdges,
      detectedPattern: 'comparison',
      matchedPhrases: [entityA, entityB],
      explanation: `Set up side-by-side comparison between ${entityA} and ${entityB}`,
    };
  }

  // --- String cleaning & parsing utilities ---

  private splitItems(str: string): string[] {
    return str
      .split(/,\s*(?:and\s+)?|\s+and\s+|\s*;\s*|\s*\/\s*/i)
      .map((s) => s.trim().replace(/^[,.:;\s]+|[,.:;\s]+$/g, ''))
      .filter((s) => s.length > 1 && !this.isWeakWord(s));
  }

  private cleanEntityName(raw: string): string {
    return raw
      .replace(/^(the|a|an|some|many|all|our|these|those)\s+/i, '')
      .replace(/^(main|major|key|primary|essential)\s+/i, '')
      .replace(/\s+(database|databases|system|systems)$/i, (match) => match.trim()) // preserve key terms
      .trim();
  }

  private formatStepLabel(action: string): string {
    const capitalized = this.capitalizeWords(action);
    return capitalized.length > 40 ? `${capitalized.substring(0, 37)}...` : capitalized;
  }

  private capitalizeWords(str: string): string {
    if (!str) return '';
    return str
      .split(' ')
      .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : ''))
      .join(' ');
  }

  private slugify(str: string): string {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 18);
  }

  private isWeakWord(word: string): boolean {
    const stopWords = new Set([
      'it', 'they', 'them', 'this', 'that', 'these', 'those', 'there', 'here',
      'something', 'things', 'stuff', 'way', 'ways', 'point', 'points',
      'concept', 'idea', 'fact', 'case', 'one', 'two', 'other', 'another',
      'very', 'much', 'more', 'less', 'which', 'what', 'who', 'how', 'when',
      'where', 'today', 'yesterday', 'currently', 'usually', 'however', 'yes', 'ok',
    ]);
    return stopWords.has(word.toLowerCase().trim());
  }

  private extractNounPhrases(text: string): string[] {
    const cleaned = text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '');
    const words = cleaned.split(/\s+/).filter((w) => w.length > 3 && !this.isWeakWord(w));
    if (words.length >= 2) {
      return [words.slice(0, 2).join(' ')];
    }
    return words.slice(0, 1);
  }
}

export const nlpExtractor = new NLPExtractor();
