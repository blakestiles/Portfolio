import { EXHIBITS, letters, MODELS, Pile } from './forms';
import { axes, clamp, cross, mix, mix3, norm, place, rand, smooth, type M4, type V3 } from './math';
import { CUTS, type Cut } from './scenery';
import { BEFORE, orbitView, ringPoint, RING_SIZES, SCREEN, SYSTEM } from './orbit';

/** Materials: the whole part picks the kind, the fraction is a random tint. */
const STONE = 0, METAL = 1, GLOW = 2, TOWER = 3;
/** Parts move together; two of them are animated by the vertex shader instead. */
const PARTS = 8;
const DUST = 6, SEA = 7;
const TAU = Math.PI * 2;
const STILL = place([0, 0, 0]);
/** the parts that hold stones close to the camera, from the farthest to the nearest */
const NEAR = [2, 3, 4];

/** Stones that hang between the reader and the world, at either side of the view, along the way it is scrolled. */
const hang = (s: Set) => NEAR.forEach((part, d) => {
  for (let i = 0; i < 5; i++) {
    const far = 8.2 - d * 2.3, side = (i + d) % 2 ? 1 : -1, size = 0.3 + rand(i * 7 + d) * 0.3;
    const at: V3 = [side * far * (0.62 + rand(i + d * 9) * 0.12), (i - 2) * far * 0.8, -far], q = turned(...axis(i + d * 11));
    s.box(at, [size * 0.8, size * 1.25, size * 0.3], i % 3 ? METAL : STONE, part, q);
  }
});
/** They move with the camera, and past it as the page is scrolled: the nearer, the faster. `from` is where a chapter's title stands, `screens` how long it is. */
const passing = (shot: Shot, p: number, from: number, screens: number): M4[] => {
  const { right, up, back } = axes(shot.eye, shot.target, shot.roll);
  return NEAR.map((_, d) => {
    const y = (p - from) * screens * (4.2 + d * 1.7);
    return [...right, 0, ...up, 0, ...back, 0, ...shot.eye.map((v, i) => v + up[i] * y), 1];
  });
};

export const STRIDE = 12;

/** Boxes of any size and direction: [x, y, z, material, half x, y, z, part, quaternion]. */
class Set {
  data: number[] = [];
  /** painted cut-outs, 12 numbers each: foot x, y, z, sway, width, height, drift, tone, place on the sheet */
  cuts: number[] = [];
  groups: { start: number; count: number; x: number; passing: boolean }[] = [];

  box(at: V3, half: V3, kind = STONE, part = 0, q: number[] = [0, 0, 0, 1]) {
    this.data.push(...at, kind + rand(this.data.length) * 0.98, ...half, part, ...q);
  }

  /** stands a painting in the world, mirrored left to right with `flip` */
  cut(name: Cut, at: V3, height: number, { sway = 0, drift = 0, tone = 1, flip = false } = {}) {
    const [x, y, w, h] = CUTS[name];
    this.cuts.push(...at, sway, (height * w) / h, height, drift, tone, (flip ? x + w : x) / 2048, y / 1024, (flip ? -w : w) / 2048, h / 1024);
  }

  /** a block standing on the line from `at` along `d` */
  beam(at: V3, d: V3, w: number, len: number, kind: number, part: number) {
    const u = norm(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], d));
    this.box([at[0] + d[0] * len / 2, at[1] + d[1] * len / 2, at[2] + d[2] * len / 2], [w, w, len / 2], kind, part, turned(u, cross(d, u), d));
  }

  model(pile: Pile, scale: number, part: number, glowing = 0.03, shiny = 0.16) {
    for (let i = 0; i < pile.used; i++) {
      const [x, y, z, w, dx, dy, dz, len] = pile.data.subarray(i * 8, i * 8 + 8), r = rand(i + 0.3);
      const kind = r < glowing ? GLOW : r < glowing + shiny ? METAL : STONE;
      this.beam([x * scale, y * scale, z * scale], [dx, dy, dz], w * scale, len * scale, kind, part);
    }
  }

  dust(n: number, size: V3, centre: V3) {
    for (let i = 0; i < n; i++) {
      const s = 0.008 + rand(i + 5) ** 5 * 0.05;
      this.box([centre[0] + (rand(i * 3.1) - 0.5) * size[0], centre[1] + (rand(i * 5.3) - 0.5) * size[1], centre[2] + (rand(i * 7.7) - 0.5) * size[2]], [s, s, s], rand(i) < 0.3 ? GLOW : METAL, DUST, turned(...axis(i)));
    }
  }

  /** what has been added since the last call can be skipped when it is far from the camera */
  group(x: number, passing = false) {
    const start = this.groups.reduce((n, g) => n + g.count, 0);
    this.groups.push({ start, count: this.data.length / STRIDE - start, x, passing });
  }
}

const axis = (i: number): [V3, V3, V3] => {
  const d = norm([rand(i) - 0.5, rand(i + 9) - 0.5, rand(i + 4) - 0.5]), u = norm(cross([0, 1, 0], d));
  return [u, cross(d, u), d];
};

/** quaternion from three perpendicular axes */
const turned = (u: V3, v: V3, d: V3): number[] => {
  const t = u[0] + v[1] + d[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(v[2] - d[1]) / s, (d[0] - u[2]) / s, (u[1] - v[0]) / s, s / 4]; }
  if (u[0] > v[1] && u[0] > d[2]) { const s = Math.sqrt(1 + u[0] - v[1] - d[2]) * 2; return [s / 4, (v[0] + u[1]) / s, (d[0] + u[2]) / s, (v[2] - d[1]) / s]; }
  if (v[1] > d[2]) { const s = Math.sqrt(1 + v[1] - u[0] - d[2]) * 2; return [(v[0] + u[1]) / s, s / 4, (d[1] + v[2]) / s, (d[0] - u[2]) / s]; }
  const s = Math.sqrt(1 + d[2] - u[0] - v[1]) * 2;
  return [(d[0] + u[2]) / s, (d[1] + v[2]) / s, s / 4, (u[1] - v[0]) / s];
};
const aboutZ = (a: number) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];

export interface Moment {
  /** 0 to 1 through the chapter */
  p: number;
  /** 0 to 1 through the chapter's pinned or listed part */
  inner: number;
  /** which exhibit is on show; 1.5 is halfway from the second to the third */
  stop: number;
  time: number;
  /** taller than wide */
  tall: boolean;
  aspect: number;
  /** where the footer text begins, as a height on screen from -1 to 1 */
  shore: number;
  /** how far the camera has gone into the open exhibit */
  dive: number;
  /** how far the opening flight has come; 1 once it has landed */
  flown: number;
}

interface Shot {
  eye: V3;
  target: V3;
  tan: number;
  roll?: number;
  shiftX?: number;
  shiftY?: number;
}

export interface Air {
  sky: V3;
  fog: V3;
  density: number;
  /** direction to the main lamp, and its colour */
  key: V3;
  keyColor: V3;
  /** a lamp inside the scene, seen through the haze */
  lamp: V3;
  lampColor: V3;
  glow: V3;
  stars: number;
  /** angular size of the disc behind the lamp */
  disc: number;
  /** spotlights: spacing along x, radius, height they aim at; radius 0 lights everything */
  spot: V3;
  /** how much painted cloud is in the sky */
  paint: number;
  floor: boolean;
  /** 1 when the floor is open water */
  water: number;
  shadow: boolean;
}

export interface World {
  build: (small: boolean) => Set;
  air: (m: Moment) => Air;
  shot: (m: Moment) => Shot;
  parts?: (m: Moment) => M4[];
}

const AIR: Air = {
  sky: [0.004, 0.007, 0.016], fog: [0.008, 0.013, 0.027], density: 0.026,
  key: [-0.5, 0.75, 0.45], keyColor: [1.5, 1.75, 2.3], lamp: [0, 3, -30], lampColor: [0.5, 0.75, 1.5],
  glow: [0.5, 0.95, 2], stars: 0, disc: 0, spot: [1, 0, 0], paint: 0, floor: true, water: 0, shadow: true,
};

/** Hero: a gate standing in still water between cliffs of pillars. The page flies through it. */
const gate: World = {
  build: small => {
    const s = new Set(), step = small ? 1.9 : 1.35;
    for (let x = -30; x <= 30; x += step) for (let z = -34; z <= 13; z += step) {
      const side = Math.abs(x) - 5.2 - Math.sin(z * 0.35) * 1.1;
      if (side < 0) continue;
      const i = x * 31 + z * 17, h = Math.min(side * 0.42, 7) * (0.35 + rand(i) * 0.95) + rand(i + 2) ** 6 * 5;
      s.box([x + (rand(i + 1) - 0.5) * 0.3, h / 2 - 0.2, z], [step * 0.46, h / 2 + 0.2, step * 0.46], h > 1.5 ? TOWER : rand(i + 3) < 0.12 ? METAL : STONE);
      // a mast with a lamp on some of the tall ones
      if (h > 5 && rand(i + 6) < 0.3) {
        s.box([x, h + 0.45, z], [0.012, 0.45, 0.012], METAL);
        s.box([x, h + 0.92, z], [0.03, 0.03, 0.03], GLOW);
      }
    }
    const around = small ? 56 : 88;
    for (let i = 0; i < around; i++) {
      const a = (i / around) * TAU, q = aboutZ(a);
      const at = (r: number, z: number): V3 => [Math.cos(a) * r, 3.35 + Math.sin(a) * r, z];
      for (let k = 0; k < 3; k++) {
        const r = 3.55 + k * 0.34 + rand(i * 3 + k) * 0.12, deep = 0.75 - k * 0.12 + rand(i + k * 50) * 0.3;
        s.box(at(r, 0), [0.17, (TAU * r) / around / 2 * 0.93, deep], k === 1 ? METAL : STONE, 0, q);
      }
      s.box(at(3.33, 0), [0.022, (TAU * 3.33) / around / 2 * 0.8, 0.5], GLOW, 0, q);
    }
    for (let k = 0; k < 7; k++) s.box([0, 0.06 + k * 0.05, 3.4 - k * 0.42], [3.4 - k * 0.22, 0.05, 0.4], METAL);
    s.cut('peaks', [9, -0.6, -33], 13, { tone: 0.7 });
    s.cut('ridge', [-19, -0.6, -31], 9, { tone: 0.6 });
    s.cut('traveller', [-0.75, 0.32, 1.7], 1.75, { sway: 0.03, tone: 1.4 });
    s.cut('tree', [-6.3, 0.7, 2.6], 5.2, { sway: 0.12, tone: 1.5 });
    s.cut('tree', [6.9, 0.3, 0.6], 4.6, { sway: 0.1, tone: 1.3, flip: true });
    s.cut('cypress', [-5.1, 0, -4.5], 4.4, { sway: 0.08 });
    s.cut('cypress', [5.4, 0, -6], 5, { sway: 0.08 });
    s.cut('reeds', [-3.9, -0.05, 8.2], 1.5, { sway: 0.14, tone: 1.2 });
    s.cut('reeds', [4.6, -0.05, 7], 1.3, { sway: 0.14, tone: 1.2, flip: true });
    s.cut('heron', [3.4, 0, 5.2], 1.15, { tone: 1.5, flip: true });
    for (let i = 0; i < 6; i++) s.cut('bird', [i * 3.1 - 9, 6.2 + rand(i) * 2.6, -9 - rand(i + 4) * 8], 0.5 + rand(i) * 0.4, { drift: 0.5 + rand(i) * 0.3, tone: 2 });
    s.dust(small ? 70 : 220, [22, 9, 26], [0, 4.5, 2]);
    s.group(0);
    // the avenue the page flies in along; it lies behind the reader once they have arrived
    for (let row = 0; row < 32; row++) for (const side of [-1, 1]) {
      const z = 18 + row * 2.15;
      for (let k = 0; k < 4; k++) {
        const i = row * 41 + k * 7 + side * 3, h = 3.2 + k * 1.7 + rand(i) * 5 + rand(i + 2) ** 5 * 6, wide = 0.72 + rand(i + 1) * 0.24;
        s.box([side * (7 + k * 2.05 + rand(i + 4) * 0.5), h / 2 - 0.2, z + rand(i + 5) * 0.5], [wide, h / 2 + 0.2, wide], TOWER);
      }
      if (row % 3 === 0) {
        s.box([side * 5, 0.75, z], [0.018, 0.78, 0.018], METAL);
        s.box([side * 5, 1.56, z], [0.06, 0.035, 0.06], GLOW);
      }
    }
    s.group(0, true);
    return s;
  },
  air: () => ({ ...AIR, lamp: [2.4, 3.9, -26], lampColor: [0.62, 0.9, 1.6], disc: 0.16, paint: 1, water: 1, stars: 0.5, key: [-0.55, 0.7, 0.25], keyColor: [0.9, 1.1, 1.6], density: 0.024 }),
  shot: ({ p, time, tall, flown }) => {
    const go = smooth(clamp((p - 0.08) / 0.92)), z = mix(tall ? 21 : 15.5, -1.2, go ** 1.25), shiftY = mix(tall ? 0.34 : 0.26, 0, go);
    const shot: Shot = { eye: [Math.sin(time * 0.11) * 0.25, mix(1.5, 3.35, smooth(p * 1.3)), z], target: [0, mix(3.1, 3.35, go), z - 12], tan: tall ? 0.52 : 0.4, shiftY };
    if (flown === 1) return shot;
    // down from between the roofs, along the avenue in two slow bends, and out over the water before the gate
    const far = (1 - flown) ** 2.1, bend = (way: number) => Math.sin(way * 7) * 1.9 * smooth(way * 3);
    const ahead = Math.max(far - 0.16, 0), away = 62;
    return {
      eye: [shot.eye[0] + bend(far), shot.eye[1] + 5.2 * far ** 1.4, z + away * far], target: [bend(ahead), shot.target[1] + 2.4 * ahead, z + away * far - 12],
      tan: shot.tan * (1 + 0.16 * smooth(far * 2)), roll: (bend(far) - bend(ahead)) * 0.035, shiftY: mix(shiftY, 0.02, smooth(far * 3)),
    };
  },
};

export { SCREEN };
const BAY = SCREEN.bay;
/** Work: a night gallery. The camera travels from one exhibit to the next. */
const gallery: World = {
  build: small => {
    const s = new Set();
    EXHIBITS.forEach((name, i) => {
      const x = i * BAY;
      const pile = new Pile(small ? 520 : 1500);
      MODELS[name](pile);
      s.model(pile, 1.95, i);
      const { at, width, height } = SCREEN;
      for (const side of [-1, 1]) {
        s.box([x + at[0], at[1] + side * (height / 2 + 0.12), at[2] - 0.12], [width / 2 + 0.24, 0.1, 0.2], METAL, 5);
        s.box([x + at[0] + side * (width / 2 + 0.16), at[1], at[2] + 0.3], [0.1, height / 2 + 0.2, 0.36], METAL, 5);
        s.cut('cypress', [x + side * 5.6, 0, -2.6], 4.2, { sway: 0.06, tone: 1.6 });
        s.cut('vine', [x + side * 7.2, 11 - 5.4, 1.2 + side], 5.4, { sway: -0.12, tone: 1.6, flip: side > 0 });
      }
      for (let k = 0; k < 4; k++) for (let a = 0; a < 16; a++) {
        const t = (a / 16) * TAU, r = 2 - k * 0.24;
        s.box([x + Math.sin(t) * r, 0.1 + k * 0.17, Math.cos(t) * r], [r * 0.2, 0.08, 0.16], k === 3 ? METAL : STONE, 5, [0, Math.sin(t / 2), 0, Math.cos(t / 2)]);
        if (k === 1) s.box([x + Math.sin(t) * (r + 0.17), 0.19, Math.cos(t) * (r + 0.17)], [r * 0.19, 0.012, 0.012], GLOW, 5, [0, Math.sin(t / 2), 0, Math.cos(t / 2)]);
      }
      for (let f = -8; f < 8; f++) {
        const fx = x + (f + 0.5) * (BAY / 16), open = Math.abs(f + 0.5) < 2.6;
        s.box([fx, 6, -8.5 - (f & 1) * 0.5], [open ? 0.1 : 0.36, 6, 0.5], (f & 3) === 0 ? METAL : STONE, 5);
        if (open) s.box([fx + 0.5, 6, -9.3], [0.028, 5.6, 0.02], GLOW, 5);
      }
      for (const z of [-4.8, 5.2]) {
        s.box([x + BAY / 2, 5.5, z], [0.62, 5.5, 0.62], STONE, 5);
        s.box([x + BAY / 2, 0.25, z], [0.95, 0.25, 0.95], METAL, 5);
        s.box([x + BAY / 2, 10.2, z], [0.95, 0.3, 0.95], METAL, 5);
      }
      for (let b = 0; b < 4; b++) s.box([x + (b - 1.5) * (BAY / 4), 11, -1.5], [0.28, 0.42, 8.5], STONE, 5);
      s.dust(small ? 16 : 60, [BAY, 8, 12], [x, 4, 1]);
      s.group(x);
    });
    return s;
  },
  air: ({ stop, dive }) => ({ ...AIR, fog: [0.005, 0.011, 0.021], density: 0.026, lamp: [stop * BAY, 5, -11], lampColor: [0.26, 0.5, 0.92], key: [-0.5, 0.62, 0.6], keyColor: [3.6 - dive * 2.6, 4.1 - dive * 3, 5 - dive * 3.6], glow: [0.32, 0.72, 1.45], spot: [BAY, 5.4, 3.4] }),
  shot: ({ stop, p, time, tall, dive, aspect }) => {
    // pull back a little between exhibits, lean into each one
    const between = Math.sin(clamp(stop - Math.floor(stop)) * Math.PI), enter = smooth(clamp(p * 5));
    const x = stop * BAY, z = mix(27, tall ? 15 : 10.6, enter) + between * 2.6;
    const shot: Shot = {
      eye: [x + between * 1.2 - 1.4 + Math.sin(time * 0.13) * 0.3, mix(4.6, 2.5, enter) + between * 0.5, z], target: [x, 3.1, 0],
      tan: tall ? 0.42 : BEFORE.tan, shiftX: tall ? 0 : 0.42 * enter, shiftY: tall ? 0.42 * enter : 0.04,
    };
    if (!dive) return shot;
    // swing past the model, then straight at the screen until it fills its side of the view
    const [sx, sy, sz] = SCREEN.at, away = tall ? SCREEN.width / (2 * 0.42 * aspect) : BEFORE.away(aspect);
    const arc = Math.sin(dive * Math.PI);
    return {
      eye: mix3(shot.eye, [x + sx + Math.sin(time * 0.13) * 0.12, sy, sz + away], dive).map((v, i) => v + [arc * 1.9, arc * 0.5, 0][i]) as V3,
      target: mix3(shot.target, [x + sx, sy, sz], smooth(dive * 1.3)), tan: shot.tan, roll: arc * -0.05,
      shiftX: mix(shot.shiftX!, tall ? 0 : BEFORE.shift, dive), shiftY: mix(shot.shiftY!, tall ? 0.5 : 0, dive),
    };
  },
  parts: ({ time, stop, dive }) => EXHIBITS.map((_, i) => {
    // the model of the open exhibit folds itself into the screen
    const lift = Math.abs(i - stop) < 0.5 ? orbitView.lift : 0, into = Math.abs(i - stop) < 0.5 ? smooth(dive * 1.25) : 0, turn = Math.sin(time * 0.22 + i) * 0.55 + (i === 2 ? time * 0.16 : 0) + orbitView.turn + clamp(i - stop, -1, 1) * 3.4;
    return place(mix3([i * BAY, 2.95, 0], [i * BAY + SCREEN.at[0], SCREEN.at[1], SCREEN.at[2] - 0.6], into), turn + into * 5 + lift * 1.1, 0.12 + lift * 0.1, (1 + lift * 0.16) * (1 - into * 0.97));
  }),
};

/** About: a long stair up to a lit doorway. */
const stair: World = {
  build: small => {
    const s = new Set(), steps = 34;
    for (let k = 0; k < steps; k++) {
      const wide = small ? 7 : 13;
      for (let c = 0; c < wide; c++) {
        const w = 9 / wide;
        s.box([(c - (wide - 1) / 2) * w, k * 0.24 - 0.2 + rand(k * 40 + c) * 0.025, 2 - k * 0.62], [w * 0.485, 0.32, 0.42], rand(k * 9 + c) < 0.18 ? METAL : STONE);
      }
      if (k % 4 === 0) for (const side of [-1, 1]) s.box([side * 4.75, k * 0.24 + 0.17, 2 - k * 0.62], [0.05, 0.018, 1.1], GLOW);
    }
    for (let k = 0; k < 9; k++) for (const side of [-1, 1]) {
      const z = 4 - k * 3.1, base = Math.max(0, (2 - z) / 0.62) * 0.24;
      s.box([side * 6.3, base + 6, z], [0.62, 7, 0.62], STONE);
      s.box([side * 6.3, base - 0.7, z], [0.95, 0.4, 0.95], METAL);
      for (let j = 0; j < 3; j++) s.box([side * (8.6 + j * 2.4), base + 5 + rand(k * 3 + j) * 4, z - 1], [0.9, 8 + rand(k + j) * 4, 0.9], STONE);
    }
    const top = steps * 0.24, back = 2 - steps * 0.62;
    for (const side of [-1, 1]) for (let j = 0; j < 7; j++) s.box([side * (2.05 + j * 0.85), top + 4.6, back - 1 - (j & 1) * 0.35], [0.41, 6, 0.5], j ? STONE : METAL);
    s.box([0, top + 8.4, back - 1], [1.7, 1.6, 0.5], METAL);
    for (const side of [-1, 1]) s.box([side * 1.6, top + 3.2, back - 0.55], [0.03, 3.6, 0.03], GLOW);
    s.cut('traveller', [1.5, 14 * 0.24 + 0.12, 2 - 14 * 0.62], 2.1, { sway: 0.03, tone: 1.3 });
    for (let k = 0; k < 6; k++) for (const side of [-1, 1]) {
      const z = 2.6 - k * 3.4, up = Math.max(0, (2 - z) / 0.62) * 0.24;
      s.cut(k % 2 ? 'cypress' : 'tree', [side * (5.1 + rand(k + side) * 0.5), up, z], k % 2 ? 3.8 : 3.4, { sway: 0.08, tone: 1.2, flip: side > 0 });
      s.cut('vine', [side * 5.5, up + 4.4, z + 1.2], 4.4, { sway: -0.1, flip: k % 2 > 0 });
    }
    for (let i = 0; i < 4; i++) s.cut('bird', [i * 4 - 6, 11 + rand(i) * 3, -14], 0.6, { drift: 0.6, tone: 1.6 });
    hang(s);
    s.dust(small ? 60 : 200, [13, 12, 24], [0, 6, -6]);
    return s;
  },
  air: () => ({ ...AIR, fog: [0.011, 0.011, 0.027], sky: [0.008, 0.007, 0.02], density: 0.03, lamp: [0, 11.5, -24], lampColor: [1.05, 1.16, 2.2], key: [0.5, 0.7, 0.4], keyColor: [0.8, 0.8, 1.35], glow: [1.15, 1.15, 2.8], floor: false }),
  shot: ({ p, time, tall }) => {
    const up = smooth(p * 1.25);
    return { eye: [Math.sin(time * 0.1) * 0.2, mix(1.5, 8.6, up), mix(12, -6, up)], target: [0, mix(6.2, 11, up), -20], tan: tall ? 0.6 : 0.46, shiftY: tall ? 0.1 : 0 };
  },
  parts: m => [STILL, STILL, ...passing(stair.shot(m), m.p, 0.2, 5)],
};

/** Skills: a small planet with one ring for every group of skills. */
const system: World = {
  build: small => {
    const s = new Set(), core = new Pile(small ? 420 : 950);
    core.ball([0, 0, 0], 0.17, core.n);
    s.model(core, SYSTEM, 0, 0.06, 0.1);
    RING_SIZES.forEach((r, g) => {
      const count = Math.round((small ? 130 : 330) * r);
      for (let i = 0; i < count; i++) {
        const a = ringPoint(g, (i / count) * TAU), b = ringPoint(g, ((i + 1) / count) * TAU);
        const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        s.beam([a[0] * SYSTEM, a[1] * SYSTEM, a[2] * SYSTEM], norm(d), 0.022, Math.hypot(...d) * SYSTEM * 0.62, i % 9 ? METAL : GLOW, 0);
      }
    });
    for (let i = 0; i < (small ? 260 : 900); i++) {
      const a = rand(i) * TAU, r = 8.4 + rand(i + 3) ** 1.3 * 14, size = 0.03 + rand(i + 8) ** 5 * 0.34;
      s.box([Math.cos(a) * r, (rand(i + 5) - 0.5) * 1.3 * (r / 9), Math.sin(a) * r], [size, size * (0.6 + rand(i + 1)), size], rand(i + 2) < 0.03 ? GLOW : STONE, 1, turned(...axis(i)));
    }
    return s;
  },
  air: () => ({ ...AIR, sky: [0.003, 0.004, 0.012], fog: [0.005, 0.008, 0.022], paint: 0.75, density: 0.006, key: [-0.8, 0.45, 0.4], keyColor: [2.7, 3.1, 4], lamp: [-16, 7, -34], lampColor: [0.42, 0.55, 1.2], glow: [0.7, 1.2, 2.9], stars: 1, floor: false }),
  shot: ({ p, time, tall }) => {
    // while the list holds still the camera swings from above the rings to beneath them
    const near = smooth(p * 2.2), swing = smooth((p - 0.34) / 0.5);
    return { eye: [Math.sin(time * 0.05) * 0.3 + swing * 3.4, mix(4.6, 2.4, near) - swing * 5.6, mix(19, tall ? 15.5 : 13.2, near)], target: [0, 0, 0], tan: tall ? 0.46 : 0.45, shiftX: tall ? 0 : 0.38, shiftY: tall ? -0.16 : 0 };
  },
  parts: ({ time }) => [place([0, 0, 0], orbitView.yaw, orbitView.pitch), place([0, 0, 0], time * 0.015, 0.34)],
};

const FAR = 132;
/** Experience: a tunnel with a lit gate for every role and daylight at the end. */
const passage: World = {
  build: small => {
    const s = new Set(), around = small ? 22 : 34, rings = small ? 50 : 82;
    for (let k = 0; k < rings; k++) for (let i = 0; i < around; i++) {
      const id = k * around + i, a = ((i + (k & 1) * 0.5) / around) * TAU, r = 5.7 + rand(id) ** 2 * 1.1, long = 0.5 + rand(id + 0.4) * 0.5;
      s.box([Math.cos(a) * r, Math.sin(a) * r, 8 - (k / rings) * (FAR + 12)], [0.5, (TAU * r) / around / 2 * 0.9, long * ((FAR + 12) / rings) * 0.52], rand(id + 1) < 0.3 ? METAL : STONE, 0, aboutZ(a));
    }
    for (let g = 0; g < 5; g++) for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      s.box([Math.cos(a) * 5.05, Math.sin(a) * 5.05, -14 - g * 24], [0.03, 0.29, 0.05], GLOW, 0, aboutZ(a));
      s.box([Math.cos(a) * 5.3, Math.sin(a) * 5.3, -14 - g * 24], [0.16, 0.33, 0.34], METAL, 0, aboutZ(a));
    }
    for (let k = 0; k < 14; k++) s.cut('vine', [(rand(k) - 0.5) * 7, 1.6 + rand(k + 2) * 0.8, 1 - k * 9], 3.4, { sway: -0.2, tone: 1.5, flip: k % 2 > 0 });
    s.cut('traveller', [0.6, -4.9, -FAR - 2], 3.4, { sway: 0.05 });
    for (let i = 0; i < 6; i++) s.cut('bird', [i * 1.4 - 4, 1 + rand(i) * 2, -30 - i * 14], 0.6, { sway: 0.4, tone: 1.6 });
    s.dust(small ? 80 : 260, [8, 8, FAR], [0, 0, -FAR / 2]);
    return s;
  },
  air: ({ inner }) => ({ ...AIR, fog: [0.006, 0.01, 0.021], density: 0.034, lamp: [0, 0, -FAR - 14], lampColor: [0.8 + inner * 0.3, 1.15 + inner * 0.4, 2 + inner * 0.6], disc: 0.05 + inner * 0.12, key: [-0.5, 0.7, 0.5], keyColor: [0.75, 0.9, 1.35], glow: [0.8, 1.5, 3], floor: false, shadow: false }),
  shot: ({ p, inner, tall }) => {
    const z = mix(6, -FAR + 18, clamp(inner * 0.94 + p * 0.06));
    return { eye: [Math.sin(z * 0.06) * 0.8, Math.cos(z * 0.045) * 0.5, z], target: [Math.sin(z * 0.06 - 0.7) * 0.8, Math.cos(z * 0.045) * 0.3, z - 14], tan: tall ? 0.72 : 0.56, roll: z * 0.002 };
  },
};

/** half width and lowest point of the name, once built */
export const sign = { half: 1, bottom: 0 };
const setting = (p: number) => smooth((p - 0.68) / 0.3);

/** Contact and footer: open water made of blocks, a cold moon, and the name rising out of it. */
const horizon: World = {
  build: small => {
    const s = new Set(), step = small ? 1.15 : 0.8;
    for (let x = -26; x <= 26; x += step) for (let z = -34; z <= 9; z += step) {
      if (Math.abs(x) > 9 + (9 - z) * 0.62) continue;
      const i = x * 13 + z * 57;
      s.box([x, -1.3 + rand(i) * 0.1, z], [step * 0.46, 1.4, step * 0.46], rand(i + 1) < 0.012 ? GLOW : rand(i + 2) < 0.35 ? METAL : STONE, SEA);
    }
    const name = new Pile(small ? 900 : 2300);
    letters(name, small ? ['SAINATH', 'GANDHE'] : ['SAINATH GANDHE']);
    sign.half = small ? 4.4 : 12.6;
    for (let i = 0; i < name.used; i++) sign.bottom = Math.min(sign.bottom, name.data[i * 8 + 1] * sign.half);
    s.model(name, sign.half, 0, 1);
    s.cut('peaks', [-24, -0.5, -46], 12, { tone: 0.6 });
    s.cut('ridge', [30, -0.5, -44], 9, { tone: 0.55 });
    s.cut('boat', [-9, 0.55, -11], 1.9, { drift: 0.28, tone: 1.5 });
    for (let i = 0; i < 7; i++) s.cut('bird', [i * 4.2 - 13, 7 + rand(i) * 4, -20 - rand(i + 2) * 8], 0.6 + rand(i) * 0.5, { drift: 0.45 + rand(i) * 0.3, tone: 1.8 });
    s.dust(small ? 50 : 160, [34, 9, 26], [0, 5, -6]);
    return s;
  },
  // the moon stands clear of the title first, then sets behind the name
  air: ({ p, tall }) => ({ ...AIR, sky: [0.007, 0.013, 0.034], fog: [0.013, 0.022, 0.046], density: 0.03, lamp: [mix(tall ? 20 : 45, 3, setting(p)), mix(tall ? 40 : 25, tall ? 20 : 17.5, setting(p)), -60], lampColor: [0.85, 1.25, 2.2], disc: mix(tall ? 0.085 : 0.15, 0.15, setting(p)), paint: 0.8, stars: 0.6, key: [0.3, 0.42, -0.85], keyColor: [2.2, 2.8, 4], glow: [0.7, 1.3, 2.8], floor: false }),
  shot: ({ p, time, tall }) => {
    const end = smooth((p - 0.72) / 0.26);
    return { eye: [mix(-3, 0, end) + Math.sin(time * 0.08) * 0.3, mix(2.1, 3.1, end) + p, mix(11, 9.5, end)], target: [mix(-3.4, 0, end), mix(3.4, 2.9, end), -14], tan: tall ? 0.58 : 0.42, shiftY: mix(tall ? -0.25 : -0.32, tall ? 0.36 : -0.28, end) };
  },
  parts: m => {
    // the name rises out of the water, stays above the footer text and is never wider than the view
    const { eye, target, tan, shiftY = 0 } = horizon.shot(m), z = m.tall ? -9 : -12.5, far = eye[2] - z;
    const slope = (target[1] - eye[1]) / (eye[2] - target[2]);
    const size = Math.min(1, (far * tan * m.aspect * 0.92) / sign.half);
    const y = eye[1] + far * ((m.shore - shiftY) * tan + slope) - sign.bottom * size;
    const risen = mix(-6.5, 1.8 - sign.bottom * size, smooth((m.p - 0.7) / 0.27));
    return [place([0, Math.max(y, risen), z], 0, 0, size)];
  },
};

export const WORLDS: Record<string, World> = { gate, gallery, stair, system, passage, horizon };

export const partsOf = (world: World, m: Moment): M4[] => {
  const own = world.parts?.(m) ?? [];
  return Array.from({ length: PARTS }, (_, i) => own[i] ?? STILL);
};
