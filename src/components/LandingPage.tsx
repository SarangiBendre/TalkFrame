import React, { useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { WebBackgroundCanvas } from './WebBackgroundCanvas';
import { VoiceToIdeasAnimation } from './VoiceToIdeasAnimation';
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

interface ScrollRevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Reveals content once it enters the viewport with a smooth upward slide,
 * supporting staggered delays so sections and features appear one by one.
 */
const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-7'
      } ${className}`}
    >
      {children}
    </div>
  );
};

const USE_CASES: UseCaseSpotlight[] = [
  {
    id: 'lectures',
    tabLabel: 'Live Lectures',
    spokenInput:
      '"Neural networks learn by adjusting connection weights across layers whenever prediction errors flow backward."',
    title: 'Teach smoothly without breaking your flow',
    summary:
      'Speak at a natural pace while MindLinks.ai transcribes your voice in real time, groups connected concepts on natural pauses, and keeps students focused.',
    takeaways: [
      'Pause speaking anytime to take questions without disrupting your board',
      'Review live transcript history side-by-side as ideas take shape',
      'Export clean lecture summaries (.md) immediately after your session',
    ],
  },
  {
    id: 'brainstorm',
    tabLabel: 'Brainstorming',
    spokenInput:
      '"Keep instant voice mapping on the client, then layer clear visual branches for quick team alignment."',
    title: 'Capture fast ideas before they slip away',
    summary:
      'Move seamlessly between speaking aloud and typing quick notes. Reposition nodes, refine labels, and organize relationships visually as you think.',
    takeaways: [
      'Quick manual concept bar for rapid typing alongside voice capture',
      'Freeform drag-and-drop arrangement across an expansive workspace',
      'Switch cleanly between dotted matrix, blueprint grid, or solid canvas styles',
    ],
  },
  {
    id: 'study',
    tabLabel: 'Study & Review',
    spokenInput:
      '"Photosynthesis captures light energy in thylakoids before driving the Calvin cycle inside the chloroplast stroma."',
    title: 'Turn dense notes into clear visual takeaways',
    summary:
      'Drop lecture outlines or study paragraphs into the Teaching Assistant to structure key points in seconds, then revisit saved boards whenever you review.',
    takeaways: [
      'Paste lesson outlines into the Assistant for structured synthesis',
      'Save and restore past study sessions with styling intact',
      'Download sharp PNG graphics or scalable SVGs for revision decks',
    ],
  },
];

const WORKFLOW_DETAILS = [
  {
    id: 'voice',
    label: 'Natural Speech Capture',
    shortHint: 'Real-time voice pause detection',
    icon: <Volume2 className="w-4 h-4 text-cyan-400" />,
    headline: 'Speak naturally without interrupting your train of thought',
    description:
      'Adaptive pause detection listens calmly as you speak, grouping related phrases on natural pauses and weaving visual connections in real time. Need to step aside or answer a question? Pause anytime and resume right where you left off.',
    highlights: [
      'Tunable pause sensitivity from 350ms to 1200ms',
      'Multi-language voice recognition built directly into the browser',
      'Live transcript feed synchronized cleanly beside your workspace',
    ],
  },
  {
    id: 'canvas',
    label: 'Interactive Workspace',
    shortHint: 'Drag, edit, and style freely',
    icon: <PenLine className="w-4 h-4 text-indigo-400" />,
    headline: 'Shape, refine, and organize every concept effortlessly',
    description:
      'Never feel boxed into rigid templates. Drag any node freely, edit titles inline, branch out custom child ideas, switch dot or grid textures, and zoom smoothly to inspect every link with precision.',
    highlights: [
      'Smooth drag repositioning with auto-updating relational curves',
      'Switchable dotted, blueprint grid, and clean dark or light boards',
      'Instant inline creation for voice-free manual mapping',
    ],
  },
  {
    id: 'assistant',
    label: 'AI Teaching Assistant',
    shortHint: 'Turn outlines into clarity',
    icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
    headline: 'Distill lesson outlines and paragraphs in seconds',
    description:
      'Preparing a talk or condensing reading notes? Open the built-in Teaching Assistant to turn structured paragraphs into visual concept webs and browse proven phrasing patterns for clearer explanations.',
    highlights: [
      'One-click paragraph synthesis directly onto your active board',
      'Guided phrasing patterns designed for clearer explanations',
      'Helpful workflow cues adapted to your current session state',
    ],
  },
  {
    id: 'export',
    label: 'History & Clean Exports',
    shortHint: 'Save and share crisp visuals',
    icon: <Sliders className="w-4 h-4 text-sky-400" />,
    headline: 'Save sessions and share crisp diagrams anywhere',
    description:
      'Archive important sessions to your personal History and reload any board later with its exact layout preserved. Export print-ready PNGs, crisp vector SVGs for slides, or clean Markdown study outlines.',
    highlights: [
      'One-click session restore from your personal board history',
      'Crisp PNG, scalable vector SVG, JSON, and Markdown exports',
      'Full undo support with safe confirmation before clearing boards',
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
      {/* Interactive 2D Spider-Web Background Moving with Cursor & Subtle Ambient Glows */}
      <WebBackgroundCanvas />
      <div className="fixed -top-40 right-10 w-[440px] h-[440px] rounded-full bg-cyan-500/12 blur-[110px] pointer-events-none" />
      <div className="fixed top-1/3 -left-32 w-[420px] h-[420px] rounded-full bg-indigo-600/14 blur-[110px] pointer-events-none" />

      {/* Top Navigation Bar — Kept unchanged */}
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

      {/* Main Content — Aligned cleanly with top bar edges to utilize full width & left space */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 sm:py-16 lg:py-20 space-y-24 sm:space-y-28">
        {/* 1. HERO SECTION — Spacious left typography + Centered-Mic Generative Map */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 flex flex-col items-start text-left space-y-6 sm:space-y-7">
            <h1
              className="animate-landing-rise text-3xl sm:text-4xl lg:text-[2.65rem] xl:text-[3.25rem] font-black tracking-tight text-white leading-[1.14]"
              style={{ animationDelay: '60ms' }}
            >
              <span className="sm:whitespace-nowrap">Turn spoken thoughts</span>
              <br className="hidden sm:block" />{' '}
              into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-indigo-300 to-emerald-300 drop-shadow-[0_0_22px_rgba(56,189,248,0.28)]">
                connected ideas
              </span>
              .
            </h1>

            <p
              className="animate-landing-rise text-base sm:text-[17px] text-slate-300/95 leading-[1.75] max-w-[560px]"
              style={{ animationDelay: '160ms' }}
            >
              MindLinks.ai listens naturally as you teach, study, or brainstorm — transforming spoken explanations into clean, connected visual knowledge in real time.
            </p>

            {/* Primary CTA under MindLinks.ai info: refined luminous pill, no arrow */}
            <div className="animate-landing-rise pt-2" style={{ animationDelay: '260ms' }}>
              <button
                type="button"
                onClick={onLoginClick}
                className="group relative inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-slate-950/90 text-white text-sm font-semibold tracking-wide border border-cyan-400/50 shadow-[0_0_28px_-6px_rgba(34,211,238,0.5),inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-cyan-300 hover:bg-slate-900/95 hover:shadow-[0_0_36px_-4px_rgba(56,189,248,0.72),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 overflow-hidden"
              >
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-cyan-500/15 via-indigo-500/15 to-emerald-500/10 opacity-75 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-cyan-400/15 border border-cyan-400/40 text-cyan-300 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-300">
                  <Compass className="w-3.5 h-3.5" />
                </span>
                <span className="relative">Explore MindLinks.ai</span>
              </button>
            </div>
          </div>

          {/* Right: Pure 2D Centered-Mic Generative Mind Map */}
          <div className="lg:col-span-6">
            <VoiceToIdeasAnimation />
          </div>
        </section>

        {/* 2. INTERACTIVE USE-CASE SPOTLIGHT — Smooth Scroll Reveal + Tab Animations */}
        <section className="space-y-7">
          <ScrollReveal delayMs={40}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 text-left">
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Built for Real Conversations &amp; Thinking
                </h2>
                <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
                  Choose a scenario below to see how MindLinks.ai adapts naturally to the way you speak and structure ideas.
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
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${
                        isActive
                          ? 'bg-indigo-600/25 border-cyan-400/70 text-white shadow-[0_0_20px_-4px_rgba(56,189,248,0.42)] -translate-y-0.5'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      {uc.tabLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={140}>
            <div className="rounded-3xl bg-slate-900/85 backdrop-blur-md border border-slate-800/90 hover:border-slate-700/90 p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center shadow-xl shadow-black/40 transition-colors duration-300">
              <div key={`${activeUseCase.id}-quote`} className="lg:col-span-5 space-y-4 animate-detail-in text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950 border border-cyan-500/30 text-[11px] font-semibold text-cyan-300 shadow-[0_0_14px_-4px_rgba(6,182,212,0.3)]">
                  <Mic className="w-3.5 h-3.5 animate-pulse" />
                  <span>Spoken Moment</span>
                </div>
                <blockquote className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium border-l-2 border-cyan-400 pl-4">
                  {activeUseCase.spokenInput}
                </blockquote>
              </div>

              <div
                key={`${activeUseCase.id}-details`}
                className="lg:col-span-7 space-y-4 animate-detail-in lg:border-l lg:border-slate-800 lg:pl-8 text-left"
              >
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {activeUseCase.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {activeUseCase.summary}
                </p>
                <div className="space-y-2.5 pt-1">
                  {activeUseCase.takeaways.map((item, idx) => (
                    <div
                      key={item}
                      style={{ animationDelay: `${80 + idx * 90}ms`, opacity: 0 }}
                      className="animate-detail-in flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 3. ONE-BY-ONE SCROLL-REVEAL FEATURES EXPLORER */}
        <section className="space-y-7 pb-8">
          <ScrollReveal delayMs={40}>
            <div className="space-y-2 text-left">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Everything You Need on One Focused Board
              </h2>
              <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
                Explore each core capability designed to turn live spoken ideas into clear, shareable visual notes.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Sequential One-by-One Scroll Reveal Feature List */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {WORKFLOW_DETAILS.map((item, index) => {
                const isActive = item.id === activeWorkflow.id;
                return (
                  <ScrollReveal key={item.id} delayMs={index * 130}>
                    <button
                      type="button"
                      onClick={() => setSelectedWorkflowId(item.id)}
                      className={`w-full p-4 rounded-2xl border text-left transition-all duration-300 flex items-center justify-between gap-3 group ${
                        isActive
                          ? 'bg-slate-900/95 border-cyan-500/65 text-white shadow-[0_0_26px_-6px_rgba(6,182,212,0.34)] -translate-y-0.5'
                          : 'bg-slate-900/55 border-slate-800/85 text-slate-400 hover:text-slate-200 hover:bg-slate-900/85 hover:border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl bg-slate-950 border flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${
                            isActive ? 'border-cyan-500/50' : 'border-slate-800'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span className="text-sm font-bold leading-snug truncate">
                            {item.label}
                          </span>
                          <span className="text-[11px] text-slate-400/90 font-medium truncate">
                            {item.shortHint}
                          </span>
                        </span>
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-all duration-300 ${
                          isActive
                            ? 'text-cyan-400 translate-x-0.5'
                            : 'text-slate-600 group-hover:text-slate-400 group-hover:translate-x-0.5'
                        }`}
                      />
                    </button>
                  </ScrollReveal>
                );
              })}
            </div>

            {/* Active Feature Showcase Card with Staggered Reveal */}
            <ScrollReveal delayMs={320} className="lg:col-span-7 flex">
              <div
                key={activeWorkflow.id}
                className="w-full rounded-3xl bg-slate-900/90 backdrop-blur-md border border-slate-800/90 p-6 sm:p-9 flex flex-col justify-between space-y-6 animate-detail-in shadow-xl shadow-black/40 text-left"
              >
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200">
                    {activeWorkflow.icon}
                    <span>{activeWorkflow.label}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white leading-snug tracking-tight">
                    {activeWorkflow.headline}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {activeWorkflow.description}
                  </p>
                </div>

                <div className="space-y-3 pt-5 border-t border-slate-800/90">
                  {activeWorkflow.highlights.map((h, idx) => (
                    <div
                      key={h}
                      style={{ animationDelay: `${90 + idx * 90}ms`, opacity: 0 }}
                      className="animate-detail-in flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-200"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 mt-1.5 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Minimal Footer */}
        <ScrollReveal delayMs={80}>
          <footer className="border-t border-slate-800/80 pt-6 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-400">MindLinks.ai • Connect Ideas</span>
            <span>Real-time speech-to-visual knowledge workspace</span>
          </footer>
        </ScrollReveal>
      </main>
    </div>
  );
};
