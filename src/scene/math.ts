export type V3 = [number, number, number];
/** column-major 4x4 */
export type M4 = number[];

export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export const mul = (a: M4, b: M4): M4 => {
  const out = new Array<number>(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return out;
};

/** shiftX and shiftY slide the picture across the screen without turning the camera */
export const perspective = (tan: number, aspect: number, near: number, far: number, shiftX = 0, shiftY = 0): M4 => [
  1 / (tan * aspect), 0, 0, 0,
  0, 1 / tan, 0, 0,
  -shiftX, -shiftY, (far + near) / (near - far), -1,
  0, 0, (2 * far * near) / (near - far), 0,
];

export const ortho = (size: number, near: number, far: number): M4 => [1 / size, 0, 0, 0, 0, 1 / size, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (far + near) / (near - far), 1];

export const axes = (eye: V3, target: V3, roll = 0) => {
  const back = norm(sub(eye, target));
  const flat = norm(cross(Math.abs(back[1]) > 0.999 ? [0, 0, 1] : [0, 1, 0], back)), high = cross(back, flat);
  const c = Math.cos(roll), s = Math.sin(roll);
  const right: V3 = [flat[0] * c + high[0] * s, flat[1] * c + high[1] * s, flat[2] * c + high[2] * s];
  return { right, up: cross(back, right), back };
};

export const lookAt = (eye: V3, target: V3, roll = 0): M4 => {
  const { right: r, up: u, back: b } = axes(eye, target, roll);
  return [r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, -dot(r, eye), -dot(u, eye), -dot(b, eye), 1];
};

/** turn about y, then tilt about x, scale, move */
export const place = (at: V3, yaw = 0, pitch = 0, scale = 1): M4 => {
  const cx = Math.cos(pitch) * scale, sx = Math.sin(pitch) * scale, cy = Math.cos(yaw), sy = Math.sin(yaw);
  return [cy * scale, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy * scale, -sx * cy, cx * cy, 0, ...at, 1];
};

export interface Spring { at: number; speed: number }

/** Critically damped: starts and stops softly, never overshoots, and does not depend on the frame rate. */
export const approach = (s: Spring, goal: number, seconds: number, dt: number) => {
  if (!dt) return s.at;
  const omega = 2 / seconds, x = omega * dt, decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const off = s.at - goal, push = (s.speed + omega * off) * dt;
  s.speed = (s.speed - omega * push) * decay;
  s.at = goal + (off + push) * decay;
  if (Math.abs(s.at - goal) < 0.0002 && Math.abs(s.speed) < 0.002) { s.at = goal; s.speed = 0; }
  return s.at;
};

export const project = (m: M4, p: V3) => {
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return { x: (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, y: (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w };
};

export const rand = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
