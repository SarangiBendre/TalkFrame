import React, { useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { WebBackgroundCanvas } from './WebBackgroundCanvas';
import { VoiceToIdeasAnimation } from './VoiceToIdeasAnimation';
import {
  ArrowRight,
  LogIn,
  UserPlus,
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
  stepNum: string;
  heading: string;
  tagline: string;
  summary: string;
  bullets: { label: string; description: string }[];
  revealVariant: RevealVariant;
  alignClass: string;
  paletteSurfaceClass: string;
  paletteAuraClass: string;
  swatchColors: [string, string, string];
  headingGradient: string;
  capsuleHoverClass: string;
  capsuleActiveClass: string;
  detailToneClass: string;
  dotColor: string;
  delayMs: number;
}

const SCENARIO_COLUMNS: ScenarioColumn[] = [
  {
    id: 'lectures',
    stepNum: '01',
    heading: 'Live Lectures',
    tagline: 'Teach smoothly without breaking your natural speaking flow.',
    summary:
      'Speak at a natural pace while MindLinks.ai captures your voice in real time, organizes key concepts on natural pauses, and keeps your classroom engaged.',
    bullets: [
      { label: 'Pause speaking anytime for Q&A', description: 'Freeze concept creation during anecdotes or student questions while preserving your live transcript.' },
      { label: 'Live side-by-side voice transcript', description: 'Review every spoken sentence alongside your emerging diagram without switching screens.' },
      { label: 'Zero manual formatting delays', description: 'Automatically classifies hierarchies, steps, comparisons, and causal chains as you talk.' },
      { label: 'Instant Markdown class summaries', description: 'Download clean lecture recaps and visual slide exports as soon as class wraps up.' },
    ],
    revealVariant: 'slide-left',
    alignClass: 'lg:w-[76%] lg:mr-auto',
    paletteSurfaceClass:
      'bg-gradient-to-br from-[#0b182d]/90 via-[#081122]/90 to-[#060a14]/95 border-cyan-500/25 hover:border-cyan-400/50 shadow-[0_24px_60px_-24px_rgba(6,182,212,0.3)]',
    paletteAuraClass: 'bg-cyan-500/12',
    swatchColors: ['bg-cyan-400', 'bg-sky-400', 'bg-indigo-400'],
    headingGradient: 'from-white via-cyan-100 to-cyan-300',
    capsuleHoverClass:
      'hover:border-cyan-400/60 hover:bg-cyan-500/10 hover:text-white hover:shadow-[0_0_24px_-6px_rgba(34,211,238,0.5)]',
    capsuleActiveClass:
      'border-cyan-400/80 bg-cyan-500/15 text-white shadow-[0_0_24px_-4px_rgba(34,211,238,0.55)]',
    detailToneClass: 'text-cyan-200/90',
    dotColor: 'bg-cyan-400',
    delayMs: 0,
  },
  {
    id: 'brainstorm',
    stepNum: '02',
    heading: 'Brainstorming',
    tagline: 'Turn fast, freeform ideas into structured visual clarity.',
    summary:
      'Move seamlessly between speaking aloud and typing quick notes. Reposition concepts freely, refine relationships, and shape creative sessions as you think.',
    bullets: [
      { label: 'Hybrid voice and manual typing bar', description: 'Capture voice notes or type topics directly in the bottom prompt bar anytime.' },
      { label: 'Freeform drag-and-drop canvas', description: 'Drag nodes anywhere on the infinite zoomable board while links follow automatically.' },
      { label: 'Switchable grid and dot textures', description: 'Toggle dark canvas, subtle dot matrix, grid lines, or OBS chroma-key backdrops.' },
      { label: 'Auto-updating branch connectors', description: 'Add sub-branches and watch MindLinks.ai re-balance clean hierarchy, flowchart, or contrast layouts.' },
    ],
    revealVariant: 'slide-right',
    alignClass: 'lg:w-[76%] lg:ml-auto lg:mr-4',
    paletteSurfaceClass:
      'bg-gradient-to-br from-[#121232]/90 via-[#0b0e22]/90 to-[#070a14]/95 border-indigo-500/25 hover:border-indigo-400/50 shadow-[0_24px_60px_-24px_rgba(99,102,241,0.3)]',
    paletteAuraClass: 'bg-indigo-500/14',
    swatchColors: ['bg-indigo-400', 'bg-violet-400', 'bg-fuchsia-400'],
    headingGradient: 'from-white via-indigo-100 to-indigo-300',
    capsuleHoverClass:
      'hover:border-indigo-400/60 hover:bg-indigo-500/10 hover:text-white hover:shadow-[0_0_24px_-6px_rgba(129,140,248,0.5)]',
    capsuleActiveClass:
      'border-indigo-400/80 bg-indigo-500/15 text-white shadow-[0_0_24px_-4px_rgba(129,140,248,0.55)]',
    detailToneClass: 'text-indigo-200/90',
    dotColor: 'bg-indigo-400',
    delayMs: 80,
  },
  {
    id: 'study',
    stepNum: '03',
    heading: 'Study & Review',
    tagline: 'Review complex subjects, PDFs, and outlines at a glance.',
    summary:
      'Drop dense reading paragraphs, PDFs, Word docs, or slide decks into the workspace to map key takeaways in seconds and revisit saved boards anytime.',
    bullets: [
      { label: 'Document & paragraph synthesis', description: 'Upload PDF, Word, PowerPoint, or Markdown notes to map structured concept boards instantly.' },
      { label: 'One-click saved history restore', description: 'Jump back into any archived lecture session with its exact nodes, edges, and theme intact.' },
      { label: 'Crisp PNG and scalable SVG slides', description: 'Export high-resolution graphics ready for study sheets, decks, or research handouts.' },
      { label: 'Full undo and safe board reset', description: 'Experiment boldly with step-by-step undo history and safe canvas clearing.' },
    ],
    revealVariant: 'slide-left',
    alignClass: 'lg:w-[76%] lg:ml-10 lg:mr-auto',
    paletteSurfaceClass:
      'bg-gradient-to-br from-[#091f22]/90 via-[#08141c]/90 to-[#060a14]/95 border-emerald-500/25 hover:border-emerald-400/50 shadow-[0_24px_60px_-24px_rgba(16,185,129,0.28)]',
    paletteAuraClass: 'bg-emerald-500/12',
    swatchColors: ['bg-emerald-400', 'bg-teal-400', 'bg-cyan-400'],
    headingGradient: 'from-white via-emerald-100 to-emerald-300',
    capsuleHoverClass:
      'hover:border-emerald-400/60 hover:bg-emerald-500/10 hover:text-white hover:shadow-[0_0_24px_-6px_rgba(52,211,153,0.5)]',
    capsuleActiveClass:
      'border-emerald-400/80 bg-emerald-500/15 text-white shadow-[0_0_24px_-4px_rgba(52,211,153,0.55)]',
    detailToneClass: 'text-emerald-200/90',
    dotColor: 'bg-emerald-400',
    delayMs: 120,
  },
];

interface TimelineFeature {
  id: string;
  code: string;
  displayLine1: string;
  displayLine2: string;
  title: string;
  lead: string;
  details: { label: string; value: string }[];
  codeColor: string;
  displayGradient: string;
  glowTopClass: string;
  glowBottomClass: string;
  dotGradient: string;
  dotHalo: string;
  railLineColor: string;
}

const TIMELINE_FEATURES: TimelineFeature[] = [
  {
    id: 'voice',
    code: '01 / VOICE CAPTURE',
    displayLine1: '01 / VOICE',
    displayLine2: 'CAPTURE',
    title: 'Natural Speech Capture',
    lead: 'Speak naturally while MindLinks.ai groups phrases on pauses and connects visual ideas live.',
    details: [
      { label: 'Pause Window', value: '350ms – 1200ms tuning' },
      { label: 'Recognition', value: 'Multi-language voice' },
      { label: 'Transcript', value: 'Live side-by-side log' },
    ],
    codeColor: 'text-cyan-400',
    displayGradient: 'from-cyan-200 via-cyan-400 to-indigo-400',
    glowTopClass: 'bg-cyan-500/18',
    glowBottomClass: 'bg-indigo-500/14',
    dotGradient: 'from-cyan-300 to-indigo-400',
    dotHalo: 'bg-cyan-400/20 ring-cyan-400/45 shadow-[0_0_16px_rgba(34,211,238,0.5)]',
    railLineColor: 'from-cyan-400/80',
  },
  {
    id: 'workspace',
    code: '02 / WORKSPACE',
    displayLine1: '02 / VISUAL',
    displayLine2: 'WORKSPACE',
    title: 'Interactive Concept Canvas',
    lead: 'Shape every thought freely with smooth dragging, inline edits, and tailored grid styles.',
    details: [
      { label: 'Interactions', value: 'Freeform drag & branch' },
      { label: 'Canvas Styles', value: 'Dots, grid, dark & light' },
      { label: 'Manual Entry', value: 'Quick concept bar' },
    ],
    codeColor: 'text-indigo-400',
    displayGradient: 'from-indigo-200 via-violet-400 to-fuchsia-400',
    glowTopClass: 'bg-indigo-500/20',
    glowBottomClass: 'bg-fuchsia-500/14',
    dotGradient: 'from-indigo-300 to-violet-400',
    dotHalo: 'bg-indigo-400/20 ring-indigo-400/45 shadow-[0_0_16px_rgba(129,140,248,0.55)]',
    railLineColor: 'from-indigo-400/80',
  },
  {
    id: 'assistant',
    code: '03 / TEACHING AI',
    displayLine1: '03 / TEACHING',
    displayLine2: 'ASSISTANT',
    title: 'AI Teaching Assistant',
    lead: 'Turn dense lesson paragraphs and study outlines into structured maps in seconds.',
    details: [
      { label: 'Synthesis', value: 'One-click note parsing' },
      { label: 'Clarity Cues', value: 'Relational phrasing guides' },
      { label: 'Guidance', value: 'Context-aware session tips' },
    ],
    codeColor: 'text-emerald-400',
    displayGradient: 'from-emerald-200 via-teal-300 to-cyan-400',
    glowTopClass: 'bg-emerald-500/18',
    glowBottomClass: 'bg-cyan-500/14',
    dotGradient: 'from-emerald-300 to-cyan-400',
    dotHalo: 'bg-emerald-400/20 ring-emerald-400/45 shadow-[0_0_16px_rgba(52,211,153,0.5)]',
    railLineColor: 'from-emerald-400/80',
  },
  {
    id: 'exports',
    code: '04 / EXPORTS',
    displayLine1: '04 / HISTORY',
    displayLine2: '& EXPORTS',
    title: 'History & Clean Exports',
    lead: 'Restore saved sessions with their exact layout intact and download crisp files anywhere.',
    details: [
      { label: 'History', value: 'One-click board restore' },
      { label: 'Visuals', value: 'Hi-res .PNG & vector .SVG' },
      { label: 'Documents', value: '.MD outlines & .JSON' },
    ],
    codeColor: 'text-sky-400',
    displayGradient: 'from-sky-200 via-sky-400 to-indigo-400',
    glowTopClass: 'bg-sky-500/18',
    glowBottomClass: 'bg-indigo-500/14',
    dotGradient: 'from-sky-300 to-indigo-400',
    dotHalo: 'bg-sky-400/20 ring-sky-400/45 shadow-[0_0_16px_rgba(56,189,248,0.5)]',
    railLineColor: 'from-sky-400/80',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginClick,
  onGetStartedClick,
  isSignedIn = false,
  onContinueWorkspace,
}) => {
  const [activeFeatureIdx, setActiveFeatureIdx] = useState<number>(0);
  const [selectedCapsule, setSelectedCapsule] = useState<string | null>(null);
  const activeFeature = TIMELINE_FEATURES[activeFeatureIdx] || TIMELINE_FEATURES[0];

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
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-500/95 via-sky-500/95 to-indigo-600/95 hover:from-cyan-400 hover:to-indigo-500 text-white font-display text-[13px] font-semibold tracking-[0.015em] flex items-center gap-2 border border-cyan-300/30 shadow-[0_0_20px_-5px_rgba(6,182,212,0.5),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-px transition-all duration-200"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onLoginClick}
                className="px-5 py-2.5 rounded-full bg-slate-900/75 hover:bg-slate-800/90 border border-slate-700/85 hover:border-cyan-400/50 text-slate-200 hover:text-white font-display text-[13px] font-semibold tracking-[0.015em] flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-200"
              >
                <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={onGetStartedClick}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-500/95 via-sky-500/95 to-indigo-600/95 hover:from-cyan-400 hover:to-indigo-500 text-white font-display text-[13px] font-semibold tracking-[0.015em] flex items-center gap-2 border border-cyan-300/30 shadow-[0_0_22px_-5px_rgba(56,189,248,0.5),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-px transition-all duration-200"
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
              className="animate-landing-rise font-display text-3xl sm:text-5xl lg:text-[2.9rem] xl:text-[3.45rem] font-bold tracking-[-0.03em] text-white leading-[1.09]"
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
              className="animate-landing-rise text-base sm:text-[17px] text-slate-300/90 leading-[1.75] max-w-[560px]"
              style={{ animationDelay: '160ms' }}
            >
              MindLinks.ai listens naturally as you teach, study, or brainstorm — transforming spoken explanations into clean, structured visual knowledge in real time.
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

        {/* 2. BUILT FOR REAL CONVERSATIONS & THINKING — Staggered Studio Palettes (1 Left, 2 Right, 3 Left) */}
        <section className="space-y-12 sm:space-y-16 overflow-x-clip">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2.5 text-left">
              <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.2rem] font-bold tracking-[-0.025em] text-white">
                Built for Real Conversations &amp; Thinking
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                See how MindLinks.ai adapts cleanly across live lectures, collaborative brainstorming, and focused study &amp; review.
              </p>
            </div>
          </ScrollReveal>

          <div className="flex flex-col space-y-12 sm:space-y-14 lg:space-y-16">
            {SCENARIO_COLUMNS.map((item, idx) => {
              const activeItemBullet = item.bullets.find(
                (b) => selectedCapsule === `${item.id}:${b.label}`
              );
              return (
                <ScrollReveal
                  key={item.id}
                  variant={item.revealVariant}
                  delayMs={item.delayMs}
                  className={`w-full ${item.alignClass}`}
                >
                  <div
                    className={`group relative overflow-hidden rounded-3xl border backdrop-blur-xl p-6 sm:p-8 lg:p-9 text-left transition-all duration-300 hover:-translate-y-1 ${item.paletteSurfaceClass}`}
                  >
                    {/* Ambient Palette Radial Glow */}
                    <div
                      className={`pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full blur-3xl transition-opacity duration-300 opacity-75 group-hover:opacity-100 ${item.paletteAuraClass}`}
                    />

                    {/* Palette Header Strip: Color Swatches + Mode Title */}
                    <div className="relative flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-[11px] font-bold tracking-[0.22em] text-slate-400">
                          {item.stepNum}
                        </span>
                        <h3
                          className={`font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.02em] text-transparent bg-clip-text bg-gradient-to-r ${item.headingGradient}`}
                        >
                          {item.heading}
                        </h3>
                      </div>

                      {/* Signature Palette Color Swatches */}
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/60 border border-white/[0.08]">
                        {item.swatchColors.map((sw, sIdx) => (
                          <span
                            key={sIdx}
                            className={`w-2.5 h-2.5 rounded-full ${sw} shadow-sm`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Description Block */}
                    <div className="relative mt-5 space-y-2">
                      <p className="text-base sm:text-lg font-semibold text-white/95 max-w-3xl">
                        {item.tagline}
                      </p>
                      <p className="text-sm sm:text-[15px] text-slate-300/85 leading-[1.75] max-w-3xl">
                        {item.summary}
                      </p>
                    </div>

                    {/* Recessed Feature Capsules Tray */}
                    <div className="relative mt-6 p-3.5 sm:p-4 rounded-2xl bg-slate-950/55 border border-white/[0.06] flex flex-wrap items-center gap-2.5 sm:gap-3">
                      {item.bullets.map((bullet, bIdx) => {
                        const capsuleKey = `${item.id}:${bullet.label}`;
                        const isSelected = selectedCapsule === capsuleKey;
                        return (
                          <button
                            key={bullet.label}
                            type="button"
                            title={bullet.description}
                            onClick={() =>
                              setSelectedCapsule((prev) =>
                                prev === capsuleKey ? null : capsuleKey
                              )
                            }
                            style={{ animationDelay: `${(idx * 4 + bIdx) * 180}ms` }}
                            className={`animate-capsule-breathe group/cap inline-flex items-center gap-2.5 px-4 py-2 rounded-full border text-xs sm:text-[13px] font-medium backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${
                              isSelected
                                ? item.capsuleActiveClass
                                : `border-slate-700/80 bg-slate-900/75 text-slate-200 ${item.capsuleHoverClass}`
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 transition-transform duration-200 group-hover/cap:scale-125 ${item.dotColor} ${
                                isSelected ? 'scale-125 ring-2 ring-white/40 animate-pulse' : ''
                              }`}
                            />
                            <span>{bullet.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {activeItemBullet && (
                      <p
                        className={`animate-detail-in relative mt-3.5 text-xs sm:text-sm max-w-2xl leading-relaxed ${item.detailToneClass}`}
                      >
                        {activeItemBullet.description}
                      </p>
                    )}
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 3. EVERYTHING YOU NEED ON ONE FOCUSED BOARD — Timeline Rail Left + Display Showcase Right */}
        <section className="space-y-10 pb-8">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left">
              <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-[-0.025em] text-white">
                Everything You Need on One Focused Board
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                Select any capability along the timeline to inspect how MindLinks.ai supports your workflow.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start overflow-x-clip">
            {/* Left Column: Vertical Circle-Rail Timeline Navigation */}
            <ScrollReveal variant="slide-left" delayMs={40} className="lg:col-span-5 text-left">
              <div className="relative py-2">
                {/* Continuous background rail line connecting timeline nodes */}
                <div
                  aria-hidden="true"
                  className="absolute left-[11px] top-6 bottom-6 w-px bg-slate-800/90"
                />

                <div className="space-y-7">
                  {TIMELINE_FEATURES.map((feat, idx) => {
                    const isActive = idx === activeFeatureIdx;
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => setActiveFeatureIdx(idx)}
                        className="group relative w-full flex items-start gap-5 pl-0 text-left cursor-pointer focus:outline-none"
                      >
                        {/* Circle Marker Centered Along Track */}
                        <span className="relative z-10 w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                          {isActive ? (
                            <>
                              <span
                                className={`w-5 h-5 rounded-full ring-1 flex items-center justify-center transition-all duration-300 ${feat.dotHalo}`}
                              >
                                <span
                                  className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${feat.dotGradient}`}
                                />
                              </span>
                              {idx < TIMELINE_FEATURES.length - 1 && (
                                <span
                                  className={`absolute top-6 left-1/2 -translate-x-1/2 w-px h-8 bg-gradient-to-b ${feat.railLineColor} to-transparent`}
                                />
                              )}
                            </>
                          ) : (
                            <span className="w-3 h-3 rounded-full border border-slate-600 bg-[#060913] group-hover:border-slate-400 transition-colors" />
                          )}
                        </span>

                        {/* Step Label & Title */}
                        <span className="space-y-1 transition-all duration-200">
                          <span
                            className={`block font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
                              isActive
                                ? feat.codeColor
                                : 'text-slate-600 group-hover:text-slate-400'
                            }`}
                          >
                            {feat.code}
                          </span>
                          <span
                            className={`block font-display text-base sm:text-lg font-bold tracking-[-0.015em] transition-colors ${
                              isActive
                                ? 'text-white'
                                : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          >
                            {feat.title}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>

            {/* Right Column: Large Gradient Display Showcase Panel */}
            <ScrollReveal variant="slide-right" delayMs={150} className="lg:col-span-7 text-left">
              <div
                key={activeFeature.id}
                className="relative overflow-hidden border border-slate-800/85 bg-[#080d1a]/80 backdrop-blur-xl p-8 sm:p-12 lg:p-14 animate-detail-in shadow-2xl shadow-black/45"
              >
                {/* Ambient Corner Radial Glows matching active capability */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-20 -left-16 w-72 h-72 rounded-full blur-[95px] ${activeFeature.glowTopClass}`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full blur-[100px] ${activeFeature.glowBottomClass}`}
                />

                <div className="relative z-10">
                  <div
                    className={`font-display text-4xl sm:text-5xl lg:text-[3.85rem] font-bold uppercase tracking-[-0.03em] leading-[1.02] text-transparent bg-clip-text bg-gradient-to-br ${activeFeature.displayGradient}`}
                  >
                    {activeFeature.displayLine1}
                    <br />
                    {activeFeature.displayLine2}
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.02em] mt-6">
                    {activeFeature.title}
                  </h3>

                  <p className="text-sm sm:text-base text-slate-300 leading-[1.7] mt-3 max-w-xl">
                    {activeFeature.lead}
                  </p>

                  <div className="border-t border-slate-800/85 mt-8 pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {activeFeature.details.map((d) => (
                      <div key={d.label} className="space-y-1">
                        <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500">
                          {d.label}
                        </span>
                        <span className="block text-xs sm:text-[13px] font-semibold text-slate-200">
                          {d.value}
                        </span>
                      </div>
                    ))}
                  </div>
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
