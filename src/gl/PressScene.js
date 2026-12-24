import {
  BufferAttribute, BufferGeometry, Group, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer,
} from 'three';
import { fetchMesh, warmUp } from './fetchMesh.js';
import { palette } from './palette.js';

const look = /* glsl */ `
precision highp float;
uniform float uLight, uTime;
${palette}float box(vec3 r, vec3 c, vec2 s, float soft){
  float f = dot(r, c); if (f <= 0.) return 0.;
  vec3 u = normalize(cross(c, vec3(0., 1., .01))), v = cross(u, c);
  vec2 q = abs(vec2(dot(r, u), dot(r, v)) / f) - s;
  return smoothstep(soft, -soft * .3, max(q.x, q.y));
}`;

// Glass letters. uS is how far each is squashed; volume that leaves upwards goes sideways.
const glassVert = /* glsl */ `
attribute float weight;
uniform float uS, uLean, uPoke;
varying vec3 vN, vV, vO; varying float vW;
void main(){
  float up = (position.y + 1.) * .5, belly = sin(3.14159 * clamp(up, 0., 1.));
  vec3 p = position, n = normal;
  float w = 1. + uS * (.16 + .62 * belly), d = 1. + uS * (.4 + 1.5 * belly);
  p.x *= w; p.z *= d; p.y = -1. + up * 2. * (1. - uS);
  p.x += uLean * up * up;
  n = normalize(vec3(n.x / w, n.y / (1. - uS) - n.x * uLean * up, n.z / d));
  vec4 wp = modelMatrix * vec4(p, 1.), mv = viewMatrix * wp;
  vN = normalize(mat3(viewMatrix) * n); vV = -mv.xyz; vO = vec3(position.x, up, position.z); vW = weight;
  gl_Position = projectionMatrix * mv;
}`;
const glassFrag = look + /* glsl */ `
uniform float uS, uPoke;
varying vec3 vN, vV, vO; varying float vW;
void main(){
  vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n);
  float nv = clamp(dot(n, v), 0., 1.), s = max(uS, 0.) / .44;
  // stress gathers where the letter touches steel and where strokes meet
  float touch_ = exp(-vO.y * 5.) + exp(-(1. - vO.y) * 5.);
  float order = .16 + vW * .3 + (1. - nv) * 1.15 + uPoke * (.35 + vW * .8)
    + s * (.55 + 1.35 * vW + .95 * touch_ + .35 * sin(vO.x * 3.1 + vO.y * 5.2)) + abs(uS) * .5 + .05 * sin(uTime * .5 + vO.x * 2.);
  vec3 i = fringe(order);
  float lively = clamp(s * 1.3 + uPoke, 0., 1.);
  float fres = pow(1. - nv, 3.);
  float soft = box(r, normalize(vec3(-.4, .75, .6)), vec2(.7, .13), .1) + box(r, normalize(vec3(.95, .1, .35)), vec2(.09, 1.), .1) * .8 + box(r, normalize(vec3(-.95, -.1, .35)), vec2(.05, .8), .1) * .5;
  float sky = smoothstep(-.6, 1., r.y), on = smoothstep(.1, 1.2, order);
  // clear at rest: a dark body, lit edges, a ceiling reflected in the faces. Colour fills in with load.
  float edge = smoothstep(.15, .95, 1. - nv);
  float fill = mix(.26 + .54 * edge, .84, lively);
  vec3 dark = vec3(.035, .033, .05) + i * fill + sky * sky * .17 * (1. - .5 * lively) + soft * .95 + fres * .3;
  vec3 light = vec3(.93, .925, .95) + (i - .95) * (.1 + (.3 + .35 * edge + .25 * lively) * on) - (1. - sky) * .12 - fres * .32 + soft * .3;
  gl_FragColor = vec4(mix(dark, light, uLight), 1.);
}`;

const steelVert = /* glsl */ `
attribute float weight;
varying vec3 vN, vV, vP, vO; varying float vW;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.), mv = viewMatrix * wp;
  vN = normalize(mat3(viewMatrix) * normalize(mat3(modelMatrix) * normal)); vV = -mv.xyz; vP = wp.xyz; vO = position; vW = weight;
  gl_Position = projectionMatrix * mv;
}`;
const steelFrag = look + /* glsl */ `
uniform float uS, uSole;
varying vec3 vN, vV, vP, vO; varying float vW;
float h(float n){ return fract(sin(n * 91.345) * 47453.5453); }
void main(){
  vec3 n = normalize(vN), v = normalize(vV);
  float grain = h(floor(vO.y * 210.)) * .6 + h(floor(vO.y * 71.) + 7.) * .4; // brushed along its length
  n = normalize(n + vec3(0., (grain - .5) * .13, 0.));
  vec3 r = reflect(-v, n);
  float nv = clamp(dot(n, v), 0., 1.);
  float soft = box(r, normalize(vec3(-.4, .75, .6)), vec2(.9, .3), .5) + box(r, normalize(vec3(.1, .12, 1.)), vec2(1.3, .1), .34) * .3 + box(r, normalize(vec3(.95, .1, .35)), vec2(.2, 1.2), .4) * .6 + box(r, normalize(vec3(-.95, 0., .4)), vec2(.1, 1.), .3) * .4;
  float ao = mix(.35, 1., vW);
  float s = clamp(uS / .44, 0., 1.);
  // colour from the glass spills on to the steel beside it
  float near = exp(-abs(vP.y - uSole) * 2.1);
  vec3 spill = fringe(1.1 + s * 1.5 + .35 * sin(vP.x * .9) + (vP.y - uSole) * .8) * near * s;
  vec3 dark = (vec3(.20, .198, .225) * (.55 + .45 * n.y) + .055 + (grain - .5) * .022 + soft * vec3(.62, .61, .66) + pow(1. - nv, 3.) * .2) * ao + spill * .55;
  vec3 light = (vec3(.6, .6, .64) + .14 * n.y + soft * .3) * mix(.6, 1., ao) - (vec3(1.) - spill) * near * s * .12 + spill * .06;
  gl_FragColor = vec4(mix(dark, light, uLight), 1.);
}`;

function unpack(buf) {
  const head = new DataView(buf);
  let at = 4;
  return Array.from({ length: head.getUint32(0, true) }, () => {
    const V = head.getUint32(at, true), F = head.getUint32(at + 4, true), scale = head.getFloat32(at + 8, true), width = head.getFloat32(at + 12, true);
    at += 16;
    const i16 = new Int16Array(buf, at, V * 6), i8 = new Int8Array(buf, at, V * 12);
    const pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), wei = new Float32Array(V);
    for (let i = 0; i < V; i++) {
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = (i16[i * 6 + k] / 32767) * scale;
        nor[i * 3 + k] = i8[i * 12 + 8 + k] / 127;
      }
      wei[i] = i16[i * 6 + 3] / 32767;
    }
    at += V * 12;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('weight', new BufferAttribute(wei, 1));
    g.setIndex(new BufferAttribute(new Uint16Array(buf.slice(at, at + F * 6)), 1));
    at += F * 6 + (F % 2 ? 2 : 0);
    g.userData.width = width;
    return g;
  });
}

export class PressScene {
  constructor(canvas) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(24, 1, 0.1, 80);
    this.shared = { uLight: { value: 0 }, uTime: { value: 0 } };
  }

  async load() {
    const [name, press] = await Promise.all(['name', 'press'].map((f) => fetchMesh(f).then(unpack)));
    const order = [0, 1, 2, 1, 0]; // N A M A N
    const gap = 0.16;
    this.width = order.reduce((w, i) => w + name[i].userData.width, gap * 4);
    let x = -this.width / 2;
    this.letters = order.map((i) => {
      const w = name[i].userData.width;
      const u = { ...this.shared, uS: { value: 0 }, uLean: { value: 0 }, uPoke: { value: 0 } };
      const m = new Mesh(name[i], new ShaderMaterial({ uniforms: u, vertexShader: glassVert, fragmentShader: glassFrag }));
      m.position.x = x + w / 2;
      x += w + gap;
      this.scene.add(m);
      return { m, u, s: 0, v: 0, lean: 0, lv: 0 };
    });
    const steel = () => {
      const u = { ...this.shared, uS: { value: 0 }, uSole: { value: 0 } };
      const m = new Mesh(press[0], new ShaderMaterial({ uniforms: u, vertexShader: steelVert, fragmentShader: steelFrag }));
      const g = new Group();
      g.add(m);
      g.scale.x = (this.width + 1) / 9.2;
      this.scene.add(g);
      return { g, u };
    };
    this.top = steel();
    this.bed = steel();
    this.bed.g.rotation.z = Math.PI;
    this.bed.g.position.y = -1;
    this.geometries = [...name, ...press];
    await warmUp(this.renderer, this.scene, this.camera, [...this.letters.map((l) => l.m), this.top.g, this.bed.g]);
  }

  resize(w, h) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * (this.q ?? 1));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const t = Math.tan((12 * Math.PI) / 180);
    this.dist = Math.max((this.width / 2 + 0.55) / (t * (w / h) * 0.86), 2.5 / t);
    this.camera.updateProjectionMatrix();
  }

  // sole: height of the platen's underside. 1 touches the letters, -0.1 is fully down.
  step(dt, t, { sole, px, py, shake }) {
    const crush = Math.max(0, (1 - sole) / 2);
    this.letters.forEach((l, i) => {
      const steps = 3, h = dt / steps;
      for (let k = 0; k < steps; k++) {
        // soft body: free letters ring like jelly, pressed ones can't be taller than the gap
        l.v += (-(150 + i * 9) * l.s - 5.2 * l.v) * h;
        l.s += l.v * h;
        if (l.s < crush) { l.v = Math.max(l.v, 0); l.s = crush; }
        l.lv += (-120 * l.lean - 4.6 * l.lv) * h;
        l.lean += l.lv * h;
      }
      l.u.uS.value = l.s;
      l.u.uLean.value = l.lean + (crush > 0.02 ? 0 : px * 0.06);
      const d = (px * this.width * 0.62 - l.m.position.x) / 1.1;
      l.u.uPoke.value += (Math.exp(-d * d) * 0.5 - l.u.uPoke.value) * Math.min(1, dt * 7);
    });
    this.top.g.position.y = sole;
    for (const p of [this.top, this.bed]) p.u.uS.value = crush;
    this.top.u.uSole.value = sole;
    this.bed.u.uSole.value = -1;
    this.shared.uTime.value = t;
    const c = this.camera;
    c.position.set(px * 1.5 + shake * Math.sin(t * 91) * 0.12, 1.15 + py * 0.7 + shake * Math.cos(t * 77) * 0.14, this.dist);
    c.lookAt(shake * Math.sin(t * 63) * 0.05, 0.16, 0);
  }

  // the platen has just let go
  kick() {
    this.letters.forEach((l, i) => { l.lv += (i - 2) * 0.55 + (i % 2 ? 0.8 : -0.8); });
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.scene.traverse((o) => o.material?.dispose());
    this.geometries?.forEach((g) => g.dispose());
    this.renderer.dispose();
  }
}
