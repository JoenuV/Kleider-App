import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carMat, wreckMat, rustMat } from './shader.js';
import { INK } from './carparts.js';
// Viele Autos auf einmal: jedes Modell wird zu wenigen Netzen verschmolzen und dann geteilt
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), line = new THREE.LineBasicMaterial({ color: INK }), plain = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), coal = new THREE.MeshBasicMaterial({ color: 0x0b0c12, side: THREE.DoubleSide });
let paint, burnt, rusty;
function bake(m) {
  m.cabin?.show(false); paint ??= carMat(); burnt ??= wreckMat(); rusty ??= rustMat(); m.lights(1); m.brake(false); m.pop?.(0); m.root.updateMatrixWorld(true); const inv = m.root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), sets = { car: [], ink: [], line: [], plain: [] }, tex = new Map();
  const walk = (o) => { if (!o.visible && o !== m.root) return; if (o.geometry) {
    const mat = o.material, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); const keep = (...n) => { for (const k of Object.keys(g.attributes)) if (!n.includes(k)) g.deleteAttribute(k); return g; };
    if (o.isLineSegments) sets.line.push(keep('position')); else if (mat.isShaderMaterial) sets.car.push(keep('position', 'normal', 'color')); else if (mat.map) { if (!tex.has(mat)) tex.set(mat, []); tex.get(mat).push(keep('position', 'uv')); } else if (mat.side === THREE.BackSide) sets.ink.push(keep('position'));
    else if (!mat.transparent || mat.opacity > .5) { const n = g.attributes.position.count, c = new Float32Array(n * 3), own = mat.vertexColors && g.attributes.color; for (let i = 0; i < n; i++) c.set(own ? [own.getX(i), own.getY(i), own.getZ(i)] : [mat.color.r, mat.color.g, mat.color.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); sets.plain.push(keep('position', 'color')); }
  } for (const c of o.children) walk(c); }; walk(m.root);
  const parts = [], put = (l, mat, k) => { if (l.length) parts.push({ g: mergeGeometries(l), mat, k }); }; put(sets.car, paint, 'car'); put(sets.plain, plain, 'flat'); put(sets.ink, ink, 'ink'); put(sets.line, line, 'line'); for (const [mat, l] of tex) { const own = mat.clone(); own.map = mat.map; put(l, own, 'flat'); } for (const p of parts) p.g.computeBoundingSphere(); return parts;
}
const MID = .62, e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), A = new THREE.Matrix4();
export class Crowd {
  // models: fertige Automodelle in der Reihenfolge der Arten von Mob
  constructor(scene, models) { this.scene = scene; this.models = models; this.kinds = []; this.pool = models.map(() => []); this.used = new Map(); this.rust = false; this.lamps = new Lamps(scene); }
  parts(k) { return (this.kinds[k] ??= bake(this.models[k])); }
  warm(l) { this.models.forEach((_, k) => (!l || l.includes(k)) && this.parts(k)); }
  take(k) { const p = this.pool[k].pop(); if (p) return p; const g = new THREE.Group(); g.matrixAutoUpdate = false; g.parts = this.parts(k).map(({ g: geo, mat, k: kind }) => { const m = new THREE.Mesh(geo, mat), o = kind === 'line' ? new THREE.LineSegments(geo, mat) : m; o.matrixAutoUpdate = false; o.kind = kind; o.own = mat; g.add(o); return o; }); this.scene.add(g); return g; }
  clear() { for (const [, u] of this.used) { u.g.visible = false; this.pool[u.k].push(u.g); } this.used.clear(); this.lamps.set([]); }
  update(cars, track, eye) {
    const seen = new Set(), glow = [];
    for (const c of cars) {
      let u = this.used.get(c.id); if (!u) { u = { g: this.take(c.kind), k: c.kind, black: null }; u.g.visible = true; this.used.set(c.id, u); } seen.add(c.id); const black = !!c.boom, near = (c.x - eye.x) ** 2 + (c.z - eye.z) ** 2 < 5200;
      if (u.black !== black || u.near !== near || u.rust !== this.rust) { u.rust = this.rust; u.black = black; u.near = near; for (const o of u.g.parts) { o.material = !black ? (this.rust && o.kind === 'car' ? rusty : o.own) : o.kind === 'car' ? burnt : o.kind === 'flat' ? coal : o.own; o.visible = near || (o.kind !== 'ink' && o.kind !== 'line'); } } // Konturen nur in der Nähe
      const g = c.fly ? 0 : (track.at(c.s + 2).y - c.y) / 2 * (c.back ? -1 : 1); e.set(c.rx + Math.atan(g), -c.phi, c.rz, 'YXZ'); q.setFromEuler(e); u.g.matrix.compose(v.set(c.x, c.y + c.h + MID, c.z), q, one).multiply(A.makeTranslation(0, -MID, 0)); u.g.matrixWorldNeedsUpdate = true;
      if (!c.boom) { const L = c.spec.box[0], W = c.spec.box[1] * .68; for (const x of [-W, W]) glow.push([v.set(x, c.back ? .72 : .78, c.back ? -L - .1 : L + .1).applyMatrix4(u.g.matrix).toArray(), c.back]); }
    }
    for (const [id, u] of this.used) if (!seen.has(id)) { u.g.visible = false; this.pool[u.k].push(u.g); this.used.delete(id); } this.lamps.set(this.day ? [] : glow);
  }
}
class Lamps { // Schein der Lampen in einem einzigen Zeichenaufruf: weiss kommt entgegen, rot fährt voraus
  constructor(scene, n = 64) {
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('w', new THREE.BufferAttribute(new Float32Array(n), 1)); this.n = n; this.u = { uS: { value: 500 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'attribute float w;uniform float uS;varying float k;void main(){k=w;vec4 p=modelViewMatrix*vec4(position,1.);float z=max(1.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=uS*(w>.5?.7+min(z,200.)*.012:.4+min(z,200.)*.007)/z;}', fragmentShader: 'varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=d<.22?1.:d<.5?.42:.16;gl_FragColor=vec4((k>.5?vec3(1.,.95,.75):vec3(1.,.12,.1))*a,1.);}' })); this.o.frustumCulled = false; this.o.renderOrder = 4; this.o.visible = false; scene.add(this.o);
  }
  set(l) { const P = this.g.attributes.position, W = this.g.attributes.w, n = Math.min(this.n, l.length); for (let i = 0; i < n; i++) { P.setXYZ(i, ...l[i][0]); W.setX(i, l[i][1] ? 1 : 0); } P.needsUpdate = W.needsUpdate = true; this.g.setDrawRange(0, n); this.o.visible = n > 0; }
}
