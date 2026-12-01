import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { MirrorCube3D } from './MirrorCube3D';
import {
  Mic,
  GitBranch,
  ArrowRight,
  LogIn,
  UserPlus,
  Layers,
  PenLine,
  Sparkles,
  Volume2,
  Sliders,
} from 'lucide-react';

interface LandingPageProps {
  onLoginClick: () => void;
  onGetStartedClick: () => void;
  isSignedIn?: boolean;
  onContinueWorkspace?: () => void;
}

interface InteractiveExample {
  id: string;
  tabLabel: string;
  layoutBadge: string;
  spokenSentence: string;
  rootTitle: string;
  branches: { label: string; detail: string; relation: string }[];
}

const INTERACTIVE_EXAMPLES: InteractiveExample[] = [
  {
    id: 'pipeline',
    tabLabel: 'Machine Learning Flow',
    layoutBadge: 'Sequential Pipeline',
    spokenSentence:
      'First we collect raw training data, then preprocess features, train the model weights, and finally evaluate accuracy.',
    rootTitle: 'ML Workflow',
    branches: [
      { label: 'Data Collection', detail: 'Ingest raw datasets', relation: 'Step 1' },
      { label: 'Preprocessing', detail: 'Clean & normalize features', relation: 'Step 2' },
      { label: 'Model Training', detail: 'Optimize neural weights', relation: 'Step 3' },
      { label: 'Evaluation', detail: 'Benchmark validation loss', relation: 'Step 4' },
    ],
  },
  {
    id: 'comparison',
    tabLabel: 'Database Comparison',
    layoutBadge: 'Comparison Matrix',
    spokenSentence:
      'Relational SQL databases enforce strict schemas and ACID transactions, whereas NoSQL stores offer flexible document scaling.',
    rootTitle: 'Database Systems',
    branches: [
      { label: 'Relational (SQL)', detail: 'Fixed tables, joins & ACID guarantees', relation: 'Structured' },
      { label: 'Non-Relational (NoSQL)', detail: 'Flexible documents & horizontal scale', relation: 'Distributed' },
    ],
  },
  {
    id: 'taxonomy',
    tabLabel: 'Biology Concept Tree',
    layoutBadge: 'Hierarchical Mindmap',
    spokenSentence:
      'Photosynthesis converts sunlight into chemical energy through light-dependent reactions in thylakoids and the Calvin cycle in stroma.',
    rootTitle: 'Photosynthesis',
    branches: [
      { label: 'Light Reactions', detail: 'Captures photons to generate ATP & NADPH', relation: 'Stage A' },
      { label: 'Calvin Cycle', detail: 'Fixes carbon dioxide into glucose molecules', relation: 'Stage B' },
      { label: 'Chloroplast Stroma', detail: 'Enzymatic synthesis environment', relation: 'Location' },
    ],
  },
];

const WORKFLOW_DETAILS = [
  {
    id: 'voice',
    label: 'Natural Speech Capture',
    icon: <Volume2 className="w-4 h-4 text-cyan-400" />,
    headline: 'Speak at your own pace without fighting menus',
    description:
      'Built-in pause detection listens cleanly as you explain ideas aloud, breaking sentences along natural pauses and linking concepts in real time. Need to answer an off-topic question? Hit Pause anytime so your transcript saves without altering your diagram.',
    highlights: [
      'Configurable pause sensitivity (350ms to 1200ms)',
      'Multi-language speech recognition support',
      'Live transcript buffer alongside your canvas',
    ],
  },
  {
    id: 'canvas',
    label: 'Interactive Visual Canvas',
    icon: <PenLine className="w-4 h-4 text-indigo-400" />,
    headline: 'Arrange, edit, and style every chart effortlessly',
    description:
      'Never feel locked into rigid auto-layouts. Drag any system-generated concept node into your preferred position, edit labels inline, add manual child branches, customize dot or grid textures, and zoom smoothly with manual percentage input.',
    highlights: [
      'Freeform drag repositioning with auto-updating edge lines',
      'Dotted matrix, blueprint grid, or clean solid boards',
      'Manual node creation & phrase-to-diagram generation',
    ],
  },
  {
    id: 'assistant',
    label: 'AI Teaching Assistant',
    icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
    headline: 'Turn lesson outlines or paragraphs into maps in seconds',
    description:
      'Preparing slides or reviewing notes? Open the Teaching Assistant to paste lecture outlines, explore proven phrasing formulas, or generate full multi-branch diagrams directly onto your canvas.',
    highlights: [
      'One-click paragraph-to-diagram synthesis',
      'Built-in relational phrasing formulas for crisp charts',
      'Context-aware tips tailored to your active board',
    ],
  },
  {
    id: 'export',
    label: 'History & Clean Exports',
    icon: <Sliders className="w-4 h-4 text-sky-400" />,
    headline: 'Save sessions and share crisp visuals anywhere',
    description:
      'Every session can be saved to your personal Lecture History and restored later with its exact layout and board styling intact. Export crisp high-resolution PNG images, scalable SVGs for slides, or structured Markdown lecture notes.',
    highlights: [
      'One-click restore from personal Lecture History',
      'Vector SVG, high-res PNG, JSON & Markdown export',
      'Full undo support and safe canvas erase confirmation',
    ],
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginClick,
  onGetStartedClick,
  isSignedIn = false,
  onContinueWorkspace,
}) => {
  const [selectedExampleId, setSelectedExampleId] = useState<string>(INTERACTIVE_EXAMPLES[0].id);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(WORKFLOW_DETAILS[0].id);

  const activeExample =
    INTERACTIVE_EXAMPLES.find((ex) => ex.id === selectedExampleId) || INTERACTIVE_EXAMPLES[0];
  const activeWorkflow =
    WORKFLOW_DETAILS.find((w) => w.id === selectedWorkflowId) || WORKFLOW_DETAILS[0];

  return (
    <div className="flex-1 min-h-0 w-full bg-[#060913] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* Subtle 3D Perspective Grid Floor */}
      <div className="fixed inset-x-0 bottom-0 h-[52vh] pointer-events-none overflow-hidden opacity-55">
        <div className="w-[140%] -ml-[20%] h-full landing-3d-floor" />
      </div>

      {/* Top Navigation Bar (Enlarged Brand Left, Login & Get Started Right) */}
      <header className="sticky top-0 z-30 h-22 px-4 sm:px-8 lg:px-12 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between gap-4 shrink-0">
        <BrandLogo size={56} animated={false} withText={true} />

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isSignedIn && onContinueWorkspace ? (
            <button
              type="button"
              onClick={onContinueWorkspace}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-white text-slate-950 text-xs font-bold flex items-center gap-1.5 transition"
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
        {/* 1. HERO SECTION WITH SELF-SOLVING 3D MIRROR CUBE */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.1]">
              Turn spoken thoughts into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-indigo-300 to-emerald-300">
                structured visual maps
              </span>
              .
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              MindLinks.ai listens as you teach, study, or brainstorm — organizing complex concepts into clean, draggable mindmaps, step-by-step flowcharts, and comparison boards in real time.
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
          </div>

          {/* Right: Pure Self-Solving 3D Mirror Cube (Zero text on cube faces) */}
          <div className="lg:col-span-6">
            <MirrorCube3D />
          </div>
        </section>

        {/* 2. INTERACTIVE LIVE IDEA-LINKING EXPLORER (Dynamic & hands-on, no static KPI boxes) */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                See How MindLinks.ai Connects Ideas
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
                Choose a topic below to preview how natural speech transforms into organized visual structures automatically.
              </p>
            </div>

            {/* Topic Switcher Tabs */}
            <div className="flex flex-wrap gap-2">
              {INTERACTIVE_EXAMPLES.map((ex) => {
                const isActive = ex.id === activeExample.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExampleId(ex.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      isActive
                        ? 'bg-indigo-600/25 border-indigo-400 text-white'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {ex.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Live Preview Stage */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-xl shadow-black/40">
            {/* Left: Spoken / Typed Input */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-[11px] font-semibold text-cyan-300">
                <Mic className="w-3.5 h-3.5" />
                <span>Natural Input</span>
              </div>
              <blockquote className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium border-l-2 border-cyan-500 pl-4">
                &ldquo;{activeExample.spokenSentence}&rdquo;
              </blockquote>
              <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Detected Layout:</span>
                <span className="text-white font-semibold">{activeExample.layoutBadge}</span>
              </div>
            </div>

            {/* Right: Resulting Connected Nodes */}
            <div
              key={activeExample.id}
              className="lg:col-span-7 rounded-2xl bg-slate-950/90 border border-slate-800/90 p-5 space-y-4 animate-fadeIn"
            >
              <div className="flex items-center justify-between">
                <span className="px-3.5 py-1.5 rounded-xl bg-indigo-600/20 border border-indigo-400/50 text-white text-xs font-bold flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{activeExample.rootTitle}</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {activeExample.branches.length} linked concepts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeExample.branches.map((b) => (
                  <div
                    key={b.label}
                    className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{b.label}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                        {b.relation}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{b.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. DEEP-DIVE INTERACTIVE WORKFLOW EXPLORER */}
        <section className="space-y-6 pb-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Everything You Need on One Focused Board
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Select any capability below to explore how MindLinks.ai supports your sessions from start to finish.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Interactive Feature Selector List */}
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              {WORKFLOW_DETAILS.map((item) => {
                const isActive = item.id === activeWorkflow.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedWorkflowId(item.id)}
                    className={`p-4 rounded-2xl border text-left transition flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-slate-900 border-cyan-500/60 text-white shadow-lg shadow-black/30'
                        : 'bg-slate-900/50 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-900/80'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm font-bold">
                      <span className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 transition ${
                        isActive ? 'text-cyan-400 translate-x-0.5' : 'text-slate-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Interactive Detail Panel */}
            <div
              key={activeWorkflow.id}
              className="lg:col-span-7 rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 flex flex-col justify-between space-y-6 animate-fadeIn shadow-xl shadow-black/40"
            >
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200">
                  {activeWorkflow.icon}
                  <span>{activeWorkflow.label}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white leading-snug">
                  {activeWorkflow.headline}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {activeWorkflow.description}
                </p>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-slate-800/90">
                {activeWorkflow.highlights.map((h) => (
                  <div key={h} className="flex items-center gap-2.5 text-xs text-slate-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-xl font-black text-white">Ready to map your next lecture or brainstorm?</h2>
            <p className="text-xs text-slate-400">
              Create an account or sign in to open your live visual board.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoginClick}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition"
            >
              Login
            </button>
            <button
              type="button"
              onClick={onGetStartedClick}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-xs font-bold text-white transition flex items-center gap-1.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
