import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { carMat } from './shader.js';

export const INK = 0x07090f, GLASS = 0x141b2b;
// Bausteine für die Automodelle: Dreiecksnetz mit Farben, Tuschekontur, Beschriftung
export class Mesh {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, col, o) {
    const A = new THREE.Vector3(...a), n = new THREE.Vector3(...b).sub(A).cross(new THREE.Vector3(...c).sub(A));
    const m = new THREE.Vector3((a[0] + b[0] + c[0]) / 3 - o[0], (a[1] + b[1] + c[1]) / 3 - o[1], (a[2] + b[2] + c[2]) / 3 - o[2]);
    if (n.lengthSq() < 1e-10) return;
    if (n.dot(m) < 0) [b, c] = [c, b];
    this.p.push(...a, ...b, ...c); const k = new THREE.Color(col); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b);
  }
  quad(a, b, c, d, col, o = [0, .6, 0]) { this.tri(a, b, c, col, o); this.tri(a, c, d, col, o); }
  box(w, h, l, x, y, z, col, top = 1) {
    const v = (i, j, k) => [x + (i * w * (j > 0 ? top : 1)) / 2, y + (j * h) / 2, z + (k * l) / 2], o = [x, y, z];
    const f = [[[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]],
      [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
    for (const q of f) this.quad(...q.map((e) => v(...e)), col, o);
  }
  // Rechteck innerhalb eines Vierecks, leicht nach aussen versetzt
  inset(q, u0, v0, u1, v1, col, off = .012, o = [0, .6, 0]) {
    const V = q.map((e) => new THREE.Vector3(...e)), at = (u, v) => V[0].clone().lerp(V[1], u).lerp(V[3].clone().lerp(V[2], u), v);
    const n = V[1].clone().sub(V[0]).cross(V[3].clone().sub(V[0])).normalize();
    if (n.dot(at(.5, .5).sub(new THREE.Vector3(...o))) < 0) n.negate();
    const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(u, v).addScaledVector(n, off).toArray());
    this.quad(...r, col, o); return r;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2)); g.computeVertexNormals(); return g;
  }
}
function hull(g, t) { // Tuschekontur: aufgeblähte Rückseite
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 200)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || new THREE.Vector3(); m.set(k, v.add(new THREE.Vector3().fromBufferAttribute(n, i))); }
  for (const v of m.values()) v.normalize();
  const o = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)); o[i * 3] = p.getX(i) + v.x * t; o[i * 3 + 1] = p.getY(i) + v.y * t; o[i * 3 + 2] = p.getZ(i) + v.z * t; }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(o, 3)); return h;
}
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
export const lineMat = new THREE.LineBasicMaterial({ color: INK });
export function add(group, m, t = .022, lines = true, crease = 0) {
  const flat = m.geo(), g = crease ? toCreasedNormals(flat, crease) : flat; group.add(new THREE.Mesh(g, carMat())); if (t) group.add(new THREE.Mesh(hull(g, t), inkMat));
  if (lines) group.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 24), lineMat));
}
export function label(text, w, h, ink, bg, font) {
  const c = document.createElement('canvas'); c.width = 256; c.height = (256 * h) / w; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 256, c.height); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(0, 0, 256, c.height); }
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font; x.fillText(text, 128, c.height / 2 + 4, 236);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
}

