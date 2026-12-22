"use client";

import { useEffect, useRef } from "react";

const colors = ["#9e1b2e", "#1f6b45", "#a6843d", "#e7d3a1"];

export function ConfettiBurst() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "still";
    if (reduce) return;

    const context = canvas.getContext("2d");
    if (!context) return;
    let frame = 0;
    let raf = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const pieces = Array.from({ length: 640 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 6 + Math.random() * 14;
      return {
        x: canvas.width / 2,
        y: canvas.height * 0.22,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        w: 3 + Math.random() * 3,
        h: 8 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)] ?? colors[0],
        spin: Math.random() * Math.PI,
        spinV: (Math.random() - 0.5) * 0.28,
        life: 1,
      };
    });

    const draw = () => {
      frame += 1;
      context.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const piece of pieces) {
        piece.vy += 0.08;
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.vx *= 0.992;
        piece.spin += piece.spinV;
        piece.life -= 0.003;
        if (piece.life <= 0) continue;
        alive = true;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.spin);
        context.globalAlpha = Math.max(piece.life, 0);
        context.fillStyle = piece.color;
        context.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        context.restore();
      }
      if (alive && frame < 360) raf = requestAnimationFrame(draw);
      else context.clearRect(0, 0, canvas.width, canvas.height);
    };

    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-30" aria-hidden />;
}
