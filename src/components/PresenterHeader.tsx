import React, { useState, useEffect } from 'react';
import type { LayoutMode, PresentationMode, UserProfile } from '../types';
import { AudioVisualizer } from './AudioVisualizer';
import { BrandLogo } from './BrandLogo';
import { CanvasStylePopover } from './CanvasStylePopover';
import { ClearCanvasModal } from './ClearCanvasModal';
import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Eraser,
  Download,
  Settings,
  Layout,
  Plus,
  GitBranch,
  SplitSquareVertical,
  Activity,
  FileCode,
  FileImage,
  BookOpen,
  HelpCircle,
  Clock,
  Palette,
  MoreVertical,
  Tv,
  Sparkles,
  History,
  User,
  Shield,
  LogOut,
  LayoutDashboard,
  Home,
} from 'lucide-react';

interface PresenterHeaderProps {
  currentUser: UserProfile;
  isListening: boolean;
  audioLevel: number;
  frequencies: number[];
  isPausedAutoDrawing: boolean;
  layoutMode: LayoutMode;
  presentationMode: PresentationMode;
  theme: 'dark' | 'light' | 'chroma';
  backgroundColor: string;
  gridStyle: 'dots' | 'grid' | 'none';
  canUndo: boolean;
  nodeCount: number;
  onToggleMic: () => void;
  onTogglePauseAutoDrawing: () => void;
  onUndo: () => void;
  onClearCanvas: () => void;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  onChangePresentationMode: (mode: PresentationMode) => void;
  onChangeTheme: (theme: 'dark' | 'light' | 'chroma') => void;
  onChangeBackgroundColor: (color: string) => void;
  onChangeGridStyle: (style: 'dots' | 'grid' | 'none') => void;
  onExportPNG: () => void;
  onExportSVG: () => void;
  onExportJSON: () => void;
  onExportNotes: () => void;
  onOpenSettings: () => void;
  onOpenManualAdd: () => void;
  onOpenShortcuts: () => void;
  onOpenAssistant: () => void;
  onOpenAuth: () => void;
  onOpenHistory: () => void;
  onOpenAdminPortal?: () => void;
  onOpenLanding?: () => void;
  onSignOut?: () => void;
}

export const PresenterHeader: React.FC<PresenterHeaderProps> = ({
  currentUser,
  isListening,
  audioLevel,
  frequencies,
  isPausedAutoDrawing,
  layoutMode,
  presentationMode,
  theme,
  backgroundColor,
  gridStyle,
  canUndo,
  nodeCount,
  onToggleMic,
  onTogglePauseAutoDrawing,
  onUndo,
  onClearCanvas,
  onChangeLayoutMode,
  onChangePresentationMode,
  onChangeTheme,
  onChangeBackgroundColor,
  onChangeGridStyle,
  onExportPNG,
  onExportSVG,
  onExportJSON,
  onExportNotes,
  onOpenSettings,
  onOpenManualAdd,
  onOpenShortcuts,
  onOpenAssistant,
  onOpenAuth,
  onOpenHistory,
  onOpenAdminPortal,
  onOpenLanding,
  onSignOut,
}) => {
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [layoutOpen, setLayoutOpen] = useState<boolean>(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState<boolean>(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState<boolean>(false);
  const [stylePopoverOpen, setStylePopoverOpen] = useState<boolean>(false);
  const [clearModalOpen, setClearModalOpen] = useState<boolean>(false);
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

  const getLayoutLabel = (mode: LayoutMode) => {
    switch (mode) {
      case 'tree':
        return 'Mindmap';
      case 'flowchart':
        return 'Pipeline';
      case 'comparison':
        return 'Compare';
      default:
        return 'Auto Layout';
    }
  };

  return (
    <header className="h-[70px] px-3 md:px-5 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between gap-2 md:gap-4 z-30 select-none max-w-full overflow-x-hidden">
      {/* 1. Left Brand & Emblem (100% Static, no animation effect) */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <BrandLogo size={40} animated={false} />
      </div>

      {/* 2. Center: Live Voice & Speech Control Hub */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <AudioVisualizer
          isListening={isListening}
          audioLevel={audioLevel}
          frequencies={frequencies}
          isPausedAutoDrawing={isPausedAutoDrawing}
        />

        {/* Primary Mic Toggle Button */}
        <button
          onClick={onToggleMic}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 sm:gap-2 transition shadow-lg shrink-0 ${
            isListening
              ? 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-red-600/30 animate-pulse'
              : 'bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-indigo-600/30'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>Start</span>
            </>
          )}
        </button>

        {/* Recording Stopwatch (Active only when mic is running) */}
        {isListening && (
          <div className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-300 font-mono text-xs shadow-inner">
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
              : 'Pause Auto-Drawing (speak without drawing nodes)'
          }
          className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border shrink-0 ${
            isPausedAutoDrawing
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-amber-500/10'
              : 'bg-slate-900 text-slate-300 border-slate-700/80 hover:bg-slate-800 disabled:opacity-40'
          }`}
        >
          {isPausedAutoDrawing ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
              <span className="hidden sm:inline">Resume</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Pause</span>
            </>
          )}
        </button>
      </div>

      {/* 3. Right: Clean, Uncluttered Educator Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Undo Button */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo Last Concept (Ctrl+Z)"
          aria-label="Undo Last Node"
          className="p-1.5 sm:p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 transition shadow-sm"
        >
          <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Dedicated Erase / Clear Canvas Button */}
        <button
          onClick={() => setClearModalOpen(true)}
          title="Erase Canvas Page (Wipe Chalkboard)"
          aria-label="Erase Page"
          className="p-1.5 sm:p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-rose-300 hover:text-rose-100 hover:bg-rose-500/20 transition shadow-sm flex items-center gap-1.5"
        >
          <Eraser className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
          <span className="hidden 2xl:inline text-xs font-medium">Erase</span>
        </button>

        {/* Add Manual Concept Node */}
        <button
          onClick={onOpenManualAdd}
          title="Add Concept Manually"
          className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 transition shadow-sm"
        >
          <Plus className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden 2xl:inline">Concept</span>
        </button>

        {/* Layout Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setLayoutOpen(!layoutOpen)}
            className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition shadow-sm"
          >
            <Layout className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden 2xl:inline">{getLayoutLabel(layoutMode)}</span>
          </button>

          {layoutOpen && (
            <div
              className="absolute right-0 mt-2 w-48 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 z-50 text-xs animate-fadeIn"
              onClick={() => setLayoutOpen(false)}
            >
              <button
                onClick={() => onChangeLayoutMode('auto')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 transition ${
                  layoutMode === 'auto' ? 'text-cyan-400 font-bold bg-slate-800/60' : 'text-slate-300'
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> Auto Intelligent
              </button>
              <button
                onClick={() => onChangeLayoutMode('tree')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 transition ${
                  layoutMode === 'tree' ? 'text-cyan-400 font-bold bg-slate-800/60' : 'text-slate-300'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" /> Mindmap / Tree
              </button>
              <button
                onClick={() => onChangeLayoutMode('flowchart')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 transition ${
                  layoutMode === 'flowchart' ? 'text-cyan-400 font-bold bg-slate-800/60' : 'text-slate-300'
                }`}
              >
                <Layout className="w-3.5 h-3.5" /> Flowchart / Pipeline
              </button>
              <button
                onClick={() => onChangeLayoutMode('comparison')}
                className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-800 transition ${
                  layoutMode === 'comparison' ? 'text-cyan-400 font-bold bg-slate-800/60' : 'text-slate-300'
                }`}
              >
                <SplitSquareVertical className="w-3.5 h-3.5" /> Comparison Matrix
              </button>
            </div>
          )}
        </div>

        {/* Background & Colors Button */}
        <button
          onClick={() => setStylePopoverOpen(true)}
          title="Choose Canvas Background Color & Grid"
          className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:bg-slate-800 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition shadow-sm"
        >
          <span
            className="w-3 h-3 rounded-full border border-white/30 shrink-0 shadow-inner"
            style={{ backgroundColor }}
          />
          <Palette className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden 2xl:inline">Color</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            onClick={() => setExportOpen(!exportOpen)}
            className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700/80 shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden 2xl:inline">Export</span>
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

        {/* AI Teaching Assistant Button */}
        <button
          onClick={onOpenAssistant}
          title="Open AI Teaching Assistant"
          className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600/30 to-indigo-600/30 border border-cyan-500/40 hover:border-cyan-400 text-cyan-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span className="hidden 2xl:inline">Assistant</span>
        </button>

        {/* Past Lecture History Button */}
        <button
          onClick={onOpenHistory}
          title="Past Lecture History & Saved Sessions"
          className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5 transition shadow-sm"
        >
          <History className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden 2xl:inline">History</span>
        </button>

        {/* Dedicated Settings Button */}
        <button
          onClick={onOpenSettings}
          title="Studio Settings & Customization"
          className="p-1.5 sm:p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-sm"
        >
          <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* User Auth & Account Menu Badge */}
        <div className="relative shrink-0">
          <button
            onClick={() => setAccountMenuOpen((o) => !o)}
            title={`Signed in as ${currentUser.name} (${currentUser.role === 'admin' ? 'Administrator' : 'Educator'})`}
            className={`px-2 sm:px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition shadow-sm shrink-0 ${
              currentUser.role === 'admin'
                ? 'bg-purple-950/40 border-purple-500/50 text-purple-200 hover:bg-purple-900/50'
                : 'bg-cyan-950/40 border-cyan-500/50 text-cyan-200 hover:bg-cyan-900/50'
            }`}
          >
            {currentUser.role === 'admin' ? (
              <Shield className="w-3.5 h-3.5 text-purple-400" />
            ) : (
              <User className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span className="max-w-[70px] sm:max-w-[95px] truncate hidden md:inline">{currentUser.name}</span>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-mono font-bold tracking-wider ${
                currentUser.role === 'admin'
                  ? 'bg-purple-500/25 text-purple-300'
                  : 'bg-cyan-500/25 text-cyan-300'
              }`}
            >
              {currentUser.role}
            </span>
          </button>

          {accountMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-60 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl py-2 z-50 text-xs animate-fadeIn"
              onClick={() => setAccountMenuOpen(false)}
            >
              <div className="px-3.5 py-2 border-b border-slate-800 space-y-0.5">
                <div className="font-bold text-white truncate">{currentUser.name}</div>
                <div className="text-[11px] text-slate-400 font-mono truncate">{currentUser.email}</div>
              </div>

              {currentUser.role === 'admin' && onOpenAdminPortal && (
                <button
                  onClick={onOpenAdminPortal}
                  className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-purple-300 hover:bg-purple-500/15 hover:text-purple-200 font-semibold mt-1"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Open Admin Portal</span>
                </button>
              )}

              {onOpenLanding && (
                <button
                  onClick={onOpenLanding}
                  className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white mt-0.5"
                >
                  <Home className="w-4 h-4 text-indigo-400" />
                  <span>Platform Home Page</span>
                </button>
              )}

              <button
                onClick={onOpenAuth}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white mt-0.5"
              >
                <User className="w-4 h-4 text-cyan-400" />
                <span>Switch Account / Login</span>
              </button>

              {onSignOut && (
                <>
                  <div className="border-t border-slate-800 my-1" />
                  <button
                    onClick={onSignOut}
                    className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* More Studio Options Menu */}
        <div className="relative">
          <button
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            title="More Options"
            aria-label="More Studio Options"
            className="p-2 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-400 hover:text-white hover:bg-slate-800 transition shadow-sm"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {moreMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl py-1.5 z-50 text-xs animate-fadeIn space-y-0.5"
              onClick={() => setMoreMenuOpen(false)}
            >
              <button
                onClick={() =>
                  onChangePresentationMode(
                    presentationMode === 'side-by-side' ? 'canvas-only' : 'side-by-side'
                  )
                }
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Tv className="w-4 h-4 text-indigo-400" />
                <span>
                  {presentationMode === 'side-by-side' ? 'Switch to Full Canvas' : 'Show Teleprompter Sidebar'}
                </span>
              </button>

              <button
                onClick={() => {
                  if (backgroundColor.toLowerCase() === '#00ff00' || theme === 'chroma') {
                    onChangeBackgroundColor('#070b14');
                    onChangeTheme('dark');
                  } else {
                    onChangeBackgroundColor('#00ff00');
                    onChangeTheme('chroma');
                  }
                }}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <Tv className="w-4 h-4 text-emerald-400" />
                <span>
                  {backgroundColor.toLowerCase() === '#00ff00' || theme === 'chroma'
                    ? 'Exit OBS Key Mode'
                    : 'OBS Chroma Green Mode'}
                </span>
              </button>

              <button
                onClick={onOpenShortcuts}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <HelpCircle className="w-4 h-4 text-cyan-400" />
                <span>Keyboard Shortcuts ( ? )</span>
              </button>

              <div className="border-t border-slate-800 my-1" />

              <button
                onClick={() => setClearModalOpen(true)}
                className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <Eraser className="w-4 h-4" />
                <span>Erase Canvas Page...</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Canvas Background & Style Modal Popover */}
      <CanvasStylePopover
        isOpen={stylePopoverOpen}
        onClose={() => setStylePopoverOpen(false)}
        currentColor={backgroundColor}
        currentGrid={gridStyle}
        onChangeColor={onChangeBackgroundColor}
        onChangeGrid={onChangeGridStyle}
      />

      {/* Clear Canvas Safe Confirmation Dialog */}
      <ClearCanvasModal
        isOpen={clearModalOpen}
        nodeCount={nodeCount}
        onClose={() => setClearModalOpen(false)}
        onConfirm={onClearCanvas}
      />
    </header>
  );
};
