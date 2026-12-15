"use client";

import { useEffect, useRef } from "react";
import { SCENES } from "./asciiScenes";
import { SCREENS, drawScreen } from "./screens";
import { disposeFlightModel, loadCessna172 } from "./cessna172";
import { flight, smooth } from "./flight";

const TAU = Math.PI * 2;
// The plane's resting yaw: nose to the left and a little toward the camera.
const HEADING = 0.68;

// More light means more ink; at this scale the tonal colour and glyph density work together.
const RAMP = ".,:;i!+*#%@";
const SKY = " .,:;+*%@";
const GLYPHS = [...new Set(RAMP + SKY)].join("");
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
    const abort = new AbortController();
    const disposers: (() => void)[] = [];
    const cleanup = () => { while (disposers.length) disposers.pop()!(); };
    const landscape = document.querySelector<HTMLElement>(".landscape")!;
    const intro = document.getElementById("top")!;
    const work = document.getElementById("work")!;
    const footer = document.getElementById("contact")!;

    const initialise = async () => {
      const [THREE, { RoomEnvironment }, sky] = await Promise.all([
        import("three"), import("three/examples/jsm/environments/RoomEnvironment.js"),
        loadImage("/images/blue-hour.webp").catch(() => null), document.fonts.ready,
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
        ({ plane, prop } = await loadCessna172(THREE, abort.signal));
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
      if (gl) { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.88; }
      const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
      disposers.push(() => rt.dispose());
      rt.texture.colorSpace = THREE.SRGBColorSpace;
      scene.environmentIntensity = 0.22;
      scene.add(new THREE.HemisphereLight("#96baff", "#785367", 0.85));
      const sun = new THREE.DirectionalLight("#ffb485", 4.1); sun.position.set(6, 2, -6); scene.add(sun);
      const fill = new THREE.DirectionalLight("#c4d8ff", 1.55); fill.position.set(-5, 5, 4); scene.add(fill);
      const rim = new THREE.DirectionalLight("#ff9569", .8); rim.position.set(-5, -1, 3); scene.add(rim);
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
      let artReady = false, textEdge = 0, introHeight = 0, pin = 0, wide = false, sideBySide = false;
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const palette = ["#a8bfd7", "#fff9ee", "#ff7959", "#8296b1", "#587298", "#c5dbfa", "#ffab78"];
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
      const resize = () => {
        W = window.innerWidth; H = window.innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
        wide = W >= 900;
        sideBySide = wide || (H <= 580 && W > H);
        textEdge = wide ? work.getBoundingClientRect().right + 18 : 0;
        // On wide screens the intro is pinned for its extra height; the old fade starts after that.
        pin = Math.max(0, intro.offsetHeight - H);
        introHeight = intro.offsetHeight - pin;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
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
        gl?.setPixelRatio(Math.min(1.6, dpr)); gl?.setSize(W, H, false);
        scene2d.width = cols; scene2d.height = rows;
        artCanvas.width = canvas.width; artCanvas.height = canvas.height;
        camera.clearViewOffset();
        camera.aspect = W / H; camera.updateProjectionMatrix();
        buildAtlas();
        needsDraw = true;
        artReady = false;
      };
      resize();

      // Only sample the panorama once per size. Its crop matches the CSS background.
      const paintAsciiSky = () => {
        if (artReady || !sky) return;
        artReady = true;
        const height = landscape.offsetHeight;
        const scale = Math.max(W / sky.width, height / sky.height);
        const w = sky.width * scale, h = sky.height * scale;
        sc2.setTransform(cols / W, 0, 0, rows / H, 0, 0);
        sc2.clearRect(0, 0, W, H);
        sc2.drawImage(sky, (W - w) * (sideBySide ? .68 : .81), (height - h) * .5, w, h);
        const px = sc2.getImageData(0, 0, cols, rows).data;
        artCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        artCtx.clearRect(0, 0, W, H);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4;
          const lum = (.3 * px[i] + .59 * px[i + 1] + .11 * px[i + 2]) / 255;
          if (lum < .12 || r * ch > height) continue;
          const level = Math.min(SKY.length - 1, Math.floor((lum - .05) * 13));
          glyph(artCtx, c * cw, r * ch, SKY[level], px[i] > px[i + 2] ? 6 : 5);
        }
        if (wide) {
          // Feather the terrain away from the reading column and upper sky.
          artCtx.globalCompositeOperation = "destination-in";
          const edge = artCtx.createLinearGradient(textEdge - 20, 0, textEdge + W * .12, 0);
          edge.addColorStop(0, "transparent");
          edge.addColorStop(1, "black");
          artCtx.fillStyle = edge;
          artCtx.fillRect(0, 0, W, H);
          const top = artCtx.createLinearGradient(0, H * .33, 0, H * .59);
          top.addColorStop(0, "transparent");
          top.addColorStop(1, "black");
          artCtx.fillStyle = top;
          artCtx.fillRect(0, 0, W, H);
          artCtx.globalCompositeOperation = "source-over";
        }
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        pointer.tx = e.clientX / W - 0.5;
        pointer.ty = e.clientY / H - 0.5;
      };
      const onMotion = () => { reduced = motion.matches; needsDraw = true; };
      let lastSky = -1, idle = false;
      let activeRow: Element | null = null;
      let last = performance.now(), drawnAt = -Infinity, time = 0, seen = stunt.current, stuntAt = -1e9;
      let previousOpen = "", previousScroll = -1, previousFocus: string | null = null, openedAt = 0, lastY = -1, vel = 0;
      const frame = (now: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(frame);
        if (document.hidden || now - drawnAt < FRAME_MS) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        drawnAt = now - (Number.isFinite(drawnAt) ? (now - drawnAt) % FRAME_MS : 0);
        const y = Math.max(0, window.scrollY), sy = Math.max(0, y - pin) / introHeight;
        // How fast the page is moving, smoothed, so the plane noses and leans into a hard scroll.
        const rawVel = lastY < 0 || dt === 0 ? 0 : Math.max(-1, Math.min(1, (y - lastY) / dt / 2600));
        lastY = y; vel += (rawVel - vel) * (1 - Math.exp(-dt * 5));
        if (Math.abs(vel) > .002) needsDraw = true;
        if (reduced && previousScroll === y && previousFocus === focus.current && !needsDraw) return;
        // Only the pinned (wide) hero flies the turn; elsewhere the plane just keeps drifting.
        const steep = flight(reduced || !pin ? 0 : Math.min(1, y / pin));
        if (focus.current !== previousFocus) {
          const row = focus.current && document.getElementById(focus.current.replaceAll(" ", "-"));
          activeRow = row && focus.current?.startsWith("chip-") ? row.closest("section") : row || null;
        }
        previousScroll = y; previousFocus = focus.current; needsDraw = false;
        const d = wide ? smooth(.04, .56, sy) : smooth(.01, .19, sy);
        const art = wide ? 1 - smooth(.48, .94, sy) : 1 - smooth(.18, .5, sy);
        const k = wide ? smooth(0, .94, sy) : 0;
        if (d !== lastSky) {
          landscape.style.opacity = String(1 - d);
          lastSky = d;
        }
        // Narrow screens place previews within the open row. Stop the full-viewport
        // renderer once the plane leaves the intro or the footer covers the stage.
        if (!canvas.hasAttribute("data-ready")) canvas.setAttribute("data-ready", "");
        if ((!wide && y >= H * .7) || footer.getBoundingClientRect().top < H * .32) {
          if (!idle) ctx.clearRect(0, 0, W, H);
          idle = true;
          return;
        }
        idle = false;
        time += reduced ? 0 : dt;
        const follow = 1 - Math.exp(-dt * 5);
        pointer.x += (pointer.tx - pointer.x) * follow; pointer.y += (pointer.ty - pointer.y) * follow;
        const halfH = Math.tan(camera.fov * Math.PI / 360) * 30, halfW = halfH * camera.aspect;
        const span = sideBySide ? Math.min(W * .424, H * .77) : Math.min(W * .77, H * .64);
        const endSpan = wide ? Math.min((W - textEdge) * .74, H * .78) : span * .88;
        // Match the fallback's measured projected span, including the angle of the wings.
        rig.scale.setScalar((span + (endSpan - span) * k) * 2 * halfW / (W * STILL.width));
        // Shift the optical center instead of translating the model toward the
        // frustum edge. This keeps the near wing from stretching off-screen.
        const startX = sideBySide ? .71 : .49, endX = wide ? (1 + textEdge / W) * .5 : .5;
        const startY = sideBySide ? .42 : .27, endY = wide ? .50 : .29;
        const x = startX + (endX - startX) * k;
        const v = startY + (endY - startY) * k;
        camera.setViewOffset(W, H, W * (.5 - x), H * (.5 - v), W, H);
        // The steep turn: the plane flies a circle that swings left, toward the camera, then away
        // and back to where it started. Underneath, it never quite holds still.
        // Its heading turns with the path, so the nose always points where it's going.
        const theta = TAU * steep.turn, heading = HEADING - theta;
        const rx = halfW * (sideBySide ? .38 : .3), rz = halfW * .55, drift = reduced ? 0 : 1;
        rig.position.set(
          rx * (Math.sin(heading) - Math.sin(HEADING)) + drift * Math.sin(time * .43) * .018 * halfW,
          (Math.sin(time * .9) * .028 + Math.sin(time * .37) * .018) * halfH * drift + Math.sin(theta / 2) * .08 * halfH,
          rz * (Math.cos(heading) - Math.cos(HEADING)));
        if (stunt.current !== seen) { seen = stunt.current; stuntAt = now; }
        const s = (now - stuntAt) / 1800, roll = !reduced && s > 0 && s < 1 ? TAU * (s * s * (3 - 2 * s)) : 0;
        const bank = (reduced ? 0 : Math.sin(time * 0.5) * 0.1 + Math.sin(time * 1.3) * .025 - pointer.x * 0.09 - vel * .35) - steep.bank * Math.PI / 4;
        const pitch = reduced ? 0 : pointer.y * 0.13 + Math.sin(time * 0.7) * 0.045 + vel * .22;
        plane.rotation.set(0.04 + pitch, Math.PI / 2 + HEADING - theta + k * .035 + (reduced ? 0 : pointer.x * .22 + .07 * Math.sin(time * .35)), bank, "YXZ");
        // Roll about the fuselage's longitudinal axis, which is local z.
        plane.rotateZ(roll); prop.rotation.z = reduced ? 0.35 : time * 45;

        const rect = wide && k > .74 ? activeRow?.getBoundingClientRect() : null;
        const want = rect && rect.bottom > H * .16 && rect.top < H * .83 && focus.current &&
          (SCENES[focus.current] || SCREENS[focus.current]) ? focus.current : "";
        if (want && want !== sceneId) { sceneId = want; openedAt = now; }
        if (want && previousOpen !== want) openedAt = now;
        previousOpen = want;
        const screen = SCREENS[sceneId];
        shown = reduced ? (want ? 1 : 0) : shown + ((want ? 1 : 0) - shown) * Math.min(1, dt * 6);
        if (shown > 0.001 && sceneId && !screen) {
          sc2.setTransform(1, 0, 0, 1, 0, 0); sc2.fillStyle = "#000"; sc2.fillRect(0, 0, cols, rows);
          sc2.setTransform(cols / W, 0, 0, rows / H, 0, 0);
          const bw = Math.min((W - textEdge) * .79, H * .83), bh = Math.min(H * .53, bw * .78);
          const bx = (W + textEdge - bw) * .5, by = (H - bh) * .5;
          SCENES[sceneId](sc2, bx, by, bw, bh, reduced ? 4.1 : (now - openedAt) / 1000 + 2);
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
          ctx.globalAlpha = 1 - d;
          if (gl) { gl.setRenderTarget(null); gl.clear(); gl.render(scene, camera); ctx.drawImage(gl.domElement, 0, 0, W, H); }
          else drawStill(ctx);
          ctx.globalAlpha = 1;
        }
        if (d > 0 && (art > 0 || wide)) {
          paintAsciiSky();
          if (art > 0) {
            ctx.globalAlpha = art * d * .55;
            ctx.drawImage(artCanvas, 0, 0, W, H);
          }
          if (wide && art < 1 && shown < .99) {
            // A low, softly masked trace of the valley remains beneath the ASCII aircraft.
            ctx.globalAlpha = (1 - art) * (1 - shown) * .34;
            ctx.drawImage(artCanvas, 0, H * .34, W, H * .69);
          }
          ctx.globalAlpha = 1;
        }
        // Skip GPU readback altogether in the full-colour introduction or while another scene covers it.
        const fade = (1 - shown) * d;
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
          for (let r = 0; r < rows; r++) for (let c = Math.ceil(textEdge * k / cw); c < cols; c++) {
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
            const density = Math.min(1, Math.max(0.36, (red ? .89 : .38 + .72 * lum) * Math.min(1, a * .55)));
            glyph(ctx, c * cw, r * ch, RAMP[Math.min(RAMP.length - 1, Math.floor(density * RAMP.length))], tone);
          }
          ctx.globalAlpha = 1;
        }
        if (shown > 0.001 && screen) {
          // Terminals and editors are drawn as real text so their commands and output can be read.
          ctx.globalAlpha = shown;
          const bx = textEdge + 28, bw = W * .965 - bx;
          drawScreen(ctx, screen, bx, H * .14, bw, H * .72, reduced ? Infinity : (now - openedAt) / 1000, mono);
          ctx.globalAlpha = 1;
        } else if (shown > 0.001) {
          ctx.globalAlpha = shown;
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const i = (r * cols + c) * 4, R = scenePx[i], G = scenePx[i + 1], B = scenePx[i + 2], lum = Math.max(R, G, B) / 255;
            if (lum < 0.08) continue;
            const g = RAMP[Math.min(RAMP.length - 1, Math.floor(Math.sqrt(lum) * RAMP.length))];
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
    return () => { disposed = true; abort.abort(); cancelAnimationFrame(raf); cleanup(); landscape.style.removeProperty("opacity"); };
  }, [stunt, focus]);
  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
