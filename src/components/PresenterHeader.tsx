import React, { useState, useEffect } from 'react';
import type { LayoutMode, PresentationMode } from '../types';
import { AudioVisualizer } from './AudioVisualizer';
import { BrandLogo } from './BrandLogo';
import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Download,
  Settings,
  Tv,
  Layout,
  Sun,
  Moon,
  Plus,
  GitBranch,
  SplitSquareVertical,
  Activity,
  FileCode,
  FileImage,
  BookOpen,
  HelpCircle,
  Clock,
} from 'lucide-react';

interface PresenterHeaderProps {
  isListening: boolean;
  audioLevel: number;
  frequencies: number[];
  isPausedAutoDrawing: boolean;
  layoutMode: LayoutMode;
  presentationMode: PresentationMode;
  theme: 'dark' | 'light' | 'chroma';
  canUndo: boolean;
  onToggleMic: () => void;
  onTogglePauseAutoDrawing: () => void;
  onUndo: () => void;
  onClearCanvas: () => void;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  onChangePresentationMode: (mode: PresentationMode) => void;
  onChangeTheme: (theme: 'dark' | 'light' | 'chroma') => void;
  onExportPNG: () => void;
  onExportSVG: () => void;
  onExportJSON: () => void;
  onExportNotes: () => void;
  onOpenSettings: () => void;
  onOpenManualAdd: () => void;
  onOpenShortcuts: () => void;
}

export const PresenterHeader: React.FC<PresenterHeaderProps> = ({
  isListening,
  audioLevel,
  frequencies,
  isPausedAutoDrawing,
  layoutMode,
  presentationMode,
  theme,
  canUndo,
  onToggleMic,
  onTogglePauseAutoDrawing,
  onUndo,
  onClearCanvas,
  onChangeLayoutMode,
  onChangePresentationMode,
  onChangeTheme,
  onExportPNG,
  onExportSVG,
  onExportJSON,
  onExportNotes,
  onOpenSettings,
  onOpenManualAdd,
  onOpenShortcuts,
}) => {
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [layoutOpen, setLayoutOpen] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);

  // Recording Stopwatch Timer
  useEffect(() => {
    let interval: any = null;
    if (isListening) {
      interval = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isListening]);

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <header className="h-[70px] px-5 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between gap-4 z-30 select-none">
      {/* Brand & High-Visibility Self-Explanatory Logo */}
      <BrandLogo size={46} />

      {/* Center: Live Audio Waveform & Speech Controls */}
      <div className="flex items-center gap-2.5">
        <AudioVisualizer
          isListening={isListening}
          audioLevel={audioLevel}
          frequencies={frequencies}
          isPausedAutoDrawing={isPausedAutoDrawing}
        />

        {/* Primary Mic Toggle */}
        <button
          onClick={onToggleMic}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-lg ${
            isListening
              ? 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-red-600/30'
              : 'bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-indigo-600/30'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" />
              <span>Stop Mic</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>Start Mic</span>
            </>
          )}
        </button>

        {/* Recording Stopwatch Pill when recording */}
        {isListening && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 font-mono text-xs shadow-inner">
            <Clock className="w-3.5 h-3.5 text-red-400 animate-pulse" />
            <span>{formatTime(recordingSeconds)}</span>
          </div>
        )}

        {/* Pause Auto-Drawing In-Flight Control */}
        <button
          onClick={onTogglePauseAutoDrawing}
          disabled={!isListening}
          title={
            isPausedAutoDrawing
              ? 'Resume Auto-Drawing'
              : 'Pause Auto-Drawing (speak off-the-cuff without generating nodes)'
          }
          className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border ${
            isPausedAutoDrawing
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-amber-500/10'
              : 'bg-slate-900 text-slate-300 border-slate-700/80 hover:bg-slate-800 disabled:opacity-40'
          }`}
        >
          {isPausedAutoDrawing ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
              <span>Resume Draw</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 text-slate-400" />
              <span>Pause Draw</span>
            </>
          )}
        </button>
      </div>

      {/* Right: Teacher Actions (Undo, Layout, Broadcast Mode, Export) */}
      <div className="flex items-center gap-2">
        {/* Undo Button */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo Last Concept Node (Ctrl+Z)"
          aria-label="Undo Last Node"
          className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 transition shadow-sm"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Add Manual Concept Node */}
        <button
          onClick={onOpenManualAdd}
          title="Add Concept Manually"
          aria-label="Add Node Manually"
          className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
        </button>

        {/* Clear Canvas */}
        <button
          onClick={onClearCanvas}
          title="Clear Canvas"
          aria-label="Clear Canvas"
          className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition shadow-sm"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-6 bg-slate-800 mx-1" />

        {/* Layout Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setLayoutOpen(!layoutOpen)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-xs text-slate-200 flex items-center gap-1.5 transition shadow-sm"
          >
            <Layout className="w-3.5 h-3.5 text-cyan-400" />
            <span className="capitalize">{layoutMode}</span>
          </button>

          {layoutOpen && (
            <div
              className="absolute right-0 mt-2 w-48 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 z-50 text-xs animate-fadeIn"
              onClick={() => setLayoutOpen(false)}
            >
              <button
                onClick={() => onChangeLayoutMode('auto')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 ${
                  layoutMode === 'auto' ? 'text-cyan-400 font-bold' : 'text-slate-300'
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> Auto Intelligent
              </button>
              <button
                onClick={() => onChangeLayoutMode('tree')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 ${
                  layoutMode === 'tree' ? 'text-cyan-400 font-bold' : 'text-slate-300'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" /> Mindmap / Tree
              </button>
              <button
                onClick={() => onChangeLayoutMode('flowchart')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 ${
                  layoutMode === 'flowchart' ? 'text-cyan-400 font-bold' : 'text-slate-300'
                }`}
              >
                <Layout className="w-3.5 h-3.5" /> Flowchart / Pipeline
              </button>
              <button
                onClick={() => onChangeLayoutMode('comparison')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 ${
                  layoutMode === 'comparison' ? 'text-cyan-400 font-bold' : 'text-slate-300'
                }`}
              >
                <SplitSquareVertical className="w-3.5 h-3.5" /> Comparison Matrix
              </button>
            </div>
          )}
        </div>

        {/* Presentation & Chroma Key Mode Toggle */}
        <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-0.5 shadow-sm">
          <button
            onClick={() =>
              onChangePresentationMode(
                presentationMode === 'side-by-side' ? 'canvas-only' : 'side-by-side'
              )
            }
            title={
              presentationMode === 'side-by-side'
                ? 'Switch to Full Canvas'
                : 'Switch to Side-by-Side Console'
            }
            className={`p-1.5 rounded-lg text-xs transition ${
              presentationMode === 'side-by-side'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              if (theme === 'chroma') onChangeTheme('dark');
              else onChangeTheme('chroma');
            }}
            title="OBS Green Screen / Chroma Key Mode"
            className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
              theme === 'chroma'
                ? 'bg-emerald-500 text-slate-950 font-black'
                : 'text-emerald-400 hover:text-emerald-300'
            }`}
          >
            OBS Key
          </button>

          <button
            onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle Light / Dark Studio"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white transition"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Export Menu */}
        <div className="relative">
          <button
            onClick={() => setExportOpen(!exportOpen)}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition border border-slate-700/80 shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export</span>
          </button>

          {exportOpen && (
            <div
              className="absolute right-0 mt-2 w-52 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 z-50 text-xs animate-fadeIn"
              onClick={() => setExportOpen(false)}
            >
              <button
                onClick={onExportPNG}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <FileImage className="w-4 h-4 text-emerald-400" /> High-Res PNG Image
              </button>
              <button
                onClick={onExportSVG}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <FileCode className="w-4 h-4 text-cyan-400" /> Vector SVG (for Slides)
              </button>
              <button
                onClick={onExportJSON}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Download className="w-4 h-4 text-amber-400" /> Concept JSON State
              </button>
              <div className="border-t border-slate-800 my-1" />
              <button
                onClick={onExportNotes}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <BookOpen className="w-4 h-4 text-purple-400" /> Lecture Notes (.md)
              </button>
            </div>
          )}
        </div>

        {/* Shortcuts Guide Button */}
        <button
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts Guide"
          aria-label="Keyboard Shortcuts"
          className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-400 hover:text-white hover:bg-slate-800 transition shadow-sm"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Settings Button */}
        <button
          onClick={onOpenSettings}
          title="Engine Settings & Gemini API"
          aria-label="Settings"
          className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-400 hover:text-white hover:bg-slate-800 transition shadow-sm"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
