import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import {
  Mic,
  GitBranch,
  Sparkles,
  History,
  Shield,
  Terminal,
  ArrowRight,
  LogIn,
  UserPlus,
  Layers,
  Download,
  User,
  CheckCircle2,
  Lock,
  Cpu,
  BrainCircuit,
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
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 6, ry: -8 });

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 14).toFixed(2)),
      ry: Number((x * 16).toFixed(2)),
    });
  };

  const resetStageTilt = () => {
    setTilt({ rx: 6, ry: -8 });
  };

  return (
    <div className="flex-1 min-h-0 w-full bg-[#060913] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* 3D Perspective Spatial Floor & Atmospheric Glow */}
      <div className="fixed inset-x-0 bottom-0 h-[55vh] pointer-events-none overflow-hidden">
        <div className="w-[140%] -ml-[20%] h-full landing-3d-floor" />
      </div>
      <div className="fixed -top-44 -left-44 w-[520px] h-[520px] rounded-full bg-indigo-600/18 blur-[140px] pointer-events-none" />
      <div className="fixed top-1/4 -right-44 w-[480px] h-[480px] rounded-full bg-cyan-500/16 blur-[140px] pointer-events-none" />

      {/* Top Navigation Bar (Brand Left, Login & Get Started Right) */}
      <header className="sticky top-0 z-30 h-18 px-4 sm:px-8 lg:px-12 py-3 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/70 flex items-center justify-between gap-4 shrink-0">
        <BrandLogo size={42} animated={false} withText={true} />

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isSignedIn && onContinueWorkspace ? (
            <button
              type="button"
              onClick={onContinueWorkspace}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/25 transition"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onLoginClick}
                className="px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-4.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition"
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
        {/* 1. 3D HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/30 text-indigo-200 text-xs font-semibold shadow-sm">
              <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" />
              <span>MindLinks.ai • Connect Ideas</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.1]">
              Speak ideas naturally.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400">
                Build visual maps
              </span>{' '}
              in real time.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              MindLinks.ai converts spoken lectures and written concepts into structured diagrams immediately, with dedicated role-based workspaces for Educators and Administrators.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-bold flex items-center gap-2 shadow-xl shadow-indigo-600/30 transition"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLoginClick}
                className="px-6 py-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-sm font-bold flex items-center gap-2 transition"
              >
                <LogIn className="w-4 h-4 text-cyan-400" />
                <span>Login</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Unified User &amp; Admin Login
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Role-Based Access Control
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Complete Admin Audit Logs
              </span>
            </div>
          </div>

          {/* Interactive 3D Layered Depth Showcase */}
          <div
            className="lg:col-span-6 perspective-stage py-4"
            onMouseMove={handleStageMove}
            onMouseLeave={resetStageTilt}
          >
            <div
              className="preserve-3d relative rounded-3xl bg-gradient-to-br from-slate-900/95 via-slate-900/85 to-indigo-950/75 border border-indigo-400/25 p-6 shadow-[0_35px_80px_-20px_rgba(6,182,212,0.28)] transition-transform duration-200 ease-out space-y-5"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              {/* Back Rim Reflection */}
              <div
                className="flex items-center justify-between border-b border-slate-800/90 pb-3"
                style={{ transform: 'translateZ(18px)' }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <BrainCircuit className="w-4 h-4 text-cyan-400" />
                  <span>Interactive Concept Engine</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold">
                  3D Spatial Preview
                </span>
              </div>

              {/* Elevated Speech Input Layer */}
              <div
                className="p-4 rounded-2xl bg-slate-950/90 border border-cyan-500/35 shadow-[0_18px_35px_rgba(0,0,0,0.45)] space-y-1.5"
                style={{ transform: 'translateZ(36px)' }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Voice Input Stream</span>
                </div>
                <p className="text-xs text-slate-200">
                  &ldquo;Neural networks process data through an input layer, hidden feature layers, and an output layer.&rdquo;
                </p>
              </div>

              {/* Floating 3D Concept Nodes */}
              <div className="space-y-3 preserve-3d" style={{ transform: 'translateZ(52px)' }}>
                <div className="flex justify-center">
                  <div className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600/40 to-cyan-600/30 border border-indigo-400/60 text-white text-xs font-bold flex items-center gap-2 shadow-[0_18px_30px_rgba(79,70,229,0.35)]">
                    <Cpu className="w-4 h-4 text-cyan-300" />
                    <span>Neural Networks</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="p-3 rounded-2xl bg-slate-950/90 border border-cyan-500/45 shadow-[0_16px_28px_rgba(0,0,0,0.5)] text-center space-y-1 animate-float-3d">
                    <Mic className="w-4 h-4 text-cyan-400 mx-auto" />
                    <div className="text-[11px] font-bold text-white">Input Layer</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-950/90 border border-indigo-500/45 shadow-[0_16px_28px_rgba(0,0,0,0.5)] text-center space-y-1">
                    <Layers className="w-4 h-4 text-indigo-400 mx-auto" />
                    <div className="text-[11px] font-bold text-white">Hidden Layers</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-950/90 border border-emerald-500/45 shadow-[0_16px_28px_rgba(0,0,0,0.5)] text-center space-y-1 animate-float-3d">
                    <GitBranch className="w-4 h-4 text-emerald-400 mx-auto" />
                    <div className="text-[11px] font-bold text-white">Output Layer</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. HOW IT WORKS (3D Depth Cards) */}
        <section className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black text-white">How It Works</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Three focused steps from spoken thought to structured diagram.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 perspective-stage">
            <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-cyan-500/50 hover:-translate-y-1.5 transition-all duration-300 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.6)] space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">1. Speak or Type</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Speak into your microphone or type concepts directly to trigger real-time visual extraction.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-indigo-500/50 hover:-translate-y-1.5 transition-all duration-300 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.6)] space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <GitBranch className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">2. Auto Structure</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Automatically arranges concepts into Mindmaps, Pipelines, or Comparison layouts.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-emerald-500/50 hover:-translate-y-1.5 transition-all duration-300 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.6)] space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Download className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">3. Save &amp; Export</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Drag nodes into custom layouts, archive sessions in History, and export PNG, SVG, or notes.
              </p>
            </div>
          </div>
        </section>

        {/* 3. ROLE-BASED WORKSPACES */}
        <section className="space-y-6 pb-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[11px] font-bold">
              <Lock className="w-3.5 h-3.5" />
              <span>Unified Login • Role-Based Access Control</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Dedicated User &amp; Admin Pages</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-slate-900/85 border border-cyan-500/30 hover:border-cyan-400/60 hover:-translate-y-1 transition-all duration-300 shadow-[0_24px_50px_-20px_rgba(6,182,212,0.2)] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">User Workspace</h3>
                    <p className="text-xs text-cyan-300">Private Teaching &amp; Diagram Studio</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 text-[10px] font-black uppercase">
                  User Role
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Interactive Canvas with drag-and-drop chart positioning</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Live speech capture, manual concept generation &amp; AI Assistant</span>
                </li>
                <li className="flex items-center gap-2">
                  <History className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Session History &amp; privacy-first workspace controls</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900/85 border border-purple-500/35 hover:border-purple-400/60 hover:-translate-y-1 transition-all duration-300 shadow-[0_24px_50px_-20px_rgba(168,85,247,0.22)] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/40 flex items-center justify-center text-purple-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Admin Portal</h3>
                    <p className="text-xs text-purple-300">Governance, RBAC &amp; All System Logs</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 text-[10px] font-black uppercase">
                  Admin Role
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>Full Platform System &amp; Audit Logs with context filtering and export</span>
                </li>
                <li className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>User management, role assignment, and account suspension</span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>AI Engine configuration and cross-session Lecture Archive</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
