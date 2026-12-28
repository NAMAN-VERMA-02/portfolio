// A dark hall with five lit windows, drawn in one flat pass without a 3D library: the room is four planes and an end wall,
// so every ray is a handful of divisions. Behind each window a still life (see tools/still) hangs in front of its own wall, which is
// why the two move against each other as you walk past. The floor is polished and shows it all again.
export const STOPS = 5; // four windows along the sides, my portrait at the end
const HALF = [2.75, 1.72], W = 3.6, H = 5.2, MID = 2.12, GAP = 8.6, NEAR = 0.45, DEEP = 1.5;
const zOf = (i) => -(6 + GAP * i);
const END = zOf(4) - 1.5;
const LAYERS = 9; // true 0-3, said 4-7, portrait 8

const vert = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const frag = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uPic, uBack, uMask;
uniform vec2 uRes;
uniform vec3 uEye, uAv[${STOPS}];
uniform mat3 uCam;
uniform float uLens, uOn[${STOPS}], uTime;
out vec4 frag;
const vec2 HALF = vec2(${HALF.map((v) => v.toFixed(3)).join(', ')});
const float W = ${W.toFixed(2)}, H = ${H.toFixed(2)}, MID = ${MID.toFixed(2)}, END = ${END.toFixed(2)}, NEAR = ${NEAR.toFixed(2)}, DEEP = ${DEEP.toFixed(2)};
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

vec3 centre(int i){ return i == 4 ? vec3(0., MID, END) : vec3(i % 2 == 0 ? -W : W, MID, -(6. + ${GAP.toFixed(2)} * float(i))); }
vec3 facing(int i){ return i == 4 ? vec3(0, 0, 1) : vec3(i % 2 == 0 ? 1. : -1., 0, 0); }
vec3 along(int i){ return i == 4 ? vec3(1, 0, 0) : vec3(0, 0, i % 2 == 0 ? -1. : 1.); } // to the right, seen from inside the hall

// picture n as two sheets: the thing itself a little way in, and its wall further back
vec3 pair(int n, vec2 q, vec2 dir, float lod){
  vec2 one = .5 + (q - .5 + dir * NEAR / (2. * HALF)) * .94, two = .5 + (q - .5 + dir * DEEP / (2. * HALF)) * .90, over = max(abs(two - .5) - .5, 0.);
  one = clamp(one, .008, .992); // a cable that leaves the picture goes on to the edge of the window
  vec3 a = textureLod(uPic, vec3(one, float(n)), lod).rgb, b = textureLod(uBack, vec3(clamp(two, .025, .975), float(n)), max(0., lod - 1.)).rgb;
  float m = textureLod(uMask, vec3(one, float(n)), lod).r;
  return mix(b * b * exp(-2.4 * (over.x + over.y)), a * a, smoothstep(.35, .85, m)); // past the edge of the set it falls off into shade
}
vec3 into(int i, vec2 q, vec3 d, float lod){
  vec2 dir = vec2(dot(d, along(i)), d.y) / max(.16, -dot(d, facing(i))); // sideways steps for one step in
  if (i == 4) return pair(8, q, dir, lod);
  float r = length((q - vec2(.70, .5)) * vec2(1.6, 1.)), edge = uOn[i] * 1.5;
  vec3 c = r < edge ? pair(i, q, dir, lod) : pair(i + 4, q, dir, lod) * .8;
  return c * (1. - .9 * smoothstep(.022, .012, abs(r - edge)) * step(.001, uOn[i]) * step(uOn[i], .98)); // the rim of the lens, on its way out
}

// light the windows throw on a surface
vec3 spill(vec3 p, vec3 n){
  vec3 sum = vec3(.004, .0044, .006);
  for (int i = 0; i < ${STOPS}; i++) {
    vec3 to = centre(i) + facing(i) * .05 - p; float r2 = dot(to, to); to /= sqrt(r2);
    // wide lights: nothing goes hard to zero at the horizon
    sum += uAv[i] * max(0., (dot(n, to) + .22) / 1.22) * max(0., (dot(-to, facing(i)) + .16) / 1.16) * 30. / (r2 + 7.);
  }
  return sum;
}

// what a ray meets on the walls, the ceiling and the end; the floor is handled by whoever asks
vec3 walls(vec3 o, vec3 d, float blur, out float t, out bool lit){
  float tx = d.x > 0. ? (W - o.x) / d.x : d.x < 0. ? (-W - o.x) / d.x : 1e5;
  float ty = d.y > 0. ? (H - o.y) / d.y : 1e5, tz = d.z < 0. ? (END - o.z) / d.z : (9. - o.z) / max(d.z, 1e-5);
  t = min(tx, min(ty, tz)); lit = false;
  vec3 p = o + d * t, n = vec3(0., 0., d.z < 0. ? 1. : -1.);
  if (tx <= min(ty, tz)) n = vec3(d.x < 0. ? 1. : -1., 0., 0.); else if (ty <= tz) n = vec3(0., -1., 0.);
  float rim = 1., edge = 0.; int hit = 0; bool open = false; vec2 at = vec2(0.);
  for (int i = 0; i < ${STOPS}; i++) {
    vec3 r = p - centre(i); vec2 q = vec2(dot(r, along(i)), r.y) / HALF, e = (abs(q) - 1.) * HALF;
    float gap = max(e.x, e.y) + 100. * step(dot(n, facing(i)), .5);
    if (gap < 0.) { hit = i; open = true; at = q * .5 + .5; edge = gap; }
    rim = min(rim, smoothstep(.0, .06, gap));
  }
  if (open) {
    lit = true;
    return into(hit, at, d, blur + log2(max(1., t * uLens * 1.1)) * .5) * mix(.35, 1., smoothstep(0., -.10, edge)); // the reveal is in shadow
  }
  vec2 g = abs(n.y) > .5 ? p.xz : vec2(p.z + p.x, p.y);
  float grain = noise(g * 2.3) * .4 + noise(g * 9.) * .3 + noise(g * 41.) * .3;
  return spill(p, n) * (.30 + .07 * grain) * (.2 + .8 * rim);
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
  for (int i = 0; i < ${STOPS}; i++) {
    vec3 to = centre(i) + facing(i) * 1.1 - o; float s = clamp(dot(to, d), 0., t); vec3 g = o + d * s - (centre(i) + facing(i) * 1.1);
    c += uAv[i] * .052 * exp(-dot(g, g) * .16);
  }
  c *= exp(-t * .008);
  c = c * 1.12; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14) * 1.18, 0., 1.);
  c = sqrt(c);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .016; // grain, so the dark has no bands
  frag = vec4(c, 1.);
}`;

const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

// where the visitor stands at each stop, and which way they look: [x, z, yaw, pitch]
const places = Array.from({ length: STOPS }, (_, i) => {
  if (i === 4) return [0, END + 6.1, 0, 0.0];
  const side = i % 2 ? 1 : -1, x = -side * 1.75, z = zOf(i) + 3.5;
  return [x, z, -Math.atan2(side * W - x, 3.5) * 0.94, 0.0];
});
// p from 0 to 1 through the hall: rest at every stop, walk in between
export function walk(p) {
  const s = clamp(p) * (STOPS - 0.5), i = Math.min(STOPS - 1, Math.floor(s)), f = s - i, from = places[i], to = places[Math.min(STOPS - 1, i + 1)];
  const k = ease(clamp((f - 0.42) / 0.58)), drift = (Math.min(f, 0.42) / 0.42 - 0.5) * 0.7 * (1 - k);
  const at = from.map((v, n) => mix(v, to[n], k));
  at[1] -= i < 4 ? drift : 0;
  return { at, stop: k > 0.5 ? Math.min(STOPS - 1, i + 1) : i, walking: k > 0.06 && k < 0.94, sway: Math.sin(k * Math.PI * 4) * 0.028 * Math.sin(k * Math.PI) };
}

export class GalleryScene {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL2');
    this.gl = gl;
    this.canvas = canvas;
    this.q = 1;
    this.on = new Float32Array(STOPS);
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
  async load(path = '/still/gallery') {
    const { gl, p } = this, breathe = () => new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
    const images = await Promise.all(['', '-back', '-mask'].map(async (n) => createImageBitmap(await (await fetch(`${path}${n}.webp`)).blob())));
    const later = gl.getExtension('KHR_parallel_shader_compile');
    while (later && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await breathe();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    gl.useProgram(p);
    this.u = Object.fromEntries(['uPic', 'uBack', 'uMask', 'uRes', 'uEye', 'uAv', 'uCam', 'uLens', 'uOn', 'uTime'].map((n) => [n, gl.getUniformLocation(p, n)]));
    ['uPic', 'uBack', 'uMask'].forEach((n, unit) => gl.uniform1i(this.u[n], unit));

    const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    this.av = [];
    for (const [unit, image] of images.entries()) {
      const w = image.width, h = image.height / LAYERS;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(w)) + 1, gl.RGBA8, w, h, LAYERS);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
      for (let i = 0; i < LAYERS; i++) {
        // cut and flipped here, off the main thread, because an ImageBitmap ignores UNPACK_FLIP_Y
        const tile = await createImageBitmap(image, 0, i * h, w, h, { imageOrientation: 'flipY' });
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, tile);
        if (!unit) { dot.drawImage(tile, 0, 0, 1, 1); this.av.push([...dot.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => (v / 255) ** 2)); }
        tile.close();
        await breathe();
      }
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      image.close();
      await breathe();
    }
    // the driver finishes its own work on the first picture, so that one is tiny
    this.canvas.width = this.canvas.height = 2;
    this.render({ at: places[0], sway: 0, px: 0, py: 0, t: 0 });
    await breathe();
  }

  resize(w, h) {
    const k = Math.min(devicePixelRatio, 1.25, Math.sqrt(1.5e6 / Math.max(1, w * h))) * this.q;
    this.canvas.width = Math.max(1, Math.round(w * k));
    this.canvas.height = Math.max(1, Math.round(h * k));
  }

  // px, py from -1 to 1: where the visitor's head is
  render({ at: [x, z, yaw, pitch], sway, px, py, t }) {
    const { gl, u, canvas: { width: w, height: h } } = this, a = w / h;
    const ya = yaw - px * 0.16, pi = pitch - py * 0.07 + 0.02, cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pi), sp = Math.sin(pi);
    // columns: right, up, back
    gl.uniformMatrix3fv(u.uCam, false, [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]);
    gl.uniform3f(u.uEye, x + cy * px * 0.42, 1.78 + sway - py * 0.12, z - sy * px * 0.42);
    gl.uniform1f(u.uLens, a > 1 ? 0.56 : Math.min(1.15, 0.74 / a)); // half the height of the view at distance one
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uTime, t);
    gl.uniform1fv(u.uOn, this.on);
    gl.uniform3fv(u.uAv, Array.from({ length: STOPS }, (_, i) => (i === 4 ? this.av[8] : this.av[i].map((v, n) => mix(this.av[i + 4][n] * 0.55, v, this.on[i])))).flat());
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
