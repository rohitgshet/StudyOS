import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { TextReveal } from '../motion';
import { sound } from '../../lib/sound';

interface CinematicIntroProps {
  onComplete: () => void;
}

/**
 * ~3s GSAP-orchestrated cinematic opening:
 * 1. Particles converge ("assemble") toward the center emblem.
 * 2. Arc-reactor rings spin up + shockwave expands.
 * 3. Tagline "The Operating System for Students" reveals letter-by-letter.
 * 4. Screen warps/zooms into the workspace.
 */
export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringOuterRef = useRef<HTMLDivElement>(null);
  const ringInnerRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const shockwaveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // 70 particles starting scattered around the viewport and converging to center
    const particles = Array.from({ length: 70 }, (_, i) => {
      const angle = (i / 70) * Math.PI * 2 + Math.random() * 0.4;
      const dist = Math.max(width, height) * (0.35 + Math.random() * 0.45);
      return {
        sx: width / 2 + Math.cos(angle) * dist,
        sy: height / 2 + Math.sin(angle) * dist,
        tx: width / 2 + Math.cos(angle) * 28,
        ty: height / 2 + Math.sin(angle) * 28,
        r: Math.random() * 2.2 + 1,
        gold: i % 4 === 0,
      };
    });

    const progressObj = { p: 0 };
    let rafId = 0;

    const drawParticles = () => {
      ctx.clearRect(0, 0, width, height);
      const p = progressObj.p;
      for (const pt of particles) {
        const x = pt.sx + (pt.tx - pt.sx) * p;
        const y = pt.sy + (pt.ty - pt.sy) * p;
        const alpha = Math.min(1, 0.25 + p * 0.75) * (1 - Math.max(0, (p - 0.85) * 5));
        ctx.beginPath();
        ctx.arc(x, y, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = pt.gold
          ? `rgba(245, 185, 66, ${alpha.toFixed(2)})`
          : `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(drawParticles);
    };
    rafId = requestAnimationFrame(drawParticles);

    const tl = gsap.timeline({
      onStart: () => {
        sound.playPowerUp();
      },
      onComplete: () => {
        sessionStorage.setItem('studyos_intro_played', 'true');
        onComplete();
      },
    });

    tl.to(progressObj, { p: 1, duration: 1.05, ease: 'power3.inOut' }, 0)
      .fromTo(
        coreRef.current,
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.75, ease: 'back.out(1.7)' },
        0.55
      )
      .fromTo(
        ringOuterRef.current,
        { scale: 0.5, opacity: 0, rotation: -120 },
        { scale: 1, opacity: 1, rotation: 180, duration: 1.3, ease: 'power2.out' },
        0.45
      )
      .fromTo(
        ringInnerRef.current,
        { scale: 0.5, opacity: 0, rotation: 120 },
        { scale: 1, opacity: 1, rotation: -180, duration: 1.3, ease: 'power2.out' },
        0.5
      )
      .fromTo(
        shockwaveRef.current,
        { scale: 0.3, opacity: 0.9 },
        { scale: 3.4, opacity: 0, duration: 0.85, ease: 'power2.out' },
        1.0
      )
      .to(
        containerRef.current,
        { scale: 1.08, opacity: 0, duration: 0.45, ease: 'power2.in' },
        2.55
      );

    return () => {
      cancelAnimationFrame(rafId);
      tl.kill();
    };
  }, [onComplete]);

  const handleSkip = () => {
    sessionStorage.setItem('studyos_intro_played', 'true');
    onComplete();
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-[#05060A] text-[#F1F5F9] flex flex-col items-center justify-center overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Shockwave ring */}
      <div
        ref={shockwaveRef}
        className="absolute w-36 h-36 rounded-full border-2 border-hud-cyan/70 shadow-hud-cyan pointer-events-none opacity-0"
      />

      {/* Arc-Reactor Emblem */}
      <div className="relative flex items-center justify-center w-40 h-40">
        <div
          ref={ringOuterRef}
          className="absolute inset-0 rounded-full border border-dashed border-hud-cyan/60 shadow-hud-cyan"
        />
        <div
          ref={ringInnerRef}
          className="absolute inset-4 rounded-full border-2 border-hud-gold/55 border-t-transparent border-b-transparent"
        />
        <div
          ref={coreRef}
          className="w-20 h-20 rounded-2xl bg-[#0B0F19]/90 border border-hud-cyan/60 shadow-hud-cyan flex items-center justify-center backdrop-blur-xl"
        >
          <span className="font-heading font-bold text-2xl text-hud-gradient">S•</span>
        </div>
      </div>

      {/* Title & Letter-by-letter Tagline */}
      <div className="mt-6 text-center relative z-10 px-4">
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-hud-gradient">
          AI StudyOS
        </h1>
        <p className="text-xs sm:text-sm font-mono text-hud-cyan/90 mt-2 tracking-wider">
          <TextReveal text="The Operating System for Students" delay={0.95} stagger={0.022} />
        </p>
      </div>

      <button
        onClick={handleSkip}
        className="absolute bottom-8 right-8 px-4 py-1.5 rounded-full text-xs font-mono text-muted-foreground hover:text-foreground border border-hud-cyan/25 hover:border-hud-cyan/60 bg-[#0B0F19]/80 backdrop-blur-md transition-colors z-20"
      >
        Skip Intro →
      </button>
    </div>
  );
};
