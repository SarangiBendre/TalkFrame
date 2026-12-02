import React, { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';

type NodeShape = 'circle' | 'diamond' | 'hexagon' | 'capsule';

interface LivingMapNode {
  id: number;
  parentId: number | null; // null connects directly to center Mic
  sector: number; // angular sector around center Mic to prevent overlap
  angle: number;
  distance: number; // radial fraction (0..1)
  shape: NodeShape;
  radius: number;
  color: string;
  glow: string;
  age: number; // seconds alive
  growDuration: number; // seconds for incoming filament to extend
  lifeSpan: number; // total seconds before disappearing
  fadeDuration: number; // trailing fade-out window
  phase: number;
  bendDir: number;
}

interface TravelingSpark {
  fromX: number;
  fromY: number;
  cx: number;
  cy: number;
  toX: number;
  toY: number;
  targetNodeId: number;
  progress: number;
  speed: number;
  color: string;
}

const PALETTE = [
  { color: '#22d3ee', glow: 'rgba(34, 211, 238, 0.85)' },
  { color: '#818cf8', glow: 'rgba(129, 140, 248, 0.85)' },
  { color: '#34d399', glow: 'rgba(52, 211, 153, 0.85)' },
  { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.85)' },
  { color: '#c084fc', glow: 'rgba(192, 132, 252, 0.8)' },
];

const SHAPES: NodeShape[] = ['hexagon', 'capsule', 'diamond', 'circle'];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Continuous 2D generative mind-map animation centered around the speaking Mic.
 * Mixes geometric concept shapes (hexagons, diamonds, micro-capsules, circles)
 * that continuously bloom, link, travel with sparks, gently fade out after a
 * natural lifespan, and seamlessly spawn new connections without ever stopping.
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
    let shapeCursor = 0;
    let colorCursor = 0;
    const SECTOR_COUNT = 6;

    const nextPalette = () => PALETTE[(colorCursor++) % PALETTE.length];
    const nextShape = (isPrimary: boolean): NodeShape => {
      const candidate = SHAPES[(shapeCursor++) % SHAPES.length];
      // Primary anchors favor distinct structural forms; children vary across all shapes
      if (isPrimary && candidate === 'circle') {
        return SHAPES[(shapeCursor++) % SHAPES.length];
      }
      return candidate;
    };

    const nodes: LivingMapNode[] = [];
    const sparks: TravelingSpark[] = [];

    const spawnNode = (initialAge = 0): void => {
      // Find primary nodes and count nodes per sector
      const primaries = nodes.filter(
        (n) => n.parentId === null && n.lifeSpan - n.age > n.fadeDuration + 1.2
      );

      // Prefer creating a primary hub if fewer than 4 healthy primary branches exist
      const needPrimary = primaries.length < 4 || Math.random() < 0.42;

      if (needPrimary && primaries.length < SECTOR_COUNT) {
        const usedSectors = new Set(nodes.filter((n) => n.parentId === null).map((n) => n.sector));
        const freeSectors: number[] = [];
        for (let s = 0; s < SECTOR_COUNT; s++) {
          if (!usedSectors.has(s)) freeSectors.push(s);
        }
        const sector =
          freeSectors.length > 0
            ? freeSectors[Math.floor(Math.random() * freeSectors.length)]
            : Math.floor(Math.random() * SECTOR_COUNT);

        const baseAngle = (sector / SECTOR_COUNT) * Math.PI * 2 - Math.PI * 0.85;
        const angle = baseAngle + (Math.random() - 0.5) * 0.34;
        const pal = nextPalette();
        const shape = nextShape(true);

        nodes.push({
          id: nextId++,
          parentId: null,
          sector,
          angle,
          distance: 0.41 + Math.random() * 0.08,
          shape,
          radius: shape === 'capsule' ? 11.5 : 10,
          color: pal.color,
          glow: pal.glow,
          age: initialAge,
          growDuration: 1.45,
          lifeSpan: 9.0 + Math.random() * 3.5,
          fadeDuration: 2.0,
          phase: Math.random() * Math.PI * 2,
          bendDir: Math.random() < 0.5 ? 1 : -1,
        });
        return;
      }

      if (primaries.length > 0) {
        // Attach a sub-concept node branching outward from a healthy primary hub
        const parent =
          primaries.find((p) => nodes.filter((c) => c.parentId === p.id).length < 2) ||
          primaries[Math.floor(Math.random() * primaries.length)];

        const siblings = nodes.filter((c) => c.parentId === parent.id);
        const offsetSign = siblings.length % 2 === 0 ? -1 : 1;
        const angle = parent.angle + offsetSign * (0.28 + Math.random() * 0.22);
        const pal = nextPalette();
        const shape = nextShape(false);

        nodes.push({
          id: nextId++,
          parentId: parent.id,
          sector: parent.sector,
          angle,
          distance: Math.min(0.88, parent.distance + 0.34 + Math.random() * 0.09),
          shape,
          radius: shape === 'capsule' ? 9.5 : 8,
          color: pal.color,
          glow: pal.glow,
          age: initialAge,
          growDuration: 1.35,
          lifeSpan: Math.min(
            parent.lifeSpan - parent.age - 0.3,
            6.8 + Math.random() * 2.5
          ),
          fadeDuration: 1.8,
          phase: Math.random() * Math.PI * 2,
          bendDir: Math.random() < 0.5 ? 1 : -1,
        });
      }
    };

    // Pre-seed living nodes at staggered ages so the map is alive immediately
    // and begins retiring old points & connecting new ones right away
    spawnNode(6.4);
    spawnNode(4.8);
    spawnNode(3.2);
    spawnNode(1.8);
    spawnNode(2.4); // likely branches from early primary
    spawnNode(0.9);

    let spawnTimer = 0.7;
    let sparkTimer = 1.4;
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

    const drawPartialQuad = (
      ax: number,
      ay: number,
      cx: number,
      cy: number,
      bx: number,
      by: number,
      progress: number
    ) => {
      const steps = 22;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let s = 1; s <= steps; s++) {
        const u = (s / steps) * progress;
        ctx.lineTo(evalQuad(ax, cx, bx, u), evalQuad(ay, cy, by, u));
      }
      ctx.stroke();
    };

    const drawConceptShape = (
      x: number,
      y: number,
      r: number,
      shape: NodeShape,
      color: string,
      glow: string,
      alpha: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;

      // Ambient radial aura
      const haloR = r * 2.6;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
      halo.addColorStop(0, glow);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#080e20';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.75;

      if (shape === 'circle') {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2.2, r * 0.38), 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'diamond') {
        const d = r * 1.15;
        const corner = 2.5;
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.roundRect(-d * 0.78, -d * 0.78, d * 1.56, d * 1.56, corner);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, r * 0.32), 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'hexagon') {
        const sides = 6;
        const hr = r * 1.16;
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 - Math.PI / 6;
          const px = x + Math.cos(a) * hr;
          const py = y + Math.sin(a) * hr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Subtle inner core ring inside hexagon
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2.4, r * 0.36), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // 'capsule': sleek pill thought-token containing micro waveform lines
        const cw = r * 3.1;
        const ch = r * 1.45;
        ctx.beginPath();
        ctx.roundRect(x - cw * 0.5, y - ch * 0.5, cw, ch, ch * 0.5);
        ctx.fill();
        ctx.stroke();

        // Minimal inner idea-stroke bars (left dot + 2 structured lines)
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x - cw * 0.27, y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - cw * 0.08, y - 2.2);
        ctx.lineTo(x + cw * 0.28, y - 2.2);
        ctx.moveTo(x - cw * 0.08, y + 2.2);
        ctx.lineTo(x + cw * 0.16, y + 2.2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (!prefersReducedMotion) {
        elapsed += dt;
        spawnTimer -= dt;
        sparkTimer -= dt;

        // Update node ages and remove expired nodes (plus any children attached to expired parents)
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].age += dt;
        }
        for (let i = nodes.length - 1; i >= 0; i--) {
          const n = nodes[i];
          const parentMissing =
            n.parentId !== null && !nodes.some((p) => p.id === n.parentId);
          if (n.age >= n.lifeSpan || parentMissing) {
            nodes.splice(i, 1);
          }
        }

        // Continuously spawn new nodes at calm intervals so map never stops
        if (spawnTimer <= 0 && nodes.length < 11) {
          spawnNode(0);
          spawnTimer = 1.1 + Math.random() * 0.55;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const spanX = width * 0.43;
      const spanY = height * 0.42;

      // 1. Soft center aura around constantly-speaking Mic
      const cadence = 0.65 + 0.35 * Math.sin(elapsed * 2.1) * Math.cos(elapsed * 0.9);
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

      // 2. Continuous slow acoustic ripples + breathing speech halo around centered Mic
      for (let r = 0; r < 3; r++) {
        const ringProgress = (elapsed * 0.25 + r / 3) % 1;
        const radius = 28 + ringProgress * 82;
        const alpha = (1 - ringProgress) * 0.28;
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
            : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const segs = 64;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const ripple =
          Math.sin(theta * 6 - elapsed * 2.2) * 3.2 * cadence +
          Math.cos(theta * 4 + elapsed * 1.6) * 2.0;
        const rr = 34 + ripple;
        const wx = centerX + Math.cos(theta) * rr;
        const wy = centerY + Math.sin(theta) * rr;
        if (s === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.closePath();
      ctx.stroke();

      // Compute effective 2D coordinates & lifecycle opacity for each node
      const posMap = new Map<
        number,
        { x: number; y: number; alpha: number; lineProg: number; bloom: number }
      >();

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const driftX = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.55 + n.phase) * 6;
        const driftY = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.65 + n.phase) * 6;

        let nx = centerX + Math.cos(n.angle) * n.distance * spanX + driftX;
        let ny = centerY + Math.sin(n.angle) * n.distance * spanY + driftY;

        if (pointer.active) {
          const dx = pointer.x - nx;
          const dy = pointer.y - ny;
          const d = Math.hypot(dx, dy);
          if (d > 6 && d < 135) {
            const pull = (1 - d / 135) * 11;
            nx += (dx / d) * pull;
            ny += (dy / d) * pull;
          }
        }

        const lineProg = easeOutCubic(clamp01(n.age / n.growDuration));
        const bloom = easeOutCubic(clamp01((n.age - n.growDuration * 0.72) / 0.6));
        const remaining = n.lifeSpan - n.age;
        const lifeAlpha = remaining < n.fadeDuration ? clamp01(remaining / n.fadeDuration) : 1;

        posMap.set(n.id, { x: nx, y: ny, alpha: lifeAlpha, lineProg, bloom });
      }

      // Cascade parent fade cleanly so no child floats brighter than a disappearing parent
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

      // 3. Draw growing & fading branches connecting Mic -> Hubs -> Sub-nodes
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
            ? `rgba(34, 211, 238, ${(0.48 * dest.alpha).toFixed(3)})`
            : `rgba(129, 140, 248, ${(0.42 * dest.alpha).toFixed(3)})`;
        ctx.lineWidth = n.parentId === null ? 1.85 : 1.35;
        drawPartialQuad(ax, ay, cx, cy, dest.x, dest.y, dest.lineProg);

        // Luminous drawing tip while extending outward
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

      // 4. Occasional subtle cross-link filaments between adjacent living outer nodes
      const healthyOuter = nodes.filter((n) => {
        const p = posMap.get(n.id);
        return n.parentId !== null && p && p.bloom > 0.85 && p.alpha > 0.45;
      });
      for (let i = 0; i < healthyOuter.length; i++) {
        for (let j = i + 1; j < healthyOuter.length; j++) {
          const a = healthyOuter[i];
          const b = healthyOuter[j];
          if (Math.abs(a.sector - b.sector) === 1 || Math.abs(a.sector - b.sector) === SECTOR_COUNT - 1) {
            const pa = posMap.get(a.id)!;
            const pb = posMap.get(b.id)!;
            const d = Math.hypot(pa.x - pb.x, pa.y - pb.y);
            if (d < spanX * 0.85) {
              const linkAlpha = Math.min(pa.alpha, pb.alpha) * 0.22;
              ctx.strokeStyle = `rgba(148, 163, 184, ${linkAlpha.toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(pa.x, pa.y);
              ctx.lineTo(pb.x, pb.y);
              ctx.stroke();
            }
          }
        }
      }

      // 5. Continuous slow sparks streaming from center Mic across living branches
      if (!prefersReducedMotion && sparkTimer <= 0 && nodes.length > 0 && sparks.length < 4) {
        const candidateNodes = nodes.filter((n) => {
          const p = posMap.get(n.id);
          return p && p.bloom > 0.9 && p.alpha > 0.55;
        });
        if (candidateNodes.length > 0) {
          const pick = candidateNodes[Math.floor(Math.random() * candidateNodes.length)];
          const dest = posMap.get(pick.id)!;
          const parentPos = pick.parentId !== null ? posMap.get(pick.parentId) : null;
          const ax = parentPos ? parentPos.x : centerX;
          const ay = parentPos ? parentPos.y : centerY;
          const { cx, cy } = getControlPoint(ax, ay, dest.x, dest.y, pick.bendDir);
          sparks.push({
            fromX: ax,
            fromY: ay,
            cx,
            cy,
            toX: dest.x,
            toY: dest.y,
            targetNodeId: pick.id,
            progress: 0,
            speed: 0.58,
            color: pick.color,
          });
          sparkTimer = 1.2 + Math.random() * 0.6;
        }
      }

      for (let s = sparks.length - 1; s >= 0; s--) {
        const sp = sparks[s];
        if (!prefersReducedMotion) sp.progress += sp.speed * dt;
        const targetPos = posMap.get(sp.targetNodeId);
        if (sp.progress >= 1 || !targetPos || targetPos.alpha < 0.2) {
          sparks.splice(s, 1);
          continue;
        }
        const sx = evalQuad(sp.fromX, sp.cx, sp.toX, sp.progress);
        const sy = evalQuad(sp.fromY, sp.cy, sp.toY, sp.progress);
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 10);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.4, sp.color);
        sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Render each concept node with mixed geometric shapes (hex, diamond, capsule, circle)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pos = posMap.get(n.id);
        if (!pos || pos.bloom <= 0.02 || pos.alpha <= 0.01) continue;

        const r = n.radius * (0.4 + 0.6 * pos.bloom);
        drawConceptShape(
          pos.x,
          pos.y,
          r,
          n.shape,
          n.color,
          n.glow,
          pos.bloom * pos.alpha
        );

        // Soft arrival ripple as each new point connects
        if (pos.bloom < 0.96) {
          ctx.strokeStyle = `rgba(34, 211, 238, ${((1 - pos.bloom) * 0.45 * pos.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r + pos.bloom * 16, 0, Math.PI * 2);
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
