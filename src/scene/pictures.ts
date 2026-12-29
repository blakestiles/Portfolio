import { clamp, rand } from './math';

/**
 * Moving illustrations for the project screens, drawn in code. They are pictures of an idea,
 * not of a product: no interface, no text, no data. Everything is laid out on 960 by 600.
 */
type Ctx = CanvasRenderingContext2D;
type Point = [number, number];

export const PICTURE = { width: 960, height: 600 };
const TAU = Math.PI * 2;
const ICE = '190,220,255';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const wrap = (v: number) => v - Math.floor(v);

const sky = (c: Ctx, top: string, low: string, until = 600) => {
  const g = c.createLinearGradient(0, 0, 0, until);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fillRect(0, 0, 960, 600);
};
const glow = (c: Ctx, x: number, y: number, r: number, a: number, rgb = ICE) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.35, `rgba(${rgb},${a * 0.3})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const shape = (c: Ctx, points: Point[], fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.fill();
};
const stars = (c: Ctx, t: number, until: number) => range(90).forEach(i => {
  c.fillStyle = `rgba(${ICE},${0.25 + 0.5 * rand(i) * (0.6 + 0.4 * Math.sin(t + i))})`;
  const s = 0.8 + rand(i + 9) ** 4 * 2.6;
  c.fillRect(rand(i + 1) * 960, rand(i + 2) * until, s, s);
});
/** height of a rolling skyline */
const hills = (x: number, seed: number, size: number) =>
  (Math.sin(x * 0.006 + seed) + Math.sin(x * 0.0137 + seed * 2.3) * 0.6 + Math.sin(x * 0.031 + seed * 5.1) * 0.24 + Math.sin(x * 0.083 + seed) * 0.07) * size;
const ridge = (c: Ctx, base: number, size: number, seed: number, move: number, fill: string, ink?: string) => {
  const top = range(97).map((i): Point => [i * 10, base - hills(i * 10 + move, seed, size)]);
  shape(c, [[0, 600], ...top, [960, 600]], fill);
  if (!ink) return;
  c.strokeStyle = ink;
  c.lineWidth = 1.2;
  c.beginPath();
  range(120).forEach(i => {
    const x = wrap((i * 8.13 * 10 - move) / 960) * 960, y = base - hills(x + move, seed, size), long = 14 + rand(i) * size * 0.9;
    c.moveTo(x, y + 3);
    c.lineTo(x - long * 0.35, y + long);
  });
  c.stroke();
};
/** a sheet of paper tumbling in the air */
const sheet = (c: Ctx, x: number, y: number, size: number, turn: number, light: number, fold = false) => {
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(turn) * 0.6);
  c.scale(size * (0.35 + 0.65 * Math.abs(Math.cos(turn * 0.8))), size);
  c.fillStyle = `rgba(${Math.round(110 + light * 130)},${Math.round(145 + light * 100)},${Math.round(205 + light * 50)},${0.35 + light * 0.65})`;
  c.beginPath();
  c.moveTo(-1, -0.66);
  c.quadraticCurveTo(0, -0.86, 1, -0.66);
  c.lineTo(1, 0.66);
  c.quadraticCurveTo(0, 0.46, -1, 0.66);
  c.fill();
  c.strokeStyle = 'rgba(14,26,56,0.7)';
  c.lineWidth = 0.09;
  c.beginPath();
  if (fold) { c.moveTo(-1, -0.6); c.lineTo(0, 0.12); c.lineTo(1, -0.6); }
  else [-0.3, 0, 0.3].forEach((l, i) => { c.moveTo(-0.65, l); c.lineTo(i === 2 ? 0.1 : 0.65, l); });
  c.stroke();
  c.restore();
};

/** water in horizontal pen strokes */
const water = (c: Ctx, from: number) => {
  const g = c.createLinearGradient(0, from, 0, 600);
  g.addColorStop(0, '#234486');
  g.addColorStop(1, '#060d22');
  c.fillStyle = g;
  c.fillRect(0, from, 960, 600 - from);
  range(110).forEach(i => {
    const k = rand(i + 7) ** 1.7;
    c.fillStyle = `rgba(140,180,255,${0.05 + 0.13 * rand(i + 1)})`;
    c.fillRect(rand(i) * 960, from + 4 + k * (590 - from), 30 + k * 150, 1 + k * 2);
  });
};

/** SafarAI: a lighthouse sweeps a sea of drifting letters and calls in the ones it finds */
const lighthouse = (c: Ctx, t: number) => {
  const lamp: Point = [716, 176], turn = t * 0.5;
  sky(c, '#050b1e', '#1f3f7e', 350);
  stars(c, t, 280);
  glow(c, 240, 330, 420, 0.24, '110,150,240');
  ridge(c, 330, 26, 4, 0, '#0c1a3c');
  water(c, 322);
  // the beam turns, so it narrows as it points at us
  const reach = Math.cos(turn), near = 1 - Math.abs(reach), wide = 34 + 120 * near;
  const end: Point = [lamp[0] + reach * 1100, lamp[1] + 130 + near * 420], far = Math.hypot(end[0] - lamp[0], end[1] - lamp[1]);
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(...lamp, 0, ...lamp, far * 0.94);
  g.addColorStop(0, `rgba(${ICE},0.75)`);
  g.addColorStop(0.5, `rgba(${ICE},0.2)`);
  g.addColorStop(1, `rgba(${ICE},0)`);
  shape(c, [[lamp[0], lamp[1] - 5], [end[0], end[1] - wide * 2.2], [end[0], end[1] + wide * 2.2], [lamp[0], lamp[1] + 5]], '#0000');
  c.fillStyle = g;
  c.fill();
  c.globalCompositeOperation = 'source-over';
  range(34).forEach(i => {
    const deep = rand(i + 3), y = 350 + deep ** 1.4 * 215, x = wrap(rand(i) + t * 0.004 * (0.4 + deep)) * 1000 - 20, size = 7 + deep * 20;
    const toward = Math.atan2(0.4 + deep, (x - lamp[0]) / 420), away = wrap((turn - toward) / TAU);
    const found = Math.exp(-away * 7);
    c.fillStyle = `rgba(150,190,255,${0.08 + found * 0.35})`;
    c.fillRect(x - size * 1.5, y + size * 0.7, size * 3, 1.6);
    sheet(c, x, y + Math.sin(t * 1.3 + i) * 3, size, Math.sin(t * 0.5 + i) * 0.5, found, true);
    // what it found lifts off as a spark
    const k = away * 2.4;
    if (k < 1) glow(c, x + (lamp[0] - x) * k ** 2, y + (lamp[1] - y) * k - Math.sin(k * Math.PI) * 60, 16, 0.9 * (1 - k * 0.6));
  });
  shape(c, [[560, 420], [600, 352], [650, 330], [690, 300], [752, 304], [800, 342], [868, 372], [900, 430]], '#081228');
  c.strokeStyle = 'rgba(120,160,235,0.35)';
  c.lineWidth = 1.4;
  range(26).forEach(i => { const x = 590 + i * 11; c.beginPath(); c.moveTo(x, 346 + rand(i) * 40); c.lineTo(x - 16, 384 + rand(i + 4) * 36); c.stroke(); });
  shape(c, [[686, 306], [698, 200], [734, 200], [748, 306]], '#c4d4f2');
  shape(c, [[718, 306], [718, 200], [734, 200], [748, 306]], '#5d79b4');
  [0.22, 0.6].forEach(k => shape(c, [[697 - k * 11, 200 + k * 106], [735 + k * 13, 200 + k * 106], [738 + k * 13, 222 + k * 106], [695 - k * 11, 222 + k * 106]], '#22386e'));
  shape(c, [[690, 200], [742, 200], [738, 192], [694, 192]], '#0d1a3a');
  shape(c, [[700, 192], [732, 192], [732, 164], [700, 164]], '#dcecff');
  shape(c, [[694, 164], [738, 164], [716, 142]], '#0d1a3a');
  glow(c, lamp[0], lamp[1], 90 + 60 * Math.abs(Math.sin(turn)), 0.9);
};
/** Synapse: three trees above ground, one mind below it */
const roots = (c: Ctx, t: number) => {
  sky(c, '#0a0a24', '#35408c', 350);
  stars(c, t, 220);
  glow(c, 480, 300, 430, 0.3, '130,130,245');
  ridge(c, 338, 22, 2, 0, '#141a45');
  shape(c, [[0, 352], [960, 352], [960, 600], [0, 600]], '#080a1e');
  range(150).forEach(i => { c.fillStyle = `rgba(120,130,220,${0.05 + rand(i) * 0.14})`; c.fillRect(rand(i + 2) * 960, 360 + rand(i + 5) * 236, 6 + rand(i) * 22, 1.4); });
  const core: Point = [480, 500], beat = 0.5 + 0.5 * Math.sin(t * 1.6);
  const grow = (x: number, y: number, a: number, long: number, depth: number, kind: number, id: number) => {
    const bend = a + Math.sin(t * 0.7 + id) * 0.018 * (6 - depth), nx = x + Math.cos(bend) * long, ny = y + Math.sin(bend) * long;
    c.strokeStyle = depth > 3 ? '#0b0e28' : '#1c2358';
    c.lineWidth = depth ** 1.55 * 0.95;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + nx) / 2 + long * 0.1, (y + ny) / 2, nx, ny);
    c.stroke();
    if (depth < 3) range(3).forEach(k => {
      const lx = nx + (rand(id + k) - 0.5) * 34, ly = ny + (rand(id + k + 7) - 0.5) * 30, s = 4 + rand(id + k * 3) * 6;
      c.fillStyle = `rgba(${[170, 150, 200][kind]},${[190, 215, 200][kind]},255,${0.3 + rand(id + k) * 0.6})`;
      c.beginPath();
      if (kind === 0) c.arc(lx, ly, s * 0.75, 0, TAU);
      else if (kind === 1) c.rect(lx - s / 2, ly - s / 2, s * 1.2, s * 1.2);
      else { c.moveTo(lx, ly - s); c.lineTo(lx + s, ly + s * 0.7); c.lineTo(lx - s, ly + s * 0.7); }
      c.fill();
    });
    if (depth > 1) [-0.42, 0.36].forEach((d, k) => grow(nx, ny, bend + d * (0.8 + rand(id * 3 + k) * 0.6), long * (0.7 + rand(id + k) * 0.13), depth - 1, kind, id * 2 + k + 1));
  };
  [190, 480, 770].forEach((x, tree) => {
    range(7).forEach(i => {
      const side = (i - 3) * 34, a: Point = [x + (i - 3) * 5, 350], b: Point = [x + side * 2.2, 440 + rand(i + tree * 9) * 70], d: Point = [core[0] + side * 0.7, core[1] - 46 + rand(i) * 80];
      c.strokeStyle = `rgba(150,165,250,${0.16 + 0.12 * (i % 2)})`;
      c.lineWidth = 3.4 - Math.abs(i - 3) * 0.7;
      c.beginPath();
      c.moveTo(...a);
      c.bezierCurveTo(...b, ...d, ...core);
      c.stroke();
      const k = wrap(t * 0.16 + rand(i + tree * 5)), m = 1 - k;
      const at = (n: 0 | 1) => m ** 3 * a[n] + 3 * m * m * k * b[n] + 3 * m * k * k * d[n] + k ** 3 * core[n];
      glow(c, at(0), at(1), 17, 0.95 * Math.sin(k * Math.PI));
    });
    c.lineCap = 'round';
    grow(x, 356, -Math.PI / 2, 84, 6, tree, tree + 3);
  });
  glow(c, ...core, 150 + beat * 40, 0.75, '175,185,255');
  range(5).forEach(i => { c.strokeStyle = `rgba(220,230,255,${0.7 - i * 0.12})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(...core, 14 + i * 10 + beat * 4, 8 + i * 7, t * 0.2 + i, 0, TAU); c.stroke(); });
};

/** Cloud Document Summarizer: a storm of pages settles into a single one */
const pages = (c: Ctx, t: number) => {
  sky(c, '#04121f', '#1d5670', 470);
  stars(c, t, 200);
  glow(c, 480, 400, 460, 0.32, '120,205,230');
  ridge(c, 400, 60, 1.4, 0, '#0e3346', 'rgba(130,210,230,0.14)');
  ridge(c, 470, 46, 5.2, 0, '#092433', 'rgba(130,210,230,0.16)');
  shape(c, [[360, 600], [410, 520], [440, 496], [520, 496], [552, 520], [606, 600]], '#04121b');
  range(74).forEach(i => {
    const k = wrap(rand(i) + t * 0.035 * (0.7 + rand(i + 1) * 0.6)), r = (1 - k) ** 1.2 * 470 + 10, a = i * 2.4 + k * 9 + t * 0.12;
    const x = 480 + Math.cos(a) * r, y = 40 + k ** 0.85 * 400 + Math.sin(a) * r * 0.24;
    const near = 0.6 + 0.4 * Math.sin(a);
    sheet(c, x, y, (9 + 19 * near) * (1 - k * 0.45), t * (0.8 + rand(i)) + i, clamp(0.15 + near * 0.4 + k * 0.5));
  });
  glow(c, 480, 452, 170 + Math.sin(t * 1.4) * 14, 0.85, '190,240,255');
  sheet(c, 480, 452 + Math.sin(t * 1.1) * 5, 40, 0.06, 1);
};

/** Stock prediction: a glider reads the hills behind it and draws the way ahead */
const glider = (c: Ctx, t: number) => {
  const move = t * 46, near = (x: number) => 400 - hills(x + move, 2.2, 62);
  sky(c, '#070d22', '#46649f', 460);
  stars(c, t, 200);
  glow(c, 690, 210, 300, 0.55);
  c.fillStyle = '#dfeaff';
  c.beginPath();
  c.arc(690, 210, 54, 0, TAU);
  c.fill();
  ridge(c, 330, 54, 0.6, move * 0.18, '#2a4278', 'rgba(190,215,255,0.13)');
  ridge(c, 390, 58, 3.4, move * 0.42, '#1a2d5a', 'rgba(170,200,255,0.15)');
  ridge(c, 470, 62, 2.2, move, '#0a142f', 'rgba(150,185,250,0.24)');
  const lift = (x: number) => near(x) - 96, gx = 430, gy = lift(gx);
  [0, 1, 2].forEach(i => {
    c.strokeStyle = `rgba(190,215,255,${0.6 - i * 0.17})`;
    c.lineWidth = 2.4 - i * 0.6;
    c.beginPath();
    range(44).forEach(k => c.lineTo(gx - k * 10, lift(gx - k * 10) + i * 11 + k * 0.1));
    c.stroke();
  });
  range(22).forEach(k => {
    const x = gx + 34 + k * 23 - (move * 0.5) % 23;
    glow(c, x, lift(x), 11, 0.85 * (1 - k / 24));
  });
  c.save();
  c.translate(gx, gy);
  c.rotate(Math.atan2(lift(gx + 14) - lift(gx - 14), 28));
  shape(c, [[34, 0], [-22, -24], [-10, 0]], '#e6f0ff');
  shape(c, [[34, 0], [-22, 22], [-10, 0]], '#6f8fce');
  c.restore();
  glow(c, gx, gy, 60, 0.5);
};

/** G-Notify: a clock tower lets a letter fly to every window on the hour */
const belfry = (c: Ctx, t: number) => {
  sky(c, '#050e1e', '#235073', 520);
  stars(c, t, 260);
  glow(c, 300, 260, 420, 0.32, '120,180,230');
  ridge(c, 430, 26, 7, 0, '#0f2b44');
  range(3).forEach(row => range(17).forEach(i => {
    const id = row * 40 + i, w = 46 + rand(id) * 40, x = i * 62 - 30 + row * 21, h = 56 + rand(id + 1) * 70 + row * 6, y = 470 + row * 62 - h;
    shape(c, [[x, 600], [x, y], [x + w / 2, y - 24 - rand(id + 2) * 22], [x + w, y], [x + w, 600]], ['#12304a', '#0c2236', '#071624'][row]);
    c.strokeStyle = 'rgba(150,200,240,0.2)';
    c.lineWidth = 1.2;
    c.beginPath();
    range(6).forEach(k => { c.moveTo(x + w / 2 + k * (w / 12), y - 20 + k * 5); c.lineTo(x + w / 2 + k * (w / 12) + 5, y + 4); });
    c.stroke();
    range(4).forEach(k => {
      const on = Math.sin(t * 0.5 + id * 3 + k * 1.7) > 0.1;
      c.fillStyle = on ? 'rgba(200,232,255,0.85)' : 'rgba(120,170,215,0.16)';
      c.fillRect(x + 8 + (k % 2) * (w - 27), y + 12 + (k >> 1) * 24, 9, 13);
    });
  }));
  shape(c, [[262, 600], [262, 220], [338, 220], [338, 600]], '#0a1c2f');
  shape(c, [[306, 600], [306, 220], [338, 220], [338, 600]], '#1d4362');
  shape(c, [[250, 220], [300, 110], [350, 220]], '#0a1c2f');
  shape(c, [[300, 110], [350, 220], [312, 220]], '#1d4362');
  glow(c, 300, 266, 100, 0.8);
  c.fillStyle = '#e4f1ff';
  c.beginPath();
  c.arc(300, 266, 27, 0, TAU);
  c.fill();
  c.strokeStyle = '#0a1c2f';
  [[t * 0.9, 21, 3], [t * 0.075, 14, 4]].forEach(([a, long, w]) => { c.lineWidth = w; c.beginPath(); c.moveTo(300, 266); c.lineTo(300 + Math.sin(a) * long, 266 - Math.cos(a) * long); c.stroke(); });
  range(46).forEach(i => {
    const k = wrap(rand(i) * 0.3 + (i % 6) / 6 + t * 0.055), a = -2.7 + rand(i + 4) * 2.5, far = k ** 0.9 * (420 + rand(i + 8) * 420);
    const x = 300 + Math.cos(a) * far, y = 200 + Math.sin(a) * far * 0.62 + k * k * 150, size = 6 + k * 15 * (0.5 + rand(i));
    const flap = Math.sin(t * 7 + i * 2) * 0.55;
    c.globalAlpha = Math.min(1, k * 8, (1 - k) * 5);
    shape(c, [[x, y], [x - size * 1.7, y - size * flap - size * 0.4], [x - size * 0.5, y + size * 0.35]], '#8db7e6');
    shape(c, [[x, y], [x + size * 1.7, y - size * flap - size * 0.4], [x + size * 0.5, y + size * 0.35]], '#ddeeff');
    sheet(c, x, y + size * 0.2, size * 0.62, 0, 0.9, true);
    c.globalAlpha = 1;
  });
};

const PICTURES: Record<string, (c: Ctx, t: number) => void> = { safarai: lighthouse, synapse: roots, summarizer: pages, stock: glider, gnotify: belfry };

let paper: HTMLCanvasElement | OffscreenCanvas | null = null;
/** the tooth of the paper: fine crossed strokes laid over every picture */
const grain = () => {
  if (paper) return paper;
  // a worker, which draws the moving pictures, has no document
  paper = typeof document === 'undefined' ? new OffscreenCanvas(240, 240) : Object.assign(document.createElement('canvas'), { width: 240, height: 240 });
  const c = paper.getContext('2d') as CanvasRenderingContext2D;
  range(2600).forEach(i => {
    c.strokeStyle = rand(i) > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
    const x = rand(i + 1) * 240, y = rand(i + 2) * 240, l = 2 + rand(i + 3) * 8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + l, y - l * 0.6);
    c.stroke();
  });
  return paper;
};

export const paintPicture = (canvas: HTMLCanvasElement | OffscreenCanvas, id: string, t: number) => {
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  c.setTransform(canvas.width / PICTURE.width, 0, 0, canvas.height / PICTURE.height, 0, 0);
  PICTURES[id]?.(c, t + 9);
  for (let x = 0; x < 960; x += 240) for (let y = 0; y < 600; y += 240) c.drawImage(grain(), x, y);
};
