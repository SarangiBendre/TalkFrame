import React, { useEffect, useRef } from 'react';

interface WebNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  phase: number;
}

/**
 * Full-viewport 2D interactive spider-web background.
 * Renders drifting gossamer filaments that dynamically stretch, flex,
 * and weave live radial connections toward the user's cursor.
 */
export const WebBackgroundCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const mouse = {
      x: width * 0.6,
      y: height * 0.4,
      targetX: width * 0.6,
      targetY: height * 0.4,
      active: false,
    };

    const createNodes = (w: number, h: number): WebNode[] => {
      const area = w * h;
      const count = Math.max(60, Math.min(115, Math.round(area / 12500)));
      const nodes: WebNode[] = [];
      for (let i = 0; i < count; i++) {
        const speed = 0.22 + Math.random() * 0.28;
        const angle = Math.random() * Math.PI * 2;
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          baseRadius: 1.2 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
        });
      }
      return nodes;
    };

    let nodes = createNodes(width, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = createNodes(width, height);
    };

    resize();

    const onMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.active = true;
    };

    const onMouseLeave = () => {
      mouse.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    const linkDistance = 175;
    const cursorDistance = 235;
    let rafId = 0;
    let tick = 0;

    const drawFrame = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, width, height);

      // Smoothly ease tracked cursor so filaments glide silkily
      mouse.x += (mouse.targetX - mouse.x) * 0.14;
      mouse.y += (mouse.targetY - mouse.y) * 0.14;

      if (mouse.active) {
        const glow = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          cursorDistance * 1.15
        );
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.085)');
        glow.addColorStop(0.55, 'rgba(99, 102, 241, 0.04)');
        glow.addColorStop(1, 'rgba(6, 9, 19, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, cursorDistance * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute effective display coordinates (gently pulled toward cursor)
      const displayX = new Float32Array(nodes.length);
      const displayY = new Float32Array(nodes.length);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReducedMotion) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < -20) n.x = width + 20;
          if (n.x > width + 20) n.x = -20;
          if (n.y < -20) n.y = height + 20;
          if (n.y > height + 20) n.y = -20;
        }

        let px = n.x;
        let py = n.y;

        if (mouse.active) {
          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14 && dist < cursorDistance) {
            const pull = (1 - dist / cursorDistance) * 0.18;
            px += dx * pull;
            py += dy * pull;
          }
        }

        displayX[i] = px;
        displayY[i] = py;
      }

      // 1. Spider-web neighbor filaments
      ctx.lineWidth = 0.9;
      for (let i = 0; i < nodes.length; i++) {
        const ax = displayX[i];
        const ay = displayY[i];

        for (let j = i + 1; j < nodes.length; j++) {
          const bx = displayX[j];
          const by = displayY[j];
          const dx = ax - bx;
          const dy = ay - by;
          const dist = Math.hypot(dx, dy);

          if (dist < linkDistance) {
            const strength = 1 - dist / linkDistance;
            let nearCursor = false;
            if (mouse.active) {
              const midDist = Math.hypot((ax + bx) * 0.5 - mouse.x, (ay + by) * 0.5 - mouse.y);
              nearCursor = midDist < cursorDistance * 0.85;
            }

            ctx.strokeStyle = nearCursor
              ? `rgba(56, 189, 248, ${(strength * 0.42).toFixed(3)})`
              : `rgba(148, 163, 184, ${(strength * 0.21).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      // 2. Dynamic spider-web anchor strands radiating to cursor
      if (mouse.active) {
        for (let i = 0; i < nodes.length; i++) {
          const px = displayX[i];
          const py = displayY[i];
          const dist = Math.hypot(px - mouse.x, py - mouse.y);
          if (dist < cursorDistance) {
            const factor = 1 - dist / cursorDistance;
            ctx.lineWidth = 0.85 + factor * 0.85;
            ctx.strokeStyle = `rgba(99, 102, 241, ${(factor * 0.55).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(px, py);
            ctx.stroke();
          }
        }
      }

      // 3. Softly breathing web junction dots
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const px = displayX[i];
        const py = displayY[i];
        const pulse = prefersReducedMotion ? 1 : 0.85 + 0.25 * Math.sin(tick * 2 + n.phase);
        const distCursor = mouse.active ? Math.hypot(px - mouse.x, py - mouse.y) : Infinity;
        const boost = distCursor < cursorDistance ? (1 - distCursor / cursorDistance) * 0.65 : 0;

        ctx.fillStyle =
          boost > 0.1
            ? `rgba(34, 211, 238, ${(0.52 + boost * 0.45).toFixed(3)})`
            : 'rgba(148, 163, 184, 0.42)';
        ctx.beginPath();
        ctx.arc(px, py, n.baseRadius * pulse + boost * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};
