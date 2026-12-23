import * as THREE from 'three';
import { carMat } from './shader.js';

const INK = 0x07090f, GLASS = 0x141b2b;
// st: Stationen der Karosserie [z, halbe Breite, Oberkante]; cab: Kabine [z vorn, z Dach vorn, z Dach hinten, z hinten, Dachhöhe, halbe Dachbreite]
const LOOK = {
  hachi: { body: 0xe9ebf2, low: 0x10131c, hood: 0x10131c, lampR: 'block', pop: true, wing: 0,
    st: [[-2.1, .74, .6], [-1.95, .8, .69], [-.8, .83, .88], [.4, .83, .91], [1.6, .82, .93], [2.03, .78, .9], [2.1, .76, .6]], cab: [-.85, -.12, .95, 1.86, 1.33, .58], text: '夜走り' },
  kaze: { body: 0xf0b91f, low: 0x15161c, hood: 0xf0b91f, lampR: 'round', pop: true, wing: .22,
    st: [[-2.15, .76, .5], [-1.95, .84, .6], [-.7, .87, .82], [.4, .87, .87], [1.6, .86, .92], [2.05, .8, .9], [2.12, .78, .56]], cab: [-.75, .1, .85, 1.7, 1.21, .54], text: '風' },
  oni: { body: 0x23262f, low: 0x0c0e14, hood: 0x23262f, lampR: 'four', pop: false, wing: .3,
    st: [[-2.25, .78, .6], [-2.05, .87, .72], [-.7, .9, .88], [.4, .9, .92], [1.5, .9, .97], [2.15, .85, .97], [2.25, .83, .6]], cab: [-.75, .05, .9, 1.65, 1.33, .6], text: '鬼' },
  yuki: { body: 0x2f62c9, low: 0x14306e, hood: 0x2f62c9, lampR: 'wide', pop: false, wing: .33,
    st: [[-2.15, .8, .62], [-1.95, .86, .74], [-.85, .88, .92], [.4, .88, .95], [1.5, .87, .99], [2.12, .84, .99], [2.2, .82, .6]], cab: [-.9, -.2, .85, 1.45, 1.42, .62], text: '雪' },
};

class Mesh {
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
const lineMat = new THREE.LineBasicMaterial({ color: INK });
function add(group, m, t = .022, lines = true) {
  const g = m.geo(); group.add(new THREE.Mesh(g, carMat()), new THREE.Mesh(hull(g, t), inkMat));
  if (lines) group.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 24), lineMat));
}
function label(text, w, h, ink, bg, font) {
  const c = document.createElement('canvas'); c.width = 256; c.height = (256 * h) / w; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 256, c.height); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(0, 0, 256, c.height); }
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font; x.fillText(text, 128, c.height / 2 + 4, 236);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
}

export function buildCar(id) {
  const L = LOOK[id], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = new Mesh(), S = L.st, mid = .47, bot = .22;
  for (let i = 0; i < S.length - 1; i++) {
    const [z0, w0, t0] = S[i], [z1, w1, t1] = S[i + 1], m0 = Math.min(mid, t0), m1 = Math.min(mid, t1);
    for (const x of [-1, 1]) {
      m.quad([x * w0 * .95, bot, z0], [x * w1 * .95, bot, z1], [x * w1, m1, z1], [x * w0, m0, z0], L.low);
      m.quad([x * w0, m0, z0], [x * w1, m1, z1], [x * w1 * .97, t1, z1], [x * w0 * .97, t0, z0], L.body);
    }
    m.quad([-w0 * .97, t0, z0], [w0 * .97, t0, z0], [w1 * .97, t1, z1], [-w1 * .97, t1, z1], z1 <= -.65 ? L.hood : L.body);
    m.quad([-w0 * .95, bot, z0], [w0 * .95, bot, z0], [w1 * .95, bot, z1], [-w1 * .95, bot, z1], INK);
  }
  const [zf, wf, tf] = S[0], [zr, wr, tr] = S.at(-1);
  m.quad([-wf, bot, zf], [wf, bot, zf], [wf, tf, zf], [-wf, tf, zf], L.body); m.quad([-wr, bot, zr], [wr, bot, zr], [wr, tr, zr], [-wr, tr, zr], INK);
  const rear = S.at(-2)[2]; m.quad([-wr, tr, zr + .01], [wr, tr, zr + .01], [wr * .98, rear, zr - .05], [-wr * .98, rear, zr - .05], L.body);
  // Kabine
  const [c0, r0, r1, c1, rh, rw] = L.cab, by = .86, bw = S[3][1] * .93, o = [0, 1, .4];
  const F = [[-bw, by, c0], [bw, by, c0], [rw, rh, r0], [-rw, rh, r0]], R = [[-bw, by, c1], [bw, by, c1], [rw, rh, r1], [-rw, rh, r1]];
  m.quad(...F, L.body, o); m.quad(...R, L.body, o); m.quad(F[3], F[2], R[2], R[3], L.body, o);
  m.inset(F, .06, .1, .94, .92, GLASS, .012, o); const back = m.inset(R, .07, .12, .93, .92, GLASS, .012, o);
  m.inset(R, .16, .2, .3, .86, 0x24304a, .018, o);
  for (const x of [0, 1]) {
    const q = [F[x], R[x], R[x ? 2 : 3], F[x ? 2 : 3]]; m.quad(...q, L.body, o);
    m.inset(q, .15, .14, .53, .88, GLASS, .012, o); m.inset(q, .58, .14, .84, .88, GLASS, .012, o);
  }
  // Radläufe
  const zw = [-1.32, 1.3], tw = S[3][1];
  for (const z of zw) for (const x of [-1, 1]) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI, b = ((i + 1) / 12) * Math.PI, X = x * (tw + .012), P = (t) => [X, .3 + Math.sin(t) * .41, z + Math.cos(t) * .41];
    m.tri([X, .22, z], P(a), P(b), INK, [0, .3, z]);
  }
  add(body, m);
  const d = new Mesh();
  d.box(wr * 2.06, .2, .2, 0, .36, zr + .02, L.body, .97); d.box(wf * 2.04, .2, .18, 0, .34, zf, id === 'hachi' ? L.low : L.body, .97);
  for (const x of [-1, 1]) d.box(.2, .13, .12, x * (bw + .1), .96, c0 + .42, L.body);
  if (L.pop) for (const x of [-1, 1]) d.box(.36, .15, .2, x * .5, S[1][2] + .13, S[1][0] + .22, L.low);
  if (L.wing) { d.box(wr * 1.94, .045, .28, 0, rear + L.wing, zr - .16, L.body); for (const x of [-1, 1]) d.box(.05, L.wing, .16, x * wr * .7, rear + L.wing / 2, zr - .16, L.low); }
  if (id === 'oni') for (const x of [-1, 1]) d.box(.22, .05, .4, x * .35, .85, -1.25, INK);
  if (id === 'yuki') d.box(.5, .08, .36, 0, .87, -1.2, L.low, .8);
  add(body, d);
  body.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...back[0], ...back[1]], 3)), lineMat));

  // Leuchten
  const red = new THREE.MeshBasicMaterial({ color: 0xd3242a }), core = new THREE.MeshBasicMaterial({ color: 0xffc46a }), amber = new THREE.MeshBasicMaterial({ color: 0xe2701c }), beam = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const flat = (w, h, x, y, z, mt, round) => { const q = new THREE.Mesh(round ? new THREE.CircleGeometry(w / 2, 16) : new THREE.PlaneGeometry(w, h), mt); q.position.set(x, y, z); body.add(q); return q; };
  const lz = zr + .03, ly = .56, bx = [];
  if (L.lampR === 'wide') flat(wr * 1.8, .1, 0, ly + .1, lz, red);
  for (const x of [-1, 1]) {
    if (L.lampR === 'block' || L.lampR === 'wide') { flat(.44, .17, x * .5, ly, lz, red); if (id === 'hachi') flat(.09, .17, x * .69, ly, lz + .005, amber); for (const q of [.4, .54]) flat(.09, .09, x * q, ly, lz + .01, core); }
    else { for (const q of L.lampR === 'four' ? [.32, .6] : [.36, .58]) { flat(.2, .2, x * q, ly, lz, red, true); flat(.09, .09, x * q, ly, lz + .01, core, true); } }
    bx.push(new THREE.Vector3(x * .5, ly, lz));
    const h = flat(L.pop ? .28 : .34, .1, x * (L.pop ? .5 : .56), L.pop ? S[1][2] + .13 : .56, L.pop ? S[1][0] + .1 : zf - .02, beam); h.rotation.y = Math.PI;
  }
  const plate = label('峠 08-15', .4, .2, '#151a14', '#e9e6c8', 'bold 74px sans-serif'); plate.position.set(0, .53, lz + .012); body.add(plate);
  for (const x of [-1, 1]) {
    const dark = id === 'oni', t = label(L.text, 1, .3, dark ? '#e8313a' : id === 'yuki' ? '#f4f1ea' : '#10131c', null, '900 74px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif');
    t.position.set(x * (tw + .02), .66, -.1); t.rotation.y = (x * Math.PI) / 2; body.add(t);
  }
  const wheels = [];
  for (const z of zw) for (const x of [-1, 1]) {
    const w = new Mesh(), N = 14, r = .31, X0 = .1;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, P = (X, q, t) => [X, Math.sin(t) * q, Math.cos(t) * q];
      w.quad(P(-X0, r, a), P(X0, r, a), P(X0, r, b), P(-X0, r, b), 0x14161d, [0, 0, 0]);
      for (const s of [-1, 1]) { w.tri([s * X0, 0, 0], P(s * X0, r, a), P(s * X0, r, b), 0x14161d, [0, 0, 0]); if (i % 2) w.tri([s * (X0 + .012), 0, 0], P(s * (X0 + .012), .22, a), P(s * (X0 + .012), .22, b), 0xb9bfcc, [0, 0, 0]); }
    }
    const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * (tw - .07), r, z); st.add(sp); add(sp, w, .012, false); root.add(st); wheels.push({ st, sp, front: z < 0 });
  }
  return { root, body, wheels, lamps: bx, brake(on) { red.color.set(on ? 0xff2b2b : 0xc01f26); core.color.set(on ? 0xfff0b0 : 0xffb04a); } };
}
