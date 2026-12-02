import React, { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';

type ConceptVisualKind = 'word-pill' | 'wave-capsule' | 'hexagon' | 'diamond';

interface LivingConceptNode {
  id: number;
  parentId: number | null; // null connects directly to center Mic
  sector: number;
  angle: number;
  distance: number; // radial fraction (0..1)
  kind: ConceptVisualKind;
  label: string;
  color: string;
  glow: string;
  age: number;
  growDuration: number;
  lifeSpan: number;
  fadeDuration: number;
  phase: number;
  bendDir: number;
  flare: number; // 0..1 glow boost triggered on spark arrival
}

interface TailedComet {
  fromId: number | null; // null = center Mic
  toId: number;
  bendDir: number;
  progress: number;
  speed: number;
  color: string;
  glow: string;
}

const CONCEPT_WORDS = [
  'Core Idea',
  'Context',
  'Key Link',
  'Insight',
  'Summary',
  'Pattern',
  'Cause',
  'Example',
  'Concept',
  'Flow',
  'Thesis',
  'Takeaway',
];

const PALETTE = [
  { color: '#22d3ee', glow: 'rgba(34, 211, 238, 0.85)' },
  { color: '#818cf8', glow: 'rgba(129, 140, 248, 0.85)' },
  { color: '#34d399', glow: 'rgba(52, 211, 153, 0.85)' },
  { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.85)' },
  { color: '#c084fc', glow: 'rgba(192, 132, 252, 0.85)' },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Rich continuous 2D Voice-to-Connected-Ideas hero animation.
 * Features a centered microphone framed by a live radial voice spectrum ring,
 * organically sprouting gradient curves with tailed light comets that bloom
 * into varied 2D concept elements (spoken word pills, equalizer capsules,
 * spinning-core hexagons, and diamonds) that fade out naturally as new ideas connect.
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

    let width = container.clientWidth || 560;
    let height = container.clientHeight || 410;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: -999, y: -999, active: false };

    const syncSize = () => {
      width = container.clientWidth || 560;
      height = container.clientHeight || 410;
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
    let wordCursor = 0;
    let colorCursor = 0;
    let shapeCursor = 0;
    const SECTOR_COUNT = 6;

    const nextPalette = () => PALETTE[(colorCursor++) % PALETTE.length];
    const nextWord = () => CONCEPT_WORDS[(wordCursor++) % CONCEPT_WORDS.length];

    const nodes: LivingConceptNode[] = [];
    const comets: TailedComet[] = [];

    const spawnNode = (initialAge = 0): void => {
      const healthyPrimaries = nodes.filter(
        (n) => n.parentId === null && n.lifeSpan - n.age > n.fadeDuration + 1.2
      );

      const createPrimary =
        healthyPrimaries.length < 4 ||
        (healthyPrimaries.length < SECTOR_COUNT && Math.random() < 0.45);

      if (createPrimary && healthyPrimaries.length < SECTOR_COUNT) {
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

        const baseAngle = (sector / SECTOR_COUNT) * Math.PI * 2 - Math.PI * 0.82;
        const angle = baseAngle + (Math.random() - 0.5) * 0.28;
        const pal = nextPalette();
        const primaryKinds: ConceptVisualKind[] = [
          'word-pill',
          'hexagon',
          'word-pill',
          'wave-capsule',
        ];
        const kind = primaryKinds[(shapeCursor++) % primaryKinds.length];

        nodes.push({
          id: nextId++,
          parentId: null,
          sector,
          angle,
          distance: 0.46 + Math.random() * 0.08,
          kind,
          label: nextWord(),
          color: pal.color,
          glow: pal.glow,
          age: initialAge,
          growDuration: 1.4,
          lifeSpan: 9.2 + Math.random() * 3.0,
          fadeDuration: 2.0,
          phase: Math.random() * Math.PI * 2,
          bendDir: Math.random() < 0.5 ? 1 : -1,
          flare: initialAge > 1.2 ? 0.25 : 0,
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
        const angle = parent.angle + side * (0.3 + Math.random() * 0.2);
        const pal = nextPalette();
        const childKinds: ConceptVisualKind[] = [
          'word-pill',
          'diamond',
          'wave-capsule',
          'hexagon',
        ];
        const kind = childKinds[(shapeCursor++) % childKinds.length];

        nodes.push({
          id: nextId++,
          parentId: parent.id,
          sector: parent.sector,
          angle,
          distance: Math.min(0.88, parent.distance + 0.34 + Math.random() * 0.06),
          kind,
          label: nextWord(),
          color: pal.color,
          glow: pal.glow,
          age: initialAge,
          growDuration: 1.25,
          lifeSpan: Math.min(
            parent.lifeSpan - parent.age - 0.35,
            6.8 + Math.random() * 2.5
          ),
          fadeDuration: 1.8,
          phase: Math.random() * Math.PI * 2,
          bendDir: Math.random() < 0.5 ? 1 : -1,
          flare: 0,
        });
      }
    };

    // Pre-seed rich initial state so mixed shapes & words are active immediately
    // while retiring & connecting continuously within ~1.5s
    spawnNode(6.8);
    spawnNode(5.0);
    spawnNode(3.4);
    spawnNode(1.8);
    spawnNode(3.0);
    spawnNode(2.1);
    spawnNode(0.8);

    let spawnTimer = 0.85;
    let cometTimer = 0.9;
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
      const bend = bendDir * 0.16 * len;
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

    const drawNodeVisual = (
      node: LivingConceptNode,
      x: number,
      y: number,
      scale: number,
      alpha: number,
      isHovered: boolean,
      t: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      const hoverBoost = isHovered ? 0.45 : 0;
      const flare = Math.min(1, node.flare + hoverBoost);

      if (node.kind === 'word-pill') {
        ctx.font = '600 11.5px "Plus Jakarta Sans", -apple-system, sans-serif';
        const textW = ctx.measureText(node.label).width;
        const pw = Math.max(76, textW + 30);
        const ph = 28;

        // Ambient glow behind concept pill
        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, pw * 0.65);
        aura.addColorStop(0, node.glow);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha * (0.28 + flare * 0.35);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, pw * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Translucent dark-glass pill body
        ctx.fillStyle = 'rgba(10, 18, 38, 0.92)';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.4 + flare * 0.8;
        ctx.beginPath();
        ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, ph * 0.5);
        ctx.fill();
        ctx.stroke();

        // Small glowing concept indicator dot
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(-pw * 0.5 + 12, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Crisp spoken concept word
        ctx.fillStyle = '#f1f5f9';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(node.label, -pw * 0.5 + 20, 0.5);
      } else if (node.kind === 'wave-capsule') {
        const pw = 56;
        const ph = 26;

        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
        aura.addColorStop(0, node.glow);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha * (0.28 + flare * 0.35);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = 'rgba(10, 18, 38, 0.92)';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.4 + flare * 0.7;
        ctx.beginPath();
        ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, ph * 0.5);
        ctx.fill();
        ctx.stroke();

        // 5 live mini acoustic bars undulating inside the capsule
        ctx.fillStyle = node.color;
        for (let b = 0; b < 5; b++) {
          const bh = 4 + Math.abs(Math.sin(t * 2.8 + node.phase + b * 0.85)) * 10;
          const bx = -14 + b * 7;
          ctx.beginPath();
          ctx.roundRect(bx - 1.3, -bh * 0.5, 2.6, bh, 1.3);
          ctx.fill();
        }
      } else if (node.kind === 'hexagon') {
        const hr = 15;
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        aura.addColorStop(0, node.glow);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha * (0.34 + flare * 0.35);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = 'rgba(9, 16, 36, 0.94)';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.7 + flare * 0.8;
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

        // Slowly rotating inner dashed orbital ring
        ctx.save();
        ctx.rotate(t * 0.55 + node.phase);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 'diamond': crisp rotated diamond junction with luminous core
        const d = 12;
        const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
        aura.addColorStop(0, node.glow);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = alpha * (0.35 + flare * 0.35);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = 'rgba(9, 16, 36, 0.94)';
        ctx.strokeStyle = node.color;
        ctx.lineWidth = 1.65 + flare * 0.7;
        ctx.beginPath();
        ctx.roundRect(-d, -d, d * 2, d * 2, 3.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(0, 0, 3.3, 0, Math.PI * 2);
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
        cometTimer -= dt;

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

        if (spawnTimer <= 0 && nodes.length < 11) {
          spawnNode(0);
          spawnTimer = 1.05 + Math.random() * 0.55;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const spanX = width * 0.44;
      const spanY = height * 0.42;

      // 1. Center Voice Aura + Animated Radial Spectrum Crown around centered Mic
      const centerAura = ctx.createRadialGradient(
        centerX,
        centerY,
        12,
        centerX,
        centerY,
        Math.min(width, height) * 0.5
      );
      centerAura.addColorStop(0, 'rgba(34, 211, 238, 0.2)');
      centerAura.addColorStop(0.45, 'rgba(99, 102, 241, 0.08)');
      centerAura.addColorStop(1, 'rgba(6, 9, 19, 0)');
      ctx.fillStyle = centerAura;
      ctx.beginPath();
      ctx.arc(centerX, centerY, Math.min(width, height) * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // 36-spoke circular voice spectrum gently pulsing around the Mic
      const spokeCount = 36;
      const innerCrown = 35;
      const speechSwell = 0.65 + 0.35 * Math.sin(elapsed * 2.0) * Math.cos(elapsed * 0.9);
      for (let i = 0; i < spokeCount; i++) {
        const theta = (i / spokeCount) * Math.PI * 2 + elapsed * 0.14;
        const barAmp =
          4 +
          (Math.sin(theta * 5 - elapsed * 2.6) * 0.5 + 0.5) * 9 * speechSwell +
          (Math.cos(theta * 3 + elapsed * 1.9) * 0.5 + 0.5) * 5;
        const x1 = centerX + Math.cos(theta) * innerCrown;
        const y1 = centerY + Math.sin(theta) * innerCrown;
        const x2 = centerX + Math.cos(theta) * (innerCrown + barAmp);
        const y2 = centerY + Math.sin(theta) * (innerCrown + barAmp);

        ctx.strokeStyle =
          i % 3 === 0
            ? 'rgba(34, 211, 238, 0.55)'
            : i % 3 === 1
              ? 'rgba(129, 140, 248, 0.5)'
              : 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Slowly rotating dashed subtle compass ring + calm sonar pulses
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-elapsed * 0.18);
      ctx.setLineDash([5, 9]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let r = 0; r < 3; r++) {
        const ringProgress = (elapsed * 0.24 + r / 3) % 1;
        const radius = 34 + ringProgress * 92;
        const alpha = (1 - ringProgress) * 0.25;
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgba(34, 211, 238, ${alpha.toFixed(3)})`
            : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Compute organic 2D coordinates & lifecycles
      const posMap = new Map<
        number,
        {
          x: number;
          y: number;
          alpha: number;
          lineProg: number;
          bloom: number;
          hovered: boolean;
        }
      >();

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const driftX = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.55 + n.phase) * 7;
        const driftY = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.65 + n.phase) * 7;

        let nx = centerX + Math.cos(n.angle) * n.distance * spanX + driftX;
        let ny = centerY + Math.sin(n.angle) * n.distance * spanY + driftY;
        let hovered = false;

        if (pointer.active) {
          const dx = pointer.x - nx;
          const dy = pointer.y - ny;
          const d = Math.hypot(dx, dy);
          if (d < 85) hovered = true;
          if (d > 8 && d < 140) {
            const pull = (1 - d / 140) * 11;
            nx += (dx / d) * pull;
            ny += (dy / d) * pull;
          }
        }

        const lineProg = easeOutCubic(clamp01(n.age / n.growDuration));
        const bloom = easeOutCubic(clamp01((n.age - n.growDuration * 0.7) / 0.55));
        const remaining = n.lifeSpan - n.age;
        const lifeAlpha = remaining < n.fadeDuration ? clamp01(remaining / n.fadeDuration) : 1;

        posMap.set(n.id, { x: nx, y: ny, alpha: lifeAlpha, lineProg, bloom, hovered });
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

      // 3. Curved glowing branches + flowing directional dashed overlays
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dest = posMap.get(n.id);
        if (!dest || dest.lineProg <= 0.01) continue;

        const parentPos = n.parentId !== null ? posMap.get(n.parentId) : null;
        const ax = parentPos ? parentPos.x : centerX;
        const ay = parentPos ? parentPos.y : centerY;
        const { cx, cy } = getControlPoint(ax, ay, dest.x, dest.y, n.bendDir);

        // Soft outer filament halo stroke
        ctx.save();
        ctx.globalAlpha = dest.alpha * (0.14 + n.flare * 0.25);
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 4.5;
        strokePartialQuad(ax, ay, cx, cy, dest.x, dest.y, dest.lineProg);
        ctx.restore();

        // Crisp core connector
        ctx.strokeStyle =
          n.parentId === null
            ? `rgba(34, 211, 238, ${(0.52 * dest.alpha).toFixed(3)})`
            : `rgba(129, 140, 248, ${(0.45 * dest.alpha).toFixed(3)})`;
        ctx.lineWidth = n.parentId === null ? 1.8 : 1.4;
        strokePartialQuad(ax, ay, cx, cy, dest.x, dest.y, dest.lineProg);

        // Flowing synaptic dash trace on mature branches
        if (dest.lineProg > 0.96 && !prefersReducedMotion) {
          ctx.save();
          ctx.setLineDash([4, 14]);
          ctx.lineDashOffset = -elapsed * 22;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.28 * dest.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(cx, cy, dest.x, dest.y);
          ctx.stroke();
          ctx.restore();
        }

        // Drawing spark tip while filament grows outward
        if (dest.lineProg < 0.99) {
          const tipX = evalQuad(ax, cx, dest.x, dest.lineProg);
          const tipY = evalQuad(ay, cy, dest.y, dest.lineProg);
          const tipGlow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 12);
          tipGlow.addColorStop(0, `rgba(255, 255, 255, ${dest.alpha.toFixed(3)})`);
          tipGlow.addColorStop(0.4, n.glow);
          tipGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = tipGlow;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle living cross-links between adjacent outer nodes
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
            if (Math.hypot(pa.x - pb.x, pa.y - pb.y) < spanX * 0.85) {
              ctx.strokeStyle = `rgba(148, 163, 184, ${(
                Math.min(pa.alpha, pb.alpha) * 0.2
              ).toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(pa.x, pa.y);
              ctx.lineTo(pb.x, pb.y);
              ctx.stroke();
            }
          }
        }
      }

      // Interactive cursor links inside the map stage
      if (pointer.active) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const p = posMap.get(n.id);
          if (!p || p.bloom < 0.7 || p.alpha < 0.3) continue;
          const d = Math.hypot(pointer.x - p.x, pointer.y - p.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(34, 211, 238, ${((1 - d / 130) * 0.35 * p.alpha).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }
      }

      // 4. Tailed Luminous Comets racing gently along living branches
      if (!prefersReducedMotion && cometTimer <= 0 && nodes.length > 0 && comets.length < 5) {
        const candidates = nodes.filter((n) => {
          const p = posMap.get(n.id);
          return p && p.bloom > 0.85 && p.alpha > 0.55;
        });
        if (candidates.length > 0) {
          const target = candidates[Math.floor(Math.random() * candidates.length)];
          comets.push({
            fromId: target.parentId,
            toId: target.id,
            bendDir: target.bendDir,
            progress: 0,
            speed: 0.62,
            color: target.color,
            glow: target.glow,
          });
          cometTimer = 0.85 + Math.random() * 0.55;
        }
      }

      for (let c = comets.length - 1; c >= 0; c--) {
        const cm = comets[c];
        if (!prefersReducedMotion) cm.progress += cm.speed * dt;
        const dest = posMap.get(cm.toId);
        if (!dest || dest.alpha < 0.25) {
          comets.splice(c, 1);
          continue;
        }
        if (cm.progress >= 1) {
          const arrivedNode = nodes.find((n) => n.id === cm.toId);
          if (arrivedNode) arrivedNode.flare = 1;
          comets.splice(c, 1);
          continue;
        }

        const parentPos = cm.fromId !== null ? posMap.get(cm.fromId) : null;
        const ax = parentPos ? parentPos.x : centerX;
        const ay = parentPos ? parentPos.y : centerY;
        const { cx, cy } = getControlPoint(ax, ay, dest.x, dest.y, cm.bendDir);

        // Draw 6-step fading tail behind the comet head
        for (let tail = 5; tail >= 0; tail--) {
          const u = Math.max(0, cm.progress - tail * 0.032);
          const sx = evalQuad(ax, cx, dest.x, u);
          const sy = evalQuad(ay, cy, dest.y, u);
          const headFactor = 1 - tail / 6;
          const r = tail === 0 ? 11 : 4.5 * headFactor;

          if (tail === 0) {
            const cg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
            cg.addColorStop(0, '#ffffff');
            cg.addColorStop(0.35, cm.color);
            cg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = cg;
          } else {
            ctx.save();
            ctx.globalAlpha = headFactor * 0.55 * dest.alpha;
            ctx.fillStyle = cm.color;
          }
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
          if (tail !== 0) ctx.restore();
        }
      }

      // 5. Render varied 2D concept elements (word pills, wave capsules, hexagons, diamonds)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pos = posMap.get(n.id);
        if (!pos || pos.bloom <= 0.02 || pos.alpha <= 0.01) continue;

        const scale = 0.55 + 0.45 * pos.bloom + n.flare * 0.06;
        drawNodeVisual(n, pos.x, pos.y, scale, pos.bloom * pos.alpha, pos.hovered, elapsed);

        // Expanding arrival ripple when node connects OR receives a spark flare
        if (pos.bloom < 0.96 || n.flare > 0.35) {
          const rippleProg = pos.bloom < 0.96 ? pos.bloom : 1 - n.flare;
          ctx.strokeStyle = `rgba(34, 211, 238, ${((1 - rippleProg) * 0.42 * pos.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 14 + rippleProg * 20, 0, Math.PI * 2);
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
      className="relative w-full h-[380px] sm:h-[430px] select-none overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Centered 2D Speaking Microphone Origin */}
      <div
        className="
          absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2
          w-14 h-14 rounded-full bg-slate-950/90 border border-cyan-400/80
          shadow-[0_0_32px_-2px_rgba(34,211,238,0.68)]
          flex items-center justify-center pointer-events-none
        "
      >
        <Mic className="w-6 h-6 text-cyan-300" />
      </div>
    </div>
  );
};
