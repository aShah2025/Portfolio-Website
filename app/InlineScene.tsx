"use client";

import { useEffect, useRef } from "react";
import { SCENES } from "./asciiScenes";
import { SCREENS, drawScreen } from "./screens";

const RAMP = ".,:;i!+*#%@";

// On a narrow display the illustration lives inside the expanded row, where it
// can scroll away with the text instead of showing through the next section.
export default function InlineScene({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = SCENES[id], editor = SCREENS[id];
  const flying = id === "flying";

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const airplane = flying ? new Image() : null;
    const narrow = matchMedia("(max-width: 899px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sample = document.createElement("canvas");
    const mask = sample.getContext("2d", { willReadFrequently: true });
    if (!mask) return;
    const family = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "ui-monospace, monospace";
    let visible = false, raf = 0, last = 0, elapsed = 0;
    let width = 0, height = 0, scale = 1;

    const paint = () => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (editor) {
        // Let the terminal lay out at a comfortable size before shrinking it
        // uniformly, including its fixed title bar and padding.
        const fit = Math.min(1, width / (editor.cols * 6 + 32), height / (editor.lines.length * 14.5 + 62));
        ctx.scale(fit, fit);
        drawScreen(ctx, editor, 0, 0, width / fit, height / fit, reduced.matches || elapsed >= 25 ? Infinity : elapsed, family);
        return;
      }

      const cols = sample.width, rows = sample.height;
      mask.fillStyle = "#000";
      mask.fillRect(0, 0, width, height);
      if (airplane) {
        if (!airplane.naturalWidth) return;
        const h = width * airplane.naturalHeight / airplane.naturalWidth;
        mask.drawImage(airplane, 0, (height - h) / 2, width, h);
      } else {
        scene(mask, 0, 0, width, height, reduced.matches ? 4.1 : elapsed + 2);
      }
      const px = mask.getImageData(0, 0, cols, rows).data;
      // Two monospaced strings per scanline keep the number of text draws
      // independent of how many glyphs are lit.
      for (let row = 0; row < rows; row++) {
        let cool = "", warm = "";
        for (let col = 0; col < cols; col++) {
          const i = (row * cols + col) * 4;
          const light = Math.max(px[i], px[i + 1], px[i + 2]);
          const ch = light < 16 ? " " : RAMP[Math.floor(Math.sqrt(light / 256) * RAMP.length)];
          const hot = px[i] > px[i + 2] * 1.1;
          cool += hot ? " " : ch;
          warm += hot ? ch : " ";
        }
        const y = (row + 0.5) * height / rows;
        ctx.fillStyle = "#c5dbfa";
        ctx.fillText(cool, 0, y);
        ctx.fillStyle = "#ffab78";
        ctx.fillText(warm, 0, y);
      }
    };

    const frame = (now: number) => {
      if (!last || now - last >= 1000 / 24 - 1) {
        if (last) elapsed += Math.min(0.1, (now - last) / 1000);
        last = now;
        paint();
      }
      if (!airplane && !reduced.matches && (!editor || elapsed < 25)) raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!visible || document.hidden || !narrow.matches) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      scale = Math.min(3, devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      if (!editor) {
        const size = Math.max(4.5, width / 145);
        ctx.font = `600 ${size}px ${family}`;
        ctx.textBaseline = "middle";
        sample.width = Math.max(1, Math.floor(width / ctx.measureText("M").width));
        sample.height = Math.max(1, Math.floor(height / (size * 1.15)));
        mask.setTransform(sample.width / width, 0, 0, sample.height / height, 0, 0);
      }
      raf = requestAnimationFrame(frame);
    };
    if (airplane) {
      airplane.onload = sync;
      airplane.src = "/models/cessna-172.webp";
    }
    const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const resize = new ResizeObserver(sync);
    viewport.observe(canvas);
    resize.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    narrow.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      if (airplane) airplane.onload = null;
      viewport.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      narrow.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [scene, editor, flying]);

  if (!scene && !editor && !flying) return null;
  return <canvas ref={ref} className={editor ? "inline-scene inline-editor" : "inline-scene"} aria-hidden="true" />;
}
