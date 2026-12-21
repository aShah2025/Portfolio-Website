"use client";

import { useEffect, useRef, useState } from "react";
import { buildAirfield, flightAt, FT, smooth, TOUCHDOWN } from "./airfield";
import { disposeFlightModel, loadCessna172 } from "./cessna172";

// The end of the flight. The page opens on a painting of the Cessna that breaks into ASCII as you scroll
// away; here the same aircraft flies the approach in ASCII, and the painting comes back from the wheels
// outward the moment they touch the runway. Scrolling flies it.

const RAMP = " .,:;i!+*#%@";

const VERTEX = "void main() { gl_Position = vec4(position.xy, 0., 1.); }";
// Turns the rendered scene into characters: one atlas glyph per cell, denser where the scene is darker.
const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D tScene, tPlane, tGlyphs;
uniform vec2 uSize, uCell, uFocus;
uniform float uGlyphs, uReveal, uTop, uBottom;
uniform vec3 uPaper;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Linear light to screen colour, rolling off only the very brightest highlights.
vec3 display(vec3 c) {
  c = max(c, 0.);
  c = mix(c, .75 + .25 * (1. - exp(-(c - .75) / .25)), step(.75, c));
  return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
}
float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
void main() {
  vec2 px = gl_FragCoord.xy, cell = floor(px / uCell), mid = (cell + .5) * uCell;
  vec3 photo = display(texture2D(tScene, px / uSize).rgb);

  vec3 c = vec3(0.);
  float body = 0.;
  for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) {
    vec2 at = (cell + (vec2(float(i), float(j)) + .5) / vec2(2., 3.)) * uCell / uSize;
    c += display(texture2D(tScene, at).rgb) / 6.; body += texture2D(tPlane, at).r / 6.;
  }
  float L = lum(c), sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  // A little grain, so even tones read as texture and not as ruled lines.
  float land = clamp((.86 - L) * 1.3 + (hash(cell + 3.) - .5) * .2, 0., 1.);
  float craft = .42 + .58 * (1. - L);
  float ink = mix(land, craft, step(.3, body));
  float index = floor(clamp(ink, 0., .999) * uGlyphs);
  vec2 g = fract(px / uCell);
  float mark = texture2D(tGlyphs, vec2((index + g.x) / uGlyphs, g.y)).r;
  // White paint would vanish on paper, so the airframe is inked in the site's blue and keeps its red.
  vec3 blue = mix(vec3(.10, .17, .32), vec3(.42, .54, .74), L);
  vec3 airframe = mix(blue, c * vec3(.92, .62, .55), smoothstep(.22, .42, sat));
  vec3 tint = mix(c * .66, airframe, step(.3, body));
  vec3 text = mix(mix(uPaper, c, .16 * (1. - step(.3, body))), tint, mark);

  // The painting spreads from the aircraft, cell by cell.
  float away = length((mid - uFocus) / uSize.y);
  float edge = uReveal * 2.3 - away - hash(cell) * .32;
  vec3 col = mix(text, photo, step(0., edge));
  col = mix(col, mix(uPaper, vec3(.77, .33, .18), mark), step(-.035, edge) * (1. - step(0., edge)) * step(.001, uReveal));

  float y = px.y / uSize.y;
  col = mix(uPaper, col, smoothstep(0., .5 * uTop + .0001, 1. - y + (hash(cell + 7.) - .5) * .12 * uTop));
  col = mix(uPaper, col, smoothstep(0., uBottom + .0001, y));
  gl_FragColor = vec4(col, 1.);
}`;

const stage = (p: number) =>
  p < TOUCHDOWN * 0.8 ? "On final, runway 09" : p < TOUCHDOWN ? "Flaring" : p < TOUCHDOWN + 0.1 ? "Touchdown" : p < 0.985 ? "Rolling out" : "Landed";

export default function Landing() {
  const section = useRef<HTMLElement>(null), canvasRef = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLParagraphElement>(null), status = useRef<HTMLSpanElement>(null), numbers = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = section.current, canvas = canvasRef.current;
    if (!host || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sky = document.querySelector<HTMLElement>("canvas.sky");
    let disposed = false, visible = false, started = false, raf = 0;
    let shown = reduced ? 1 : 0, last = 0, wrote = "";
    let render: ((p: number, time: number, top: number) => void) | null = null;
    const disposers: (() => void)[] = [];

    // 0 as the airfield comes into view, 1 a little before the footer starts to push it away.
    const target = (r: DOMRect, H: number) => (reduced ? 1 : Math.min(1, Math.max(0, (H * 0.45 - r.top) / Math.max(1, (r.height - H) * 0.93 + H * 0.45))));

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      const r = host.getBoundingClientRect(), H = window.innerHeight;
      // The plane that follows the page hands over to this one.
      if (sky) sky.style.opacity = String(1 - smooth(H, H * 0.45, r.top));
      // Ease toward the scroll position, with a top speed so a hard flick still shows the landing.
      const step = (target(r, H) - shown) * (1 - Math.exp(-dt * 7)), most = dt * 0.5;
      shown += reduced ? target(r, H) - shown : Math.max(-most * 2, Math.min(most, step));
      render?.(shown, now / 1000, Math.min(1, Math.max(0, r.top / H)));
      // The readout belongs to the pinned scene, so it waits until the scene has settled into place.
      if (hud.current) hud.current.style.opacity = String(1 - smooth(0, H * 0.06, r.top));
      const f = flightAt(shown), down = shown >= 0.985;
      const text = `${stage(shown)}|${down ? "" : `${Math.round(f.height * FT)} ft  ${Math.round(f.knots)} kt`}`;
      if (text !== wrote && status.current && numbers.current) {
        wrote = text;
        const [state, reading] = text.split("|");
        status.current.textContent = state; numbers.current.textContent = reading;
      }
      if (visible && !reduced && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && !disposed) raf = requestAnimationFrame(frame); };

    const start = async () => {
      const [THREE, { RoomEnvironment }] = await Promise.all([import("three"), import("three/examples/jsm/environments/RoomEnvironment.js"), document.fonts.ready]);
      const { plane, prop } = await loadCessna172(THREE);
      if (disposed) return;
      const small = Math.min(window.innerWidth, window.innerHeight) < 700;
      const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
      disposers.push(() => gl.dispose());
      gl.autoClear = false; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
      const field = buildAirfield(THREE, plane, small);
      disposers.push(field.dispose, () => disposeFlightModel(THREE, plane));
      const pmrem = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), env = pmrem.fromScene(room, 0.04);
      room.dispose(); pmrem.dispose(); disposers.push(() => env.dispose());
      field.scene.environment = env.texture; field.scene.environmentIntensity = 0.55;

      const camera = new THREE.PerspectiveCamera(33, 1, 0.5, 2600);
      const full = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
      const mask = new THREE.WebGLRenderTarget(1, 1), flat = new THREE.MeshBasicMaterial({ color: "#fff" });
      const glyphs = document.createElement("canvas"), atlas = new THREE.CanvasTexture(glyphs);
      atlas.minFilter = THREE.LinearFilter; atlas.generateMipmaps = false;
      const u = {
        tScene: { value: full.texture }, tPlane: { value: mask.texture }, tGlyphs: { value: atlas },
        uSize: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2() }, uFocus: { value: new THREE.Vector2() },
        uGlyphs: { value: RAMP.length }, uReveal: { value: 0 }, uTop: { value: 0 }, uBottom: { value: 0.1 },
        uPaper: { value: new THREE.Vector3(253 / 255, 252 / 255, 249 / 255) },
      };
      const post = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u, depthTest: false, depthWrite: false });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), screen = new THREE.Scene(); quad.frustumCulled = false; screen.add(quad);
      disposers.push(() => { full.dispose(); mask.dispose(); flat.dispose(); atlas.dispose(); post.dispose(); quad.geometry.dispose(); });

      let ratio = Math.min(small ? 2 : 1.6, window.devicePixelRatio || 1), slow = 0, W = 0, H = 0;
      const resize = () => {
        W = canvas.clientWidth; H = canvas.clientHeight;
        gl.setPixelRatio(ratio); gl.setSize(W, H, false);
        const w = canvas.width, h = canvas.height;
        full.setSize(w, h); mask.setSize(Math.ceil(w / 3), Math.ceil(h / 3));
        camera.aspect = w / h;
        const size = (W < 700 ? 4.8 : Math.max(6, Math.min(9, W / 200))) * ratio;
        const mono = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "ui-monospace";
        const g = glyphs.getContext("2d")!, font = `600 ${size}px ${mono}, ui-monospace, Menlo, monospace`;
        g.font = font;
        const cw = Math.round(g.measureText("M").width), ch = Math.round(size * 1.12);
        glyphs.width = cw * RAMP.length; glyphs.height = ch;
        g.fillStyle = "#000"; g.fillRect(0, 0, glyphs.width, ch); g.fillStyle = "#fff"; g.font = font; g.textBaseline = "middle";
        [...RAMP].forEach((c, i) => g.fillText(c, i * cw, ch * 0.54));
        atlas.dispose(); atlas.needsUpdate = true;
        u.uSize.value.set(w, h); u.uCell.value.set(cw, ch);
        kick();
      };
      const at = new THREE.Vector3();
      let before = 0;
      render = (p, time, top) => {
        // If the machine can't keep up, drop resolution once rather than stutter.
        const ms = time * 1000 - before; before = time * 1000;
        if (ratio > 1 && ms < 200) { slow += ms > 30 ? 1 : -slow * 0.1; if (slow > 25) { ratio = 1; resize(); } }
        field.pose(p, reduced ? 0 : time, camera);
        prop.rotation.z = reduced || p >= 0.999 ? 0.35 : time * (p < TOUCHDOWN ? 47 : 47 - 30 * smooth(TOUCHDOWN, 1, p));
        at.copy(plane.position).project(camera);
        u.uFocus.value.set((at.x + 1) / 2 * canvas.width, (at.y + 1) / 2 * canvas.height);
        u.uReveal.value = smooth(TOUCHDOWN - 0.005, 0.84, p) ** 1.3; u.uTop.value = top;
        gl.setRenderTarget(full); gl.clear(); gl.render(field.scene, camera);
        const fog = field.scene.fog, shadows = gl.shadowMap.autoUpdate;
        field.scene.overrideMaterial = flat; field.scene.fog = null; gl.shadowMap.autoUpdate = false; camera.layers.set(1);
        gl.setRenderTarget(mask); gl.clear(); gl.render(field.scene, camera);
        field.scene.overrideMaterial = null; field.scene.fog = fog; gl.shadowMap.autoUpdate = shadows; camera.layers.set(0);
        gl.setRenderTarget(null); gl.render(screen, camera);
      };
      window.addEventListener("resize", resize); disposers.push(() => window.removeEventListener("resize", resize));
      resize();
      canvas.dataset.ready = "";
    };

    // Build it a couple of screens before it's needed, not while the hero is still loading.
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return;
      started = true; near.disconnect();
      start().catch((error: unknown) => { if (!disposed) { console.warn("3D landing unavailable; showing a still instead", error); setFailed(true); } });
    }, { rootMargin: "250% 0px" });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: "10% 0px" });
    near.observe(host); seen.observe(host);
    window.addEventListener("scroll", kick, { passive: true });
    document.addEventListener("visibilitychange", kick);
    return () => {
      disposed = true; cancelAnimationFrame(raf); near.disconnect(); seen.disconnect();
      window.removeEventListener("scroll", kick); document.removeEventListener("visibilitychange", kick);
      while (disposers.length) disposers.pop()!();
      sky?.style.removeProperty("opacity");
    };
  }, []);

  return (
    <section className="airfield" ref={section} aria-label="Landing">
      <div className="airfield-stage">
        {failed
          // eslint-disable-next-line @next/next/no-img-element -- a plain still, only fetched when WebGL is missing
          ? <img src="/models/landing.webp" alt="A red and white Cessna 172 stopped on runway 09 at sunset" />
          : <canvas ref={canvasRef} role="img" aria-label="A red and white Cessna 172 lands on runway 09 at sunset as you scroll" />}
        {!failed && <p className="airfield-hud" ref={hud} aria-hidden="true"><span ref={status}>On final, runway 09</span><span ref={numbers} /></p>}
      </div>
    </section>
  );
}
