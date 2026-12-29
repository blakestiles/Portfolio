import { cross, norm, rand, type V3 as Vec } from './math';

/** Models built from blocks, about 2 units wide, centred on the origin. */

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const along = (p: Vec, d: Vec, k: number): Vec => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const between = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** evenly spread directions */
const spread = (i: number, n: number): Vec => {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * GOLDEN;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};

/**
 * Collects up to N blocks, 8 numbers each:
 * base x, y, z, half width, direction x, y, z, length.
 */
export class Pile {
  data: Float32Array;
  used = 0;

  constructor(readonly n: number) {
    this.data = new Float32Array(n * 8);
  }

  add(at: Vec, w: number, dir: Vec, len: number) {
    if (this.used < this.n) this.data.set([...at, w, ...dir, len], this.used++ * 8);
  }

  ball(at: Vec, r: number, count: number) {
    const w = (1.55 * r) / Math.sqrt(count);
    for (let i = 0; i < count; i++) {
      const d = spread(i, count);
      this.add(along(at, d, r * 0.62), w, d, r * 0.38);
    }
  }

  line(a: Vec, b: Vec, count: number, w: number) {
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const step = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / count;
    for (let i = 0; i < count; i++) this.add(between(a, b, i / count), w, d, step * 0.62);
  }

  /** a flat sheet of tiles facing `d`; the axes match the ones the shader gives each block */
  sheet(at: Vec, d: Vec, width: number, cols: number, rows: number, thick: number) {
    const u = norm(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], d)), v = cross(d, u), step = width / cols;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      this.add(along(along(at, u, (c - (cols - 1) / 2) * step), v, (r - (rows - 1) / 2) * step), step * 0.44, d, thick);
    }
  }

  /** blocks standing out from a tube that follows `path` once round */
  tube(path: (t: number) => Vec, r: number, count: number, around: number, len: number) {
    const steps = Math.floor(count / around);
    const w = (TAU * r) / around * 0.52;
    for (let s = 0; s < steps; s++) {
      const p = path(s / steps), q = path((s + 0.5) / steps);
      const t = norm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      const u = norm(cross(Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0], t)), v = cross(t, u);
      for (let k = 0; k < around; k++) {
        const a = (k / around) * TAU + s * 0.12;
        const d: Vec = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)];
        this.add(along(p, d, r * 0.55), w, d, len);
      }
    }
  }
}

const link = (p: Pile, a: Vec, b: Vec, w: number) => {
  const d: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  p.add(a, w, norm(d), Math.hypot(...d) * 0.6);
};

/** SafarAI: many sources bend into one lens and leave as a short stack of pages */
const funnel = (p: Pile) => {
  const strands = p.n > 1000 ? 26 : 14, each = Math.floor((p.n * 0.56) / strands);
  for (let s = 0; s < strands; s++) {
    const a = s * GOLDEN, r = 0.95 * Math.sqrt((s + 1) / strands);
    const at = (t: number): Vec => {
      const k = (Math.cos(Math.PI * Math.min(t, 1)) + 1) / 2;
      return [-0.98 + t * 0.8, Math.cos(a) * r * k, Math.sin(a) * r * k];
    };
    for (let i = 0; i < each; i++) {
      const here = at(i / each), next = at((i + 1) / each);
      link(p, here, next, 0.008 + rand(s) * 0.007);
    }
  }
  p.ball([-0.12, 0, 0], 0.24, Math.floor(p.n * 0.15));
  p.line([0.13, 0, 0], [0.3, 0, 0.1], Math.floor(p.n * 0.01), 0.014);
  const cols = p.n > 1000 ? 13 : 8, rows = Math.round(cols * 1.3);
  for (let k = 0; k < 3; k++) p.sheet([0.5 + k * 0.11, k * 0.1, 0.14 - k * 0.2], [0, 0, 1], 0.42, cols, rows, 0.035);
};

/** Synapse: three sources and their neighbours wired to one core */
const mesh = (p: Pile) => {
  const hubs = [0, 1, 2].map((i): Vec => {
    const a = (i / 3) * TAU + Math.PI / 2;
    return [Math.cos(a) * 0.7, Math.sin(a) * 0.62, (i - 1) * 0.3];
  });
  const q = p.n / 2400;
  p.ball([0, 0, 0], 0.27, Math.round(430 * q));
  hubs.forEach(h => p.ball(h, 0.19, Math.round(230 * q)));
  hubs.forEach((h, i) => {
    p.line([0, 0, 0], h, Math.round(44 * q), 0.018);
    p.line(h, hubs[(i + 1) % 3], Math.round(56 * q), 0.009);
    for (let k = 0; k < 5; k++) {
      const d = norm([h[0] * 1.5 + rand(i * 9 + k) * 1.8 - 0.9, h[1] * 1.5 + rand(i * 9 + k + 40) * 1.8 - 0.9, h[2] + rand(i * 9 + k + 80) * 2 - 1]);
      const end = along(h, d, 0.34 + rand(i * 5 + k) * 0.16);
      p.ball(end, 0.062, Math.round(34 * q));
      p.line(h, end, Math.round(18 * q), 0.007);
    }
  });
};

/** Document Summarizer: a tall pile of pages twisting down to one */
const condense = (p: Pile) => {
  const layers = p.n > 1000 ? 17 : 11, side = Math.floor(Math.sqrt(p.n / layers));
  for (let l = 0; l < layers; l++) {
    const t = l / (layers - 1), size = 0.84 - 0.6 * t ** 0.8, turn = t * 1.7, step = size / side;
    const y = -0.8 + t * 1.5 + (l === layers - 1 ? 0.12 : 0);
    for (let i = 0; i < side * side; i++) {
      const x = ((i % side) - (side - 1) / 2) * step, z = (Math.floor(i / side) - (side - 1) / 2) * step;
      p.add([x * Math.cos(turn) - z * Math.sin(turn), y, x * Math.sin(turn) + z * Math.cos(turn)], step * 0.4, [0, 1, 0], 0.034);
    }
  }
};

/** Stock prediction: recurrent loops linked along one line of time */
const chain = (p: Pile) => {
  for (let k = 0; k < 3; k++) {
    p.tube(t => {
      const a = t * TAU, x = (k - 1) * 0.56 + Math.cos(a) * 0.4, s = Math.sin(a) * 0.4;
      return k === 1 ? [x, s * 0.35, s * 0.94] : [x, s * 0.94, -s * 0.35];
    }, 0.075, Math.floor(p.n * 0.31), p.n > 1000 ? 9 : 7, 0.06);
  }
  p.line([-1.25, 0, 0], [1.25, 0, 0], p.n - p.used, 0.013);
};

/** G-Notify: one sender, many envelopes */
const broadcast = (p: Pile) => {
  const many = p.n > 1000, mail = many ? 36 : 18;
  p.ball([0, 0, 0], 0.26, Math.floor(p.n * 0.17));
  for (let i = 0; i < mail; i++) {
    const d = spread(i, mail), far = 0.66 + rand(i + 3) * 0.42, end = along([0, 0, 0], d, far);
    p.sheet(end, norm([d[0] * 0.5, d[1] * 0.4, 1]), 0.15 + rand(i) * 0.09, many ? 7 : 5, many ? 5 : 4, 0.02);
    p.line(along([0, 0, 0], d, 0.32), along(end, d, -0.1), many ? 16 : 10, 0.0055);
  }
};

/** the name, one block per pixel of a small rendering of it */
const letters = (p: Pile, lines: string[]) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  let points: [number, number][] = [], width = 1, height = 1;
  // two looks are enough: the number of blocks grows with the square of the type size
  for (let size = 20, look = 0; look < 6; look++) {
    const font = `700 ${size}px Geist, sans-serif`;
    ctx.font = font;
    width = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width))) + 2;
    height = Math.ceil(size * 0.86) * lines.length;
    canvas.width = width;
    canvas.height = height;
    ctx.font = font;
    ctx.fillStyle = '#fff';
    lines.forEach((l, i) => ctx.fillText(l, 1, Math.round(size * (0.76 + i * 0.86))));
    const px = ctx.getImageData(0, 0, width, height).data;
    points = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (px[(y * width + x) * 4 + 3] > 120) points.push([x, y]);
    if (look && points.length <= p.n) break;
    size = Math.floor(look ? size - 1 : Math.min(34, size * Math.sqrt((p.n * 0.97) / points.length)));
  }
  const step = 2 / width;
  points.forEach(([x, y]) => p.add([(x + 0.5) * step - 1, (height / 2 - y - 0.5) * step, -0.03], step * 0.44, [0, 0, 1], step * 2.4));
};

export const MODELS: Record<string, (p: Pile) => void> = { synapse: mesh, safarai: funnel, summarizer: condense, stock: chain, gnotify: broadcast };
/** the order the exhibits stand in along the hall */
export const EXHIBITS = Object.keys(MODELS);

export { letters };
