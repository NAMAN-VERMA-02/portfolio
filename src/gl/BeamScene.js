import { LinearSRGBColorSpace, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { palette } from './palette.js';

// A glass bar squeezed between steel pins and rollers. The colours are not painted on: every pixel adds up the stress
// that each contact puts there (Flamant's solution for a point load on an edge) and shows the difference between the
// two principal stresses, which is what a polariscope makes visible.
const LOADS = 5; // four pins, and the pointer
const vert = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
const frag = /* glsl */ `
precision highp float;
uniform vec2 uRes, uBeam; // canvas size; top and height of the bar. All in device pixels.
uniform float uX[${LOADS}], uP[${LOADS}], uTime, uLight, uRod;
${palette}
float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
void main(){
  float h = uBeam.y;
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y - uBeam.x) / h; // bar units: y is 0 at its top, 1 at its bottom
  float px = 1. / h;

  // the bar gives a little under each contact
  float dent = 0., near = 0.;
  for (int i = 0; i < ${LOADS}; i++) {
    float d = p.x - uX[i] / h;
    dent += uP[i] * .045 / (1. + d * d * 26.);
    near += uP[i] / (1. + d * d * 5.);
  }
  float top = dent, bottom = 1. - dent * .55;
  float y = (p.y - top) / (bottom - top);

  float xx = 0., yy = 0., xy = 0., inY = clamp(y, 0., 1.);
  for (int i = 0; i < ${LOADS}; i++) {
    float d = p.x - uX[i] / h, a = inY + .07, b = 1.07 - inY;
    float ra = d * d + a * a, rb = d * d + b * b;
    float s = uP[i] * a / (ra * ra), t = uP[i] * b / (rb * rb);
    xx += (s + t) * d * d;
    yy += s * a * a + t * b * b;
    xy += (s * a - t * b) * d;
  }
  float order = .46 * sqrt((xx - yy) * (xx - yy) + 4. * xy * xy);
  float bevel = smoothstep(.13, 0., min(inY, 1. - inY));
  float lively = smoothstep(.06, .75, order);
  order += .1 + bevel * .5 + .035 * sin(p.x * 1.7 + uTime * .5) + .02 * sin(p.x * 4.1 - uTime * .3 + inY * 3.);
  // right at a contact the bands get finer than a pixel; there they melt into their average
  vec3 band = mix(fringe(order), vec3(.62, .53, .6), smoothstep(.8, 2.4, fwidth(order) * 3.55));
  float window = smoothstep(.1, .15, inY) * smoothstep(.27, .2, inY) * (.75 + .25 * sin(p.x * .9 + .6));
  float rim = smoothstep(.035, .0, min(inY, 1. - inY));
  vec3 darkGlass = vec3(.035, .033, .05) + band * mix(.27 + .4 * bevel, .94, lively) + window * .13 + rim * .3;
  vec3 lightGlass = vec3(.925, .92, .95) + (band - .95) * (.12 + .22 * bevel + .62 * lively) + window * .16 - rim * .16;
  float glass = smoothstep(-px, px, p.y - top) * smoothstep(-px, px, bottom - p.y);

  // coloured light that leaves the bar
  float away = max(top - p.y, p.y - bottom);
  vec3 spill = fringe(.35 + near * .75);
  float spilt = min(near, 1.6) * exp(-max(away, 0.) * 3.2) * (1. - glass);

  // steel: a pin above each load, a roller below it
  float steel = 0., tone = 0.;
  for (int i = 0; i < ${LOADS - 1}; i++) {
    float d = p.x - uX[i] / h, w = .155, lift = .42 * (1. - smoothstep(0., .12, uP[i]));
    float under = 0.;
    for (int k = 0; k < ${LOADS}; k++) { float e = (uX[i] - uX[k]) / h; under += uP[k] * .045 / (1. + e * e * 26.); }
    float tip = under - lift + .012, u = d / w;
    vec2 q = vec2(abs(d), p.y - tip) - vec2(w - .05, -.05);
    float pin = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .05;
    float inPin = smoothstep(px, -px, pin) * smoothstep(-uRod, -uRod * .35, p.y);
    float shine = exp(-pow((u + .42) * 3.4, 2.)) * .62 + exp(-pow((u - .62) * 5., 2.)) * .24 + .12;
    shine *= .93 + .07 * hash(vec2(floor(p.y * h / 1.5), float(i)));
    shine *= 1. - .55 * smoothstep(.012, .0, abs(p.y - tip + .17)); // the turned groove near the tip
    vec2 c = vec2(d, p.y - (1. - under * .55 + .15));
    float r = length(c), ang = atan(c.y, c.x);
    float inRoll = smoothstep(px, -px, r - .15);
    float disc = .16 + .4 * pow(abs(cos(ang - .9)), 9.) + .05 * sin(r * 260.) + .3 * smoothstep(.012, 0., abs(r - .138));
    disc = mix(disc, .04, smoothstep(px, -px, r - .034));
    tone = mix(tone, shine, inPin); steel = max(steel, inPin);
    tone = mix(tone, disc, inRoll); steel = max(steel, inRoll);
  }
  vec3 lit = spill * min(near, 1.4) * .34 * exp(-max(away, 0.) * 4.);
  vec3 darkSteel = tone * vec3(.92, .9, 1.) + lit, lightSteel = .42 + tone * .74 * vec3(.98, .97, 1.) + lit * .35 - .1;

  vec3 col = mix(darkGlass, lightGlass, uLight) * glass;
  float alpha = glass;
  float veil = spilt * mix(.0, .26, uLight);
  col += spill * mix(spilt * .3, veil, uLight); // adds light in the dark, tints the page in the light
  alpha = max(alpha, veil);
  steel *= 1. - glass;
  col = mix(col, mix(darkSteel, lightSteel, uLight), steel);
  alpha = max(alpha, steel);
  gl_FragColor = vec4(col, alpha);
}`;

export class BeamScene {
  constructor(canvas) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.u = {
      uRes: { value: new Vector2(1, 1) }, uBeam: { value: new Vector2(0, 1) }, uTime: { value: 0 }, uLight: { value: 0 }, uRod: { value: 1 },
      uX: { value: new Array(LOADS).fill(0) }, uP: { value: new Array(LOADS).fill(0) },
    };
    this.camera = new OrthographicCamera();
    this.scene = new Scene();
    this.mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: this.u, vertexShader: vert, fragmentShader: frag, blending: NoBlending, depthTest: false }));
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  warm() { return this.renderer.compileAsync(this.scene, this.camera); }

  // sizes and positions come in as CSS pixels
  resize(w, h, top, height, xs) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.u.uRes.value.set(w, h).multiplyScalar(this.dpr);
    this.u.uBeam.value.set(top, height).multiplyScalar(this.dpr);
    xs.forEach((x, i) => { this.u.uX.value[i] = x * this.dpr; });
  }

  pointAt(x) { this.u.uX.value[LOADS - 1] = x * this.dpr; }

  render() { this.renderer.render(this.scene, this.camera); }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.renderer.dispose();
  }
}
