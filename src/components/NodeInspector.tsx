import React from 'react';
import type { ConceptNode, ConceptEdge } from '../types';
import { PlusCircle, Trash2, X, GitBranch, Tag } from 'lucide-react';

interface NodeInspectorProps {
  nodeId: string | null;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  onClose: () => void;
  onAddChild: (parentId: string) => void;
  onDeleteNode: (nodeId: string) => void;
}

export const NodeInspector: React.FC<NodeInspectorProps> = ({
  nodeId,
  nodes,
  edges,
  onClose,
  onAddChild,
  onDeleteNode,
}) => {
  if (!nodeId) return null;

  const node = nodes.find((n) => n.id === nodeId);
  if (!node) return null;

  // Find incoming and outgoing edges
  const parentEdges = edges.filter((e) => e.target === nodeId);
  const childEdges = edges.filter((e) => e.source === nodeId);

  const parentNames = parentEdges
    .map((e) => nodes.find((n) => n.id === e.source)?.label)
    .filter(Boolean);

  const childNames = childEdges
    .map((e) => nodes.find((n) => n.id === e.target)?.label)
    .filter(Boolean);

  return (
    <div className="absolute top-4 right-4 max-w-sm rounded-2xl glass-panel p-4 shadow-2xl border border-slate-700/80 text-xs text-slate-200 z-30 animate-fadeIn space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: node.color || '#6366f1' }}
          />
          <span className="font-bold text-white text-sm">{node.label}</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Details */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-slate-400 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-cyan-400" />
            <span>Concept Role:</span>
          </span>
          <span className="font-semibold uppercase tracking-wide text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300">
            {node.type}
          </span>
        </div>

        {parentNames.length > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1">
              <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
              <span>Parent Concept:</span>
            </span>
            <span className="font-medium text-slate-200">{parentNames.join(', ')}</span>
          </div>
        )}

        {childNames.length > 0 && (
          <div className="flex items-start justify-between">
            <span className="text-slate-400">Child Branches:</span>
            <span className="font-medium text-slate-300 text-right max-w-[180px] line-clamp-2">
              {childNames.join(', ')}
            </span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-700/60">
        <button
          onClick={() => onAddChild(node.id)}
          className="flex-1 py-1.5 px-2.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 font-bold flex items-center justify-center gap-1.5 transition border border-cyan-500/30"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Add Branch</span>
        </button>

        <button
          onClick={() => onDeleteNode(node.id)}
          className="py-1.5 px-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-semibold flex items-center gap-1 transition border border-red-500/30"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
};
