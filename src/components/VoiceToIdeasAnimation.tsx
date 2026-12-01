import React, { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';

interface IdeaOrbitNode {
  anchorX: number;
  anchorY: number;
  radius: number;
  color: string;
  glow: string;
  phase: number;
  speed: number;
  pulseLevel: number;
}

interface SynapseLink {
  from: number;
  to: number;
}

interface SignalPulse {
  from: number;
  to: number;
  progress: number;
  speed: number;
  color: string;
}

/**
 * Pure 2D platform animation illustrating MindLinks.ai's core flow:
 * live spoken voice waveforms emitting glowing signal sparks that weave
 * and illuminate an interconnected 2D idea web. No logo, no charts, no 3D.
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

    // 2D normalized coordinates: speech hub -> primary synthesis hub -> branching idea nodes
    const nodes: IdeaOrbitNode[] = [
      { anchorX: 0.13, anchorY: 0.5, radius: 7, color: '#22d3ee', glow: 'rgba(34,211,238,0.85)', phase: 0, speed: 0.9, pulseLevel: 0 }, // 0: Speech Emitter
      { anchorX: 0.52, anchorY: 0.5, radius: 13, color: '#818cf8', glow: 'rgba(129,140,248,0.9)', phase: 1.1, speed: 0.7, pulseLevel: 0.6 }, // 1: Core Idea Synthesis
      { anchorX: 0.66, anchorY: 0.24, radius: 8.5, color: '#38bdf8', glow: 'rgba(56,189,248,0.8)', phase: 2.0, speed: 1.1, pulseLevel: 0 }, // 2: Top Branch
      { anchorX: 0.72, anchorY: 0.76, radius: 8.5, color: '#34d399', glow: 'rgba(52,211,153,0.8)', phase: 2.8, speed: 1.0, pulseLevel: 0 }, // 3: Bottom Branch
      { anchorX: 0.84, anchorY: 0.36, radius: 6.5, color: '#a5b4fc', glow: 'rgba(165,180,252,0.75)', phase: 0.6, speed: 1.3, pulseLevel: 0 }, // 4: Outer Upper
      { anchorX: 0.89, anchorY: 0.58, radius: 7.5, color: '#22d3ee', glow: 'rgba(34,211,238,0.85)', phase: 3.5, speed: 0.85, pulseLevel: 0 }, // 5: Outer Right
      { anchorX: 0.56, anchorY: 0.16, radius: 5.5, color: '#6ee7b7', glow: 'rgba(110,231,183,0.75)', phase: 4.1, speed: 1.2, pulseLevel: 0 }, // 6: Crown Leaf
      { anchorX: 0.46, anchorY: 0.82, radius: 6, color: '#38bdf8', glow: 'rgba(56,189,248,0.75)', phase: 1.7, speed: 1.05, pulseLevel: 0 }, // 7: Lower Leaf
      { anchorX: 0.82, anchorY: 0.17, radius: 5.5, color: '#34d399', glow: 'rgba(52,211,153,0.75)', phase: 5.0, speed: 0.95, pulseLevel: 0 }, // 8: Far Upper Leaf
    ];

    const links: SynapseLink[] = [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 1, to: 5 },
      { from: 1, to: 7 },
      { from: 2, to: 4 },
      { from: 2, to: 6 },
      { from: 2, to: 8 },
      { from: 4, to: 5 },
      { from: 4, to: 8 },
      { from: 3, to: 5 },
      { from: 3, to: 7 },
      { from: 6, to: 8 },
    ];

    const pulses: SignalPulse[] = [
      { from: 0, to: 1, progress: 0.15, speed: 0.014, color: '#22d3ee' },
      { from: 1, to: 2, progress: 0.45, speed: 0.012, color: '#818cf8' },
      { from: 1, to: 3, progress: 0.75, speed: 0.011, color: '#34d399' },
      { from: 2, to: 4, progress: 0.2, speed: 0.015, color: '#38bdf8' },
    ];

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
    let t = 0;
    let spawnCooldown = 0;

    const getCurveControl = (ax: number, ay: number, bx: number, by: number, idx: number) => {
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const dx = bx - ax;
      const dy = by - ay;
      const bend = ((idx % 2 === 0 ? 1 : -1) * 0.14) * Math.hypot(dx, dy);
      const len = Math.hypot(dx, dy) || 1;
      return {
        cx: mx + (-dy / len) * bend,
        cy: my + (dx / len) * bend,
      };
    };

    const evalQuad = (p0: number, p1: number, p2: number, u: number) => {
      const inv = 1 - u;
      return inv * inv * p0 + 2 * inv * u * p1 + u * u * p2;
    };

    const draw = () => {
      if (!prefersReducedMotion) {
        t += 0.022;
        spawnCooldown -= 1;
      }

      ctx.clearRect(0, 0, width, height);

      // Compute animated 2D node positions
      const px = new Float32Array(nodes.length);
      const py = new Float32Array(nodes.length);

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const driftX = i === 0 ? 0 : Math.cos(t * node.speed + node.phase) * 9;
        const driftY = i === 0 ? 0 : Math.sin(t * node.speed * 1.15 + node.phase) * 9;

        let nx = node.anchorX * width + driftX;
        let ny = node.anchorY * height + driftY;

        if (pointer.active && i > 0) {
          const dx = pointer.x - nx;
          const dy = pointer.y - ny;
          const d = Math.hypot(dx, dy);
          if (d < 150 && d > 4) {
            const pull = (1 - d / 150) * 14;
            nx += (dx / d) * pull;
            ny += (dy / d) * pull;
          }
        }

        px[i] = nx;
        py[i] = ny;
        node.pulseLevel = Math.max(0, node.pulseLevel - 0.018);
      }

      const speechX = px[0];
      const speechY = py[0];
      const hubX = px[1];
      const hubY = py[1];

      // 1. Soft 2D radial aura behind the network
      const aura = ctx.createRadialGradient(hubX, hubY, 10, hubX, hubY, width * 0.42);
      aura.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
      aura.addColorStop(0.5, 'rgba(34, 211, 238, 0.08)');
      aura.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(hubX, hubY, width * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // 2. Spoken Acoustic Ripple Rings radiating from voice origin
      for (let r = 0; r < 2; r++) {
        const ringCycle = ((t * 0.42 + r * 0.5) % 1);
        const radius = 26 + ringCycle * 52;
        const alpha = (1 - ringCycle) * 0.34;
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(speechX, speechY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Living Multi-Layer 2D Voice Waveform flowing from speech hub to core idea hub
      const waveStartX = speechX + 26;
      const waveEndX = hubX - 18;
      const speechSyllableEnvelope = 0.55 + 0.45 * Math.sin(t * 2.1) * Math.cos(t * 0.9);

      const ribbonSpecs = [
        { amp: 24, freq: 0.055, speed: 3.4, color: 'rgba(34, 211, 238, 0.78)', width: 2.2 },
        { amp: 17, freq: 0.072, speed: -2.6, color: 'rgba(129, 140, 248, 0.72)', width: 1.8 },
        { amp: 12, freq: 0.095, speed: 4.1, color: 'rgba(52, 211, 153, 0.62)', width: 1.5 },
      ];

      ribbonSpecs.forEach((ribbon) => {
        ctx.strokeStyle = ribbon.color;
        ctx.lineWidth = ribbon.width;
        ctx.beginPath();

        const steps = 42;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = waveStartX + (waveEndX - waveStartX) * u;
          const bellWindow = Math.sin(u * Math.PI);
          const waveY =
            speechY +
            Math.sin(u * Math.PI * 4.5 - t * ribbon.speed) *
              ribbon.amp *
              bellWindow *
              (0.65 + 0.45 * speechSyllableEnvelope);
          if (s === 0) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
      });

      // 4. Curved 2D Synaptic Filaments connecting idea web
      for (let i = 0; i < links.length; i++) {
        const { from, to } = links[i];
        const ax = px[from];
        const ay = py[from];
        const bx = px[to];
        const by = py[to];
        const { cx, cy } = getCurveControl(ax, ay, bx, by, i);

        const glowBoost = Math.max(nodes[from].pulseLevel, nodes[to].pulseLevel);
        const pointerBoost =
          pointer.active &&
          (Math.hypot(pointer.x - ax, pointer.y - ay) < 95 ||
            Math.hypot(pointer.x - bx, pointer.y - by) < 95)
            ? 0.28
            : 0;

        ctx.lineWidth = 1.2 + glowBoost * 1.1;
        ctx.strokeStyle =
          from === 0
            ? `rgba(34, 211, 238, ${(0.22 + glowBoost * 0.35).toFixed(3)})`
            : `rgba(129, 140, 248, ${(0.26 + glowBoost * 0.45 + pointerBoost).toFixed(3)})`;

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cx, cy, bx, by);
        ctx.stroke();
      }

      // 5. Traveling Signal Sparks chaining Spoken Wave -> Core Hub -> Connected Ideas
      if (!prefersReducedMotion && spawnCooldown <= 0) {
        spawnCooldown = 36;
        pulses.push({
          from: 0,
          to: 1,
          progress: 0,
          speed: 0.018,
          color: '#22d3ee',
        });
      }

      for (let p = pulses.length - 1; p >= 0; p--) {
        const pulse = pulses[p];
        if (!prefersReducedMotion) {
          pulse.progress += pulse.speed;
        }

        if (pulse.progress >= 1) {
          nodes[pulse.to].pulseLevel = 1;

          // Cascade outward from arrived node along outgoing edges
          const outgoing = links.filter((l) => l.from === pulse.to);
          if (outgoing.length > 0 && pulses.length < 16) {
            const pickCount = pulse.to === 1 ? 2 : 1;
            for (let k = 0; k < pickCount; k++) {
              const choice = outgoing[(Math.floor(Math.random() * outgoing.length))];
              pulses.push({
                from: choice.from,
                to: choice.to,
                progress: 0,
                speed: 0.014 + Math.random() * 0.008,
                color: nodes[choice.to].color,
              });
            }
          }
          pulses.splice(p, 1);
          continue;
        }

        const linkIndex = links.findIndex(
          (l) => l.from === pulse.from && l.to === pulse.to
        );
        const ax = px[pulse.from];
        const ay = py[pulse.from];
        const bx = px[pulse.to];
        const by = py[pulse.to];
        const { cx, cy } = getCurveControl(ax, ay, bx, by, Math.max(0, linkIndex));
        const sx = evalQuad(ax, cx, bx, pulse.progress);
        const sy = evalQuad(ay, cy, by, pulse.progress);

        const sparkGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 12);
        sparkGlow.addColorStop(0, '#ffffff');
        sparkGlow.addColorStop(0.35, pulse.color);
        sparkGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sparkGlow;
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Luminous 2D Circular Idea Nodes (Skip index 0 center dot since Mic ring overlays it cleanly)
      for (let i = 1; i < nodes.length; i++) {
        const node = nodes[i];
        const nx = px[i];
        const ny = py[i];
        const activePulse = node.pulseLevel;

        // Soft outer halo
        const haloR = node.radius * (2.6 + activePulse * 1.4);
        const halo = ctx.createRadialGradient(nx, ny, node.radius * 0.3, nx, ny, haloR);
        halo.addColorStop(0, node.glow);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(nx, ny, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp 2D circle fill + rim
        ctx.fillStyle = '#090f21';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = i === 1 ? 2.4 : 1.75;
        ctx.beginPath();
        ctx.arc(nx, ny, node.radius + activePulse * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner bright core dot
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(2.5, node.radius * 0.42), 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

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
      className="relative w-full h-[320px] sm:h-[360px] select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* 2D Acoustic Voice Origin Anchor (No brand logo, crisp universal Mic signal) */}
      <div
        className="
          absolute left-[13%] top-1/2 -translate-x-1/2 -translate-y-1/2
          w-12 h-12 rounded-full bg-slate-950/90 border border-cyan-400/70
          shadow-[0_0_26px_-3px_rgba(34,211,238,0.6)]
          flex items-center justify-center pointer-events-none
        "
      >
        <Mic className="w-5 h-5 text-cyan-300" />
      </div>
    </div>
  );
};
