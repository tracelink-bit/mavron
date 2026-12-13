"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ServiceHero.module.css";

/** Bevelled metal and glass panels in a lit studio, animated on the GPU. */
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
      renderer.toneMappingExposure = .95;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(47, 1, .1, 80);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const studio = new RoomEnvironment();
      // Dark studio flags interrupt the softbox reflections on the broad silver faces.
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
      scene.environmentIntensity = 1;
      studio.dispose();
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, .7));
      const key = new THREE.DirectionalLight(0xffffff, 2);
      key.position.set(-3, 6, 7); scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 1.5);
      rim.position.set(5, 2, -4); scene.add(rim);

      const chrome = new THREE.MeshStandardMaterial({ color: 0xd0d2d5, metalness: .96, roughness: .21 });
      const satin = new THREE.MeshPhysicalMaterial({ color: 0xc0c0c0, metalness: .88, roughness: .34, anisotropy: .48 });
      const graphite = new THREE.MeshStandardMaterial({ color: 0x51565d, metalness: .9, roughness: .26 });
      const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x1a2ffb, metalness: .36, roughness: .22, clearcoat: 1, clearcoatRoughness: .13 });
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
      satin.roughnessMap = brushed;
      chrome.roughnessMap = brushed;
      const panelGeometry = new RoundedBoxGeometry(1, 1, 1, 3, .028);
      panelGeometry.translate(0, .5, 0);
      const sculpture = new THREE.Group();
      sculpture.rotation.z = -.034;
      scene.add(sculpture);
      const turns = Math.PI * 3.25;
      const radius = 2.78;
      const pitch = 5.15;
      const length = turns * radius;
      const angleAt = (t: number) => 2.35 - t * turns;
      const widths = [.82, .48, .69, 1.08, .55, .91, .65];
      const panels: { transform: InstanceType<typeof THREE.Object3D>; t: number; height: number; material: InstanceType<typeof THREE.Material> }[] = [];
      for (let edge = 0, i = 0; edge < length; i++) {
        const width = Math.min(widths[i % widths.length], length - edge);
        const t = (edge + width / 2) / length;
        const angle = angleAt(t);
        const transform = new THREE.Object3D();
        transform.position.set(radius * Math.cos(angle), (t - .5) * pitch, radius * Math.sin(angle));
        transform.rotation.y = Math.PI / 2 - angle;
        transform.scale.set(width * .965, 1, .45 + .12 * Math.cos(i * 1.7));
        panels.push({
          transform, t, height: .9 + .38 * Math.sin(i * 1.31) + .17 * Math.cos(i * .71),
          material: i % 13 === 6 ? lacquer : i % 9 === 3 ? graphite : i % 3 === 0 ? chrome : satin,
        });
        edge += width;
      }
      // Batch the panels by finish, so the moving ribbon costs four draw calls.
      const batches = [chrome, satin, graphite, lacquer].map(material => {
        const members = panels.filter(panel => panel.material === material);
        const mesh = new THREE.InstancedMesh(panelGeometry, material, members.length);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        sculpture.add(mesh);
        return { members, mesh };
      });
      // A continuous folded metal rail makes the panels read as one spiral.
      const railPoints: number[] = [];
      const railIndices: number[] = [];
      const segments = 310;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const theta = angleAt(t);
        for (const [r, y] of [[radius - .25, -.06], [radius + .25, -.06], [radius + .25, 0], [radius - .25, 0]]) {
          railPoints.push(Math.cos(theta) * r, (t - .5) * pitch + y, Math.sin(theta) * r);
        }
        if (i < segments) for (let j = 0; j < 4; j++) {
          const a = i * 4 + j, b = i * 4 + (j + 1) % 4;
          railIndices.push(a, a + 4, b, b, a + 4, b + 4);
        }
      }
      const railGeometry = new THREE.BufferGeometry();
      railGeometry.setAttribute("position", new THREE.Float32BufferAttribute(railPoints, 3));
      railGeometry.setIndex(railIndices); railGeometry.computeVertexNormals();
      const rail = new THREE.Mesh(railGeometry, chrome);
      sculpture.add(rail);

      let frame = 0;
      let last = 0;
      let elapsed = 0;
      let visible = true;
      let lost = false;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      function render() {
        // A single moving front traces the rail, then raises each plate from its seat.
        const time = reduced.matches ? 5 : elapsed;
        const front = time / 3.25;
        railGeometry.setDrawRange(0, Math.min(segments, Math.ceil(front * segments)) * 24);
        sculpture.rotation.y = variant * .055 + time * .057;
        for (const { members, mesh } of batches) {
          let shown = 0;
          for (const panel of members) {
            if (panel.t > front) break;
            const lift = THREE.MathUtils.smootherstep(front - panel.t, 0, .24);
            const drift = .96 + .04 * Math.sin(11 * panel.t - time * .65);
            const transform = panel.transform;
            transform.scale.y = Math.max(.001, panel.height * lift * drift);
            transform.updateMatrix();
            // Keep both bottom corners seated on the inclined rail.
            transform.matrix.elements[1] = transform.scale.x * pitch / length;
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
        camera.aspect = rect.width / rect.height;
        // Fit the nearest face as well as the centreline in a narrow viewport.
        const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
        const horizontalFov = Math.atan(Math.tan(halfFov) * camera.aspect);
        const distance = Math.max(10.65, (radius + .38) / Math.sin(horizontalFov));
        camera.position.set(0, 1.6, distance);
        camera.lookAt(0, .32, 0);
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
        panelGeometry.dispose(); railGeometry.dispose();
        batches.forEach(({ mesh }) => mesh.dispose());
        [chrome, satin, graphite, lacquer].forEach(material => material.dispose());
        brushed.dispose(); environment.dispose(); renderer.dispose();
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
    <svg className={styles.fallback} viewBox="0 0 600 800" aria-hidden="true"><defs><linearGradient id={`metal-${variant}`}><stop stopColor="#64748B"/><stop offset=".4" stopColor="#F5F7FA"/><stop offset=".65" stopColor="#C0C0C0"/><stop offset="1" stopColor="#242830"/></linearGradient></defs><path d="M510 -70C-90 100 80 270 470 320S480 550 140 590 80 770 500 870" fill="none" stroke={`url(#metal-${variant})`} strokeWidth="80"/></svg>
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    {ready && <button type="button" className={styles.motionButton} onClick={toggleMotion} aria-pressed={paused} aria-label={paused ? "Play sculpture animation" : "Pause sculpture animation"}>{paused ? "▶ Play motion" : "Ⅱ Pause motion"}</button>}
  </div>;
}
