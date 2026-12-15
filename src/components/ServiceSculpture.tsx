"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ServiceHero.module.css";

/** Bevelled electric-blue panels in a lit studio, animated on the GPU. */
export function ServiceSculpture({ variant = 0 }: { variant?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);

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
      renderer.toneMappingExposure = .85;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(47, 1, .1, 80);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const studio = new RoomEnvironment();
      // Dark studio flags interrupt the softbox reflections on the blue panel faces.
      const flagGeometry = new THREE.BoxGeometry(1, 1, 1);
      const flagMaterial = new THREE.MeshBasicMaterial({ color: 0x191d22 });
      for (const [x, y, z, width, height, tilt] of [
        [-6, 2, 8, 8, 10, -.3], [6, -2, 7, 5, 11, .24], [4, 2, -8, 7, 9, -.15],
      ]) {
        const flag = new THREE.Mesh(flagGeometry, flagMaterial);
        flag.position.set(x, y, z);
        flag.scale.set(width, height, .1);
        flag.rotation.z = tilt;
        studio.add(flag);
      }
      const environment = pmrem.fromScene(studio, .04);
      scene.environment = environment.texture;
      scene.environmentIntensity = .5;
      studio.dispose();
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight(0x1a2ffb, 0x071426, .7));
      const key = new THREE.DirectionalLight(0x1a2ffb, 2);
      key.position.set(-3, 6, 7); scene.add(key);
      const rim = new THREE.DirectionalLight(0x1a2ffb, 1.5);
      rim.position.set(5, 2, -4); scene.add(rim);

      const polishedBlue = new THREE.MeshStandardMaterial({ color: 0x1a2ffb, toneMapped: false, metalness: .88, roughness: .28 });
      const brushedBlue = new THREE.MeshPhysicalMaterial({ color: 0x1a2ffb, toneMapped: false, metalness: .8, roughness: .38, anisotropy: .48 });
      const deepBlue = new THREE.MeshStandardMaterial({ color: 0x1a2ffb, toneMapped: false, metalness: .95, roughness: .32, envMapIntensity: .55 });
      const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x1a2ffb, toneMapped: false, metalness: .94, roughness: .3, clearcoat: 0, clearcoatRoughness: .22 });
      // Fine rolling marks vary the gloss across the metal without a texture download.
      const grainSize = 128;
      const grain = new Uint8Array(grainSize * grainSize * 4);
      for (let y = 0; y < grainSize; y++) {
        for (let x = 0; x < grainSize; x++) {
          const grainValue = Math.round(190 + 34 * Math.sin(y * 37.6) + 17 * Math.sin(y * 8.7 + x * .11));
          grain.set([255, grainValue, 255, 255], (y * grainSize + x) * 4);
        }
      }
      const brushed = new THREE.DataTexture(grain, grainSize, grainSize);
      brushed.magFilter = THREE.LinearFilter;
      brushed.minFilter = THREE.LinearMipmapLinearFilter;
      brushed.generateMipmaps = true;
      brushed.needsUpdate = true;
      brushedBlue.roughnessMap = brushed;
      polishedBlue.roughnessMap = brushed;
      // A diffused inset behind the brushed face catches light across the front bend.
      const glowSize = 96;
      const pixels = new Uint8Array(glowSize * glowSize * 4);
      for (let y = 0; y < glowSize; y++) {
        for (let x = 0; x < glowSize; x++) {
          const distance = Math.hypot((x - 48) / 51, (y - 29) / 71);
          const light = Math.max(0, 1 - distance) ** .8;
          const offset = (y * glowSize + x) * 4;
          pixels.set([44 * light, 84 * light, 255 * light, 255], offset);
        }
      }
      const diffuser = new THREE.DataTexture(pixels, glowSize, glowSize);
      diffuser.magFilter = THREE.LinearFilter;
      diffuser.minFilter = THREE.LinearFilter;
      diffuser.needsUpdate = true;
      lacquer.emissive.setHex(0x1a2ffb);
      lacquer.emissiveIntensity = .3;
      lacquer.emissiveMap = diffuser;
      const panelGeometry = new RoundedBoxGeometry(1, 1, 1, 2, .012);
      panelGeometry.translate(0, .5, 0);
      const sculpture = new THREE.Group();
      scene.add(sculpture);
      const turns = Math.PI * 3;
      const radius = 3.15;
      const pitch = 4.32;
      const base = -3.66;
      const angleAt = (t: number) => Math.PI - t * turns;
      const widths = [.48, .32, .55, .8, .34, .64, .47, .37, .95];
      const panels: {
        transform: InstanceType<typeof THREE.Object3D>;
        t: number;
        height: number;
        slope: number;
        material: InstanceType<typeof THREE.Material>;
      }[] = [];
      // Stagger the seams and heights across three concentric tracks.
      for (let row = 0; row < 3; row++) {
        const trackRadius = radius - row * .285;
        const length = turns * trackRadius;
        for (let edge = 0, i = row * 3; edge < length; i++) {
          const width = Math.min(widths[i % widths.length], length - edge);
          const t = (edge + width / 2) / length;
          const angle = angleAt(t);
          const transform = new THREE.Object3D();
          transform.position.set(trackRadius * Math.cos(angle), base + t * pitch, trackRadius * Math.sin(angle));
          transform.rotation.y = Math.PI / 2 - angle;
          transform.scale.set(width * .973, 1, .28);
          const rise = THREE.MathUtils.smoothstep(t, .57, .9);
          const variation = .22 * Math.sin(i * 1.7) + .13 * Math.cos(i * 3.1);
          const height = (.59 + .25 * (1 - THREE.MathUtils.smoothstep(t, .2, .4)) + 1.02 * rise + variation) * (1 + row * .18);
          const lit = t > .73 && t < .94 && i % 5 < 2;
          const metal = i % 5 === 3 ? deepBlue : i % 3 === 0 ? polishedBlue : brushedBlue;
          panels.push({ transform, t, height, slope: pitch / length, material: lit ? lacquer : metal });
          edge += width;
        }
      }
      panels.sort((a, b) => a.t - b.t);
      // Batch the panels by finish, so the moving ribbon costs four draw calls.
      const batches = [polishedBlue, brushedBlue, deepBlue, lacquer].map(material => {
        const members = panels.filter(panel => panel.material === material);
        const mesh = new THREE.InstancedMesh(panelGeometry, material, members.length);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        sculpture.add(mesh);
        return { members, mesh };
      });
      let frame = 0;
      let last = 0;
      let elapsed = 0;
      let visible = true;
      let lost = false;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      function render() {
        // Raise the plates in sequence from the bottom bend to the foreground.
        const time = reduced.matches ? 5 : elapsed;
        const front = .15 + time / 3.4;

        sculpture.rotation.y = .022 * Math.sin(time * .4);
        for (const { members, mesh } of batches) {
          let shown = 0;
          for (const panel of members) {
            if (panel.t > front) break;
            const lift = THREE.MathUtils.smootherstep(front - panel.t, 0, .18);
            const drift = .96 + .04 * Math.sin(11 * panel.t - time * .65);
            const transform = panel.transform;
            transform.scale.y = Math.max(.001, panel.height * lift * drift);
            transform.updateMatrix();
            // Keep both bottom corners seated on the inclined rail.
            transform.matrix.elements[1] = transform.scale.x * panel.slope;
            mesh.setMatrixAt(shown++, transform.matrix);
          }
          mesh.count = shown;
          mesh.instanceMatrix.needsUpdate = true;
        }
        renderer.render(scene, camera);
      }
      function tick(time: number) {
        frame = 0;
        if (!visible || document.hidden || lost) return;
        if (last && !pausedRef.current && !reduced.matches) elapsed += Math.min((time - last) / 1000, .1);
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
        // Frame a close section of the helix. Its ends continue beyond the hero.
        camera.fov = 21.5;
        camera.aspect = THREE.MathUtils.clamp(rect.width / rect.height, 1.04, 1.10);
        camera.position.set(-.51, -.52, 16);
        camera.lookAt(-.51, .16, 0);
        camera.updateProjectionMatrix(); render();
      }
      const onVisibility = () => document.hidden ? stop() : start();
      const onMotion = () => { stop(); start(); };
      const onLost = (event: Event) => { event.preventDefault(); lost = true; stop(); setFallback(true); setReady(false); };
      const onRestored = () => { lost = false; resize(); setReady(true); setFallback(false); start(); };
      const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop(); });
      const sizing = new ResizeObserver(resize);
      dispose = () => {
        stop(); observer.disconnect(); sizing.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        canvas!.removeEventListener("sculpture-motion", onMotion);
        canvas!.removeEventListener("webglcontextlost", onLost);
        canvas!.removeEventListener("webglcontextrestored", onRestored);
        reduced.removeEventListener("change", onMotion);
        panelGeometry.dispose();
        batches.forEach(({ mesh }) => mesh.dispose());
        [polishedBlue, brushedBlue, deepBlue, lacquer].forEach(material => material.dispose());
        diffuser.dispose(); brushed.dispose(); environment.dispose(); renderer.dispose();
      };
      // Prepare every finish before starting the reveal clock on a cold page load.
      await renderer.compileAsync(scene, camera);
      if (cancelled) return;
      observer.observe(canvas!); sizing.observe(canvas!);
      document.addEventListener("visibilitychange", onVisibility);
      canvas!.addEventListener("sculpture-motion", onMotion);
      canvas!.addEventListener("webglcontextlost", onLost);
      canvas!.addEventListener("webglcontextrestored", onRestored);
      reduced.addEventListener("change", onMotion);
      resize(); start(); setReady(true);
    };
    initialize().catch(() => { if (!cancelled) { setReady(false); setFallback(true); } });
    return () => { cancelled = true; dispose(); };
  }, [variant]);

  function toggleMotion() {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    canvasRef.current?.dispatchEvent(new Event("sculpture-motion"));
  }

  return <div className={styles.art} data-sculpture-ready={ready} data-fallback={fallback}>
    <svg className={styles.fallback} viewBox="0 0 600 800" aria-hidden="true"><defs><linearGradient id={`metal-${variant}`}><stop stopColor="#071426"/><stop offset=".4" stopColor="#1A2FFB"/><stop offset=".65" stopColor="#1A2FFB"/><stop offset="1" stopColor="#071426"/></linearGradient></defs><path d="M510 -70C-90 100 80 270 470 320S480 550 140 590 80 770 500 870" fill="none" stroke={`url(#metal-${variant})`} strokeWidth="80"/></svg>
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    {ready && <button type="button" className={styles.motionButton} onClick={toggleMotion} aria-pressed={paused} aria-label={paused ? "Play sculpture animation" : "Pause sculpture animation"}>{paused ? "▶ Play motion" : "Ⅱ Pause motion"}</button>}
  </div>;
}
