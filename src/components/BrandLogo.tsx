import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
  withText?: boolean;
  animated?: boolean;
  isListening?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 50,
  className = '',
  withText = true,
  animated = true,
  isListening = false,
}) => {
  return (
    <div className={`relative flex items-center gap-3 select-none ${className}`}>
      {/* 
        Official MindLinks.ai Animated Emblem:
        Voice soundwaves bridging into conceptual idea nodes.
        GIF-style continuous organic animations with live speech reactivity.
      */}
      <div
        className={`relative flex items-center justify-center shrink-0 transition-transform duration-300 ${
          animated ? 'animate-logo-float' : 'hover:scale-105'
        }`}
        style={{ width: size, height: size }}
      >
        {/* Acoustic ripple soundwaves echoing from behind squircle */}
        {animated && (
          <>
            <div
              className={`absolute -inset-1.5 rounded-[28%] border pointer-events-none transition-all duration-500 ${
                isListening
                  ? 'border-cyan-400/50 bg-cyan-500/10 animate-logo-ripple'
                  : 'border-indigo-400/30 bg-indigo-500/10 animate-logo-ripple'
              }`}
            />
            <div
              className={`absolute -inset-1.5 rounded-[28%] border pointer-events-none transition-all duration-500 ${
                isListening
                  ? 'border-teal-400/40 animate-logo-ripple-delayed'
                  : 'border-indigo-400/20 animate-logo-ripple-delayed'
              }`}
            />
            {/* Ambient colored backdrop aura */}
            <div
              className={`absolute -inset-2 rounded-2xl pointer-events-none blur-lg transition-opacity duration-500 ${
                isListening
                  ? 'bg-gradient-to-tr from-cyan-500/40 via-teal-400/30 to-indigo-500/40 opacity-90 animate-pulse'
                  : 'bg-indigo-600/25 opacity-60'
              }`}
            />
          </>
        )}

        {/* Primary Squircle Emblem Container */}
        <div className="relative w-full h-full rounded-[22%] overflow-hidden shadow-lg shadow-indigo-950/50 border border-indigo-400/30 flex items-center justify-center bg-[#2b2878]">
          <svg
            viewBox="0 0 1024 1024"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            <defs>
              {/* Background gradient matching official navy squircle */}
              <linearGradient id="ml-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2b2878" />
                <stop offset="100%" stopColor="#232168" />
              </linearGradient>

              {/* Soundwave bar gradient (periwinkle lavender to indigo) */}
              <linearGradient id="ml-bar-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#c4cffd" />
                <stop offset="100%" stopColor="#838ef8" />
              </linearGradient>

              {/* Turquoise glow filter */}
              <filter id="ml-turq-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="16" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>

              {/* White node glow filter */}
              <filter id="ml-white-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="12" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Squircle Background Base */}
            <rect width="1024" height="1024" rx="224" fill="url(#ml-bg-grad)" />

            {/* 1. Left Soundwave / Audio Equalizer Bars (Oscillating like a live speech equalizer) */}
            {/* Bar 1 (Left: x=156, width=44, rx=22, y=452, h=119, center=511.5) */}
            <g
              className={animated ? (isListening ? 'animate-logo-bar-1-active' : 'animate-logo-bar-1') : ''}
              style={{ transformOrigin: '178px 511.5px' }}
            >
              <rect x="156" y="452" width="44" height="119" rx="22" fill="url(#ml-bar-grad)" />
            </g>

            {/* Bar 2 (Middle: x=236, width=44, rx=22, y=372, h=279, center=511.5) */}
            <g
              className={animated ? (isListening ? 'animate-logo-bar-2-active' : 'animate-logo-bar-2') : ''}
              style={{ transformOrigin: '258px 511.5px' }}
            >
              <rect x="236" y="372" width="44" height="279" rx="22" fill="url(#ml-bar-grad)" />
            </g>

            {/* Bar 3 (Right: x=316, width=44, rx=22, y=432, h=159, center=511.5) */}
            <g
              className={animated ? (isListening ? 'animate-logo-bar-3-active' : 'animate-logo-bar-3') : ''}
              style={{ transformOrigin: '338px 511.5px' }}
            >
              <rect x="316" y="432" width="44" height="159" rx="22" fill="url(#ml-bar-grad)" />
            </g>

            {/* Horizontal connector line from Bar 3 to White Center Node */}
            <path
              d="M 370 511.5 L 487 511.5"
              stroke="#c7d2fe"
              strokeWidth="20"
              strokeLinecap="round"
            />

            {/* 2. Branching Arms (connecting ideas) */}
            {/* Upper Branch to Turquoise Node 1 (787, 327) */}
            <path
              d="M 487 511.5 C 570 511.5, 630 327, 787 327"
              fill="none"
              stroke="#c7d2fe"
              strokeWidth="20"
              strokeLinecap="round"
            />
            {/* Lower Branch to Turquoise Node 2 (787, 695) */}
            <path
              d="M 487 511.5 C 570 511.5, 630 695, 787 695"
              fill="none"
              stroke="#c7d2fe"
              strokeWidth="20"
              strokeLinecap="round"
            />

            {/* Animated Neural Energy Beams travelling along branches */}
            {animated && (
              <>
                <path
                  d="M 487 511.5 C 570 511.5, 630 327, 787 327"
                  fill="none"
                  stroke="#5eead4"
                  strokeWidth="14"
                  strokeLinecap="round"
                  className="animate-logo-energy-upper"
                />
                <path
                  d="M 487 511.5 C 570 511.5, 630 695, 787 695"
                  fill="none"
                  stroke="#5eead4"
                  strokeWidth="14"
                  strokeLinecap="round"
                  className="animate-logo-energy-lower"
                />
              </>
            )}

            {/* 3. Central White Concept Node (487, 511.5, r=43) */}
            <circle
              cx="487"
              cy="511.5"
              r="43"
              fill="#ffffff"
              filter="url(#ml-white-glow)"
              className={animated ? 'animate-logo-center-pulse' : ''}
              style={{ transformOrigin: '487px 511.5px' }}
            />

            {/* 4. Idea Concept Nodes (Turquoise: 787, 327 & 787, 695, r=47) */}
            {/* Upper Turquoise Node */}
            <circle
              cx="787"
              cy="327"
              r="47"
              fill="#5eead4"
              filter="url(#ml-turq-glow)"
              className={animated ? 'animate-logo-turq-upper' : ''}
              style={{ transformOrigin: '787px 327px' }}
            />
            {/* Lower Turquoise Node */}
            <circle
              cx="787"
              cy="695"
              r="47"
              fill="#5eead4"
              filter="url(#ml-turq-glow)"
              className={animated ? 'animate-logo-turq-lower' : ''}
              style={{ transformOrigin: '787px 695px' }}
            />
          </svg>

          {/* Elegant Gloss Sheen sweep passing diagonally across badge */}
          {animated && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[22%]">
              <div className="w-[180%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-20deg] animate-logo-sheen" />
            </div>
          )}
        </div>
      </div>

      {/* Brand Typography */}
      {withText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-black tracking-tight text-white leading-none">
              MindLinks<span className="text-cyan-400">.ai</span>
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider text-white shadow-sm transition-all duration-300 ${
              isListening
                ? 'bg-gradient-to-r from-red-500 to-rose-500 animate-pulse'
                : 'bg-gradient-to-r from-cyan-500 to-indigo-500'
            }`}>
              {isListening ? 'REC' : 'LIVE'}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-medium tracking-wide">
            Connect Ideas
          </span>
        </div>
      )}
    </div>
  );
};
