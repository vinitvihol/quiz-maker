import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

const PALETTE = [
  'rgba(240, 90, 40, 0.28)',
  'rgba(255, 179, 71, 0.36)',
  'rgba(255, 158, 94, 0.32)',
  'rgba(248, 200, 212, 0.34)',
];

export default function DustAura({ count = 34, className = '' }) {
  const canvasRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = null;

    const resize = () => {
      const parent = canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : 420;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width, height };
    };

    let dims = resize();

    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * dims.width,
      y: Math.random() * dims.height,
      r: Math.random() * 2.2 + 0.9,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.18,
      color: PALETTE[idx % PALETTE.length],
    }));

    const renderFrame = (animate) => {
      ctx.clearRect(0, 0, dims.width, dims.height);
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        if (animate) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -8) p.x = dims.width + 8;
          if (p.x > dims.width + 8) p.x = -8;
          if (p.y < -8) p.y = dims.height + 8;
          if (p.y > dims.height + 8) p.y = -8;
        }
      }
    };

    if (shouldReduceMotion) {
      renderFrame(false);
    } else {
      const loop = () => {
        renderFrame(true);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    const onResize = () => {
      dims = resize();
      if (shouldReduceMotion) renderFrame(false);
    };

    window.addEventListener('resize', onResize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [count, shouldReduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
