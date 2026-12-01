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
  animated = false,
  isListening = false,
}) => {
  return (
    <div className={`relative flex items-center gap-3 select-none ${className}`}>
      {/* 
        Official MindLinks.ai Emblem:
        When animated=false (e.g. Header / Left-side Logo): 100% Static, crisp & clean.
        When animated=true (Middle screen Canvas Logo): Equalizer soundbars + neural beams + sheen sweep.
        No breathing or scale floating effects applied anywhere.
      */}
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        {/* Primary Squircle Emblem Container (Stable, No breathing/floating scale) */}
        <div className="relative w-full h-full rounded-[22%] overflow-hidden shadow-lg shadow-indigo-950/40 border border-indigo-400/20 flex items-center justify-center bg-[#2b2878]">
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
                <feGaussianBlur stdDeviation="14" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>

              {/* White node glow filter */}
              <filter id="ml-white-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Squircle Background Base */}
            <rect width="1024" height="1024" rx="224" fill="url(#ml-bg-grad)" />

            {/* 1. Left Soundwave / Audio Equalizer Bars */}
            {/* Bar 1 (Left: x=156, width=44, rx=22, y=452, h=119, center=511.5) */}
            <g
              className={animated ? 'animate-logo-bar-1' : ''}
              style={{ transformOrigin: '178px 511.5px' }}
            >
              <rect x="156" y="452" width="44" height="119" rx="22" fill="url(#ml-bar-grad)" />
            </g>

            {/* Bar 2 (Middle: x=236, width=44, rx=22, y=372, h=279, center=511.5) */}
            <g
              className={animated ? 'animate-logo-bar-2' : ''}
              style={{ transformOrigin: '258px 511.5px' }}
            >
              <rect x="236" y="372" width="44" height="279" rx="22" fill="url(#ml-bar-grad)" />
            </g>

            {/* Bar 3 (Right: x=316, width=44, rx=22, y=432, h=159, center=511.5) */}
            <g
              className={animated ? 'animate-logo-bar-3' : ''}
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

            {/* Animated Neural Energy Beams travelling along branches (middle screen logo only) */}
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

            {/* 3. Central White Concept Node (Stable, No breathing scale) */}
            <circle
              cx="487"
              cy="511.5"
              r="43"
              fill="#ffffff"
              filter="url(#ml-white-glow)"
            />

            {/* 4. Idea Concept Nodes (Stable, No breathing scale) */}
            {/* Upper Turquoise Node */}
            <circle
              cx="787"
              cy="327"
              r="47"
              fill="#5eead4"
              filter="url(#ml-turq-glow)"
            />
            {/* Lower Turquoise Node */}
            <circle
              cx="787"
              cy="695"
              r="47"
              fill="#5eead4"
              filter="url(#ml-turq-glow)"
            />
          </svg>

          {/* Elegant Gloss Sheen sweep passing diagonally across badge (middle screen logo only) */}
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
            <span className="font-handwriting text-xl font-bold tracking-wide text-white leading-none whitespace-nowrap">
              MindLinks<span className="text-cyan-400">.ai</span>
            </span>
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider text-white shadow-sm ${
              isListening
                ? 'bg-gradient-to-r from-red-500 to-rose-500'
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
