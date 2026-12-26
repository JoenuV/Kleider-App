// Perspektiven beim Fahren: feste Kamera hinten über dem Auto, Motorhaube und Fahrersitz mit Cockpit
import * as THREE from 'three';
import { Mesh, add, paint, basic } from './carparts.js';

export const VIEWS = ['Chase', 'Fixed', 'Hood', 'Driver'];
// Masse je Auto (vorn ist -z): cut Unterkante der Frontscheibe [y, z], roof Oberkante [y, z], w halbe Breite innen, eye Augen (rechts, Japan), dash Höhe des Armaturenbretts,
// hood Kamera auf der Haube [y, z], back feste Kamera hinten [y, z], red Farbe der Zeiger und der Marke am Lenkrad
export const SEATS = {
  hachi: { cut: [.88, -.68], roof: [1.25, 0], w: .72, eye: [.36, 1.1, .42], hood: [1.13, -.62] },
  kaze: { cut: [.77, -.95], roof: [1.13, -.1], w: .74, eye: [.36, 1.0, .4], hood: [1.02, -.88] },
  r32: { cut: [.9, -.95], roof: [1.26, -.1], w: .75, eye: [.36, 1.12, .38], hood: [1.15, -.88] },
  oni: { cut: [.82, -.95], roof: [1.2, -.08], w: .74, eye: [.36, 1.05, .4], hood: [1.08, -.88] },
  yuki: { cut: [.91, -1.02], roof: [1.32, -.12], w: .74, eye: [.36, 1.16, .34], hood: [1.22, -.95] },
  miata: { cut: [.87, -.66], roof: [1.17, -.16], w: .7, eye: [.33, 1.06, .42], hood: [1.12, -.6], open: true },
  kei: { cut: [.95, -1.56], roof: [1.66, -1.06], w: .7, eye: [.32, 1.4, -.42], dash: 1.14, hood: [1.12, -1.74] },
  king: { cut: [1.0, -1.02], roof: [1.37, -.35], w: .74, eye: [.36, 1.22, .22], hood: [1.19, -.72] },
  delo: { cut: [.77, -1.2], roof: [1.19, -.32], w: .78, eye: [.36, 1.04, .26], hood: [1.06, -1.1] },
  demon: { cut: [1.1, -.98], roof: [1.5, -.12], w: .78, eye: [.4, 1.38, .34], hood: [1.95, -.3] },
  mad: { cut: [1.72, -1.06], roof: [2.23, -.98], w: .82, eye: [.42, 2.08, -.2], dash: 1.84, hood: [2.5, -1.0], back: [5.2, 9.4] },
};
const BACK = [3.15, 3.3];
// Kamera im Auto: Ort, Blick (yaw nach rechts, pitch nach unten) und Öffnung. Im Drift schaut sie etwas dorthin, wohin das Auto rutscht, hochkant mehr, dort ist das Bild schmal
export function seat(view, id, beta, port) {
  const S = SEATS[id], slip = -Math.max(-1.1, Math.min(1.1, beta)); if (view === 1) { const [y, z] = S.back ?? BACK; return { at: [0, y, z], yaw: slip * (port ? .4 : 0), pitch: port ? .36 : .32, fov: port ? 70 : 58 }; }
  if (view === 2) return { at: [0, ...S.hood], yaw: slip * (port ? .62 : .35), pitch: port ? .1 : .09, fov: port ? 74 : 58 };
  return { at: S.eye, yaw: slip * (port ? .62 : .42) - (port ? .1 : 0), pitch: port ? .13 : .12, fov: port ? 78 : 62 };
}
// Winkel des Lenkrads aus dem Lenkeinschlag der Vorderräder: im Drift sieht man das Gegenlenken
export const turnOf = (c) => (c.drift ? -c.beta * .75 + c.steer * .1 : c.steer * .4) * 3.1;

const DARK = 0x1b1f2b, SOFT = 0x262b3a, BLACK = 0x0c0e15, TRIM = 0x3a4154;
// Balken zwischen zwei Punkten, breit w, dick d
function bar(m, a, b, w, d, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = B.clone().sub(A).normalize(), x = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(), n = t.clone().cross(x), P = (p, i, j) => p.clone().addScaledVector(x, i * w / 2).addScaledVector(n, j * d / 2).toArray(), o = A.clone().add(B).multiplyScalar(.5).toArray();
  for (const [[i, j], [k, l]] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) m.quad(P(A, i, j), P(A, k, l), P(B, k, l), P(B, i, j), col, o);
  for (const p of [A, B]) m.quad(P(p, -1, -1), P(p, 1, -1), P(p, 1, 1), P(p, -1, 1), col, o);
}
function ring(m, R, r, col, mark) { const N = 40, K = 8, P = (a, b) => [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(a) * (R + Math.cos(b) * r), Math.sin(b) * r]; for (let i = 0; i < N; i++) { const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, c = (a + b) / 2, o = [Math.cos(c) * R, Math.sin(c) * R, 0]; for (let k = 0; k < K; k++) { const u = k / K * 6.28319, v = (k + 1) / K * 6.28319; m.quad(P(a, u), P(b, u), P(b, v), P(a, v), i === 9 || i === 10 ? mark : col, o); } } }
// Drehzahl links, Tempo rechts
const face = (mph) => (x, w, h) => {
  x.fillStyle = '#090b12'; x.fillRect(0, 0, w, h); for (const [cx, n, s] of [[128, 9, 1], [384, 7, mph ? 25 : 40]]) { x.strokeStyle = '#7f8aa8'; x.lineWidth = 6; x.beginPath(); x.arc(cx, 128, 116, 0, 7); x.stroke();
    for (let i = 0; i <= (n - 1) * 2; i++) { const f = i / ((n - 1) * 2), a = (225 - 270 * f) * Math.PI / 180, big = i % 2 === 0, hot = n === 9 && f > .8; x.strokeStyle = x.fillStyle = hot ? '#ff4a4a' : '#f4f2ea'; x.lineWidth = big ? 8 : 4; x.beginPath(); for (const r of [108, big ? 86 : 94]) x.lineTo(cx + Math.cos(a) * r, 128 - Math.sin(a) * r); x.stroke(); if (big && (n === 7 || i % 4 === 0)) { x.font = '800 ' + (n === 7 ? 27 : 34) + 'px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i / 2 * s), cx + Math.cos(a) * 62, 130 - Math.sin(a) * 62); } } }
};
let shine; const mirror = () => (shine ??= paint(256, 80, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f7db4'); g.addColorStop(.55, '#8ea9d6'); g.addColorStop(.58, '#39465f'); g.addColorStop(1, '#262f42'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(235,244,255,.4)'; for (const [a, b] of [[60, 34], [112, 12]]) { x.beginPath(); x.moveTo(a + 30, 0); x.lineTo(a + 30 + b, 0); x.lineTo(a + b - 20, h); x.lineTo(a - 20, h); x.fill(); } }));
export const TOP = { true: 150 / 2.23694, false: 240 / 3.6 }; // Ende des Tachos in m/s, je nach Einheit

export class Cabin {
  constructor(model, id) {
    const S = SEATS[id], [yb, zb] = S.cut, [yr, zr] = S.roof, [ex, ey, ez] = S.eye, w = S.w, G = this.g = new THREE.Group(), red = 0xd8242f, zd = Math.max(zb + .3, ez - .62), yd = S.dash ?? Math.min(yb + .03, ey - .16); this.model = model; this.on = false; G.visible = false;
    // Armaturenbrett: Ablage bis zur Scheibe, Kante, Front, Mittelkonsole
    const m = new Mesh(), o = [0, yd - .3, zd]; const X = [-w - .04, -.5, -.12, .12, .5, w + .04]; for (let i = 0; i < 5; i++) { const a = X[i], b = X[i + 1], q = (x, y, z) => [x, y, z]; m.quad(q(a, yb - .03, zb + .02), q(b, yb - .03, zb + .02), q(b, yd, zd), q(a, yd, zd), DARK, o); m.quad(q(a, yd, zd), q(b, yd, zd), q(b, yd - .05, zd + .05), q(a, yd - .05, zd + .05), SOFT, o); m.quad(q(a, yd - .05, zd + .05), q(b, yd - .05, zd + .05), q(b, yd - .45, zd + .02), q(a, yd - .45, zd + .02), DARK, o); }
    m.box(.3, .34, .16, 0, yd - .24, zd + .06, SOFT, .94); for (const x of [-.07, .07]) m.box(.11, .055, .02, x, yd - .125, zd + .15, BLACK); m.box(.24, .06, .02, 0, yd - .21, zd + .15, 0x11242c); for (const x of [-.08, 0, .08]) m.box(.035, .035, .03, x, yd - .29, zd + .15, TRIM); m.box(.13, .055, .02, -w + .1, yd - .1, zd + .06, BLACK); // Lüftung, Radio, Regler
    m.box(.44, .05, .2, ex, yd + .025, zd + .0, SOFT, .84); for (const s of [-1, 1]) m.box(.03, .14, .16, ex + s * .205, yd - .045, zd + .02, SOFT); // Haube über den Instrumenten
    // Türen, Säulen, Dach
    for (const s of [-1, 1]) { m.box(.1, .5, 1.5, s * (w + .04), yd - .27, zd + .72, DARK); m.box(.13, .03, 1.5, s * (w + .03), yd - .005, zd + .72, SOFT); m.box(.05, .035, .3, s * (w - .04), yd - .12, zd + .55, TRIM); bar(m, [s * (w + .03), yb - .03, zb + .03], [s * (w - .13), yr + .02, zr], .06, .05, DARK); }
    m.box(.05, .1, .02, 0, yr - .0, zr + .03, BLACK); m.box(2 * w - .2, .05, .06, 0, yr + .035, zr, DARK); m.box(.25, .07, .03, 0, yr - .055, zr + .05, BLACK); add(G, m, .006, true);
    const glass = (w, h, x, y, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mirror()); q.position.set(x, y, z); G.add(q); }; glass(.23, .052, 0, yr - .055, zr + .067); // Spiegel innen und aussen
    const T = this.roof = new THREE.Group(), r = new Mesh(); r.box(2 * w - .22, .04, 1.3, 0, yr + .05, zr + .66, DARK); for (const s of [-1, 1]) { r.box(.07, .07, 1.3, s * (w - .13), yr + .02, zr + .66, SOFT); bar(r, [s * (w + .02), yd, zd + 1.25], [s * (w - .13), yr + .02, zd + 1.2], .1, .1, DARK); if (!S.open) r.box(.2, .012, .13, s * .36, yr + .016, zr + .13, SOFT); } add(T, r, .006, true); G.add(T);
    const out = new Mesh(); for (const s of [-1, 1]) { out.box(.17, .11, .08, s * (w + .19), yb + .09, zb + .42, BLACK, .88); glass(.14, .08, s * (w + .19), yb + .09, zb + .463); } add(G, out, .008, true);
    // Instrumente mit Zeigern
    const D = this.dials = new THREE.Group(); D.position.set(ex, yd - .07, zd + .08); D.rotation.x = -.2; D.scale.setScalar(.88); G.add(D); const plate = (mph) => new THREE.Mesh(new THREE.PlaneGeometry(.36, .18), paint(512, 256, face(mph))); this.plates = [plate(false), plate(true)]; D.add(...this.plates);
    this.needles = [-.09, .09].map((x) => { const n = new THREE.Group(), q = new THREE.Mesh(new THREE.PlaneGeometry(.075, .007), basic(0xff3b30)), hub = new THREE.Mesh(new THREE.CircleGeometry(.011, 12), basic(0x0c0e15)); q.position.x = .028; hub.position.z = .002; n.add(q, hub); n.position.set(x, 0, .004); D.add(n); return n; });
    // Lenkrad: Kranz mit roter Marke oben, drei Speichen
    const W = new THREE.Group(), R = .178, k = new Mesh(); this.wheel = new THREE.Group(); W.position.set(ex, yd - .135, zd + .2); W.rotation.x = -.38; ring(k, R, .0155, 0x151823, red); for (const a of [0, Math.PI, -Math.PI / 2]) bar(k, [Math.cos(a) * .03, Math.sin(a) * .03, -.012], [Math.cos(a) * R, Math.sin(a) * R, 0], a < 0 ? .034 : .012, a < 0 ? .012 : .034, 0x8b94aa); k.box(.085, .085, .035, 0, 0, -.006, BLACK, .9); k.box(.03, .03, .01, 0, 0, .016, red); add(this.wheel, k, .005, false, .6); W.add(this.wheel); G.add(W);
    const col = new Mesh(); bar(col, [ex, yd - .14, zd + .19], [ex, yd - .2, zd + .02], .07, .07, BLACK); add(G, col, .004, false);
    if (id === 'delo') { this.clock = null; this.time = new THREE.Mesh(new THREE.PlaneGeometry(.23, .13), basic(0)); this.time.position.set(0, yd + .075, zd - .01); const b = new Mesh(); b.box(.25, .15, .06, 0, yd + .075, zd - .045, 0x4a5165); add(G, b, .005, true); G.add(this.time); }
    model.body.add(G); this.parts = null; this.zb = zb;
  }
  // Von innen sieht man vom eigenen Auto nur, was vor der Scheibe liegt: Haube, Kotflügel, Klappscheinwerfer
  strip() {
    const B = this.model.body, inv = B.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3(); this.parts = [];
    for (const o of B.children) { if (o === this.g) continue;
      if (!o.geometry) { const c = new THREE.Box3().setFromObject(o).getCenter(v).applyMatrix4(inv); this.parts.push({ o, hide: !(c.z < this.zb) }); continue; }
      o.updateMatrix(); M.copy(o.matrix); const g = o.geometry, p = g.attributes.position, n = o.isLineSegments ? 2 : 3, ix = g.index, N = ix ? ix.count : p.count, l = []; for (let i = 0; i < N; i += n) { let ok = true; const a = []; for (let j = 0; j < n; j++) { const k = ix ? ix.getX(i + j) : i + j; a.push(k); if (v.fromBufferAttribute(p, k).applyMatrix4(M).z > this.zb + .02) ok = false; } if (ok) l.push(...a); }
      const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(l); this.parts.push({ o, full: g, front: f, hide: !l.length }); }
  }
  show(on) {
    if (on === this.on) return; if (!this.parts) this.strip(); this.on = on; this.g.visible = on;
    for (const q of this.parts) { if (q.full) { q.o.geometry = on ? q.front : q.full; if (q.hide) q.o.visible = !on; } else if (q.hide) { if (on) { q.was = q.o.visible; q.o.visible = false; } else q.o.visible = q.was; } }
  }
  // turn: Winkel des Lenkrads, v: Tempo in m/s, rev: Drehzahl 0..1, top: Verdeck offen 0..1 zu, year: Zeituhr des DeLorean
  update(dt, turn, v, rev, mph, shut, year) {
    for (const q of this.parts ?? []) if (this.on && !q.full && q.hide) q.o.visible = false; // Fahrer und Verdeck von aussen
    this.wheel.rotation.z += (-turn - this.wheel.rotation.z) * (1 - Math.exp(-dt * 14)); this.plates[0].visible = !mph; this.plates[1].visible = mph; const at = (f) => (225 - 270 * Math.min(1, Math.max(0, f))) * Math.PI / 180; this.needles[0].rotation.z = at(rev); this.needles[1].rotation.z = at(v / TOP[mph]); this.roof.visible = shut > .6;
    if (this.time && year !== this.clock) { this.clock = year; this.time.material = paint(256, 144, (x, w, h) => { x.fillStyle = '#0a0c12'; x.fillRect(0, 0, w, h); x.font = '800 38px "Courier New",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; [['OCT 21 2015', '#ff5a3c'], ['NOV 05 ' + year, '#5cf07a'], ['OCT 26 1985', '#ffc23c']].forEach(([t, c], i) => { x.fillStyle = c; x.fillText(t, w / 2, 26 + i * 46); }); }); }
  }
}
