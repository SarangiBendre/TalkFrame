import React, { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';

interface GeneratedBranchNode {
  /** Polar angle in radians around centered mic */
  angle: number;
  /** Radial fraction relative to half-width / half-height (0..1) */
  distance: number;
  parentIndex: number; // -1 for center mic, 0 for direct child of mic, etc.
  appearAt: number; // seconds within generative cycle
  growDuration: number; // seconds to extend branch filament
  radius: number;
  color: string;
  glow: string;
  phase: number;
}

interface CrossConnection {
  a: number;
  b: number;
  appearAt: number;
}

const CYCLE_DURATION = 12.0; // Slow, unhurried 12-second generative cycle

const MAP_TOPOLOGIES: Array<{
  nodes: GeneratedBranchNode[];
  crossLinks: CrossConnection[];
}> = [
  {
    nodes: [
      // Tier 1: Primary concept ideas radiating directly from centered Mic
      { angle: -2.42, distance: 0.43, parentIndex: -1, appearAt: 0.5, growDuration: 1.25, radius: 9.5, color: '#22d3ee', glow: 'rgba(34,211,238,0.85)', phase: 0.2 },
      { angle: -0.68, distance: 0.44, parentIndex: -1, appearAt: 1.4, growDuration: 1.25, radius: 10, color: '#818cf8', glow: 'rgba(129,140,248,0.85)', phase: 1.3 },
      { angle: 0.62, distance: 0.45, parentIndex: -1, appearAt: 2.3, growDuration: 1.25, radius: 9.5, color: '#34d399', glow: 'rgba(52,211,153,0.85)', phase: 2.5 },
      { angle: 2.45, distance: 0.43, parentIndex: -1, appearAt: 3.2, growDuration: 1.25, radius: 9, color: '#38bdf8', glow: 'rgba(56,189,248,0.85)', phase: 3.7 },
      // Tier 2: Secondary sub-ideas sprouting automatically around primary nodes
      { angle: -2.75, distance: 0.8, parentIndex: 0, appearAt: 2.2, growDuration: 1.15, radius: 6.5, color: '#67e8f9', glow: 'rgba(103,232,249,0.75)', phase: 0.8 },
      { angle: -1.92, distance: 0.78, parentIndex: 0, appearAt: 2.9, growDuration: 1.15, radius: 6, color: '#a5b4fc', glow: 'rgba(165,180,252,0.75)', phase: 1.9 },
      { angle: -1.12, distance: 0.78, parentIndex: 1, appearAt: 3.5, growDuration: 1.15, radius: 6.5, color: '#818cf8', glow: 'rgba(129,140,248,0.75)', phase: 2.8 },
      { angle: -0.22, distance: 0.84, parentIndex: 1, appearAt: 4.2, growDuration: 1.15, radius: 7, color: '#22d3ee', glow: 'rgba(34,211,238,0.8)', phase: 3.4 },
      { angle: 0.24, distance: 0.84, parentIndex: 2, appearAt: 4.8, growDuration: 1.15, radius: 6.5, color: '#6ee7b7', glow: 'rgba(110,231,183,0.75)', phase: 4.2 },
      { angle: 1.08, distance: 0.79, parentIndex: 2, appearAt: 5.4, growDuration: 1.15, radius: 6.5, color: '#34d399', glow: 'rgba(52,211,153,0.75)', phase: 5.1 },
      { angle: 1.95, distance: 0.78, parentIndex: 3, appearAt: 5.9, growDuration: 1.15, radius: 6, color: '#38bdf8', glow: 'rgba(56,189,248,0.75)', phase: 0.5 },
      { angle: 2.82, distance: 0.82, parentIndex: 3, appearAt: 6.4, growDuration: 1.15, radius: 6.5, color: '#a5b4fc', glow: 'rgba(165,180,252,0.75)', phase: 2.1 },
    ],
    crossLinks: [
      { a: 5, b: 6, appearAt: 5.1 },
      { a: 7, b: 8, appearAt: 6.1 },
      { a: 9, b: 10, appearAt: 6.9 },
    ],
  },
  {
    nodes: [
      // Tier 1: Slightly rotated second topology so successive spoken maps feel fresh
      { angle: -1.78, distance: 0.44, parentIndex: -1, appearAt: 0.5, growDuration: 1.25, radius: 9.5, color: '#818cf8', glow: 'rgba(129,140,248,0.85)', phase: 0.4 },
      { angle: -0.18, distance: 0.46, parentIndex: -1, appearAt: 1.4, growDuration: 1.25, radius: 10, color: '#22d3ee', glow: 'rgba(34,211,238,0.85)', phase: 1.6 },
      { angle: 1.38, distance: 0.44, parentIndex: -1, appearAt: 2.3, growDuration: 1.25, radius: 9.5, color: '#34d399', glow: 'rgba(52,211,153,0.85)', phase: 2.8 },
      { angle: 2.88, distance: 0.45, parentIndex: -1, appearAt: 3.2, growDuration: 1.25, radius: 9, color: '#38bdf8', glow: 'rgba(56,189,248,0.85)', phase: 4.0 },
      // Tier 2
      { angle: -2.28, distance: 0.82, parentIndex: 0, appearAt: 2.2, growDuration: 1.15, radius: 6.5, color: '#38bdf8', glow: 'rgba(56,189,248,0.75)', phase: 1.0 },
      { angle: -1.24, distance: 0.79, parentIndex: 0, appearAt: 2.9, growDuration: 1.15, radius: 6, color: '#a5b4fc', glow: 'rgba(165,180,252,0.75)', phase: 2.2 },
      { angle: -0.58, distance: 0.84, parentIndex: 1, appearAt: 3.5, growDuration: 1.15, radius: 6.5, color: '#22d3ee', glow: 'rgba(34,211,238,0.8)', phase: 3.1 },
      { angle: 0.34, distance: 0.84, parentIndex: 1, appearAt: 4.2, growDuration: 1.15, radius: 7, color: '#6ee7b7', glow: 'rgba(110,231,183,0.75)', phase: 3.9 },
      { angle: 0.94, distance: 0.81, parentIndex: 2, appearAt: 4.8, growDuration: 1.15, radius: 6.5, color: '#34d399', glow: 'rgba(52,211,153,0.75)', phase: 4.6 },
      { angle: 1.88, distance: 0.78, parentIndex: 2, appearAt: 5.4, growDuration: 1.15, radius: 6.5, color: '#67e8f9', glow: 'rgba(103,232,249,0.75)', phase: 5.3 },
      { angle: 2.46, distance: 0.82, parentIndex: 3, appearAt: 5.9, growDuration: 1.15, radius: 6, color: '#818cf8', glow: 'rgba(129,140,248,0.75)', phase: 0.9 },
      { angle: -2.92, distance: 0.83, parentIndex: 3, appearAt: 6.4, growDuration: 1.15, radius: 6.5, color: '#22d3ee', glow: 'rgba(34,211,238,0.75)', phase: 2.5 },
    ],
    crossLinks: [
      { a: 5, b: 6, appearAt: 5.1 },
      { a: 7, b: 8, appearAt: 6.1 },
      { a: 11, b: 4, appearAt: 6.9 },
    ],
  },
];

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Pure 2D centered-mic generative mind-map animation.
 * The speaking Mic sits at the exact center while speech ripples calmly trigger
 * radial branches and connected concept nodes to grow automatically around it.
 */
export const VoiceToIdeasAnimation: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = container.clientWidth || 540;
    let height = container.clientHeight || 360;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -999, y: -999, active: false };

    const syncSize = () => {
      width = container.clientWidth || 540;
      height = container.clientHeight || 360;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const handleMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const handleLeave = () => {
      pointer.active = false;
    };

    container.addEventListener('mousemove', handleMove, { passive: true });
    container.addEventListener('mouseleave', handleLeave);

    let rafId = 0;
    let elapsed = prefersReducedMotion ? 7.6 : 0; // Show full map calmly if reduced-motion
    let lastNow = performance.now();

    const getControlPoint = (ax: number, ay: number, bx: number, by: number, index: number) => {
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const curveAmount = (index % 2 === 0 ? 1 : -1) * 0.13 * len;
      return {
        cx: mx + (-dy / len) * curveAmount,
        cy: my + (dx / len) * curveAmount,
      };
    };

    const evalQuad = (p0: number, p1: number, p2: number, u: number) => {
      const inv = 1 - u;
      return inv * inv * p0 + 2 * inv * u * p1 + u * u * p2;
    };

    const drawPartialQuad = (
      ax: number,
      ay: number,
      cx: number,
      cy: number,
      bx: number,
      by: number,
      progress: number
    ) => {
      const steps = 24;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let s = 1; s <= steps; s++) {
        const u = (s / steps) * progress;
        ctx.lineTo(evalQuad(ax, cx, bx, u), evalQuad(ay, cy, by, u));
      }
      ctx.stroke();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      ctx.clearRect(0, 0, width, height);

      const cycleIndex = Math.floor(elapsed / CYCLE_DURATION) % MAP_TOPOLOGIES.length;
      const cycleTime = elapsed % CYCLE_DURATION;
      const topology = MAP_TOPOLOGIES[cycleIndex];

      // Global fade-out near the end of the cycle so the map softly resets and regenerates
      const fadeOutAlpha =
        cycleTime > 10.2 ? clamp01(1 - (cycleTime - 10.2) / 1.5) : 1;

      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const spanX = width * 0.44;
      const spanY = height * 0.43;

      // Smooth speech intensity while the mic is actively generating branches (0.2s -> 8.2s)
      const speechRise = clamp01(cycleTime / 0.6);
      const speechFall = cycleTime > 7.6 ? clamp01(1 - (cycleTime - 7.6) / 1.6) : 1;
      const speechIntensity = speechRise * speechFall;
      const cadence = 0.65 + 0.35 * Math.sin(elapsed * 2.4) * Math.cos(elapsed * 1.1);

      // 1. Soft 2D radial aura centered around the Mic
      const centerAura = ctx.createRadialGradient(
        centerX,
        centerY,
        10,
        centerX,
        centerY,
        Math.min(width, height) * 0.48
      );
      centerAura.addColorStop(0, `rgba(34, 211, 238, ${(0.12 + 0.08 * speechIntensity).toFixed(3)})`);
      centerAura.addColorStop(0.45, 'rgba(99, 102, 241, 0.07)');
      centerAura.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = centerAura;
      ctx.beginPath();
      ctx.arc(centerX, centerY, Math.min(width, height) * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // 2. Slow, gentle speaking ripples & calm organic voice ring radiating from centered Mic
      if (speechIntensity > 0.04) {
        const ringCount = 3;
        for (let r = 0; r < ringCount; r++) {
          const ringProgress = ((elapsed * 0.28 + r / ringCount) % 1);
          const radius = 28 + ringProgress * 82;
          const alpha = (1 - ringProgress) * 0.32 * speechIntensity;
          ctx.strokeStyle =
            r % 2 === 0
              ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
              : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Subtle organic audio halo waveform around center mic
        ctx.strokeStyle = `rgba(34, 211, 238, ${(0.45 * speechIntensity).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const segs = 64;
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const ripple =
            Math.sin(theta * 6 - elapsed * 2.6) * 3.5 * cadence * speechIntensity +
            Math.cos(theta * 4 + elapsed * 1.9) * 2.2 * speechIntensity;
          const rr = 34 + ripple;
          const wx = centerX + Math.cos(theta) * rr;
          const wy = centerY + Math.sin(theta) * rr;
          if (s === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Compute 2D positions for every generated idea node around center mic
      const nodeX = new Float32Array(topology.nodes.length);
      const nodeY = new Float32Array(topology.nodes.length);

      for (let i = 0; i < topology.nodes.length; i++) {
        const n = topology.nodes[i];
        const driftX = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.55 + n.phase) * 5;
        const driftY = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.65 + n.phase) * 5;

        let nx = centerX + Math.cos(n.angle) * n.distance * spanX + driftX;
        let ny = centerY + Math.sin(n.angle) * n.distance * spanY + driftY;

        if (pointer.active) {
          const dx = pointer.x - nx;
          const dy = pointer.y - ny;
          const dist = Math.hypot(dx, dy);
          if (dist > 6 && dist < 130) {
            const nudge = (1 - dist / 130) * 10;
            nx += (dx / dist) * nudge;
            ny += (dy / dist) * nudge;
          }
        }

        nodeX[i] = nx;
        nodeY[i] = ny;
      }

      // 3. Draw cross-links gently once outer branches connect
      for (let i = 0; i < topology.crossLinks.length; i++) {
        const cross = topology.crossLinks[i];
        const prog = easeOutCubic(clamp01((cycleTime - cross.appearAt) / 1.1));
        if (prog <= 0.01) continue;

        const ax = nodeX[cross.a];
        const ay = nodeY[cross.a];
        const bx = nodeX[cross.b];
        const by = nodeY[cross.b];
        const { cx, cy } = getControlPoint(ax, ay, bx, by, i + 5);

        ctx.strokeStyle = `rgba(129, 140, 248, ${(0.22 * prog * fadeOutAlpha).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        drawPartialQuad(ax, ay, cx, cy, bx, by, prog);
      }

      // 4. Automatically grow curved mind-map branches radially outward from centered Mic
      for (let i = 0; i < topology.nodes.length; i++) {
        const n = topology.nodes[i];
        const lineProgress = easeOutCubic(
          clamp01((cycleTime - n.appearAt) / n.growDuration)
        );
        if (lineProgress <= 0.01) continue;

        const ax = n.parentIndex === -1 ? centerX : nodeX[n.parentIndex];
        const ay = n.parentIndex === -1 ? centerY : nodeY[n.parentIndex];
        const bx = nodeX[i];
        const by = nodeY[i];
        const { cx, cy } = getControlPoint(ax, ay, bx, by, i);

        // Soft glow line thickness + brightness
        ctx.strokeStyle =
          n.parentIndex === -1
            ? `rgba(34, 211, 238, ${(0.48 * fadeOutAlpha).toFixed(3)})`
            : `rgba(129, 140, 248, ${(0.42 * fadeOutAlpha).toFixed(3)})`;
        ctx.lineWidth = n.parentIndex === -1 ? 1.8 : 1.4;
        drawPartialQuad(ax, ay, cx, cy, bx, by, lineProgress);

        // Moving tip spark while the branch is actively extending outward
        if (lineProgress < 0.99) {
          const tipX = evalQuad(ax, cx, bx, lineProgress);
          const tipY = evalQuad(ay, cy, by, lineProgress);
          const tipGlow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 10);
          tipGlow.addColorStop(0, `rgba(255, 255, 255, ${fadeOutAlpha.toFixed(3)})`);
          tipGlow.addColorStop(0.4, n.glow);
          tipGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = tipGlow;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Render each idea node as its incoming branch reaches it
      for (let i = 0; i < topology.nodes.length; i++) {
        const n = topology.nodes[i];
        const bloomStart = n.appearAt + n.growDuration * 0.82;
        const bloomProgress = easeOutCubic(clamp01((cycleTime - bloomStart) / 0.55));
        if (bloomProgress <= 0.01) continue;

        const nx = nodeX[i];
        const ny = nodeY[i];
        const alpha = bloomProgress * fadeOutAlpha;

        // Arrival expansion ripple when a node just forms
        if (bloomProgress < 0.98) {
          const popRadius = n.radius + bloomProgress * 18;
          ctx.strokeStyle = `rgba(34, 211, 238, ${((1 - bloomProgress) * 0.5 * fadeOutAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(nx, ny, popRadius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Ambient node halo
        const haloR = n.radius * 2.7 * bloomProgress;
        const halo = ctx.createRadialGradient(nx, ny, 0, nx, ny, haloR);
        halo.addColorStop(0, n.glow);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(nx, ny, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 2D circle fill + colored stroke
        const r = n.radius * bloomProgress;
        ctx.fillStyle = '#090f21';
        ctx.strokeStyle = n.color;
        ctx.lineWidth = n.parentIndex === -1 ? 2.1 : 1.65;
        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner bright core
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(2, r * 0.42), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('mousemove', handleMove);
      container.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[360px] sm:h-[410px] select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Centered 2D Speaking Microphone Origin */}
      <div
        className="
          absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
          w-14 h-14 rounded-full bg-slate-950/90 border border-cyan-400/75
          shadow-[0_0_28px_-3px_rgba(34,211,238,0.6)]
          flex items-center justify-center pointer-events-none
        "
      >
        <Mic className="w-6 h-6 text-cyan-300" />
      </div>
    </div>
  );
};
