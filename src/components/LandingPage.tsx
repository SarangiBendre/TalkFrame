import React from 'react';
import { BrandLogo } from './BrandLogo';
import { MirrorCube3D } from './MirrorCube3D';
import {
  Mic,
  GitBranch,
  History,
  ArrowRight,
  LogIn,
  UserPlus,
  Layers,
  Download,
  CheckCircle2,
  BrainCircuit,
  PenLine,
  Sparkles,
} from 'lucide-react';

interface LandingPageProps {
  onLoginClick: () => void;
  onGetStartedClick: () => void;
  isSignedIn?: boolean;
  onContinueWorkspace?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginClick,
  onGetStartedClick,
  isSignedIn = false,
  onContinueWorkspace,
}) => {
  return (
    <div className="flex-1 min-h-0 w-full bg-[#060913] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* Crisp 3D Perspective Grid Floor (Clean architectural depth, zero cheap neon blobs) */}
      <div className="fixed inset-x-0 bottom-0 h-[52vh] pointer-events-none overflow-hidden opacity-60">
        <div className="w-[140%] -ml-[20%] h-full landing-3d-floor" />
      </div>

      {/* Top Navigation Bar (Prominent Brand on Left, Login & Get Started on Right) */}
      <header className="sticky top-0 z-30 h-20 px-4 sm:px-8 lg:px-12 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between gap-4 shrink-0">
        <BrandLogo size={54} animated={false} withText={true} />

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isSignedIn && onContinueWorkspace ? (
            <button
              type="button"
              onClick={onContinueWorkspace}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-white text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onLoginClick}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-black/40 transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Get Started</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-16 space-y-20">
        {/* 1. HERO SECTION WITH 3D MIRROR CUBE */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-700/80 text-slate-200 text-xs font-semibold">
              <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" />
              <span>Voice-to-Visual Thinking Canvas</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.1]">
              Speak ideas naturally.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-indigo-300 to-emerald-300">
                Watch them connect
              </span>{' '}
              in real time.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              MindLinks.ai listens to lectures, brainstorms, or written notes and instantly builds clean, interactive mindmaps, sequential flows, and comparison diagrams on an infinite visual board.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-black/40 transition"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLoginClick}
                className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-sm font-bold flex items-center gap-2 transition"
              >
                <LogIn className="w-4 h-4 text-cyan-400" />
                <span>Login</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Live Speech &amp; Text Input
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Drag-and-Drop Diagram Nodes
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Instant PNG, SVG &amp; Notes Export
              </span>
            </div>
          </div>

          {/* Interactive 3D Mirror Cube */}
          <div className="lg:col-span-6">
            <MirrorCube3D />
          </div>
        </section>

        {/* 2. HOW IT WORKS */}
        <section className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black text-white">How MindLinks.ai Works</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Three intuitive steps from spoken thought to structured visual clarity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-slate-600 transition space-y-2.5 shadow-lg shadow-black/30">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">1. Speak or Write</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Capture natural classroom speech or type directly into the bottom bar and teaching assistant.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-slate-600 transition space-y-2.5 shadow-lg shadow-black/30">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400">
                <GitBranch className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">2. Connect Ideas</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Automatically renders hierarchies, step-by-step pipelines, and side-by-side comparisons.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-slate-600 transition space-y-2.5 shadow-lg shadow-black/30">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400">
                <Download className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">3. Arrange &amp; Export</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Reposition any node manually, save sessions to your history, and export PNG, SVG, or notes.
              </p>
            </div>
          </div>
        </section>

        {/* 3. CORE PLATFORM CAPABILITIES */}
        <section className="space-y-6 pb-6">
          <div className="text-center max-w-xl mx-auto space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black text-white">Designed for Clarity &amp; Focus</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Everything you need to explain complex subjects visually without distractions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Adaptive Layouts</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Switch between Mindmap trees, sequential Pipelines, and Comparison grids anytime.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <PenLine className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-white">Manual Editing</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Drag nodes into custom positions, edit labels inline, or add branches on the fly.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Teaching Assistant</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Paste outlines or notes into the assistant to synthesize visual maps in seconds.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <History className="w-5 h-5 text-sky-400" />
              <h3 className="text-sm font-bold text-white">Session History</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Save lecture boards automatically and restore previous diagrams whenever needed.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
