import React, { useState } from 'react';
import {
  Mic,
  BrainCircuit,
  GitBranch,
  Layers,
  PenLine,
  Download,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export const MirrorCube3D: React.FC = () => {
  const [pointerTilt, setPointerTilt] = useState<{ rx: number; ry: number } | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setPointerTilt({
      rx: Number((-18 - y * 34).toFixed(1)),
      ry: Number((28 + x * 65).toFixed(1)),
    });
  };

  const handleMouseLeave = () => {
    setPointerTilt(null);
  };

  const faceBaseClass =
    'absolute inset-0 rounded-2xl border border-white/25 bg-gradient-to-br from-slate-800/85 via-slate-900/92 to-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center select-none overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]';

  const specularOverlay = (
    <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.08] to-white/[0.02]" />
  );

  return (
    <div
      className="relative w-full h-[340px] sm:h-[380px] flex flex-col items-center justify-center perspective-stage cursor-grab active:cursor-grabbing"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* 3D Mirror Cube Container */}
      <div
        className={`relative w-[200px] h-[200px] sm:w-[220px] sm:h-[220px] preserve-3d transition-transform duration-300 ease-out ${
          pointerTilt ? '' : 'animate-mirror-cube'
        }`}
        style={
          pointerTilt
            ? { transform: `rotateX(${pointerTilt.rx}deg) rotateY(${pointerTilt.ry}deg)` }
            : undefined
        }
      >
        {/* Front Face: MindLinks.ai Emblem */}
        <div
          className={faceBaseClass}
          style={{ transform: 'rotateY(0deg) translateZ(110px)' }}
        >
          {specularOverlay}
          <BrandLogo size={58} withText={false} animated={false} />
          <div className="mt-3 text-xs font-bold tracking-wide text-white">Voice to Visual</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Live Concept Mapping</div>
        </div>

        {/* Back Face: AI Synthesis */}
        <div
          className={faceBaseClass}
          style={{ transform: 'rotateY(180deg) translateZ(110px)' }}
        >
          {specularOverlay}
          <div className="w-12 h-12 rounded-2xl bg-slate-800/90 border border-white/15 flex items-center justify-center text-cyan-300">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div className="mt-3 text-xs font-bold tracking-wide text-white">Smart Synthesis</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Structured Thinking</div>
        </div>

        {/* Right Face: Mindmaps */}
        <div
          className={faceBaseClass}
          style={{ transform: 'rotateY(90deg) translateZ(110px)' }}
        >
          {specularOverlay}
          <div className="w-12 h-12 rounded-2xl bg-slate-800/90 border border-white/15 flex items-center justify-center text-indigo-300">
            <GitBranch className="w-6 h-6" />
          </div>
          <div className="mt-3 text-xs font-bold tracking-wide text-white">Branching Trees</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Instant Connections</div>
        </div>

        {/* Left Face: Pipelines */}
        <div
          className={faceBaseClass}
          style={{ transform: 'rotateY(-90deg) translateZ(110px)' }}
        >
          {specularOverlay}
          <div className="w-12 h-12 rounded-2xl bg-slate-800/90 border border-white/15 flex items-center justify-center text-emerald-300">
            <Layers className="w-6 h-6" />
          </div>
          <div className="mt-3 text-xs font-bold tracking-wide text-white">Flow Pipelines</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Step-by-Step Clarity</div>
        </div>

        {/* Top Face: Write & Drag */}
        <div
          className={faceBaseClass}
          style={{ transform: 'rotateX(90deg) translateZ(110px)' }}
        >
          {specularOverlay}
          <div className="w-12 h-12 rounded-2xl bg-slate-800/90 border border-white/15 flex items-center justify-center text-sky-300">
            <PenLine className="w-6 h-6" />
          </div>
          <div className="mt-3 text-xs font-bold tracking-wide text-white">Write &amp; Arrange</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Direct Canvas Control</div>
        </div>

        {/* Bottom Face: Capture & Export */}
        <div
          className={faceBaseClass}
          style={{ transform: 'rotateX(-90deg) translateZ(110px)' }}
        >
          {specularOverlay}
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-slate-800/90 border border-white/15 flex items-center justify-center text-slate-200">
              <Mic className="w-5 h-5" />
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-800/90 border border-white/15 flex items-center justify-center text-slate-200">
              <Download className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-xs font-bold tracking-wide text-white">Capture &amp; Export</div>
          <div className="text-[10px] text-slate-400 mt-0.5">PNG, SVG &amp; Notes</div>
        </div>
      </div>

      {/* Subtle Crisp Architectural Shadow Plane Underneath */}
      <div className="mt-10 w-44 h-4 rounded-full bg-black/70 blur-sm border border-white/5 pointer-events-none" />
      <span className="mt-2 text-[11px] text-slate-500 font-medium tracking-wide pointer-events-none">
        Move cursor to inspect 3D Mirror Cube
      </span>
    </div>
  );
};
