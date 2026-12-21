"use client";

import { useEffect, useRef } from "react";
import { SCENES } from "./asciiScenes";

const RAMP = ".,:;i!+*#%@";

/** A project's drawing from the home page, redrawn live as ASCII to sit beside its write-up. */
export default function ProjectArt({ id, label }: { id: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d");
    const small = document.createElement("canvas"), sc = small.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || !sc || !SCENES[id]) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const styles = getComputedStyle(document.documentElement);
    const blue = styles.getPropertyValue("--plane").trim() || "#203d71", red = styles.getPropertyValue("--accent").trim() || "#c4532f";
    let raf = 0, visible = false, drawnAt = 0, W = 0, H = 0, cw = 0, ch = 0, cols = 0, rows = 0;

    const draw = (time: number) => {
      sc.setTransform(1, 0, 0, 1, 0, 0); sc.fillStyle = "#000"; sc.fillRect(0, 0, cols, rows);
      sc.setTransform(cols / W, 0, 0, rows / H, 0, 0);
      const w = Math.min(W * 0.96, H * 1.25), h = Math.min(H * 0.96, w * 0.8);
      SCENES[id](sc, (W - w) / 2, (H - h) / 2, w, h, time);
      const px = sc.getImageData(0, 0, cols, rows).data;
      ctx.clearRect(0, 0, W, H);
      // The font is monospaced, so each row is two strings: the blue characters and the red ones.
      for (let r = 0; r < rows; r++) {
        let cool = "", warm = "";
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4, lum = Math.max(px[i], px[i + 1], px[i + 2]) / 255;
          const g = lum < 0.08 ? " " : RAMP[Math.min(RAMP.length - 1, Math.floor(Math.max(0.2, lum) * RAMP.length))];
          const isWarm = px[i] > px[i + 2] * 1.1;
          cool += isWarm ? " " : g; warm += isWarm ? g : " ";
        }
        if (cool.trim()) { ctx.fillStyle = blue; ctx.fillText(cool, 0, (r + 0.5) * ch); }
        if (warm.trim()) { ctx.fillStyle = red; ctx.fillText(warm, 0, (r + 0.5) * ch); }
      }
    };
    const frame = (now: number) => {
      raf = 0;
      if (now - drawnAt > 48) { drawnAt = now; draw(now / 1000); }
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && visible && !reduced) raf = requestAnimationFrame(frame); };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) return;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const size = Math.max(4.5, W / 100), mono = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "ui-monospace";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = `500 ${size}px ${mono}, ui-monospace, Menlo, monospace`; ctx.textBaseline = "middle";
      cw = ctx.measureText("M").width; ch = size * 1.22; cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
      small.width = cols; small.height = rows;
      draw(reduced ? 3 : performance.now() / 1000);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); });
    const ro = new ResizeObserver(resize);
    document.fonts.ready.then(resize);
    io.observe(canvas); ro.observe(canvas); document.addEventListener("visibilitychange", kick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", kick); };
  }, [id]);
  return <canvas ref={ref} className="proj-art" role="img" aria-label={label} />;
}
