const HEAD = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
`;

/** haze shared by everything in a world, thicker toward the lamp and near the ground */
const AIR = `
uniform vec3 eye, skyColor, fogColor, lampAt, lampColor;
uniform float density;
vec3 haze(vec3 dir) {
  float toLamp = max(dot(dir, normalize(lampAt - eye)), 0.0);
  vec3 c = mix(fogColor, skyColor, smoothstep(-0.05, 0.6, dir.y));
  // to the powers of 7 and 40, by multiplying
  float t2 = toLamp * toLamp, t4 = t2 * t2, t8 = t4 * t4, t16 = t8 * t8;
  return c + lampColor * (t4 * t2 * toLamp * 0.05 + t16 * t16 * t8 * 0.11);
}
uniform vec4 veil;     // the mist between two worlds, and how thick it is
uniform vec3 mood;     // every chapter has its own tint, and they run into each other
uniform float journey; // how far through the chapters the page is
uniform float high, wide;    // the screen in pixels
/** how far the ring between two worlds stands open */
float opening() { return max(1.0 - (veil.a - 0.02) / 0.93, 0.0) * length(vec2(wide / high * 0.5, 0.55)); }
/** outside the ring nothing of the world is seen, so nothing of it is worked out */
bool closed() { return veil.a > 0.02 && length((gl_FragCoord.xy - vec2(wide * 0.5, high * 0.55)) / high) > opening() + 0.01; }
/** film response, straight to the screen: there are no passes after this one */
vec4 shown(vec3 c, float alpha) {
  float shut = veil.a;
  if (shut > 0.02) {
    // the world closes like the gate it began with: a ring of lamps draws together round the light ahead, and the next world opens out of it
    vec2 fromLight = (gl_FragCoord.xy - vec2(wide * 0.5, high * 0.55)) / high;
    float away = length(fromLight), angle = atan(fromLight.y, fromLight.x);
    float open = opening(), outside = away - open, pixel = 1.5 / high;
    // streaks that rush past as the page is scrolled
    float lane = (angle + 3.15) * 26.0, id = fract(sin(floor(lane) * 12.9898) * 43758.5);
    float run = fract(id * 7.0 + log(away + 0.02) * 0.55 - journey * (2.2 + id * 1.6));
    float streak = smoothstep(0.0, 0.05, run) * smoothstep(0.42, 0.05, run) * smoothstep(0.5, 0.0, abs(fract(lane) - 0.5)) * step(0.35, id) * smoothstep(0.05, 0.5, away);
    c = mix(c, veil.rgb * (1.3 - gl_FragCoord.y / high + 0.6 * exp(-5.0 * away * away) + streak * 0.35), smoothstep(0.0, pixel, outside));
    float deep = 0.045 * min(open * 3.0, 1.0), tick = abs(fract(angle * 11.459) - 0.5) / 11.459 * away;
    float lamps = smoothstep(0.0, pixel, outside - deep * 0.3) * smoothstep(pixel, 0.0, outside - deep) * smoothstep(0.0, pixel, 0.4 / 11.459 * away - tick);
    c += lampColor * (lamps * 0.035 + 0.03 * exp(-abs(outside) * 16.0)) * smoothstep(0.02, 0.12, shut) * smoothstep(0.0, 0.05, open);
  }
  // the brightest haze is held back a little, as text passes in front of it
  c /= 1.0 + 0.5 * c.b;
  c *= mood;
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  // close to the power of 1 / 2.1, without its cost
  c = sqrt(clamp(c, 0.0, 1.0));
  c *= 1.1 - 0.1 * c;
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.55);
  // the brightest light stays on the cold side of white
  c.rg = min(c.rg, c.b * vec2(0.87, 0.95));
  // a grain too fine to see keeps dark gradients from banding
  return vec4(c + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) - 0.5) / 160.0, alpha);
}
`;

const PLACE = `
layout(location=0) in vec3 corner;
layout(location=1) in vec3 axis;
layout(location=2) in vec4 iAt;    // position, material
layout(location=3) in vec4 iHalf;  // half size, part
layout(location=4) in vec4 iTurn;
uniform mat4 parts[8];
uniform vec3 eye;
uniform float stand;   // which exhibit the camera stands at
uniform vec3 swell;    // where the mouse is over the sea, and how much it is felt
uniform vec4 push;     // the line of sight through the mouse, and how hard it pushes the exhibits
uniform vec2 ring;     // radius of the chosen ring of skills, and how far it is lit
flat out float vLit;
uniform vec2 touched;  // where the mouse is along the name, and how much it is felt
uniform float wave;   // radius of the ring that runs out over the sea from the finished name
uniform vec3 apart;   // how unbuilt the world is, which way its blocks go, how unbuilt the name in it is
uniform float time;
flat out vec2 vEdge;
vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
out vec3 vSkin;    // where on the face, and how close to its edge
vec3 placed(out vec3 n) {
  int part = int(iHalf.w);
  float id = fract(iAt.w) * 60.0;
  vec3 halfSize = iHalf.xyz, at = iAt.xyz;
  float bevel = min(min(halfSize.x, min(halfSize.y, halfSize.z)) * 0.3, 0.05);
  if (part == 6) at += vec3(sin(time * 0.21 + id), sin(time * 0.17 + id * 2.0), cos(time * 0.19 + id)) * 0.5;
  if (part == 7) {
    vec2 p = at.xz;
    at.y += sin(p.x * 0.34 + time * 0.5 + sin(p.y * 0.23) * 1.6) * 0.42 + sin(p.y * 0.52 - time * 0.42 + p.x * 0.13) * 0.34 + sin(p.x * 1.1 + p.y * 0.9 + time * 0.6) * 0.1;
  }
  if (part == 7 && wave > 0.0) {
    float ring = distance(at.xz, vec2(0.0, -12.5)) - wave;
    at.y += 0.6 * exp(-ring * ring * 0.22) * smoothstep(34.0, 10.0, wave);
  }
  vLit = 0.0;
  if (part == 7 && swell.z > 0.0) {
    vec2 off = at.xz - swell.xy;
    at.y += swell.z * exp(-dot(off, off) * 0.09) * 2.0;
  }
  if (apart.y == 1.0 && touched.y > 0.0) {
    // the wall of the passage opens where the mouse points
    float facing = dot(normalize(at.xy), vec2(cos(touched.x), sin(touched.x)));
    float open = touched.y * smoothstep(0.5, 1.0, facing) * exp(-abs(eye.z - at.z - 13.0) * 0.06);
    at.xy *= 1.0 + open * 0.5;
  }
  if (apart.y == 2.0 && part == 0 && ring.y > 0.0 && abs(length(at) - ring.x) < 0.09) {
    // beads of light run round the chosen ring
    float run = 0.5 + 0.5 * sin(atan(at.z, at.x) * 5.0 - time * 4.0);
    vLit = ring.y * run * run * run;
    halfSize *= 1.0 + ring.y * 0.9 + vLit * 2.4;
  }
  if (apart.y == 3.0 && part == 0 && touched.y > 0.0) {
    float beside = at.x - touched.x, lift = touched.y * exp(-beside * beside * 0.3);
    at.y += lift * 1.3;
    at.z += lift * 1.6;
  }
  if (apart.y == 3.0 && part == 0 && wave > 0.0) {
    float ring = abs(at.x) - wave * 0.8;
    at.y += 1.1 * exp(-ring * ring * 0.5);
  }
  // worlds are built block by block: each one comes in on its own time
  bool gallery = apart.y > 3.5;
  float missing = gallery && part < 5 ? 0.0 : part == 0 && apart.y > 2.5 ? apart.z : part == 0 || part == 7 ? apart.x : 0.0;
  if (missing > 0.0) {
    float seed = fract(sin(dot(at, vec3(12.98, 78.23, 37.7))) * 43758.5), t = clamp(missing * 1.7 - seed * 0.7, 0.0, 1.0);
    t *= t;
    if (part == 7) at.y -= t * 7.0;
    else if (gallery) at.y += t * (5.0 + seed * 7.0);
    else if (apart.y > 2.5) at += (vec3(seed, fract(seed * 7.1), fract(seed * 31.7)) - vec3(0.5, 0.2, 0.3)) * t * vec3(16.0, 11.0, 14.0);
    else if (apart.y > 1.5) at *= 1.0 + t * 1.4;
    else if (apart.y > 0.5) at.xy *= 1.0 + t * 1.5;
    else at.y += t * (7.0 + seed * 8.0) * (apart.y < -0.5 ? -1.0 : 1.0);
    halfSize *= 1.0 - t * 0.55;
  }
  mat4 m = parts[part];
  vec3 local = corner * halfSize, a = abs(axis);
  vec2 face = a.x > 0.5 ? local.zy : a.y > 0.5 ? local.xz : local.xy;
  vec2 size = a.x > 0.5 ? halfSize.zy : a.y > 0.5 ? halfSize.xz : halfSize.xy;
  vSkin = vec3(face, 0.0);
  vEdge = size;
  n = mat3(m) * spin(iTurn, axis);
  vec3 stands = (m * vec4(at + spin(iTurn, corner * (halfSize - bevel) + axis * bevel), 1.0)).xyz;
  if (gallery && part < 5 && push.w > 0.0) {
    // blocks make way for the mouse
    vec3 seen = (m * vec4(at, 1.0)).xyz - eye, off = seen - push.xyz * dot(seen, push.xyz);
    float near = dot(off, off);
    stands += off / sqrt(near + 0.02) * push.w * 0.85 * exp(-near * 1.7);
  }
  if (apart.y == 2.0 && part == 1 && push.w > 0.0) {
    // rocks drift out of the way of the mouse
    vec3 seen = (m * vec4(at, 1.0)).xyz - eye, off = seen - push.xyz * dot(seen, push.xyz);
    float near = push.w * exp(-dot(off, off) * 0.16);
    stands += off / sqrt(dot(off, off) + 0.05) * near * 2.2;
  }
  if (apart.y == -2.0 && part == 0 && at.z == 0.0) {
    // the gate is a dial: it turns with the scroll, and lamp after lamp lights up
    vec2 centre = vec2(0.0, 3.35), away = at.xy - centre;
    float far = length(away);
    if (far > 3.2 && far < 4.7) {
      float turn = -stand * 2.4 * (far > 3.75 && far < 4.1 ? -0.7 : 1.0), c = cos(turn), s = sin(turn);
      mat2 dial = mat2(c, s, -s, c);
      stands.xy = centre + dial * (stands.xy - centre);
      n.xy = dial * n.xy;
      float place = fract(atan(away.x, away.y) / 6.2832);
      if (far < 3.4) vLit = smoothstep(place - 0.02, place + 0.02, stand * 1.5 - 0.02) * step(0.02, stand) * 0.75;
    }
  }
  if (apart.y < -0.5 && part == 0 && push.w > 0.0) {
    // stairs, cliffs and the gate swell where the mouse points
    vec3 seen = at - eye, off = seen - push.xyz * dot(seen, push.xyz);
    float near = push.w * exp(-dot(off, off) * 0.55);
    stands += off / sqrt(dot(off, off) + 0.05) * near * 0.5 - push.xyz * near * 0.7;
  }
  // the treads of the stair are lit
  if (apart.y == -1.0 && part == 0 && abs(at.x) < 4.6) {
    vLit = max(vLit, 0.06);
  }
  return stands;
}
`;

/** the reflection is only seen through the floor, so it gets its own, much shorter program */
const blockVert = (mirror: boolean) => `${HEAD}${PLACE}
uniform mat4 view;
out vec3 vAt, vNormal;
flat out float vKind, vFigure;
void main() {
  vec3 at = placed(vNormal);
  vAt = at;
  vKind = iAt.w;
  vFigure = apart.y > 3.5 && int(iHalf.w) < 5 ? 1.0 : 0.0;
${mirror ? '  at.y = -at.y;\n' : ''}  gl_Position = view * vec4(at, 1.0);
}`;

export const blockVertex = blockVert(false), reflectionVertex = blockVert(true);

const LIGHT = `
uniform mat4 shadowView;
uniform sampler2DShadow shadowMap;
uniform float shadowOn;
uniform vec3 keyDir, keyColor;
uniform vec3 spot;   // spacing of the spotlights along x, radius, height they aim at
float beam(vec3 at) {
  if (spot.y <= 0.0) return 1.0;
  vec2 q = (at - keyDir * (at.y - spot.z) / keyDir.y).xz;
  q.x -= spot.x * floor(q.x / spot.x + 0.5);
  return mix(0.035, 1.0, smoothstep(spot.y, spot.y * 0.55, length(q)));
}
float lit(vec3 at, vec3 n) {
  if (shadowOn < 0.5) return 1.0;
  vec3 p = (shadowView * vec4(at + n * 0.05, 1.0)).xyz * 0.5 + 0.5;
  if (any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) return 1.0;
  float s = 0.0, r = 0.0011;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 2.4;
    s += texture(shadowMap, vec3(p.xy + vec2(cos(a), sin(a)) * r * sqrt(float(i) + 0.5), p.z - 0.0012));
  }
  return s / 4.0;
}
`;

const blockFrag = (mirror: boolean) => `${HEAD}${AIR}${LIGHT}
in vec3 vAt, vNormal, vSkin;
flat in float vLit;
flat in float vKind, vFigure;   // the figures of the projects are metal and stone under a lamp, with all their lights and shades
flat in vec2 vEdge;
uniform float time, wave;
uniform vec3 glowColor;
out vec4 color;
uniform vec3 going;   // how fast the camera flies, in the opening
uniform float walking;   // 1 while it walks from one figure to the next
float dice(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
/** how much of a pixel lies between -half and half, in the unit of x: a window's edge is as sharp as the screen allows, and never flickers */
float covered(float x, float side, float pixel) { return clamp((side - abs(x)) / pixel + 0.5, 0.0, 1.0); }
/** a dark tower at night: some of its windows are lit, each in its own way, and always the same */
vec3 tower(vec3 c, vec3 n, float tint, float dist, vec3 v) {
  // the walls are nearly black; the sky and the moon only just draw their edges
  vec2 inner = vEdge - abs(vSkin.xy);
  float ridge = smoothstep(0.02 + dist * 0.0012, 0.0, min(inner.x, inner.y));
  vec3 wall = c * 0.16 + vec3(0.006, 0.0095, 0.021) * (1.0 + 0.7 * n.y + 0.35 * n.x) + vec3(0.012, 0.02, 0.042) * ridge;
  // neither the roof nor the bevelled corners have windows
  if (max(abs(n.x), abs(n.z)) < 0.95) return wall;
  // whole windows only, spread evenly over the wall, with a plain storey at the top
  vec2 many = max(floor(vEdge * 2.0 / vec2(0.27, 0.34)), 1.0), spot = (vSkin.xy / vEdge * 0.5 + 0.5) * many, cell = floor(spot), at = fract(spot) - 0.5;
  vec2 pixel = max(fwidth(vSkin.xy / vEdge * 0.5 * many), 0.0001);
  float home = tint * 91.0 + floor(n.x * 3.0 + n.z * 7.0 + 0.5), pick = dice(cell + home), busy = 0.34 + 0.3 * dice(vec2(home, 3.0)) + 0.35 * step(0.9, dice(vec2(cell.y, home)));
  float on = step(pick, busy) * step(cell.y, many.y - 1.5), power = 0.35 + 0.65 * dice(cell * 1.7 + home + 5.0), cold = dice(cell + home + 9.0);
  // close by, a room is seen into, and not its lamp: large windows that sweep past must not flash (WCAG 2.3.1)
  power *= mix(0.16, 0.85, smoothstep(5.0, 17.0, dist));
  // a blind is drawn down in some
  float blind = step(0.7, dice(cell + home + 13.0)) * 0.55;
  float pane = covered(at.x, 0.27, pixel.x) * covered(at.y, 0.3, pixel.y);
  vec3 light = mix(vec3(0.36, 0.72, 1.7), mix(vec3(0.95, 1.2, 1.75), vec3(0.62, 0.6, 1.75), step(0.86, cold)), smoothstep(0.35, 0.6, cold));
  vec3 room = light * power * (1.0 - blind * smoothstep(-0.02, 0.04, at.y)) * (0.8 + 0.5 * at.y);
  // where windows stream past in the opening they must not flash: there their light stays just under a tenth of full brightness, the step that counts as a flash (WCAG 2.3.1), and it rises as the flight lands
  vec3 slide = going - v * dot(n, going) / min(dot(n, v), -0.02);
  vec2 pace = abs(vec2(dot(slide, vec3(n.z, 0.0, -n.x)), slide.y)) * many / (vEdge * 2.0);
  float dimmed = mix(1.0, min(0.095 / dot(room, vec3(0.2126, 0.7152, 0.0722)), 1.0), smoothstep(0.7, 2.2, max(pace.x, pace.y)));
  room *= dimmed;
  // the light that lies on the wall round a window
  vec2 out2 = max(abs(at) - vec2(0.27, 0.3), 0.0);
  vec3 near = wall + light * power * dimmed * on * 0.05 * exp(-dot(out2, out2) * 60.0);
  vec3 sharp = mix(near, mix(wall * 0.55 + vec3(0.002, 0.004, 0.01), room, on), pane);
  // too far away to tell the windows apart, there is only their common light
  vec3 blurred = wall + vec3(0.6, 0.85, 1.7) * 0.1 * busy;
  return mix(sharp, blurred, smoothstep(0.35, 0.8, max(pixel.x, pixel.y)));
}
void main() {
${mirror ? '  if (vAt.y < 0.0) discard;\n' : ''}  if (closed()) { color = shown(vec3(0.0), 1.0); return; }
  vec3 from = ${mirror ? 'vec3(eye.x, -eye.y, eye.z)' : 'eye'};
  vec3 n = normalize(vNormal), toEye = from - vAt;
  float dist = length(toEye);
  vec3 v = toEye / dist, r = reflect(-v, n);
  float kind = floor(vKind), tint = fract(vKind);
  bool metal = kind == 1.0;
  vec3 base = metal ? mix(vec3(0.2, 0.23, 0.29), vec3(0.3, 0.33, 0.4), tint) : mix(vec3(0.05, 0.056, 0.07), vec3(0.105, 0.112, 0.13), tint);
  float shine = metal ? 70.0 : 22.0, gloss = metal ? 1.5 : 0.3;

  float face = dot(n, keyDir);
  vec3 c = vec3(0.0);
  // a side turned from the light needs neither its shadow nor its shine worked out
  if (face > 0.001) {
    float sun = ${mirror ? '' : 'lit(vAt, n) * '}beam(vAt);
    c = keyColor * sun * base * (face + gloss * pow(max(dot(n, normalize(keyDir + v)), 0.0), shine) * 3.0);
  }

  // the lamp in the scene rims everything between it and the camera
  vec3 toLamp = lampAt - vAt;
  float fall = 1.0 / (1.0 + dot(toLamp, toLamp) * 0.0035);
  toLamp = normalize(toLamp);
  float graze = clamp(1.0 - dot(n, v), 0.0, 1.0);
  graze *= graze * graze;
  c += lampColor * fall * (base * max(dot(n, toLamp), 0.0) * 2.2 + (0.05 + base) * pow(max(dot(r, toLamp), 0.0), metal ? 24.0 : 9.0) * 1.7 + graze * max(dot(-v, toLamp), 0.0) * 0.22);

  // soft light from above, and a long studio strip that slides over metal
  c += base * mix(fogColor * 1.4, vec3(0.09, 0.12, 0.19), n.y * 0.5 + 0.5);
  float strip = smoothstep(0.12, 0.0, abs(r.x * 0.5 + r.z * 0.35 - 0.25)) * smoothstep(0.0, 0.5, r.y);
  c += vec3(0.4, 0.5, 0.7) * strip * (metal ? 0.36 : 0.05);
  if (kind == 2.0) c = glowColor * (0.75 + 0.45 * sin(time * 0.7 + tint * 40.0));

${mirror ? '' : `  if (kind < 2.0 && dist < 34.0) {
    // drawn, not moulded: pen strokes gather in the shade and follow the edges
    float close = smoothstep(34.0, 7.0, dist), tone = clamp(dot(c, vec3(0.5)), 0.0, 1.0);
    float wob = sin(vSkin.x * 3.1 + tint * 50.0) * 0.4 + sin(vSkin.y * 2.3 + tint * 20.0) * 0.5;
    float line = abs(fract((vSkin.x + vSkin.y * 0.8) * 5.5 + wob) - 0.5) * 2.0;
    float second = abs(fract((vSkin.x - vSkin.y * 0.7) * 4.6 - wob) - 0.5) * 2.0;
    float soft = 0.12 + dist * 0.014;
    float strokes = smoothstep(0.62 - tone * 1.5, 0.62 - tone * 1.5 + soft, line) * mix(1.0, smoothstep(0.3 - tone * 2.0, 0.3 - tone * 2.0 + soft, second), 0.7);
    c *= mix(1.0, mix(0.5, 1.18, strokes), close * 0.75);
    vec2 rim = vEdge - abs(vSkin.xy);
    c += (0.35 + lampColor * 0.25) * smoothstep(0.05, 0.0, min(rim.x, rim.y)) * close * 0.09 * step(0.14, min(vEdge.x, vEdge.y));
  }
`}
${mirror ? '' : `  if (wave > 0.0) {
    float ring = distance(vAt.xz, vec2(0.0, -12.5)) - wave;
    c += glowColor * exp(-ring * ring * 0.5) * smoothstep(36.0, 8.0, wave) * mix(0.3, 1.2, step(1.4, vAt.y));
  }
`}  // blocks that rush past must not flash (WCAG 2.3.1): the light and dark sides of a stone are kept close together, on the bright side; lamps shine in full
  if (kind < 2.0) {
    // a figure is metal under a lamp: it keeps all its light and shade, and its glints are only milder while the camera walks, when they would flash (WCAG 2.3.1)
    vec3 metalled = c / (1.0 + mix(0.1, 1.5, walking) * c.b) + vec3(0.05, 0.08, 0.17) * mix(0.15, 1.0, walking);
    c = mix(mix(c / (1.0 + 2.5 * c.b), haze(-v) * 1.5 + vec3(0.11, 0.175, 0.36), 0.5), metalled, vFigure);
  }
  if (kind == 3.0) c = tower(c, n, tint, dist, -v);
  if (vLit > 0.0) c += glowColor * vLit * 1.6;
  vec3 haz = haze(-v);
  c = mix(haz, c, exp(-dist * density * (1.0 + 1.6 * exp(-max(vAt.y, 0.0) * 0.45))));
${mirror ? '  c *= 0.62 * exp(-vAt.y * 0.12);\n' : ''}  color = shown(c, 1.0);
}`;
export const blockFragment = blockFrag(false), reflectionFragment = blockFrag(true);

export const shadowVertex = `${HEAD}${PLACE}
uniform mat4 shadowView;
void main() { vec3 n; gl_Position = shadowView * vec4(placed(n), 1.0); }`;
export const shadowFragment = `${HEAD}void main() {}`;

export const screenVertex = `${HEAD}
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

/** the sky sits behind everything, so what hides it also saves painting it */
export const skyVertex = screenVertex.replace('0.0, 1.0);', '1.0, 1.0);');

export const skyFragment = `${HEAD}${AIR}
in vec2 uv;
uniform vec3 right, up, back;
uniform vec4 lens;    // tan * aspect, tan, shift
uniform float disc;
uniform float stars, time, paint, meteor;
out vec4 color;
uniform sampler2D clouds;
void main() {
  if (closed()) { color = shown(vec3(0.0), 1.0); return; }
  vec2 s = (uv * 2.0 - 1.0 - lens.zw) * lens.xy;
  vec3 dir = normalize(right * s.x + up * s.y - back), toLamp = normalize(lampAt - eye);
  vec3 c = haze(dir);
  if (paint > 0.0) {
    // broad strokes of cloud, painted once and lit from the lamp
    vec2 cloud = texture(clouds, vec2(atan(dir.x, -dir.z) * 0.36 + 0.5 + time * 0.0015, dir.y)).rg;
    c += (fogColor * 1.3 + lampColor * 0.075 * cloud.g * (0.4 + max(dot(dir, toLamp), 0.0))) * cloud.r * 1.25 * paint;
  }
  float away = acos(clamp(dot(dir, toLamp), -1.0, 1.0));
  if (disc > 0.0) {
    // a cold moon with a little terrain on it
    float edge = smoothstep(disc, disc * 0.965, away);
    vec2 q = (dir - toLamp).xy / disc;
    float ground = 0.72 + 0.28 * sin(q.x * 4.0 + sin(q.y * 5.0) * 1.4) * sin(q.y * 3.4 + sin(q.x * 3.0));
    c += lampColor * edge * ground * (0.55 + 0.4 * q.y) * 0.62;
    c += lampColor * 0.07 * exp(-max(away - disc, 0.0) * 11.0);
  }
  vec3 cell = floor(dir * 170.0), at = fract(dir * 170.0) - 0.5;
  float pick = fract(sin(dot(cell, vec3(12.9, 78.2, 37.7))) * 43758.5);
  c += vec3(0.7, 0.85, 1.2) * stars * step(0.9965, pick) * smoothstep(0.34, 0.0, length(at)) * (0.6 + 0.5 * sin(time + pick * 900.0)) * smoothstep(-0.02, 0.2, dir.y + 0.6 * step(0.9, stars)) * step(disc, away) * 1.8;
  if (meteor > 0.0 && meteor < 1.0) {
    // now and then, when nothing else moves, a star falls
    vec2 screen = vec2(uv.x * lens.x / lens.y, uv.y), head = vec2(mix(0.95, 0.2, meteor) * lens.x / lens.y, mix(1.02, 0.62, meteor)), along = normalize(vec2(-0.75 * lens.x / lens.y, -0.4));
    float behind = dot(head - screen, along), beside = abs(dot(head - screen, vec2(-along.y, along.x)));
    c += vec3(0.8, 1.0, 1.5) * step(0.0, behind) * exp(-behind * 9.0) * smoothstep(0.0032, 0.0, beside) * sin(meteor * 3.1416) * 2.2;
  }
  color = shown(c, 1.0);
}`;

/** the clouds: how thick, and how much light their upper edge catches */
export const cloudFragment = `${HEAD}
in vec2 uv;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float brush(vec2 p) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 5; i++) { v += noise(p) * a; p = mat2(1.7, 1.1, -1.1, 1.7) * p + 3.7; a *= 0.5; }
  return v;
}
void main() {
  vec2 q = vec2((uv.x - 0.5) / 0.36 * 2.6, uv.y * 7.0);
  float drift = brush(q * 0.6);
  q += vec2(drift * 2.4, drift);
  float body = brush(q), streak = 0.75 + 0.5 * noise(vec2(q.x * 5.0 + q.y * 9.0, q.y * 46.0 - q.x * 12.0));
  float cover = smoothstep(0.42, 0.86, body) * smoothstep(-0.02, 0.16, uv.y);
  color = vec4(cover * streak * 0.8, clamp((body - brush(q + vec2(0.0, 0.3))) * 3.0 + 0.45, 0.0, 1.0), 0.0, 1.0);
}`;

export const floorVertex = `${HEAD}
uniform mat4 view;
uniform vec3 eye;
out vec3 vAt;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vAt = vec3(eye.x + q.x * 90.0, 0.0, eye.z + q.y * 90.0);
  gl_Position = view * vec4(vAt, 1.0);
}`;

/** black stone, slightly wet, with the mirrored scene showing in it */
export const floorFragment = `${HEAD}${AIR}${LIGHT}
in vec3 vAt;
uniform float water, time;
uniform vec3 going;
uniform sampler2D mirrored;
out vec4 color;
void main() {
  if (closed()) { color = shown(vec3(0.0), 1.0); return; }
  vec3 toEye = eye - vAt;
  float dist = length(toEye);
  vec3 v = toEye / dist;
  vec2 q = vAt.xz;
  vec3 n = normalize(vec3(sin(q.x * 2.1 + sin(q.y * 1.7) * 2.0) * 0.012, 1.0, sin(q.y * 2.6 + sin(q.x * 1.3) * 2.0) * 0.02));
  // open water: small waves that break the lamp into a path of moving glints
  vec2 w = q * vec2(3.1, 6.4) + vec2(sin(q.y * 1.3 + time * 0.3), sin(q.x * 0.9 - time * 0.25)) * 1.6;
  vec2 slope = vec2(sin(w.x * 1.7 + w.y * 0.6 + time) + 0.7 * sin(w.x * 4.1 - w.y * 1.9 - time * 1.4), sin(w.y + time * 0.8) + 0.8 * sin(w.y * 2.7 + w.x * 1.3 - time * 1.1) + 0.5 * sin(w.y * 6.1 - w.x * 2.2 + time * 1.7));
  // flatter toward the horizon, where waves would only be noise
  // and flatter while the opening flies over it, or the moon would flicker on them
  float rough = water * (1.0 - 0.85 * smoothstep(0.5, 5.0, length(going)));
  n = normalize(n + rough * vec3(slope.x * 0.018, 0.0, slope.y * 0.03) * (0.35 + 0.65 * exp(-dist * 0.05)));
  vec3 r = reflect(-v, n);
  float sun = lit(vAt, vec3(0, 1, 0)) * beam(vAt);
  vec2 slab = abs(fract(q / 2.4) - 0.5);
  float seam = smoothstep(0.492, 0.5, max(slab.x, slab.y)) * exp(-dist * 0.06) * (1.0 - water);
  vec3 c = vec3(0.02, 0.023, 0.03) * keyColor * keyDir.y * sun * (1.0 - seam * 0.7);
  c += lampColor * pow(max(dot(r, normalize(lampAt - vAt)), 0.0), mix(40.0, 70.0, water)) * mix(0.5, 0.62, water);
  c = mix(haze(-v), c, exp(-dist * density * 2.2));
  color = vec4(mix(texture(mirrored, gl_FragCoord.xy / vec2(wide, high)).rgb, shown(c, 1.0).rgb, 0.6), 1.0);
}`;

/** painted scenery: flat cut-outs that sway, catch the lamp and fade into the haze */
export const cutVertex = `${HEAD}
layout(location=0) in vec2 corner;
layout(location=1) in vec4 iAt;     // foot of the picture, sway
layout(location=2) in vec4 iSize;   // width, height, drift, tone
layout(location=3) in vec4 iFrom;   // place on the sheet
uniform mat4 view;
uniform float mirror, time;
out vec2 vUv;
out vec3 vAt;
flat out float vTone;
void main() {
  vec2 c = corner;
  vec3 at = iAt.xyz + vec3((c.x - 0.5) * iSize.x, c.y * iSize.y, 0.0);
  at.x += sin(time * 0.9 + iAt.x * 1.7 + iAt.z) * iAt.w * c.y * c.y;
  if (iSize.z != 0.0) {
    // birds and boats travel, and come round again
    float span = 34.0;
    at.x += mod(time * iSize.z + iAt.x + span, span * 2.0) - span - iAt.x;
    at.y += sin(time * 0.8 + iAt.z) * 0.12;
  }
  vUv = iFrom.xy + vec2(c.x, 1.0 - c.y) * iFrom.zw;
  vAt = at;
  vTone = iSize.w;
  if (mirror > 0.5) at.y = -at.y;
  gl_Position = view * vec4(at, 1.0);
}`;
export const cutFragment = `${HEAD}${AIR}
in vec2 vUv;
in vec3 vAt;
flat in float vTone;
uniform sampler2D sheet;
uniform vec3 glowColor;
uniform float mirror;
out vec4 color;
void main() {
  vec4 t = texture(sheet, vUv);
  // the edge is as sharp as a pixel; multisampling smooths it
  float edge = clamp((t.a - 0.5) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0);
  if (edge < 0.05) discard;
  vec3 paint = t.rgb / max(t.a, 0.01), dir = vAt - (mirror > 0.5 ? vec3(eye.x, -eye.y, eye.z) : eye);
  float dist = length(dir), light = paint.g;
  dir /= dist;
  vec3 c = light * light * (fogColor * 7.0 + lampColor * 0.34) * vTone;
  c += lampColor * light * pow(max(dot(dir, normalize(lampAt - vAt)), 0.0), 5.0) * 0.16;
  float lantern = smoothstep(0.93, 0.98, light);
  c = mix(c, glowColor * 2.6, lantern);
  c = mix(haze(dir), c, exp(-dist * density * (1.0 - lantern * 0.6)));
  if (mirror > 0.5) c *= 0.6;
  color = shown(c, edge);
}`;

/** a slightly curved screen in the gallery, lit from within */
export const screenPlateVertex = `${HEAD}
uniform mat4 view;
uniform vec3 place;     // centre
uniform vec2 size;
uniform float mirror;
out vec2 vUv;
out vec3 vAt;
void main() {
  float k = float(gl_VertexID >> 1) / 24.0, side = float(gl_VertexID & 1), bend = k * 2.0 - 1.0;
  vec3 at = place + vec3(bend * size.x * 0.5, (side - 0.5) * size.y, bend * bend * 0.55);
  vUv = vec2(k, 1.0 - side);
  vAt = at;
  if (mirror > 0.5) at.y = -at.y;
  gl_Position = view * vec4(at, 1.0);
}`;
export const screenPlateFragment = `${HEAD}${AIR}
in vec2 vUv;
in vec3 vAt;
uniform sampler2D picture;
uniform vec4 crop;
uniform float mirror, power;
out vec4 color;
void main() {
  if (mirror > 0.5 && vAt.y < 0.0) discard;
  float dist = distance(vAt, mirror > 0.5 ? vec3(eye.x, -eye.y, eye.z) : eye);
  vec3 c = texture(picture, crop.xy + vUv * crop.zw).rgb;
  c = pow(c, vec3(1.6)) * 1.15 * power;
  vec2 e = min(vUv, 1.0 - vUv);
  c *= smoothstep(0.0, 0.012, e.x) * smoothstep(0.0, 0.018, e.y);
  c = mix(haze(normalize(vAt - eye)), c, exp(-dist * density * 0.5));
  if (mirror > 0.5) c *= 0.5;
  color = shown(c, 1.0);
}`;
