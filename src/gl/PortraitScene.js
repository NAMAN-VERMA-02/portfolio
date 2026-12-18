import {
  BufferAttribute, BufferGeometry, Color, DataTexture, LinearSRGBColorSpace, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene,
  ShaderMaterial, Texture, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, NoColorSpace, LinearFilter,
} from 'three';
import { common } from './glsl.js';

const backdropFrag = common + /* glsl */ `
uniform sampler2D uMapA, uMapB;
uniform vec3 uBgDark, uBgLight;
varying vec2 vP;
// distance from the silhouette, continued past the edge of the map
float outside(sampler2D m, vec4 P){
  vec2 q = (vP - P.xy) / P.z;                       // portrait heights, x from centre, y from bottom
  vec2 uv = vec2((q.x + 1.) / 2., q.y / 1.4);
  vec2 c = clamp(uv, vec2(.004), vec2(.996));
  vec2 e = vec2(.006, .0);
  float d = (texture2D(m, c).g * 2. + texture2D(m, c + e).g + texture2D(m, c - e).g + texture2D(m, c + e.yx).g + texture2D(m, c - e.yx).g) / 6.;
  return d * .8 + length((uv - c) * vec2(2., 1.4));
}
float within(sampler2D m, vec4 P){
  vec2 q = (vP - P.xy) / P.z;
  vec2 uv = vec2((q.x + 1.) / 2., q.y / 1.4);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
  return smoothstep(.1, .26, texture2D(m, uv).b);
}
void main(){
  float w = vnoise(vP * 2.1 + uTime * .06) - .5 + (vnoise(vP * 4.3 - uTime * .05) - .5) * .4;
  float load = 1. + uHold * 1.7;
  float calm = 1. - uBreak * .72;
  float a = outside(uMapA, uA) * (1. + w * .9), b = outside(uMapB, uB) * (1. + w * .9);
  float near = mix(a, b, smoothstep(.35, .65, uMix));
  float n = (.62 * exp(-near * 8.) + .7 * exp(-near * 2.4)) * load * calm;
  // point load under the pointer: stress falls as cos/r below the contact, so the lobes lean
  vec2 c = vP - uCur.xy; float r = length(c) + .001;
  float lobe = .45 + .55 * c.y * c.y / (r * r + .006);
  n += uCur.z * lobe * .05 / (r + .07);
  // bright where the stress is, quiet where the words are
  vec3 i = fringe(n);
  float k = smoothstep(.08, 1.05, n);
  float body = mix(within(uMapA, uA), within(uMapB, uB), smoothstep(.35, .65, uMix));
  // the glow ends where the portrait does, wherever that is on the screen
  float knee = mix((vP.y - uA.y) / uA.z, (vP.y - uB.y) / uB.z, smoothstep(.35, .65, uMix));
  k *= (1. - uBreak * .7) * mix(.4, 1., smoothstep(.5, uAspect < .85 ? .2 : .34, vP.y)); // quiet behind the links
  k *= smoothstep(-.04, .42, knee) * (1. - body * (1. - max(uBreak, smoothstep(0., .6, uHold))));
  vec3 dark = mix(uBgDark, i, k * .86);
  vec3 light = mix(uBgLight, mix(i, vec3(1.), .12), k * .8);
  gl_FragColor = vec4(mix(dark, light, uLight), 1.);
}`;
// the glow is soft, so it is drawn small and stretched; fine noise hides the steps
const stretchFrag = common + /* glsl */ `
uniform sampler2D uGlow; varying vec2 vP;
void main(){ gl_FragColor = vec4(texture2D(uGlow, vP / vec2(uAspect, 1.) + .5).rgb + (hash(gl_FragCoord.xy) - .5) / 90., 1.); }`;
const coverVert = 'uniform float uAspect; varying vec2 vP; void main(){ vP = position.xy * vec2(uAspect, 1.) * .5; gl_Position = vec4(position.xy, 0., 1.); }';

const planeVert = common + /* glsl */ `
uniform sampler2D uMap; uniform vec4 uP;
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * vec4(place(uv, texture2D(uMap, mapUv(uv)).r, uP), 1.);
}`;
const planeFrag = common + /* glsl */ `
uniform sampler2D uTex, uMap, uGrit; uniform float uShow;
varying vec2 vUv;
void main(){
  vec4 t = texture2D(uTex, vUv);
  float f = uBreak + uHold > .004 ? broken(vUv, texture2D(uGrit, vUv).r) : 0.;
  float in_ = texture2D(uMap, mapUv(vUv)).b;
  vec2 d = (vUv - uHit) * vec2(.8, 1.); float r = length(d);
  float s = uHold * exp(-r * r / .09);
  vec3 col = t.rgb;
  float rim = (1. - smoothstep(0., .1, in_)) * .1;
  col = mix(col, col * .45 + fringe(2.5 + in_ * 5. + uHold * 2.) * .6, rim);
  col = mix(col, col * .4 + fringe(s * 3.4) * .75, clamp(s, 0., 1.) * .55);
  float a = t.a * (1. - smoothstep(.015, .09, f)) * foot(vUv.y) * uShow;
  if (a < .004) discard;
  gl_FragColor = vec4(col, a);
}`;

const grainVert = common + /* glsl */ `
uniform sampler2D uTexA, uTexB, uMapA, uMapB; uniform float uRows, uGrow;
attribute float grain;
varying vec4 vCol; varying float vF, vN;
void main(){
  vec2 uv = position.xy; float seed = position.z; float s2 = fract(seed * 91.7);
  float f = broken(uv, grain);
  if (f < .01) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
  float m = smoothstep(0., 1., uMix * 1.7 - s2 * .7);
  vec4 ca = texture2D(uTexA, uv), cb = texture2D(uTexB, uv);
  vec4 c = mix(ca, cb, m);
  vec3 p = mix(place(uv, texture2D(uMapA, mapUv(uv)).r, uA), place(uv, texture2D(uMapB, mapUv(uv)).r, uB), m);
  vec2 q = uv * 3.2 + vec2(uTime * .07, -uTime * .05);
  vec3 drift = vec3(vnoise(q + seed), vnoise(q + 17.3 - seed), vnoise(q + 41.)) * 2. - 1.;
  float g = clamp(uBreak * 1.75 - .6, 0., 1.);
  float amp = f * f * (.25 + seed * .9);
  p += drift * amp * vec3(.5, .5, .55);
  // fully loose, the grains ride long slow streams across the whole view
  float s3 = fract(seed * 37.1);
  float lane = (s2 - .5) * uAspect * 1.25 + sin(uTime * .05 + s3 * 6.283) * .12;
  vec2 q2 = vec2(lane * 1.1 + uTime * .03, s3 * 1.4);
  float wave = (vnoise(q2 + 5.) - .5) * 1.1 + (vnoise(q2 * 2.3 + 9.) - .5) * .4;
  vec3 stream = vec3(lane, wave + (s3 - .5) * (.18 + .75 * seed * seed), (seed - .35) * .9);
  p = mix(p, stream, g * f * .82);
  vec2 away = uv - uHit; p.xy += normalize(away + .0001) * uHold * f * (.05 + seed * .22);
  p.z += amp * .75 * seed;
  vec4 mv = viewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float size = mix(uA.z, uB.z, m) * uPx / uRows;
  gl_PointSize = max(1., uGrow * size * (1.3 - g * .1 + amp * 3.4 * s2 * s2 * s2) * 3. / -mv.z);
  float a = smoothstep(.25, .6, c.a) * smoothstep(.01, .06, f) * foot(uv.y) * (1. - g * .45 * s2) * mix(.18, 1., smoothstep(.5, .39, p.y)); // thin out behind the links
  vCol = vec4(c.rgb, a); vF = f; vN = .95 + p.x / uAspect * 1.15 + .62 * (vnoise(p.xy * 1.3 + vec2(uTime * .06, 3.)) - .5) + (seed - .5) * .2; // warm on the left, cool on the right
  if (a < .01) gl_Position = vec4(2., 2., 2., 1.);
}`;
const grainFrag = common + /* glsl */ `
varying vec4 vCol; varying float vF, vN;
void main(){
  vec2 d = gl_PointCoord - .5;
  if (vF > .12 && dot(d, d) > .25) discard;
  vec3 fr = fringe(vN) * .9 + .06;
  gl_FragColor = vec4(mix(vCol.rgb, mix(fr, fr * .84, uLight), clamp(vF * 1.1, 0., .8)), vCol.a);
}`;

// Patchy noise that decides which part lets go first. The photo and the grains must agree on it, so it is made once here.
const val = (x, y) => { const i = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return i - Math.floor(i); };
const noise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (val(ix, iy) * (1 - sx) + val(ix + 1, iy) * sx) * (1 - sy) + (val(ix, iy + 1) * (1 - sx) + val(ix + 1, iy + 1) * sx) * sy;
};
const grit = (x, y) => noise(x * 5 + 3, y * 6 + 3) * 0.65 + noise(x * 24, y * 24) * 0.35;
function gritTexture(w = 144, h = 180) {
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) d.fill(grit(((i % w) + 0.5) / w, (Math.floor(i / w) + 0.5) / h) * 255, i * 4, i * 4 + 4);
  const t = new DataTexture(d, w, h);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

export const FOV = (2 * Math.atan(0.5 / 3) * 180) / Math.PI; // 1 world unit = 1 viewport height at z = 0

export class PortraitScene {
  constructor(canvas, cells, { rows = 360, dpr = 1.5 } = {}) {
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }));
    r.outputColorSpace = LinearSRGBColorSpace; // the photos are already display colours
    this.maxDpr = dpr;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(FOV, 1, 0.1, 20);
    this.camera.position.z = 3;
    const blank = new Texture();
    const u = (this.u = {
      uTime: { value: 0 }, uBreak: { value: 0 }, uMix: { value: 0 }, uHold: { value: 0 }, uHover: { value: 0 },
      uLight: { value: 0 }, uAspect: { value: 1 }, uPx: { value: 900 }, uRows: { value: rows }, uGrow: { value: 1 },
      uHit: { value: new Vector2(0.5, 0.7) }, uRot: { value: new Vector2() }, uCur: { value: new Vector3(0, 0, 0) },
      uA: { value: new Vector4(0, -0.5, 1, 0) }, uB: { value: new Vector4(0, -0.5, 1, 0) },
      uTexA: { value: blank }, uTexB: { value: blank }, uMapA: { value: blank }, uMapB: { value: blank },
      uBgDark: { value: new Color(0x0a0910).convertLinearToSRGB() }, uBgLight: { value: new Color(0xefeef2).convertLinearToSRGB() },
    });
    // glow pass
    this.glow = new WebGLRenderTarget(2, 2, { depthBuffer: false });
    this.glow.texture.colorSpace = NoColorSpace;
    this.glowScene = new Scene();
    const quad = new PlaneGeometry(2, 2);
    const source = new Mesh(quad, new ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: coverVert, fragmentShader: backdropFrag }));
    source.frustumCulled = false;
    this.glowScene.add(source);
    const back = new Mesh(quad, new ShaderMaterial({ uniforms: { ...u, uGlow: { value: this.glow.texture } }, depthTest: false, depthWrite: false, vertexShader: coverVert, fragmentShader: stretchFrag }));
    back.renderOrder = 0;
    const sheet = new PlaneGeometry(1, 1, 40, 50);
    this.grit = { value: gritTexture() };
    this.planes = ['A', 'B'].map((k) => {
      const m = new Mesh(sheet, new ShaderMaterial({
        uniforms: { ...u, uTex: u[`uTex${k}`], uMap: u[`uMap${k}`], uP: u[`u${k}`], uGrit: this.grit, uShow: { value: 1 } },
        vertexShader: planeVert, fragmentShader: planeFrag, transparent: true, depthTest: false, depthWrite: false,
      }));
      m.renderOrder = 1;
      return m;
    });
    const g = this.grainGeometry(rows, cells);
    this.grains = new Points(g, new ShaderMaterial({
      uniforms: u, vertexShader: grainVert, fragmentShader: grainFrag, transparent: true, depthTest: false, depthWrite: false,
    }));
    this.grains.renderOrder = 2;
    for (const o of [back, ...this.planes, this.grains]) {
      o.frustumCulled = false;
      this.scene.add(o);
    }
    this.cache = new Map();
  }

  // One grain per cell a portrait can use, in random order, so drawing fewer of them still covers everything.
  grainGeometry(rows, cells) {
    const cols = Math.round(rows * 0.8);
    const list = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const c = Math.floor((y / rows) * 360) * 288 + Math.floor((x / cols) * 288);
        if (cells[c >> 3] & (1 << (c & 7))) list.push([(x + 0.5) / cols, (y + 0.5) / rows]);
      }
    for (let i = list.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [list[i], list[j]] = [list[j], list[i]];
    }
    const pos = new Float32Array(list.length * 3), grain = new Float32Array(list.length);
    list.forEach(([x, y], i) => {
      pos.set([x, y, Math.random()], i * 3);
      grain[i] = grit(x, y);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('grain', new BufferAttribute(grain, 1));
    this.count = list.length;
    return g;
  }

  // Compile and draw everything once while the intro covers the page; otherwise the first break stalls.
  async warm() {
    const { uBreak } = this.u, was = uBreak.value;
    await Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.renderer.compileAsync(this.glowScene, this.camera)]);
    uBreak.value = 0.5;
    this.render();
    uBreak.value = was;
  }

  // 1 is full quality. Fewer, larger grains and a smaller canvas when a machine can't keep up.
  setQuality(q) {
    this.q = q;
    const n = Math.round(this.count * Math.min(1, q + 0.15));
    this.grains.geometry.setDrawRange(0, n);
    this.u.uGrow.value = Math.sqrt(this.count / n);
    this.resize(this.w, this.h);
  }

  load(name) {
    if (!this.cache.has(name)) {
      const l = new TextureLoader();
      const one = (src) => l.loadAsync(src).then((t) => {
        t.colorSpace = NoColorSpace;
        t.generateMipmaps = false;
        t.minFilter = t.magFilter = LinearFilter;
        this.renderer.initTexture(t);
        return t;
      });
      this.cache.set(name, Promise.all([one(`/portraits/${name}.webp`), one(`/portraits/${name}-map.webp`)]));
    }
    return this.cache.get(name);
  }

  async slot(k, name) {
    const [tex, map] = await this.load(name);
    this.u[`uTex${k}`].value = tex;
    this.u[`uMap${k}`].value = map;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    const d = Math.min(window.devicePixelRatio || 1, this.maxDpr) * (this.q ?? 1);
    this.glow.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    this.renderer.setPixelRatio(d);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.u.uAspect.value = w / h;
    this.u.uPx.value = h * d;
  }

  render() {
    const { uBreak, uMix, uHold } = this.u;
    this.grains.visible = uBreak.value > 0.004 || uHold.value > 0.01;
    this.planes[0].material.uniforms.uShow.value = uMix.value < 0.5 ? 1 : 0;
    this.planes[1].material.uniforms.uShow.value = uMix.value < 0.5 ? 0 : 1;
    this.renderer.setRenderTarget(this.glow);
    this.renderer.render(this.glowScene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.glow.dispose();
    this.grit.value.dispose();
    this.glowScene.children[0].material.dispose();
    this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    this.cache.forEach((p) => p.then((ts) => ts.forEach((t) => t.dispose())).catch(() => {}));
    this.renderer.dispose();
  }
}
