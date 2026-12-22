"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "@/components/motion-provider";

type Flake = {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  sway: number;
  phase: number;
};

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { snow } = useMotion();

  useEffect(() => {
    if (!snow) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let width = 0;
    let height = 0;
    let paused = document.hidden;
    let frame = 0;
    const flakes: Flake[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 700 ? 32 : 62;
      flakes.length = 0;
      for (let index = 0; index < count; index += 1) {
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: 1 + Math.random() * 2.4,
          speed: 0.35 + Math.random() * 1.05,
          alpha: 0.28 + Math.random() * 0.5,
          sway: 0.003 + Math.random() * 0.006,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const draw = (now: number) => {
      if (paused) return;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * 1.15;
        flake.x += Math.sin(now * flake.sway + flake.phase) * 0.35;
        if (flake.y > height + 6) {
          flake.y = -6;
          flake.x = Math.random() * width;
        }
        if (flake.x < -8) flake.x = width + 8;
        if (flake.x > width + 8) flake.x = -8;
        context.globalAlpha = flake.alpha;
        context.fillStyle = "#fffefb";
        context.beginPath();
        context.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) frame = requestAnimationFrame(draw);
    };

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [snow]);

  if (!snow) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30"
      aria-hidden="true"
    />
  );
}
