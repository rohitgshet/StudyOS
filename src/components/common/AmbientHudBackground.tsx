import React, { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

/**
 * Global Holographic HUD ambient background:
 * subtle starfield, perspective grid floor, and aurora gradient with mouse parallax.
 * Automatically pauses when tab is hidden and simplifies on low-end / reduced-motion devices.
 */
export const AmbientHudBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme, reduceEffects } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowEnd = (navigator.hardwareConcurrency || 4) <= 2 || window.innerWidth < 768;
    const starCount = reduceEffects || prefersReduced ? 22 : isLowEnd ? 32 : 68;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.4 + 0.4,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.14,
      alpha: Math.random() * 0.55 + 0.2,
    }));

    const pointer = { x: 0, y: 0 };
    const onMouseMove = (e: MouseEvent) => {
      pointer.x = (e.clientX / width - 0.5) * 18;
      pointer.y = (e.clientY / height - 0.5) * 14;
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;

    const draw = () => {
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      const isDark = theme === 'dark';

      // Perspective HUD grid floor at bottom 32%
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.065)' : 'rgba(14, 165, 233, 0.06)';
      ctx.lineWidth = 1;
      const horizonY = height * 0.72;
      const cols = 14;
      for (let i = -cols; i <= cols; i++) {
        const topX = width / 2 + i * (width / 24) - pointer.x * 0.4;
        const botX = width / 2 + i * (width / 7) - pointer.x;
        ctx.beginPath();
        ctx.moveTo(topX, horizonY);
        ctx.lineTo(botX, height);
        ctx.stroke();
      }
      for (let r = 0; r < 6; r++) {
        const t = r / 5;
        const y = horizonY + t * t * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Floating HUD star particles
      for (const s of stars) {
        if (!reduceEffects && !prefersReduced) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < 0) s.x = width;
          if (s.x > width) s.x = 0;
          if (s.y < 0) s.y = height;
          if (s.y > height) s.y = 0;
        }

        const px = s.x - pointer.x * (s.r * 0.35);
        const py = s.y - pointer.y * (s.r * 0.35);
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(56, 189, 248, ${s.alpha})`
          : `rgba(14, 165, 233, ${(s.alpha * 0.55).toFixed(2)})`;
        ctx.fill();
      }

      if (!reduceEffects && !prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
    };
  }, [theme, reduceEffects]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Aurora radial glows */}
      <div
        className="absolute -top-32 -right-24 w-[48vw] h-[48vw] rounded-full blur-3xl opacity-70"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(14,165,233,0.12) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-32 -left-24 w-[46vw] h-[46vw] rounded-full blur-3xl opacity-70"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(circle, rgba(245,185,66,0.09) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(245,158,11,0.08) 0%, transparent 70%)',
        }}
      />
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute inset-0 hud-scanlines" />
    </div>
  );
};
