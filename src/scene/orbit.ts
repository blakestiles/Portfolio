import type { M4, V3 } from './math';

/** The skills system: one tilted ring per skill group, drawn as blocks by the scene and labelled by SkillSphere. */
export type Vec = V3;

const RINGS = [
  { radius: 0.7, tilt: 0.3, turn: 0.3 },
  { radius: 0.58, tilt: -0.45, turn: 1.1 },
  { radius: 0.45, tilt: 0.6, turn: 2.2 },
  { radius: 0.82, tilt: -0.24, turn: 0.8 },
  { radius: 0.33, tilt: -0.75, turn: 0.2 },
  { radius: 0.94, tilt: 0.16, turn: 2.6 },
];

export const ringPoint = (ring: number, angle: number): Vec => {
  const { radius, tilt, turn } = RINGS[ring];
  const x = Math.cos(angle) * radius, flat = Math.sin(angle) * radius;
  const y = -flat * Math.sin(tilt), z = flat * Math.cos(tilt);
  return [x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn)];
};

export const RING_SIZES = RINGS.map(r => r.radius);
/** size of the system in the scene */
export const SYSTEM = 4.6;

/**
 * Shared between the scene and the page: how far the reader has turned the system
 * and the exhibits, whether the mouse is over one and how far that has lifted it,
 * which ring of skills is chosen (-1 for none), whether a message has just been sent, the camera the system was last drawn with, and the labels, which are
 * drawn in the very same frame so that they never trail behind the blocks.
 */
export const orbitView: { yaw: number; pitch: number; turn: number; eager: boolean; lift: number; ring: number; cheer: boolean; camera: M4 | null; labels: ((now: number, shown: number) => void) | null } = { yaw: 0.2, pitch: 0.62, turn: 0, eager: false, lift: 0, ring: -1, cheer: false, camera: null, labels: null };

/**
 * The open project, as its place along the gallery. The page sets `at`; the scene eases
 * `amount` toward it and flies the camera into that exhibit's screen.
 */
export const dive: { at: number | null; amount: number; wake: () => void } = { at: null, amount: 0, wake: () => {} };

/** The flight through the city that opens the home page: how far it has come, how many seconds all of it takes, and what the page does when it is about to land. */
export const flight: { done: number; seconds: number; land: () => void } = { done: 1, seconds: 4.6, land: () => {} };

/** the screen of each exhibit, measured from the middle of its bay */
export const SCREEN = { at: [1.1, 5.1, -6.2] as V3, width: 9.6, height: 6, bay: 17 };
/** how the camera stands before the screen of an open project, where the window is wider than high */
export const BEFORE = { tan: 0.41, shift: 0.36, away: (aspect: number) => Math.max(SCREEN.width / (2 * 0.41 * aspect * 0.62), 8.4) };
/** where that puts the screen in the window */
export const screenInWindow = (wide: number, high: number) => {
  // it is curved: its sides stand half a unit nearer than its middle
  const near = (BEFORE.away(wide / high) - 0.55) * BEFORE.tan, width = (SCREEN.width / near / (wide / high) / 2) * wide, height = (SCREEN.height / near / 2) * high;
  return { width, height, left: ((1 + BEFORE.shift) * wide - width) / 2, top: (high - height) / 2 };
};
