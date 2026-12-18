import {
  BufferAttribute, BufferGeometry, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three';

// "न", modelled in Blender. Each vertex carries a stress value from how thin the body is there.
const vert = /* glsl */ `
attribute float stress;
uniform vec3 uHit; uniform float uLoad, uTime;
varying vec3 vN, vV, vO; varying float vS, vL;
void main(){
  float d = distance(position, uHit);
  float l = uLoad * exp(-d * d * 5.);
  vec3 p = position - normal * l * .13 + normal * uLoad * .035 * sin(d * 9. - uTime * 9.) * exp(-d * 1.6);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vN = normalize(normalMatrix * normal); vV = -mv.xyz; vO = position; vS = stress; vL = l + uLoad * .25 * exp(-d * 1.5);
  gl_Position = projectionMatrix * mv;
}`;
const frag = /* glsl */ `
precision highp float;
uniform float uLight, uTime, uTwist;
varying vec3 vN, vV, vO; varying float vS, vL;
vec3 fringe(float order){
  vec3 x = order * .56 / vec3(.640, .545, .455);
  return .5 - .5 * cos(6.28318 * x) * exp(-x * x * .022);
}
float box(vec3 r, vec3 c, vec2 s){
  float f = dot(r, c); if (f <= 0.) return 0.;
  vec3 u = normalize(cross(c, vec3(0., 1., .01))), v = cross(u, c);
  vec2 q = abs(vec2(dot(r, u), dot(r, v)) / f) - s;
  return smoothstep(.12, -.04, max(q.x, q.y));
}
void main(){
  vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v, n);
  float nv = clamp(dot(n, v), 0., 1.);
  // at rest: clear plastic with a little colour at the edges. Pressing pushes it up the colour scale.
  float order = .2 + vS * .62 + (1. - nv) * .85 + vL * 2.7 + abs(uTwist) * .35 * abs(vO.y) + .06 * sin(vO.x * 2.4 + vO.y * 1.7 + uTime * .35);
  vec3 i = fringe(order);
  i = mix(vec3(dot(i, vec3(.3, .5, .2))), i, .72 + .28 * clamp(vL * 2., 0., 1.));
  float fres = pow(1. - nv, 3.);
  float soft = box(r, normalize(vec3(-.5, .8, .55)), vec2(.55, .16)) + box(r, normalize(vec3(.92, .12, .3)), vec2(.1, .9)) * .8 + box(r, normalize(vec3(-.9, -.3, .3)), vec2(.06, .7)) * .5;
  float sky = smoothstep(-.6, 1., r.y);
  vec3 dark = vec3(.045, .042, .06) + i * (.16 + .5 * smoothstep(.1, 1.3, order)) + sky * .09 + soft * .85 + fres * .3;
  vec3 light = vec3(.93, .925, .95) - i * (.1 + .42 * smoothstep(.1, 1.3, order)) - (1. - sky) * .12 - fres * .3 + soft * .3;
  gl_FragColor = vec4(mix(dark, light, uLight), 1.);
}`;

export class LetterScene {
  constructor(canvas) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(28, 1, 0.1, 30);
    this.camera.position.z = 6.4;
    this.u = { uHit: { value: new Vector3() }, uLoad: { value: 0 }, uTime: { value: 0 }, uLight: { value: 0 }, uTwist: { value: 0 } };
    this.ray = new Raycaster();
    this.ndc = new Vector2();
  }

  async load() {
    const buf = await (await fetch('/3d/na.bin')).arrayBuffer();
    const [V, F] = new Uint32Array(buf, 0, 2);
    const i16 = new Int16Array(buf.slice(8, 8 + V * 12));
    const i8 = new Int8Array(i16.buffer);
    const pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), st = new Float32Array(V);
    for (let i = 0; i < V; i++) {
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = (i16[i * 6 + k] / 32767) * 1.6;
        nor[i * 3 + k] = i8[i * 12 + 8 + k] / 127;
      }
      st[i] = i16[i * 6 + 3] / 32767;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('stress', new BufferAttribute(st, 1));
    g.setIndex(new BufferAttribute(new Uint16Array(buf.slice(8 + V * 12, 8 + V * 12 + F * 6)), 1));
    this.mesh = new Mesh(g, new ShaderMaterial({ uniforms: this.u, vertexShader: vert, fragmentShader: frag }));
    this.scene.add(this.mesh);
  }

  resize(w, h) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.z = w < h * 0.95 ? (6.4 * 0.95 * h) / w : 6.4;
    this.camera.updateProjectionMatrix();
  }

  // moves the load to the point under the pointer; returns false when it misses
  hit(x, y) {
    if (!this.mesh) return false;
    this.ray.setFromCamera(this.ndc.set(x, y), this.camera);
    const h = this.ray.intersectObject(this.mesh)[0];
    if (h) this.u.uHit.value.copy(this.mesh.worldToLocal(h.point));
    return Boolean(h);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.renderer.dispose();
  }
}
