"use client";

import { useEffect, useRef } from "react";

// A daytime airfield drawn in ASCII: runway 09 with its paint, a parallel taxiway with jets, the
// tower, and the Cessna landing as the page scrolls to it. Asphalt is one solid glyph; paint is left
// blank so the paper shows through, the way white paint reads on a real runway.

const ROWS = 35;
// Rows, top to bottom.
const TAXI = [15, 17] as const;      // taxiway asphalt, first and last row
const TAXI_LINE = 16;                // its yellow centreline
const RWY = [21, 29] as const;       // runway asphalt, first and last row
const CENTRE = 25;                   // runway centreline, where the wheels roll
const C = {
  ink: "#151b22", plane: "#203d71", accent: "#c4532f", muted: "#697177",
  asphalt: "#a4a89e", taxi: "#bcbfb4", tarmac: "#e4e5dd", taxiway: "#eeefe8", grass: "#8fae66", yellow: "#d19a12", blue: "#2f6fd6",
  light: "#d99a1c", cloud: "#c4c7bc", dust: "#b9a98a",
};

// Sprites. Leading and trailing spaces on a line are see-through; spaces inside a line mask what's behind.
const CESSNA = [
  "         ==================",
  "  |\\      |     |      |",
  "  | \\____/_[]__[]___[]_\\___",
  "  |______________________|__)|",
  "             \\       \\",
  "              o       o   o",
];
const PROP = CESSNA[3].length - 1; // the "|" at the nose spins
const JET = [
  "                                ___",
  "                               |   \\",
  "     __________________________|____\\__",
  "    / [] o o o o o o o o o o o o o o   |",
  "   <___________________________________/",
  "          [______]        [______]",
  "            o   o                o",
];
const TOWER = [
  "  _______",
  " /_______\\",
  " |[][][][]|",
  "  \\_____/",
  "    | |",
  "    | |",
  "    | |",
  "    | |",
  "   _|_|_",
];
const CLOUD = [
  "     .--.",
  "  .-(    ).",
  " (___.__)__)",
];
// 6 wide and 7 tall with double-width uprights (cells are twice as tall as wide), painted as
// blanks in the asphalt.
const DIGITS: Record<string, string[]> = {
  "0": ["######", "##  ##", "##  ##", "##  ##", "##  ##", "##  ##", "######"],
  "9": ["######", "##  ##", "##  ##", "######", "    ##", "    ##", "######"],
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// A fixed pseudo-random value per cell, so grass doesn't shimmer between frames.
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export default function Runway() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = document.createElement("canvas"), bctx = base.getContext("2d")!;
    const sky = document.querySelector<HTMLElement>("canvas.sky");
    let cols = 0, cw = 0, ch = 0, dpr = 1, font = "", paper = "#fdfcf9";
    // Where things sit along the runway, in cells; set on each resize.
    let thr = 0, touchdown = 0, stop = 0, connector = 0;
    let raf = 0, visible = false, shown = reduced ? 1 : 0, start = performance.now();

    // mask clears the cell to the paper first; a colour instead fills it (asphalt is solid underneath).
    const cell = (g: CanvasRenderingContext2D, x: number, y: number, glyph: string, colour: string, mask: boolean | string = false) => {
      if (x < 0 || x >= cols || y < 0 || y >= ROWS) return;
      if (mask) { g.fillStyle = mask === true ? paper : mask; g.fillRect(x * cw - .25, y * ch - .25, cw + .5, ch + .5); }
      if (glyph === " ") return;
      g.fillStyle = colour; g.fillText(glyph, x * cw, y * ch + ch * .5);
    };
    const sprite = (g: CanvasRenderingContext2D, art: string[], x: number, y: number, colour: (glyph: string) => string) => {
      const X = Math.round(x), Y = Math.round(y);
      art.forEach((line, r) => {
        const first = line.search(/\S/), last = line.trimEnd().length;
        for (let i = Math.max(0, first); i < last; i++) cell(g, X + i, Y + r, line[i], colour(line[i]), true);
      });
    };

    // Everything that doesn't move, drawn once per size.
    const buildBase = () => {
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, base.width, base.height);
      bctx.font = font; bctx.textBaseline = "middle";
      // A light scatter of grass between the strips, and the horizon behind the taxiway.
      for (let x = 0; x < cols; x++) {
        if (hash(x, 1) > .35) cell(bctx, x, 12, hash(x, 2) > .5 ? "_" : ".", C.grass);
        for (const y of [19, 31, 32, 33]) if (hash(x, y) > .86) cell(bctx, x, y, hash(y, x) > .5 ? "\"" : ",", C.grass);
      }
      sprite(bctx, TOWER, cols - TOWER[1].length - 2, TAXI[0] - TOWER.length - 1, (g) => (g === "[" || g === "]" ? C.plane : C.muted));
      // Taxiway: blue edge lights either side, asphalt, a dashed yellow centreline.
      for (let x = 0; x < cols; x++) {
        for (let y = TAXI[0]; y <= TAXI[1]; y++) cell(bctx, x, y, ":", C.taxi, C.taxiway);
        if (x % 4 < 2) cell(bctx, x, TAXI_LINE, "-", C.yellow, C.taxiway);
        if (x % 8 === 0) { cell(bctx, x, TAXI[0] - 1, "o", C.blue); cell(bctx, x, TAXI[1] + 1, "o", C.blue); }
      }
      // The connector down to the runway, with the hold-short line across it.
      for (let y = TAXI[1] + 1; y < RWY[0]; y++) for (let x = connector - 4; x <= connector + 4; x++) {
        const edge = x === connector - 4 || x === connector + 4;
        cell(bctx, x, y, edge ? "|" : ":", edge ? C.muted : C.taxi, edge ? true : C.taxiway);
      }
      for (let x = connector - 3; x <= connector + 3; x++) { cell(bctx, x, 19, "=", C.yellow, C.taxiway); cell(bctx, x, 20, x % 2 ? "-" : " ", C.yellow, C.taxiway); }
      // Runway: solid asphalt with a line of edge lights above and below.
      for (let x = thr; x < cols; x++) {
        for (let y = RWY[0]; y <= RWY[1]; y++) cell(bctx, x, y, "#", C.asphalt, C.tarmac);
        if ((x - thr) % 6 === 0) { cell(bctx, x, RWY[0] - 1, "o", C.light, true); cell(bctx, x, RWY[1] + 1, "o", C.light, true); }
      }
      // Paint, as gaps in the asphalt: threshold stripes, the runway number, centreline dashes,
      // touchdown-zone bars and the aiming point.
      const paint = (x: number, y: number) => cell(bctx, x, y, " ", C.asphalt, true);
      for (let i = 0; i < 4; i++) for (let y = RWY[0] + 1; y < RWY[1]; y++) { paint(thr + 1 + i * 2, y); }
      "09".split("").forEach((d, n) => DIGITS[d].forEach((line, r) => {
        for (let i = 0; i < 6; i++) if (line[i] === "#") paint(thr + 11 + n * 9 + i, RWY[0] + 1 + r);
      }));
      for (let x = thr + 30; x < cols; x++) if ((x - thr) % 10 < 5) paint(x, CENTRE);
      for (const at of [thr + 32, thr + 42]) for (let x = at; x < at + 4; x++) { paint(x, CENTRE - 2); paint(x, CENTRE + 2); }
      for (let x = thr + 52; x < thr + 60; x++) for (const y of [CENTRE - 2, CENTRE - 1, CENTRE + 1, CENTRE + 2]) paint(x, y);
      cell(bctx, thr - 4, 18, "|", C.muted); cell(bctx, thr - 4, 19, "|", C.muted); // windsock pole
    };

    const resize = () => {
      const w = canvas.clientWidth;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const fs = Math.min(16, Math.max(6, w / 70));
      const mono = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "ui-monospace";
      font = `500 ${fs}px ${mono}, ui-monospace, Menlo, monospace`;
      ctx.font = font; cw = ctx.measureText("M").width; ch = fs * 1.2;
      cols = Math.floor(w / cw);
      paper = getComputedStyle(document.body).getPropertyValue("--paper").trim() || paper;
      const h = Math.round(ROWS * ch);
      canvas.style.height = `${h}px`;
      for (const c of [canvas, base]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      thr = Math.round(cols * .1); touchdown = thr + 42; connector = Math.round(cols * .72);
      stop = Math.min(connector - CESSNA[3].length - 6, cols - CESSNA[3].length - 3);
      buildBase();
      draw(performance.now());
    };

    // How far into its landing the plane is, 0 to 1, from where the scene sits on screen: it starts
    // as the top of the airfield comes up the screen and is down once the whole airfield is centred
    // in view (or as far as the page can scroll, if that comes first).
    const target = () => {
      if (reduced) return 1;
      const r = canvas.getBoundingClientRect(), H = window.innerHeight;
      const room = document.documentElement.scrollHeight - window.scrollY - H;
      const from = H * .85, to = Math.max(r.top - room, (H - r.height) * .5);
      return Math.min(1, Math.max(0, (from - r.top) / Math.max(1, from - to)));
    };

    const draw = (now: number) => {
      const t = reduced ? 0 : (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, base.width, base.height);
      ctx.drawImage(base, 0, 0, base.width / dpr, base.height / dpr);
      ctx.font = font; ctx.textBaseline = "middle";

      // Clouds drift right and wrap around.
      [[.1, 1, .5], [.52, 5, .3], [.8, 0, .4]].forEach(([fx, y, speed]) => {
        const span = cols + 16, x = ((fx * span + t * speed) % span) - 14;
        sprite(ctx, CLOUD, x, y, () => C.cloud);
      });
      // Approach lights before the threshold, with a strobe running in toward it.
      const n = Math.max(1, thr - 2), run = Math.floor(t * 9) % n;
      for (let x = 1; x < thr - 1; x++) cell(ctx, x, CENTRE, x === run + 1 ? "*" : "+", x === run + 1 ? C.accent : C.muted, true);
      // The windsock flaps.
      for (let i = 0; i < 3; i++) cell(ctx, thr - 3 + i, 18, Math.sin(t * 5 + i * 1.3) > -.2 ? ">" : "=", i % 2 ? C.muted : C.accent);

      // Jets: one taxiing along the taxiway and around again, one holding short by the connector.
      const jetColour = (g: string) => (g === "|" || g === "\\" ? C.accent : g === "[" || g === "]" ? C.plane : C.ink);
      const jw = JET[3].length, loop = cols + jw * 2, jetTop = TAXI[1] - JET.length + 1;
      const holding = connector - Math.round(jw * .55);
      let taxiing = cols + jw - ((t * 2.4 + cols * .3) % loop);
      // Don't drive through the waiting jet: wait behind it until the loop carries on.
      if (taxiing > holding - 2 && taxiing < holding + jw + 2) taxiing = holding + jw + 2;
      sprite(ctx, JET, holding, jetTop, jetColour);
      sprite(ctx, JET, taxiing, jetTop, jetColour);

      // The Cessna: down the glide path, a flare over the numbers, touchdown, then rollout.
      const p = shown, land = .6;
      const a = Math.min(1, p / land);
      const fromRow = 2, height = CENTRE - fromRow;
      // Steady descent, then the flare rounds it off just above the runway.
      const wheels = fromRow + height * (a < .8 ? a / .8 * .93 : .93 + .07 * smooth(.8, 1, a));
      const pw = CESSNA[3].length;
      const x = p < land
        ? -pw + (touchdown + pw) * a
        : touchdown + (stop - touchdown) * (1 - (1 - (p - land) / (1 - land)) ** 2);
      const top = (p < land ? wheels : CENTRE) - (CESSNA.length - 1);
      sprite(ctx, CESSNA, x, top, (g) => (g === "[" || g === "]" ? C.plane : C.ink));
      // A red stripe down the fuselage, and a spinning prop.
      for (let i = 6; i < 22; i++) cell(ctx, Math.round(x) + i, Math.round(top) + 3, "_", C.accent, true);
      const prop = reduced ? "|" : "|/-\\"[Math.floor(t * 18) % 4];
      cell(ctx, Math.round(x) + PROP, Math.round(top) + 3, prop, C.ink, true);
      // Tyre smoke just after touchdown.
      const puff = (p - land) / .1;
      if (puff > 0 && puff < 1) for (let i = 0; i < 7; i++) {
        cell(ctx, Math.round(x) + 12 - i - Math.round(puff * 5), CENTRE - (i % 2), i % 3 ? "~" : ".", C.dust, true);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const want = target();
      shown += (want - shown) * (reduced ? 1 : .12);
      draw(now);
      // The fixed plane up the page hands over to this one as the airfield arrives.
      if (sky) sky.style.opacity = String(1 - smooth(0, .2, want));
      if (visible && !reduced) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: "200px 0px" });
    io.observe(canvas);
    const onScroll = () => kick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    document.fonts.ready.then(() => { start = performance.now(); resize(); });
    resize();
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      if (sky) sky.style.removeProperty("opacity");
    };
  }, []);
  return (
    <canvas ref={ref} className="runway" role="img"
      aria-label="ASCII airfield: a Cessna 172 lands on runway 09 while jets wait on the taxiway" />
  );
}
