"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { PROFILE } from "@/content/profile";
import { bustPoints } from "./geometry";

/**
 * The hero: Ayush as a bust made of dots, in real 3D.
 *
 * - On load the dots swarm in from a slab of static and settle into the bust.
 * - It turns a little toward the pointer, and breathes.
 * - Scrolling dives the camera into the face; the dots burst outward and thin out into the noise the
 *   next section (the case-study story) starts from.
 * - The model is /models/ayush-head.glb when it exists, a mannequin until then.
 * - Text is real DOM (the page's h1); the canvas is decoration.
 */
const INTRO_MS = 2600;

const vertex = /* glsl */ `
uniform float uForm;
uniform float uDive;
uniform float uTime;
uniform float uSize;
uniform float uPixel;
uniform float uMax;
uniform vec3 uLight;
attribute vec3 aStart;
attribute vec3 aNormal;
attribute float aSeed;
varying float vA;
varying float vSig;

void main() {
  float f = smoothstep(0.0, 1.0, clamp(uForm * 1.6 - aSeed * 0.6, 0.0, 1.0));
  vec3 p = mix(aStart, position, f);
  p += aNormal * sin(uTime * 1.3 + aSeed * 40.0) * 0.006;

  float d = smoothstep(0.0, 1.0, clamp(uDive * 1.5 - aSeed * 0.5, 0.0, 1.0));
  p += (aNormal * 2.2 + (aStart - position) * 0.7) * d * d;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  vec3 n = normalize(normalMatrix * aNormal);
  float lit = clamp(dot(n, normalize(uLight)), 0.0, 1.0);
  float facing = clamp(n.z * 0.5 + 0.5, 0.0, 1.0);
  vA = mix(0.22, 1.0, lit) * mix(0.12, 1.0, facing) * mix(0.4, 1.0, f) * (1.0 - smoothstep(0.45, 0.9, uDive));
  vSig = step(0.95, aSeed);
  gl_PointSize = min(uMax, uSize * uPixel * (0.75 + aSeed * 0.5) / -mv.z);
}
`;

const fragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uSig;
varying float vA;
varying float vSig;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  gl_FragColor = vec4(mix(uInk, uSig, vSig), vA);
}
`;

const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

export default function Bust() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const text = textRef.current;
    if (!section || !canvas || !text) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the text still stands on its own
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
    const group = new THREE.Group();
    scene.add(group);

    const uniforms = {
      uForm: { value: reduce ? 1 : 0 },
      uDive: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: 0.016 },
      uPixel: { value: 1 },
      uMax: { value: 6 },
      uLight: { value: new THREE.Vector3(-0.5, 0.7, 1) },
      uInk: { value: new THREE.Color("#15171c") },
      uSig: { value: new THREE.Color("#e8492c") },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
    });
    let geometry: THREE.BufferGeometry | null = null;
    let points: THREE.Points | null = null;

    let vw = 0;
    let vh = 0;
    let narrow = false;
    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      narrow = vw < 768;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      uniforms.uMax.value = 3.2 * dpr;
      renderer.setSize(vw, vh, false);
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      // pixels per world unit at distance 1
      uniforms.uPixel.value = (vh * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    };
    resize();

    let cancelled = false;
    let born = 0;
    const count = window.innerWidth < 768 ? 14000 : 26000;
    bustPoints(count).then((b) => {
      if (cancelled) return;
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(b.target, 3));
      geometry.setAttribute("aStart", new THREE.BufferAttribute(b.start, 3));
      geometry.setAttribute("aNormal", new THREE.BufferAttribute(b.normal, 3));
      geometry.setAttribute("aSeed", new THREE.BufferAttribute(b.seed, 1));
      points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      group.add(points);
      born = performance.now();
      section.dataset.model = b.real ? "real" : "stand-in";
    });

    // pointer: the bust turns a little toward it
    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    const onPointer = (e: PointerEvent) => {
      aim.x = (e.clientX / vw) * 2 - 1;
      aim.y = (e.clientY / vh) * 2 - 1;
    };
    if (!reduce) window.addEventListener("pointermove", onPointer, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(section);

    let raf = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const rect = section.getBoundingClientRect();
      const dive = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - vh)));
      const dv = ease(dive);

      if (points && !reduce) uniforms.uForm.value = Math.min(1, (now - born) / INTRO_MS);
      uniforms.uDive.value = dive;
      uniforms.uTime.value = reduce ? 0 : now / 1000;

      look.x += (aim.x - look.x) * 0.05;
      look.y += (aim.y - look.y) * 0.05;
      const sway = reduce ? 0 : Math.sin(now / 3200) * 0.12;
      group.rotation.y = sway + look.x * 0.45 * (1 - dv);
      group.rotation.x = look.y * 0.14 * (1 - dv);

      // framing: beside the text on wide screens, above it on phones; centred as we dive
      const off = narrow ? { x: 0, y: 1.6 } : { x: 1.55, y: -0.1 };
      group.position.set(off.x * (1 - dv), off.y * (1 - dv), 0);
      camera.position.set(0, 0.35 * dv, (narrow ? 10.5 : 7.4) - (narrow ? 9.4 : 6.3) * dv);
      camera.lookAt(0, 0.35 * dv, 0);

      renderer.render(scene, camera);

      const t = 1 - ease((dive - 0.04) / 0.28);
      text.style.opacity = t.toFixed(3);
      text.style.transform = `translateY(${(-dive * 80).toFixed(1)}px)`;
      text.style.visibility = t < 0.02 ? "hidden" : "visible";

      kick();
    };
    function kick() {
      if (!raf) raf = requestAnimationFrame(frame);
    }
    kick();

    let timer: number | undefined;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (Math.abs(window.innerWidth - vw) > 2 || Math.abs(window.innerHeight - vh) > 120) resize();
      }, 120);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      window.clearTimeout(timer);
      geometry?.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section ref={sectionRef} id="top" aria-labelledby="hero-name" className="relative h-[240vh]">
      <div className="sticky top-0 h-dvh overflow-clip">
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />
        <div
          ref={textRef}
          className="absolute inset-x-5 bottom-[max(28px,5dvh)] md:inset-x-auto md:bottom-auto md:left-[max(32px,5vw)] md:top-1/2 md:w-[min(46vw,640px)] md:-translate-y-1/2"
        >
          <div>
            <p className="label flex flex-wrap items-center gap-x-3 text-muted">
              <span className="text-signal">{PROFILE.credential}</span>
              <span aria-hidden className="h-px w-6 bg-rule" />
              <span>{PROFILE.location}</span>
            </p>
            <h1 id="hero-name" className="mt-3 text-[clamp(3.2rem,8.4vw,8rem)] font-black leading-[0.86] tracking-[-0.055em]">
              Ayush
              <br />
              Kakkar<span className="text-signal">.</span>
            </h1>
            <p className="mt-4 text-2xl font-bold tracking-tight md:mt-6 md:text-3xl">{PROFILE.role}</p>
            <p className="mt-2 max-w-lg text-[1.05rem] leading-relaxed text-ink-2 md:text-lg">
              {PROFILE.line} <span className="text-ink">{PROFILE.now}</span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#contact"
                className="group inline-flex items-center gap-2.5 rounded-md bg-signal px-5 py-3 font-semibold text-white shadow-[0_10px_24px_-12px_rgba(232,73,44,.9)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-signal-dark"
              >
                Get in touch
                <span aria-hidden className="size-1.5 rounded-full bg-white transition-transform group-hover:scale-150" />
              </a>
              <a
                href="#story"
                className="inline-flex items-center rounded-md border-2 border-ink bg-paper/70 px-5 py-2.5 font-semibold transition-colors hover:bg-ink hover:text-paper"
              >
                See the work
              </a>
            </div>
          </div>
        </div>
        <p className="label pointer-events-none absolute bottom-6 right-[max(20px,5vw)] hidden items-center gap-2 text-muted md:flex">
          <span aria-hidden className="inline-block size-1.5 animate-bounce rounded-full bg-signal" />
          Scroll to dive in
        </p>
      </div>
    </section>
  );
}
