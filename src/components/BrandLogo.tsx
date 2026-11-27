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
    <div className={`relative flex items-center gap-3 select-none ${className}`}>
      {/* 
        Decent, GIF-like vector emblem:
        Microphone (Speech) emitting gentle looping sound waves into a clean branching diagram.
      */}
      <div
        className={`relative flex items-center justify-center shrink-0 rounded-2xl transition-transform duration-300 ${
          animated ? 'animate-gif-logo' : 'hover:scale-105'
        }`}
        style={{ width: size, height: size }}
      >
        {/* Subtle, soft ambient glow (clean & tasteful, non-intrusive) */}
        {animated && (
          <div className="absolute -inset-1 rounded-2xl bg-cyan-500/20 blur-md pointer-events-none opacity-60" />
        )}

        {/* Primary Emblem Container */}
        <div className="relative w-full h-full rounded-2xl p-[1.5px] bg-gradient-to-tr from-cyan-400 via-indigo-500 to-emerald-400 shadow-lg shadow-indigo-500/20 z-10 overflow-hidden">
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
              </defs>

              {/* 1. MICROPHONE (Speech) */}
              <g>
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
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M 12 34 L 12 44 M 6 44 L 18 44"
                stroke="#38bdf8"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {/* 2. GIF-LIKE GENTLE SOUNDWAVES */}
              <path
                d="M 24 19 C 27.5 22.5, 27.5 27.5, 24 31"
                stroke="#818cf8"
                strokeWidth="2.5"
                strokeLinecap="round"
                className={animated ? 'animate-gif-wave-1' : ''}
              />
              <path
                d="M 28 15 C 33 20, 33 30, 28 35"
                stroke="#a5b4fc"
                strokeWidth="2.2"
                strokeLinecap="round"
                className={animated ? 'animate-gif-wave-2' : ''}
              />

              {/* Subtle connector link */}
              <path
                d="M 24 25 L 34 25"
                stroke="#38bdf8"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.85"
              />

              {/* 3. BRANCHING CONCEPT NODES */}
              {/* Connecting lines */}
              <path
                d="M 44 21 L 52 14"
                stroke="#c084fc"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M 44 29 L 52 36"
                stroke="#34d399"
                strokeWidth="2.2"
                strokeLinecap="round"
              />

              {/* Root Node */}
              <circle
                cx="39"
                cy="25"
                r="6"
                fill="url(#tf-root-grad)"
                stroke="#e0e7ff"
                strokeWidth="1.5"
              />

              {/* Child Node A (Upper) */}
              <rect
                x="48"
                y="9"
                width="10"
                height="10"
                rx="3"
                fill="url(#tf-upper-grad)"
                stroke="#f3e8ff"
                strokeWidth="1.2"
              />

              {/* Child Node B (Lower) */}
              <rect
                x="48"
                y="31"
                width="10"
                height="10"
                rx="3"
                fill="url(#tf-lower-grad)"
                stroke="#ecfdf5"
                strokeWidth="1.2"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Brand Typography */}
      {withText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-black tracking-tight text-white leading-none">
              Talk<span className="text-cyan-400">Frame</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-sm">
              LIVE
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-medium tracking-wide">
            Voice to Concept Framework
          </span>
        </div>
      )}
    </div>
  );
};
