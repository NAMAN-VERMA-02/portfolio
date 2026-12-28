// A dark hall, drawn in one flat pass without a 3D library: the room is four planes and an end wall, so every ray is a handful
// of divisions. Six lit windows: behind each a still life (see tools/still) hangs in front of its own wall, which is why the two
// move against each other as you walk past. After the fifth comes a wall of nine framed pictures under one moving lamp, and at the
// end hangs my portrait. The floor is polished and shows it all again.
import { DEEP, END, FIRST, H, HALF, HALFPIC, MID, NEAR, PIC, PICTURES, ROWS, STEP, W, WINDOWS, hung, lensFor, walk, zOf } from './walk.js';

const v3 = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(', ')})`, list = (f) => `vec3[${WINDOWS}](${Array.from({ length: WINDOWS }, (_, i) => v3(f(i))).join(', ')})`;

const vert = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const frag = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uPic, uBack, uMask, uFrames;
uniform vec2 uRes;
uniform vec3 uEye, uLamp, uAv[${WINDOWS}]; // uLamp: along the wall, up, how bright
uniform mat3 uCam;
uniform float uLens, uOn[${WINDOWS}], uTime;
out vec4 frag;
const vec2 HALF = vec2(${HALF.map((v) => v.toFixed(3)).join(', ')}), HALFPIC = vec2(${HALFPIC.map((v) => v.toFixed(3)).join(', ')});
// where each window is, which way it faces, and which way is right, seen from inside the hall
const vec3 AT[${WINDOWS}] = ${list((i) => (i === 5 ? [0, MID, END] : [i % 2 ? W : -W, MID, zOf(i)]))};
const vec3 FACE[${WINDOWS}] = ${list((i) => (i === 5 ? [0, 0, 1] : [i % 2 ? -1 : 1, 0, 0]))};
const vec3 RIGHT[${WINDOWS}] = ${list((i) => (i === 5 ? [1, 0, 0] : [0, 0, i % 2 ? 1 : -1]))};
const float W = ${W.toFixed(2)}, H = ${H.toFixed(2)}, MID = ${MID.toFixed(2)}, END = ${END.toFixed(2)}, NEAR = ${NEAR.toFixed(2)}, DEEP = ${DEEP.toFixed(2)};
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

// picture n as two sheets: the thing itself a little way in, and its wall further back
vec3 pair(int n, vec2 q, vec2 dir, float lod){
  vec2 one = .5 + (q - .5 + dir * NEAR / (2. * HALF)) * .94, two = .5 + (q - .5 + dir * DEEP / (2. * HALF)) * .90, over = max(abs(two - .5) - .5, 0.);
  one = clamp(one, .008, .992); // a cable that leaves the picture goes on to the edge of the window
  vec3 a = textureLod(uPic, vec3(one, float(n)), lod).rgb, b = textureLod(uBack, vec3(clamp(two, .025, .975), float(n)), max(0., lod - 1.)).rgb;
  float m = textureLod(uMask, vec3(one, float(n)), lod).r;
  return mix(b * b * exp(-2.4 * (over.x + over.y)), a * a, smoothstep(.35, .85, m)); // past the edge of the set it falls off into shade
}
vec3 into(int i, vec2 q, vec3 d, float lod){
  vec2 dir = vec2(dot(d, RIGHT[i]), d.y) / max(.16, -dot(d, FACE[i])); // sideways steps for one step in
  float r = length((q - mix(vec2(.70, .5), vec2(.5, .62), step(4.5, float(i)))) * vec2(1.6, 1.)), edge = uOn[i] * 1.5;
  float real = step(r, edge); // inside the lens the true picture, outside the claimed one, which is a little dimmer
  vec3 c = pair(i + int((1. - real) * ${WINDOWS}.), q, dir, lod) * mix(mix(.8, .6, step(4.5, float(i))), 1., real);
  return c * (1. - .9 * smoothstep(.022, .012, abs(r - edge)) * step(.001, uOn[i]) * step(uOn[i], .98)); // the rim of the lens, on its way out
}

// light the windows throw on a surface
vec3 spill(vec3 p, vec3 n){
  vec3 sum = vec3(.004, .0044, .006);
  for (int i = 0; i < ${WINDOWS}; i++) {
    vec3 to = AT[i] + FACE[i] * .05 - p; float r2 = dot(to, to); to /= sqrt(r2);
    // wide lights: nothing goes hard to zero at the horizon
    sum += uAv[i] * max(0., (dot(n, to) + .22) / 1.22) * max(0., (dot(-to, FACE[i]) + .16) / 1.16) * 30. / (r2 + 7.);
  }
  return sum;
}

// the wall of pictures: the one nearest to p, in its frame, and the pool of light from the lamp
vec3 hang(vec3 p, vec3 wall, float t, float blur){
  vec2 l = vec2(p.z - uLamp.x, p.y - uLamp.y - .2); float pool = uLamp.z * exp(-dot(l * l, vec2(.52, .46)));
  float up = step(${((ROWS[0] + ROWS[1]) / 2).toFixed(3)}, p.y), s = (${FIRST.toFixed(3)} - p.z) / ${STEP.toFixed(3)};
  float k = clamp(floor((s + up) * .5) * 2. + 1. - up, 1. - up, 7. + up);
  vec2 r = vec2((s - k) * ${STEP.toFixed(3)}, p.y - mix(${ROWS[0].toFixed(3)}, ${ROWS[1].toFixed(3)}, up)), e = abs(r) - HALFPIC; float gap = max(e.x, e.y);
  vec3 warm = vec3(1., .90, .76) * pool;
  if (gap < 0.) {
    vec3 c = textureLod(uFrames, vec3(r / HALFPIC * .5 + .5, k), max(0., blur + log2(533. * t * uLens / uRes.y) - .4)).rgb;
    return c * c * (.13 * min(1., uLamp.z) + 1.05 * pool) * mix(.45, 1., smoothstep(0., -.03, gap)); // the frame's own shade
  }
  if (gap < .06) return (wall * .3 + warm * .22) * (.35 + .65 * smoothstep(.06, .045, gap));
  vec2 o = max(abs(r - vec2(0., -.07)) - HALFPIC, 0.);
  return (wall + warm * .20) * (1. - .75 * exp(-length(o) * 9.));
}

// what a ray meets on the walls, the ceiling and the end; the floor is handled by whoever asks
vec3 walls(vec3 o, vec3 d, float blur, out float t, out bool lit){
  float tx = d.x > 0. ? (W - o.x) / d.x : d.x < 0. ? (-W - o.x) / d.x : 1e5;
  float ty = d.y > 0. ? (H - o.y) / d.y : 1e5, tz = d.z < 0. ? (END - o.z) / d.z : (9. - o.z) / max(d.z, 1e-5);
  t = min(tx, min(ty, tz)); lit = false;
  vec3 p = o + d * t, n = vec3(0., 0., d.z < 0. ? 1. : -1.);
  if (tx <= min(ty, tz)) n = vec3(d.x < 0. ? 1. : -1., 0., 0.); else if (ty <= tz) n = vec3(0., -1., 0.);
  float rim = 1., edge = 0.; int hit = 0; bool open = false; vec2 at = vec2(0.);
  for (int i = 0; i < ${WINDOWS}; i++) {
    vec3 r = p - AT[i]; vec2 q = vec2(dot(r, RIGHT[i]), r.y) / HALF, e = (abs(q) - 1.) * HALF;
    float gap = max(e.x, e.y) + 100. * step(dot(n, FACE[i]), .5);
    if (gap < 0.) { hit = i; open = true; at = q * .5 + .5; edge = gap; }
    rim = min(rim, smoothstep(.0, .06, gap));
  }
  if (open) {
    lit = true;
    return into(hit, at, d, blur + log2(max(1., t * uLens * 1.1)) * .5) * mix(.35, 1., smoothstep(0., -.10, edge)); // the reveal is in shadow
  }
  vec2 g = abs(n.y) > .5 ? p.xz : vec2(p.z + p.x, p.y);
  float grain = noise(g * 2.3) * .4 + noise(g * 9.) * .3 + noise(g * 41.) * .3;
  vec3 wall = spill(p, n) * (.30 + .07 * grain) * (.2 + .8 * rim);
  if (n.x > .5 && uLamp.z > 0. && p.z < ${(FIRST + 7).toFixed(3)}) return hang(p, wall, t, blur);
  return wall;
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / uRes.y;
  vec3 o = uEye, d = normalize(uCam * vec3(uv * uLens, -1.)), c; float t, tf = d.y < 0. ? -o.y / d.y : 1e5; bool lit;
  c = walls(o, d, 0., t, lit);
  if (tf < t) {
    t = tf; vec3 p = o + d * tf, n = vec3(0, 1, 0);
    // polished concrete: a soft mirror with faint waves and worn patches
    float worn = noise(p.xz * .9) * .6 + noise(p.xz * 3.7) * .4, fine = noise(p.xz * 38.);
    n = normalize(vec3((noise(p.xz * 1.7) - .5) * .016 + (fine - .5) * .010, 1., (noise(p.xz * 1.7 + 30.) - .5) * .016));
    vec3 r = reflect(d, n); float t2; bool l2;
    r = normalize(r + vec3(hash(gl_FragCoord.xy + 3.) - .5, hash(gl_FragCoord.xy + 7.) - .5, 0.) * .012); r.y = abs(r.y);
    vec3 m = walls(p + vec3(0, .002, 0), r, 1.6 + 1.8 * worn, t2, l2);
    float f = .20 + .66 * pow(1. - max(0., -d.y), 3.);
    c = spill(p, vec3(0, 1, 0)) * (.10 + .05 * fine) * (.7 + .5 * worn) + m * f * (.55 + .45 * worn) * exp(-t2 * .035);
  }
  // haze in front of the windows
  for (int i = 0; i < ${WINDOWS}; i++) {
    vec3 to = AT[i] + FACE[i] * 1.1 - o; float s = clamp(dot(to, d), 0., t); vec3 g = o + d * s - (AT[i] + FACE[i] * 1.1);
    c += uAv[i] * .052 * exp(-dot(g, g) * .16);
  }
  c *= exp(-t * .008);
  c = c * 1.12; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14) * 1.18, 0., 1.);
  c = sqrt(c);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .016; // grain, so the dark has no bands
  frag = vec4(c, 1.);
}`;

const mix = (a, b, t) => a + (b - a) * t;

const PAINTED = 46; // seams on the plate in public/still/gallery.webp

// The plate in front of its wall, as tools/still/finish.py makes it. Returns the picture, the wall alone and the outline.
function hangPlate(plate, light, dark, grey) {
  const make = () => { const c = document.createElement('canvas'); [c.width, c.height] = PIC; return [c, c.getContext('2d')]; };
  const [pic, p] = make(), [back, b] = make(), [mask, m] = make(), [x, y, s] = [352, 50, 540], glow = b.createRadialGradient(560, 270, 0, 560, 270, 600);
  glow.addColorStop(0, light);
  glow.addColorStop(1, dark);
  b.fillStyle = glow;
  b.fillRect(0, 0, ...PIC);
  Object.assign(b, { shadowColor: grey ? 'rgba(0, 0, 0, .5)' : 'rgba(0, 0, 0, .8)', shadowBlur: 48, shadowOffsetX: 3046, shadowOffsetY: 60 });
  b.drawImage(plate, x - 3000, y, s, s); // only its shadow falls on the wall: the plate itself is far outside
  m.drawImage(plate, x, y, s, s);
  if (grey) { // by hand: canvas filters are missing in Safari
    const d = m.getImageData(0, 0, ...PIC), a = d.data;
    for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114;
    m.putImageData(d, 0, 0);
  }
  p.drawImage(back, 0, 0);
  p.drawImage(mask, 0, 0);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = '#fff';
  m.fillRect(0, 0, ...PIC);
  m.globalCompositeOperation = 'destination-over';
  m.fillStyle = '#000';
  m.fillRect(0, 0, ...PIC);
  return [pic, back, mask];
}

export class GalleryScene {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL2');
    this.gl = gl;
    this.canvas = canvas;
    this.q = 1;
    this.on = new Float32Array(WINDOWS);
    this.on[5] = 1;
    this.av = Array.from({ length: WINDOWS * 2 }, () => [0, 0, 0]);
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    this.p = p;
  }

  // Everything slow happens in small steps with a pause in between, so the page never stops scrolling while this gets ready.
  async load(path = '/still') {
    const { gl, p } = this, breathe = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
    // lets the graphics card finish what it was given. Asking anything of it before that would hold up the whole page
    const settle = async () => {
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      do await breathe(); while (!gl.isContextLost() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED);
      gl.deleteSync(f);
    };
    const get = async (n) => createImageBitmap(await (await fetch(n)).blob());
    const images = await Promise.all(['gallery', 'gallery-back', 'gallery-mask', 'frames'].map((n) => get(`${path}/${n}.webp`)));
    const later = gl.getExtension('KHR_parallel_shader_compile');
    while (later && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await breathe();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    gl.useProgram(p);
    const samplers = ['uPic', 'uBack', 'uMask', 'uFrames'];
    this.u = Object.fromEntries([...samplers, 'uRes', 'uEye', 'uAv', 'uCam', 'uLens', 'uOn', 'uTime', 'uLamp'].map((n) => [n, gl.getUniformLocation(p, n)]));
    samplers.forEach((n, unit) => gl.uniform1i(this.u[n], unit));

    this.dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    for (const [unit, image] of images.entries()) {
      const n = unit < 3 ? WINDOWS * 2 : PICTURES, w = image.width, h = image.height / n;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(w)) + 1, gl.RGBA8, w, h, n);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
      for (let i = 0; i < n; i++) await this.put(unit, i, image, i * h, h, breathe);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      image.close();
      await settle();
    }
    // the driver finishes its own work on the first picture, so that one is tiny
    this.canvas.width = this.canvas.height = 2;
    this.render({ ...walk(0), px: 0, py: 0, t: 0, lampAt: hung(0) });
    await settle();
  }

  // one picture into one layer, cut and flipped off the main thread, because an ImageBitmap ignores UNPACK_FLIP_Y
  async put(unit, layer, image, y, h, breathe, size) {
    const { gl, dot } = this, tile = await createImageBitmap(image, 0, y, image.width, h, { imageOrientation: 'flipY', ...size });
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, tile.width, tile.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, tile);
    if (!unit) { dot.drawImage(tile, 0, 0, 1, 1); this.av[layer] = [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => (v / 255) ** 2); }
    tile.close();
    await breathe();
  }

  // The plate in the files has a seam for each pull request known when it was made. If GitHub counts another number by now,
  // it is painted again, for exactly that many.
  async mend(count) {
    if (count === PAINTED) return;
    const { gl } = this, breathe = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
    const [gold, bare] = await (await import('./plate.js')).plates(count);
    for (const [layer, set] of [[4, [gold, '#dea03a', '#7d4a0c', false]], [4 + WINDOWS, [bare, '#d8d8d5', '#a9a9a6', true]]]) {
      if (gl.isContextLost()) return;
      const parts = hangPlate(...set);
      await breathe();
      for (const [unit, c] of parts.entries()) {
        await this.put(unit, layer, c, 0, PIC[1], breathe, unit === 1 ? { resizeWidth: PIC[0] / 2, resizeHeight: PIC[1] / 2 } : {});
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        await breathe();
      }
    }
  }

  resize(w, h) {
    const k = Math.min(devicePixelRatio, 1.25, Math.sqrt(1.5e6 / Math.max(1, w * h))) * this.q;
    this.canvas.width = Math.max(1, Math.round(w * k));
    this.canvas.height = Math.max(1, Math.round(h * k));
  }

  // px, py from -1 to 1: where the visitor's head is; it keeps still at the very end. lampAt: which spot on the wall is lit.
  render({ at: [x, z, yaw, pitch, height], sway, still, lamp, end, lampAt, px, py, t }) {
    const { gl, u, canvas: { width: w, height: h } } = this, free = 1 - still;
    const ya = yaw - px * free * 0.16, pi = pitch - py * free * 0.07 + 0.02, cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pi), sp = Math.sin(pi);
    const cam = [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp], eye = [x + cy * px * free * 0.42, height + sway - py * free * 0.12, z - sy * px * free * 0.42], lens = lensFor(w / h); // columns: right, up, back
    this.on[5] = end;
    gl.uniformMatrix3fv(u.uCam, false, cam);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform1f(u.uLens, lens);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uTime, t);
    gl.uniform3f(u.uLamp, ...lampAt, lamp);
    gl.uniform1fv(u.uOn, this.on);
    gl.uniform3fv(u.uAv, Array.from({ length: WINDOWS }, (_, i) => this.av[i].map((v, n) => mix(this.av[i + WINDOWS][n] * 0.55, v, this.on[i]))).flat());
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.view = { cam, eye, lens };
  }

  // The same view for the page: puts an element whose units are hundredths of a metre flat on the wall of pictures,
  // with its left top corner at the ceiling above the first of them. So the names and links under the pictures are real text.
  onWall(w, h) {
    const { cam, eye, lens } = this.view, f = h / 2 / lens;
    const see = (v, k) => { const [a, b, c] = [0, 3, 6].map((n) => (cam[n] * v[0] + cam[n + 1] * v[1] + cam[n + 2] * v[2]) * k); return [(w / 2) * -c + a * f, (h / 2) * -c - b * f, 0, -c]; };
    const o = see([-W - eye[0], H - eye[1], hung(0)[0] + HALFPIC[0] - eye[2]], 1);
    return `matrix3d(${[...see([0, 0, -1], 0.01), ...see([0, -1, 0], 0.01), 0, 0, 1, 0, ...o].map((v) => +v.toFixed(6)).join(',')})`;
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
