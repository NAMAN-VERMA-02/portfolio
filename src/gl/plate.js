import { palette } from './palette.js';

// A plate that broke and was mended with gold, the way kintsugi does it: one seam for every fix that was merged.
// Painted once, for as many seams as there are, and hung in the hall as a picture (see GalleryScene.js).
// Every pixel asks which piece it lies on, how far the nearest seam is, and how the light falls there.
const vert = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const frag = `#version 300 es
precision highp float;
uniform float uSize, uGold;
uniform int uCount;
out vec4 frag;
${palette}
const float TAU = 6.2831853, R = .93;
const vec2 HEART = vec2(-.17, .12); // where the blow landed, with the plate reaching from -1 to 1
const vec2 LAMP = vec2(-.42, .62);
float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float n1(float x, float seed){ float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(h1(i + seed * 17.3), h1(i + 1. + seed * 17.3), f); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = i.x + i.y * 57.; return mix(mix(h1(a), h1(a + 1.), f.x), mix(h1(a + 57.), h1(a + 58.), f.x), f.y); }
// the angle of crack i at distance d from the blow, and how it wanders on its way out
float own(int i, float d){ float n = float(uCount), k = float(i % uCount), turn = .42 * fract(k * .618034 + .35) - .21; return (float(i) + turn) * TAU / n + .4 + ((n1(d * 5., k) - .5) * .44 + (n1(d * 15., k + 40.) - .5) * .15) * smoothstep(.03, .45, d) * min(1., 13. / n); }
float fork(int k, float from){ return from + .14 * h1(float(k) + 7.); }
// with many of them, only every fourth starts at the blow: the others branch off on the way out, as cracks do
float ray(int i, float d){
  int k = i % uCount;
  if (uCount < 14 || k % 4 == 0) return own(i, d);
  if (k % 4 == 2) { float a = fork(k, .10); return mix(own(i - 2, d), own(i, d), smoothstep(a, a + .26, d)); }
  float parent = own(i - 1, d), b = fork(k, .34);
  if (k % 4 == 3) { float a = fork(k - 1, .10); parent = mix(own(i - 3, d), parent, smoothstep(a, a + .26, d)); }
  return mix(parent, own(i, d), smoothstep(b, b + .26, d));
}
// height of the plate at distance r from its middle: a flat well, a shoulder, a wide rim
float slope(float r){ return .95 * smoothstep(.5, .6, r) * smoothstep(.72, .62, r) + .22 * smoothstep(.62, .75, r) - 2.6 * smoothstep(R - .035, R, r) + .009 * sin(r * 74. + 3. * sin(r * 9.)) * smoothstep(.95, .8, r); }
vec3 room(vec3 d){ // what there is to be reflected: a window, a strip light and a dim floor
  float w = smoothstep(.34, .2, abs(d.x + .45)) * smoothstep(.3, .16, abs(d.y - .5)), s = smoothstep(.1, .02, abs(d.x - .62)) * smoothstep(.9, .5, abs(d.y));
  return vec3(.92, .95, 1.) * (w * 1.15 + s * .7) + vec3(.055, .05, .085) * (.6 + .6 * d.y);
}
void main(){
  vec2 q = (gl_FragCoord.xy * 2. - uSize) / uSize * .95, s = q - HEART;
  float r = length(q), d = length(s), low = 9., high = 9.; int piece = 0;
  if (r > R) { frag = vec4(0.); return; }
  for (int i = 0; i < 400; i++) {
    if (i >= uCount) break;
    float a0 = ray(i, d), wide = ray(i + 1, d) - a0, a = mod(atan(s.y, s.x) - a0, TAU);
    if (a < wide) { piece = i; low = a * d; high = (wide - a) * d; break; } // two cracks that cross leave no piece between them
  }
  vec3 L = normalize(vec3(LAMP - q, .62)), V = vec3(0, 0, 1), H = normalize(L + V);
  float near = 1. / (1. + 1.1 * dot(LAMP - q, LAMP - q)), k = float(piece); vec2 out2 = q / max(r, .001);
  vec3 N = normalize(vec3(-out2 * slope(r) + (vec2(n2(q * 7.), n2(q * 7. + 40.)) - .5) * .05, 1.));
  // the glaze: near black, with some colour lying deep inside it
  float pool = n2(q * 2.3 + 3.), flow = n2(q * 9. + pool * 5.);
  vec3 deep = fringe(.12 + r * .85 + pool * .75 + .12 * flow), base = mix(vec3(.012, .013, .034), deep * deep * .72, .1 + .34 * smoothstep(.4, .95, pool) + .2 * smoothstep(.62, .92, r));
  float speck = step(.985, fract(sin(dot(floor(q * 190.), vec2(12.99, 78.23))) * 43758.55)) * .5;
  float lam = max(dot(N, L), 0.), fres = pow(1. - N.z, 2.) * .8 + .035;
  vec3 col = base * (.5 + 2.1 * lam * near) + speck * base;
  col += room(reflect(-V, N)) * (fres + .05) + vec3(1., .95, .88) * (pow(max(dot(N, H), 0.), 220.) * 1.5 + pow(max(dot(N, H), 0.), 24.) * .09) * near;
  bool first = low < high; float e = min(low, high), seam = first ? k : mod(k + 1., float(uCount));
  if (uGold < .5) col = mix(col, vec3(.42, .40, .38) * (.5 + lam * near), smoothstep(.0085, .002, e) * .9); // bare edge of the clay
  float w = (.0105 + .0065 * n1(d * 11., seam + 9.)) * smoothstep(0., .05, d + .03) * mix(1., .78, smoothstep(14., 40., float(uCount))), bead = smoothstep(w, w * .72, e) * uGold;
  if (bead > 0.) {
    vec2 across = normalize(vec2(-s.y, s.x)) * (first ? -1. : 1.);
    vec3 G = normalize(vec3(across * clamp(e / w, 0., 1.) * 1.25 + (vec2(n2(q * 60.), n2(q * 60. + 9.)) - .5) * .34, 1.));
    col = mix(col, vec3(1., .70, .29) * (room(reflect(-V, G)) * 1.15 + .2 + 1.35 * max(dot(G, L), 0.) * near) + vec3(1., .9, .66) * pow(max(dot(G, H), 0.), 34.) * 1.7 * near, bead);
  }
  col += vec3(1., .62, .22) * exp(-e * 20.) * uGold * .09; // gold lights the glaze beside it
  col = col / (1. + max(col - .85, 0.) * .6);
  float a = smoothstep(R, R - .006, r);
  frag = vec4(pow(clamp(col, 0., 1.), vec3(.88)) * a, a);
}`;

// The mended plate and the bare one, each as a canvas of `size` pixels on a clear background.
export async function plates(count, size = 600) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!g) throw new Error('no WebGL 2');
  canvas.width = canvas.height = size * 1.5; // drawn larger and shrunk, which smooths the edges
  const p = g.createProgram(), wait = g.getExtension('KHR_parallel_shader_compile');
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
  g.viewport(0, 0, canvas.width, canvas.height);
  g.uniform1f(g.getUniformLocation(p, 'uSize'), canvas.width);
  g.uniform1i(g.getUniformLocation(p, 'uCount'), count);
  const out = [];
  for (const gold of [1, 0]) {
    g.uniform1f(g.getUniformLocation(p, 'uGold'), gold);
    g.enable(g.SCISSOR_TEST);
    // in strips with a pause in between, so the page never stops scrolling
    for (let y = 0; y < canvas.height; y += 100) { g.scissor(0, y, canvas.width, 100); g.drawArrays(g.TRIANGLES, 0, 3); await new Promise((r) => { requestAnimationFrame(r); }); }
    const c = document.createElement('canvas');
    c.width = c.height = size;
    c.getContext('2d').drawImage(canvas, 0, 0, size, size);
    out.push(c);
  }
  g.getExtension('WEBGL_lose_context')?.loseContext();
  return out;
}
