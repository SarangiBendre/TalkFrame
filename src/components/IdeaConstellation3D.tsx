import React, { useEffect, useState } from 'react';
import { Mic, GitBranch, Layers, Sparkles, BrainCircuit } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const LIVE_THOUGHT_CYCLES = [
  {
    phrase: 'Listening: "Neural networks learn through input, hidden, and output layers..."',
    nodes: [
      { title: 'Input Layer', sub: 'Raw signals', color: 'cyan' },
      { title: 'Hidden Layers', sub: 'Feature patterns', color: 'indigo' },
      { title: 'Output Layer', sub: 'Final prediction', color: 'emerald' },
    ],
  },
  {
    phrase: 'Listening: "First ingest data, then transform features, and finally deploy..."',
    nodes: [
      { title: 'Data Ingest', sub: 'Step 1 • Source', color: 'cyan' },
      { title: 'Transform', sub: 'Step 2 • Clean', color: 'indigo' },
      { title: 'Deploy Model', sub: 'Step 3 • Live', color: 'emerald' },
    ],
  },
  {
    phrase: 'Listening: "SQL structures strict tables while NoSQL scales flexible documents..."',
    nodes: [
      { title: 'Relational SQL', sub: 'ACID Tables', color: 'cyan' },
      { title: 'Query Engine', sub: 'Core Comparison', color: 'indigo' },
      { title: 'Document NoSQL', sub: 'Flexible Scale', color: 'emerald' },
    ],
  },
];

export const IdeaConstellation3D: React.FC = () => {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 4, ry: -6 });
  const [cycleIndex, setCycleIndex] = useState<number>(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % LIVE_THOUGHT_CYCLES.length);
    }, 3600);
    return () => window.clearInterval(interval);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 12).toFixed(2)),
      ry: Number((x * 14).toFixed(2)),
    });
  };

  const current = LIVE_THOUGHT_CYCLES[cycleIndex];

  return (
    <div
      className="relative w-full py-4 perspective-stage select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 4, ry: -6 })}
    >
      {/* Tasteful Ambient Glow Behind Idea Engine */}
      <div className="absolute inset-6 rounded-3xl bg-gradient-to-tr from-cyan-500/15 via-indigo-500/15 to-emerald-500/10 blur-2xl pointer-events-none" />

      {/* Interactive 3D Stage */}
      <div
        className="preserve-3d relative rounded-3xl bg-slate-900/90 border border-indigo-400/25 p-5 sm:p-6 shadow-[0_28px_70px_-15px_rgba(15,23,42,0.9),0_0_35px_-10px_rgba(56,189,248,0.22)] transition-transform duration-200 ease-out space-y-5 backdrop-blur-xl"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Top Live Voice Signal Bar */}
        <div
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/90 border border-cyan-500/35 shadow-[0_0_24px_-8px_rgba(6,182,212,0.35)]"
          style={{ transform: 'translateZ(26px)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0 shadow-[0_0_14px_rgba(34,211,238,0.35)]">
              <Mic className="w-4 h-4" />
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-slate-200 truncate" key={cycleIndex}>
              {current.phrase}
            </p>
          </div>
          <div className="flex items-end gap-1 h-4 shrink-0">
            <span className="w-1 h-2 rounded-full bg-cyan-400 animate-neural-dot-1" />
            <span className="w-1 h-4 rounded-full bg-indigo-400 animate-neural-dot-2" />
            <span className="w-1 h-2.5 rounded-full bg-emerald-400 animate-neural-dot-3" />
          </div>
        </div>

        {/* Central MindLinks.ai Hub -> Animated Energy Branches -> Connected Idea Cards */}
        <div className="relative py-2 preserve-3d" style={{ transform: 'translateZ(38px)' }}>
          {/* Hub Emblem */}
          <div className="flex justify-center relative z-10">
            <div className="relative p-2.5 rounded-2xl bg-slate-950/95 border border-indigo-400/50 shadow-[0_0_28px_rgba(99,102,241,0.4)] flex items-center gap-2.5">
              <BrandLogo size={36} withText={false} animated={true} />
              <div className="pr-1">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Idea Synthesis</span>
                  <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="text-[10px] text-cyan-300 font-medium">Connecting live concepts</div>
              </div>
            </div>
          </div>

          {/* Flowing SVG Connector Beams */}
          <svg
            viewBox="0 0 420 56"
            className="w-full h-12 overflow-visible pointer-events-none -my-1"
            fill="none"
          >
            <path
              d="M 210 4 C 210 28, 70 18, 70 52"
              stroke="rgba(56,189,248,0.35)"
              strokeWidth="2"
            />
            <path
              d="M 210 4 C 210 28, 70 18, 70 52"
              stroke="#38bdf8"
              strokeWidth="2.5"
              className="animate-energy-beam"
            />

            <path
              d="M 210 4 L 210 52"
              stroke="rgba(129,140,248,0.35)"
              strokeWidth="2"
            />
            <path
              d="M 210 4 L 210 52"
              stroke="#818cf8"
              strokeWidth="2.5"
              className="animate-energy-beam"
            />

            <path
              d="M 210 4 C 210 28, 350 18, 350 52"
              stroke="rgba(52,211,153,0.35)"
              strokeWidth="2"
            />
            <path
              d="M 210 4 C 210 28, 350 18, 350 52"
              stroke="#34d399"
              strokeWidth="2.5"
              className="animate-energy-beam"
            />
          </svg>

          {/* Connected 3D Idea Node Cards */}
          <div
            key={cycleIndex}
            className="grid grid-cols-3 gap-2.5 sm:gap-3 animate-fadeIn preserve-3d"
            style={{ transform: 'translateZ(52px)' }}
          >
            {current.nodes.map((node, idx) => {
              const borderClass =
                node.color === 'cyan'
                  ? 'border-cyan-500/45 shadow-[0_12px_25px_-8px_rgba(6,182,212,0.35)]'
                  : node.color === 'indigo'
                    ? 'border-indigo-500/45 shadow-[0_12px_25px_-8px_rgba(99,102,241,0.35)]'
                    : 'border-emerald-500/45 shadow-[0_12px_25px_-8px_rgba(16,185,129,0.35)]';

              const icon =
                idx === 0 ? (
                  <GitBranch className="w-4 h-4 text-cyan-400" />
                ) : idx === 1 ? (
                  <Layers className="w-4 h-4 text-indigo-400" />
                ) : (
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                );

              return (
                <div
                  key={node.title}
                  className={`p-3 rounded-2xl bg-slate-950/95 border ${borderClass} space-y-1 text-center`}
                >
                  <div className="flex justify-center">{icon}</div>
                  <div className="text-[11px] sm:text-xs font-bold text-white leading-tight">
                    {node.title}
                  </div>
                  <div className="text-[10px] text-slate-400">{node.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
