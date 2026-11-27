import React from 'react';
import { X, Keyboard, Video } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 text-slate-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">Presenter Guide & Shortcuts</h3>
              <p className="text-xs text-slate-400">Fast controls for seamless video recording</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Keyboard Shortcuts List */}
        <div className="space-y-2 text-xs">
          <span className="font-bold text-slate-300 block uppercase tracking-wider text-[10px]">
            In-Flight Keyboard Hotkeys
          </span>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">Undo Last Node</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-cyan-300">
                Ctrl + Z
              </kbd>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">Pause Auto-Draw</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-amber-300">
                Space
              </kbd>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">Fit View to Screen</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-emerald-300">
                F
              </kbd>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-300">Unfocus / Close</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-slate-400">
                Esc
              </kbd>
            </div>
          </div>
        </div>

        {/* Mouse & Canvas Gestures */}
        <div className="space-y-2 text-xs">
          <span className="font-bold text-slate-300 block uppercase tracking-wider text-[10px]">
            Canvas Micro-Interactions
          </span>

          <div className="space-y-1.5">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Click any node box:</span>
              <span className="font-semibold text-slate-200">Spotlight node & dim other branches</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Hover node quick buttons:</span>
              <span className="font-semibold text-slate-200">Add branch (+), Edit label, or Remove</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-center justify-between">
              <span className="text-slate-400">Drag canvas background:</span>
              <span className="font-semibold text-slate-200">Pan infinite canvas</span>
            </div>
          </div>
        </div>

        {/* OBS Chroma Key Pro-Tip */}
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-emerald-300">
            <Video className="w-4 h-4 text-emerald-400" />
            <span>OBS Studio Broadcast Setup</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Click <strong>"OBS Key"</strong> in the top header to turn the canvas pure chroma-green (#00FF00). In OBS Studio, add a <em>Window Capture</em> source with a <em>Chroma Key filter</em> to render clean concept diagrams floating over your camera feed in real time!
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
