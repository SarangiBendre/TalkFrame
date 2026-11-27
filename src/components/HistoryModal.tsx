import React, { useState } from 'react';
import { historyService } from '../services/historyService';
import type { LectureHistoryItem, ConceptNode, ConceptEdge, TranscriptSegment, LayoutMode } from '../types';
import {
  History,
  X,
  Search,
  Play,
  Trash2,
  Clock,
  Layers,
  FileText,
  Calendar,
  Save,
  Check,
} from 'lucide-react';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestoreSession: (session: LectureHistoryItem) => void;
  currentNodes: ConceptNode[];
  currentEdges: ConceptEdge[];
  currentTranscripts: TranscriptSegment[];
  currentLayout: LayoutMode;
  onSaveCurrentSession?: (title: string) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  onRestoreSession,
  currentNodes,
  currentEdges,
  currentTranscripts,
  currentLayout,
  onSaveCurrentSession,
}) => {
  const [historyList, setHistoryList] = useState<LectureHistoryItem[]>(() =>
    historyService.getAllHistory()
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [saveTitle, setSaveTitle] = useState<string>('');
  const [isSavingCurrent, setIsSavingCurrent] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const filteredHistory = historyList.filter(
    (h) =>
      h.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.subject && h.subject.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentNodes.length === 0 && currentTranscripts.length === 0) return;

    if (onSaveCurrentSession) {
      onSaveCurrentSession(saveTitle.trim() || `Lecture Recording - ${new Date().toLocaleTimeString()}`);
    } else {
      historyService.saveLectureSession(
        saveTitle.trim() || `Lecture Recording - ${new Date().toLocaleTimeString()}`,
        'Live Session',
        180,
        currentNodes,
        currentEdges,
        currentTranscripts,
        currentLayout
      );
    }

    setHistoryList(historyService.getAllHistory());
    setSaveTitle('');
    setIsSavingCurrent(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleDelete = (id: string) => {
    historyService.deleteHistoryItem(id);
    setHistoryList(historyService.getAllHistory());
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}m ${s}s`;
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.toLocaleDateString()} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col text-slate-100 animate-pop-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Lecture History & Saved Sessions</h3>
              <p className="text-xs text-slate-400">Reload, review, or export past recorded concept diagrams</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar: Search & Save Current Session */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lectures by topic..."
              className="w-full text-xs py-2 px-3 pl-9 bg-slate-900 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 outline-none focus:border-cyan-500 transition"
            />
          </div>

          {/* Save current session button */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {saveSuccess && (
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Saved!
              </span>
            )}
            <button
              onClick={() => setIsSavingCurrent(!isSavingCurrent)}
              disabled={currentNodes.length === 0}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold disabled:opacity-40 transition flex items-center gap-1.5 shadow"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Active Session</span>
            </button>
          </div>
        </div>

        {/* Save Current Session Input Banner */}
        {isSavingCurrent && (
          <form
            onSubmit={handleSaveCurrent}
            className="p-3 bg-cyan-950/30 border-b border-cyan-500/30 flex items-center gap-2 text-xs"
          >
            <input
              type="text"
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              placeholder="Enter lecture session name (e.g. Distributed Database Patterns)..."
              autoFocus
              className="flex-1 py-1.5 px-3 bg-slate-900 border border-cyan-500/50 rounded-xl text-white outline-none font-semibold text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold"
            >
              Save Now
            </button>
            <button
              type="button"
              onClick={() => setIsSavingCurrent(false)}
              className="px-2 py-1.5 text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </form>
        )}

        {/* History List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <History className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
              <p className="text-sm font-semibold">No recorded lectures found</p>
              <p className="text-xs text-slate-500">
                Start speaking into the mic or save your active canvas session to see it here.
              </p>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-950 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.thumbnailColor || '#6366f1' }}
                    />
                    <h4 className="font-bold text-white text-sm leading-tight">{item.title}</h4>
                    {item.subject && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900 text-cyan-400 border border-slate-800 uppercase">
                        {item.subject}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      {formatDate(item.createdAt)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {formatDuration(item.durationSecs)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Layers className="w-3 h-3 text-indigo-400" />
                      {item.nodeCount} concepts
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <FileText className="w-3 h-3 text-emerald-400" />
                      {item.wordCount} words
                    </span>
                  </div>

                  {/* Preview node labels */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.nodes.slice(0, 4).map((n) => (
                      <span
                        key={n.id}
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-900/90 text-slate-300 border border-slate-800"
                      >
                        {n.label}
                      </span>
                    ))}
                    {item.nodes.length > 4 && (
                      <span className="text-[10px] text-slate-500 font-mono self-center">
                        +{item.nodes.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => {
                      onRestoreSession(item);
                      onClose();
                    }}
                    title="Load Lecture onto Canvas"
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition shadow"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Load Canvas</span>
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    title="Delete Session"
                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>{historyList.length} recorded lecture sessions</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
