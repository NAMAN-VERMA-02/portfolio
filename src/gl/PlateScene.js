import { palette } from './palette.js';

// A plate that broke and was mended with gold, the way kintsugi does it: one seam for every fix that was merged.
// Drawn in one flat pass. Every pixel asks which piece it lies on, how far the nearest seam is, and how the light falls there.
export const MOST = 24; // seams the shader has room for
export const HEART = [-0.17, 0.12]; // where the blow landed, with the plate reaching from -1 to 1

// how far each seam strays from an even spacing; the page needs it too, to know which one is pointed at
const TURN = Float32Array.from({ length: MOST }, (_, i) => 0.42 * ((i * 0.618034 + 0.35) % 1) - 0.21);
export function seamAt(x, y, count) {
  const a = Math.atan2(y - HEART[1], x - HEART[0]), all = Array.from({ length: Math.min(count, MOST) }, (_, i) => Math.abs(Math.atan2(Math.sin(a - ((i + TURN[i]) * Math.PI * 2) / count - 0.4), Math.cos(a - ((i + TURN[i]) * Math.PI * 2) / count - 0.4))));
  return all.indexOf(Math.min(...all));
}

const vert = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const frag = `#version 300 es
precision highp float;
uniform vec2 uRes, uLamp;
uniform float uTime, uGap, uLight, uHot;
uniform float uFill[${MOST}], uTurn[${MOST}];
uniform int uCount;
out vec4 frag;
${palette}
const float TAU = 6.2831853, R = .93;
const vec2 HEART = vec2(${HEART.map((v) => v.toFixed(3)).join(', ')});
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float n1(float x, float seed){ float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(h1(i + seed * 17.3), h1(i + 1. + seed * 17.3), f); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = i.x + i.y * 57.; return mix(mix(h1(a), h1(a + 1.), f.x), mix(h1(a + 57.), h1(a + 58.), f.x), f.y); }
// the angle at which seam i leaves the heart, and how it wanders on its way out
float ray(int i, float d){ float n = float(uCount), k = float(i % uCount); return (float(i) + uTurn[i % uCount]) * TAU / n + .4 + ((n1(d * 5., k) - .5) * .44 + (n1(d * 15., k + 40.) - .5) * .15) * smoothstep(.03, .45, d) * min(1., 9. / n); }
// height of the plate at distance r from its middle: a flat well, a shoulder, a wide rim
float slope(float r){ return .95 * smoothstep(.5, .6, r) * smoothstep(.72, .62, r) + .22 * smoothstep(.62, .75, r) - 2.6 * smoothstep(R - .035, R, r) + .009 * sin(r * 74. + 3. * sin(r * 9.)) * smoothstep(.95, .8, r); }
vec3 room(vec3 d){ // what there is to be reflected: a window, a strip light and a dim floor
  float w = smoothstep(.34, .2, abs(d.x + .45)) * smoothstep(.3, .16, abs(d.y - .5)), s = smoothstep(.1, .02, abs(d.x - .62)) * smoothstep(.9, .5, abs(d.y));
  return vec3(.92, .95, 1.) * (w * 1.15 + s * .7) + vec3(.055, .05, .085) * (.6 + .6 * d.y);
}
void main(){
  vec2 p = (gl_FragCoord.xy * 2. - uRes) / min(uRes.x, uRes.y) * 1.13, q = p;
  float n = float(uCount), low = 9., high = 9., far = 0.; int piece = -1;
  for (int i = 0; i < ${MOST}; i++) {
    if (i >= uCount) break;
    // each piece drifts out along its own middle and turns a little
    float k = float(i), mid = (k + .5) * TAU / n + .4, away = uGap * (.05 + .16 * h1(k + 5.)), spin = uGap * (h1(k * 7. + 1.) - .5) * .55;
    vec2 dir = vec2(cos(mid), sin(mid)), s = p - HEART - dir * away - vec2(0., -uGap * uGap * .1 * h1(k + 11.)), hub = dir * .45;
    s = hub + mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * (s - hub);
    float d = length(s), a0 = ray(i, d), a1 = ray(i + 1, d), a = mod(atan(s.y, s.x) - a0, TAU);
    if (length(s + HEART) < R && a < mod(a1 - a0 + TAU, TAU)) { piece = i; q = s + HEART; low = a * d; high = (mod(a1 - a0 + TAU, TAU) - a) * d; far = d; break; }
  }
  vec3 L = normalize(vec3(uLamp - p, .62)), V = vec3(0, 0, 1), H = normalize(L + V);
  float near = 1. / (1. + 1.1 * dot(uLamp - p, uLamp - p));
  if (piece < 0) { // the shadow it throws
    float s = smoothstep(1.12, .72, length(p - vec2(.03, -.07))) * mix(.55, .3, uLight) * (1. - uGap * .5);
    frag = vec4(0., 0., 0., s); return;
  }
  float r = length(q), k = float(piece); vec2 out2 = q / max(r, .001);
  vec3 N = normalize(vec3(-out2 * slope(r) + (vec2(h1(k + 2.), h1(k + 3.)) - .5) * uGap * .8 + (vec2(n2(q * 7.), n2(q * 7. + 40.)) - .5) * .05, 1.));
  // the glaze: near black, with the site's own colours lying deep inside it
  float pool = n2(q * 2.3 + 3.), flow = n2(q * vec2(9., 9.) + pool * 5.);
  vec3 deep = fringe(.12 + r * .85 + pool * .75 + .12 * flow), dark = mix(vec3(.012, .013, .034), deep * deep * .72, .1 + .34 * smoothstep(.4, .95, pool) + .2 * smoothstep(.62, .92, r));
  vec3 pale = mix(vec3(.66, .65, .70), deep, .14 + .2 * smoothstep(.4, .9, pool)), base = mix(dark, pale, uLight);
  vec2 grit = floor(q * 190.); float speck = step(.985, fract(sin(dot(grit, vec2(12.99, 78.23))) * 43758.55)) * .5;
  float lam = max(dot(N, L), 0.), fres = pow(1. - N.z, 2.) * .8 + .035;
  vec3 col = base * mix(.5 + 2.1 * lam * near, .5 + .85 * lam * near, uLight) + speck * base;
  col += room(reflect(-V, N)) * (fres + .05) * mix(1., .6, uLight) + vec3(1., .95, .88) * (pow(max(dot(N, H), 0.), 220.) * 1.5 + pow(max(dot(N, H), 0.), 24.) * mix(.09, .03, uLight)) * near;
  // the nearest seam, and which one it is
  bool first = low < high; float d = min(low, high); int seam = first ? piece : (piece + 1) % uCount;
  float reach = 1.25, fill = uFill[seam], front = fill * reach, hot = abs(uHot - float(seam)) < .5 ? 1. : 0.;
  float w = (.0118 + .0075 * n1(far * 11., float(seam) + 9.)) * smoothstep(0., .05, far + .03) * (1. + .5 * hot), has = smoothstep(0., .02, front - far) * step(.001, fill);
  float broken = smoothstep(.006, .0, d); // bare edge of the clay
  col = mix(col, mix(vec3(.30, .19, .13), vec3(.45, .32, .24), uLight) * (.4 + lam * near), broken * (1. - has) * .8);
  float bead = smoothstep(w, w * .72, d) * has;
  if (bead > 0.) {
    vec2 across = normalize(vec2(-(q - HEART).y, (q - HEART).x)) * (first ? -1. : 1.);
    float u = clamp(d / w, 0., 1.);
    vec3 G = normalize(vec3(across * u * 1.25 + (vec2(n2(q * 60.), n2(q * 60. + 9.)) - .5) * .34, 1.));
    vec3 gold = vec3(1., .70, .29) * (room(reflect(-V, G)) * 1.15 + .2 + 1.35 * max(dot(G, L), 0.) * near) + vec3(1., .9, .66) * pow(max(dot(G, H), 0.), 34.) * 1.7 * near;
    gold += vec3(1., .72, .34) * hot * (.35 + .5 * exp(-abs(fract(uTime * .6) * 1.3 - far) * 12.)); // light runs down the seam you point at
    col = mix(col, gold, bead);
  }
  // gold lights the glaze beside it, and is still molten where it has just arrived
  col += vec3(1., .62, .22) * exp(-d * 20.) * has * (.09 + .22 * hot) * (1. - uLight * .5);
  float tip = exp(-abs(far - front) * 34.) * exp(-d * 60.) * step(.002, fill) * step(fill, .998);
  col += vec3(1.6, .95, .42) * tip * 1.5;
  col = col / (1. + max(col - .85, 0.) * .6);
  frag = vec4(pow(clamp(col, 0., 1.), vec3(.88)), 1.) * smoothstep(R, R - .006, r);
  frag.a = smoothstep(R, R - .006, r);
}`;

export class PlateScene {
  constructor(canvas) {
    const g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!g) throw new Error('no WebGL 2');
    this.g = g;
    this.canvas = canvas;
    this.q = 1;
  }

  async load() {
    const { g } = this, p = g.createProgram(), wait = g.getExtension('KHR_parallel_shader_compile');
    for (const [type, source] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]]) {
      const s = g.createShader(type);
      g.shaderSource(s, source);
      g.compileShader(s);
      g.attachShader(p, s);
    }
    g.linkProgram(p);
    while (wait && !g.isContextLost() && !g.getProgramParameter(p, wait.COMPLETION_STATUS_KHR)) await new Promise((r) => { setTimeout(r, 40); });
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(`plate shader: ${g.getAttachedShaders(p)?.map((s) => g.getShaderInfoLog(s)).join('') || 'context lost'}`);
    g.useProgram(p);
    this.u = Object.fromEntries(['uRes', 'uLamp', 'uTime', 'uGap', 'uLight', 'uHot', 'uFill', 'uTurn', 'uCount'].map((n) => [n, g.getUniformLocation(p, n)]));
  }

  resize(w, h) {
    const d = Math.min(window.devicePixelRatio || 1, 1.5) * this.q;
    this.canvas.width = Math.round(w * d);
    this.canvas.height = Math.round(h * d);
  }

  // gap: 1 in pieces, 0 together. fill: how far the gold has run in each seam. hot: the seam being pointed at, or -1. lamp: -1 to 1.
  render({ gap = 0, fill, hot = -1, lamp = [-0.3, 0.6], light = 0, t = 0 }) {
    const { g, u, canvas: { width, height } } = this, all = new Float32Array(MOST);
    all.set(fill.slice(0, MOST));
    g.viewport(0, 0, width, height);
    g.uniform2f(u.uRes, width, height);
    g.uniform2f(u.uLamp, ...lamp);
    g.uniform1f(u.uTime, t);
    g.uniform1f(u.uGap, gap);
    g.uniform1f(u.uLight, light);
    g.uniform1f(u.uHot, hot);
    g.uniform1fv(u.uFill, all);
    g.uniform1fv(u.uTurn, TURN);
    g.uniform1i(u.uCount, Math.min(MOST, fill.length));
    g.drawArrays(g.TRIANGLES, 0, 3);
  }

  dispose() {
    this.g.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
