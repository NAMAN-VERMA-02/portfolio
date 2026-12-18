// Photoelastic colour: transparent plastic under load, seen between polarisers, shows bands.
// Brightness of one wavelength after retardation d is sin^2(pi * d / wavelength). Same maths here.
export const common = /* glsl */ `
precision highp float;
uniform float uTime, uBreak, uMix, uHold, uHover, uLight, uAspect, uPx;
uniform vec2 uHit, uRot;
uniform vec3 uCur;
uniform vec4 uA, uB;

float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 fringe(float order){
  vec3 x = order * .56 / vec3(.640, .545, .455);
  return .5 - .5 * cos(6.28318 * x) * exp(-x * x * .022);
}
// how far a grain at uv has come apart, 0..1
float brokenAt(vec2 uv){
  float n = vnoise(uv * vec2(5., 6.) + 3.) * .65 + vnoise(uv * 24.) * .35;
  float g = clamp(uBreak * 1.75 - n * .75, 0., 1.);
  vec2 d = (uv - uHit) * vec2(.8, 1.);
  float h = uHold * 1.25 * exp(-dot(d, d) / (.003 + uHold * uHold * .16)) - n * .25;
  return clamp(max(g, h), 0., 1.);
}
vec2 mapUv(vec2 uv){ return vec2((uv.x * .8 + .6) / 2., uv.y / 1.4); }
// portrait space to world: P = centre x, bottom y, height
vec3 place(vec2 uv, float z, vec4 P){
  vec3 p = vec3((uv.x - .5) * .8, uv.y - .62, z * .2 - .07);
  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  return vec3(p.x, p.y + .62, p.z) * P.z + vec3(P.x, P.y, 0.);
}
float foot(float v){ return smoothstep(.0, .3, v); }
`;
