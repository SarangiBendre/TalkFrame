import React, { useState } from 'react';
import { geminiService } from '../services/geminiService';
import {
  X,
  Key,
  Cpu,
  Sparkles,
  Sliders,
  Palette,
  Volume2,
  RotateCcw,
  Eraser,
  Check,
  Globe,
  Gauge,
  Layers,
} from 'lucide-react';
import type { LayoutMode } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  engineMode: 'local' | 'gemini';
  onChangeEngineMode: (mode: 'local' | 'gemini') => void;
  layoutMode: LayoutMode;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  gridStyle: 'dots' | 'grid' | 'none';
  onChangeGridStyle: (style: 'dots' | 'grid' | 'none') => void;
  onClearCanvas: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  engineMode,
  onChangeEngineMode,
  layoutMode,
  onChangeLayoutMode,
  gridStyle,
  onChangeGridStyle,
  onClearCanvas,
}) => {
  const [activeTab, setActiveTab] = useState<'voice' | 'canvas' | 'ai' | 'reset'>('voice');
  const [apiKey, setApiKey] = useState<string>(geminiService.getApiKey());
  const [showKey, setShowKey] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Studio customization states (persisted in localStorage)
  const [speechLang, setSpeechLang] = useState<string>(() => {
    return localStorage.getItem('talkframe_speech_lang') || 'en-US';
  });
  const [pauseDebounceMs, setPauseDebounceMs] = useState<number>(() => {
    return parseInt(localStorage.getItem('talkframe_debounce_ms') || '650', 10);
  });
  const [animationMode, setAnimationMode] = useState<string>(() => {
    return localStorage.getItem('talkframe_anim_mode') || 'gentle';
  });

  if (!isOpen) return null;

  const handleSave = () => {
    geminiService.setApiKey(apiKey);
    if (apiKey.trim()) {
      onChangeEngineMode('gemini');
    }
    localStorage.setItem('talkframe_speech_lang', speechLang);
    localStorage.setItem('talkframe_debounce_ms', pauseDebounceMs.toString());
    localStorage.setItem('talkframe_anim_mode', animationMode);

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 600);
  };

  const handleResetDefaults = () => {
    setSpeechLang('en-US');
    setPauseDebounceMs(650);
    setAnimationMode('gentle');
    onChangeLayoutMode('auto');
    onChangeGridStyle('dots');
    localStorage.removeItem('talkframe_speech_lang');
    localStorage.removeItem('talkframe_debounce_ms');
    localStorage.removeItem('talkframe_anim_mode');
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 text-slate-100 space-y-4 animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">TalkFrame Studio Settings</h3>
              <p className="text-xs text-slate-400">Customize voice, canvas, and AI engine preferences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Pills */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('voice')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'voice'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Voice</span>
          </button>
          <button
            onClick={() => setActiveTab('canvas')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'canvas'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Canvas</span>
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'ai'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Engine</span>
          </button>
          <button
            onClick={() => setActiveTab('reset')}
            className={`py-1.5 px-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'reset'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {/* TAB 1: VOICE & MICROPHONE */}
        {activeTab === 'voice' && (
          <div className="space-y-4 text-xs py-1">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Speech Recognition Language</span>
              </label>
              <select
                value={speechLang}
                onChange={(e) => setSpeechLang(e.target.value)}
                className="w-full py-2 px-3 bg-slate-950 border border-slate-700/80 rounded-xl text-white outline-none focus:border-cyan-500"
              >
                <option value="en-US">English (United States)</option>
                <option value="en-GB">English (United Kingdom)</option>
                <option value="en-IN">English (India)</option>
                <option value="en-AU">English (Australia)</option>
                <option value="es-ES">Spanish (Spain / Latino)</option>
                <option value="fr-FR">French (France)</option>
                <option value="de-DE">German (Germany)</option>
                <option value="ja-JP">Japanese (Japan)</option>
                <option value="zh-CN">Mandarin Chinese</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Speech Pause Boundary (Debounce Window)</span>
                </label>
                <span className="font-mono text-cyan-400 font-bold">{pauseDebounceMs}ms</span>
              </div>
              <input
                type="range"
                min={350}
                max={1200}
                step={50}
                value={pauseDebounceMs}
                onChange={(e) => setPauseDebounceMs(parseInt(e.target.value, 10))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400 leading-tight">
                Controls how long you pause before a spoken clause turns into a visual node (prevents stutter or flickering).
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: CANVAS & VISUALS */}
        {activeTab === 'canvas' && (
          <div className="space-y-4 text-xs py-1">
            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Default Diagram Layout</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'auto', label: 'Auto Intelligent' },
                  { id: 'tree', label: 'Mindmap / Tree' },
                  { id: 'flowchart', label: 'Pipeline / Flowchart' },
                  { id: 'comparison', label: 'Comparison Matrix' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onChangeLayoutMode(m.id as LayoutMode)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      layoutMode === m.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-white font-bold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Canvas Grid Pattern</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'dots', label: 'Dot Matrix' },
                  { id: 'grid', label: 'Grid Lines' },
                  { id: 'none', label: 'Clean Studio' },
                ].map((g) => (
                  <button
                    key={g.id}
                    onClick={() => onChangeGridStyle(g.id as any)}
                    className={`py-2 px-2.5 rounded-xl border text-center transition ${
                      gridStyle === g.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 font-bold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-300">Animation Style</label>
              <select
                value={animationMode}
                onChange={(e) => setAnimationMode(e.target.value)}
                className="w-full py-2 px-3 bg-slate-950 border border-slate-700/80 rounded-xl text-white outline-none focus:border-cyan-500"
              >
                <option value="gentle">Decent & Smooth (Gentle GIF-like loops)</option>
                <option value="snappy">Snappy & Instant</option>
                <option value="reduced">Reduced Motion (Clean & Static)</option>
              </select>
            </div>
          </div>
        )}

        {/* TAB 3: AI & SEMANTIC ENGINE */}
        {activeTab === 'ai' && (
          <div className="space-y-4 text-xs py-1">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onChangeEngineMode('local')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                  engineMode === 'local'
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 ring-1 ring-blue-500/40'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <Cpu className="w-4 h-4 text-blue-400" />
                  <span>Local NLP Engine</span>
                </div>
                <span className="text-[11px] text-slate-400 leading-tight">
                  Zero latency (&lt;10ms), 100% offline, privacy guaranteed.
                </span>
              </button>

              <button
                onClick={() => onChangeEngineMode('gemini')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                  engineMode === 'gemini'
                    ? 'bg-purple-600/20 border-purple-500 text-purple-300 ring-1 ring-purple-500/40'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>Google Gemini AI</span>
                </div>
                <span className="text-[11px] text-slate-400 leading-tight">
                  Deep semantic understanding powered by Gemini 2.0 Flash.
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  <span>Gemini API Key</span>
                </label>
                <span className="text-[10px] text-slate-500">Optional for Local Mode</span>
              </div>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full text-xs py-2 px-3 pr-16 bg-slate-950 border border-slate-700/80 rounded-xl text-white placeholder-slate-500 outline-none focus:border-cyan-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2.5 top-2 text-[10px] text-slate-400 hover:text-slate-200"
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: RESET & WIPE */}
        {activeTab === 'reset' && (
          <div className="space-y-4 text-xs py-1">
            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-rose-400 font-bold">
                <Eraser className="w-4 h-4" />
                <span>Erase Canvas Page</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Clear all concept nodes and links from the current recording session to start fresh.
              </p>
              <button
                onClick={() => {
                  onClearCanvas();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/30 font-bold transition flex items-center gap-1.5"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Erase All Nodes Now</span>
              </button>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-slate-300 font-bold">
                <RotateCcw className="w-4 h-4 text-cyan-400" />
                <span>Reset Settings to Default</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Revert all voice, canvas, and layout customization back to initial defaults.
              </p>
              <button
                onClick={handleResetDefaults}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition"
              >
                Restore Factory Settings
              </button>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <span className="text-[11px] text-emerald-400 font-medium">
            {savedSuccess ? '✓ Settings Saved!' : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white shadow-lg shadow-indigo-600/25 transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Apply Changes</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
