import { palette } from './palette.js';

// Inside the crack. In broken glass the surface is rough far from where the break began and smooth as a mirror close
// to it (engineers call the zones hackle, mist and mirror), so here every splinter points at one spot, the origin.
// The words are thrown on to the walls from the one place where the camera stops: anywhere else they fall apart.
// Three passes: a small picture of the scene, that picture sharpened with the frames before it, then film grading.
const vert = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const FLOOR = 'float floorY(float z){ return .085 * z - 1.75; }';

const scene = `#version 300 es
precision highp float;
uniform vec2 uRes, uJit, uText;
uniform float uTime, uF, uInk, uTextF, uStride, uSwing, uShift;
uniform vec3 uC, uTextC, uMan, uLamp, uKey, uFog, uLampC, uTorch;
uniform vec4 uHit[2]; // where the visitor struck, and how long ago
uniform vec2 uHitPow;
uniform float uWaves, uGap, uFlood, uSpike, uHeal, uFace, uTorchOn; // what is happening, each from 0 to 1 (the flood in metres)
uniform mat3 uM, uTextM;
uniform sampler2D uWords;
out vec4 frag;
${palette}
const float FAR = 58., BAND = .088, SEG = 5.2, TOP = 15.;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = i.xy + i.z * vec2(37., 17.), b = a + vec2(37., 17.);
  return mix(mix(mix(h1(a), h1(a + vec2(1, 0)), f.x), mix(h1(a + vec2(0, 1)), h1(a + vec2(1, 1)), f.x), f.y),
             mix(mix(h1(b), h1(b + vec2(1, 0)), f.x), mix(h1(b + vec2(0, 1)), h1(b + vec2(1, 1)), f.x), f.y), f.z); }
${FLOOR}
float rough(float r){ return smoothstep(3.5 + uHeal * 70., 30. + uHeal * 70., r); }

// a blow travels through glass as a ring of stress
float pulse(vec3 p){
  if (uWaves < .5) return 0.;
  vec2 age = vec2(uHit[0].w, uHit[1].w), d = vec2(length(p - uHit[0].xyz), length(p - uHit[1].xyz)) - age * 10.;
  return dot(exp(-d * d * .7 - age * 1.5), uHitPow);
}

// one wall of the crack: splinters in bands that run out from the origin. s: x = how far this splinter stands out, y = distance to its edge
float wall(vec3 p, float wave, out vec3 s){
  float side = p.x < 0. ? -1. : 1., r = length(p.yz), near = (p.z - uMan.z + .4) * .3, a = 1.25 * rough(r) * (1. + uSpike * exp(-near * near));
  float base = (1.5 + .04 * r) * smoothstep(-7., 1.5, p.z) - abs(p.x);
  s = vec3(0, 1, side);
  if (base > a + .3 + uWaves * .5) return base - a - uWaves * .5;
  float th = (atan(p.y, p.z) + .02 * sin(r * .4 + side * 2.)) / BAND, band = floor(th), fb = th - band;
  float q = r / SEG + h1(vec2(band, side * 7.)) * 3., k = floor(q), fk = q - k, H = h1(vec2(band * 3.1 + side * 17., k));
  s.x = H * H * .72 + .28 * fk;
  s.y = min(min(fb, 1. - fb) * BAND * r, min(fk, 1. - fk) * SEG);
  s.z = side * (1. + H);
  return base - a * s.x - wave * (.14 + .34 * s.x);
}
float cap(vec3 p, vec3 a, vec3 b, float r0, float r1){ vec3 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - mix(r0, r1, t); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

// the one who goes ahead with the lamp. id: 1 trousers, 2 shirt, 3 skin, 4 hair, 5 lamp, 6 shoes
float man(vec3 p, out float id){
  vec3 q = p - uMan; q.y -= .015 * abs(sin(uStride)) * uSwing;
  id = 0.; float bound = length(q - vec3(0, .9, 0)) - 1.15; if (bound > .3) return bound;
  float fc = cos(uFace), fs = sin(uFace); q.xz = mat2(fc, fs, -fs, fc) * q.xz;
  float sw = sin(uStride) * uSwing, d = 9.;
  for (float i = -1.; i < 2.; i += 2.) { // legs, then arms
    float g = sw * i; vec3 hip = vec3(.085 * i, .93, 0), knee = hip + vec3(.01 * i, -.45, -.1 * max(g, 0.) - .2 * g), foot = knee + vec3(0, -.42, .26 * max(-g, 0.) + .02 - .1 * g);
    float leg = smin(cap(q, hip, knee, .095, .07), cap(q, knee, foot, .07, .058), .04); if (leg < d) { d = leg; id = 1.; }
    float shoe = cap(q, foot + vec3(0, -.02, .03), foot + vec3(0, -.03, -.13), .052, .045); if (shoe < d) { d = shoe; id = 6.; }
  }
  vec3 t = q - vec3(0, 1.2, 0); float bodyW = mix(.2, .235, smoothstep(-.35, .22, t.y));
  float shirt = length(max(abs(t) - vec3(bodyW - .1, .27, .02), 0.)) - .1 - .004 * sin(q.x * 21. + q.y * 13.);
  vec3 sl = vec3(-.215, 1.4, 0), el = sl + vec3(-.06, -.27, .05 + .1 * sw), hl = el + vec3(.01, -.23, -.1 + .12 * sw);
  vec3 sr = vec3(.215, 1.4, 0), er = sr + vec3(.13, -.2, -.1), hr = er + vec3(.05, .2, -.2);
  shirt = smin(shirt, min(cap(q, sl, el, .075, .062), cap(q, sr, er, .075, .062)), .07);
  if (shirt < d) { d = shirt; id = 2.; }
  float skin = min(min(cap(q, el, hl, .046, .036), cap(q, er, hr, .046, .036)), min(cap(q, vec3(0, 1.45, 0), vec3(0, 1.58, -.01), .055, .055), length((q - vec3(0, 1.665, -.015)) * vec3(1.12, .92, 1.)) - .108));
  if (skin < d) { d = skin; id = 3.; }
  vec3 c = q - vec3(0, 1.71, .012); float hair = length(c * vec3(1.02, .95, .95)) - .135 - .014 * sin(q.x * 46. + sin(q.y * 38.)) ;
  hair = max(hair, -(q.z + .055 + .5 * (q.y - 1.72))); if (hair < d) { d = hair; id = 4.; }
  float lamp = length(q - hr - vec3(0, -.11, 0)) - .055; if (lamp < d) { d = lamp; id = 5.; }
  return d * .9;
}
// the floor is slabs. In the gap the ones ahead of the walker drop away. edge: how far to the side of this slab
float ground(vec3 p, float wave, out float edge){
  vec2 u = vec2(p.x * .8 + sin(floor(p.z * .55) * 3.) * .4, p.z * .55), c = floor(u), f = min(fract(u), 1. - fract(u));
  float h = h1(c), y = p.y - floorY(p.z) - .11 * h * rough(length(p.yz)) - wave * .15;
  edge = 9.;
  if (uGap > .001) {
    float ahead = uMan.z - (c.y + .5) / .55, fall = step(1.3, ahead) * step(ahead, 10.) * smoothstep(h * .5, h * .5 + .5, uGap);
    y += fall * fall * (6. + 7. * h);
    edge = min(f.x / .8, f.y / .55);
  }
  return y;
}
float water(vec3 p, float wave){ return uFlood <= 0. ? 99. : p.y - uMan.y - uFlood - .018 * sin(p.x * 3.1 + uTime * 1.9) - .018 * sin(p.z * 2.3 - uTime * 1.4) - wave * .22; }
float solid(vec3 p){ vec3 s; float id, e, wave = pulse(p); return min(min(wall(p, wave, s), ground(p, wave, e)), man(p, id)); }

// x: the painted line. y: small notes that only the visitor's own light brings out. z: a soft shadow round the line
vec3 words(vec3 p){
  vec3 q = transpose(uTextM) * (p - uTextC); if (q.z > -.05 || uInk <= 0.) return vec3(0);
  vec2 a = q.xy / -q.z * uTextF / vec2(uText.x, 1.);
  if (max(abs(a.x), abs(a.y)) > 1.) return vec3(0);
  a = a * vec2(.5, -.5) + .5;
  return vec3(texture(uWords, a).rg, textureLod(uWords, a, 5.5).r) * uInk;
}

void main(){
  vec2 v = ((gl_FragCoord.xy + uJit) * 2. - uRes) / uRes.y;
  vec3 ro = uC, rd = normalize(uM * vec3(v, -uF)), sum = vec3(0), keep = vec3(1);
  float first = FAR; bool offFloor = true;
  for (int ray = 0; ray < 2; ray++) { // the second one is what the polished parts reflect
    float t = .02, was = 0., d = 0., id = 0.; bool hit = false; vec3 p, s; int most = ray == 0 ? 96 : 40;
    for (int i = 0; i < most; i++) {
      p = ro + rd * t;
      float e, wave = pulse(p), w = wall(p, wave, s), g = ground(p, wave, e), m = man(p, id), top = p.y - floorY(p.z) - .13;
      d = min(min(w, g), min(m, water(p, wave)));
      if (d < .0015 * t + .001) { hit = true; break; }
      was = t;
      // a neighbour can stand out further, so never step past the edge of a splinter by more than a little
      t += min(d * .88, min(w < .4 + uWaves * .3 ? s.y + .035 : 9., uGap > .001 ? (top > .06 ? top : e + .05) : 9.));
      if (t > FAR || p.y > floorY(p.z) + TOP) break;
    }
    vec3 n = vec3(0);
    if (hit) for (int i = d < -.004 ? 0 : 5; i < 9; i++) { // first back to the face, if it went through the side of a splinter; then which way the face looks
      vec3 e = .5773 * (2. * vec3(((i + 2) >> 1) & 1, ((i - 5) >> 1) & 1, (i - 5) & 1) - 1.); float m = .5 * (was + t);
      float v = solid(i < 5 ? ro + rd * m : p + e * (.0025 + .0006 * t));
      if (i > 4) n += e * v; else { if (v < 0.) t = m; else was = m; p = ro + rd * t; }
    }
    n = hit ? normalize(n) : vec3(0, 1, 0);
    float open = floorY(p.z) + TOP;
    if (ray == 0) first = t;
    vec3 col, sky = uKey * (.42 + .75 * n3(vec3(p.xz * .35, uTime * .1))) * mix(1., .06, smoothstep(26., 32., t));
    float shine = 0., ink = 0.;
    // against the near light the words are dark, further off they are white again; where nothing is hit at all they still carry on
    if (!hit) col = p.y > open - .6 ? mix(sky, mix(uFog * .5, vec3(.9, .88, .85), smoothstep(28.3, 29., t)), words(p).x * .97) : mix(uFog, vec3(.9, .88, .85), words(p).x);
    else {
      float e, wave = pulse(p), w = wall(p, wave, s), g = ground(p, wave, e), m = man(p, id), l = water(p, wave), r = length(p.yz), ro_ = rough(r);
      vec3 T = p - uC; float td = length(T); T /= td;
      float torch = uTorchOn * smoothstep(.945, .995, dot(T, uTorch)) * min(1., .16 + td * .075) / (1. + .01 * td * td); // gentler on a wall close by, or it burns out
      float fres = pow(1. - max(dot(n, -rd), 0.), 4.);
      vec3 L = uLamp - p; float l2 = dot(L, L); L /= sqrt(l2);
      float depth = max(open - p.y, 0.), key = exp(-depth * .13) * (.35 + .65 * max(n.y, 0.));
      if (l < min(m, min(w, g))) { // molten light, rising
        vec3 wob = vec3(n3(vec3(p.xz * 2.4, uTime * .7)), 0, n3(vec3(p.zx * 2.4 + 9., uTime * .7))) - vec3(.5, 0, .5);
        n = normalize(vec3(0, 1, 0) + wob * .34 + vec3(0, 0, wave * .8));
        fres = pow(1. - max(dot(n, -rd), 0.), 3.);
        col = vec3(1., .5, .13) * (.13 + .22 * n3(vec3(p.xz * .9, uTime * .35)) + key * .5 + 1.1 / (1. + .45 * l2)) + uLampC * pow(max(dot(reflect(rd, n), L), 0.), 60.) * 2. + fringe(uShift + wave * 2.) * wave * .6 + vec3(1., .7, .4) * torch * .5;
        shine = .16 + .6 * fres;
      } else if (m < min(w, g)) { // the walker
        vec3 al = id < 1.5 ? vec3(.62, .58, .5) : id < 2.5 ? vec3(.045, .13, .1) : id < 3.5 ? vec3(.56, .34, .23) : id < 4.5 ? vec3(.018, .015, .016) : id < 5.5 ? vec3(1) : vec3(.7);
        float rim = pow(1. - max(dot(n, -rd), 0.), 2.5);
        col = al * (uLampC * 2.2 * max(dot(n, L), 0.) / (.25 + l2) + uKey * .5 * (.4 + .6 * max(n.y, 0.)) + uKey * rim * .9) + uKey * rim * .05;
        col += al * vec3(1., .93, .84) * torch * 1.1 * max(dot(n, -T), 0.);
        if (id > 4.5 && id < 5.5) col = uLampC * 7.;
      } else {
        bool isFloor = g < w;
        float side = p.x < 0. ? 3. : 9., a = atan(p.y, p.z), cloud = n3(p * vec3(.55, .55, .45) + 3.);
        // the fine lines a break leaves behind, all running out from the origin
        float fine = isFloor ? n3(vec3(p.x * 5., 1., p.z * .7)) : n3(vec3(a * 190., r * .55, side)), coarse = isFloor ? fine : n3(vec3(a * 52., r * .22, side + 4.));
        vec3 across = isFloor ? vec3(1, 0, 0) : normalize(vec3(0, p.z, -p.y));
        // splinters on the splinters: too small to be real shapes, so only the light knows about them
        vec2 chip = vec2(floor((a + .02 * sin(r * .4 + (side - 6.) * .67)) / BAND * 4. + .3 * sin(r * 1.7)), floor(r / SEG * 3.3 + h1(vec2(floor(a / BAND * 4.), side)) * 5.));
        float c1 = h1(chip + side), c2 = h1(chip * 1.7 + side + 3.), chips = isFloor ? 0. : smoothstep(.08, .4, ro_);
        n = normalize(n + across * ((fine - .5) * .5 + (coarse - .5) * .45) * (.12 + ro_) + (across * (c1 - .5) + normalize(vec3(0, p.y, p.z)) * (c2 - .5)) * .85 * chips);
        // stress locked in the glass: it gathers at the edges of the splinters and in rings round the origin
        float edge = isFloor ? 0. : exp(-s.y * 9.) * ro_, order = uShift + .045 * r + (isFloor ? .3 : s.x * .55) + edge * .35 + cloud * .5 + .03 * sin(uTime * .4 + r) + wave * 2.4;
        float rings = (1. - ro_) * .5 * (.5 + .5 * cos(r * 5.5));
        vec3 band = fringe(order + rings * .4 + (coarse - .5) * .22 + (c1 - .5) * .3 * chips), glass = mix(vec3(.03, .028, .045), band, .26 + .3 * coarse) * (1. + (c2 - .5) * .7 * chips);
        float ao = isFloor ? smoothstep(-.2, .9, w) * .7 + .3 : mix(.3, 1., s.x) * (.45 + .55 * smoothstep(0., .25, s.y)) + (1. - ro_) * .5;
        ao = min(ao, 1.);
        float lam = max(dot(n, L), 0.), spec = pow(max(dot(reflect(rd, n), L), 0.), mix(90., 26., ro_));
        col = glass * (uLampC * (lam * 2.9 + .35) / (1. + .32 * l2) + uKey * key * .66 + band * .05) * ao;
        col += band * edge * (.45 + .4 * coarse + .3 * c1) * (uLampC * 1.2 / (1. + .2 * l2) + uKey * (key * .4 + .02)) + (isFloor ? 0. : exp(-s.y * 70.)) * ro_ * (uLampC * .4 / (1. + .1 * l2) + uKey * key * .25) * (.4 + fine);
        col += uLampC * spec * 1.5 / (1. + .12 * l2) + uKey * key * pow(max(dot(reflect(rd, n), normalize(vec3(-.25 * sign(p.x), 1., -.15))), 0.), 14.) * .5;
        col += band * rings * .1 * exp(-r * .2) + band * wave * (.9 + edge);
        // the visitor's own light
        col += vec3(1., .93, .84) * torch * (glass * (.5 + 2.4 * max(dot(n, -T), 0.)) * (.4 + .6 * ao) + band * .07 + .5 * pow(max(dot(reflect(T, n), -rd), 0.), 40.));
        if (uFlood > 0. && !isFloor) col += vec3(1., .93, .8) * smoothstep(.024, .008, abs(p.y - uMan.y - .62)) * step(.4, fract(p.z * 1.4)) * 1.1; // the cap it runs past
        shine = isFloor ? .1 + .55 * fres : (.04 + .5 * fres) * (1. - .75 * ro_) + (1. - ro_) * .22;
        vec3 paint = words(p);
        ink = offFloor ? paint.x : 0.;
        if (offFloor) col *= 1. - .62 * min(paint.z * 1.6, 1.);
        col += vec3(1., .8, .48) * paint.y * min(torch * 2.2, 1.) * .9;
        col = mix(col, vec3(.98, .95, .9) * (.74 + .2 * ao + .06 * fine) + uLampC * lam * .25 / (1. + .1 * l2), ink * .96);
        shine *= 1. - ink;
        if (ray == 0) offFloor = isFloor;
      }
      // light from far below, where the slabs have gone
      if (uGap > .001) { float deep = floorY(p.z) - .16 - p.y; if (deep > 0.) col += (vec3(.10, .26, .95) * (1. - exp(-deep * .4)) + vec3(.35, .55, 1.) * exp(-deep * 2.5)) * uGap * .8 * (1. - ink); }
      col = mix(uFog, col, exp(-t * .036 * (1. - .85 * ink)));
    }
    vec3 toLamp = uLamp - ro; float along = dot(toLamp, rd);
    if (along > 0. && along < t + .3) { float c = length(toLamp - rd * along); col += uLampC * (.012 / (c * c + .012) + .02 / (c + .25)); }
    // the origin itself: one small bright flaw
    float alongO = dot(-ro, rd);
    if (alongO > 0. && alongO < t + 1.) { float c = length(-ro - rd * alongO); col += vec3(1., .93, .8) * (.02 / (c * c + .01) + .05 / (c + .3)) * exp(-alongO * .05) * 1.4; }
    sum += keep * col;
    if (!hit || shine < .035) break;
    keep *= shine * mix(vec3(1), fringe(uShift + .6), .35);
    ro = p + n * .02; rd = reflect(rd, n);
  }
  frag = vec4(max(sum, 0.), first);
}`;

// Turns the small, jittered pictures of the last frames into one sharp picture.
const settle = `#version 300 es
precision highp float;
uniform sampler2D uNow, uWas; uniform vec2 uRes, uLow, uJit; uniform vec3 uC, uOldC; uniform mat3 uM, uOldM; uniform float uF, uOldF, uNew;
out vec4 frag;
vec3 squash(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); }
vec3 cubic(vec2 u){
  vec2 p = u * uRes, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2;
  vec2 m = (c + w2 / w) / uRes, a = (c - 1.) / uRes, b = (c + 2.) / uRes;
  vec4 s = vec4(texture(uWas, vec2(m.x, a.y)).rgb, 1.) * w.x * w0.y + vec4(texture(uWas, vec2(a.x, m.y)).rgb, 1.) * w0.x * w.y + vec4(texture(uWas, m).rgb, 1.) * w.x * w.y + vec4(texture(uWas, vec2(b.x, m.y)).rgb, 1.) * w3.x * w.y + vec4(texture(uWas, vec2(m.x, b.y)).rgb, 1.) * w.x * w3.y;
  return max(s.rgb / s.a, 0.);
}
void main(){
  vec2 u = gl_FragCoord.xy / uRes, lp = u * uLow - uJit; ivec2 c = ivec2(floor(lp)), hi = ivec2(uLow) - 1;
  vec3 sum = vec3(0), m1 = vec3(0), m2 = vec3(0); float ws = 0., z = 1e4, near = 0.;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec4 t = texelFetch(uNow, clamp(c + ivec2(x, y), ivec2(0), hi), 0); vec3 a = squash(t.rgb);
    vec2 d = vec2(c + ivec2(x, y)) + .5 - lp; float w = exp(-2.6 * dot(d, d));
    sum += a * w; ws += w; near = max(near, w); m1 += a; m2 += a * a; z = min(z, t.a);
  }
  vec3 cur = sum / ws; m1 /= 9.; vec3 sd = sqrt(max(m2 / 9. - m1 * m1, 0.));
  vec2 v = (u * 2. - 1.) * vec2(uRes.x / uRes.y, 1); vec3 w = uC + normalize(uM * vec3(v, -uF)) * z - uOldC, l = transpose(uOldM) * w;
  vec2 pu = l.xy / max(-l.z, .001) * uOldF / vec2(uRes.x / uRes.y, 1) * .5 + .5;
  float ok = (1. - uNew) * step(l.z, -.001) * step(0., pu.x) * step(pu.x, 1.) * step(0., pu.y) * step(pu.y, 1.), moved = length((pu - u) * uRes);
  vec3 h = clamp(cubic(pu), m1 - sd * 1.35 - .004, m1 + sd * 1.35 + .004);
  frag = vec4(mix(h, cur, mix(1., clamp(.03 + .14 * near + moved * .012, .03, .35), ok)), 1);
}`;

const grade = `#version 300 es
precision highp float;
uniform sampler2D uPic; uniform vec2 uRes; uniform float uTime, uGrain, uWhite, uSlip, uFlash; uniform vec3 uFlare, uFlareC;
out vec4 frag;
vec3 get(vec2 u){ vec3 c = texture(uPic, u).rgb; return c / max(1. - max(c.r, max(c.g, c.b)), .02); }
void main(){
  vec2 u = gl_FragCoord.xy / uRes; float roll = u.y + uSlip, seam = uSlip > .001 ? smoothstep(.03, .02, abs(roll - 1.)) : 0.; u.y = fract(roll); // the film slips in its gate
  vec2 c = u - .5, px = 1. / uRes; float r = dot(c, c), k = (.003 + uFlash * .012) * r * 4.;
  vec3 a = vec3(get(u + c * k).r, get(u).g, get(u - c * k).b), n = get(u + vec2(px.x, 0)) + get(u - vec2(px.x, 0)) + get(u + vec2(0, px.y)) + get(u - vec2(0, px.y));
  a = max(a + (a - n * .25) * .35, 0.); a *= 1. - r * .7;
  vec2 f = (u - uFlare.xy) * vec2(uRes.x / uRes.y, 1.); // the streak a wide film lens draws through a lamp
  a += uFlareC * uFlare.z * (exp(-abs(f.y) * 230.) * exp(-abs(f.x) * 3.2) * .3 + exp(-dot(f, f) * 26.) * .06) + uFlash * .12;
  a = a * (2.51 * a + .03) / (a * (2.43 * a + .59) + .14); a = pow(clamp(a, 0., 1.), vec3(.4545)); a = mix(a, a * a * (3. - 2. * a), .5);
  float q = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 91., vec2(12.9898, 78.233))) * 43758.5453);
  a += (q - .5) * .04 * uGrain * (1. - a.g * .8);
  frag = vec4(mix(a * (1. - seam), vec3(.953, .945, .969), uWhite), 1.);
}`;

const D = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const floorY = (z) => 0.085 * z - 1.75;
const halton = (i, b) => { let f = 1, r = 0; for (; i; i = (i / b) | 0) { f /= b; r += f * (i % b); } return r - 0.5; };
// columns: right, up, back
const turn = (yaw, pitch, roll) => {
  const [a, b, c] = [yaw * D, pitch * D, roll * D], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  const X = [ca, 0, -sa], Y = [sa * sb, cb, ca * sb], Z = [sa * cb, -sb, ca * cb];
  return [X.map((x, i) => x * cc + Y[i] * sc), X.map((x, i) => -x * sc + Y[i] * cc), Z];
};

// Where the camera stops: how far from the origin, side, height above the floor, yaw, pitch, roll, field of view, then where the
// walker stands (ahead, side), then the scene's own light: sky, fog, lamp, and where the glass colours start.
const STOPS = [
  { z: 54, x: 0.2, h: 1.7, yaw: 4, pitch: 9, roll: 0, fov: 66, a: 6.4, s: 0.5, key: [0.62, 0.66, 1.15], fog: [0.012, 0.011, 0.03], lamp: [1, 0.66, 0.36], shift: 1.45 },
  { z: 44, x: -0.6, h: 3.3, yaw: -9, pitch: -9, roll: -3, fov: 66, a: 4.6, s: -0.2, key: [0.4, 0.62, 1.35], fog: [0.006, 0.013, 0.038], lamp: [1, 0.7, 0.42], shift: 1.35 },
  { z: 34, x: 0.5, h: 1.3, yaw: 26, pitch: 12, roll: 3, fov: 68, a: 5.4, s: 0.85, key: [1.25, 0.78, 0.4], fog: [0.036, 0.018, 0.008], lamp: [1, 0.62, 0.3], shift: 0.62 },
  { z: 25, x: -0.4, h: 1.7, yaw: -26, pitch: 9, roll: -4, fov: 68, a: 5.2, s: -0.5, key: [1.2, 0.42, 0.6], fog: [0.034, 0.007, 0.018], lamp: [1, 0.5, 0.34], shift: 0.42 },
  { z: 17, x: 0.3, h: 1.4, yaw: 24, pitch: 11, roll: 3, fov: 68, a: 5, s: 0.5, key: [0.32, 0.95, 0.95], fog: [0.004, 0.026, 0.03], lamp: [1, 0.8, 0.56], shift: 0.32 },
  { z: 8.5, x: 0, h: 1.5, yaw: 0, pitch: 6, roll: 0, fov: 62, a: 4.2, s: 0.55, key: [1, 0.97, 0.98], fog: [0.04, 0.037, 0.042], lamp: [1, 0.86, 0.68], shift: 0.7 },
];
export const COUNT = STOPS.length;
const START = { ...STOPS[0], z: 65, h: 10.5, pitch: -44, roll: -14, fov: 74 }, END = { ...STOPS[COUNT - 1], z: 1.2, pitch: 0, fov: 50, a: 4.2 };
const KEYS = [START, ...STOPS, END];
// how the camera travels from one stop to the next: down by the floor, up on a crane, past his shoulder, running, creeping
const SHOTS = [
  { yaw: 10 },
  { h: -0.95, pitch: 13, roll: 9, fov: 10 },
  { h: 3.4, pitch: -24, fov: 6 },
  { a: -2.6, x: -0.5, yaw: 14, roll: -7, fov: 12 },
  { roll: 17, h: -0.5, fov: 22, a: 1.4 },
  { h: -0.9, pitch: 8, x: 0.4, a: -1 },
  { fov: 14 },
];
const between = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? a[k].map((v, i) => mix(v, b[k][i], t)) : mix(a[k], b[k], t)]));
// at: -1 is the way in, 0 to COUNT - 1 are the stops, COUNT is the way out
const pose = (at) => {
  const x = Math.min(Math.max(at + 1, 0), KEYS.length - 1.0001), i = x | 0, k = between(KEYS[i], KEYS[i + 1], smooth(x - i)), way = SHOTS[i];
  if (way) { const bump = Math.sin(Math.PI * smooth(x - i)) ** 2; for (const n in way) k[n] += way[n] * bump; }
  return k;
};
// aspect: on a tall screen a turn to the side would lose the walker; on a very wide one the full lens would stretch the edges
const eye = (k, look, sway, aspect) => ({
  C: [k.x + look[0] * 0.06 + sway[0], floorY(k.z) + k.h + look[1] * 0.07 + sway[1], k.z],
  M: turn(k.yaw * Math.min(1, (aspect / 1.7) ** 2) - look[0], k.pitch + look[1], k.roll + sway[0] * 14),
  F: 1 / Math.tan((k.fov * mix(1, 0.8, Math.min(Math.max((aspect - 1.7) / 0.7, 0), 1)) * D) / 2),
});

export class CrackScene {
  constructor(canvas, lines, notes = []) {
    const g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!g || !g.getExtension('EXT_color_buffer_float')) throw new Error('no WebGL 2');
    this.canvas = canvas;
    this.g = g;
    this.lines = lines;
    this.notes = notes;
    this.hits = [];
    this.face = 0;
    this.q = 1; // share of the usual number of rays, see easeOff
    this.fresh = true;
    this.shot = 0;
    this.stride = 0;
    this.swing = 0;
    this.painted = -1;
  }

  async load() {
    const { g } = this, wait = g.getExtension('KHR_parallel_shader_compile');
    this.programs = [scene, settle, grade].map((frag) => {
      const p = g.createProgram();
      for (const [type, source] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]]) {
        const s = g.createShader(type);
        g.shaderSource(s, source);
        g.compileShader(s);
        g.attachShader(p, s);
      }
      g.linkProgram(p);
      return p;
    });
    await document.fonts.load('800 100px "Anek Latin"');
    // asking for the result too early freezes the page until the driver is done
    while (wait && !g.isContextLost() && !this.programs.every((p) => g.getProgramParameter(p, wait.COMPLETION_STATUS_KHR))) await new Promise((r) => { setTimeout(r, 60); });
    this.at = this.programs.map((p) => {
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(`crack shader: ${g.getAttachedShaders(p)?.map((s) => g.getShaderInfoLog(s)).join('') || 'context lost'}`);
      const names = {};
      for (let i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i--;) { const { name } = g.getActiveUniform(p, i); names[name] = g.getUniformLocation(p, name); }
      return names;
    });
    const texture = (min) => {
      const t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      for (const [k, v] of [[g.TEXTURE_MIN_FILTER, min], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
      return t;
    };
    this.targets = [0, 1, 2].map(() => ({ tex: texture(g.LINEAR), fb: g.createFramebuffer() })); // the small picture, and two that take turns being "last frame"
    this.words = texture(g.LINEAR_MIPMAP_LINEAR);
  }

  #buffer({ tex, fb }, w, h) {
    const { g } = this;
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null);
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
  }

  resize(w, h) {
    const d = Math.min(window.devicePixelRatio || 1, 1.5), W = Math.round(w * d), H = Math.round(h * d);
    if (this.canvas.width !== W || this.canvas.height !== H || !this.low) {
      this.canvas.width = W;
      this.canvas.height = H;
      this.#buffer(this.targets[1], W, H);
      this.#buffer(this.targets[2], W, H);
      this.painted = -1;
    }
    this.low = [Math.max(160, Math.round(W * 0.54 * this.q)), Math.max(160, Math.round(H * 0.54 * this.q))];
    this.#buffer(this.targets[0], ...this.low);
    this.fresh = true;
  }

  // the line as it looks from its one reading spot; the shader throws it on to whatever is there
  #paint(i) {
    const { g } = this, wide = this.canvas.width > this.canvas.height, c = document.createElement('canvas').getContext('2d');
    const w = (c.canvas.width = wide ? 2048 : 1152), h = (c.canvas.height = Math.min(2048, Math.round((w * this.canvas.height) / this.canvas.width)));
    const font = (s) => { c.font = `800 ${s}px "Anek Latin", sans-serif`; c.letterSpacing = `${-0.035 * s}px`; };
    font(100);
    const words = this.lines[i].split(' ');
    let best = null;
    for (let n = 1; n <= Math.min(5, words.length); n++) {
      // the split into n rows whose widest row is narrowest
      const split = (from, rows) => {
        if (rows === 1) { const row = words.slice(from).join(' '); return [[row], c.measureText(row).width]; }
        let r = null;
        for (let e = from + 1; e <= words.length - rows + 1; e++) {
          const row = words.slice(from, e).join(' '), [rest, wd] = split(e, rows - 1), m = Math.max(c.measureText(row).width, wd);
          if (!r || m < r[1]) r = [[row, ...rest], m];
        }
        return r;
      };
      const [rows, widest] = split(0, n), size = Math.min(((w * (wide ? 0.77 : 0.82)) / widest) * 100, (h * (wide ? 0.56 : 0.5)) / (n * 0.86)); // clear of the wheel and of the walker
      if (!best || size > best.size) best = { rows, size };
    }
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    font(best.size);
    best.rows.forEach((row, n) => c.fillText(row, w * (wide ? 0.075 : 0.055), h * (wide ? 0.115 : 0.1) + (n + 0.78) * best.size * 0.86));
    c.fillStyle = '#0f0'; // read as a second layer, see words() in the shader
    c.font = `600 ${h * 0.05}px ui-monospace, Consolas, monospace`;
    c.letterSpacing = '0px';
    if (wide) this.notes[i]?.forEach((note, n) => c.fillText(note, w * (n % 2 ? 0.62 : 0.055), h * (n % 2 ? 0.88 : 0.8)));
    g.bindTexture(g.TEXTURE_2D, this.words);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c.canvas);
    g.generateMipmap(g.TEXTURE_2D);
    this.painted = i;
  }

  // The visitor hits the glass at this point of the screen (-1 to 1 both ways). The blow runs out from where their hand lands.
  strike(x, y, power) {
    if (!this.old) return;
    const { C, M: [X, Y, Z], F } = this.old, v = [(x * this.canvas.width) / this.canvas.height, y, -F], l = Math.hypot(...v);
    const d = [0, 1, 2].map((k) => (X[k] * v[0] + Y[k] * v[1] + Z[k] * v[2]) / l);
    let p = C;
    for (let t = 0.4; t < 30; t += 0.12) {
      p = C.map((c, k) => c + d[k] * t);
      const r = Math.hypot(p[1], p[2]), stick = 0.75 * smooth(Math.min(Math.max((r - 3.5) / 26.5, 0), 1));
      if (Math.abs(p[0]) > 1.5 + 0.04 * r - stick || p[1] < floorY(p[2])) break;
    }
    this.hits = [{ p, age: 0, power }, ...this.hits].slice(0, 2);
  }

  // What direct() in crackFilm.js says, plus the visitor. look: the pointer, -1 to 1 both ways. hold: how hard they are pressing
  // right now, 0 to 1. torch: how bright their light is.
  render({ at, ink = 0, white = 0, gap = 0, flood = 0, spike = 0, heal = 0, leap = 0, slip = 0, look = [0, 0], hold = 0, torch = 1, t = 0, dt = 0.016, grain = 1, still = false }) {
    const { g } = this, [now, was, out] = this.at, line = Math.min(Math.max(Math.round(at), 0), COUNT - 1);
    if (this.painted !== line) this.#paint(line);
    this.hits.forEach((h) => { h.age += dt; });
    this.hits = this.hits.filter((h) => h.age < 2.6);
    const blow = this.hits.reduce((sum, h) => sum + h.power * Math.exp(-h.age * 5), 0), shake = blow * 0.05 + spike * 0.012 + hold * 0.008 + slip * 0.1;
    const k = pose(at), breath = still ? 0 : 1;
    const sway = [breath * (Math.sin(t * 0.62) * 0.02 + shake * Math.sin(t * 71)), breath * (Math.cos(t * 0.8) * 0.015 + Math.sin(this.stride * 2) * 0.035 * this.swing + shake * Math.cos(t * 83))];
    k.fov -= hold * 9 - blow * 4;
    k.z -= breath * 0.09 * Math.sin(t * 0.21); // the frame is never quite still
    const aspect = this.canvas.width / this.canvas.height, cam = eye(k, look, sway, aspect), spot = eye(STOPS[line], [0, 0], [0, 0], aspect);
    // the walker's legs move only as far as the visitor scrolls. Standing, he turns to where their light is.
    const z = k.z - k.a - leap, jump = Math.abs(leap - (this.leap ?? leap)) > 0.5, walked = this.z === undefined || jump ? 0 : Math.abs(z - this.z);
    this.z = z;
    this.leap = leap;
    this.stride += walked * 2.9;
    this.swing = mix(this.swing, Math.min(1, (walked / Math.max(dt, 0.004)) * 0.6), 1 - Math.exp(-dt * 7));
    this.face = mix(this.face, still ? 0 : -look[0] * 0.7 * (1 - this.swing), 1 - Math.exp(-dt * 5));
    const man = [k.s, floorY(z) + 0.06, z], fc = Math.cos(this.face), fs = Math.sin(this.face);
    const lamp = [man[0] + 0.395 * fc - 0.3 * fs, man[1] + 1.29 + Math.sin(this.stride) * 0.02 * this.swing, z - 0.3 * fc - 0.395 * fs];
    // his own lamp turns on him
    const flicker = 1 - spike * (0.35 + 0.35 * Math.sin(t * 31) * Math.sin(t * 17.3)), lampC = k.lamp.map((c, n) => mix(c, [1.5, 0.1, 0.07][n], spike) * flicker);
    const ray = [(look[0] * aspect), look[1], -cam.F], rl = Math.hypot(...ray), beam = [0, 1, 2].map((n) => (cam.M[0][n] * ray[0] + cam.M[1][n] * ray[1] + cam.M[2][n] * ray[2]) / rl);
    const i = this.shot++, jit = [halton((i % 24) + 1, 2), halton((i % 24) + 1, 3)], bind = (unit, tex, loc) => { g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(loc, unit); };
    const { width: W, height: H } = this.canvas, [small, a, b] = this.targets, [prev, next] = i % 2 ? [a, b] : [b, a];

    g.useProgram(this.programs[0]);
    g.bindFramebuffer(g.FRAMEBUFFER, small.fb);
    g.viewport(0, 0, ...this.low);
    g.uniform2f(now.uRes, ...this.low);
    g.uniform2f(now.uJit, ...jit);
    g.uniform2f(now.uText, W / H, 1);
    for (const [name, v] of Object.entries({ uTime: t, uF: cam.F, uInk: ink, uTextF: spot.F, uStride: this.stride, uSwing: this.swing, uShift: k.shift, uWaves: this.hits.length ? 1 : 0, uGap: gap, uFlood: flood, uSpike: spike, uHeal: heal, uFace: this.face })) g.uniform1f(now[name], v);
    for (const [name, v] of Object.entries({ uC: cam.C, uTextC: spot.C, uMan: man, uLamp: lamp, uKey: k.key, uFog: k.fog, uLampC: lampC, uTorch: beam })) g.uniform3f(now[name], ...v);
    g.uniform1f(now.uTorchOn, torch);
    g.uniform4fv(now['uHit[0]'], [0, 1].flatMap((n) => (this.hits[n] ? [...this.hits[n].p, this.hits[n].age] : [0, 0, 0, -1])));
    g.uniform2f(now.uHitPow, this.hits[0]?.power ?? 0, this.hits[1]?.power ?? 0);
    g.uniformMatrix3fv(now.uM, false, cam.M.flat());
    g.uniformMatrix3fv(now.uTextM, false, spot.M.flat());
    bind(0, this.words, now.uWords);
    g.drawArrays(g.TRIANGLES, 0, 3);

    const old = this.old || cam;
    g.useProgram(this.programs[1]);
    g.bindFramebuffer(g.FRAMEBUFFER, next.fb);
    g.viewport(0, 0, W, H);
    bind(0, small.tex, was.uNow);
    bind(1, prev.tex, was.uWas);
    g.uniform2f(was.uRes, W, H);
    g.uniform2f(was.uLow, ...this.low);
    g.uniform2f(was.uJit, ...jit);
    g.uniform3f(was.uC, ...cam.C);
    g.uniform3f(was.uOldC, ...old.C);
    g.uniformMatrix3fv(was.uM, false, cam.M.flat());
    g.uniformMatrix3fv(was.uOldM, false, old.M.flat());
    g.uniform1f(was.uF, cam.F);
    g.uniform1f(was.uOldF, old.F);
    g.uniform1f(was.uNew, this.fresh ? 1 : 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    this.old = cam;
    this.fresh = false;

    g.useProgram(this.programs[2]);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    bind(0, next.tex, out.uPic);
    g.uniform2f(out.uRes, W, H);
    g.uniform1f(out.uTime, t);
    g.uniform1f(out.uGrain, grain);
    g.uniform1f(out.uWhite, white);
    g.uniform1f(out.uSlip, slip);
    g.uniform1f(out.uFlash, Math.min(1, blow * 0.5));
    // where his lamp is on the screen
    const to = lamp.map((c, n) => c - cam.C[n]), [lx, ly, lz] = cam.M.map((axis) => axis.reduce((sum, c, n) => sum + c * to[n], 0));
    g.uniform3f(out.uFlare, ((lx / -lz) * cam.F) / aspect / 2 + 0.5, ((ly / -lz) * cam.F) / 2 + 0.5, lz < -0.2 ? 1 : 0);
    g.uniform3f(out.uFlareC, ...lampC);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }

  dispose() {
    this.g.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
