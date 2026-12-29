import { rand } from './math';

/**
 * Painted scenery: trees, reeds, travellers, birds, boats and ridges, drawn once in
 * ink-like strokes onto one sheet and stood in the worlds as flat cut-outs.
 * White paint glows, so lanterns are simply painted white.
 */
type Ctx = CanvasRenderingContext2D;
/** x, y, width, height on a sheet of 2048 by 1024 */
export const CUTS = {
  cypress: [0, 0, 256, 512], tree: [256, 0, 512, 512], traveller: [768, 0, 256, 512], vine: [1024, 0, 256, 512],
  heron: [1280, 0, 256, 256], reeds: [1536, 0, 512, 256], boat: [1280, 256, 512, 256], bird: [1792, 256, 256, 256],
  ridge: [0, 512, 1024, 256], peaks: [1024, 512, 1024, 256],
} as const;
export type Cut = keyof typeof CUTS;

const TAU = Math.PI * 2;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** tones of paint, dark to light */
const ink = (v: number, a = 1) => `rgba(${Math.round(v * 205)},${Math.round(v * 220)},${Math.round(v * 245)},${a})`;
const stroke = (c: Ctx, tone: string, w: number, points: number[]) => {
  c.strokeStyle = tone;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  if (points.length === 6) c.quadraticCurveTo(points[2], points[3], points[4], points[5]);
  else for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
};

const cypress = (c: Ctx) => {
  stroke(c, ink(0.12), 13, [128, 508, 128, 380]);
  range(1500).forEach(i => {
    const k = rand(i) ** 0.8, y = 20 + k * 440, half = Math.sin(Math.min(k * 1.12, 1) * Math.PI * 0.86) ** 0.8 * 74 + 3, u = rand(i + 1) * 2 - 1;
    const light = 0.12 + Math.max(0, u + 0.25) * 0.42 * rand(i + 2);
    stroke(c, ink(light), 3.2, [128 + u * half, y, 128 + u * half * 1.05, y - 10, 128 + u * half * 0.86, y - 24 - rand(i) * 12]);
  });
};
const limb = (c: Ctx, x: number, y: number, a: number, long: number, depth: number, id: number) => {
  const nx = x + Math.cos(a) * long, ny = y + Math.sin(a) * long;
  stroke(c, ink(0.1), depth ** 1.5 * 1.7, [x, y, (x + nx) / 2 + long * 0.16, (y + ny) / 2, nx, ny]);
  stroke(c, ink(0.34, 0.7), depth * 0.45, [x + depth * 1.1, y, (x + nx) / 2 + long * 0.16 + depth * 1.1, (y + ny) / 2, nx, ny]);
  if (depth < 4) range(26).forEach(k => {
    const r = 10 + rand(id + k) * 40, t = rand(id + k * 3) * TAU, lx = nx + Math.cos(t) * r * 1.25, ly = ny + Math.sin(t) * r * 0.7;
    c.fillStyle = ink(0.13 + Math.max(0, Math.cos(t) * 0.5 - Math.sin(t) * 0.6) * 0.55 * rand(id + k), 0.96);
    c.beginPath();
    c.ellipse(lx, ly, 3 + rand(k) * 5.5, 2 + rand(k + 1) * 2.5, rand(id + k) * 3, 0, TAU);
    c.fill();
  });
  if (depth > 1) [-0.55, 0.12, 0.6].forEach((d, k) => { if (k !== 1 || rand(id + 5) > 0.45) limb(c, nx, ny, a + d * (0.7 + rand(id + k) * 0.6), long * (0.66 + rand(id * 3 + k) * 0.16), depth - 1, id * 3 + k + 1); });
};
const traveller = (c: Ctx) => {
  // seen from behind: hat, long coat, a staff with a lantern
  const coat = new Path2D('M128 128 C92 136 84 190 78 262 C70 350 56 430 46 500 L196 500 C190 420 182 350 174 262 C168 190 162 136 128 128Z');
  c.fillStyle = ink(0.1);
  c.fill(coat);
  c.save();
  c.clip(coat);
  range(130).forEach(i => { const u = rand(i); stroke(c, ink(0.1 + u ** 3 * 0.6 * rand(i + 3)), 2.4, [110 + u * 50, 140 + rand(i) * 120, 100 + u * 84, 320, 60 + u * 140, 500]); });
  c.restore();
  stroke(c, ink(0.45), 4, [160, 150, 176, 260, 194, 496]);
  c.fillStyle = ink(0.14);
  c.beginPath();
  c.ellipse(128, 108, 21, 26, 0, 0, TAU);
  c.fill();
  c.fillStyle = ink(0.08);
  c.beginPath();
  c.ellipse(128, 92, 56, 12, -0.05, 0, TAU);
  c.fill();
  c.fill(new Path2D('M100 92 C100 48 156 48 156 92Z'));
  stroke(c, ink(0.55), 3, [128, 84, 160, 80, 184, 90]);
  stroke(c, ink(0.12), 22, [156, 178, 196, 200, 208, 238]);
  stroke(c, ink(0.3), 6, [208, 500, 208, 96]);
  stroke(c, ink(0.3), 4, [208, 100, 226, 92, 236, 116]);
  c.fillStyle = ink(0.2);
  c.fillRect(222, 116, 28, 46);
  c.fillStyle = '#fff';
  c.fillRect(227, 123, 18, 31);
};
const vine = (c: Ctx) => range(9).forEach(v => {
  const x = 28 + v * 25, long = 180 + rand(v) * 310, lean = (rand(v + 3) - 0.5) * 50;
  stroke(c, ink(0.16), 2.6, [x, 0, x + lean, long / 2, x + lean * 0.4, long]);
  range(Math.floor(long / 9)).forEach(i => {
    const k = (i * 9) / long, y = k * long, px = x + 2 * k * (1 - k) * lean + k * k * lean * 0.4, side = i % 2 ? 1 : -1;
    c.fillStyle = ink(0.14 + rand(v * 31 + i) ** 2 * 0.5);
    c.beginPath();
    c.ellipse(px + side * 8, y + 3, 9 * (1.1 - k * 0.5), 4.6, side * 0.7, 0, TAU);
    c.fill();
  });
});
const heron = (c: Ctx) => {
  c.lineCap = 'round';
  stroke(c, ink(0.3), 4, [116, 160, 118, 252]);
  stroke(c, ink(0.22), 4, [134, 160, 140, 206, 132, 252]);
  c.fillStyle = ink(0.42);
  c.fill(new Path2D('M60 176 C84 126 138 104 164 124 C176 150 146 176 104 178 C88 184 72 186 60 176Z'));
  range(26).forEach(i => stroke(c, ink(0.2 + rand(i) * 0.6), 2, [150 - i * 1.4, 122 + i * 1.6, 120 - i, 150 + i * 0.6, 72 + i * 1.6, 174]));
  stroke(c, ink(0.55), 13, [156, 128, 186, 92, 160, 62]);
  stroke(c, ink(0.55), 11, [160, 62, 158, 44, 176, 42]);
  c.fillStyle = ink(0.7);
  c.fill(new Path2D('M180 36 L236 48 L180 50Z'));
  stroke(c, ink(0.2), 4, [176, 38, 150, 34, 130, 44]);
};
const reeds = (c: Ctx) => range(130).forEach(i => {
  const x = 20 + rand(i) * 472, h = 70 + rand(i + 1) * 170, lean = (rand(i + 2) - 0.4) * 80;
  stroke(c, ink(0.08 + rand(i + 3) ** 2 * 0.42), 2 + rand(i) * 4.5, [x, 258, x + lean * 0.2, 258 - h * 0.6, x + lean, 258 - h]);
  if (i % 5 === 0) { c.fillStyle = ink(0.34); c.beginPath(); c.ellipse(x + lean, 252 - h, 5, 17, lean * 0.006, 0, TAU); c.fill(); }
});
const boat = (c: Ctx) => {
  c.fillStyle = ink(0.1);
  c.fill(new Path2D('M26 176 C120 232 392 232 490 164 C470 226 410 248 256 248 C110 248 56 226 26 176Z'));
  range(40).forEach(i => stroke(c, ink(0.12 + rand(i) * 0.4), 2, [50 + i * 10, 196 + rand(i) * 10, 60 + i * 10, 226, 74 + i * 9.4, 238]));
  // a small figure rowing, and a lantern on the bow
  c.fillStyle = ink(0.12);
  c.fill(new Path2D('M206 206 C204 150 214 120 238 112 C266 118 276 160 280 206Z'));
  c.beginPath();
  c.ellipse(238, 100, 13, 16, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(238, 90, 34, 7, 0, 0, TAU);
  c.fill();
  stroke(c, ink(0.5), 3, [250, 114, 270, 140, 276, 200]);
  stroke(c, ink(0.32), 5, [150, 250, 330, 118]);
  stroke(c, ink(0.32), 5, [440, 190, 440, 92]);
  c.fillStyle = '#fff';
  c.fillRect(430, 96, 20, 30);
};
const bird = (c: Ctx) => {
  c.fillStyle = ink(0.5);
  c.fill(new Path2D('M128 142 C100 96 58 82 10 96 C54 100 92 124 112 160Z'));
  c.fillStyle = ink(0.8);
  c.fill(new Path2D('M128 142 C156 92 200 70 248 78 C206 90 168 122 148 162Z'));
  c.fillStyle = ink(0.4);
  c.fill(new Path2D('M104 172 C116 140 146 134 176 144 C158 152 142 170 104 172Z'));
};
const mountains = (c: Ctx, sharp: number, seed: number) => {
  const h = (x: number) => { let v = 0, a = 1, f = 0.004; for (let o = 0; o < 6; o++) { v += Math.abs(Math.sin(x * f + seed * (o + 1) * 1.7)) * a; a *= 0.5; f *= 2.1; } return Math.max(4, (1.85 - v) * sharp * Math.sin((x / 1024) * Math.PI) ** 0.55); };
  c.beginPath();
  c.moveTo(0, 256);
  for (let x = 0; x <= 1024; x += 3) c.lineTo(x, 254 - h(x));
  c.lineTo(1024, 256);
  c.fillStyle = ink(0.2);
  c.fill();
  c.save();
  c.clip();
  range(1500).forEach(i => {
    const x = rand(i) * 1024, top = 254 - h(x), y = top + rand(i + 1) ** 1.6 * 150, slope = h(x + 6) - h(x - 6), lit = slope < 0;
    stroke(c, ink(lit ? 0.3 + rand(i + 2) * 0.42 : 0.1, 0.75), 1.6, [x, y, x + (lit ? 12 : -12), y + 13 + rand(i) * 16]);
  });
  c.restore();
};
/** paints one picture per step, so the work can be spread over quiet moments */
export function* paintScenery(canvas: HTMLCanvasElement, scale: number) {
  canvas.width = 2048 * scale;
  canvas.height = 1024 * scale;
  const c = canvas.getContext('2d')!;
  const painters: Record<Cut, () => void> = {
    cypress: () => cypress(c), tree: () => limb(c, 250, 510, -1.45, 116, 6, 5), traveller: () => traveller(c), vine: () => vine(c), heron: () => heron(c), reeds: () => reeds(c),
    boat: () => boat(c), bird: () => bird(c), ridge: () => mountains(c, 118, 1.3), peaks: () => mountains(c, 132, 4.4),
  };
  for (const name of Object.keys(CUTS) as Cut[]) {
    const [x, y, w, h] = CUTS[name];
    c.save();
    c.setTransform(scale, 0, 0, scale, x * scale, y * scale);
    c.beginPath();
    c.rect(1, 1, w - 2, h - 2);
    c.clip();
    painters[name]();
    c.restore();
    yield name;
  }
}
