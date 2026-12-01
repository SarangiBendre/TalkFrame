import React, { useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { WebBackgroundCanvas } from './WebBackgroundCanvas';
import { VoiceToIdeasAnimation } from './VoiceToIdeasAnimation';
import {
  ArrowRight,
  LogIn,
  UserPlus,
  PenLine,
  Sparkles,
  Volume2,
  Sliders,
  Compass,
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

interface ScenarioColumn {
  id: string;
  eyebrow: string;
  eyebrowColor: string;
  dotColor: string;
  headline: string;
  summary: string;
  bullets: string[];
  featured?: boolean;
  delayMs: number;
}

const SCENARIO_COLUMNS: ScenarioColumn[] = [
  {
    id: 'lectures',
    eyebrow: 'LIVE LECTURES',
    eyebrowColor: 'text-cyan-400',
    dotColor: 'bg-cyan-400',
    headline: 'Teach smoothly without breaking your flow.',
    summary:
      'Speak at a natural pace while MindLinks.ai captures your voice in real time, organizes key concepts on pauses, and keeps your class focused.',
    bullets: [
      'Pause speaking anytime for Q&A',
      'Live side-by-side voice transcript',
      'Zero manual formatting delays',
      'Instant Markdown class summaries',
    ],
    delayMs: 0,
  },
  {
    id: 'brainstorm',
    eyebrow: 'BRAINSTORMING',
    eyebrowColor: 'text-indigo-400',
    dotColor: 'bg-indigo-400',
    headline: 'Turn fast ideas into structured clarity.',
    summary:
      'Move effortlessly between speaking aloud and typing quick notes. Reposition concepts, refine relationships, and shape ideas as you think.',
    bullets: [
      'Hybrid voice and manual typing bar',
      'Freeform drag-and-drop canvas',
      'Switchable grid and dot textures',
      'Auto-updating branch connectors',
    ],
    delayMs: 130,
  },
  {
    id: 'study',
    eyebrow: 'STUDY & REVIEW',
    eyebrowColor: 'text-emerald-400',
    dotColor: 'bg-emerald-400',
    headline: 'Review complex topics at a glance.',
    summary:
      'Drop lesson outlines or dense reading notes into the Teaching Assistant to map key takeaways in seconds, then revisit saved boards anytime.',
    bullets: [
      'Paragraph-to-concept synthesis',
      'One-click saved history restore',
      'Crisp PNG and scalable SVG slides',
      'Full undo and safe board reset',
    ],
    featured: true,
    delayMs: 260,
  },
];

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

        {/* 2. BUILT FOR REAL CONVERSATIONS & THINKING — 3-Column Architectural Panel (Ref Screenshot Style) */}
        <section className="space-y-8">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Built for Real Conversations &amp; Thinking
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                See how MindLinks.ai adapts cleanly across live teaching, collaborative brainstorming, and focused review.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 border border-slate-800/80 divide-y lg:divide-y-0 lg:divide-x divide-slate-800/80 bg-[#080d1a]/70 backdrop-blur-md">
            {SCENARIO_COLUMNS.map((col) => (
              <ScrollReveal
                key={col.id}
                variant="rise"
                delayMs={col.delayMs}
                className={`group relative flex flex-col justify-between p-8 sm:p-10 text-left transition-colors duration-300 ${
                  col.featured
                    ? 'bg-gradient-to-b from-indigo-500/[0.11] via-cyan-500/[0.03] to-transparent'
                    : 'hover:bg-slate-900/35'
                }`}
              >
                {/* Top highlight bar matching architectural comparison aesthetic */}
                <div
                  className={`absolute top-0 inset-x-8 sm:inset-x-10 h-[2.5px] transition-opacity duration-300 ${
                    col.featured
                      ? 'bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-400 opacity-100'
                      : 'bg-gradient-to-r from-cyan-400/80 to-indigo-400/80 opacity-0 group-hover:opacity-100'
                  }`}
                />

                <div className="space-y-5">
                  <span
                    className={`block text-[11px] font-bold uppercase tracking-[0.18em] ${col.eyebrowColor}`}
                  >
                    {col.eyebrow}
                  </span>

                  <h3 className="text-2xl sm:text-[1.75rem] font-extrabold text-white tracking-tight leading-[1.18]">
                    {col.headline}
                  </h3>

                  <p className="text-sm text-slate-300/90 leading-relaxed">
                    {col.summary}
                  </p>
                </div>

                <ul className="space-y-3 pt-8 mt-8 border-t border-slate-800/50">
                  {col.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-center gap-3 text-[13px] text-slate-200 font-medium"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${col.dotColor}`} />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* 3. CORE PLATFORM FEATURES — 4 Distinct Visual Compositions (Zero repetitive layout, zero boxy cards) */}
        <section className="space-y-20 sm:space-y-24 pb-8">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Everything You Need on One Focused Board
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                Each capability works with a focused purpose so you can stay in flow while explaining ideas clearly.
              </p>
            </div>
          </ScrollReveal>

          {/* FEATURE 1 — Natural Speech Capture: Copy Left + Live Animated 14-Bar Frequency Spectrum Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center overflow-x-clip">
            <ScrollReveal variant="slide-left" delayMs={40} className="lg:col-span-6 text-left space-y-4">
              <div className="flex items-center gap-2.5 text-cyan-400 text-xs font-mono uppercase tracking-[0.18em]">
                <Volume2 className="w-4 h-4" />
                <span>Natural Speech Capture</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                Speak naturally without interrupting your train of thought.
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Adaptive pause detection listens calmly as you explain ideas, segmenting phrases along natural speech pauses and connecting key points in real time.
              </p>
            </ScrollReveal>

            <ScrollReveal variant="slide-right" delayMs={150} className="lg:col-span-6 text-left">
              <div className="space-y-6">
                {/* Floating Multi-Bar Speech Frequency Visualizer directly over canvas */}
                <div className="flex items-end justify-between gap-2 h-24 px-1" aria-hidden="true">
                  {[28, 48, 72, 40, 88, 60, 96, 52, 78, 44, 84, 62, 46, 30].map((pct, i) => (
                    <span
                      key={i}
                      style={{ height: `${pct}%`, animationDelay: `${i * 110}ms` }}
                      className={`flex-1 rounded-full animate-neural-dot-${(i % 3) + 1} ${
                        i % 3 === 0
                          ? 'bg-gradient-to-t from-cyan-500/40 to-cyan-300'
                          : i % 3 === 1
                            ? 'bg-gradient-to-t from-indigo-500/40 to-indigo-300'
                            : 'bg-gradient-to-t from-emerald-500/40 to-emerald-300'
                      }`}
                    />
                  ))}
                </div>

                {/* Open Threshold Meter Hairline */}
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>PAUSE SENSITIVITY RANGE</span>
                    <span className="text-cyan-300 font-bold">350ms — 1200ms</span>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-300 pt-1">
                    <span>Multi-language speech support</span>
                    <span className="text-slate-600">•</span>
                    <span>Live synced transcript panel</span>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* FEATURE 2 — Interactive Workspace: FLIPPED LAYOUT (Open Node Schematic Left + Editorial Indigo Rail Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center overflow-x-clip">
            <ScrollReveal variant="spring-left" delayMs={40} className="lg:col-span-6 text-left order-2 lg:order-1">
              <div className="relative py-6 space-y-6">
                {/* Floating open 2D linked-node schematic directly on background canvas */}
                <div className="flex items-center justify-between gap-3">
                  <span className="px-4 py-2 rounded-full border border-indigo-400/50 bg-indigo-500/10 text-xs font-bold text-indigo-200">
                    Core Concept
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-r from-indigo-400/70 to-cyan-400/70" />
                  <span className="px-4 py-2 rounded-full border border-cyan-400/50 bg-cyan-500/10 text-xs font-bold text-cyan-200">
                    Branch Node
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/70 to-emerald-400/70" />
                  <span className="px-4 py-2 rounded-full border border-emerald-400/50 bg-emerald-500/10 text-xs font-bold text-emerald-200">
                    Sub-Idea
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-6 pt-4 border-t border-slate-800/70 text-xs">
                  <div>
                    <span className="block font-bold text-white">Freeform Drag</span>
                    <span className="text-slate-400">Live curve updates</span>
                  </div>
                  <div>
                    <span className="block font-bold text-white">Custom Canvases</span>
                    <span className="text-slate-400">Dots, grid &amp; light</span>
                  </div>
                  <div>
                    <span className="block font-bold text-white">Inline Editing</span>
                    <span className="text-slate-400">Manual quick bar</span>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="spring-right" delayMs={150} className="lg:col-span-6 text-left order-1 lg:order-2">
              <div className="border-l-2 border-indigo-400/65 pl-6 sm:pl-8 space-y-4">
                <div className="flex items-center gap-2.5 text-indigo-400 text-xs font-mono uppercase tracking-[0.18em]">
                  <PenLine className="w-4 h-4" />
                  <span>Interactive Workspace</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                  Shape, refine, and organize every idea effortlessly.
                </h3>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Never feel locked into rigid templates. Drag any node freely, edit labels inline, sprout manual child branches, and switch grid textures or zoom levels cleanly.
                </p>
              </div>
            </ScrollReveal>
          </div>

          {/* FEATURE 3 — AI Teaching Assistant: Outline Cue Left + 3-Step Horizontal Pipeline Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start overflow-x-clip">
            <ScrollReveal variant="focus-left" delayMs={40} className="lg:col-span-5 text-left space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-400 text-xs font-mono uppercase tracking-[0.18em]">
                <Sparkles className="w-4 h-4" />
                <span>AI Teaching Assistant</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                Distill dense outlines in seconds.
              </h3>
              <p className="text-xs font-mono text-emerald-300/80 border-l-2 border-emerald-400/60 pl-4 py-1 italic">
                &ldquo;Paste any lecture paragraph or syllabus outline to generate clear visual links.&rdquo;
              </p>
            </ScrollReveal>

            <ScrollReveal variant="focus-right" delayMs={160} className="lg:col-span-7 text-left">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-800/80 pt-6">
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-emerald-400">01 / PASTE</span>
                  <h4 className="text-sm font-black text-white">Instant Synthesis</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Convert long study notes or lesson drafts straight onto your board with one click.
                  </p>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-cyan-400">02 / FRAME</span>
                  <h4 className="text-sm font-black text-white">Phrasing Patterns</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Follow proven relational cues to explain cause, sequence, and contrast clearly.
                  </p>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-mono font-bold text-indigo-400">03 / ADAPT</span>
                  <h4 className="text-sm font-black text-white">Session Guidance</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Contextual tips tailored gently to your live workspace without breaking focus.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* FEATURE 4 — History & Clean Exports: Timeline Left + Open Architectural Crosshair 2x2 Format Mosaic Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center overflow-x-clip">
            <ScrollReveal variant="diagonal-left" delayMs={40} className="lg:col-span-6 text-left space-y-5">
              <div className="flex items-center gap-2.5 text-sky-400 text-xs font-mono uppercase tracking-[0.18em]">
                <Sliders className="w-4 h-4" />
                <span>History &amp; Clean Exports</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                Save sessions and share crisp diagrams anywhere.
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Revisit any saved board in your personal history with its layout intact, rely on safe undo confirmation, and export presentation-ready files anytime.
              </p>
            </ScrollReveal>

            <ScrollReveal variant="diagonal-right" delayMs={160} className="lg:col-span-6 text-left">
              {/* Open architectural 2x2 crosshair format mosaic (no outer box card) */}
              <div className="grid grid-cols-2 border-t border-b border-slate-800/80 divide-x divide-slate-800/80">
                <div className="p-6 space-y-1 border-b border-slate-800/80">
                  <span className="font-mono text-lg font-black text-sky-300">.PNG</span>
                  <p className="text-xs text-slate-400">High-resolution images for decks &amp; handouts</p>
                </div>
                <div className="p-6 space-y-1 border-b border-slate-800/80">
                  <span className="font-mono text-lg font-black text-cyan-300">.SVG</span>
                  <p className="text-xs text-slate-400">Crisp infinitely scalable vector graphics</p>
                </div>
                <div className="p-6 space-y-1">
                  <span className="font-mono text-lg font-black text-indigo-300">.MD</span>
                  <p className="text-xs text-slate-400">Structured Markdown lecture study notes</p>
                </div>
                <div className="p-6 space-y-1">
                  <span className="font-mono text-lg font-black text-emerald-300">.JSON</span>
                  <p className="text-xs text-slate-400">Full session backup &amp; instant restore</p>
                </div>
              </div>
            </ScrollReveal>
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
