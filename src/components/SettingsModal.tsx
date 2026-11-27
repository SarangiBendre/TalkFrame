import React, { useState } from 'react';
import { geminiService } from '../services/geminiService';
import { X, Key, ShieldCheck, Cpu, Sparkles } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  engineMode: 'local' | 'gemini';
  onChangeEngineMode: (mode: 'local' | 'gemini') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  engineMode,
  onChangeEngineMode,
}) => {
  const [apiKey, setApiKey] = useState<string>(geminiService.getApiKey());
  const [showKey, setShowKey] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSave = () => {
    geminiService.setApiKey(apiKey);
    if (apiKey.trim()) {
      onChangeEngineMode('gemini');
    }
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-slate-200 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">Assistant Engine Settings</h3>
              <p className="text-xs text-slate-400">Configure NLP & AI Extraction Pipeline</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Engine Mode Toggle */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300">Extraction Engine</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onChangeEngineMode('local')}
              className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                engineMode === 'local'
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300 ring-1 ring-blue-500/40'
                  : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <Cpu className="w-4 h-4 text-blue-400" />
                <span>Local NLP Engine</span>
              </div>
              <span className="text-[11px] text-slate-400 leading-tight">
                Instant &lt;10ms latency, zero API key required, runs 100% offline in browser.
              </span>
            </button>

            <button
              onClick={() => onChangeEngineMode('gemini')}
              className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                engineMode === 'gemini'
                  ? 'bg-purple-600/20 border-purple-500 text-purple-300 ring-1 ring-purple-500/40'
                  : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>Gemini Flash AI</span>
              </div>
              <span className="text-[11px] text-slate-400 leading-tight">
                Deep semantic concept extraction powered by Google Gemini 1.5/2.0 Flash.
              </span>
            </button>
          </div>
        </div>

        {/* Gemini API Key Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>Google Gemini API Key</span>
            </label>
            <span className="text-[10px] text-slate-500">Optional for Local Mode</span>
          </div>

          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full text-xs py-2.5 px-3 pr-16 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 outline-none focus:border-blue-500 transition font-mono"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2.5 top-2.5 text-[10px] text-slate-400 hover:text-slate-200"
            >
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
          <p className="text-[10px] text-slate-500">
            Keys are stored solely in your local browser storage and never sent elsewhere.
          </p>
        </div>

        {/* Speech & Anti-Thrashing Details */}
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Anti-Thrashing Transcript Buffering</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Interim speech words update the live subtitle ribbon instantly, while node generation is debounced to pause boundaries (500ms) to ensure smooth, jitter-free teaching visuals.
          </p>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition shadow-md shadow-blue-600/20"
          >
            {savedSuccess ? 'Saved!' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
};
