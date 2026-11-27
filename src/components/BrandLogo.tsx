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
        Official MindLinks.ai Emblem:
        Voice soundwaves bridging into conceptual idea nodes.
      */}
      <div
        className={`relative flex items-center justify-center shrink-0 transition-transform duration-300 ${
          animated ? 'animate-gif-logo' : 'hover:scale-105'
        }`}
        style={{ width: size, height: size }}
      >
        {/* Subtle, soft ambient glow */}
        {animated && (
          <div className="absolute -inset-1 rounded-2xl bg-indigo-500/30 blur-md pointer-events-none opacity-60" />
        )}

        {/* Primary Emblem Container */}
        <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-lg shadow-indigo-950/40 border border-indigo-500/30 flex items-center justify-center bg-[#18194a]">
          <img
            src="/logo.png"
            alt="MindLinks.ai"
            className="w-full h-full object-cover select-none"
            draggable={false}
          />
        </div>
      </div>

      {/* Brand Typography */}
      {withText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-black tracking-tight text-white leading-none">
              MindLinks<span className="text-cyan-400">.ai</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-sm">
              LIVE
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
