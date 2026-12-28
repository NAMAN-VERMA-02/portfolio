#version 300 es
// Path tracer for the four still lifes on the home page. One pass adds one sample per pixel; index.html adds them up.
precision highp float;
precision highp int;
uniform sampler2D uSum;
uniform vec2 uRes;
uniform int uFrame;
uniform float uT; // where in its loop the moving thing is, 0 to 1
// uScene, uTrue and uTall are written in as constants, so each picture compiles only its own scene
out vec4 frag;

uint seed;
float rnd() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return float((w >> 22u) ^ w) / 4294967295.0; }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return .5 * noise(p) + .25 * noise(p * 2.03) + .125 * noise(p * 4.1) + .0625 * noise(p * 8.3); }

float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cyl(vec3 p, float R, float h, float r) { vec2 q = vec2(length(p.xz) - R + r, abs(p.y) - h + r); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
float torus(vec3 p, float R, float r) { return length(vec2(length(p.xz) - R, p.y)) - r; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec2 un(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

float shut; // this sample's moment, for motion blur

// materials: 1 set, 2 braid, 3 rubber, 4 copper, 5 gold, 6 steel, 7 paper, 8 pin, 9 brass, 10 slab, 11 ball

// ---- a cable, whole or cut
float spine(float y, float side) { // sideways drift of the cable at height y
  float w = .05 * sin(y * 1.7 + .4), sw = sin(uT * 6.28318);
  if (uTrue == 0) return w;
  return side > 0. ? w - (.018 + .010 * sw) * pow(max(0., 2.4 - y), 2.) : w + (.17 + .045 * sw) * pow(max(0., y) / 1.05, 3.);
}
vec2 cable(vec3 p) {
  const float R = .135;
  vec2 best = vec2(1e3, 2.);
  for (int k = 0; k < (uTrue == 1 ? 2 : 1); k++) {
    float side = k == 0 ? 1. : -1.;
    float cut = side > 0. ? 1.62 : 1.02;
    vec3 q = p;
    q.x -= spine(p.y, side);
    if (uTrue == 1 && side < 0.) q.z -= .12 * pow(max(0., p.y) / 1.05, 2.);
    float slope = uTrue == 1 && side < 0. ? .82 : .96;
    float yy = p.y + (side < 0. ? .40 * q.x : -.04 * q.x); // cut square across the cable, whichever way it leans
    float along = uTrue == 1 ? (cut - yy) * side : -1.; // above zero: past the end
    float r = length(q.xz), a = atan(q.z, q.x);
    // two sets of threads crossing over and under each other
    float u = a * 14. / 6.28318, v = p.y * 13.;
    float t1 = u + v, t2 = u - v, c = step(.5, fract((floor(t1) + floor(t2)) * .5));
    float weave = c > .5 ? sin(fract(t1) * 3.14159) : sin(fract(t2) * 3.14159);
    float body = r - R - .009 * weave;
    float d = max(body, along) * slope * .72;
    best = un(best, vec2(d, 2.));
    if (uTrue == 1) {
      best = un(best, vec2(max(max(r - R * .74, along - .11), -along - .1) * slope, 3.));
      // copper: one strand in the middle, then rings of 6 and 12, opening like a flower
      float t = max(0., along - .1);
      for (int ring = 0; ring < 3; ring++) {
        float n = ring == 0 ? 1. : float(ring) * 6., R0 = float(ring) * .034;
        float id = floor(a / 6.28318 * n + .5), aa = a - id * 6.28318 / n;
        float h = hash(id + float(ring) * 17. + side * 3.);
        float open = R0 + (float(ring) * .22 + .1 * h) * t * t * 2.4 + float(ring) * .08 * t;
        aa -= (h - .5) * .9 * t * min(1., .5 / float(max(ring, 1)));
        vec2 s = vec2(cos(aa), sin(aa)) * r - vec2(open, 0.);
        float len = .30 + .17 * h; if (ring == 2 && abs(id) > 5.) len = .21; // this one lies along the line of sight and breaks up further out
        float d2 = max(length(s) - .0150, length(vec2(max(0., along - len + .012), length(s))) - .0155); d2 = max(d2, max(along - len, -along)) * slope * .40;
        best = un(best, vec2(d2, 4.));
      }
    }
  }
  return best;
}

// ---- coins under a ring stand
const float CH = .086;
float coin(vec3 p, float id) {
  p.xz = rot(id * 2.4) * p.xz;
  float r = length(p.xz), a = atan(p.z, p.x);
  float d = cyl(p, .5 + .0035 * sin(a * 110.), CH * .5 - .002, .012);
  // a raised rim, and the quartered disc of the site's own mark
  float face = smoothstep(.43, .425, r) * .011;
  float mark = smoothstep(.255, .25, r) * step(0., p.x * p.z) * .008 + smoothstep(.02, .012, abs(r - .31)) * .008;
  return max(d, abs(p.y) - (CH * .5 - .002 - face + mark));
}
vec2 coins(vec3 p) {
  float n = uTrue == 1 ? 30. : 9.;
  float i0 = clamp(floor(p.y / CH), 0., n - 1.), d = 1e3;
  for (float k = -1.; k <= 1.; k++) {
    float i = clamp(i0 + k, 0., n - 1.);
    float j = .012 + (uTrue == 1 ? .018 * smoothstep(8., 30., i) : 0.);
    vec3 q = p - vec3((hash(i + 3.) - .5) * 2. * j + (uTrue == 1 ? .06 * sin(i * .21) : 0.), (i + .5) * CH, (hash(i + 31.) - .5) * 2. * j);
    d = min(d, coin(q, i));
  }
  if (uTrue == 1) {
    vec3 q = p - vec3(-.98, CH * .5, .42); d = min(d, coin(q, 40.));
    q = p - vec3(-.66, .30, .20); q.xy = rot(-.98) * q.xy; d = min(d, coin(q, 43.));
    // a coin still settling: it leans and the lean runs round
    q = p - vec3(.74, .0, .86); float ph = uT * 6.28318, tilt = .20; q.y -= .5 * sin(tilt) + CH * .5 * cos(tilt);
    q.xz = rot(ph) * q.xz; q.xy = rot(tilt) * q.xy; q.xz = rot(-ph) * q.xz; d = min(d, coin(q, 47.));
  }
  vec2 b = vec2(d * .85, 5.);
  float cap = 10. * CH + .02;
  vec3 s = p - vec3(.98, 0., -.30);
  float st = min(cyl(s - vec3(0, 1.55, 0), .022, 1.55, .01), cyl(s - vec3(0, .03, 0), .27, .03, .015));
  st = min(st, torus(p - vec3(0, cap, 0), .70, .017));
  vec3 arm = p - vec3(.83, cap, -.255); arm.xz = rot(-.3) * arm.xz;
  st = min(st, box(arm, vec3(.17, .016, .016), .008));
  st = min(st, box(s - vec3(0, cap, 0), vec3(.05, .055, .05), .012));
  return un(b, vec2(st, 6.));
}

// ---- a note on a pin, or what hangs behind it (the wall is z = 0)
vec2 note(vec3 p) {
  vec2 b;
  vec3 pin = p - vec3(0, 2.36, 0);
  if (uTrue == 0) {
    vec3 q = p - vec3(0, 1.62, .02);
    q.xy = rot(.035) * q.xy;
    float lift = .34 * pow(clamp((q.x * .55 - q.y * .75 + .15) / 1.1, 0., 1.), 2.4) + .05 * pow(abs(q.x) / .62, 2.) + .012 * sin(q.y * 3. + q.x * 2.);
    q.z -= lift;
    b = vec2(box(q, vec3(.62, .84, .0045), .003) * .72, 7.);
  } else {
    vec3 q = p - vec3(0, 2.36, .085);
    q.xy = rot(.085 * sin(uT * 6.28318) - .02) * q.xy;
    vec3 k = q + vec3(0, .20, 0);
    // the bow: three rings, then the collar, the stem and the bit
    float d = torus((k - vec3(0, .0, 0)).xzy, .175, .037);
    d = smin(d, torus((k + vec3(-.20, .27, 0)).xzy, .155, .035), .03);
    d = smin(d, torus((k + vec3(.20, .27, 0)).xzy, .155, .035), .03);
    d = smin(d, length(k + vec3(0, .20, 0)) - .06, .05);
    d = smin(d, cyl(k + vec3(0, .98, 0), .045, .62, .01), .04);
    d = min(d, cyl(k + vec3(0, .47, 0), .082, .022, .012));
    d = min(d, cyl(k + vec3(0, .54, 0), .068, .014, .010));
    d = min(d, cyl(k + vec3(0, 1.10, 0), .062, .014, .010));
    d = min(d, length(k + vec3(0, 1.62, 0)) - .052);
    float bit = box(k + vec3(-.17, 1.37, 0), vec3(.15, .15, .026), .008);
    bit = max(bit, -box(k + vec3(-.235, 1.37, 0), vec3(.10, .024, .1), .004));
    bit = max(bit, -box(k + vec3(-.17, 1.47, 0), vec3(.022, .055, .1), .004));
    bit = max(bit, -box(k + vec3(-.20, 1.25, 0), vec3(.026, .055, .1), .004));
    b = vec2(min(d, bit) * .9, 9.);
  }
  float st = cyl(pin.xzy - vec3(0, .10, 0), .012, .12, .004);
  float hd = min(cyl(pin.xzy - vec3(0, .20, 0), .062, .028, .02), cyl(pin.xzy - vec3(0, .15, 0), .036, .04, .012));
  hd = min(hd, cyl(pin.xzy - vec3(0, .255, 0), .078, .014, .012));
  return un(un(b, vec2(st, 6.)), vec2(hd, 8.));
}

// ---- steps in a wall (z = 0), one of them gone
vec3 stepTop(float i) { return vec3(-1.32 + i * .44, .34 + i * .345 + .052 + .15, .50); }
vec3 ball(float t) {
  float s = clamp(t, 0., 1.) * 5.2; // hops since the seventh step
  if (s < 3.) { float i = 6. - floor(s), f = fract(s); vec3 a = stepTop(i), b = stepTop(i - 1.); vec3 q = mix(a, b, f); q.y = a.y + 1.60 * f - 1.945 * f * f; return q; }
  float f = s - 2.; vec3 a = stepTop(4.); return vec3(a.x - .44 * min(f, 1.) + .02 * max(0., f - 1.), a.y + 1.60 * f - 1.945 * f * f, a.z);
}
vec2 steps(vec3 p) {
  float d = 1e3;
  for (float i = 0.; i < 7.; i++) {
    if (uTrue == 1 && i == 3.) continue;
    d = min(d, box(p - vec3(-1.32 + i * .44, .34 + i * .345, .40), vec3(.235, .052, .44), .012));
  }
  vec3 at = uTrue == 1 ? ball(uT + shut * .008) : stepTop(3.);
  return un(vec2(d, 10.), vec2(length(p - at) - .15, 11.));
}

vec2 map(vec3 p) {
  if (uScene == 0) return un(vec2(p.z + 1.5, 1.), cable(p));
  if (uScene == 1) return un(vec2(smin(p.y, p.z + 3.2, 1.6), 1.), coins(p));
  if (uScene == 2) return un(vec2(p.z, 1.), note(p));
  return un(vec2(smin(p.z, p.y + .35, .5), 1.), steps(p));
}
vec3 normal(vec3 p, float e) {
  vec3 n = vec3(0);
  for (int i = min(uFrame, 0); i < 4; i++) { vec3 s = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += s * map(p + s * e).x; }
  return normalize(n);
}
float march(vec3 o, vec3 d, float far, out float m) {
  float t = .002; m = 0.;
  for (int i = 0; i < 190; i++) {
    vec2 h = map(o + d * t);
    if (h.x < .00035 * (1. + t * .4)) { m = h.y; return t; }
    t += h.x;
    if (t > far) return -1.;
  }
  return -1.;
}

// ---- light: soft boxes, seen by mirrors and sampled by everything else
struct Quad { vec3 c, u, v, e; };
Quad lamp(int i) {
  if (uScene == 0) { if (i == 0) return Quad(vec3(-2.6, 2.9, 2.4), vec3(.75, 0, .75), vec3(0, 1.5, 0), vec3(13)); return Quad(vec3(2.4, 1.6, .7), vec3(.18, 0, -.5), vec3(0, 1.7, 0), vec3(9)); }
  if (uScene == 1) { if (i == 0) return Quad(vec3(-3.2, 4.2, 2.2), vec3(.9, 0, 1.2), vec3(.8, 1.1, -.5), vec3(15)); return Quad(vec3(3.1, 2.4, .2), vec3(.1, 0, -.8), vec3(0, 1.6, 0), vec3(8)); }
  if (uScene == 2) { if (i == 0) return Quad(vec3(-3.0, 4.3, 2.7), vec3(.55, 0, .6), vec3(.4, .7, -.4), vec3(34)); return Quad(vec3(2.9, 1.0, 2.2), vec3(.3, 0, -.5), vec3(0, 1.4, 0), vec3(4)); }
  { if (i == 0) return Quad(vec3(-3.4, 5.0, 3.0), vec3(.5, 0, .55), vec3(.45, .6, -.3), vec3(46)); return Quad(vec3(3.2, 1.2, 2.6), vec3(.3, 0, -.5), vec3(0, 1.2, 0), vec3(4)); }
}
float hitQuad(vec3 o, vec3 d, Quad q) {
  vec3 n = normalize(cross(q.u, q.v)); float dn = dot(d, n);
  float t = dot(q.c - o, n) / dn; if (t < 0.) return -1.;
  vec3 p = o + d * t - q.c; float a = dot(p, q.u) / dot(q.u, q.u), b = dot(p, q.v) / dot(q.v, q.v);
  return abs(a) < 1. && abs(b) < 1. ? t : -1.;
}

vec3 ground() {
  if (uTrue == 0) return vec3(.62, .62, .605);
  return uScene == 0 ? vec3(.010, .088, .062) : uScene == 1 ? vec3(.050, .022, .014) : uScene == 2 ? vec3(.016, .036, .225) : vec3(.45, .052, .098);
}
// one line of quick handwriting: small waves, with a tall stroke or a tail here and there
float pen(float x, float k) {
  float s = x + .006 * sin(x * 37. + k);
  return .075 * sin(s * 118. + k * 9.) * (.65 + .35 * sin(s * 41. + k * 4.)) + .34 * pow(max(0., sin(s * 29. + k * 2.7)), 22.) - .24 * pow(max(0., sin(s * 23. + k * 5.1 + 1.)), 30.);
}
void material(float m, vec3 p, inout vec3 n, out vec3 col, out float rough, out float metal) {
  metal = 0.; rough = .5; col = vec3(.8);
  if (m == 1.) { col = ground(); rough = .85; n = normalize(n + (vec3(noise(p * 60.), noise(p * 60. + 9.), noise(p * 60. + 21.)) - .5) * .05); }
  else if (m == 2.) { float a = atan(p.z, p.x - spine(p.y, 1.)); float th = noise(vec3(a * 24., p.y * 90., 3.)); col = vec3(.022) * (.6 + .8 * th); rough = .5; }
  else if (m == 3.) { col = vec3(.82, .74, .60); rough = .4; }
  else if (m == 4.) { col = vec3(.96, .50, .30); rough = .20; metal = 1.; }
  else if (m == 5.) { float s = fbm(p * vec3(14., 40., 14.)); col = uTrue == 1 ? vec3(1., .68, .27) : vec3(.42); rough = .20 + .16 * s; metal = 1.; n = normalize(n + (vec3(noise(p * 45.), noise(p * 45. + 5.), noise(p * 45. + 11.)) - .5) * .02); }
  else if (m == 6.) { col = vec3(.34, .34, .35); rough = .24; metal = 1.; }
  else if (m == 7.) {
    vec2 q = rot(.035) * (p.xy - vec2(0, 1.62)); col = vec3(.90);
    float row = (q.y + .02) / .155, k = floor(row), f = fract(row) - .5;
    float ln = smoothstep(.022, .012, abs(f + .42)) * .22; // ruled lines
    // a few lines of handwriting
    float wide = k == -4. ? -.05 : k < -4. || k > 2. ? -1. : .34 + .12 * hash(k);
    float y0 = pen(q.x, k), w = (f + .16 - y0) / sqrt(1. + pow((pen(q.x + .001, k) - y0) / .001 * .155, 2.));
    float ink = smoothstep(.046, .026, abs(w)) * step(-.48, q.x) * step(q.x, wide) * smoothstep(-.80, -.76, sin(q.x * 21. + k * 2.1));
    col *= 1. - max(ln, ink * .86); rough = .9;
  }
  else if (m == 8.) { col = uTrue == 1 ? vec3(.75, .03, .03) : vec3(.07); rough = .16; }
  else if (m == 9.) { float s = fbm(p * 9.); col = mix(vec3(.95, .64, .28), vec3(.55, .32, .12), smoothstep(.42, .72, s) * .55); rough = .20 + .22 * s; metal = 1.; n = normalize(n + (vec3(noise(p * 40.), noise(p * 40. + 5.), noise(p * 40. + 11.)) - .5) * .03); }
  else if (m == 10.) { float s = fbm(p * 7.); float hole = smoothstep(.70, .78, noise(p * 26.)); col = (uTrue == 1 ? vec3(.80, .72, .62) : vec3(.80)) * (.80 + .34 * s) * (1. - .30 * hole); rough = .8; n = normalize(n + (vec3(noise(p * 45.), noise(p * 45. + 5.), noise(p * 45. + 11.)) - .5) * .13); }
  else { col = uTrue == 1 ? vec3(.012, .012, .014) : vec3(.03); rough = .07; }
}

vec3 cosine(vec3 n) { float a = 6.28318 * rnd(), z = 2. * rnd() - 1., r = sqrt(1. - z * z); return normalize(n + vec3(r * cos(a), r * sin(a), z) * .999); }
vec3 ggx(vec3 n, float rough) {
  float a = rough * rough, u = rnd(), ph = 6.28318 * rnd(), c = sqrt((1. - u) / (1. + (a * a - 1.) * u)), s = sqrt(max(0., 1. - c * c));
  vec3 t = normalize(cross(abs(n.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0), n)), b = cross(n, t);
  return normalize(t * s * cos(ph) + b * s * sin(ph) + n * c);
}
float g1(float x, float k) { return x / (x * (1. - k) + k); }

vec3 trace(vec3 o, vec3 d) {
  vec3 sum = vec3(0), thr = vec3(1);
  bool see = true; // may this ray count a lamp it runs into
  float most = 20.; // and how bright it may look, so a dull surface never sparkles
  vec3 sky = uTrue == 1 ? vec3(.10) + ground() * .10 : vec3(.20);
  for (int b = 0; b < 5; b++) {
    float m, t = march(o, d, 14., m), tq = 1e9; vec3 e = vec3(0);
    for (int i = 0; i < 2; i++) { float h = hitQuad(o, d, lamp(i)); if (h > 0. && h < tq) { tq = h; e = lamp(i).e; } }
    if (b > 0 && tq < 1e8 && (t < 0. || tq < t)) { if (see) sum += thr * min(e, vec3(b > 1 ? min(most, 8.) : most)); break; }
    if (t < 0.) { sum += thr * sky; break; }
    vec3 p = o + d * t, n = normal(p, .0006 + .0004 * t), g = n, col; float rough, metal;
    material(m, p, n, col, rough, metal);
    if (dot(n, d) > 0.) n = g;
    vec3 v = -d, h = ggx(n, rough), f0 = mix(vec3(.04), col, metal);
    float vh = max(0., dot(v, h)); vec3 F = f0 + (1. - f0) * pow(1. - vh, 5.);
    float ps = metal > .5 ? 1. : rough > .55 ? 0. : clamp(max(F.x, max(F.y, F.z)) * 1.6, .06, .9); // matt things are lit by the sampled lamps alone, which keeps them free of sparkles
    o = p + g * .0025;
    if (rnd() < ps) {
      d = reflect(d, h); float nl = dot(n, d); if (nl <= 0.) break;
      float k = rough * rough * .5, nv = max(.02, dot(n, v)), nh = max(.02, dot(n, h));
      thr *= F * g1(nl, k) * g1(nv, k) * vh / (nv * nh) / ps; see = true; most = rough > .4 ? 4. : 20.;
    } else {
      thr *= ps > 0. ? col * (1. - F) / (1. - ps) : col;
      int i = rnd() < .7 ? 0 : 1; Quad q = lamp(i);
      vec3 to = q.c + q.u * (2. * rnd() - 1.) + q.v * (2. * rnd() - 1.) - o; float r2 = dot(to, to), dist = sqrt(r2); to /= dist;
      vec3 cr = cross(q.u, q.v); float area = 4. * length(cr), cl = abs(dot(to, normalize(cr))), nl = dot(n, to), mm;
      if (nl > 0. && dot(g, to) > 0. && march(o, to, dist - .01, mm) < 0.) sum += thr * min(q.e * nl * cl * area / (r2 * 3.14159) / (i == 0 ? .7 : .3), vec3(30.));
      d = cosine(n); see = false;
    }
    if (b > 1) { float q = clamp(max(thr.x, max(thr.y, thr.z)), .05, 1.); if (rnd() > q) break; thr /= q; }
  }
  return min(sum, vec3(24.));
}

void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  seed = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uFrame) * 26699u + 1u; rnd(); rnd();
  shut = rnd();
  vec2 uv = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5 - uRes * .5) / uRes.y; // height is 1
  // where the object sits in the picture: right of the middle, or in the upper half of a tall one
  vec2 shift = uTall == 1 ? vec2(0., .17) : vec2(uRes.x / uRes.y * .215, 0.);
  uv -= shift;
  vec3 ta, ro; float f;
  if (uScene == 0) { ta = vec3(.03, 1.36, 0); ro = ta + vec3(.35, .15, 4.6); f = 2.35; }
  else if (uScene == 1) { ta = vec3(0, 1.42, 0); ro = ta + vec3(-.7, .9, 6.4); f = 1.66; }
  else if (uScene == 2) { ta = vec3(0, 1.62, 0); ro = ta + vec3(.85, -.1, 5.2); f = 2.1; }
  else { ta = vec3(0, 1.38, .3); ro = ta + vec3(-1.0, .75, 6.6); f = 2.0; }
  if (uTall == 1) f *= uScene == 3 ? .46 : .58;
  vec3 w = normalize(ta - ro), r = normalize(cross(w, vec3(0, 1, 0))), up = cross(r, w);
  vec3 dir = normalize(r * uv.x + up * uv.y + w * f);
  float fd = length(ta - ro) - .1, an = 6.28318 * rnd(), ap = sqrt(rnd()) * .018;
  vec3 at = ro + dir * (fd / dot(dir, w)), eye = ro + (r * cos(an) + up * sin(an)) * ap;
#ifdef MASK
  // white where the thing stands, black where only its wall is, for the windows of the gallery
  float mm, mt = march(ro, dir, 20., mm);
  frag = texelFetch(uSum, px, 0) + vec4(vec3(mt > 0. && mm > 1.5 ? 1. : 0.), 1.); return;
#endif
  vec3 c = trace(eye, normalize(at - eye));
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  frag = texelFetch(uSum, px, 0) + vec4(c, 1.);
}
