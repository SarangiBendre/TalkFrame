import React, { useState } from 'react';
import { BrandLogo } from './BrandLogo';

export const NeuralSphere3D: React.FC = () => {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 8, ry: -10 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((8 - y * 24).toFixed(2)),
      ry: Number((-10 + x * 28).toFixed(2)),
    });
  };

  return (
    <div
      className="relative w-full h-[360px] sm:h-[400px] flex items-center justify-center perspective-stage select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 8, ry: -10 })}
    >
      {/* Tasteful Deep Ambient Aura Behind 3D Sphere */}
      <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-cyan-500/20 via-indigo-500/20 to-emerald-500/15 blur-3xl pointer-events-none" />

      {/* 3D Interactive Orbital Stage */}
      <div
        className="relative w-[300px] h-[300px] sm:w-[340px] sm:h-[340px] preserve-3d transition-transform duration-200 ease-out flex items-center justify-center"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Outer Orbit Ring 1 (Cyan) */}
        <div
          className="absolute w-[290px] h-[290px] sm:w-[320px] sm:h-[320px] rounded-full border border-cyan-400/35 shadow-[0_0_20px_rgba(34,211,238,0.18)] preserve-3d"
          style={{ transform: 'rotateX(70deg) rotateY(-14deg)' }}
        >
          <div className="w-full h-full relative animate-orbit-slow preserve-3d">
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-[0_0_16px_4px_rgba(34,211,238,0.8)]" />
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_12px_2px_rgba(56,189,248,0.75)]" />
          </div>
        </div>

        {/* Mid Orbit Ring 2 (Indigo) */}
        <div
          className="absolute w-[245px] h-[245px] sm:w-[270px] sm:h-[270px] rounded-full border border-indigo-400/40 shadow-[0_0_20px_rgba(129,140,248,0.2)] preserve-3d"
          style={{ transform: 'rotateX(52deg) rotateY(44deg)' }}
        >
          <div className="w-full h-full relative animate-orbit-reverse preserve-3d">
            <span className="absolute top-1/2 -left-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-indigo-300 shadow-[0_0_16px_4px_rgba(129,140,248,0.85)]" />
            <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-violet-400 shadow-[0_0_12px_2px_rgba(167,139,250,0.75)]" />
          </div>
        </div>

        {/* Inner Orbit Ring 3 (Emerald) */}
        <div
          className="absolute w-[200px] h-[200px] sm:w-[220px] sm:h-[220px] rounded-full border border-emerald-400/35 shadow-[0_0_18px_rgba(52,211,153,0.18)] preserve-3d"
          style={{ transform: 'rotateX(-58deg) rotateY(22deg)' }}
        >
          <div className="w-full h-full relative animate-orbit-medium preserve-3d">
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-emerald-300 shadow-[0_0_16px_3px_rgba(52,211,153,0.85)]" />
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-teal-300 shadow-[0_0_12px_2px_rgba(94,234,212,0.75)]" />
          </div>
        </div>

        {/* Soft Expanding Acoustic Wave Pulses Around Center Core */}
        <div
          className="absolute w-32 h-32 rounded-full border border-cyan-400/25 animate-ping pointer-events-none"
          style={{ animationDuration: '3.2s', transform: 'translateZ(15px)' }}
        />

        {/* Central Elevated MindLinks.ai Glass Core */}
        <div
          className="relative p-4 rounded-3xl bg-slate-950/90 border border-indigo-400/40 shadow-[0_0_45px_-6px_rgba(99,102,241,0.5),0_0_24px_-4px_rgba(34,211,238,0.35)] backdrop-blur-xl flex flex-col items-center justify-center"
          style={{ transform: 'translateZ(42px)' }}
        >
          <BrandLogo size={72} withText={false} animated={true} />
        </div>

        {/* Floating Sculptural Acoustic Bars Below Core in Foreground Depth */}
        <div
          className="absolute -bottom-2 flex items-end gap-1.5 px-4 py-2 rounded-full bg-slate-950/80 border border-slate-700/70 shadow-[0_0_24px_-4px_rgba(56,189,248,0.35)] backdrop-blur-md"
          style={{ transform: 'translateZ(64px)' }}
        >
          <span className="w-1.5 h-2.5 rounded-full bg-cyan-400/90 animate-neural-dot-1" />
          <span className="w-1.5 h-5 rounded-full bg-indigo-400/90 animate-neural-dot-2" />
          <span className="w-1.5 h-3.5 rounded-full bg-emerald-400/90 animate-neural-dot-3" />
          <span className="w-1.5 h-6 rounded-full bg-cyan-300/90 animate-neural-dot-1" />
          <span className="w-1.5 h-3 rounded-full bg-indigo-300/90 animate-neural-dot-2" />
        </div>
      </div>
    </div>
  );
};
