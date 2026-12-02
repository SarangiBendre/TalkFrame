import React, { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';

type MinimalNodeForm = 'ring-circle' | 'rounded-square' | 'diamond' | 'hexagon';

interface LivingNode {
  id: number;
  parentId: number | null; // null connects from center Mic
  sector: number;
  angle: number;
  distance: number;
  form: MinimalNodeForm;
  size: number;
  color: string;
  glow: string;
  age: number;
  growDuration: number;
  lifeSpan: number;
  fadeDuration: number;
  phase: number;
  bendDir: number;
  flare: number;
}

interface PulseTraveler {
  fromId: number | null;
  toId: number;
  bendDir: number;
  progress: number;
  speed: number;
  color: string;
}

const PALETTE = [
  { color: '#22d3ee', glow: 'rgba(34, 211, 238, 0.85)' },
  { color: '#818cf8', glow: 'rgba(129, 140, 248, 0.85)' },
  { color: '#34d399', glow: 'rgba(52, 211, 153, 0.85)' },
  { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.85)' },
  { color: '#a5b4fc', glow: 'rgba(165, 180, 252, 0.8)' },
];

const NODE_FORMS: MinimalNodeForm[] = [
  'rounded-square',
  'diamond',
  'hexagon',
  'ring-circle',
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Clean, calm 2D generative mind-map animation centered around the speaking Mic.
 * Maintains serene minimalist geometry: smooth concentric ripples and a fluid
 * acoustic halo around the centered Mic, with varied sleek geometric nodes
 * (rounded squares, rotated diamonds, hexagons, and ringed nodes) that gently
 * fade away over time as new curved branches seamlessly grow and connect.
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
    let height = container.clientHeight || 400;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -999, y: -999, active: false };

    const syncSize = () => {
      width = container.clientWidth || 540;
      height = container.clientHeight || 400;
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

    let nextId = 1;
    let formIdx = 0;
    let colorIdx = 0;
    const SECTOR_COUNT = 6;

    const nextPalette = () => PALETTE[(colorIdx++) % PALETTE.length];
    const nextForm = () => NODE_FORMS[(formIdx++) % NODE_FORMS.length];

    const nodes: LivingNode[] = [];
    const travelers: PulseTraveler[] = [];

    const spawnNode = (initialAge = 0): void => {
      const healthyPrimaries = nodes.filter(
        (n) => n.parentId === null && n.lifeSpan - n.age > n.fadeDuration + 1.2
      );

      const needPrimary =
        healthyPrimaries.length < 4 ||
        (healthyPrimaries.length < SECTOR_COUNT && Math.random() < 0.42);

      if (needPrimary && healthyPrimaries.length < SECTOR_COUNT) {
        const usedSectors = new Set(
          nodes.filter((n) => n.parentId === null).map((n) => n.sector)
        );
        const freeSectors: number[] = [];
        for (let s = 0; s < SECTOR_COUNT; s++) {
          if (!usedSectors.has(s)) freeSectors.push(s);
        }
        const sector =
          freeSectors.length > 0
            ? freeSectors[Math.floor(Math.random() * freeSectors.length)]
            : Math.floor(Math.random() * SECTOR_COUNT);

        const baseAngle = (sector / SECTOR_COUNT) * Math.PI * 2 - Math.PI * 0.85;
        const angle = baseAngle + (Math.random() - 0.5) * 0.25;
        const pal = nextPalette();

        nodes.push({
          id: nextId++,
          parentId: null,
          sector,
          angle,
          distance: 0.43 + Math.random() * 0.06,
          form: nextForm(),
          size: 9.5,
          color: pal.color,
          glow: pal.glow,
          age: initialAge,
          growDuration: 1.45,
          lifeSpan: 9.5 + Math.random() * 3.0,
          fadeDuration: 2.1,
          phase: Math.random() * Math.PI * 2,
          bendDir: sector % 2 === 0 ? 1 : -1,
          flare: 0,
        });
        return;
      }

      if (healthyPrimaries.length > 0) {
        const parent =
          healthyPrimaries.find(
            (p) => nodes.filter((c) => c.parentId === p.id).length < 2
          ) || healthyPrimaries[Math.floor(Math.random() * healthyPrimaries.length)];

        const siblings = nodes.filter((c) => c.parentId === parent.id);
        const side = siblings.length % 2 === 0 ? -1 : 1;
        const angle = parent.angle + side * (0.34 + Math.random() * 0.16);
        const pal = nextPalette();

        nodes.push({
          id: nextId++,
          parentId: parent.id,
          sector: parent.sector,
          angle,
          distance: Math.min(0.86, parent.distance + 0.36 + Math.random() * 0.06),
          form: nextForm(),
          size: 7.5,
          color: pal.color,
          glow: pal.glow,
          age: initialAge,
          growDuration: 1.35,
          lifeSpan: Math.min(
            parent.lifeSpan - parent.age - 0.4,
            7.0 + Math.random() * 2.5
          ),
          fadeDuration: 1.9,
          phase: Math.random() * Math.PI * 2,
          bendDir: side,
          flare: 0,
        });
      }
    };

    // Seed clean balanced initial graph that begins retiring & reconnecting smoothly
    spawnNode(6.8);
    spawnNode(5.2);
    spawnNode(3.6);
    spawnNode(2.0);
    spawnNode(3.2);
    spawnNode(2.2);
    spawnNode(1.0);
    spawnNode(0.4);

    let spawnTimer = 0.9;
    let pulseTimer = 1.2;
    let elapsed = 0;
    let lastNow = performance.now();
    let rafId = 0;

    const getControlPoint = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      bendDir: number
    ) => {
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const bend = bendDir * 0.14 * len;
      return {
        cx: mx + (-dy / len) * bend,
        cy: my + (dx / len) * bend,
      };
    };

    const evalQuad = (p0: number, p1: number, p2: number, u: number) => {
      const inv = 1 - u;
      return inv * inv * p0 + 2 * inv * u * p1 + u * u * p2;
    };

    const strokePartialQuad = (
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

    const drawArchitecturalNode = (
      x: number,
      y: number,
      size: number,
      form: MinimalNodeForm,
      color: string,
      glow: string,
      alpha: number,
      flare: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);

      // Soft luminous backdrop halo
      const haloR = size * (2.7 + flare * 0.8);
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
      halo.addColorStop(0, glow);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090f21';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.7 + flare * 0.5;

      if (form === 'ring-circle') {
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2.3, size * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (form === 'rounded-square') {
        const half = size * 0.96;
        ctx.beginPath();
        ctx.roundRect(-half, -half, half * 2, half * 2, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2.2, size * 0.34), 0, Math.PI * 2);
        ctx.fill();
      } else if (form === 'diamond') {
        const half = size * 0.88;
        ctx.save();
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.roundRect(-half, -half, half * 2, half * 2, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2.1, size * 0.34), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 'hexagon'
        const hr = size * 1.12;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
          const hx = Math.cos(a) * hr;
          const hy = Math.sin(a) * hr;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2.2, size * 0.34), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (!prefersReducedMotion) {
        elapsed += dt;
        spawnTimer -= dt;
        pulseTimer -= dt;

        for (let i = 0; i < nodes.length; i++) {
          nodes[i].age += dt;
          nodes[i].flare = Math.max(0, nodes[i].flare - dt * 1.1);
        }
        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          const parentMissing =
            n.parentId !== null && !nodes.some((p) => p.id === n.parentId);
          if (n.age >= n.lifeSpan || parentMissing) {
            nodes.splice(i, 1);
          }
        }

        if (spawnTimer <= 0 && nodes.length < 12) {
          spawnNode(0);
          spawnTimer = 1.05 + Math.random() * 0.5;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const spanX = width * 0.43;
      const spanY = height * 0.42;

      // 1. Clean radial aura & serene concentric voice waves around centered Mic
      const cadence = 0.65 + 0.35 * Math.sin(elapsed * 2.0) * Math.cos(elapsed * 0.9);
      const centerAura = ctx.createRadialGradient(
        centerX,
        centerY,
        10,
        centerX,
        centerY,
        Math.min(width, height) * 0.48
      );
      centerAura.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
      centerAura.addColorStop(0.45, 'rgba(99, 102, 241, 0.07)');
      centerAura.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = centerAura;
      ctx.beginPath();
      ctx.arc(centerX, centerY, Math.min(width, height) * 0.48, 0, Math.PI * 2);
      ctx.fill();

      for (let r = 0; r < 3; r++) {
        const ringProgress = (elapsed * 0.23 + r / 3) % 1;
        const radius = 28 + ringProgress * 84;
        const alpha = (1 - ringProgress) * 0.28;
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
            : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Smooth fluid voice halo around centered Mic
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.44)';
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      const segs = 64;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const ripple =
          Math.sin(theta * 6 - elapsed * 2.2) * 3.2 * cadence +
          Math.cos(theta * 4 + elapsed * 1.5) * 2.0;
        const rr = 34 + ripple;
        const wx = centerX + Math.cos(theta) * rr;
        const wy = centerY + Math.sin(theta) * rr;
        if (s === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.closePath();
      ctx.stroke();

      // 2. Compute smooth 2D coordinates & rolling lifecycles
      const posMap = new Map<
        number,
        { x: number; y: number; alpha: number; lineProg: number; bloom: number }
      >();

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const driftX = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.52 + n.phase) * 5;
        const driftY = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.62 + n.phase) * 5;

        let nx = centerX + Math.cos(n.angle) * n.distance * spanX + driftX;
        let ny = centerY + Math.sin(n.angle) * n.distance * spanY + driftY;

        if (pointer.active) {
          const dx = pointer.x - nx;
          const dy = pointer.y - ny;
          const d = Math.hypot(dx, dy);
          if (d > 6 && d < 130) {
            const pull = (1 - d / 130) * 10;
            nx += (dx / d) * pull;
            ny += (dy / d) * pull;
          }
        }

        const lineProg = easeOutCubic(clamp01(n.age / n.growDuration));
        const bloom = easeOutCubic(clamp01((n.age - n.growDuration * 0.72) / 0.55));
        const remaining = n.lifeSpan - n.age;
        const lifeAlpha = remaining < n.fadeDuration ? clamp01(remaining / n.fadeDuration) : 1;

        posMap.set(n.id, { x: nx, y: ny, alpha: lifeAlpha, lineProg, bloom });
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.parentId !== null) {
          const selfPos = posMap.get(n.id);
          const parentPos = posMap.get(n.parentId);
          if (selfPos && parentPos) {
            selfPos.alpha = Math.min(selfPos.alpha, parentPos.alpha);
          }
        }
      }

      // 3. Curved primary & child filaments
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dest = posMap.get(n.id);
        if (!dest || dest.lineProg <= 0.01) continue;

        const parentPos = n.parentId !== null ? posMap.get(n.parentId) : null;
        const ax = parentPos ? parentPos.x : centerX;
        const ay = parentPos ? parentPos.y : centerY;
        const { cx, cy } = getControlPoint(ax, ay, dest.x, dest.y, n.bendDir);

        ctx.strokeStyle =
          n.parentId === null
            ? `rgba(34, 211, 238, ${(0.46 * dest.alpha).toFixed(3)})`
            : `rgba(129, 140, 248, ${(0.4 * dest.alpha).toFixed(3)})`;
        ctx.lineWidth = n.parentId === null ? 1.75 : 1.35;
        strokePartialQuad(ax, ay, cx, cy, dest.x, dest.y, dest.lineProg);

        if (dest.lineProg < 0.99) {
          const tipX = evalQuad(ax, cx, dest.x, dest.lineProg);
          const tipY = evalQuad(ay, cy, dest.y, dest.lineProg);
          const tipGlow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 10);
          tipGlow.addColorStop(0, `rgba(255, 255, 255, ${dest.alpha.toFixed(3)})`);
          tipGlow.addColorStop(0.4, n.glow);
          tipGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = tipGlow;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Subtle outer cross-links wrapping adjacent active branches
      const outerLiving = nodes.filter((n) => {
        const p = posMap.get(n.id);
        return n.parentId !== null && p && p.bloom > 0.85 && p.alpha > 0.45;
      });
      for (let i = 0; i < outerLiving.length; i++) {
        for (let j = i + 1; j < outerLiving.length; j++) {
          const a = outerLiving[i];
          const b = outerLiving[j];
          if (
            Math.abs(a.sector - b.sector) === 1 ||
            Math.abs(a.sector - b.sector) === SECTOR_COUNT - 1
          ) {
            const pa = posMap.get(a.id)!;
            const pb = posMap.get(b.id)!;
            if (Math.hypot(pa.x - pb.x, pa.y - pb.y) < spanX * 0.82) {
              const { cx, cy } = getControlPoint(pa.x, pa.y, pb.x, pb.y, 1);
              ctx.strokeStyle = `rgba(129, 140, 248, ${(
                Math.min(pa.alpha, pb.alpha) * 0.24
              ).toFixed(3)})`;
              ctx.lineWidth = 1.05;
              ctx.beginPath();
              ctx.moveTo(pa.x, pa.y);
              ctx.quadraticCurveTo(cx, cy, pb.x, pb.y);
              ctx.stroke();
            }
          }
        }
      }

      // 5. Calm signal sparks gliding continuously across living filaments
      if (!prefersReducedMotion && pulseTimer <= 0 && nodes.length > 0 && travelers.length < 4) {
        const ready = nodes.filter((n) => {
          const p = posMap.get(n.id);
          return p && p.bloom > 0.9 && p.alpha > 0.55;
        });
        if (ready.length > 0) {
          const target = ready[Math.floor(Math.random() * ready.length)];
          travelers.push({
            fromId: target.parentId,
            toId: target.id,
            bendDir: target.bendDir,
            progress: 0,
            speed: 0.55,
            color: target.color,
          });
          pulseTimer = 1.15 + Math.random() * 0.55;
        }
      }

      for (let t = travelers.length - 1; t >= 0; t--) {
        const tr = travelers[t];
        if (!prefersReducedMotion) tr.progress += tr.speed * dt;
        const dest = posMap.get(tr.toId);
        if (!dest || dest.alpha < 0.25) {
          travelers.splice(t, 1);
          continue;
        }
        if (tr.progress >= 1) {
          const node = nodes.find((n) => n.id === tr.toId);
          if (node) node.flare = 0.8;
          travelers.splice(t, 1);
          continue;
        }

        const parentPos = tr.fromId !== null ? posMap.get(tr.fromId) : null;
        const ax = parentPos ? parentPos.x : centerX;
        const ay = parentPos ? parentPos.y : centerY;
        const { cx, cy } = getControlPoint(ax, ay, dest.x, dest.y, tr.bendDir);
        const sx = evalQuad(ax, cx, dest.x, tr.progress);
        const sy = evalQuad(ay, cy, dest.y, tr.progress);

        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 9);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.45, tr.color);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Crisp geometric concept nodes (rounded squares, diamonds, hexagons, ringed circles)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pos = posMap.get(n.id);
        if (!pos || pos.bloom <= 0.02 || pos.alpha <= 0.01) continue;

        const size = n.size * (0.45 + 0.55 * pos.bloom);
        drawArchitecturalNode(
          pos.x,
          pos.y,
          size,
          n.form,
          n.color,
          n.glow,
          pos.bloom * pos.alpha,
          n.flare
        );

        if (pos.bloom < 0.96) {
          ctx.strokeStyle = `rgba(34, 211, 238, ${((1 - pos.bloom) * 0.45 * pos.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, size + pos.bloom * 16, 0, Math.PI * 2);
          ctx.stroke();
        }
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
