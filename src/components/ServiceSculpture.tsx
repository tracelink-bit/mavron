"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ServiceHero.module.css";

type Point = [number, number, number];

/** An original chrome ribbon, rendered locally without a video or 3D download. */
export function ServiceSculpture({ variant = 0 }: { variant?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef(variant * .48);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let width = 1;
    let height = 1;
    let visible = true;
    let angle = phaseRef.current;
    let last = 0;
    let pointer = 0;
    let scroll = 0;
    const faces = [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [3, 2, 6, 7], [1, 5, 6, 2], [0, 3, 7, 4]];

    function draw() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      const scale = Math.min(width / 610, height / 680);
      const rotation = angle + pointer * .09 + scroll * .3;
      const project = ([x, y, z]: Point): Point => {
        const rx = x * Math.cos(rotation) + z * Math.sin(rotation);
        const rz = -x * Math.sin(rotation) + z * Math.cos(rotation);
        const ry = y * .94 - rz * .34;
        const depth = y * .34 + rz * .94;
        const perspective = 1400 / (1400 + depth);
        return [width * .52 + rx * scale * perspective, height * .5 + ry * scale * perspective, depth];
      };
      const polygons: { points: Point[]; depth: number; face: number; blue: boolean; light: number }[] = [];
      // Upright metal fins follow a rising helix, with separate glass-blue fins.
      for (let i = 0; i < 108; i++) {
        const t = i / 107;
        const theta = t * Math.PI * 4.1;
        const radius = 219 + Math.sin(t * Math.PI) * 13;
        const cy = 333 - t * 666;
        const panelHeight = 80 + 50 * (.5 + .5 * Math.sin(theta * 1.6 + variant));
        const points: Point[] = [];
        for (const [a, y, r] of [
          [-.052, -1, -5], [.052, -1, -5], [.052, 1, -5], [-.052, 1, -5],
          [-.052, -1, 5], [.052, -1, 5], [.052, 1, 5], [-.052, 1, 5],
        ]) points.push(project([Math.cos(theta + a) * (radius + r), cy + y * panelHeight / 2, Math.sin(theta + a) * (radius + r)]));
        for (let f = 0; f < faces.length; f++) {
          const polygon = faces[f].map(index => points[index]);
          const [a, b, c] = polygon;
          if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= 0) continue;
          polygons.push({ points: polygon, depth: polygon.reduce((sum, p) => sum + p[2], 0) / 4, face: f, blue: i % 18 >= 13, light: .5 + .5 * Math.cos(theta - rotation - .7) });
        }
      }
      context.save();
      context.translate(width * .53, height * .92);
      context.scale(1, .14);
      const shadow = context.createRadialGradient(0, 0, 0, 0, 0, 250 * scale);
      shadow.addColorStop(0, "rgba(36,40,48,.17)");
      shadow.addColorStop(1, "rgba(36,40,48,0)");
      context.fillStyle = shadow;
      context.fillRect(-300 * scale, -300 * scale, 600 * scale, 600 * scale);
      context.restore();
      polygons.sort((a, b) => b.depth - a.depth);
      for (const polygon of polygons) {
        const { points, blue, light, face } = polygon;
        context.beginPath();
        points.forEach((p, i) => i ? context.lineTo(p[0], p[1]) : context.moveTo(p[0], p[1]));
        context.closePath();
        const gradient = context.createLinearGradient(points[0][0], points[0][1], points[2][0] + .1, points[2][1]);
        if (blue) {
          gradient.addColorStop(0, "#1A2FFB");
          gradient.addColorStop(.48, `rgba(26,47,251,${.35 + light * .5})`);
          gradient.addColorStop(1, "#1A2FFB");
        } else {
          const base = Math.round(82 + light * 145 - (face > 1 ? 22 : 0));
          gradient.addColorStop(0, `rgb(${base},${base + 3},${base + 8})`);
          gradient.addColorStop(.28, `rgb(${Math.min(250, base + 38)},${Math.min(251, base + 40)},${Math.min(253, base + 43)})`);
          gradient.addColorStop(.65, `rgb(${base},${base + 3},${base + 8})`);
          gradient.addColorStop(1, `rgb(${Math.max(40, base - 38)},${Math.max(43, base - 34)},${Math.max(48, base - 27)})`);
        }
        context.fillStyle = gradient;
        context.fill();
        context.strokeStyle = blue ? "rgba(26,47,251,.6)" : "rgba(245,247,250,.35)";
        context.lineWidth = .65;
        context.stroke();
      }
    }

    function tick(time: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      if (time - last >= 33) {
        angle += Math.min(time - (last || time), 60) * .00009;
        phaseRef.current = angle;
        last = time;
        draw();
      }
      if (!paused && !reduced.matches) frame = requestAnimationFrame(tick);
    }
    function start() {
      if (!frame && visible && !document.hidden) {
        last = 0;
        draw();
        if (!paused && !reduced.matches) frame = requestAnimationFrame(tick);
      }
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; }
    const resize = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width; height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop(); });
    const onVisibility = () => document.hidden ? stop() : start();
    const onPointer = (event: PointerEvent) => { if (!reduced.matches && !paused) pointer = event.clientX / window.innerWidth - .5; };
    const onScroll = () => { if (!reduced.matches && !paused) scroll = Math.min(window.scrollY / height, 1); };
    const onReduced = () => { stop(); start(); };
    resize.observe(canvas); intersection.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    reduced.addEventListener("change", onReduced);
    start();
    return () => { stop(); resize.disconnect(); intersection.disconnect(); document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("pointermove", onPointer); window.removeEventListener("scroll", onScroll); reduced.removeEventListener("change", onReduced); };
  }, [paused, variant]);

  return <div className={styles.art}>
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    <button type="button" className={styles.motionButton} onClick={() => setPaused(value => !value)} aria-pressed={paused} aria-label={paused ? "Play sculpture animation" : "Pause sculpture animation"}>{paused ? "▶ Play motion" : "Ⅱ Pause motion"}</button>
  </div>;
}
