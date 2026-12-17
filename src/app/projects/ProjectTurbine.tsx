"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./projects.module.css";

const vaneCount = 88;

// Local X follows the length of a vane. Roll each vane about its tangent
// so the wave travels through the metal while the opening stays centred.
const vertexShader = `
  uniform float phase;
  uniform float sweep;
  uniform float travel;
  varying vec3 vNormal, vLocal;
  varying float vPulse, vKey;

  void main() {
    float a = 6.2831853 * float(gl_InstanceID) / ${vaneCount}.0 + travel;
    vec3 radial = vec3(cos(a), sin(a), 0.);
    vec3 axis = vec3(0., 0., 1.);
    vec3 tangent = cross(radial, axis);
    float roll = -.45*cos(a) + .43*sin(a) - .53*sin(3.*a + phase);
    vec3 blade = radial*cos(roll) + axis*sin(roll);
    vec3 up = cross(tangent, blade);
    float lean = .31*cos(a) + .18*sin(phase);
    mat3 basis = mat3(blade, up*cos(lean)-tangent*sin(lean), tangent*cos(lean)+up*sin(lean));

    vLocal = position;
    vec3 p = position;
    p.y += .065*(p.x*p.x - 1.);
    vec3 n = vec3(normal.x - .13*p.x*normal.y, normal.yz);
    vec3 point = radial * 2.44 + basis * (p + vec3(.98, 0., 0.));
    vNormal = normalMatrix * basis * normalize(n);
    vPulse = exp(21.*(cos(a - sweep)-1.));
    vKey = .5 + .5*cos(a+.24);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.);
  }
`;

const fragmentShader = `
  uniform vec3 enamel;
  uniform float light;
  varying vec3 vNormal, vLocal;
  varying float vPulse, vKey;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 r = reflect(vec3(0.,0.,-1.), n);
    float face = smoothstep(.026, .041, abs(vLocal.z));
    float tip = length(vec2(max(abs(vLocal.x)-.72,0.),vLocal.y));
    float rim = smoothstep(.248,.279,tip);
    // Soft studio strips reflected in the rolled edges and brushed faces.
    float strip = pow(max(0., dot(r,normalize(vec3(-.55,.82,.42)))), 13.);
    float fill = pow(max(0., dot(r,normalize(vec3(.78,.5,-.42)))), 5.);
    float broad = .5 + .5*n.y;
    float exposure = smoothstep(.04,.28,tip);
    float occlusion = mix(.24+.6*exposure, 1., max(rim,1.-face));
    float grain = vLocal.y*264.;
    float brush = 1.+.14*sin(grain)*(1.-smoothstep(1.,3.,fwidth(grain)));
    float sheen = smoothstep(-.68,.85,n.y*.85 - n.x*.5);
    float power = (.022 + .27*broad*broad + strip*1.4 + fill*.46 + face*(.07+.98*sheen)) * occlusion;
    power *= .29 + .91*vKey;
    vec3 colour = enamel * power * brush;
    colour += vec3(.31,.44,.66) * (strip+.28*fill) * (.12+.88*rim);
    colour += vec3(.065,.095,.26) * rim * broad * broad;
    float beam = exp(-8.*vLocal.x*vLocal.x - 97.*pow(abs(vLocal.y-.13),2.));
    colour += vPulse * (enamel * (.35 + beam*1.85) + vec3(.42,.8,1.) * beam);
    gl_FragColor = vec4(colour * light,1.);
    #include <colorspace_fragment>
  }
`;

export function ProjectTurbine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motion = useRef<(() => void) | null>(null);
  const paused = useRef(false);
  const [isPaused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};
    async function mount(target: HTMLCanvasElement) {
      const THREE = await import("three");
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ canvas: target, antialias: true, alpha: true });
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-4, 4, 2, -2, .1, 30);
      camera.position.z = 12;

      // The profile has rounded end caps and a separate small rolled bevel.
      const shape = new THREE.Shape();
      shape.moveTo(-.72, -.26);
      for (let i = 1; i <= 16; i++) shape.lineTo(-.72 + i * 1.44 / 16, -.26);
      shape.absarc(.72, 0, .26, -Math.PI / 2, Math.PI / 2, false);
      for (let i = 1; i <= 16; i++) shape.lineTo(.72 - i * 1.44 / 16, .26);
      shape.absarc(-.72, 0, .26, Math.PI / 2, Math.PI * 1.5, false);
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: .042, bevelSize: .021, bevelThickness: .021, bevelSegments: 4, curveSegments: 10,
      });
      geometry.center();
      const uniforms = {
        phase: { value: 0 }, sweep: { value: 0 }, travel: { value: 0 }, light: { value: 0 },
        enamel: { value: new THREE.Color(0x1a2ffb) },
      };
      const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms });
      const ring = new THREE.InstancedMesh(geometry, material, vaneCount);
      ring.frustumCulled = false;
      scene.add(ring);

      let frame = 0;
      let last = 0;
      let time = 0;
      let visible = true;
      let lost = false;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      function draw() {
        const t = reduced.matches ? 6 : time;
        const turn = THREE.MathUtils.smootherstep(t, .15, 5.3);
        const drift = Math.max(0, t - 5.3);
        uniforms.phase.value = .99 - 8.6*(1-turn) + .32*Math.sin(drift*.54);
        uniforms.travel.value = -.51*turn - .027*t;
        uniforms.sweep.value = 5.2 - 9.08*turn - .19*Math.sin(drift*.66);
        uniforms.light.value = .22 + .78*THREE.MathUtils.smoothstep(t, .2, 3.9);
        ring.rotation.set(-1.12 + .032*Math.sin(t*.55), 0, .36 + .04*turn, "ZXY");
        renderer.render(scene, camera);
      }
      function tick(now: number) {
        if (last) time += Math.min(.1, (now - last)/1000);
        last = now;
        draw();
        frame = requestAnimationFrame(tick);
      }
      function sync() {
        cancelAnimationFrame(frame);
        last = 0;
        if (disposed || lost || !visible || document.hidden) return;
        draw();
        if (!paused.current && !reduced.matches) frame = requestAnimationFrame(tick);
      }
      function resize() {
        const { clientWidth: w, clientHeight: h } = target;
        if (!w || !h || lost) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(3000000/(w*h))));
        renderer.setSize(w, h, false);
        const halfHeight = THREE.MathUtils.clamp(4.06*h/w, 1.9, 2.74);
        camera.top = halfHeight;
        camera.bottom = -halfHeight;
        camera.right = halfHeight*w/h;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
        sync();
      }
      function onLost(event: Event) {
        event.preventDefault();
        lost = true;
        setReady(false);
        sync();
      }
      function onRestore() {
        lost = false;
        resize();
        setReady(true);
      }
      const sizing = new ResizeObserver(resize);
      const visibility = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      motion.current = sync;
      cleanup = () => {
        cancelAnimationFrame(frame);
        motion.current = null;
        sizing.disconnect();
        visibility.disconnect();
        reduced.removeEventListener("change", sync);
        document.removeEventListener("visibilitychange", sync);
        target.removeEventListener("webglcontextlost", onLost);
        target.removeEventListener("webglcontextrestored", onRestore);
        ring.dispose();
        material.dispose();
        geometry.dispose();
        renderer.dispose();
      };
      sizing.observe(target);
      visibility.observe(target);
      reduced.addEventListener("change", sync);
      document.addEventListener("visibilitychange", sync);
      target.addEventListener("webglcontextlost", onLost);
      target.addEventListener("webglcontextrestored", onRestore);
      resize();
      setReady(true);
    }
    mount(canvas).catch(() => { if (!disposed) setReady(false); });
    return () => { disposed = true; cleanup(); };
  }, []);

  function toggle() {
    paused.current = !paused.current;
    setPaused(paused.current);
    motion.current?.();
  }

  return (
    <>
      <canvas ref={canvasRef} className={styles.turbine} data-ready={ready} aria-hidden="true" />
      {ready && (
        <button className={styles.motion} type="button" onClick={toggle} aria-pressed={isPaused}>
          {isPaused ? "▶ Play motion" : "Ⅱ Pause motion"}
        </button>
      )}
    </>
  );
}
