import { approach, axes, clamp, lookAt, mix3, mul, norm, ortho, perspective, smooth, type M4, type Spring, type V3 } from './math';
import { featuredProjects } from '@/data/projects';
import { EXHIBITS } from './forms';
import { dive, flight, orbitView, RING_SIZES, SYSTEM } from './orbit';
import { paintPicture, PICTURE } from './pictures';
import { paintScenery } from './scenery';
import * as glsl from './shaders';
import { partsOf, SCREEN, sign, STRIDE, WORLDS, type Air, type Moment, type World } from './worlds';

/** the scene settles and stops drawing this long after the last input */
const IDLE_MS = 4000;
/** the scene is never drawn more often than this */
const PACE_MS = 9;
/** the light each chapter is seen through from afar, while two worlds change places */
const MISTS: Record<string, V3> = { gate: [0.033, 0.062, 0.132], stair: [0.083, 0.052, 0.185], system: [0.023, 0.017, 0.076], passage: [0.006, 0.037, 0.054], gallery: [0.012, 0.024, 0.073], horizon: [0.014, 0.038, 0.063] };
/** the tint each project's drawing throws over the gallery */
const TINTS: V3[] = [[1.12, 0.82, 1.22], [0.74, 0.96, 1.26], [0.62, 1.16, 1.02], [0.9, 0.98, 1.1], [0.72, 1.06, 1.16]];
/** mist this thick leaves nothing of a world to be seen */
const SHUT = 0.97;
/** where the clock starts */
const FIRST_LIGHT = 4;
/** how long a project's drawing moves on the big screen once the reader stands before it */
const FILM_MS = 5200;
/** the tint of each chapter's light */
const MOODS: Record<string, V3> = { gate: [1, 1, 1], stair: [1.1, 0.94, 1.12], system: [1.04, 0.86, 1.2], passage: [0.6, 1.1, 1], gallery: [0.82, 0.98, 1.14], horizon: [0.86, 1.06, 1.04] };
/** when nothing has moved for this long, the scene stirs once; only a few times in a row, then it rests */
const STIR_MS = 7000, STIRS = 3, METEOR_SECONDS = 1.6;
/** the round lower corners of a panel, through which the world can be seen; the bar hides the upper ones */
const CORNER = 44;
/** half the width of an exhibit's bay, and a little of what leans out of it */
const BAY_HALF = 10;
/** worlds that hold still need their shadows only once: where the light looks, and how wide */
const STILL_SHADOWS: Record<string, { centre: V3; reach: number }> = { gate: { centre: [0, 2, -3], reach: 19 }, stair: { centre: [0, 5, -8], reach: 19 } };

/** A cube with bevelled edges: 3 vertices per corner, one for each face it touches. */
const blockGeometry = () => {
  const vertices: number[] = [], index: number[] = [];
  const at = (s: number[], axis: number) => ((s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0)) * 3 + axis;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    [x, y, z].forEach((s, axis) => vertices.push(x, y, z, axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0));
  }
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d);
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const corner = (a: number, b: number, c: number) => {
      const s = [0, 0, 0];
      s[axis] = a; s[u] = b; s[v] = c;
      return s;
    };
    for (const side of [-1, 1]) {
      quad(at(corner(side, -1, -1), axis), at(corner(side, 1, -1), axis), at(corner(side, 1, 1), axis), at(corner(side, -1, 1), axis));
      for (const other of [-1, 1]) {
        quad(at(corner(-1, side, other), u), at(corner(1, side, other), u), at(corner(1, side, other), v), at(corner(-1, side, other), v));
      }
    }
  }
  for (let c = 0; c < 8; c++) index.push(c * 3, c * 3 + 1, c * 3 + 2);
  return { vertices: new Float32Array(vertices), index: new Uint16Array(index) };
};

type Uniforms = Record<string, WebGLUniformLocation | null>;
interface Program { id: WebGLProgram; at: Uniforms }
interface Built { world: World; vao: WebGLVertexArrayObject; blocks: WebGLBuffer; count: number; groups: { start: number; count: number; x: number; passing: boolean }[]; cutVao: WebGLVertexArrayObject; cuts: number }
interface Picture { image: WebGLTexture; media?: HTMLImageElement | HTMLVideoElement; crop: number[]; painted: number; played: number }
interface Chapter { name: string; rect: DOMRect; el: HTMLElement }

/**
 * Draws the worlds behind the page. Every element with data-world is a chapter set in
 * that world; scrolling moves the camera through it, into mist, and out into the next.
 * data-track marks a pinned part, data-exhibit the projects, and dragging inside data-turn turns what is on show.
 *
 * It has to run well on the graphics built into a laptop's processor, at every pixel the
 * screen has: one world at a time, drawn once, straight to the canvas.
 */
export const startBlocks = async (canvas: HTMLCanvasElement, onLost: () => void) => {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');

  const small = Math.min(window.innerWidth, window.innerHeight) <= 720 && window.innerWidth <= 960;
  const shadowSize = small ? 1024 : 2048;

  // compiling happens off the main thread as long as nobody asks for the result too early
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const programs: Program[] = [];
  const link = (vertex: string, fragment: string): Program => {
    const id = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
    }
    gl.linkProgram(id);
    const program = { id, at: {} };
    programs.push(program);
    return program;
  };
  const settle = async ({ id, at }: Program) => {
    do await new Promise(done => setTimeout(done, 8));
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(id, parallel.COMPLETION_STATUS_KHR));
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getAttachedShaders(id)!.map(s => gl.getShaderInfoLog(s)).join('\n') || 'Shader link failed');
    }
    for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(id, i)!.name;
      at[name.replace('[0]', '')] = gl.getUniformLocation(id, name);
    }
  };
  const block = link(glsl.blockVertex, glsl.blockFragment);
  const reflection = link(glsl.reflectionVertex, glsl.reflectionFragment);
  const shade = link(glsl.shadowVertex, glsl.shadowFragment);
  const sky = link(glsl.skyVertex, glsl.skyFragment);
  const cut = link(glsl.cutVertex, glsl.cutFragment);
  const plate = link(glsl.screenPlateVertex, glsl.screenPlateFragment);
  const ground = link(glsl.floorVertex, glsl.floorFragment);
  const paint = link(glsl.screenVertex, glsl.cloudFragment);
  for (const program of programs) await settle(program);
  if (gl.isContextLost()) return null;

  const { vertices, index } = blockGeometry();
  const shape = gl.createBuffer()!, order = gl.createBuffer()!, blank = gl.createVertexArray()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, shape);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  const square = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

  const pointAt = (blocks: WebGLBuffer, start: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, blocks);
    for (let i = 0; i < 3; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, STRIDE * 4, start * STRIDE * 4 + i * 16);
  };
  const ready = new Map<string, Built>();
  /** the cameras look down the z axis, so what is in front hides the rest before it costs anything */
  const nearestFirst = (data: number[], groups: { start: number; count: number }[]) => {
    const sorted = new Float32Array(data);
    for (const { start, count } of groups.length ? groups : [{ start: 0, count: data.length / STRIDE }]) {
      Array.from({ length: count }, (_, i) => (start + i) * STRIDE)
        .sort((m, n) => data[n + 2] - data[m + 2])
        .forEach((from, i) => sorted.set(data.slice(from, from + STRIDE), (start + i) * STRIDE));
    }
    return sorted;
  };
  const build = (name: string) => {
    let built = ready.get(name);
    if (!built) {
      const world = WORLDS[name], set = world.build(small), vao = gl.createVertexArray()!, blocks = gl.createBuffer()!;
      const count = set.data.length / STRIDE;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
      gl.bindBuffer(gl.ARRAY_BUFFER, shape);
      for (let i = 0; i < 2; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, blocks);
      gl.bufferData(gl.ARRAY_BUFFER, nearestFirst(set.data, set.groups), gl.STATIC_DRAW);
      for (let i = 2; i < 5; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribDivisor(i, 1);
      }
      pointAt(blocks, 0);
      const cutVao = gl.createVertexArray()!;
      gl.bindVertexArray(cutVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, square);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(set.cuts), gl.STATIC_DRAW);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(1 + i);
        gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16);
        gl.vertexAttribDivisor(1 + i, 1);
      }
      built = { world, vao, blocks, count, groups: set.groups, cutVao, cuts: set.cuts.length / 12 };
      ready.set(name, built);
    }
    return built;
  };
  /** `sides` is how far the view reaches to the left and right; what a bay outside it holds is not drawn */
  const drawBlocks = (built: Built, eye: V3, sides: [number, number]) => {
    gl.bindVertexArray(built.vao);
    const spans = built.groups.length ? built.groups.filter(g => (!g.passing || flight.done < 1) && g.x + BAY_HALF > eye[0] - sides[0] && g.x - BAY_HALF < eye[0] + sides[1]) : [{ start: 0, count: built.count }];
    for (const { start, count } of spans) {
      if (built.groups.length) pointAt(built.blocks, start);
      gl.drawElementsInstanced(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0, count);
    }
  };

  const texture = (width: number, height: number, format: number, layout: number, type: number) => {
    const image = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, width, height, 0, layout, type, null);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.LINEAR);
    return image;
  };
  const upload = (image: WebGLTexture, source: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };
  /** smaller copies for the distance, so a picture seen small or at an angle stays clean */
  const refine = () => {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  };
  let scenery: WebGLTexture | null = null, gone = false;
  const quiet = () => new Promise<void>(done => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 250 });
    else setTimeout(done, 24);
  });
  const loadScenery = async () => {
    const canvas = document.createElement('canvas');
    const steps = paintScenery(canvas, small ? 0.75 : 1);
    while (!steps.next().done) await quiet();
    if (gone) return;
    scenery = texture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    upload(scenery, canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    refine();
    wake();
  };

  /* what is on the screens: a real picture or film from the data file, or else a drawing, made once */
  const pictures = new Map<number, Picture>();
  const picture = (i: number) => {
    let p = pictures.get(i);
    if (p) return p;
    p = { image: texture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE), crop: [0, 0, 1, 1], painted: -1, played: 0 };
    pictures.set(i, p);
    const media = featuredProjects.find(project => project.id === EXHIBITS[i])?.media;
    if (media?.kind === 'image') {
      p.media = new Image();
      p.media.onload = () => wake();
      p.media.src = media.src;
    } else if (media) {
      p.media = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: media.src });
    } else {
      const canvas = document.createElement('canvas');
      canvas.width = small ? 720 : 1280;
      canvas.height = small ? 450 : 800;
      paintPicture(canvas, EXHIBITS[i], 3);
      upload(p.image, canvas);
      refine();
      p.painted = 1;
    }
    return p;
  };
  /* a drawing on show moves for a few seconds, drawn by a worker; the scene only hangs up each new frame */
  let studio: Worker | null = null, drawing = false, asked = 0, scrolled = 0;
  const play = (i: number, p: Picture, now: number) => {
    if (small || drawing || p.played > FILM_MS || now - scrolled < 260 || now - asked < 45 || !('OffscreenCanvas' in window)) return;
    if (!studio) {
      studio = new Worker(new URL('./film.worker.ts', import.meta.url), { type: 'module' });
      studio.onmessage = ({ data: { frame, id } }: MessageEvent<{ frame: ImageBitmap; id: string }>) => {
        drawing = false;
        const shown = pictures.get(EXHIBITS.indexOf(id));
        if (!shown || gl.isContextLost()) return;
        upload(shown.image, frame);
        frame.close();
        refine();
        // drawn again without counting as something the visitor did
        awakeUntil = Math.max(awakeUntil, performance.now() + 1600);
        rouse();
      };
    }
    drawing = true;
    p.played += now - asked < 200 ? now - asked : 45;
    asked = now;
    studio.postMessage({ id: EXHIBITS[i], t: 3 + p.played / 1000, width: 1280, height: 800 });
  };
  const refresh = (i: number, active: boolean, now: number) => {
    const p = picture(i);
    if (!p.media) {
      if (active) play(i, p, now);
      return p;
    }
    const film = p.media instanceof HTMLVideoElement ? p.media : null;
    const w = film ? film.videoWidth : (p.media as HTMLImageElement).naturalWidth, h = film ? film.videoHeight : (p.media as HTMLImageElement).naturalHeight;
    if (film && active === film.paused) { if (active) film.play().catch(() => {}); else film.pause(); }
    if (!w || !h || (film && film.readyState < 2) || (p.painted >= 0 && !(film && active && now - p.painted > 30))) return p;
    p.painted = now;
    upload(p.image, p.media);
    // fill the screen without stretching
    const wide = (w / h) / (PICTURE.width / PICTURE.height);
    p.crop = wide > 1 ? [0.5 - 0.5 / wide, 0, 1 / wide, 1] : [0, 0.5 - 0.5 * wide, 1, wide];
    return p;
  };

  const shadowImage = texture(shadowSize, shadowSize, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const shadowBuffer = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowImage, 0);

  let width = 1, height = 1;

  const activate = (program: Program) => gl.useProgram(program.id);
  const bindImage = (unit: number, image: WebGLTexture, slot: WebGLUniformLocation | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.uniform1i(slot, unit);
  };
  // the clouds are noise upon noise: painted once into a picture, not worked out for every pixel of every frame
  const clouds = texture(2048, 512, gl.RG8, gl.RG, gl.UNSIGNED_BYTE), easel = gl.createFramebuffer()!;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, easel);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, clouds, 0);
  gl.viewport(0, 0, 2048, 512);
  gl.bindVertexArray(blank);
  activate(paint);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.deleteFramebuffer(easel);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // what the floors mirror is drawn at half the size: it is seen dimly, in wet stone and water
  const mirrorImage = texture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE), mirrorDepth = gl.createRenderbuffer()!, mirrorBuffer = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, mirrorBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mirrorImage, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, mirrorDepth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1, 1);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mirrorDepth);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  /** size of what is being drawn on, in pixels */
  let drawn = [1, 1];
  let veil = 0, unbuilt = 0, travelled = 0, meteor = 1, wave = 0;
  let mist: V3 = [0.014, 0.024, 0.052];
  /** the speed of the scroll, from -1 to 1, as the camera feels it */
  let drift = 0, scrolledTo = window.scrollY, swept = 0;
  let mood: V3 = [1, 1, 1], touched = [0, 0], ring = [0, 0], mouse = false, looking = false, felt = 0, nudge = 0, cheering = false;
  const setAir = ({ at }: Program, air: Air, eye: V3) => {
    gl.uniform3f(at.eye, ...eye);
    gl.uniform3f(at.skyColor, ...air.sky);
    gl.uniform3f(at.fogColor, ...air.fog);
    gl.uniform3f(at.lampAt, ...air.lamp);
    gl.uniform3f(at.lampColor, ...air.lampColor);
    gl.uniform1f(at.density, air.density);
    gl.uniform4f(at.veil, ...mist, veil);
    gl.uniform1f(at.high, drawn[1]);
    gl.uniform3f(at.mood, ...mood);
    gl.uniform1f(at.journey, travelled);
    gl.uniform1f(at.wide, drawn[0]);
  };
  const setLight = ({ at }: Program, air: Air, key: V3, shadowView: M4) => {
    gl.uniform3f(at.keyDir, ...key);
    gl.uniform3f(at.keyColor, ...air.keyColor);
    gl.uniform3f(at.spot, ...air.spot);
    gl.uniform1f(at.shadowOn, air.shadow ? 1 : 0);
    gl.uniformMatrix4fv(at.shadowView, false, shadowView);
    bindImage(3, shadowImage, at.shadowMap);
  };

  const spring = (at = 0): Spring => ({ at, speed: 0 });
  const pointer = { x: spring(), y: spring() }, aim = { x: 0, y: 0 };
  let shadowOf = '', shadowKept: M4 = [], shadowAge = 0, shadowTurn = 0;
  const drawWorld = (name: string, moment: Moment) => {
    const built = build(name), { world } = built, view3d = world.shot(moment), shot = { ...view3d, tan: view3d.tan }, air = world.air(moment);
    const eye: V3 = [shot.eye[0] + pointer.x.at * 1.25, Math.max(shot.eye[1] + pointer.y.at * 0.6 - drift * 0.7, air.floor ? 0.5 : -50), shot.eye[2]];
    const aspect = width / height, look = lookAt(eye, shot.target, shot.roll);
    const view = mul(perspective(shot.tan, aspect, 0.1, 260, shot.shiftX, shot.shiftY), look);
    const loose: V3 = [unbuilt, { system: 2, passage: 1, horizon: 3, gallery: 4, stair: -1, gate: -2 }[name] ?? 0, name === 'horizon' ? 1 - smooth((moment.p - 0.72) / 0.24) : 0];
    const parts = new Float32Array(partsOf(world, moment).flat());
    // where the line of sight through the mouse meets the sea
    let swell: V3 = [0, 0, 0], push: [number, number, number, number] = [0, 0, 0, 0];
    const { right, up, back } = axes(eye, shot.target, shot.roll);
    const rayAt = (x: number, y: number) => {
      const sx = (x - (shot.shiftX ?? 0)) * shot.tan * aspect, sy = (y - (shot.shiftY ?? 0)) * shot.tan;
      return norm(right.map((v, i) => v * sx + up[i] * sy - back[i]) as V3);
    };
    if ((name === 'horizon' && felt > 0) || (nudge > 0 && (name === 'gallery' || name === 'gate' || name === 'stair' || name === 'system'))) {
      const ray = rayAt(pointer.x.at, pointer.y.at), far = -eye[1] / Math.min(ray[1], -0.02);
      if (name === 'horizon') swell = [eye[0] + ray[0] * far, eye[2] + ray[2] * far, felt * clamp(-ray[1] * 14)];
      else push = [...ray, nudge * (1 - moment.dive)];
    }
    const lights = flew ? (flight.done - 0.72) * 4.6 : moment.time - FIRST_LIGHT - 1.1, flare = flight.done === 1 && flew ? 1 : 1 + 4 * Math.exp(-((lights / 0.6) ** 2));
    const passed = (last - seenAt) / 1000, going = (flight.done < 1 && passed > 0 && passed < 0.2 ? eye.map((q, i) => (q - seenFrom[i]) / passed) : [0, 0, 0]) as V3;
    seenFrom = eye;
    seenAt = last;
    // measured at the back wall, with a margin for the turn of the camera
    const reachAt = (eye[2] + 10) * shot.tan * aspect, sides: [number, number] = [reachAt * (1 + (shot.shiftX ?? 0)) + 5, reachAt * (1 - (shot.shiftX ?? 0)) + 5];
    const key = norm(air.key), still = STILL_SHADOWS[name];
    if (name === 'system') orbitView.camera = view;

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    let shadowView: M4 = [];
    if (air.shadow) {
      const centre: V3 = still ? still.centre : [shot.target[0], shot.target[1], 0], reach = still?.reach ?? 11;
      shadowView = mul(ortho(reach, 1, 70), lookAt([centre[0] + key[0] * 35, centre[1] + key[1] * 35, centre[2] + key[2] * 35], centre));
      // things that move cast a new shadow with every second picture; nobody can tell, and it is a quarter of the work
      const turn = name === 'gate' ? moment.p : 0;
      if (shadowOf === name && ((still && Math.abs(turn - shadowTurn) < 0.004) || shadowAge++ % 2 === 0)) shadowView = shadowKept;
      else {
        shadowOf = name;
        shadowTurn = turn;
        shadowKept = shadowView;
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
        gl.viewport(0, 0, shadowSize, shadowSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        activate(shade);
        gl.uniformMatrix4fv(shade.at.shadowView, false, shadowView);
        // stones that pass close by must not leave their shadow in a map that is kept
        gl.uniformMatrix4fv(shade.at.parts, false, still ? parts.map((v, i) => (i >= 32 && i < 80 ? 0 : v)) : parts);
        gl.uniform1f(shade.at.time, moment.time);
        gl.uniform1f(shade.at.stand, name === 'gate' ? turn : moment.stop);
        // a shadow map that is kept has to show the finished world
        gl.uniform3f(shade.at.apart, still ? 0 : loose[0], loose[1], loose[2]);
        drawBlocks(built, eye, sides);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    } else shadowView = look;

    const drawSky = () => {
      activate(sky);
      setAir(sky, air, eye);
      gl.uniform3f(sky.at.right, ...right);
      gl.uniform3f(sky.at.up, ...up);
      gl.uniform3f(sky.at.back, ...back);
      gl.uniform4f(sky.at.lens, shot.tan * aspect, shot.tan, shot.shiftX ?? 0, shot.shiftY ?? 0);
      gl.uniform1f(sky.at.stars, air.stars);
      gl.uniform1f(sky.at.disc, air.disc);
      gl.uniform1f(sky.at.paint, air.paint);
      gl.uniform1f(sky.at.time, moment.time);
      gl.uniform1f(sky.at.meteor, meteor);
      bindImage(0, clouds, sky.at.clouds);
      gl.bindVertexArray(blank);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.depthFunc(gl.LEQUAL);
    const drawOn = (buffer: WebGLFramebuffer | null, share: number) => {
      drawn = [Math.ceil(canvas.width * share), Math.ceil(canvas.height * share)];
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, drawn[0], drawn[1]);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    };
    if (veil > SHUT) {
      drawOn(null, 1);
      drawSky();
      return;
    }

    const drawArt = (mirror: number) => {
      if (name === 'gallery') {
        activate(plate);
        setAir(plate, air, eye);
        gl.uniformMatrix4fv(plate.at.view, false, view);
        gl.uniform2f(plate.at.size, SCREEN.width, SCREEN.height);
        gl.uniform1f(plate.at.mirror, mirror);
        gl.bindVertexArray(blank);
        const front = Math.round(moment.stop);
        EXHIBITS.forEach((_, i) => {
          if (Math.abs(i - moment.stop) > 1.2) return;
          const p = refresh(i, i === front, last);
          if (p.painted < 0) return;
          bindImage(0, p.image, plate.at.picture);
          gl.uniform4f(plate.at.crop, p.crop[0], p.crop[1], p.crop[2], p.crop[3]);
          gl.uniform1f(plate.at.power, 0.8 + moment.dive * 0.45);
          gl.uniform3f(plate.at.place, SCREEN.at[0] + i * SCREEN.bay, SCREEN.at[1], SCREEN.at[2]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 50);
        });
      }
      if (!built.cuts || !scenery) return;
      activate(cut);
      setAir(cut, air, eye);
      gl.uniform3f(cut.at.glowColor, ...air.glow);
      gl.uniformMatrix4fv(cut.at.view, false, view);
      gl.uniform1f(cut.at.mirror, mirror);
      gl.uniform1f(cut.at.time, moment.time);
      bindImage(0, scenery, cut.at.sheet);
      gl.bindVertexArray(built.cutVao);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, built.cuts);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    };

    const drawSolid = (program: Program) => {
      activate(program);
      setAir(program, air, eye);
      setLight(program, air, key, shadowView);
      gl.uniformMatrix4fv(program.at.view, false, view);
      gl.uniformMatrix4fv(program.at.parts, false, parts);
      gl.uniform1f(program.at.time, moment.time);
      gl.uniform3f(program.at.apart, ...loose);
      gl.uniform2f(program.at.touched, touched[0], touched[1]);
      gl.uniform2f(program.at.ring, ring[0], ring[1]);
      gl.uniform3f(program.at.swell, ...swell);
      gl.uniform4f(program.at.push, ...push);
      gl.uniform1f(program.at.stand, name === 'gate' ? moment.p : moment.stop);
      gl.uniform1f(program.at.wave, name === 'horizon' ? wave : 0);
      // the lamps flare up as the page opens, or as the flight to it lands, and then settle
      gl.uniform3f(program.at.going, ...going);
      gl.uniform1f(program.at.walking, walking);
      gl.uniform3f(program.at.glowColor, ...(air.glow.map(v => v * flare) as V3));
      drawBlocks(built, eye, sides);
    };
    if (air.floor) {
      drawOn(mirrorBuffer, 0.5);
      drawSolid(reflection);
      drawArt(1);
      drawSky();
    }
    drawOn(null, 1);
    drawSolid(block);
    drawArt(0);
    if (air.floor) {
      activate(ground);
      setAir(ground, air, eye);
      setLight(ground, air, key, shadowView);
      gl.uniformMatrix4fv(ground.at.view, false, view);
      gl.uniform1f(ground.at.water, air.water);
      gl.uniform3f(ground.at.going, ...going);
      gl.uniform1f(ground.at.time, moment.time);
      bindImage(0, mirrorImage, ground.at.mirrored);
      gl.bindVertexArray(blank);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // the sky last: only where nothing stands before it
    drawSky();
  };

  let painted = false;
  const flew = flight.done < 1;
  /** where the camera stood in the picture before, and when */
  let seenFrom: V3 = [0, 0, 0], seenAt = 0, walking = 0, stood = 0;
  let frame = 0, last = 0, time = FIRST_LIGHT, awakeUntil = 0, turnSpeed = 0;
  let drag: { id: number; x: number } | null = null;
  const springs = new Map<string, Spring>();
  /** follows a value with weight; a leap longer than `jump` is a cut, as when the page opens halfway down */
  const follow = (key: string, goal: number, dt: number, seconds: number, jump: number) => {
    let s = springs.get(key);
    if (!s || Math.abs(goal - s.at) > jump) springs.set(key, s = spring(goal));
    return approach(s, goal, seconds, dt);
  };
  /** the same, but never faster than `most` a second: however fast the page goes by, the camera walks */
  const walk = (key: string, goal: number, dt: number, seconds: number, jump: number, most: number) => {
    const from = springs.get(key)?.at ?? goal, to = follow(key, goal, dt, seconds, jump), s = springs.get(key)!;
    if (Math.abs(goal - from) <= jump) s.at = clamp(to, from - most * dt, from + most * dt);
    return s.at;
  };

  const chapters = (): Chapter[] => [...document.querySelectorAll<HTMLElement>('[data-world]')]
    .map(el => ({ el, name: el.dataset.world!, rect: el.getBoundingClientRect() }))
    .filter(c => c.rect.height > 0 && c.name in WORLDS);

  /** where the camera stands along the exhibits, resting on each */
  const findStop = () => {
    const stands = [...document.querySelectorAll<HTMLElement>('[data-exhibit]')].map(el => {
      const r = el.getBoundingClientRect();
      return { at: Number(el.dataset.exhibit), top: r.top, middle: r.top + r.height / 2 };
    });
    if (!stands.length) return 0;
    // text beside the exhibits: the camera arrives while the next title is still low on the screen
    if (width > height && width > 767) {
      const next = stands.findIndex(s => s.top > height * 0.6);
      if (next < 1) return stands[next ? stands.length - 1 : 0].at;
      const a = stands[next - 1], b = stands[next];
      return a.at + (b.at - a.at) * smooth((height * 1.05 - b.top) / (height * 0.45));
    }
    const focus = height * 0.55;
    for (let i = 0; i < stands.length; i++) {
      if (focus > stands[i].middle) continue;
      if (!i) return stands[0].at;
      const a = stands[i - 1], b = stands[i];
      return a.at + (b.at - a.at) * smooth(((focus - a.middle) / (b.middle - a.middle) - 0.2) / 0.6);
    }
    return stands[stands.length - 1].at;
  };

  /** the text starts a little below the top of its box */
  const shoreAt = () => (document.querySelector('[data-shore]')?.getBoundingClientRect().top ?? height * 2) + 62;

  const momentOf = ({ el, rect, name }: Chapter, dt: number): Moment => {
    const track = el.querySelector('[data-track]')?.getBoundingClientRect() ?? rect;
    // the first chapter starts in view, the last one ends in view
    const start = rect.top + window.scrollY < 10 ? 0 : height, end = name === 'horizon' ? height : 0;
    return {
      p: walk(`${name}p`, clamp((start - rect.top) / (rect.height + start - end)), dt, 0.22, 1, name === 'horizon' ? 1 : 0.35),
      inner: walk(`${name}i`, clamp(-track.top / Math.max(track.height - height, 1)), dt, 0.22, 1, 0.12),
      stop: name === 'gallery' ? walk('stop', dive.at ?? findStop(), dt, 0.42, 5, dive.at === null ? 0.5 : 9) : 0,
      dive: name === 'gallery' ? smooth(dive.amount) : 0,
      flown: flight.done, time, tall: width < height, aspect: width / height, shore: name === 'horizon' ? 1 - 2 * (shoreAt() / height) : 0,
    };
  };

  const draw = (now: number) => {
    // on a fast screen the scene takes every second refresh, which leaves the page itself room for all of them
    if (frame && now - last < PACE_MS) {
      frame = requestAnimationFrame(draw);
      return;
    }
    // a frame's timestamp can be slightly older than the wake that asked for it
    const gap = now - last, dt = clamp(gap, 0, 50) / 1000;
    last = now;
    const all = chapters();
    if (!all.length) { frame = 0; return; }
    // after a jump the camera is there at once, and not on its way
    const moved = (window.scrollY - scrolledTo) / height;
    // but a very fast scroll is no row of jumps: snapping to each of its steps would flash
    if (Math.abs(moved) > 0.7 && !dive.amount && now - swept > 250) springs.clear();
    if (moved) swept = now;
    approach(pointer.x, aim.x, 0.55, dt);
    approach(pointer.y, aim.y, 0.55, dt);
    if (!drag) {
      orbitView.turn += turnSpeed * dt;
      turnSpeed *= Math.exp(-dt * 2.2);
    }
    // ease the clock to a stop instead of freezing it
    // it sets off once the trees are painted; until then the page shows a still of its first moment
    if (flight.done < 1 && painted) {
      flight.done = Math.min(flight.done + dt / flight.seconds, 1);
      if (flight.done > 0.72) flight.land();
    }
    const energy = clamp((awakeUntil - now) / 1500);
    time += dt * energy;

    orbitView.lift = follow('lift', orbitView.eager && dive.at === null ? 1 : 0, dt, 0.25, 2);
    dive.amount = clamp(dive.amount + (dive.at === null ? -dt / 0.95 : dt / 1.25));
    // one number for the whole journey: 1.4 is 40% of the way from the second world into the third
    let here = 0;
    while (here < all.length - 1 && all[here + 1].rect.top <= height * 0.02) here++;
    const ahead = all[here + 1];
    let journey;
    if (dive.amount > 0) {
      journey = Math.max(all.findIndex(c => c.name === 'gallery'), 0);
      springs.delete('journey');
    } else {
      journey = walk('journey', here + (ahead ? clamp((height * 1.05 - ahead.rect.top) / (height * 0.95)) : 0), dt, 0.22, 1.6, 1);
    }
    // the mist closes, the worlds change places behind it, and it opens again
    const near = Math.round(journey), off = Math.abs(journey - Math.floor(journey) - 0.5) * 2;
    veil = dive.amount > 0 ? 0 : 1 - smooth((off - 0.06) / 0.6);
    unbuilt = dive.amount > 0 ? 0 : 1 - smooth((off - 0.05) / 0.5);
    travelled = journey;
    const before = MOODS[all[Math.floor(journey)].name], after = MOODS[all[Math.min(Math.floor(journey) + 1, all.length - 1)].name];
    mood = mix3(before, after, smooth(journey - Math.floor(journey)));
    // the way between two worlds carries the colour of the one ahead
    const colour = MISTS[all[Math.min(Math.floor(journey) + 1, all.length - 1)].name], left = MISTS[all[Math.floor(journey)].name];
    mist = mix3(left, colour, smooth(((journey - Math.floor(journey)) - 0.2) / 0.6));
    meteor = Math.min(meteor + dt / METEOR_SECONDS, 1);
    // the camera hangs behind the scroll, so that near things pass faster than far ones; a jump is not a scroll
    scrolledTo = window.scrollY;
    drift = follow('drift', Math.abs(moved) > 0.7 || !dt ? 0 : clamp(moved / dt / 2, -1, 1), dt, 0.45, 2);
    const chapter = all[Math.min(near, all.length - 1)], moment = momentOf(chapter, dt);
    walking = follow('walking', chapter.name === 'gallery' && dt ? clamp((Math.abs(moment.stop - stood) / dt - 0.06) / 0.2) : 0, dt, 0.2, 2);
    stood = moment.stop;
    // the gallery takes on the colour of the drawing that is on show
    if (chapter.name === 'gallery') {
      const i = clamp(Math.floor(moment.stop), 0, TINTS.length - 1), tint = mix3(TINTS[i], TINTS[Math.min(i + 1, TINTS.length - 1)], moment.stop - i);
      mood = mix3(mood, tint, clamp(1 - Math.abs(journey - near) * 2));
    }
    // the name is complete: one ring of light runs out over the sea, again each time the reader comes back to it
    if (orbitView.cheer) {
      // a message has been sent: the ring runs out for that as well
      orbitView.cheer = false;
      cheering = true;
      wave = 0.01;
      meteor = 0.001;
    }
    if (wave >= 60) cheering = false;
    if (chapter.name !== 'horizon' || (moment.p < 0.9 && !cheering)) wave = 0;
    else if (moment.p > 0.965 || wave) wave = Math.min(wave + dt * 11, 60);
    // the finished name rises to the mouse as it passes
    const over = mouse && chapter.name === 'horizon' && moment.p > 0.93 && aim.y > moment.shore && aim.y < moment.shore + 0.55;
    const point = mouse && chapter.name === 'passage' ? clamp(Math.hypot(pointer.x.at * moment.aspect, pointer.y.at) * 1.6 - 0.5) : 0;
    touched = chapter.name === 'passage'
      ? [Math.atan2(pointer.y.at, pointer.x.at * moment.aspect), follow('point', point, dt, 0.3, 2)]
      : [pointer.x.at * Math.max(sign.half / 0.92, (moment.tall ? 18.5 : 22) * (moment.tall ? 0.58 : 0.42) * moment.aspect), chapter.name === 'horizon' ? follow('touched', over ? 1 : 0, dt, 0.3, 2) : 0];
    nudge = follow('nudge', mouse && looking ? 1 : 0, dt, looking ? 0.4 : 0.12, 2);
    if (nudge < 0.01) nudge = 0;
    felt = follow('felt', mouse && chapter.name === 'horizon' ? 1 : 0, dt, 0.5, 2);
    ring = [orbitView.ring < 0 ? ring[0] : RING_SIZES[orbitView.ring] * SYSTEM, follow('ring', orbitView.ring < 0 ? 0 : 1, dt, 0.2, 2)];
    // Behind a panel that fills the window there is nothing to see, so nothing is drawn, but only while the page
    // rests: a graphics chip that is given a break in the middle of a scroll slows down, and the scroll with it.
    const covered = now - scrolled > 500 && dive.at === null && !dive.amount && [...document.querySelectorAll('.sheet')].some(sheet => {
      const { top, bottom } = sheet.getBoundingClientRect();
      return top <= 0 && bottom - CORNER >= height;
    });
    if (!covered) drawWorld(chapter.name, moment);
    orbitView.labels?.(now, chapter.name === 'system' && !covered ? clamp(1 - veil * 3) : 0);

    const flying = dive.at === null ? dive.amount > 0 : dive.amount < 1;
    frame = (energy > 0 || flight.done < 1 || flying) && !document.hidden ? requestAnimationFrame(draw) : 0;
    if (!frame) pictures.forEach(p => { if (p.media instanceof HTMLVideoElement) p.media.pause(); });
  };

  const rouse = () => {
    if (frame || document.hidden || gl.isContextLost()) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };
  let stirs = 0, stirring = 0;
  const stir = () => {
    if (document.hidden || dive.at !== null || stirs >= STIRS) return;
    const already = stirs + 1;
    meteor = 0.001;
    wake();
    stirs = already;
  };
  const wake = () => {
    awakeUntil = performance.now() + IDLE_MS;
    stirs = 0;
    window.clearTimeout(stirring);
    stirring = window.setTimeout(stir, IDLE_MS + STIR_MS);
    rouse();
  };
  dive.wake = wake;
  /** the canvas has exactly the pixels it covers on the screen, whatever the display's scaling */
  const resize = ([entry]: ResizeObserverEntry[]) => {
    const ratio = Math.min(window.devicePixelRatio, 2), exact = ratio === window.devicePixelRatio ? entry.devicePixelContentBoxSize?.[0] : undefined;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = exact?.inlineSize ?? Math.round(width * ratio);
    canvas.height = exact?.blockSize ?? Math.round(height * ratio);
    gl.bindTexture(gl.TEXTURE_2D, mirrorImage);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Math.ceil(canvas.width / 2), Math.ceil(canvas.height / 2), 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, mirrorDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, Math.ceil(canvas.width / 2), Math.ceil(canvas.height / 2));
    // a resized canvas is blank until it is drawn, so do that before anyone sees it
    cancelAnimationFrame(frame);
    frame = 0;
    awakeUntil = performance.now() + IDLE_MS;
    draw(performance.now());
  };

  let lastX = -1, lastY = -1;
  const onPointer = (e: PointerEvent) => {
    // a page that scrolls under a still mouse is reported as a move as well
    if (e.clientX === lastX && e.clientY === lastY) return;
    lastX = e.clientX;
    lastY = e.clientY;
    if (drag?.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      drag.x = e.clientX;
      orbitView.turn += dx * 0.008;
      turnSpeed = dx * 0.3;
    }
    if (e.pointerType === 'mouse') {
      aim.x = (e.clientX / width) * 2 - 1;
      aim.y = 1 - (e.clientY / height) * 2;
      mouse = looking = true;
    }
    wake();
  };
  const onDown = (e: PointerEvent) => {
    const el = e.target as Element;
    if (e.button || !el.closest('[data-turn]') || el.closest('a, button:not(.chapter-door), p, h2, h3, li li')) return;
    drag = { id: e.pointerId, x: e.clientX };
    turnSpeed = 0;
  };
  const onUp = () => { drag = null; };
  const onLeave = () => { mouse = false; aim.x = aim.y = 0; wake(); };
  const onContextLost = () => {
    cancelAnimationFrame(frame);
    orbitView.camera = null;
    onLost();
  };

  const sizes = new ResizeObserver(resize);
  try {
    sizes.observe(canvas, { box: 'device-pixel-content-box' });
  } catch {
    sizes.observe(canvas);
  }
  // the page growing (say, a filter) moves the chapters
  const layout = new ResizeObserver(wake);
  layout.observe(document.body);
  const listeners: [EventTarget, string, EventListener][] = [
    // the mouse stops pushing while the page moves under it
    [window, 'scroll', () => { looking = false; scrolled = performance.now(); wake(); }],
    // a filter or a skill group can change the scene without any scrolling
    [window, 'click', wake],
    [window, 'pointermove', onPointer as EventListener],
    [window, 'pointerdown', onDown as EventListener],
    [window, 'pointerup', onUp],
    [window, 'pointercancel', onUp],
    [document.documentElement, 'pointerleave', onLeave],
    [document, 'visibilitychange', wake],
    [canvas, 'webglcontextlost', onContextLost],
  ];
  listeners.forEach(([on, type, run]) => on.addEventListener(type, run, { passive: true }));
  // prepare the rest in quiet moments, while the reader is still on the first screen
  void (async () => {
    await loadScenery();
    painted = true;
    const work = [...Object.keys(WORLDS).map(name => () => build(name)), ...EXHIBITS.map((_, i) => () => picture(i))];
    for (const step of work) {
      // not during the opening flight, which would stumble over it
      while (flight.done < 1 && !gone) await new Promise(resolve => { window.setTimeout(resolve, 120); });
      await quiet();
      if (gone || gl.isContextLost()) return;
      step();
    }
  })();

  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(stirring);
    gone = true;
    sizes.disconnect();
    layout.disconnect();
    listeners.forEach(([on, type, run]) => on.removeEventListener(type, run));
    orbitView.camera = null;
    dive.wake = () => {};
    dive.amount = 0;
    pictures.forEach(p => { if (p.media instanceof HTMLVideoElement) p.media.pause(); gl.deleteTexture(p.image); });
    gl.deleteTexture(scenery);
    gl.deleteTexture(clouds);
    ready.forEach(({ vao, blocks }) => { gl.deleteVertexArray(vao); gl.deleteBuffer(blocks); });
    programs.forEach(p => gl.deleteProgram(p.id));
    studio?.terminate();
    gl.deleteFramebuffer(shadowBuffer);
    gl.deleteTexture(shadowImage);
    gl.deleteFramebuffer(mirrorBuffer);
    gl.deleteRenderbuffer(mirrorDepth);
    gl.deleteTexture(mirrorImage);
  };
};
