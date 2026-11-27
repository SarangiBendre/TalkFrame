import React, { useState } from 'react';
import type { ConceptNode, NodeType } from '../types';
import { X, Plus, GitBranch } from 'lucide-react';

interface AddNodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingNodes: ConceptNode[];
  defaultParentId?: string;
  onAddNode: (node: {
    label: string;
    type: NodeType;
    parentId?: string;
    edgeLabel?: string;
  }) => void;
}

export const AddNodeModal: React.FC<AddNodeModalProps> = ({
  isOpen,
  onClose,
  existingNodes,
  defaultParentId,
  onAddNode,
}) => {
  const [label, setLabel] = useState<string>('');
  const [type, setType] = useState<NodeType>('category');
  const [parentId, setParentId] = useState<string>(defaultParentId || '');
  const [edgeLabel, setEdgeLabel] = useState<string>('');

  React.useEffect(() => {
    if (defaultParentId) {
      setParentId(defaultParentId);
    }
  }, [defaultParentId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    onAddNode({
      label: label.trim(),
      type,
      parentId: parentId || undefined,
      edgeLabel: edgeLabel.trim() || undefined,
    });

    setLabel('');
    setParentId('');
    setEdgeLabel('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">Add Concept Node</h3>
              <p className="text-xs text-slate-400">Insert custom box directly into the diagram</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Label */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Concept Label</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Distributed Caching, ACID Schema..."
              autoFocus
              className="w-full text-xs py-2.5 px-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 outline-none focus:border-blue-500 transition"
            />
          </div>

          {/* Type Selector */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Concept Role / Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as NodeType)}
              className="w-full text-xs py-2.5 px-3 bg-slate-800 border border-slate-700 rounded-xl text-white outline-none focus:border-blue-500 transition"
            >
              <option value="root">Topic Root</option>
              <option value="category">Category / Branch</option>
              <option value="entity">Entity Node</option>
              <option value="step">Pipeline Step Flow</option>
              <option value="comparison">Comparison / Contrast</option>
              <option value="property">Feature / Property</option>
              <option value="cause">Causal Factor</option>
              <option value="effect">Resulting Effect</option>
            </select>
          </div>

          {/* Connect to Parent Node */}
          {existingNodes.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                <GitBranch className="w-3.5 h-3.5 text-blue-400" />
                <span>Connect To (Parent Node)</span>
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full text-xs py-2.5 px-3 bg-slate-800 border border-slate-700 rounded-xl text-white outline-none focus:border-blue-500 transition"
              >
                <option value="">None (Independent node)</option>
                {existingNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label} ({n.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Edge Label if connected */}
          {parentId && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Relationship Label</label>
              <input
                type="text"
                value={edgeLabel}
                onChange={(e) => setEdgeLabel(e.target.value)}
                placeholder="e.g. type of, leads to, features..."
                className="w-full text-xs py-2 px-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 outline-none focus:border-blue-500 transition"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!label.trim()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition shadow-md shadow-blue-600/20 disabled:opacity-40"
            >
              Add Node
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
