import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
  withText?: boolean;
  animated?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 50,
  className = '',
  withText = true,
  animated = false,
}) => {
  return (
    <div className={`relative flex items-center gap-3.5 select-none ${className}`}>
      {/* 
        Self-Explanatory Brand Emblem:
        Microphone (Speech) emitting sound waves that transform into 
        a branching Concept Framework (Root Node -> Child Nodes).
      */}
      <div
        className={`relative flex items-center justify-center shrink-0 rounded-2xl transition-transform duration-300 ${
          animated ? 'animate-float-levitate' : 'hover:scale-105'
        }`}
        style={{ width: size, height: size }}
      >
        {/* Animated Acoustic Shockwave Rings (Sound radiating into room) */}
        {animated && (
          <>
            {/* Spinning Iridescent Conic Aura */}
            <div
              className="absolute -inset-3 rounded-full opacity-60 blur-md pointer-events-none animate-aura-spin bg-gradient-to-tr from-cyan-500 via-indigo-600 to-emerald-400"
              style={{ zIndex: 0 }}
            />

            {/* Concentric Voice Emission Shockwaves */}
            <div className="absolute inset-0 rounded-2xl border-2 border-cyan-400/80 pointer-events-none animate-acoustic-ripple" />
            <div className="absolute inset-0 rounded-2xl border-2 border-indigo-500/70 pointer-events-none animate-acoustic-ripple-delayed-1" />
            <div className="absolute inset-0 rounded-2xl border-2 border-emerald-400/60 pointer-events-none animate-acoustic-ripple-delayed-2" />
          </>
        )}

        {/* Primary Emblem Container */}
        <div
          className="relative w-full h-full rounded-2xl p-[2px] bg-gradient-to-tr from-cyan-400 via-indigo-500 to-emerald-400 shadow-2xl shadow-indigo-500/40 z-10 overflow-hidden"
        >
          <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center overflow-hidden p-1 relative">
            <svg
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full"
            >
              <defs>
                <linearGradient id="tf-mic-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
                <linearGradient id="tf-root-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#818cf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
                <linearGradient id="tf-upper-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#9333ea" />
                </linearGradient>
                <linearGradient id="tf-lower-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>

                {/* Filter for glowing node crystals */}
                <filter id="tf-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="1.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* 1. BOLD MICROPHONE (Speech / Talk) */}
              <g className={animated ? 'animate-pulse' : ''}>
                {/* Capsule body */}
                <rect
                  x="6"
                  y="14"
                  width="12"
                  height="20"
                  rx="6"
                  fill="url(#tf-mic-grad)"
                  stroke="#e0f2fe"
                  strokeWidth="1.2"
                />
                {/* Grille lines */}
                <path
                  d="M 9 21 L 15 21 M 9 26 L 15 26"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              </g>

              {/* Mic cradle & stand */}
              <path
                d="M 3 25 C 3 35, 21 35, 21 25"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M 12 34 L 12 44 M 6 44 L 18 44"
                stroke="#38bdf8"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* 2. DYNAMIC VOICE SOUNDWAVE RIPPLES */}
              <path
                d="M 24 19 C 27.5 22.5, 27.5 27.5, 24 31"
                stroke="#818cf8"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity={animated ? '1' : '0.85'}
              />
              <path
                d="M 28 15 C 33 20, 33 30, 28 35"
                stroke="#a5b4fc"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity={animated ? '0.9' : '0.75'}
              />

              {/* Traveling Energy Beam from Speech to Diagram */}
              <path
                d="M 24 25 L 34 25"
                stroke="#38bdf8"
                strokeWidth="2.8"
                strokeLinecap="round"
                className={animated ? 'animate-energy-beam' : ''}
                strokeDasharray="4 2"
              />

              {/* 3. BRANCHING CONCEPT FRAMEWORK (Nodes & Tree) */}
              {/* Branch connecting lines */}
              <path
                d="M 44 21 L 52 14"
                stroke="#c084fc"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M 44 29 L 52 36"
                stroke="#34d399"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Central Root Concept Node */}
              <rect
                x="34"
                y="19"
                width="12"
                height="12"
                rx="3.5"
                fill="url(#tf-root-grad)"
                stroke="#ffffff"
                strokeWidth="1.8"
                filter={animated ? 'url(#tf-glow)' : undefined}
              />
              <circle cx="40" cy="25" r="2.2" fill="#ffffff" />

              {/* Upper Child Node Box */}
              <rect
                x="49"
                y="8"
                width="11"
                height="11"
                rx="3"
                fill="url(#tf-upper-grad)"
                stroke="#ffffff"
                strokeWidth="1.6"
                filter={animated ? 'url(#tf-glow)' : undefined}
              />
              <circle cx="54.5" cy="13.5" r="1.8" fill="#ffffff" />

              {/* Lower Child Node Box */}
              <rect
                x="49"
                y="31"
                width="11"
                height="11"
                rx="3"
                fill="url(#tf-lower-grad)"
                stroke="#ffffff"
                strokeWidth="1.6"
                filter={animated ? 'url(#tf-glow)' : undefined}
              />
              <circle cx="54.5" cy="36.5" r="1.8" fill="#ffffff" />
            </svg>
          </div>
        </div>
      </div>

      {withText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-lg font-black tracking-tight text-white font-sans bg-clip-text text-transparent bg-gradient-to-r from-white via-cyan-100 to-slate-200">
              TalkFrame
            </span>
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-gradient-to-r from-cyan-500/25 to-blue-500/25 text-cyan-300 border border-cyan-500/40 tracking-wider uppercase">
              Live
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-semibold tracking-wide">
            Voice to Concept Framework
          </span>
        </div>
      )}
    </div>
  );
};
