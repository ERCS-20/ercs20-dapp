"use client";

import { useEffect, useRef } from "react";

/** particles.js links demo, with a slower drift than the demo's speed 6. */
const COUNT = 80;
const DENSITY_AREA = 800;
const DOT_OPACITY = 0.5;
const DOT_RADIUS = 3;
const LINK_DISTANCE = 150;
const LINK_OPACITY = 0.4;
const LINK_WIDTH = 1;
const SPEED = 1.5;
const REPULSE_DISTANCE = 200;
const REPULSE_VELOCITY = 100;

type Rgb = { r: number; g: number; b: number };

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function targetCount(canvasWidth: number, canvasHeight: number, ratio: number) {
  let area = (canvasWidth * canvasHeight) / 1000;
  if (ratio > 1) area = area / (ratio * 2);
  return Math.max(0, Math.floor((area * COUNT) / DENSITY_AREA));
}

export function SwapNodeMesh() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const probe = document.createElement("canvas");
    probe.width = 1;
    probe.height = 1;
    const probeCtx = probe.getContext("2d", { willReadFrequently: true });

    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let ratio = 1;
    let rgb: Rgb = { r: 0, g: 209, b: 178 };
    let mouse: { x: number; y: number } | null = null;
    let frame = 0;

    const readColor = () => {
      if (!probeCtx) return;
      probeCtx.clearRect(0, 0, 1, 1);
      probeCtx.fillStyle = getComputedStyle(canvas).color;
      probeCtx.fillRect(0, 0, 1, 1);
      const pixel = probeCtx.getImageData(0, 0, 1, 1).data;
      rgb = { r: pixel[0] ?? 0, g: pixel[1] ?? 0, b: pixel[2] ?? 0 };
    };

    const spawn = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.random() - 0.5,
      vy: Math.random() - 0.5,
      radius: Math.random() * DOT_RADIUS,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      ratio = window.devicePixelRatio > 1 ? window.devicePixelRatio : 1;
      canvas.width = Math.max(1, Math.floor(width * ratio));
      canvas.height = Math.max(1, Math.floor(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const next = width > 0 && height > 0 ? targetCount(canvas.width, canvas.height, ratio) : 0;
      if (particles.length > next) particles = particles.slice(0, next);
      while (particles.length < next) particles.push(spawn());
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const moving = !reduce.matches;
      const step = SPEED / 2;

      if (moving) {
        for (const particle of particles) {
          particle.x += particle.vx * step;
          particle.y += particle.vy * step;

          if (particle.x - particle.radius > width) {
            particle.x = -particle.radius;
            particle.y = Math.random() * height;
          } else if (particle.x + particle.radius < 0) {
            particle.x = width + particle.radius;
            particle.y = Math.random() * height;
          }
          if (particle.y - particle.radius > height) {
            particle.y = -particle.radius;
            particle.x = Math.random() * width;
          } else if (particle.y + particle.radius < 0) {
            particle.y = height + particle.radius;
            particle.x = Math.random() * width;
          }

          if (!mouse) continue;
          const dx = particle.x - mouse.x;
          const dy = particle.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 0 || dist > REPULSE_DISTANCE) continue;
          const ratio = dist / REPULSE_DISTANCE;
          const factor = clamp(
            (1 / REPULSE_DISTANCE) * (-ratio * ratio + 1) * REPULSE_DISTANCE * REPULSE_VELOCITY,
            0,
            50,
          );
          particle.x += (dx / dist) * factor;
          particle.y += (dy / dist) * factor;
        }
      }

      ctx.lineWidth = LINK_WIDTH;
      for (let i = 0; i < particles.length; i += 1) {
        const from = particles[i];
        if (!from) continue;
        for (let j = i + 1; j < particles.length; j += 1) {
          const to = particles[j];
          if (!to) continue;
          const dx = from.x - to.x;
          const dy = from.y - to.y;
          const dist = Math.hypot(dx, dy);
          if (dist > LINK_DISTANCE) continue;
          const opacity = LINK_OPACITY - dist / (1 / LINK_OPACITY) / LINK_DISTANCE;
          if (opacity <= 0) continue;
          ctx.strokeStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${opacity})`;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${DOT_OPACITY})`;
      for (const particle of particles) {
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      draw();
      frame = window.requestAnimationFrame(loop);
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      if (reduce.matches || document.hidden) {
        draw();
        return;
      }
      frame = window.requestAnimationFrame(loop);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const onPointerLeave = () => {
      mouse = null;
    };

    const onResize = () => {
      resize();
      if (reduce.matches || document.hidden) draw();
    };

    readColor();
    resize();
    start();

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(canvas);
    const themeObserver = new MutationObserver(() => {
      readColor();
      if (reduce.matches || document.hidden) draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    window.addEventListener("pointermove", onPointerMove);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", start);
    reduce.addEventListener("change", start);

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", start);
      reduce.removeEventListener("change", start);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 -z-10 block h-full w-full"
      style={{ color: "var(--primary)" }}
      aria-hidden
    />
  );
}
