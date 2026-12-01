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

type RevealVariant =
  | 'rise'
  | 'slide-left'
  | 'slide-right'
  | 'spring-left'
  | 'spring-right'
  | 'focus-left'
  | 'focus-right'
  | 'diagonal-left'
  | 'diagonal-right'
  | 'scale-left'
  | 'scale-right';

const REVEAL_CONFIG: Record<
  RevealVariant,
  { hidden: string; visible: string; timing: string }
> = {
  rise: {
    hidden: 'opacity-0 translate-y-6',
    visible: 'opacity-100 translate-y-0',
    timing: 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
  },
  'slide-left': {
    hidden: 'opacity-0 -translate-x-14',
    visible: 'opacity-100 translate-x-0',
    timing: 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
  },
  'slide-right': {
    hidden: 'opacity-0 translate-x-14',
    visible: 'opacity-100 translate-x-0',
    timing: 'duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
  },
  'spring-left': {
    hidden: 'opacity-0 -translate-x-16 scale-[0.94]',
    visible: 'opacity-100 translate-x-0 scale-100',
    timing: 'duration-[850ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]',
  },
  'spring-right': {
    hidden: 'opacity-0 translate-x-16 scale-[0.94]',
    visible: 'opacity-100 translate-x-0 scale-100',
    timing: 'duration-[850ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]',
  },
  'focus-left': {
    hidden: 'opacity-0 -translate-x-10 blur-[6px]',
    visible: 'opacity-100 translate-x-0 blur-0',
    timing: 'duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
  },
  'focus-right': {
    hidden: 'opacity-0 translate-x-10 blur-[6px]',
    visible: 'opacity-100 translate-x-0 blur-0',
    timing: 'duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
  },
  'diagonal-left': {
    hidden: 'opacity-0 -translate-x-12 translate-y-6',
    visible: 'opacity-100 translate-x-0 translate-y-0',
    timing: 'duration-750 ease-out',
  },
  'diagonal-right': {
    hidden: 'opacity-0 translate-x-12 -translate-y-6',
    visible: 'opacity-100 translate-x-0 translate-y-0',
    timing: 'duration-750 ease-out',
  },
  'scale-left': {
    hidden: 'opacity-0 -translate-x-12 scale-90',
    visible: 'opacity-100 translate-x-0 scale-100',
    timing: 'duration-[800ms] ease-[cubic-bezier(0.25,1,0.5,1)]',
  },
  'scale-right': {
    hidden: 'opacity-0 translate-x-12 scale-90',
    visible: 'opacity-100 translate-x-0 scale-100',
    timing: 'duration-[800ms] ease-[cubic-bezier(0.25,1,0.5,1)]',
  },
};

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
}

/**
 * Scroll-triggered directional reveal wrapper supporting distinct entrance
 * choreography per section/row as content enters the viewport.
 */
const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'rise',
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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  const cfg = REVEAL_CONFIG[variant];

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all will-change-transform ${cfg.timing} ${
        visible ? cfg.visible : cfg.hidden
      } ${className}`}
    >
      {children}
    </div>
  );
};

interface UseCaseRow {
  id: string;
  num: string;
  label: string;
  accentColor: string;
  quoteRailClass: string;
  icon: React.ReactNode;
  spokenInput: string;
  title: string;
  summary: string;
  takeaways: string[];
  leftVariant: RevealVariant;
  rightVariant: RevealVariant;
}

const USE_CASES: UseCaseRow[] = [
  {
    id: 'lectures',
    num: '01',
    label: 'Live Lectures',
    accentColor: 'text-cyan-400',
    quoteRailClass: 'border-l-2 border-cyan-400/80 pl-5',
    icon: <Mic className="w-4 h-4 text-cyan-400" />,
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
    leftVariant: 'slide-left',
    rightVariant: 'slide-right',
  },
  {
    id: 'brainstorm',
    num: '02',
    label: 'Brainstorming',
    accentColor: 'text-indigo-400',
    quoteRailClass: 'border-l-2 border-indigo-400/75 pl-5',
    icon: <PenLine className="w-4 h-4 text-indigo-400" />,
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
    leftVariant: 'diagonal-left',
    rightVariant: 'diagonal-right',
  },
  {
    id: 'study',
    num: '03',
    label: 'Study & Review',
    accentColor: 'text-emerald-400',
    quoteRailClass: 'border-l-2 border-emerald-400/75 pl-5 bg-gradient-to-r from-emerald-500/8 to-transparent py-2',
    icon: <Sparkles className="w-4 h-4 text-emerald-400" />,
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
    leftVariant: 'focus-left',
    rightVariant: 'focus-right',
  },
];

interface FeatureSplitRowProps {
  leftVariant: RevealVariant;
  rightVariant: RevealVariant;
  left: React.ReactNode;
  right: React.ReactNode;
}

/** Shared unboxed two-column editorial row with directional left/right scroll reveal. */
const FeatureSplitRow: React.FC<FeatureSplitRowProps> = ({
  leftVariant,
  rightVariant,
  left,
  right,
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start py-10 sm:py-12 border-t border-slate-800/70 overflow-x-clip">
    <ScrollReveal variant={leftVariant} delayMs={40} className="lg:col-span-5 text-left">
      {left}
    </ScrollReveal>
    <ScrollReveal variant={rightVariant} delayMs={160} className="lg:col-span-7 text-left">
      {right}
    </ScrollReveal>
  </div>
);

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginClick,
  onGetStartedClick,
  isSignedIn = false,
  onContinueWorkspace,
}) => {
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

        {/* 2. OPEN EDITORIAL SCENARIOS — Zero cards, hairline dividers, Left-in Feature & Right-in Description */}
        <section className="space-y-6">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left pb-2">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Built for Real Conversations &amp; Thinking
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                See how MindLinks.ai adapts naturally across everyday teaching, collaborative brainstorming, and focused study review.
              </p>
            </div>
          </ScrollReveal>

          <div className="border-b border-slate-800/70">
            {USE_CASES.map((uc) => (
              <FeatureSplitRow
                key={uc.id}
                leftVariant={uc.leftVariant}
                rightVariant={uc.rightVariant}
                left={
                  <div className="space-y-5">
                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-mono font-bold tracking-widest ${uc.accentColor}`}>
                        {uc.num}
                      </span>
                      <span className="h-px w-6 bg-slate-700" />
                      <span className="inline-flex items-center gap-2 text-base sm:text-lg font-black text-white">
                        {uc.icon}
                        <span>{uc.label}</span>
                      </span>
                    </div>

                    <blockquote
                      className={`text-sm sm:text-[15px] text-slate-200/95 leading-relaxed italic ${uc.quoteRailClass}`}
                    >
                      {uc.spokenInput}
                    </blockquote>
                  </div>
                }
                right={
                  <div className="space-y-4">
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      {uc.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                      {uc.summary}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      {uc.takeaways.map((item) => (
                        <div
                          key={item}
                          className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                }
              />
            ))}
          </div>
        </section>

        {/* 3. CORE PLATFORM FEATURES — 4 Distinct Unboxed Visual Styles on Open Canvas */}
        <section className="space-y-6 pb-8">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left pb-2">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Everything You Need on One Focused Board
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                Every core capability works together quietly so you can focus purely on explaining ideas clearly.
              </p>
            </div>
          </ScrollReveal>

          <div className="border-b border-slate-800/70">
            {/* STYLE 1 — Natural Speech Capture: Acoustic Spectrum Bars + Inline Pill Specs */}
            <FeatureSplitRow
              leftVariant="spring-left"
              rightVariant="spring-right"
              left={
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-5 h-5 text-cyan-400" />
                    <span className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-400">
                      Live Audio Engine
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-[1.7rem] font-black text-white tracking-tight leading-tight">
                    Natural Speech Capture
                  </h3>
                  {/* Live animated 2D equalizer strip over canvas (no box) */}
                  <div className="flex items-end gap-1.5 h-8 pt-1" aria-hidden="true">
                    <span className="w-1.5 h-3 rounded-full bg-cyan-400/80 animate-neural-dot-1" />
                    <span className="w-1.5 h-6 rounded-full bg-cyan-300/90 animate-neural-dot-2" />
                    <span className="w-1.5 h-4 rounded-full bg-sky-400/80 animate-neural-dot-3" />
                    <span className="w-1.5 h-7 rounded-full bg-cyan-400 animate-neural-dot-1" />
                    <span className="w-1.5 h-5 rounded-full bg-indigo-400/90 animate-neural-dot-2" />
                    <span className="w-1.5 h-6 rounded-full bg-emerald-400/80 animate-neural-dot-3" />
                    <span className="w-1.5 h-3.5 rounded-full bg-cyan-300/75 animate-neural-dot-1" />
                  </div>
                </div>
              }
              right={
                <div className="space-y-5">
                  <h4 className="text-xl sm:text-2xl font-black text-white leading-snug tracking-tight">
                    Speak naturally without interrupting your train of thought
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                    Adaptive pause detection listens calmly as you speak, grouping related phrases on natural pauses and weaving visual connections in real time. Need to step aside or answer a question? Pause anytime and resume right where you left off.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <span className="px-3.5 py-1.5 rounded-full border border-cyan-500/35 text-xs font-medium text-cyan-200">
                      350ms–1200ms pause sensitivity
                    </span>
                    <span className="px-3.5 py-1.5 rounded-full border border-cyan-500/35 text-xs font-medium text-cyan-200">
                      Multi-language browser recognition
                    </span>
                    <span className="px-3.5 py-1.5 rounded-full border border-cyan-500/35 text-xs font-medium text-cyan-200">
                      Synced live transcript feed
                    </span>
                  </div>
                </div>
              }
            />

            {/* STYLE 2 — Interactive Workspace: Minimal Linked-Dot Motif + Vertical Indigo Rail */}
            <FeatureSplitRow
              leftVariant="focus-left"
              rightVariant="focus-right"
              left={
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <PenLine className="w-5 h-5 text-indigo-400" />
                    <span className="text-xs font-mono uppercase tracking-[0.2em] text-indigo-400">
                      Freeform Canvas
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-[1.7rem] font-black text-white tracking-tight leading-tight">
                    Interactive Workspace
                  </h3>
                  {/* Minimal unboxed 2D linked nodes accent */}
                  <div className="flex items-center gap-0 pt-2 max-w-[200px]" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.85)]" />
                    <span className="h-px flex-1 bg-gradient-to-r from-indigo-400/70 to-cyan-400/70" />
                    <span className="w-3 h-3 rounded-full border-2 border-cyan-400 bg-[#060913] shadow-[0_0_10px_rgba(34,211,238,0.7)]" />
                    <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/70 to-emerald-400/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
                  </div>
                </div>
              }
              right={
                <div className="border-l-2 border-indigo-400/55 pl-6 sm:pl-8 space-y-5">
                  <h4 className="text-xl sm:text-2xl font-black text-white leading-snug tracking-tight">
                    Shape, refine, and organize every concept effortlessly
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                    Never feel boxed into rigid templates. Drag any node freely, edit titles inline, branch out custom child ideas, switch dot or grid textures, and zoom smoothly to inspect every link with precision.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-slate-800/70">
                    <div>
                      <span className="block text-xs font-bold text-indigo-300">Auto-Curves</span>
                      <span className="text-xs text-slate-400">Smooth drag updates</span>
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-indigo-300">Board Themes</span>
                      <span className="text-xs text-slate-400">Dots, grid, dark or light</span>
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-indigo-300">Manual Edits</span>
                      <span className="text-xs text-slate-400">Inline titles &amp; branching</span>
                    </div>
                  </div>
                </div>
              }
            />

            {/* STYLE 3 — AI Teaching Assistant: Flow Formula Cue + Numbered Editorial List */}
            <FeatureSplitRow
              leftVariant="diagonal-left"
              rightVariant="diagonal-right"
              left={
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                    <span className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-400">
                      Instant Synthesis
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-[1.7rem] font-black text-white tracking-tight leading-tight">
                    AI Teaching Assistant
                  </h3>
                  <p className="text-xs font-mono text-emerald-300/85 tracking-wide pt-1">
                    Lesson Outline &nbsp;/&nbsp; Structured Concepts
                  </p>
                </div>
              }
              right={
                <div className="space-y-5">
                  <h4 className="text-xl sm:text-2xl font-black text-white leading-snug tracking-tight">
                    Distill lesson outlines and paragraphs in seconds
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                    Preparing a talk or condensing reading notes? Open the built-in Teaching Assistant to turn structured paragraphs into visual concept webs and browse proven phrasing patterns for clearer explanations.
                  </p>
                  <div className="space-y-3 pt-1">
                    {[
                      'One-click paragraph synthesis directly onto your active board',
                      'Guided relational phrasing patterns for clearer explanations',
                      'Context-aware workflow cues adapted to your session',
                    ].map((step, i) => (
                      <div
                        key={step}
                        className="flex items-baseline gap-4 pb-2.5 border-b border-slate-800/60 last:border-b-0 last:pb-0 text-xs sm:text-[13px] text-slate-200"
                      >
                        <span className="font-mono font-bold text-emerald-400 shrink-0">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              }
            />

            {/* STYLE 4 — History & Clean Exports: Format Tokens + Vertical Timeline Rail */}
            <FeatureSplitRow
              leftVariant="scale-left"
              rightVariant="scale-right"
              left={
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Sliders className="w-5 h-5 text-sky-400" />
                    <span className="text-xs font-mono uppercase tracking-[0.2em] text-sky-400">
                      Archive &amp; Share
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-[1.7rem] font-black text-white tracking-tight leading-tight">
                    History &amp; Clean Exports
                  </h3>
                  {/* Floating open file-format tokens */}
                  <div className="flex flex-wrap gap-3 pt-1 text-xs font-mono text-sky-300/90">
                    <span className="border-b border-sky-400/50 pb-0.5">.PNG</span>
                    <span className="text-slate-600">/</span>
                    <span className="border-b border-sky-400/50 pb-0.5">.SVG</span>
                    <span className="text-slate-600">/</span>
                    <span className="border-b border-sky-400/50 pb-0.5">.MD</span>
                    <span className="text-slate-600">/</span>
                    <span className="border-b border-sky-400/50 pb-0.5">.JSON</span>
                  </div>
                </div>
              }
              right={
                <div className="space-y-5">
                  <h4 className="text-xl sm:text-2xl font-black text-white leading-snug tracking-tight">
                    Save sessions and share crisp diagrams anywhere
                  </h4>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                    Archive important sessions to your personal History and reload any board later with its exact layout preserved. Export print-ready PNGs, crisp vector SVGs for slides, or clean Markdown study outlines.
                  </p>
                  <div className="border-l border-sky-500/40 pl-5 space-y-2.5 text-xs sm:text-[13px] text-slate-200">
                    <div>One-click session restore from your personal board history</div>
                    <div>Crisp high-resolution PNG and scalable vector SVG graphics</div>
                    <div>Full undo support with safe confirmation before clearing</div>
                  </div>
                </div>
              }
            />
          </div>
        </section>

        {/* Minimal Footer */}
        <ScrollReveal variant="rise" delayMs={60}>
          <footer className="border-t border-slate-800/80 pt-6 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-400">MindLinks.ai • Connect Ideas</span>
            <span>Real-time speech-to-visual knowledge workspace</span>
          </footer>
        </ScrollReveal>
      </main>
    </div>
  );
};
