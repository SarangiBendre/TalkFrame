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
  label: string;
  accentBorder: string;
  accentDot: string;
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
    label: 'Live Lectures',
    accentBorder: 'border-cyan-500/35 hover:border-cyan-400/60',
    accentDot: 'text-cyan-300',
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
    label: 'Brainstorming',
    accentBorder: 'border-indigo-500/35 hover:border-indigo-400/60',
    accentDot: 'text-indigo-300',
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
    label: 'Study & Review',
    accentBorder: 'border-emerald-500/35 hover:border-emerald-400/60',
    accentDot: 'text-emerald-300',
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

interface FeatureRow {
  id: string;
  label: string;
  shortHint: string;
  accentGlow: string;
  badgeColor: string;
  icon: React.ReactNode;
  headline: string;
  description: string;
  highlights: string[];
  leftVariant: RevealVariant;
  rightVariant: RevealVariant;
}

const FEATURE_ROWS: FeatureRow[] = [
  {
    id: 'voice',
    label: 'Natural Speech Capture',
    shortHint: 'Adaptive pause detection for uninterrupted explaining',
    accentGlow: 'hover:shadow-[0_0_32px_-8px_rgba(34,211,238,0.3)] border-cyan-500/30',
    badgeColor: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
    icon: <Volume2 className="w-5 h-5 text-cyan-400" />,
    headline: 'Speak naturally without interrupting your train of thought',
    description:
      'Adaptive pause detection listens calmly as you speak, grouping related phrases on natural pauses and weaving visual connections in real time. Need to step aside or answer a question? Pause anytime and resume right where you left off.',
    highlights: [
      'Tunable pause sensitivity from 350ms to 1200ms',
      'Multi-language voice recognition built directly into the browser',
      'Live transcript feed synchronized cleanly beside your workspace',
    ],
    leftVariant: 'spring-left',
    rightVariant: 'spring-right',
  },
  {
    id: 'canvas',
    label: 'Interactive Workspace',
    shortHint: 'Freeform layout, inline edits, and tailored grid styles',
    accentGlow: 'hover:shadow-[0_0_32px_-8px_rgba(129,140,248,0.3)] border-indigo-500/30',
    badgeColor: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30',
    icon: <PenLine className="w-5 h-5 text-indigo-400" />,
    headline: 'Shape, refine, and organize every concept effortlessly',
    description:
      'Never feel boxed into rigid templates. Drag any node freely, edit titles inline, branch out custom child ideas, switch dot or grid textures, and zoom smoothly to inspect every link with precision.',
    highlights: [
      'Smooth drag repositioning with auto-updating relational curves',
      'Switchable dotted, blueprint grid, and clean dark or light boards',
      'Instant inline creation for voice-free manual mapping',
    ],
    leftVariant: 'focus-left',
    rightVariant: 'focus-right',
  },
  {
    id: 'assistant',
    label: 'AI Teaching Assistant',
    shortHint: 'Condense notes and outlines onto your visual board',
    accentGlow: 'hover:shadow-[0_0_32px_-8px_rgba(52,211,153,0.3)] border-emerald-500/30',
    badgeColor: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
    headline: 'Distill lesson outlines and paragraphs in seconds',
    description:
      'Preparing a talk or condensing reading notes? Open the built-in Teaching Assistant to turn structured paragraphs into visual concept webs and browse proven phrasing patterns for clearer explanations.',
    highlights: [
      'One-click paragraph synthesis directly onto your active board',
      'Guided phrasing patterns designed for clearer explanations',
      'Helpful workflow cues adapted to your current session state',
    ],
    leftVariant: 'diagonal-left',
    rightVariant: 'diagonal-right',
  },
  {
    id: 'export',
    label: 'History & Clean Exports',
    shortHint: 'Restore previous sessions or share presentation graphics',
    accentGlow: 'hover:shadow-[0_0_32px_-8px_rgba(56,189,248,0.3)] border-sky-500/30',
    badgeColor: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
    icon: <Sliders className="w-5 h-5 text-sky-400" />,
    headline: 'Save sessions and share crisp diagrams anywhere',
    description:
      'Archive important sessions to your personal History and reload any board later with its exact layout preserved. Export print-ready PNGs, crisp vector SVGs for slides, or clean Markdown study outlines.',
    highlights: [
      'One-click session restore from your personal board history',
      'Crisp PNG, scalable vector SVG, JSON, and Markdown exports',
      'Full undo support with safe confirmation before clearing boards',
    ],
    leftVariant: 'scale-left',
    rightVariant: 'scale-right',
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

        {/* 2. SCENARIO SHOWCASE — Feature on Left (from Left), Description on Right (from Right), Varied Motion */}
        <section className="space-y-10">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Built for Real Conversations &amp; Thinking
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                See how MindLinks.ai adapts naturally across everyday teaching, collaborative brainstorming, and focused study review.
              </p>
            </div>
          </ScrollReveal>

          <div className="space-y-6">
            {USE_CASES.map((uc) => (
              <div
                key={uc.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch overflow-x-clip"
              >
                {/* Left Column: Scenario Feature / Spoken Moment (Slides in from Left) */}
                <ScrollReveal variant={uc.leftVariant} delayMs={40} className="lg:col-span-5 flex">
                  <div
                    className={`w-full rounded-3xl bg-slate-900/85 backdrop-blur-md border ${uc.accentBorder} p-6 sm:p-7 flex flex-col justify-between space-y-5 shadow-lg shadow-black/35 transition-colors duration-300 text-left`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-sm sm:text-base font-black text-white">
                        <span className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                          {uc.icon}
                        </span>
                        <span>{uc.label}</span>
                      </span>
                      <span className={`text-[11px] font-semibold ${uc.accentDot}`}>
                        Spoken Moment
                      </span>
                    </div>

                    <blockquote className="text-sm text-slate-200 leading-relaxed font-medium border-l-2 border-cyan-400/75 pl-4">
                      {uc.spokenInput}
                    </blockquote>
                  </div>
                </ScrollReveal>

                {/* Right Column: Scenario Description & Takeaways (Slides in from Right) */}
                <ScrollReveal variant={uc.rightVariant} delayMs={150} className="lg:col-span-7 flex">
                  <div className="w-full rounded-3xl bg-slate-900/75 backdrop-blur-md border border-slate-800/90 hover:border-slate-700/90 p-6 sm:p-8 flex flex-col justify-between space-y-4 shadow-lg shadow-black/35 transition-colors duration-300 text-left">
                    <div className="space-y-2.5">
                      <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                        {uc.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {uc.summary}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      {uc.takeaways.map((item) => (
                        <div
                          key={item}
                          className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-200"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            ))}
          </div>
        </section>

        {/* 3. CORE PLATFORM FEATURES — Feature on Left (from Left), Description on Right (from Right), Distinct Animations */}
        <section className="space-y-10 pb-8">
          <ScrollReveal variant="rise" delayMs={40}>
            <div className="space-y-2 text-left">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Everything You Need on One Focused Board
              </h2>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                Every core capability works together quietly so you can focus purely on explaining ideas clearly.
              </p>
            </div>
          </ScrollReveal>

          <div className="space-y-6">
            {FEATURE_ROWS.map((feature) => (
              <div
                key={feature.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch overflow-x-clip"
              >
                {/* Left Column: Feature Highlight Card (Enters from Left with row-specific animation) */}
                <ScrollReveal
                  variant={feature.leftVariant}
                  delayMs={40}
                  className="lg:col-span-5 flex"
                >
                  <div
                    className={`w-full rounded-3xl bg-slate-900/90 backdrop-blur-md border p-6 sm:p-8 flex flex-col justify-between space-y-5 shadow-lg shadow-black/40 transition-all duration-300 text-left ${feature.accentGlow}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                        {feature.icon}
                      </span>
                      <div className="space-y-1">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wide uppercase ${feature.badgeColor}`}
                        >
                          Core Capability
                        </span>
                        <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                          {feature.label}
                        </h3>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                      {feature.shortHint}
                    </p>
                  </div>
                </ScrollReveal>

                {/* Right Column: Detailed Feature Description & Key Points (Enters from Right with paired distinct animation) */}
                <ScrollReveal
                  variant={feature.rightVariant}
                  delayMs={170}
                  className="lg:col-span-7 flex"
                >
                  <div className="w-full rounded-3xl bg-slate-900/80 backdrop-blur-md border border-slate-800/90 hover:border-slate-700/90 p-6 sm:p-8 flex flex-col justify-between space-y-5 shadow-lg shadow-black/35 transition-colors duration-300 text-left">
                    <div className="space-y-3">
                      <h4 className="text-lg sm:text-xl font-black text-white leading-snug tracking-tight">
                        {feature.headline}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-4 border-t border-slate-800/90">
                      {feature.highlights.map((h) => (
                        <div
                          key={h}
                          className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-200"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 mt-1.5 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            ))}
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
