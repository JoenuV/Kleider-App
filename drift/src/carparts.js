import * as THREE from 'three';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carMat } from './shader.js';

export const INK = 0x07090f, GLASS = 0x141b2b;
// Bausteine für die Automodelle: Dreiecksnetz mit Farben, Tuschekontur, Beschriftung
export class Mesh {
  constructor() { this.p = []; this.c = []; this.bare = []; this.noHull = false; } // bare: Dreiecke ohne Kontur
  tri(a, b, c, col, o) {
    const A = new THREE.Vector3(...a), n = new THREE.Vector3(...b).sub(A).cross(new THREE.Vector3(...c).sub(A));
    const m = new THREE.Vector3((a[0] + b[0] + c[0]) / 3 - o[0], (a[1] + b[1] + c[1]) / 3 - o[1], (a[2] + b[2] + c[2]) / 3 - o[2]);
    if (n.lengthSq() < 1e-10) return;
    if (n.dot(m) < 0) [b, c] = [c, b];
    this.bare.push(this.noHull); this.p.push(...a, ...b, ...c); const k = new THREE.Color(col); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b);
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
export function add(group, m, t = .022, lines = true, crease = 0, lack = 0) {
  const flat = m.geo(), g = crease ? toCreasedNormals(flat, crease) : flat; group.add(new THREE.Mesh(g, carMat(lack))); if (t) { const h = hull(g, t); if (m.bare.includes(true)) h.setIndex(m.bare.flatMap((v, i) => (v ? [] : [i * 3, i * 3 + 1, i * 3 + 2]))); group.add(new THREE.Mesh(h, inkMat)); }
  if (lines) group.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 24), lineMat));
}
export function label(text, w, h, ink, bg, font) {
  const c = document.createElement('canvas'); c.width = 256; c.height = (256 * h) / w; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 256, c.height); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(0, 0, 256, c.height); }
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font; x.fillText(text, 128, c.height / 2 + 4, 236);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
}


export const lerp = (a, b, t) => a + (b - a) * t;
export const curve = (pts) => (z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };
// Weiche Kurve durch Stützpunkte [x, y]
export const smooth = (P) => { const n = P.length, d = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }); return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 1; while (P[i][0] < x) i++; const [x0, y0] = P[i - 1], [x1, y1] = P[i], h = x1 - x0, t = (x - x0) / h, u = t * t, c = u * t; return y0 * (2 * c - 3 * u + 1) + d[i - 1] * h * (c - 2 * u + t) + y1 * (3 * u - 2 * c) + d[i] * h * (c - u); }; };
// Um die Ecke laufender Pfad (Stossstangen, Leuchtenband); s = Bogenlänge ab Wagenmitte
export function wrap(pts) {
  const full = [...pts.slice(1).reverse().map(([x, z]) => [-x, z]), ...pts], d = [0]; for (let i = 1; i < full.length; i++) d.push(d[i - 1] + Math.hypot(full[i][0] - full[i - 1][0], full[i][1] - full[i - 1][1]));
  const mid = d[pts.length - 1], sg = Math.sign(pts[0][1]);
  const nor = full.map((_, i) => { const a = full[Math.max(0, i - 1)], b = full[Math.min(full.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * sg, (b[0] - a[0]) / l * sg]; });
  const P = (s, y, off = 0) => { const q = Math.min(d.at(-1), Math.max(0, s + mid)); let i = 1; while (i < d.length - 1 && d[i] < q) i++; const f = (q - d[i - 1]) / (d[i] - d[i - 1]), v = (k) => lerp(full[i - 1][k], full[i][k], f), n = (k) => lerp(nor[i - 1][k], nor[i][k], f); return [v(0) + n(0) * off, y, v(1) + n(1) * off]; };
  return { P, S: d.map((v) => v - mid) };
}
export const cuts = (S, a, b) => [a, ...S.filter((s) => s > a + .004 && s < b - .004), b];
export function band(m, w, y0, o0, y1, o1, col, a = w.S[0], b = w.S.at(-1), flatTop = false) {
  const C = cuts(w.S, a, b); for (let i = 0; i < C.length - 1; i++) { const q = [w.P(C[i], y0, o0), w.P(C[i + 1], y0, o0), w.P(C[i + 1], y1, o1), w.P(C[i], y1, o1)]; m.quad(...q, col, flatTop ? [q[0][0], y0 - flatTop, q[0][2]] : [0, (y0 + y1) / 2, 0]); }
}
// Fläche mit eigenem Material (Leuchten, Glas), uv je Ecke
export function patch(quads, mat, uvs) {
  const p = [], u = []; quads.forEach((q, k) => { const w = uvs ? uvs[k] : [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); u.push(...w[i]); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return new THREE.Mesh(g, mat);
}
export const lens = (w, a, b, y0, y1, off, mat) => { const C = cuts(w.S, a, b); return patch(C.slice(1).map((c, i) => [w.P(C[i], y0, off), w.P(c, y0, off), w.P(c, y1, off), w.P(C[i], y1, off)]), mat); };
const basics = new Map(); // gleiche Farbe, gleiches Material: spart Zeichenaufrufe
export const basic = (color) => { if (!basics.has(color)) basics.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); return basics.get(color); };

export function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); }
export const poly = (x, col, ...p) => { x.fillStyle = col; x.beginPath(); for (const q of p) x.lineTo(...q); x.fill(); };
export const base = (x, w, h, a, b) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
// Rad mit tiefem Bett: side = Aussenseite, n Speichen der halben Breite b
export function wheel(side, { R = .3, W = .098, n = 8, b = .017, face = 0x7a8194, edge = 0x343947, lip = 0x8d94a6, hub = 0xc3202b } = {}) {
  const m = new Mesh(), N = 28, K = R / .3, ring = (list, o) => { for (let i = 0; i < N; i++) { const a = (i / N) * 6.28319, b = ((i + 1) / N) * 6.28319, P = ([x, r], t) => [side * x, Math.sin(t) * r * K, Math.cos(t) * r * K]; for (let k = 0; k < list.length - 1; k++) m.quad(P(list[k], a), P(list[k + 1], a), P(list[k + 1], b), P(list[k], b), list[k][2], o(list[k], list[k + 1], a)); } };
  const out = () => [0, 0, 0], inn = (p, q, a) => [side * (p[0] - .3), Math.sin(a) * (p[1] + .3), Math.cos(a) * (p[1] + .3)];
  ring([[-W, .2, 0x0d0f16], [-W, .272, 0x12141c], [-W + .02, .296, 0x171a23], [0, .3, 0x171a23], [W - .02, .296, 0x12141c], [W, .272, 0x12141c], [W + .004, .232, 0x0b0d13], [W + .002, .222]], out);
  ring([[W + .008, .224, lip], [W + .008, .206, 0x5a6072], [W - .03, .196, 0x2b2f3c], [W - .055, .186]], inn);
  ring([[W - .056, .19, 0x0a0c12], [W - .056, .15, 0x4a4f5e], [W - .056, .06, 0x0a0c12], [W - .056, .001]], () => [-side, 0, 0]); // Bremsscheibe
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28319, P = (x, r, t) => [side * x, (Math.sin(a) * r + Math.cos(a) * t) * K, (Math.cos(a) * r - Math.sin(a) * t) * K], r0 = .045, r1 = .2, x0 = W - .004, x1 = W - .022, o = P(.02, .12, 0);
    m.quad(P(x0, r0, -b), P(x0, r0, b), P(x1, r1, b * 1.24), P(x1, r1, -b * 1.24), face, o);
    for (const s of [-1, 1]) m.quad(P(x0, r0, s * b), P(x1, r1, s * b * 1.24), P(x1 - .03, r1, s * b * 1.75), P(x0 - .03, r0, s * b * 1.4), edge, o);
  }
  ring([[W + .002, .05, face], [W + .006, .034, hub], [W + .012, .024, hub], [W + .012, .001]], () => [-side, 0, 0]);
  return m;
}

// Flächen mit gleichem Material zusammenfassen: deutlich weniger Zeichenaufrufe auf dem Handy
export function merge(group) {
  const m = new Map(); for (const o of [...group.children]) if (o.isMesh && o.material.isMeshBasicMaterial && !o.material.transparent && o.geometry.attributes.uv && !o.geometry.index) { group.remove(o); m.set(o.material, [...(m.get(o.material) || []), o.geometry]); }
  for (const [mat, g] of m) group.add(new THREE.Mesh(mergeGeometries(g), mat));
}
