"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ServiceHero.module.css";

/** Bevelled metal and glass panels in a lit studio, animated on the GPU. */
export function ServiceSculpture({ variant = 0 }: { variant?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let dispose = () => {};
    const initialize = async () => {
      const [THREE, { RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([
        import("three"),
        import("three/addons/environments/RoomEnvironment.js"),
        import("three/addons/geometries/RoundedBoxGeometry.js"),
      ]);
      if (cancelled) return;
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setClearColor(0xf5f7fa, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = .95;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, .1, 80);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const studio = new RoomEnvironment();
      const environment = pmrem.fromScene(studio, .04);
      scene.environment = environment.texture;
      scene.environmentIntensity = 1;
      studio.dispose();
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, .7));
      const key = new THREE.DirectionalLight(0xffffff, 2);
      key.position.set(-3, 6, 7); scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 1.5);
      rim.position.set(5, 2, -4); scene.add(rim);

      const chrome = new THREE.MeshStandardMaterial({ color: 0x9ca1aa, metalness: 1, roughness: .25, envMapIntensity: 1.2 });
      const satin = new THREE.MeshStandardMaterial({ color: 0xc0c0c0, metalness: .95, roughness: .3, envMapIntensity: 1.1 });
      const graphite = new THREE.MeshStandardMaterial({ color: 0x242830, metalness: .85, roughness: .27 });
      const glass = new THREE.MeshPhysicalMaterial({ color: 0x1a2ffb, metalness: .15, roughness: .18, transmission: .04, thickness: .2, ior: 1.45, clearcoat: 1, clearcoatRoughness: .1, emissive: 0x1a2ffb, emissiveIntensity: .06 });
      const panelGeometry = new RoundedBoxGeometry(.26, 1, .075, 2, .012);
      panelGeometry.translate(0, .5, 0);
      const sculpture = new THREE.Group();
      sculpture.rotation.set(.04, -.5 + variant * .12, -.1);
      scene.add(sculpture);
      const panels: { mesh: InstanceType<typeof THREE.Mesh>; height: number; phase: number }[] = [];
      const count = 90;
      const turns = Math.PI * 4.1;
      const radius = 2.05;
      const pitch = 5.15;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const theta = t * turns;
        const blue = i % 22 >= 18 && i % 22 <= 20;
        const mesh = new THREE.Mesh(panelGeometry, blue ? glass : i % 11 === 0 ? graphite : i % 3 === 0 ? satin : chrome);
        mesh.position.set(Math.cos(theta) * radius, (t - .5) * pitch, Math.sin(theta) * radius);
        mesh.rotation.y = -theta - Math.PI / 2;
        sculpture.add(mesh);
        panels.push({ mesh, height: .7 + .7 * (.5 + .5 * Math.sin(i * .55)), phase: i * .16 });
      }
      // A continuous folded metal rail makes the panels read as one spiral.
      const railPoints: number[] = [];
      const railIndices: number[] = [];
      const segments = 310;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const theta = t * turns;
        for (const [r, y] of [[radius - .14, -.035], [radius + .14, -.035], [radius + .14, .035], [radius - .14, .035]]) {
          railPoints.push(Math.cos(theta) * r, (t - .5) * pitch + y, Math.sin(theta) * r);
        }
        if (i < segments) for (let j = 0; j < 4; j++) {
          const a = i * 4 + j, b = i * 4 + (j + 1) % 4;
          railIndices.push(a, b, a + 4, b, b + 4, a + 4);
        }
      }
      const railGeometry = new THREE.BufferGeometry();
      railGeometry.setAttribute("position", new THREE.Float32BufferAttribute(railPoints, 3));
      railGeometry.setIndex(railIndices); railGeometry.computeVertexNormals();
      const rail = new THREE.Mesh(railGeometry, chrome); rail.material.side = THREE.DoubleSide;
      sculpture.add(rail);

      let frame = 0;
      let last = 0;
      let elapsed = 0;
      let visible = true;
      let lost = false;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      function render() {
        // Time-based motion has no reset, pointer jumps, or loop seam.
        sculpture.rotation.y = -.5 + variant * .12 + elapsed * .065;
        for (const panel of panels) {
          const wave = .5 + .5 * Math.sin(panel.phase - elapsed * .55);
          const rise = wave * wave * (3 - 2 * wave);
          panel.mesh.scale.y = panel.height * (.35 + .65 * rise);
        }
        renderer.render(scene, camera);
      }
      function tick(time: number) {
        frame = 0;
        if (!visible || document.hidden || lost) return;
        if (last && !pausedRef.current && !reduced.matches) elapsed += Math.min((time - last) / 1000, .05);
        last = time;
        render();
        if (!pausedRef.current && !reduced.matches) frame = requestAnimationFrame(tick);
      }
      function start() {
        if (cancelled || lost || !visible || document.hidden || frame) return;
        last = 0; render();
        if (!pausedRef.current && !reduced.matches) frame = requestAnimationFrame(tick);
      }
      function stop() { cancelAnimationFrame(frame); frame = 0; last = 0; }
      function resize() {
        const rect = canvas!.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        renderer.setSize(rect.width, rect.height, false);
        camera.aspect = rect.width / rect.height;
        // Fit the whole width, while the top and bottom flow out of the hero.
        const distance = Math.max(11.4, 4.7 / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * camera.aspect));
        camera.position.set(0, 2.2, distance);
        camera.lookAt(0, .3, 0);
        camera.updateProjectionMatrix(); render();
      }
      const onVisibility = () => document.hidden ? stop() : start();
      const onMotion = () => { stop(); start(); };
      const onLost = (event: Event) => { event.preventDefault(); lost = true; stop(); setReady(false); };
      const onRestored = () => { lost = false; resize(); setReady(true); start(); };
      const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop(); });
      const sizing = new ResizeObserver(resize);
      observer.observe(canvas!); sizing.observe(canvas!);
      document.addEventListener("visibilitychange", onVisibility);
      canvas!.addEventListener("sculpture-motion", onMotion);
      canvas!.addEventListener("webglcontextlost", onLost);
      canvas!.addEventListener("webglcontextrestored", onRestored);
      reduced.addEventListener("change", onMotion);
      resize(); start(); setReady(true);
      dispose = () => {
        stop(); observer.disconnect(); sizing.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        canvas!.removeEventListener("sculpture-motion", onMotion);
        canvas!.removeEventListener("webglcontextlost", onLost);
        canvas!.removeEventListener("webglcontextrestored", onRestored);
        reduced.removeEventListener("change", onMotion);
        panelGeometry.dispose(); railGeometry.dispose();
        [chrome, satin, graphite, glass].forEach(material => material.dispose());
        environment.dispose(); renderer.dispose();
      };
    };
    initialize().catch(() => { if (!cancelled) setReady(false); });
    return () => { cancelled = true; dispose(); };
  }, [variant]);

  function toggleMotion() {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    canvasRef.current?.dispatchEvent(new Event("sculpture-motion"));
  }

  return <div className={styles.art} data-sculpture-ready={ready}>
    <svg className={styles.fallback} viewBox="0 0 600 800" aria-hidden="true"><defs><linearGradient id={`metal-${variant}`}><stop stopColor="#64748B"/><stop offset=".4" stopColor="#F5F7FA"/><stop offset=".65" stopColor="#C0C0C0"/><stop offset="1" stopColor="#242830"/></linearGradient></defs><path d="M510 -70C-90 100 80 270 470 320S480 550 140 590 80 770 500 870" fill="none" stroke={`url(#metal-${variant})`} strokeWidth="80"/></svg>
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    {ready && <button type="button" className={styles.motionButton} onClick={toggleMotion} aria-pressed={paused} aria-label={paused ? "Play sculpture animation" : "Pause sculpture animation"}>{paused ? "▶ Play motion" : "Ⅱ Pause motion"}</button>}
  </div>;
}
