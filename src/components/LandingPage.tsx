import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { NeuralSphere3D } from './NeuralSphere3D';
import {
  Mic,
  ArrowRight,
  LogIn,
  UserPlus,
  PenLine,
  Sparkles,
  Volume2,
  Sliders,
  Compass,
  CheckCircle2,
} from 'lucide-react';

interface LandingPageProps {
  onLoginClick: () => void;
  onGetStartedClick: () => void;
  isSignedIn?: boolean;
  onContinueWorkspace?: () => void;
}

interface UseCaseSpotlight {
  id: string;
  tabLabel: string;
  spokenInput: string;
  title: string;
  summary: string;
  takeaways: string[];
}

const USE_CASES: UseCaseSpotlight[] = [
  {
    id: 'lectures',
    tabLabel: 'Live Lectures',
    spokenInput:
      '"First we gather raw telemetry, then normalize signal boundaries, and finally synthesize structured insights."',
    title: 'Teach smoothly without breaking your flow',
    summary:
      'Speak naturally while MindLinks.ai captures your voice transcript in real time, segments concepts on natural pauses, and keeps your audience engaged.',
    takeaways: [
      'Pause anytime to answer questions without altering your workspace',
      'Review live transcript history side-by-side',
      'Export clean lecture notes (.md) immediately after class',
    ],
  },
  {
    id: 'brainstorm',
    tabLabel: 'Brainstorming',
    spokenInput:
      '"Compare client-side speed versus cloud semantic reasoning to decide which engine fits our workshop."',
    title: 'Capture fast ideas before they slip away',
    summary:
      'Switch effortlessly between speaking aloud and typing ideas manually. Drag, rename, and organize every concept block to match how you think.',
    takeaways: [
      'Manual concept bar for rapid typing and instant generation',
      'Freeform drag-and-drop repositioning on an infinite board',
      'Custom dot, grid, or clean dark/light canvas themes',
    ],
  },
  {
    id: 'study',
    tabLabel: 'Study & Review',
    spokenInput:
      '"Photosynthesis uses light-dependent reactions in thylakoids and the Calvin cycle inside the chloroplast stroma."',
    title: 'Turn dense paragraphs into clear takeaways',
    summary:
      'Paste study notes or outlines into the Teaching Assistant to organize key points quickly, then save your sessions to Lecture History for exam review.',
    takeaways: [
      'Paste outlines into the Assistant for instant synthesis',
      'Save and restore past study sessions with one click',
      'Download crisp PNG or scalable SVG graphics for slides',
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
      'Built-in pause detection listens cleanly as you explain ideas aloud, breaking sentences along natural pauses and connecting concepts in real time. Need to answer an off-topic question? Hit Pause anytime so your transcript saves without altering your workspace.',
    highlights: [
      'Configurable pause sensitivity (350ms to 1200ms)',
      'Multi-language speech recognition support',
      'Live transcript buffer alongside your workspace',
    ],
  },
  {
    id: 'canvas',
    label: 'Interactive Workspace',
    icon: <PenLine className="w-4 h-4 text-indigo-400" />,
    headline: 'Arrange, edit, and style every element effortlessly',
    description:
      'Never feel locked into rigid layouts. Drag any concept into your preferred position, edit labels inline, add manual child items, customize dot or grid textures, and zoom smoothly with manual percentage input.',
    highlights: [
      'Freeform drag repositioning with live auto-updating links',
      'Dotted matrix, blueprint grid, or clean solid boards',
      'Direct manual creation & phrase-to-idea synthesis',
    ],
  },
  {
    id: 'assistant',
    label: 'AI Teaching Assistant',
    icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
    headline: 'Turn lesson outlines or paragraphs into clarity in seconds',
    description:
      'Preparing slides or reviewing notes? Open the Teaching Assistant to paste lecture outlines, explore proven phrasing formulas, or synthesize structured knowledge directly onto your board.',
    highlights: [
      'One-click paragraph-to-concept synthesis',
      'Built-in relational phrasing formulas for clarity',
      'Context-aware tips tailored to your active session',
    ],
  },
  {
    id: 'export',
    label: 'History & Clean Exports',
    icon: <Sliders className="w-4 h-4 text-sky-400" />,
    headline: 'Save sessions and share crisp visuals anywhere',
    description:
      'Every session can be saved to your personal Lecture History and restored later with its exact styling intact. Export crisp high-resolution PNG images, scalable SVGs for slides, or structured Markdown lecture notes.',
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
  const [selectedUseCaseId, setSelectedUseCaseId] = useState<string>(USE_CASES[0].id);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(WORKFLOW_DETAILS[0].id);

  const activeUseCase =
    USE_CASES.find((uc) => uc.id === selectedUseCaseId) || USE_CASES[0];
  const activeWorkflow =
    WORKFLOW_DETAILS.find((w) => w.id === selectedWorkflowId) || WORKFLOW_DETAILS[0];

  return (
    <div className="flex-1 min-h-0 w-full bg-[#060913] text-slate-100 overflow-y-auto overflow-x-hidden relative flex flex-col">
      {/* 3D Perspective Grid Floor & Intentional Ambient Hero Glows */}
      <div className="fixed inset-x-0 bottom-0 h-[52vh] pointer-events-none overflow-hidden opacity-55">
        <div className="w-[140%] -ml-[20%] h-full landing-3d-floor" />
      </div>
      <div className="fixed -top-40 right-10 w-[440px] h-[440px] rounded-full bg-cyan-500/12 blur-[110px] pointer-events-none" />
      <div className="fixed top-1/3 -left-32 w-[420px] h-[420px] rounded-full bg-indigo-600/14 blur-[110px] pointer-events-none" />

      {/* Top Navigation Bar — ONLY place with Login & Get Started */}
      <header className="sticky top-0 z-30 h-22 px-4 sm:px-8 lg:px-12 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between gap-4 shrink-0">
        <BrandLogo size={56} animated={false} withText={true} />

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {isSignedIn && onContinueWorkspace ? (
            <button
              type="button"
              onClick={onContinueWorkspace}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_-4px_rgba(6,182,212,0.45)] transition"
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
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_22px_-4px_rgba(56,189,248,0.45)] transition"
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
        {/* 1. HERO SECTION WITH 3D NEURAL SPHERE & EXPLORE CTA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.1]">
              Turn spoken thoughts into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-indigo-300 to-emerald-300 drop-shadow-[0_0_24px_rgba(56,189,248,0.28)]">
                connected ideas
              </span>
              .
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              MindLinks.ai listens naturally as you teach, study, or brainstorm — organizing complex thoughts into clean, structured knowledge effortlessly in real time.
            </p>

            {/* Primary CTA under MindLinks.ai info: redirects directly to Login Page */}
            <div className="pt-1">
              <button
                type="button"
                onClick={onLoginClick}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-bold inline-flex items-center gap-2.5 shadow-[0_0_30px_-5px_rgba(56,189,248,0.55)] hover:shadow-[0_0_38px_-3px_rgba(99,102,241,0.7)] transition"
              >
                <Compass className="w-4 h-4" />
                <span>Explore MindLinks.ai</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right: 3D Orbital Neural Sphere & Acoustic Core (Zero charts, zero boxes) */}
          <div className="lg:col-span-6">
            <NeuralSphere3D />
          </div>
        </section>

        {/* 2. INTERACTIVE USE-CASE SPOTLIGHT (Text & Takeaways, No charts) */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Built for Real Conversations &amp; Thinking
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
                Switch between everyday scenarios to see how MindLinks.ai adapts to your workflow.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {USE_CASES.map((uc) => {
                const isActive = uc.id === activeUseCase.id;
                return (
                  <button
                    key={uc.id}
                    type="button"
                    onClick={() => setSelectedUseCaseId(uc.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                      isActive
                        ? 'bg-indigo-600/25 border-cyan-400/70 text-white shadow-[0_0_18px_-4px_rgba(56,189,248,0.4)]'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {uc.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-xl shadow-black/40">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-cyan-500/30 text-[11px] font-semibold text-cyan-300 shadow-[0_0_14px_-4px_rgba(6,182,212,0.3)]">
                <Mic className="w-3.5 h-3.5" />
                <span>Spoken Moment</span>
              </div>
              <blockquote className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium border-l-2 border-cyan-400 pl-4">
                {activeUseCase.spokenInput}
              </blockquote>
            </div>

            <div
              key={activeUseCase.id}
              className="lg:col-span-7 space-y-4 animate-fadeIn lg:border-l lg:border-slate-800 lg:pl-7"
            >
              <h3 className="text-lg sm:text-xl font-black text-white">{activeUseCase.title}</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activeUseCase.summary}
              </p>
              <div className="space-y-2 pt-1">
                {activeUseCase.takeaways.map((item) => (
                  <div key={item} className="flex items-center gap-2.5 text-xs text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE CAPABILITY EXPLORER */}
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
                        ? 'bg-slate-900 border-cyan-500/60 text-white shadow-[0_0_24px_-6px_rgba(6,182,212,0.3)]'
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
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="border-t border-slate-800/80 pt-6 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-400">MindLinks.ai • Connect Ideas</span>
          <span>Real-time speech-to-visual knowledge workspace</span>
        </footer>
      </main>
    </div>
  );
};
