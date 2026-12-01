import React from 'react';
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
    <div className="flex-1 min-h-0 w-full bg-[#070b14] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* Ambient Dotted Canvas Backdrop */}
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(99, 102, 241, 0.24) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      <div className="fixed -top-48 -left-48 w-[520px] h-[520px] rounded-full bg-indigo-600/15 blur-[130px] pointer-events-none" />
      <div className="fixed top-1/3 -right-48 w-[520px] h-[520px] rounded-full bg-cyan-500/15 blur-[130px] pointer-events-none" />

      {/* Top Navigation Bar (Brand on Left, Login & Get Started on Right) */}
      <header className="sticky top-0 z-30 h-18 px-4 sm:px-8 lg:px-12 py-3 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between gap-4 shrink-0">
        <BrandLogo size={42} animated={false} withText={true} />

        {/* Desktop Anchor Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
          <a href="#platform-overview" className="hover:text-cyan-400 transition">
            Platform
          </a>
          <a href="#how-it-works" className="hover:text-cyan-400 transition">
            How It Works
          </a>
          <a href="#role-access" className="hover:text-cyan-400 transition">
            Users &amp; Admin Roles
          </a>
        </nav>

        {/* Right Side Actions: Login & Get Started */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
                className="px-3.5 sm:px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-3.5 sm:px-4.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Get Started</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Scrollable Landing Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-16 space-y-20">
        {/* 1. HERO SECTION */}
        <section id="platform-overview" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>MindLinks.ai • Connect Ideas</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.12]">
              Speak naturally.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400">
                Visualize concepts
              </span>{' '}
              in real time.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              MindLinks.ai is a live voice-to-diagram teaching canvas and administration platform. Educators turn spoken lessons or written notes into structured mindmaps and flowcharts instantly, while administrators govern users, role permissions, and full system logs from a dedicated portal.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-bold flex items-center gap-2 shadow-xl shadow-indigo-600/30 transition"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLoginClick}
                className="px-6 py-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-sm font-bold flex items-center gap-2 transition"
              >
                <LogIn className="w-4 h-4 text-cyan-400" />
                <span>Sign In</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 pt-2">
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
                Full Audit Logs for Admins
              </span>
            </div>
          </div>

          {/* Right Hero Visual Showcase */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl p-5 sm:p-6 space-y-5 backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-mono text-slate-400">mindlinks.ai/live-canvas</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  LIVE SYNC
                </span>
              </div>

              {/* Sample Live Speech Quote */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-indigo-500/30 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Educator Spoken Input</span>
                </div>
                <p className="text-xs text-slate-200 italic">
                  &ldquo;Neural networks process data through an input layer, hidden feature layers, and an output prediction layer.&rdquo;
                </p>
              </div>

              {/* Generated Visual Concept Diagram */}
              <div className="space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Auto-Rendered Concept Map
                </div>
                <div className="flex flex-col items-center gap-2.5">
                  <div className="px-5 py-2.5 rounded-xl bg-indigo-600/25 border border-indigo-400/50 text-white text-xs font-bold shadow">
                    Neural Networks
                  </div>
                  <div className="w-px h-4 bg-slate-700" />
                  <div className="grid grid-cols-3 gap-2 w-full text-center text-[11px]">
                    <div className="p-2.5 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-cyan-100 font-semibold">
                      Input Layer
                    </div>
                    <div className="p-2.5 rounded-xl bg-blue-950/60 border border-blue-500/40 text-blue-100 font-semibold">
                      Hidden Layers
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-100 font-semibold">
                      Output Layer
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. HOW IT WORKS */}
        <section id="how-it-works" className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white">How MindLinks.ai Works</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Built for live lectures, interactive workshops, and organized institutional teaching.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Mic className="w-5 h-5" />
              </div>
              <div className="text-xs font-mono text-cyan-400 font-bold">STEP 01</div>
              <h3 className="text-base font-bold text-white">Speak or Type Concepts</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Capture live classroom voice via microphone, run built-in lecture demos, or type manually into the assistant and canvas bar.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <GitBranch className="w-5 h-5" />
              </div>
              <div className="text-xs font-mono text-indigo-400 font-bold">STEP 02</div>
              <h3 className="text-base font-bold text-white">Smart Diagram Synthesis</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Our NLP and optional Gemini AI engine detects taxonomies, sequential pipelines, comparisons, and cause-effect relationships automatically.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Download className="w-5 h-5" />
              </div>
              <div className="text-xs font-mono text-emerald-400 font-bold">STEP 03</div>
              <h3 className="text-base font-bold text-white">Customize, Save &amp; Export</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Drag nodes into custom positions, personalize board grids/colors, archive sessions in History, or export crisp PNG, SVG, and Markdown notes.
              </p>
            </div>
          </div>
        </section>

        {/* 3. ROLE-BASED PAGES: USERS vs ADMIN */}
        <section id="role-access" className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[11px] font-bold">
              <Lock className="w-3.5 h-3.5" />
              <span>Unified Sign-In • Role-Based Pages</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Separate Experiences for Users &amp; Admins</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Both roles sign in through the exact same Login page. MindLinks.ai automatically routes each account to its dedicated workspace with strict role-based access control.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Educator / User Page Card */}
            <div className="p-6 rounded-3xl bg-slate-900/85 border border-cyan-500/30 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Educator / User Page</h3>
                    <p className="text-xs text-cyan-300">Teaching Canvas &amp; Personal Studio</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 text-[10px] font-black uppercase">
                  User Role
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Full Interactive Diagram Canvas with Mindmap, Pipeline &amp; Comparison modes</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Real-time Voice Speech Capture, Teleprompter Sidebar &amp; AI Assistant</span>
                </li>
                <li className="flex items-center gap-2">
                  <History className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Personal Lecture History, Undo/Erase &amp; User-only Preference Settings</span>
                </li>
              </ul>
            </div>

            {/* Admin Portal Card */}
            <div className="p-6 rounded-3xl bg-slate-900/85 border border-purple-500/35 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/40 flex items-center justify-center text-purple-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Admin Portal Page</h3>
                    <p className="text-xs text-purple-300">Governance, RBAC &amp; Full System Logs</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 text-[10px] font-black uppercase">
                  Admin Role
                </span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>Complete Platform Audit &amp; System Logs (auth, RBAC, canvas, errors &amp; export)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>User Directory Governance: provision users, assign Admin roles, or suspend access</span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>Platform-wide AI Engine policies, API keys, and cross-session Lecture Archive</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 4. BOTTOM CTA */}
        <section className="rounded-3xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-cyan-950/90 border border-indigo-500/30 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-xl font-black text-white">Ready to Connect Ideas on MindLinks.ai?</h2>
            <p className="text-xs text-slate-300">
              Create an educator account or sign in using your User or Admin credentials.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoginClick}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition"
            >
              Login
            </button>
            <button
              type="button"
              onClick={onGetStartedClick}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-blue-500 text-xs font-bold text-white shadow-lg transition"
            >
              Get Started
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
