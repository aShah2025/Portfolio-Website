// Activity diagrams are drawn in screen pixels, then sampled into the same fine ASCII grid as the aircraft.
// Keep silhouettes stronger than the interior strokes, so the drawings still read in the compact mobile box.
type Draw = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) => void;
type Point = [number, number];

const COOL = "#6b9cff", LIGHT = "#b5d0ff", WARM = "#ff7a4a", DIM = "rgba(107,156,255,.4)", SHADE = "rgba(107,156,255,.18)";

const line = (c: CanvasRenderingContext2D, pts: Point[], width: number, color: string) => {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
};
const polygon = (c: CanvasRenderingContext2D, pts: Point[], fill: string, stroke = COOL, width = 3) => {
  c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath();
  c.fillStyle = fill; c.fill(); c.strokeStyle = stroke; c.lineWidth = width; c.lineJoin = "round"; c.stroke();
};
const box = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color = DIM, width = 3, radius = 0) => {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.roundRect(x, y, w, h, radius); c.stroke();
};
const dot = (c: CanvasRenderingContext2D, px: number, py: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill(); };
const ring = (c: CanvasRenderingContext2D, px: number, py: number, r: number, width: number, color: string, from = 0, to = Math.PI * 2) => {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.beginPath(); c.arc(px, py, r, from, to); c.stroke();
};
const ellipse = (c: CanvasRenderingContext2D, px: number, py: number, rx: number, ry: number, color: string, width = 3) => {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); c.stroke();
};
const ease = (k: number) => k * k * (3 - 2 * k);
const loop = (t: number, period: number) => (t % period) / period;

const DRAWINGS: Record<string, Draw> = {
  // Daily macros with measurement ticks, individual bar caps and a segmented calorie dial.
  kura: (c, x, y, w, h, t) => {
    const k = ease(Math.min(1, loop(t, 6) * 1.6)), base = y + h * 0.84, bh = h * 0.58, bw = w * 0.105;
    for (let i = 0; i <= 6; i++) line(c, [[x + w * 0.03, base - bh * i / 6], [x + w * 0.59, base - bh * i / 6]], 2.5, SHADE);
    [0.85, 0.58, 0.72].forEach((v, i) => {
      const bx = x + w * (0.08 + i * 0.18), height = bh * v * k, color = i === 1 ? WARM : COOL;
      box(c, bx, base - bh, bw, bh, DIM, 3, 4);
      c.fillStyle = i === 1 ? "rgba(255,122,74,.28)" : SHADE; c.fillRect(bx + 4, base - height, bw - 8, height);
      box(c, bx + 3, base - height, bw - 6, height, color, 4, 2);
      for (let j = 1; j < 5; j++) line(c, [[bx + bw * 0.26, base - bh * j / 5], [bx + bw * 0.74, base - bh * j / 5]], 2.5, DIM);
      line(c, [[bx + bw * 0.25, base + h * 0.045], [bx + bw * 0.75, base + h * 0.045]], 4, color);
    });
    const cx = x + w * 0.79, cy = y + h * 0.48, r = Math.min(w * 0.16, h * 0.26);
    ring(c, cx, cy, r, 8, DIM); ring(c, cx, cy, r, 8, WARM, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.72 * k);
    ring(c, cx, cy, r * 0.76, 2.5, DIM);
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; line(c, [[cx + Math.cos(a) * r * 1.17, cy + Math.sin(a) * r * 1.17], [cx + Math.cos(a) * r * 1.29, cy + Math.sin(a) * r * 1.29]], 2.5, i < 17 * k ? WARM : DIM); }
    const a = -Math.PI / 2 + Math.PI * 2 * 0.72 * k;
    line(c, [[cx, cy], [cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58]], 4, LIGHT); dot(c, cx, cy, 4, WARM);
  },
  // A face scan, blinking eyes and separate sleep / mood traces on a fine plotting grid.
  canary: (c, x, y, w, h, t) => {
    const cx = x + w * 0.5, cy = y + h * 0.29, r = Math.min(w, h) * 0.2, blink = loop(t, 3.2) > 0.93 ? 0.12 : 1;
    ellipse(c, cx, cy, r * 0.82, r, COOL, 4);
    for (const side of [-1, 1]) {
      ring(c, cx + side * r * 0.79, cy, r * 0.17, 3, DIM);
      line(c, [[cx + side * r * 0.21, cy - r * 0.31], [cx + side * r * 0.49, cy - r * 0.35]], 3, LIGHT);
      ellipse(c, cx + side * r * 0.34, cy - r * 0.12, r * 0.11, Math.max(1, r * 0.105 * blink), LIGHT, 3);
      dot(c, cx + side * r * 0.34, cy - r * 0.12, 2.5 * blink, COOL);
    }
    line(c, [[cx, cy - r * 0.08], [cx - r * 0.09, cy + r * 0.23], [cx + r * 0.07, cy + r * 0.23]], 2.5, DIM);
    line(c, [[cx - r * 0.27, cy + r * 0.46], [cx, cy + r * 0.53], [cx + r * 0.27, cy + r * 0.46]], 3.5, WARM);
    for (const side of [-1, 1]) { const bx = cx + side * r * 1.24; line(c, [[bx - side * r * 0.28, cy - r], [bx, cy - r], [bx, cy - r * 0.72]], 3, DIM); line(c, [[bx - side * r * 0.28, cy + r], [bx, cy + r], [bx, cy + r * 0.72]], 3, DIM); }
    for (let i = 0; i <= 4; i++) line(c, [[x + w * 0.06, y + h * (0.64 + i * 0.07)], [x + w * 0.94, y + h * (0.64 + i * 0.07)]], 2, SHADE);
    for (let trace = 0; trace < 2; trace++) {
      const pts: Point[] = Array.from({ length: 81 }, (_, i) => { const u = i / 80; return [x + w * (0.07 + u * 0.86), y + h * (0.74 + trace * 0.12 + Math.sin(u * (trace ? 17 : 11) - t * (trace ? 1.6 : 1)) * (trace ? 0.028 : 0.04))]; });
      line(c, pts, trace ? 3 : 4, trace ? DIM : WARM); dot(c, ...pts[pts.length - 1], trace ? 3 : 5, trace ? COOL : WARM);
    }
  },
  // A traversed taste graph over a calibrated risk dial; all of the dial stays inside the diagram.
  culturerisk: (c, x, y, w, h, t) => {
    const nodes: Point[] = [[0.5, 0.27], [0.2, 0.15], [0.8, 0.12], [0.16, 0.48], [0.84, 0.46]].map(([u, v]) => [x + u * w, y + v * h]);
    [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [2, 4], [1, 2], [3, 4]].forEach(([a, b]) => line(c, [nodes[a], nodes[b]], a ? 2.5 : 3.5, DIM));
    const hop = Math.floor(t / 0.9) % 4 + 1, k = ease((t % 0.9) / 0.9), nr = Math.min(w, h) * 0.038;
    const [hx, hy] = nodes[hop]; dot(c, nodes[0][0] + (hx - nodes[0][0]) * k, nodes[0][1] + (hy - nodes[0][1]) * k, 4, WARM);
    nodes.forEach(([nx, ny], i) => {
      dot(c, nx, ny, nr * (i ? 1 : 1.45), "#000"); ring(c, nx, ny, nr * (i ? 1 : 1.45), 3.5, i === hop ? WARM : COOL);
      ring(c, nx, ny, nr * (i ? 0.45 : 0.8), 2.5, i === hop ? WARM : DIM); dot(c, nx, ny, 2.5, LIGHT);
    });
    const gx = x + w * 0.5, gy = y + h * 0.91, gr = Math.min(w * 0.28, h * 0.27), level = 0.35 + Math.sin(t * 0.8) * 0.15;
    ring(c, gx, gy, gr, 5, DIM, Math.PI, Math.PI * 2); ring(c, gx, gy, gr, 5, WARM, Math.PI, Math.PI + Math.PI * level);
    for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; line(c, [[gx + Math.cos(a) * gr * 0.84, gy + Math.sin(a) * gr * 0.84], [gx + Math.cos(a) * gr * 0.95, gy + Math.sin(a) * gr * 0.95]], 2.5, i < 12 * level ? WARM : COOL); }
    const a = Math.PI + Math.PI * level; line(c, [[gx, gy], [gx + Math.cos(a) * gr * 0.73, gy + Math.sin(a) * gr * 0.73]], 4, WARM); dot(c, gx, gy, 5, LIGHT);
    line(c, [[gx - gr * 0.25, gy + h * 0.05], [gx + gr * 0.25, gy + h * 0.05]], 3, DIM);
  },
  // Packed supplies leave a central warehouse and arrive at four little classroom buildings.
  refill: (c, x, y, w, h, t) => {
    const cx = x + w / 2, cy = y + h / 2, size = Math.min(w, h), spots: Point[] = [[0.16, 0.2], [0.84, 0.22], [0.18, 0.79], [0.82, 0.78]].map(([u, v]) => [x + u * w, y + v * h]);
    spots.forEach(([sx, sy], i) => {
      c.setLineDash([5, 9]); line(c, [[cx, cy], [sx, sy]], 2.5, DIM); c.setLineDash([]);
      const k = loop(t + i * 0.4, 1.6), px = cx + (sx - cx) * k, py = cy + (sy - cy) * k, parcel = size * 0.02;
      box(c, px - parcel, py - parcel, parcel * 2, parcel * 2, WARM, 3, 1); line(c, [[px, py - parcel], [px, py + parcel]], 2.5, WARM);
      const bw = w * 0.12, bh = h * 0.12;
      polygon(c, [[sx - bw * 0.6, sy - bh * 0.4], [sx, sy - bh], [sx + bw * 0.6, sy - bh * 0.4]], "#000", COOL, 3);
      c.fillStyle = "#000"; c.fillRect(sx - bw / 2, sy - bh * 0.4, bw, bh);
      box(c, sx - bw / 2, sy - bh * 0.4, bw, bh, COOL, 3); box(c, sx - bw * 0.11, sy + bh * 0.1, bw * 0.22, bh * 0.5, LIGHT, 2.5);
      for (const side of [-1, 1]) box(c, sx + side * bw * 0.31 - bw * 0.08, sy - bh * 0.15, bw * 0.16, bh * 0.24, DIM, 2.5);
    });
    const pulse = loop(t, 1.6); c.globalAlpha = (1 - pulse) * 0.5; ring(c, cx, cy, size * (0.12 + pulse * 0.15), 3, WARM); c.globalAlpha = 1;
    const bw = w * 0.2, bh = h * 0.19; polygon(c, [[cx - bw * 0.6, cy - bh * 0.4], [cx, cy - bh * 0.85], [cx + bw * 0.6, cy - bh * 0.4]], "#000", WARM, 4);
    c.fillStyle = "#000"; c.fillRect(cx - bw / 2, cy - bh * 0.4, bw, bh); box(c, cx - bw / 2, cy - bh * 0.4, bw, bh, WARM, 4);
    box(c, cx - bw * 0.25, cy - bh * 0.06, bw * 0.5, bh * 0.66, COOL, 3); for (let i = 0; i < 4; i++) line(c, [[cx - bw * 0.25, cy + bh * (0.04 + i * 0.15)], [cx + bw * 0.25, cy + bh * (0.04 + i * 0.15)]], 2.5, DIM);
  },
  // Building footprints, a small park, route nodes and a proper hollow map pin.
  wayfinder: (c, x, y, w, h, t) => {
    for (let col = 0; col < 6; col++) for (let row = 0; row < 5; row++) {
      const bx = x + w * (0.035 + col * 0.16), by = y + h * (0.05 + row * 0.18), bw = w * 0.12, bh = h * 0.125;
      box(c, bx, by, bw, bh, SHADE, 2.5, 3);
      if ((col + row * 2) % 4 === 0) { box(c, bx + bw * 0.17, by + bh * 0.2, bw * 0.55, bh * 0.5, DIM, 2.5); }
      else if ((col * 3 + row) % 7 === 0) for (let j = 0; j < 3; j++) ring(c, bx + bw * (0.25 + j * 0.25), by + bh * (0.35 + (j % 2) * 0.3), Math.min(bw, bh) * 0.13, 2.5, DIM);
    }
    const route: Point[] = [[0.03, 0.91], [0.34, 0.91], [0.34, 0.73], [0.5, 0.73], [0.5, 0.37], [0.82, 0.37], [0.82, 0.2]].map(([u, v]) => [x + u * w, y + v * h]);
    line(c, route, 3, DIM);
    const k = ease(Math.min(1, loop(t, 5) * 1.4)), segs = route.length - 1, upto = k * segs, pts = route.slice(0, Math.floor(upto) + 1);
    if (upto < segs) { const i = Math.floor(upto), f = upto - i; pts.push([route[i][0] + (route[i + 1][0] - route[i][0]) * f, route[i][1] + (route[i + 1][1] - route[i][1]) * f]); }
    line(c, pts, 6, WARM); route.slice(1, -1).forEach(([px, py], i) => { if (i < upto) { dot(c, px, py, 5, "#000"); ring(c, px, py, 5, 2.5, WARM); } });
    ring(c, ...route[0], 7, 3, LIGHT); if (pts.length) dot(c, ...pts[pts.length - 1], 5, LIGHT);
    const [ex, ey] = route[segs], pr = Math.min(w, h) * 0.055;
    c.beginPath(); c.moveTo(ex, ey); c.bezierCurveTo(ex - pr * 0.45, ey - pr * 0.7, ex - pr, ey - pr * 1.35, ex - pr, ey - pr * 1.9); c.arc(ex, ey - pr * 1.9, pr, Math.PI, 0); c.bezierCurveTo(ex + pr, ey - pr * 1.35, ex + pr * 0.45, ey - pr * 0.7, ex, ey); c.closePath(); c.fillStyle = "#000"; c.fill(); c.strokeStyle = COOL; c.lineWidth = 4; c.stroke(); ring(c, ex, ey - pr * 1.9, pr * 0.38, 3, LIGHT);
  },
  // A folded letter whose lines are highlighted one by one, each tied to a calendar page counting down.
  clearpath: (c, x, y, w, h, t) => {
    const px = x + w * 0.06, py = y + h * 0.08, pw = w * 0.46, ph = h * 0.84, fold = pw * 0.16;
    polygon(c, [[px, py], [px + pw - fold, py], [px + pw, py + fold], [px + pw, py + ph], [px, py + ph]], "#000", COOL, 4);
    line(c, [[px + pw - fold, py], [px + pw - fold, py + fold], [px + pw, py + fold]], 3, DIM);
    line(c, [[px + pw * 0.1, py + ph * 0.09], [px + pw * 0.55, py + ph * 0.09]], 5, LIGHT);
    const rows = 9, lit = Math.floor(loop(t, 6.3) * 7), steps = [2, 4, 7];
    for (let i = 0; i < rows; i++) {
      const ly = py + ph * (0.2 + i * 0.085), len = [0.8, 0.72, 0.78, 0.6, 0.8, 0.7, 0.76, 0.5, 0.66][i], hot = steps.indexOf(i);
      if (hot >= 0 && hot < lit) { c.fillStyle = "rgba(255,122,74,.22)"; c.fillRect(px + pw * 0.08, ly - ph * 0.03, pw * len, ph * 0.06); }
      line(c, [[px + pw * 0.1, ly], [px + pw * (0.1 + len - 0.04), ly]], 2.5, hot >= 0 && hot < lit ? WARM : DIM);
    }
    const cx = x + w * 0.62, cw = w * 0.32, ch = h * 0.3;
    steps.forEach((row, i) => {
      const cy = y + h * (0.08 + i * 0.31), on = i < lit, ly = py + ph * (0.2 + row * 0.085);
      if (on) { c.setLineDash([4, 7]); line(c, [[px + pw * 0.9, ly], [cx, cy + ch * 0.5]], 2.5, WARM); c.setLineDash([]); }
      box(c, cx, cy, cw, ch * 0.82, on ? WARM : DIM, 3, 4);
      c.fillStyle = on ? "rgba(255,122,74,.25)" : SHADE; c.fillRect(cx + 2, cy + 2, cw - 4, ch * 0.2);
      for (const u of [0.25, 0.75]) line(c, [[cx + cw * u, cy - ch * 0.07], [cx + cw * u, cy + ch * 0.1]], 3, on ? LIGHT : DIM);
      for (let d = 0; d < 5; d++) line(c, [[cx + cw * (0.12 + d * 0.17), cy + ch * 0.48], [cx + cw * (0.2 + d * 0.17), cy + ch * 0.48]], 2.5, on && d === i + 1 ? WARM : DIM);
      if (on) ring(c, cx + cw * (0.16 + (i + 1) * 0.17), cy + ch * 0.48, Math.min(cw, ch) * 0.1, 2.5, WARM);
    });
  },
  // Individually rimmed coin stacks climb toward a marked goal.
  sum: (c, x, y, w, h, t) => {
    const k = loop(t, 5), base = y + h * 0.87, rx = w * 0.065, ry = Math.min(h * 0.022, rx * 0.3), step = h * 0.09;
    line(c, [[x + w * 0.04, base + ry * 2], [x + w * 0.97, base + ry * 2]], 3, DIM);
    for (let i = 0; i < 5; i++) {
      const n = Math.max(0, Math.min(i + 2, Math.floor(k * 13) - i)), cx = x + w * (0.12 + i * 0.19);
      for (let j = 0; j < n; j++) {
        const yy = base - j * step, color = j % 2 ? COOL : WARM;
        c.fillStyle = "#000"; c.beginPath(); c.ellipse(cx, yy, rx, ry, 0, 0, Math.PI * 2); c.fill();
        line(c, [[cx - rx, yy - step * 0.6], [cx - rx, yy], [cx, yy + ry], [cx + rx, yy], [cx + rx, yy - step * 0.6]], 3, color);
        ellipse(c, cx, yy - step * 0.6, rx, ry, color, 3); ellipse(c, cx, yy - step * 0.6, rx * 0.65, ry * 0.62, DIM, 2.5);
        for (const u of [-0.6, -0.2, 0.2, 0.6]) line(c, [[cx + rx * u, yy + ry * 0.55], [cx + rx * u, yy - step * 0.25]], 2, DIM);
      }
      line(c, [[cx - rx * 0.45, base + h * 0.075], [cx + rx * 0.45, base + h * 0.075]], 3, DIM);
    }
    c.setLineDash([5, 8]); line(c, [[x + w * 0.04, y + h * 0.27], [x + w * 0.96, y + h * 0.27]], 2.5, DIM); c.setLineDash([]);
    line(c, [[x + w * 0.91, y + h * 0.28], [x + w * 0.91, y + h * 0.1]], 3, WARM);
    polygon(c, [[x + w * 0.91, y + h * 0.1], [x + w * 0.98, y + h * 0.135], [x + w * 0.91, y + h * 0.18]], "rgba(255,122,74,.25)", WARM, 3);
  },
  // A shoreline in profile: the tide climbs until the low road floods and the homes past it are cut off.
  islanded: (c, x, y, w, h, t) => {
    const at = (u: number, v: number): Point => [x + u * w, y + v * h];
    const tide = 0.5 - 0.5 * Math.cos(t * 0.9), level = 0.84 - 0.2 * tide, cut = level < 0.735;
    const land: Point[] = [at(0, 0.5), at(0.2, 0.53), at(0.34, 0.68), at(0.42, 0.76), at(0.56, 0.76), at(0.64, 0.68), at(0.74, 0.57), at(1, 0.55)];
    for (let i = 0; i < 6; i++) {
      const pts: Point[] = Array.from({ length: 61 }, (_, j) => at(j / 60, level + i * 0.045 + Math.sin(j * 0.55 + t * 2 + i * 1.7) * 0.006));
      line(c, pts, i ? 3 : 5, i ? DIM : LIGHT);
    }
    polygon(c, [...land, at(1, 1), at(0, 1)], "#000", "#000", 1);
    for (let i = 1; i < 4; i++) line(c, land.map(([px, py]): Point => [px, py + h * 0.075 * i]), 2.5, SHADE);
    line(c, land, 6, COOL);
    if (cut) { c.setLineDash([7, 8]); line(c, land.slice(2, 6), 7, WARM); c.setLineDash([]); }
    const house = (u: number, v: number, s: number, color: string) => {
      const [px, py] = at(u, v), bw = w * 0.07 * s, bh = h * 0.085 * s;
      polygon(c, [[px - bw * 0.68, py - bh], [px, py - bh * 1.75], [px + bw * 0.68, py - bh]], "#000", color, 3.5);
      box(c, px - bw / 2, py - bh, bw, bh, color, 3.5); box(c, px - bw * 0.13, py - bh * 0.55, bw * 0.26, bh * 0.55, DIM, 2.5);
    };
    house(0.06, 0.49, 1, COOL); house(0.17, 0.51, 0.85, COOL);
    ([[0.76, 0.545, 0.85], [0.86, 0.54, 1.05], [0.955, 0.535, 0.8]] as const).forEach(([u, v, s]) => house(u, v, s, cut ? WARM : COOL));
    // The tide table above it, with the level that closes the road marked across.
    const curve = (u: number) => 0.18 - Math.cos(u * Math.PI * 4) * -0.085;
    c.setLineDash([5, 8]); line(c, [at(0.04, 0.16), at(0.96, 0.16)], 2.5, DIM); c.setLineDash([]);
    line(c, Array.from({ length: 81 }, (_, i) => at(0.04 + i / 80 * 0.92, curve(i / 80))), 4, COOL);
    const now = (t * 0.9 / (Math.PI * 4)) % 1; dot(c, ...at(0.04 + now * 0.92, curve(now)), 7, cut ? WARM : LIGHT);
  },
  // Recall fades between reviews and lasts longer after each one, above a sheet of answer bubbles.
  adaptprep: (c, x, y, w, h, t) => {
    const left = x + w * 0.07, right = x + w * 0.96, top = y + h * 0.07, base = y + h * 0.62, k = ease(Math.min(1, loop(t, 7) * 1.35));
    line(c, [[left, top], [left, base], [right, base]], 4, COOL);
    for (let i = 1; i < 5; i++) line(c, [[left - w * 0.02, base - (base - top) * i / 5], [left, base - (base - top) * i / 5]], 2.5, DIM);
    const py = (p: number) => base - (base - top) * (p - 0.32) * 1.4, px = (u: number) => left + (right - left) * u;
    c.setLineDash([5, 8]); line(c, [[left, py(0.5)], [right, py(0.5)]], 2.5, DIM); c.setLineDash([]);
    [[0, 0.12], [0.12, 0.32], [0.32, 0.6], [0.6, 1]].forEach(([from, to], i) => {
      if (k <= from) return;
      const end = Math.min(k, to), pts: Point[] = Array.from({ length: 25 }, (_, j) => { const u = from + (end - from) * j / 24; return [px(u), py(2 ** (-(u - from) / (to - from)))]; });
      if (i) { line(c, [[px(from), py(0.5)], [px(from), py(1)]], 4, WARM); dot(c, px(from), py(1), 6, WARM); }
      line(c, pts, 5, LIGHT);
      if (end === k) dot(c, ...pts[24], 6, WARM);
    });
    const r = Math.min(w * 0.032, h * 0.04);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) {
      const sx = x + w * (0.08 + col * 0.48), sy = y + h * (0.73 + row * 0.105), n = row * 2 + col, on = k * 7 > n + 0.6;
      line(c, [[sx, sy], [sx + w * 0.035, sy]], 4, DIM);
      for (let b = 0; b < 4; b++) { const bx = sx + w * (0.095 + b * 0.085), pick = on && b === [1, 3, 0, 2, 1, 3][n]; ring(c, bx, sy, r, 3, pick ? WARM : COOL); if (pick) dot(c, bx, sy, r * 0.62, WARM); }
    }
  },
  // A note goes in, a frame comes out, and the playhead runs over the cut below.
  weave: (c, x, y, w, h, t) => {
    const k = loop(t, 6), bx = x + w * 0.03, by = y + h * 0.06, bw = w * 0.36, bh = h * 0.27;
    box(c, bx, by, bw, bh, COOL, 4, 12); polygon(c, [[bx + bw * 0.16, by + bh], [bx + bw * 0.16, by + bh + h * 0.06], [bx + bw * 0.34, by + bh]], "#000", COOL, 3);
    [0.72, 0.56, 0.66].forEach((len, i) => line(c, [[bx + bw * 0.13, by + bh * (0.27 + i * 0.23)], [bx + bw * (0.13 + len * Math.min(1, Math.max(0.04, k * 9 - i))), by + bh * (0.27 + i * 0.23)]], 4, i ? DIM : LIGHT));
    const fx = x + w * 0.5, fw = w * 0.47, fh = h * 0.42, fy = y + h * 0.05, cx = fx + fw / 2, cy = fy + fh / 2, s = Math.min(fw, fh) * 0.17;
    box(c, fx, fy, fw, fh, COOL, 4, 6); line(c, [[fx + fw * 0.05, fy + fh * 0.86], [fx + fw * 0.95, fy + fh * 0.86]], 3, DIM); line(c, [[fx + fw * 0.05, fy + fh * 0.86], [fx + fw * (0.05 + 0.9 * k), fy + fh * 0.86]], 5, WARM);
    polygon(c, [[cx - s * 0.7, cy - s * 1.25], [cx + s, cy - s * 0.25], [cx - s * 0.7, cy + s * 0.75]], "rgba(255,122,74,.25)", WARM, 4);
    const left = x + w * 0.03, right = x + w * 0.97, span = right - left;
    for (let i = 0; i <= 16; i++) line(c, [[left + span * i / 16, y + h * 0.55], [left + span * i / 16, y + h * (i % 4 ? 0.57 : 0.585)]], 2.5, DIM);
    const cuts = [0, 0.21, 0.36, 0.63, 0.8, 1], ty = y + h * 0.62, th = h * 0.14;
    cuts.slice(0, -1).forEach((from, i) => {
      const ax = left + span * from + 3, aw = span * (cuts[i + 1] - from) - 6, on = k >= from && k < cuts[i + 1];
      c.fillStyle = on ? "rgba(255,122,74,.25)" : SHADE; c.fillRect(ax, ty, aw, th); box(c, ax, ty, aw, th, on ? WARM : COOL, 3.5, 4);
      line(c, [[ax + aw * 0.2, ty + th * 0.75], [ax + aw * 0.45, ty + th * 0.35], [ax + aw * 0.62, ty + th * 0.6], [ax + aw * 0.8, ty + th * 0.4]], 2.5, on ? WARM : DIM);
    });
    const ay = y + h * 0.89;
    for (let i = 0; i < 48; i++) { const amp = h * (0.012 + 0.045 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37))), ax = left + span * (i + 0.5) / 48; line(c, [[ax, ay - amp], [ax, ay + amp]], 3, i / 48 < k ? WARM : DIM); }
    const head = left + span * k; line(c, [[head, y + h * 0.55], [head, y + h * 0.97]], 4, LIGHT); polygon(c, [[head - 8, y + h * 0.53], [head + 8, y + h * 0.53], [head, y + h * 0.565]], LIGHT, LIGHT, 2);
  },
  // Cash dips and splits into three futures; the worst one crosses zero and stops there.
  venturetrace: (c, x, y, w, h, t) => {
    const left = x + w * 0.06, right = x + w * 0.96, zero = y + h * 0.6, k = ease(Math.min(1, loop(t, 6.5) * 1.4)), px = (u: number) => left + (right - left) * u;
    for (let i = 0; i < 5; i++) line(c, [[left, y + h * (0.08 + i * 0.104)], [right, y + h * (0.08 + i * 0.104)]], 2, SHADE);
    line(c, [[left, y + h * 0.05], [left, y + h * 0.95]], 3.5, COOL);
    c.setLineDash([6, 7]); line(c, [[left, zero], [right, zero]], 3.5, DIM); c.setLineDash([]);
    const cash = (u: number, spend: number, growth: number) => 0.32 + u * spend - u * u * growth;
    ([[0.3, 0.52, COOL, 3.5], [0.46, 0.52, LIGHT, 5], [0.62, 0.3, WARM, 4.5]] as [number, number, string, number][]).forEach(([spend, growth, color, width]) => {
      const pts: Point[] = [];
      let out = false;
      for (let i = 0; i <= 60 && !out; i++) { const u = i / 60 * k, py = y + h * cash(u, spend, growth); pts.push([px(u), py]); out = py >= zero; }
      line(c, pts, width, color);
      const [ex, ey] = pts[pts.length - 1];
      if (out) { const s = Math.min(w, h) * 0.028; line(c, [[ex - s, ey - s], [ex + s, ey + s]], 5, WARM); line(c, [[ex - s, ey + s], [ex + s, ey - s]], 5, WARM); }
      else dot(c, ex, ey, 6, color);
    });
    // Net cash each month: money out at first, then money in.
    const mid = y + h * 0.82, bw = (right - left) / 24;
    line(c, [[left, mid], [right, mid]], 2.5, DIM);
    for (let i = 0; i < 24 && i / 24 <= k; i++) { const v = -0.075 + 0.0072 * i, top = Math.min(mid, mid - v * h), height = Math.abs(v) * h; box(c, left + i * bw + bw * 0.2, top, bw * 0.6, Math.max(3, height), v < 0 ? WARM : COOL, 3); }
  },
  // Alternating speech bubbles contain changing audio levels and a few quieter lines of argument.
  debate: (c, x, y, w, h, t) => {
    const turn = Math.floor(t / 2.2) % 2;
    [[0.06, 0.11, 0], [0.35, 0.53, 1]].forEach(([u, v, side]) => {
      const bx = x + u * w, by = y + v * h, bw = w * 0.58, bh = h * 0.28, on = side === turn, col = on ? (side ? WARM : COOL) : DIM;
      box(c, bx, by, bw, bh, col, 4, 12);
      const tail = bx + bw * (side ? 0.76 : 0.23); polygon(c, [[tail - 10, by + bh], [tail + (side ? 8 : -10), by + bh + h * 0.055], [tail + 10, by + bh]], "#000", col, 3);
      for (let i = 0; i < 11; i++) { const amp = on ? 0.15 + Math.abs(Math.sin(t * 4 + i * 0.75)) * 0.35 : 0.09; line(c, [[bx + bw * (0.16 + i * 0.067), by + bh * (0.44 - amp / 2)], [bx + bw * (0.16 + i * 0.067), by + bh * (0.44 + amp / 2)]], 3, col); }
      line(c, [[bx + bw * 0.16, by + bh * 0.79], [bx + bw * 0.65, by + bh * 0.79]], 2.5, DIM);
    });
  },
  // Woven belt edges, a folded square knot and stitched tails, followed by the next rank.
  kungfu: (c, x, y, w, h, t) => {
    const cy = y + h * 0.36, bh = h * 0.12, sway = Math.sin(t * 1.3) * w * 0.008;
    polygon(c, [[x + w * 0.035, cy - bh / 2], [x + w * 0.96, cy - bh / 2], [x + w * 0.965, cy + bh / 2], [x + w * 0.035, cy + bh / 2]], "rgba(255,122,74,.2)", WARM, 4);
    for (const side of [-1, 1]) { c.setLineDash([4, 5]); line(c, [[x + w * 0.05, cy + side * bh * 0.3], [x + w * 0.95, cy + side * bh * 0.3]], 2.5, WARM); c.setLineDash([]); }
    for (let i = 0; i < 18; i++) line(c, [[x + w * (0.06 + i * 0.05), cy - bh * 0.24], [x + w * (0.075 + i * 0.05), cy + bh * 0.24]], 2, DIM);
    const tails: Point[][] = [
      [[x + w * 0.48, cy], [x + w * 0.54, cy + bh * 0.5], [x + w * 0.41 + sway, cy + h * 0.38], [x + w * 0.34 + sway, cy + h * 0.35]],
      [[x + w * 0.48, cy + bh * 0.1], [x + w * 0.54, cy - bh * 0.1], [x + w * 0.67 - sway, cy + h * 0.33], [x + w * 0.6 - sway, cy + h * 0.36]],
    ];
    tails.forEach((pts, i) => { polygon(c, pts, "#000", WARM, 4); const end = pts[2], other = pts[3]; line(c, [[end[0] + (i ? -3 : 3), end[1] - h * 0.045], [other[0] + (i ? -3 : 3), other[1] - h * 0.045]], 4, COOL); });
    polygon(c, [[x + w * 0.44, cy - bh * 0.75], [x + w * 0.55, cy - bh * 0.55], [x + w * 0.57, cy + bh * 0.65], [x + w * 0.45, cy + bh * 0.7]], SHADE, COOL, 4);
    line(c, [[x + w * 0.455, cy - bh * 0.58], [x + w * 0.55, cy + bh * 0.52]], 3, LIGHT);
    const k = 0.9 + 0.1 * ease(loop(t, 4)); box(c, x + w * 0.05, y + h * 0.87, w * 0.9, h * 0.045, DIM, 3, 3);
    line(c, [[x + w * 0.06, y + h * 0.892], [x + w * (0.06 + k * 0.78), y + h * 0.892]], 4, COOL);
    for (let i = 0; i <= 8; i++) line(c, [[x + w * (0.06 + i * 0.1), y + h * 0.93], [x + w * (0.06 + i * 0.1), y + h * 0.95]], 2.5, DIM);
  },
  // Two octaves with beveled white keys, raised black keys and a few drifting notes.
  piano: (c, x, y, w, h, t) => {
    const n = 14, left = x + w * 0.035, keyboardW = w * 0.93, kw = keyboardW / n, top = y + h * 0.33, kh = h * 0.5;
    box(c, x + w * 0.018, top - h * 0.055, w * 0.964, kh + h * 0.1, COOL, 4, 5);
    line(c, [[left, top - h * 0.03], [left + keyboardW, top - h * 0.03]], 3, DIM);
    for (let i = 0; i < n; i++) {
      const down = Math.sin(t * 3 + i * 1.7) > 0.75, yy = top + (down ? h * 0.015 : 0), bx = left + i * kw, color = down ? WARM : COOL;
      c.fillStyle = down ? "rgba(255,122,74,.25)" : SHADE; c.fillRect(bx + 1, yy, kw - 2, kh);
      box(c, bx + 1, yy, kw - 2, kh, color, 2.5, 2);
      line(c, [[bx + kw * 0.15, yy + kh * 0.93], [bx + kw * 0.85, yy + kh * 0.93]], 2.5, down ? WARM : LIGHT);
    }
    for (let i = 0; i < n - 1; i++) if (i % 7 !== 2 && i % 7 !== 6) {
      const bx = left + (i + 1) * kw - kw * 0.3, height = kh * 0.6, down = Math.sin(t * 3 + i * 2.3 + 2) > 0.9;
      c.fillStyle = "#000"; c.fillRect(bx - 1, top, kw * 0.6 + 2, height + 2); box(c, bx, top, kw * 0.6, height, down ? WARM : LIGHT, 2.5, 1);
      line(c, [[bx + kw * 0.1, top + height * 0.85], [bx + kw * 0.5, top + height * 0.85]], 2.5, down ? WARM : DIM);
    }
    for (let i = 0; i < 4; i++) {
      const u = loop(t + i * 0.75, 3), nx = x + w * (0.18 + i * 0.21), ny = y + h * (0.25 - u * 0.17), r = Math.min(w, h) * 0.013;
      c.globalAlpha = Math.sin(u * Math.PI) * 0.8; ellipse(c, nx, ny, r * 1.4, r, i % 2 ? WARM : COOL, 3); line(c, [[nx + r * 1.3, ny], [nx + r * 1.3, ny - h * 0.06], [nx + r * 3.5, ny - h * 0.04]], 3, i % 2 ? WARM : COOL); c.globalAlpha = 1;
    }
  },
};

// Each activity owns its paint state and remains inside its allotted viewport, including moving vehicles.
export const SCENES: Record<string, Draw> = Object.fromEntries(Object.entries(DRAWINGS).map(([name, draw]) => [name, (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) => {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(c, x, y, w, h, t); c.restore();
}]));
