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
  const isLarge = size >= 48;
  const titleSizeClass = isLarge ? 'text-[28px] sm:text-[31px]' : 'text-[24px] sm:text-[26px]';
  const taglineSizeClass = isLarge ? 'text-[11px]' : 'text-[10.5px]';

  return (
    <div className={`relative flex items-center gap-3 select-none ${className}`}>
      {/* 
        Official MindLinks.ai Emblem:
        Crisp, clean squircle badge without muddy glow filters.
      */}
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <div className="relative w-full h-full rounded-[22%] overflow-hidden shadow-md shadow-black/40 border border-indigo-400/25 flex items-center justify-center bg-[#2b2878]">
          <svg
            viewBox="0 0 1024 1024"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="ml-bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2b2878" />
                <stop offset="100%" stopColor="#232168" />
              </linearGradient>

              <linearGradient id="ml-bar-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#c4cffd" />
                <stop offset="100%" stopColor="#838ef8" />
              </linearGradient>
            </defs>

            {/* Squircle Background Base */}
            <rect width="1024" height="1024" rx="224" fill="url(#ml-bg-grad)" />

            {/* 1. Left Soundwave Bars */}
            <g
              className={animated ? 'animate-logo-bar-1' : ''}
              style={{ transformOrigin: '178px 511.5px' }}
            >
              <rect x="156" y="452" width="44" height="119" rx="22" fill="url(#ml-bar-grad)" />
            </g>

            <g
              className={animated ? 'animate-logo-bar-2' : ''}
              style={{ transformOrigin: '258px 511.5px' }}
            >
              <rect x="236" y="372" width="44" height="279" rx="22" fill="url(#ml-bar-grad)" />
            </g>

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

            {/* 2. Branching Arms */}
            <path
              d="M 487 511.5 C 570 511.5, 630 327, 787 327"
              fill="none"
              stroke="#c7d2fe"
              strokeWidth="20"
              strokeLinecap="round"
            />
            <path
              d="M 487 511.5 C 570 511.5, 630 695, 787 695"
              fill="none"
              stroke="#c7d2fe"
              strokeWidth="20"
              strokeLinecap="round"
            />

            {/* Animated traveling beams (middle screen logo only) */}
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

            {/* 3. Central White Node (Crisp, no glow filter) */}
            <circle cx="487" cy="511.5" r="43" fill="#ffffff" />

            {/* 4. Idea Concept Nodes (Crisp, no glow filter) */}
            <circle cx="787" cy="327" r="47" fill="#5eead4" />
            <circle cx="787" cy="695" r="47" fill="#5eead4" />
          </svg>
        </div>
      </div>

      {/* Brand Typography (Scaled cleanly for Header & Landing Page) */}
      {withText && (
        <div className="flex flex-col justify-center">
          <span
            className={`font-handwriting ${titleSizeClass} font-bold tracking-wide text-white leading-none whitespace-nowrap`}
          >
            MindLinks<span className="text-cyan-400">.ai</span>
          </span>
          <span className={`${taglineSizeClass} text-slate-400 font-medium tracking-wide mt-1`}>
            Connect Ideas
          </span>
        </div>
      )}
    </div>
  );
};
