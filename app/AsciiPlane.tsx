"use client";

import { useEffect, useRef } from "react";
import { SCENES } from "./asciiScenes";
import { SCREENS, drawScreen } from "./screens";
import { disposeFlightModel, loadCessna172 } from "./cessna172";

const TAU = Math.PI * 2;

// More light means more ink; at this scale the tonal colour and glyph density work together.
const RAMP = ".,:;i!+*#%@";
const SCRAMBLE = "/?<>%*#@+=:;";
// Lighter ramp for the sky, so the ASCII painting reads as texture rather than a wall of characters.
const SKY = "%*+=-:;,. ";
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// A seeded random generator so the painting comes out the same on every visit.
const seeded = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The backdrop for the painted intro: a sunset sky with a low sun, banks of soft cloud lit from below, and
// thousands of faint brush strokes for texture.
function paintSky(W: number, H: number) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!, rnd = seeded(7), u = Math.max(W, H) / 1400;
  const g = c.createLinearGradient(0, 0, 0, H);
  [[0, "#86a6d6"], [0.38, "#b4cae6"], [0.64, "#f1dfc6"], [0.82, "#f2c6a2"], [1, "#e9b493"]].forEach(([o, col]) => g.addColorStop(o as number, col as string));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.2, H * 0.74, 0, W * 0.2, H * 0.74, W * 0.55);
  sun.addColorStop(0, "rgba(255,226,170,.85)"); sun.addColorStop(0.15, "rgba(255,200,140,.45)"); sun.addColorStop(1, "rgba(255,180,120,0)");
  c.fillStyle = sun; c.fillRect(0, 0, W, H);
  const blob = (x: number, y: number, r: number, col: string, a: number) => {
    const b = c.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(1, `rgba(${col},0)`);
    c.save(); c.translate(x, y); c.scale(1.8, 0.7); c.translate(-x, -y); c.fillStyle = b; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  };
  for (let i = 0; i < 260; i++) {
    const band = rnd() < 0.5 ? 0.3 : 0.62, x = rnd() * W, y = H * (band + (rnd() - 0.5) * 0.22), r = (40 + rnd() * 130) * u;
    blob(x, y + r * 0.25, r, "150,120,140", 0.06 + rnd() * 0.06);
    blob(x, y, r * 0.85, y > H * 0.5 ? "255,214,180" : "240,236,240", 0.18 + rnd() * 0.22);
  }
  c.lineCap = "round";
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * W, y = rnd() * H, len = (6 + rnd() * 22) * u, a = (rnd() - 0.5) * 0.5;
    c.strokeStyle = rnd() < 0.5 ? `rgba(255,245,230,${0.03 + rnd() * 0.05})` : `rgba(40,30,60,${0.02 + rnd() * 0.04})`;
    c.lineWidth = (1 + rnd() * 3) * u;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
  }
  // Matte the painting into the paper: the bottom is fully transparent before the edge, and the sides
  // dissolve so no rectangular boundary is left behind.
  c.globalCompositeOperation = "destination-in";
  const down = c.createLinearGradient(0, 0, 0, H);
  [[0, 1], [0.5, 1], [0.64, 0.86], [0.76, 0.55], [0.87, 0.18], [0.95, 0]].forEach(([o, a]) => down.addColorStop(o, `rgba(0,0,0,${a})`));
  c.fillStyle = down; c.fillRect(0, 0, W, H);
  const side = c.createLinearGradient(0, 0, W, 0);
  [[0, 0], [0.06, 1], [0.94, 1], [1, 0]].forEach(([o, a]) => side.addColorStop(o, `rgba(0,0,0,${a})`));
  c.fillStyle = side; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "source-over";
  return cv;
}

// Cache the tiny characters once at device resolution. Drawing atlas tiles avoids asking the browser to
// shape tens of thousands of strings every frame as the denser grid animates.
const GLYPHS = [...new Set(`${RAMP}${SCRAMBLE}${SKY}-|/\\_()`)].join("");
const SAMPLE = 2;
const FRAME_MS = 1000 / 30;
// A pre-rendered still of the plane in its opening pose, for browsers without WebGL. The numbers are
// its size and centre in world units, measured at the origin's distance from the camera.
const STILL = { src: "/models/cessna-172.webp", width: 7.985, height: 3.333, cx: 0.08, cy: 0.091 };
const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error(`Unable to load ${src}`)); image.src = src;
});

export default function AsciiPlane({ stunt, focus }: { stunt: { current: number }; focus: { current: string | null } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let disposed = false, raf = 0;
    const disposers: (() => void)[] = [];
    const cleanup = () => { while (disposers.length) disposers.pop()!(); };
    // Paint the sky straight away, so the hero isn't blank paper while three.js and the model download.
    let earlySky: HTMLCanvasElement | null = null;
    if (window.scrollY < window.innerHeight) {
      const w = window.innerWidth, h = window.innerHeight, r = Math.min(2, window.devicePixelRatio || 1);
      earlySky = paintSky(w, h);
      canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
      ctx.setTransform(r, 0, 0, r, 0, 0); ctx.drawImage(earlySky, 0, 0, w, h);
    }

    const initialise = async () => {
      const [THREE, { RoomEnvironment }] = await Promise.all([
        import("three"), import("three/examples/jsm/environments/RoomEnvironment.js"), document.fonts.ready,
      ]);
      if (disposed) return;
      const scene = new THREE.Scene();
      // Many laptops have no WebGL (hardware acceleration off, a blocklisted GPU, or an old driver), so
      // the 3D flight is optional: without it the page draws a still of the same plane instead.
      let gl: InstanceType<typeof THREE.WebGLRenderer> | null = null, still: HTMLImageElement | null = null;
      let plane = new THREE.Group() as InstanceType<typeof THREE.Object3D>, prop = new THREE.Object3D();
      try {
        gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas: document.createElement("canvas") });
        const renderer = gl;
        disposers.push(() => renderer.dispose());
        ({ plane, prop } = await loadCessna172(THREE));
        const model = plane;
        disposers.push(() => disposeFlightModel(THREE, model));
        if (disposed) return;
        const pmrem = new THREE.PMREMGenerator(gl), room = new RoomEnvironment();
        let environment: ReturnType<typeof pmrem.fromScene>;
        try { environment = pmrem.fromScene(room, 0.04); }
        finally { room.dispose(); pmrem.dispose(); }
        disposers.push(() => environment.dispose());
        scene.environment = environment.texture;
      } catch (error) {
        if (disposed) return;
        console.warn("3D flight unavailable; showing a still of the plane instead", error);
        cleanup(); gl = null; plane = new THREE.Group();
        still = await loadImage(STILL.src);
        if (disposed) return;
      }
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      let reduced = motion.matches;
      if (gl) { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95; }
      const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
      disposers.push(() => rt.dispose());
      rt.texture.colorSpace = THREE.SRGBColorSpace;
      scene.environmentIntensity = 0.5;
      scene.add(new THREE.HemisphereLight("#e8f0ff", "#8e6c58", 1.0));
      const sun = new THREE.DirectionalLight("#ffe2c0", 2.6); sun.position.set(-6, 7, 5); scene.add(sun);
      const fill = new THREE.DirectionalLight("#a9c9ff", 0.8); fill.position.set(5, 2, -6); scene.add(fill);
      const rig = new THREE.Group(); rig.add(plane); scene.add(rig);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
      camera.position.set(0, 7.2, 29.1); camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld(); // Projecting the still needs this before any render has run.

      let W = 0, H = 0, cw = 0, ch = 0, cols = 0, rows = 0, dpr = 1, font = "", mono = "monospace";
      let tileW = 0, tileH = 0, sampleW = 0, sampleH = 0, needsDraw = true;
      let buf: Uint8Array<ArrayBuffer> | Uint8ClampedArray<ArrayBufferLike> = new Uint8Array(0);
      const stillSample = document.createElement("canvas"), ssc = stillSample.getContext("2d", { willReadFrequently: true })!;
      const scene2d = document.createElement("canvas"), sc2 = scene2d.getContext("2d", { willReadFrequently: true })!;
      const artCanvas = document.createElement("canvas"), artCtx = artCanvas.getContext("2d")!;
      const atlas = document.createElement("canvas"), ac = atlas.getContext("2d")!;
      let scenePx: Uint8ClampedArray<ArrayBufferLike> = new Uint8ClampedArray(0), shown = 0, sceneId = "";
      let sky = document.createElement("canvas");
      let artReveal = -1, artLimit = -1;
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const rnd = seeded(21);
      const streaks = Array.from({ length: 14 }, () => ({ x: rnd(), y: rnd(), len: 16 + rnd() * 35, v: 0.025 + rnd() * 0.035 }));
      // Body paint has several tones, so windows, shadows, white skin, and red livery stay distinct.
      let palette = ["#5f7aa6", "#93a6c2", "#c4532f", "#24364f", "#c9cbc0", "#4a6fa5", "#c4532f"];
      const glyphIndex = new Map([...GLYPHS].map((g, i) => [g, i]));
      const buildAtlas = () => {
        atlas.width = tileW * GLYPHS.length; atlas.height = tileH * palette.length;
        ac.setTransform(dpr, 0, 0, dpr, 0, 0); ac.font = font; ac.textBaseline = "middle";
        palette.forEach((colour, tone) => {
          ac.fillStyle = colour;
          for (let i = 0; i < GLYPHS.length; i++) ac.fillText(GLYPHS[i], i * tileW / dpr, (tone + 0.5) * tileH / dpr);
        });
      };
      const glyph = (target: CanvasRenderingContext2D, x: number, y: number, g: string, tone: number) => {
        const index = glyphIndex.get(g);
        if (index === undefined || g === " ") return;
        target.drawImage(atlas, index * tileW, tone * tileH, tileW, tileH, x, y, tileW / dpr, tileH / dpr);
      };
      const readColors = () => {
        const cs = getComputedStyle(document.documentElement);
        palette = [palette[0], palette[1], cs.getPropertyValue("--accent").trim() || palette[2], palette[3], cs.getPropertyValue("--faint").trim() || palette[4], cs.getPropertyValue("--plane").trim() || palette[5], cs.getPropertyValue("--accent").trim() || palette[6]];
        buildAtlas(); artReveal = -1; needsDraw = true;
      };
      const resize = () => {
        W = window.innerWidth; H = window.innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        // Half the old glyph height gives about four times as many independently shaded cells.
        // Keep a bounded grid on very large displays instead of silently making ordinary screens coarse.
        const size = Math.max(W < 700 ? 3.75 : 4, W / 1900 * 4, Math.sqrt(W * H / 170000) / 0.85);
        mono = `${getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "ui-monospace"}, ui-monospace, Menlo, monospace`;
        font = `500 ${size}px ${mono}`;
        ctx.font = font; cw = ctx.measureText("M").width; ch = size * 1.22;
        tileW = Math.ceil(cw * dpr); tileH = Math.ceil(ch * dpr);
        cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
        sampleW = cols * SAMPLE; sampleH = rows * SAMPLE;
        rt.setSize(sampleW, sampleH); buf = new Uint8Array(sampleW * sampleH * 4);
        stillSample.width = sampleW; stillSample.height = sampleH;
        gl?.setPixelRatio(dpr); gl?.setSize(W, H, false);
        scene2d.width = cols; scene2d.height = rows;
        artCanvas.width = canvas.width; artCanvas.height = canvas.height;
        camera.aspect = W / H; camera.updateProjectionMatrix();
        sky = earlySky && earlySky.width === W && earlySky.height === H ? earlySky : paintSky(W, H);
        earlySky = null;
        readColors(); artReveal = -1; artLimit = -1;
      };
      resize();

      const paintAsciiSky = (reveal: number, limit: number) => {
        const step = Math.round(reveal * 24), clip = Math.round(limit / 8) * 8;
        if (step === artReveal && clip === artLimit) return;
        artReveal = step; artLimit = clip;
        artCtx.setTransform(dpr, 0, 0, dpr, 0, 0); artCtx.clearRect(0, 0, W, H);
        sc2.setTransform(1, 0, 0, 1, 0, 0); sc2.clearRect(0, 0, cols, rows); sc2.drawImage(sky, 0, 0, cols, rows);
        const px = sc2.getImageData(0, 0, cols, rows).data;
        for (let r = 0; r < rows; r++) for (let c = Math.ceil(clip / cw); c < cols; c++) {
          const i = (r * cols + c) * 4, lum = (0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]) / 255;
          const settling = hash(c, r) > reveal;
          const g = settling ? (hash(c + step, r) > 0.55 ? SCRAMBLE[(hash(c, r + step) * SCRAMBLE.length) | 0] : " ") : SKY[Math.min(SKY.length - 1, Math.floor((1 - Math.min(1, Math.max(0, (lum - 0.25) / 0.55))) * (SKY.length - 1)))];
          glyph(artCtx, c * cw, r * ch, g, px[i] > px[i + 2] + 20 ? 6 : 5);
        }
      };

      const onMove = (e: PointerEvent) => { pointer.tx = e.clientX / W - 0.5; pointer.ty = e.clientY / H - 0.5; };
      const onMotion = () => { reduced = motion.matches; needsDraw = true; };
      const mo = new MutationObserver(readColors);
      disposers.push(() => mo.disconnect());
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      let last = performance.now(), drawnAt = -Infinity, time = 0, seen = stunt.current, stuntAt = -1e9, enteredAt = 0, lastY = -1, vel = 0;
      let previousOpen = "", previousScroll = -1, previousFocus: string | null = null, openedAt = 0;
      const frame = (now: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(frame);
        // Nothing to draw while the landing covers the whole screen; it fades this canvas out itself.
        if (document.hidden || now - drawnAt < FRAME_MS || canvas.style.opacity === "0") return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        drawnAt = now - (Number.isFinite(drawnAt) ? (now - drawnAt) % FRAME_MS : 0);
        const introTop = document.getElementById("top")?.offsetTop ?? 0;
        if (window.scrollY < introTop - H) return;
        if (reduced && previousScroll === window.scrollY && previousFocus === focus.current && !needsDraw) return;
        previousScroll = window.scrollY; previousFocus = focus.current; needsDraw = false;
        time += reduced ? 0 : dt;
        const follow = 1 - Math.exp(-dt * 5);
        pointer.x += (pointer.tx - pointer.x) * follow; pointer.y += (pointer.ty - pointer.y) * follow;
        const y = Math.max(0, window.scrollY - introTop), sy = y / H;
        // How fast the page is moving, smoothed, so the plane leans into a hard scroll.
        const v = lastY < 0 || dt === 0 ? 0 : Math.max(-1, Math.min(1, (y - lastY) / dt / 2600));
        lastY = y; vel += (v - vel) * (1 - Math.exp(-dt * 5));
        if (Math.abs(vel) > .002) needsDraw = true;
        // It flies in from the right on load (its nose points left) and settles. Timed by the clock,
        // not by frames, so a slow or throttled page doesn't stretch it out.
        if (!enteredAt) enteredAt = now;
        const live = reduced ? 0 : 1, enter = reduced ? 0 : (1 - Math.min(1, (now - enteredAt) / 2200)) ** 3;
        // The opening remains a normal, full resolution 3D flight. Only the transition and technical
        // section use the fine ASCII grid.
        const d = smooth(0.02, 0.5, sy), art = 1 - smooth(0.55, 1, sy), k = smooth(0, 1, sy / 0.9);
        const max = document.documentElement.scrollHeight - H - introTop, p = max > 0 ? y / max : 0;
        const halfH = Math.tan(camera.fov * Math.PI / 360) * 30, halfW = halfH * camera.aspect, wide = W >= 900;
        const span = Math.min(halfW * 2 * (wide ? 0.7 : 0.96), halfH * 2 * 1.25);
        // Reserve the actual text column rather than a fixed 480px cutout on every desktop size.
        const textEdge = wide ? Math.min(560, W * 0.42) + 28 : 0;
        const endSpan = wide ? Math.min((W - textEdge) / W * halfW * 1.75, halfH * 1.45) : span * 0.8;
        rig.scale.setScalar((span + (endSpan - span) * k) / 11);
        // Beneath that it never holds still: a slow drift, a bob, and a lean into the scroll.
        rig.position.set(
          (wide ? halfW * (textEdge / W) * k : 0) + enter * halfW * 1.7 + live * Math.sin(time * 0.43) * halfW * 0.025,
          halfH * (0.18 + (wide ? -0.1 : 0.25) * k) + live * (Math.sin(time * 0.9) * 0.03 + Math.sin(time * 0.37) * 0.02) * halfH,
          0);
        if (stunt.current !== seen) { seen = stunt.current; stuntAt = now; }
        const s = (now - stuntAt) / 1800, roll = !reduced && s > 0 && s < 1 ? TAU * (s * s * (3 - 2 * s)) : 0;
        const bank = reduced ? 0 : Math.sin(time * 0.5) * 0.09 + Math.sin(time * 1.3) * 0.02 - pointer.x * 0.12 - vel * 0.3 + enter * 0.5;
        plane.rotation.set(0.04 + (reduced ? 0 : pointer.y * 0.2 + Math.sin(time * 0.7) * 0.04 + vel * 0.2), Math.PI / 2 + 0.68 + Math.sin(p * TAU) * 0.38 + (reduced ? 0 : pointer.x * 0.38), bank, "YXZ");
        // Roll about the fuselage's longitudinal axis, which is local z.
        plane.rotateZ(roll); prop.rotation.z = reduced ? 0.35 : time * 45;

        const want = focus.current && (SCENES[focus.current] || SCREENS[focus.current]) ? focus.current : "";
        if (want && want !== sceneId) { sceneId = want; openedAt = now; }
        if (want && previousOpen !== want) openedAt = now;
        previousOpen = want;
        const screen = SCREENS[sceneId];
        shown = reduced ? (want ? 1 : 0) : shown + ((want ? 1 : 0) - shown) * Math.min(1, dt * 6);
        if (shown > 0.001 && sceneId && !screen) {
          sc2.setTransform(1, 0, 0, 1, 0, 0); sc2.fillStyle = "#000"; sc2.fillRect(0, 0, cols, rows);
          sc2.setTransform(cols / W, 0, 0, rows / H, 0, 0);
          const bx = wide ? textEdge + 24 : W * 0.08, bw = (wide ? W * 0.95 : W * 0.92) - bx;
          const by = wide ? H * 0.2 : H * 0.06, bh = Math.min(wide ? H * 0.6 : H * 0.3, bw * 0.8);
          SCENES[sceneId](sc2, bx, by, bw, bh, time);
          scenePx = sc2.getImageData(0, 0, cols, rows).data;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        gl?.setClearColor(0x000000, 0);
        // Without WebGL, place the still where the model's centre projects, at the rig's current scale.
        const drawStill = (target: CanvasRenderingContext2D) => {
          if (!still) return;
          const s = rig.scale.x, at = rig.position.clone().add(new THREE.Vector3(STILL.cx * s, STILL.cy * s, 0)).project(camera);
          const unit = H / 2 / halfH * s, w = STILL.width * unit, h = STILL.height * unit;
          target.save(); target.translate((at.x + 1) / 2 * W, (1 - at.y) / 2 * H); target.rotate(-bank);
          target.drawImage(still, -w / 2, -h / 2, w, h); target.restore();
        };
        if (d < 1) {
          ctx.globalAlpha = 1 - d; ctx.drawImage(sky, 0, 0, W, H);
          if (gl) { gl.setRenderTarget(null); gl.clear(); gl.render(scene, camera); ctx.drawImage(gl.domElement, 0, 0, W, H); }
          else drawStill(ctx);
          ctx.globalAlpha = 1;
        }
        if (art > 0 && d > 0) {
          paintAsciiSky(d, textEdge * k);
          ctx.globalAlpha = art * d * 0.3; ctx.drawImage(artCanvas, 0, 0, W, H); ctx.globalAlpha = 1;
        }
        // Skip GPU readback altogether in the full-colour introduction or while another scene covers it.
        const fade = (wide ? 1 : 1 - k * 0.92) * (1 - shown) * d;
        if (fade > 0.005) {
          if (gl) {
            gl.setRenderTarget(rt); gl.clear(); gl.render(scene, camera);
            gl.readRenderTargetPixels(rt, 0, 0, sampleW, sampleH, buf as Uint8Array);
          } else {
            // Sample the still the same way, flipped so rows run bottom-up like a WebGL readback.
            ssc.setTransform(sampleW / W, 0, 0, -sampleH / H, 0, sampleH); ssc.clearRect(0, 0, W, H);
            drawStill(ssc); buf = ssc.getImageData(0, 0, sampleW, sampleH).data;
          }
          ctx.globalAlpha = fade;
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const base = ((rows - r - 1) * SAMPLE * sampleW + c * SAMPLE) * 4;
            let R = 0, G = 0, B = 0, a = 0;
            // Four samples retain thin struts and control-surface edges which one-pixel sampling drops.
            for (let yy = 0; yy < SAMPLE; yy++) for (let xx = 0; xx < SAMPLE; xx++) {
              const o = base + (yy * sampleW + xx) * 4, alpha = buf[o + 3] / 255;
              R += buf[o] * alpha; G += buf[o + 1] * alpha; B += buf[o + 2] * alpha; a += alpha;
            }
            if (a < 0.14) continue;
            R /= a; G /= a; B /= a;
            const lum = (0.3 * R + 0.59 * G + 0.11 * B) / 255;
            const red = R > G * 1.45 && R > B * 1.5;
            const tone = red ? 2 : lum < 0.24 ? 3 : lum < 0.65 ? 0 : 1;
            const density = Math.min(1, Math.max(0.2, (red ? Math.max(0.65, lum) : lum) * Math.min(1, a * 0.55)));
            glyph(ctx, c * cw, r * ch, RAMP[Math.min(RAMP.length - 1, Math.floor(density * RAMP.length))], tone);
          }
          ctx.globalAlpha = 1;
        }
        if (art < 1) {
          ctx.globalAlpha = (1 - art) * 0.6;
          // Cloud structure is measured in screen pixels so finer characters add detail without
          // shrinking every cloud or increasing visual clutter behind the copy.
          for (let r = 0; r < rows; r += 2) for (let c = Math.ceil(textEdge * k / cw); c < cols; c += 2) {
            const x = c * cw, yy = r * ch;
            const n = noise(x * 0.009 + time * 0.14, yy * 0.012) * 0.7 + noise(x * 0.027 + time * 0.2, yy * 0.032) * 0.3;
            if (n > 0.68) glyph(ctx, x, yy, n > 0.75 ? ":" : ".", 4);
          }
          for (const st of streaks) {
            st.x += st.v * dt * (reduced ? 0 : 1);
            if (st.x > 1.1) { st.x = -0.1; st.y = rnd(); }
            for (let j = 0; j < st.len; j += cw) {
              const x = st.x * W - j;
              if (x >= textEdge * k) glyph(ctx, x, Math.floor(st.y * rows) * ch, "-", 4);
            }
          }
          ctx.globalAlpha = 1;
        }
        if (shown > 0.001 && screen) {
          // Terminals and editors are drawn as real text so their commands and output can be read.
          ctx.globalAlpha = shown * (wide ? 1 : 0.35);
          const bx = wide ? textEdge + 32 : 12, bw = (wide ? W * 0.97 : W - 12) - bx;
          drawScreen(ctx, screen, bx, wide ? H * 0.1 : H * 0.06, bw, wide ? H * 0.84 : H * 0.42, reduced ? Infinity : (now - openedAt) / 1000, mono);
          ctx.globalAlpha = 1;
        } else if (shown > 0.001) {
          ctx.globalAlpha = shown * (wide ? 1 : 0.35);
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const i = (r * cols + c) * 4, R = scenePx[i], G = scenePx[i + 1], B = scenePx[i + 2], lum = Math.max(R, G, B) / 255;
            if (lum < 0.08) continue;
            const g = RAMP[Math.min(RAMP.length - 1, Math.floor(Math.max(0.2, lum) * RAMP.length))];
            glyph(ctx, c * cw, r * ch, g, R > B * 1.1 ? 6 : 5);
          }
          ctx.globalAlpha = 1;
        }
      };
      raf = requestAnimationFrame(frame);
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", onMove, { passive: true });
      motion.addEventListener("change", onMotion);
      disposers.push(() => {
        window.removeEventListener("resize", resize); window.removeEventListener("pointermove", onMove);
        motion.removeEventListener("change", onMotion);
      });
    };
    initialise().catch((error: unknown) => {
      cancelAnimationFrame(raf); cleanup();
      if (!disposed) console.error("Unable to initialise the flight illustration", error);
    });
    return () => { disposed = true; cancelAnimationFrame(raf); cleanup(); };
  }, [stunt, focus]);
  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
