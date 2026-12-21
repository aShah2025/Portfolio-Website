// The world the Cessna lands in: runway 09 at golden hour, with the sun setting behind the approach.
// Units are metres. The plane flies toward -Z (east), so +X is its right-hand side.
import type * as THREE_NS from "three";

type Three = typeof THREE_NS;

const TAU = Math.PI * 2;
const WIDTH = 23, LENGTH = 1000;
export const FT = 3.28084;

/** Where the sun sits, seen from the runway: low in the west, a little left of the centreline. */
const SUN = [-0.34, 0.46, 0.88] as const;

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------------------------
// The flight: everything about the plane and camera follows from one number, 0 (on final) to 1 (stopped).

export const TOUCHDOWN = 0.58;
const START = 230, TOUCH = -70, STOP = -180; // where along the runway, in z
const GLIDE = 0.063;                         // about 3.6 degrees
const FLARE = 4;                             // metres up where the round-out begins

export type Flight = { z: number; height: number; pitch: number; bank: number; knots: number };

export function flightAt(p: number): Flight {
  if (p < TOUCHDOWN) {
    const a = p / TOUCHDOWN, z = START + (TOUCH - START) * a;
    const u = (z - TOUCH) * GLIDE, q = u / FLARE;
    // Straight down the glide path, then a curve that meets the runway level.
    const height = u > FLARE ? u : FLARE * (2 * q * q - q * q * q);
    const flare = 1 - clamp(q);
    return { z, height, pitch: -0.025 + 0.115 * smooth(0, 1, flare), bank: Math.sin(a * 11) * 0.045 * (1 - a), knots: 65 - 9 * smooth(0.2, 1, flare) };
  }
  const r = (p - TOUCHDOWN) / (1 - TOUCHDOWN);
  return { z: TOUCH + (STOP - TOUCH) * (1 - (1 - r) ** 2), height: 0, pitch: 0.09 * (1 - smooth(0.02, 0.24, r)), bank: 0, knots: 56 * (1 - r) };
}

// Camera keys: progress, angle round from the tail (degrees), distance, height, how far ahead to look.
// It starts behind the plane looking down the runway and ends off the nose looking into the sunset.
const KEYS = [
  [0, 5, 23, 5.4, 34],
  [0.22, 14, 21, 4.4, 20],
  [0.42, 48, 19.5, 2.9, 3],
  [TOUCHDOWN, 84, 17.5, 2.2, 0.8],
  [0.8, 124, 16, 2, 0.3],
  [1, 145, 15, 2.2, 0],
];
export function cameraAt(p: number) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const t = clamp((p - k1[0]) / (k2[0] - k1[0]));
  // Catmull-Rom, so the camera glides through each key instead of stopping at it.
  const at = (n: number) => 0.5 * (2 * k1[n] + (k2[n] - k0[n]) * t + (2 * k0[n] - 5 * k1[n] + 4 * k2[n] - k3[n]) * t * t + (3 * k1[n] - k0[n] - 3 * k2[n] + k3[n]) * t * t * t);
  return { angle: at(1) * Math.PI / 180, distance: at(2), height: at(3), ahead: Math.max(0, at(4)) };
}

// ---------------------------------------------------------------------------------------------
// Painted textures, in the same brushwork as the sky at the top of the page.

function canvas(w: number, h: number) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  return [cv, cv.getContext("2d")!] as const;
}

// All the way round, from the horizon (bottom) to 50 degrees up. The sun is at SUN_U across.
const SUN_U = 0.694;
function paintSky(w: number) {
  const h = Math.round(w / 7.2), [cv, c] = canvas(w, h), rnd = seeded(11), u = h / 768;
  const g = c.createLinearGradient(0, 0, 0, h);
  ([[0, "#6f93cc"], [0.4, "#9db8de"], [0.68, "#d3d3dc"], [0.86, "#f0d3bd"], [1, "#edc0a0"]] as const).forEach(([o, col]) => g.addColorStop(o, col));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const sx = SUN_U * w, sy = h * 0.8;
  const glow = (r: number, stops: [number, string][]) => {
    const b = c.createRadialGradient(sx, sy, 0, sx, sy, r);
    stops.forEach(([o, col]) => b.addColorStop(o, col));
    c.fillStyle = b; c.fillRect(0, 0, w, h);
  };
  glow(w * 0.2, [[0, "rgba(255,190,120,.95)"], [0.35, "rgba(255,176,124,.55)"], [1, "rgba(255,170,130,0)"]]);
  const blob = (x: number, y: number, r: number, col: string, a: number) => {
    c.save(); c.translate(x, y); c.scale(2.6, 0.5);
    const b = c.createRadialGradient(0, 0, 0, 0, 0, r); b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = b; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  };
  for (let i = 0; i < 620; i++) {
    const x = rnd() * w, y = h * (rnd() < 0.55 ? 0.34 + (rnd() - 0.5) * 0.24 : 0.66 + (rnd() - 0.5) * 0.18), r = (30 + rnd() * 95) * u;
    const near = 1 - Math.min(1, Math.abs(x - sx) / (w * 0.2));
    blob(x, y + r * 0.2, r, near > 0.3 ? "188,112,110" : "132,124,160", 0.07 + rnd() * 0.08);
    blob(x, y, r * 0.8, near > 0.2 ? "255,214,160" : "250,232,222", 0.16 + rnd() * 0.22);
  }
  glow(h * 0.55, [[0, "rgba(255,248,214,1)"], [0.07, "rgba(255,240,190,1)"], [0.12, "rgba(255,214,146,.7)"], [1, "rgba(255,190,130,0)"]]);
  c.lineCap = "round";
  for (let i = 0; i < 24000; i++) {
    const x = rnd() * w, y = rnd() * h, len = (6 + rnd() * 24) * u, a = (rnd() - 0.5) * 0.5;
    c.strokeStyle = rnd() < 0.55 ? `rgba(255,246,228,${0.05 + rnd() * 0.08})` : `rgba(60,44,90,${0.03 + rnd() * 0.05})`;
    c.lineWidth = (1 + rnd() * 2.6) * u;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
  }
  return cv;
}

// Short dry strokes that tile, for grass or asphalt.
function paintGround(base: string, tones: string[], strokes: number, len: number, alpha: number, seed: number) {
  const S = 512, [cv, c] = canvas(S, S), rnd = seeded(seed);
  c.fillStyle = base; c.fillRect(0, 0, S, S); c.lineCap = "round";
  for (let i = 0; i < strokes; i++) {
    const x = rnd() * S, y = rnd() * S, a = (rnd() - 0.5) * 1.1, l = len * (0.4 + rnd());
    c.strokeStyle = tones[(rnd() * tones.length) | 0]; c.globalAlpha = alpha * (0.4 + rnd() * 0.6); c.lineWidth = 1 + rnd() * 3;
    // Repeat across the edges so the tile has no seam.
    for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) {
      if (x + ox < -40 || x + ox > S + 40 || y + oy < -40 || y + oy > S + 40) continue;
      c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke();
    }
  }
  return cv;
}

function softDot() {
  const [cv, c] = canvas(64, 64), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,.75)"); g.addColorStop(0.5, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return cv;
}

function paintNumber() {
  const [cv, c] = canvas(512, 512);
  c.fillStyle = "#fff"; c.font = "700 430px 'Arial Narrow', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("09", 256, 276, 470);
  return cv;
}

// ---------------------------------------------------------------------------------------------

export function buildAirfield(THREE: Three, plane: THREE_NS.Object3D, small: boolean) {
  const scene = new THREE.Scene(), rnd = seeded(5);
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { owned.push(x); return x; };
  const texture = (cv: HTMLCanvasElement, repeat?: [number, number]) => {
    const t = own(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  const haze = new THREE.Color("#e6c3aa");
  scene.fog = new THREE.Fog(haze, 160, 1500);

  // Light: a low warm sun that throws the plane's shadow up the runway ahead of it, and a soft sky fill.
  scene.add(new THREE.HemisphereLight("#d8e4ff", "#b79a72", 1.55));
  const sun = new THREE.DirectionalLight("#ffcf98", 3.4), aim = new THREE.Object3D();
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 320 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  sun.target = aim; scene.add(sun, aim);
  const fill = new THREE.DirectionalLight("#dfe6ff", 1.5); fill.position.set(6, 5, -7); scene.add(fill);

  // Flat things lie on the same plane, so they're drawn back to front instead of depth-tested.
  const flat = (geometry: THREE_NS.BufferGeometry, material: THREE_NS.Material, order: number) => {
    material.depthTest = false; material.depthWrite = false;
    // Three.js draws transparent things after solid ones, which would put the runway paint on top of the plane.
    // Custom blending keeps the see-through layers in the solid pass, so they stay on the ground.
    if (material.transparent) {
      material.transparent = false; material.blending = THREE.CustomBlending;
      material.blendSrcAlpha = THREE.OneFactor; material.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    }
    const m = new THREE.Mesh(own(geometry), own(material)); m.renderOrder = order; m.receiveShadow = true; scene.add(m); return m;
  };
  const ground = (w: number, l: number, x: number, z: number) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(x, 0, z);

  const sky = flat(new THREE.SphereGeometry(1900, 72, 16, 0, TAU, Math.PI * 40 / 180, Math.PI * 50 / 180),
    new THREE.MeshBasicMaterial({ map: texture(paintSky(small ? 4096 : 6144)), side: THREE.BackSide, fog: false }), -30);
  sky.rotation.y = Math.PI; // keep the seam behind the camera

  // Two ridges of hills, golden near and violet far, like the ones around San Jose.
  ([[1450, 118, "#a899ab", -29, 3.1], [1050, 62, "#b39a6e", -28, 7.7]] as const).forEach(([r, tall, colour, order, seed]) => {
    const n = 220, pos: number[] = [], index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU;
      let y = 0;
      for (const [f, amp] of [[3, 0.5], [7, 0.28], [13, 0.15], [29, 0.07]]) y += amp * (0.5 + 0.5 * Math.sin(a * f + seed * f));
      pos.push(Math.cos(a) * r, -5, Math.sin(a) * r, Math.cos(a) * r, 8 + tall * y, Math.sin(a) * r);
      if (i < n) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(index);
    flat(geo, new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }), order);
  });

  const lambert = (map: THREE_NS.Texture | null, color = "#ffffff") => new THREE.MeshLambertMaterial({ map, color });
  const grass = texture(paintGround("#8f9658", ["#a8a562", "#76844a", "#c0ab69", "#6c7d47", "#9aa25e"], 5200, 26, 0.5, 3), [90, 90]);
  flat(new THREE.CircleGeometry(1500, 64).rotateX(-Math.PI / 2), lambert(grass), -20);
  const asphaltArt = paintGround("#6d6a6e", ["#7c787a", "#5e5c62", "#86807d", "#666369"], 3600, 22, 0.45, 9);
  const asphalt = (w: number, l: number) => texture(asphaltArt, [w / 14, l / 14]);
  const mid = -LENGTH / 2;
  flat(ground(WIDTH + 5, LENGTH + 40, 0, mid), lambert(texture(asphaltArt, [2, 72]), "#c9bfae"), -19); // shoulders
  flat(ground(WIDTH, LENGTH, 0, mid), lambert(asphalt(WIDTH, LENGTH)), -18);
  const taxiX = -58;
  flat(ground(12, LENGTH, taxiX, mid), lambert(asphalt(12, LENGTH), "#d8d2cc"), -19);
  flat(ground(34, 190, taxiX - 22, -110), lambert(asphalt(34, 190), "#ded7ce"), -19); // ramp
  for (const z of [-26, -250]) flat(ground(Math.abs(taxiX), 12, taxiX / 2, z), lambert(asphalt(46, 12), "#d8d2cc"), -19.5);

  // Paint. Each mark is a rectangle: centre x, centre z, width, length.
  const marks = (rects: [number, number, number, number][], colour: string, opacity: number, order: number) => {
    const pos: number[] = [], normal: number[] = [];
    for (const [x, z, w, l] of rects) {
      const a = x - w / 2, b = x + w / 2, c = z - l / 2, d = z + l / 2;
      pos.push(a, 0, d, b, 0, d, b, 0, c, a, 0, d, b, 0, c, a, 0, c);
      for (let i = 0; i < 6; i++) normal.push(0, 1, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    flat(geo, new THREE.MeshLambertMaterial({ color: colour, transparent: true, opacity }), order);
  };
  const white: [number, number, number, number][] = [[-WIDTH / 2 + 0.5, mid, 0.5, LENGTH], [WIDTH / 2 - 0.5, mid, 0.5, LENGTH]];
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    white.push([side * (1.9 + i * 2.35), -9, 1.25, 13]);                  // threshold
    if (i < 3) for (const z of [-52, -118]) white.push([side * (5 + i * 1.5), z, 0.9, 12]); // touchdown zone
  }
  for (const side of [-1, 1]) white.push([side * 6, -84, 3.4, 22]);       // aiming point
  for (let z = -46; z > -LENGTH; z -= 30) white.push([0, z, 0.6, 18]);    // centreline
  marks(white, "#fffaf0", 0.92, -17);
  const yellow: [number, number, number, number][] = [[taxiX, mid, 0.35, LENGTH]];
  for (const z of [-26, -250]) yellow.push([taxiX / 2 - 6, z, Math.abs(taxiX) - 12, 0.35], [-20, z, 0.4, 12], [-21.2, z, 0.4, 12]);
  marks(yellow, "#e8b13a", 0.95, -17);
  flat(ground(13, 13, 0, -27), new THREE.MeshLambertMaterial({ map: texture(paintNumber()), transparent: true, opacity: 0.92 }), -17);

  // Lights: a lamp and a soft halo for each.
  const dot = texture(softDot());
  const lamps = (points: [number, number, number][], colour: string, size: number) => {
    const geo = own(new THREE.BufferGeometry()); geo.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
    const m = new THREE.Points(geo, own(new THREE.PointsMaterial({ map: dot, color: colour, size, transparent: true, depthWrite: false, fog: false })));
    m.renderOrder = 5; scene.add(m); return m;
  };
  const edge: [number, number, number][] = [], end: [number, number, number][] = [], approach: [number, number, number][] = [], taxi: [number, number, number][] = [];
  for (let z = -6; z > -LENGTH; z -= 24) edge.push([-WIDTH / 2 - 1.4, 0.35, z], [WIDTH / 2 + 1.4, 0.35, z]);
  for (let x = -10; x <= 10; x += 2.5) end.push([x, 0.3, 2]);
  for (let z = 16; z < 150; z += 13) for (let x = -2; x <= 2; x++) approach.push([x * 0.9, 0.5, z]);
  for (let x = -9; x <= 9; x += 1.8) approach.push([x, 0.5, 68]);
  for (let z = -10; z > -420; z -= 17) taxi.push([taxiX - 7, 0.3, z], [taxiX + 7, 0.3, z]);
  lamps(edge, "#fff0c4", 1.5); lamps(end, "#5fe08a", 1.5); lamps(approach, "#fff6dc", 1.7); lamps(taxi, "#5c8dff", 1.2);
  // PAPI beside the aiming point: two white and two red means on the glide path.
  lamps([[-22.5, 0.7, -78], [-19.8, 0.7, -78]], "#ffffff", 2.4); lamps([[-17.1, 0.7, -78], [-14.4, 0.7, -78]], "#ff3b30", 2.4);

  // Buildings, along the ramp on the left.
  const solid = (geometry: THREE_NS.BufferGeometry, colour: string, x: number, y: number, z: number, parent: THREE_NS.Object3D = scene) => {
    const m = new THREE.Mesh(own(geometry), own(new THREE.MeshLambertMaterial({ color: colour }))); m.position.set(x, y, z); parent.add(m); return m;
  };
  ([["#d9cdbb", -38], ["#a9573e", -68], ["#c8cdd0", -98], ["#d9cdbb", -160], ["#7c8f9c", -192]] as const).forEach(([colour, z]) => {
    const shape = new THREE.Shape(); shape.moveTo(-12, 0); shape.lineTo(-12, 6.4); shape.lineTo(0, 9.4); shape.lineTo(12, 6.4); shape.lineTo(12, 0);
    const hangar = solid(new THREE.ExtrudeGeometry(shape, { depth: 20, bevelEnabled: false }), colour, -120, 0, z); hangar.rotation.y = Math.PI / 2;
    solid(new THREE.BoxGeometry(0.4, 5.2, 18), "#5c5a60", -99.9, 2.6, z);
    for (let i = -1; i <= 1; i++) solid(new THREE.BoxGeometry(0.5, 5.2, 0.35), "#8a8784", -99.7, 2.6, z + i * 5);
  });
  const tower = new THREE.Group(); tower.position.set(-104, 0, -129); scene.add(tower);
  solid(new THREE.CylinderGeometry(2.3, 2.9, 19, 8), "#ddd3c4", 0, 9.5, 0, tower);
  solid(new THREE.CylinderGeometry(4.4, 3.1, 1.6, 8), "#b9ab98", 0, 19.6, 0, tower);
  solid(new THREE.CylinderGeometry(5, 4.1, 3.4, 8), "#39505f", 0, 22.1, 0, tower);
  solid(new THREE.CylinderGeometry(5.5, 5.5, 0.7, 8), "#ddd3c4", 0, 24.1, 0, tower);
  solid(new THREE.CylinderGeometry(0.12, 0.12, 6, 6), "#a9573e", 0, 27.2, 0, tower);

  // Oaks scattered well clear of the runway.
  const count = small ? 90 : 170, trees = new THREE.InstancedMesh(own(new THREE.IcosahedronGeometry(1, 1)), own(new THREE.MeshLambertMaterial({ color: "#ffffff" })), count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const left = rnd() < 0.6, s = 3 + rnd() * 4.5;
    const x = left ? -150 - rnd() * 260 : 95 + rnd() * 260, z = 420 - rnd() * 1100;
    trees.setMatrixAt(i, m4.compose(new THREE.Vector3(x, s * 0.62, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * TAU), new THREE.Vector3(s * 1.2, s * 0.85, s * 1.2)));
    trees.setColorAt(i, tint.set(["#5d6b3c", "#6f7a45", "#4f5e3a", "#7d7f49"][(rnd() * 4) | 0]));
  }
  scene.add(trees); owned.push(trees);

  // Windsock.
  const sock = new THREE.Group(); sock.position.set(-24, 5.4, -48); scene.add(sock);
  solid(new THREE.CylinderGeometry(0.09, 0.09, 5.4, 6), "#e9e2d6", -24, 2.7, -48);
  for (let i = 0; i < 4; i++) {
    const cone = solid(new THREE.CylinderGeometry(0.62 - i * 0.1, 0.52 - i * 0.1, 0.9, 10, 1, true).rotateZ(Math.PI / 2), i % 2 ? "#fff4e4" : "#e2582c", 0.5 + i * 0.9, 0, 0, sock);
    (cone.material as THREE_NS.Material).side = THREE.DoubleSide;
  }

  // A pair of Cessnas tied down on the ramp.
  if (!small) for (const [x, z, turn] of [[-82, -52, 1.9], [-84, -84, 1.35]]) {
    const parked = plane.clone(true); parked.position.set(x, 1.24, z); parked.rotation.set(0, turn, 0); scene.add(parked);
  }

  // Tyre smoke: puffs left at the touchdown point that swell and thin out.
  const puffs = Array.from({ length: 26 }, (_, i) => {
    const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: dot, color: "#f6ece2", transparent: true, depthWrite: false, opacity: 0 })));
    s.renderOrder = 6; scene.add(s);
    return { s, side: i % 2 ? 1.25 : -1.25, late: rnd() * 0.02, x: (rnd() - 0.5) * 1.2, up: 0.4 + rnd(), z: -(i / 26) * 9, grow: 2.2 + rnd() * 3 };
  });

  // Soft darkness where the aircraft sits on the runway, so it reads as resting on it.
  const contact = [[0, 0.2, 5.4, 7.6, 0.42], [-1.25, 0.62, 1.5, 2, 0.75], [1.25, 0.62, 1.5, 2, 0.75], [0, -1.62, 1.2, 1.7, 0.75]].map(([x, z, w, l, opacity]) => {
    const m = flat(ground(w, l, 0, 0), new THREE.MeshBasicMaterial({ map: dot, color: "#1d1a26", transparent: true, fog: false }), -10);
    return { m, x, z, opacity };
  });

  plane.traverse((o) => { o.castShadow = true; o.layers.enable(1); });
  scene.add(plane);
  const box = new THREE.Box3().setFromObject(plane), wheels = -box.min.y;
  const sunDir = new THREE.Vector3(...SUN).normalize(), warm = new THREE.Color("#edbd98"), cool = new THREE.Color("#d9c6c4");
  const look = new THREE.Vector3(), dir = new THREE.Vector3();

  /** Put the plane, camera, shadow and smoke where they belong at progress p; `time` only adds life. */
  function pose(p: number, time: number, camera: THREE_NS.PerspectiveCamera) {
    const f = flightAt(p), air = smooth(0, 6, f.height);
    const x = Math.sin(time * 0.7) * 0.25 * air, y = f.height + Math.sin(time * 1.1) * 0.12 * air;
    // Oleos squash as the weight comes on.
    const since = p - TOUCHDOWN, dip = since > 0 ? -0.09 * Math.exp(-since * 26) * Math.sin(since * 90) : 0;
    plane.position.set(x, wheels + y + dip, f.z);
    plane.rotation.set(f.pitch + Math.sin(time * 0.9) * 0.008 * air, 0, f.bank + Math.sin(time * 0.8) * 0.02 * air, "YXZ");

    const c = cameraAt(p), aspect = camera.aspect;
    // Keep the whole wingspan in frame on a tall screen, by widening the lens and then stepping back.
    const wide = 2 * Math.atan(Math.tan(20 * Math.PI / 180) / aspect) * 180 / Math.PI;
    camera.fov = Math.min(54, Math.max(33, wide));
    const back = Math.max(1, Math.tan(wide * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360));
    const d = c.distance * back;
    camera.position.set(plane.position.x * 0.5 + Math.sin(c.angle) * d, Math.max(1.5, y * 0.96 + c.height), f.z + Math.cos(c.angle) * d);
    look.set(plane.position.x * 0.5, y * (1 - c.ahead / 70) + 1.1 + (aspect < 1 ? 0 : 0.5), f.z - c.ahead);
    camera.lookAt(look);
    // On a tall screen, slide the frame up: more sunset, less empty grass under the wheels.
    if (aspect < 1) camera.setViewOffset(aspect, 1, 0, -0.07, aspect, 1); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    camera.getWorldDirection(dir);
    (scene.fog as THREE_NS.Fog).color.copy(cool).lerp(warm, clamp(dir.z * 0.6 + 0.5));

    // The shadow camera looks down the sun's rays, so it covers the plane and its shadow at any height.
    aim.position.copy(plane.position); sun.position.copy(plane.position).addScaledVector(sunDir, 60);
    sock.rotation.set(0, 0.5 + Math.sin(time * 1.7) * 0.16, -0.12 + Math.sin(time * 2.3) * 0.06);
    for (const { m, x: dx, z: dz, opacity } of contact) {
      m.position.set(plane.position.x + dx, 0, f.z + dz);
      (m.material as THREE_NS.MeshBasicMaterial).opacity = opacity * (1 - smooth(0, 2.5, y));
    }
    for (const k of puffs) {
      const age = (since - k.late) / 0.3, on = age > 0 && age < 1;
      k.s.visible = on;
      if (!on) continue;
      k.s.position.set(k.side + k.x * (1 + age * 2), 0.25 + k.up * age * 2.4, TOUCH + 0.6 + k.z + age * 2);
      k.s.scale.setScalar(0.8 + k.grow * Math.sqrt(age) * 1.5);
      (k.s.material as THREE_NS.SpriteMaterial).opacity = 0.62 * (1 - age) ** 1.6;
    }
    return f;
  }

  return { scene, pose, dispose: () => { sun.shadow.map?.dispose(); owned.forEach((o) => o.dispose()); } };
}
