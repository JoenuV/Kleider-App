import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Mesh, add, label, INK } from './carparts.js';
// Hachi im Detail: leichtes 80er-Fliessheck in Weiss/Schwarz. Masse in Metern, vorn ist -z.
const WHITE = 0xeceef4, STRIP = 0xd3d7e2, LOW = 0x12151e, TRIM = 0x0c0e15, RUBBER = 0x080a10;
const ZF = -1.24, ZR = 1.16, RY = .3, ARCH = .365, SILL = .2;
const lerp = (a, b, t) => a + (b - a) * t;
const curve = (pts) => (z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };
// Silhouette: halbe Breite, Schulterhöhe, Wölbung der Deckflächen
const wid = curve([[-2, .73], [-1.88, .77], [-1.6, .797], [-1.2, .81], [0, .8125], [1.2, .81], [1.6, .797], [1.86, .775], [1.95, .745], [2.02, .69]]);
const top = curve([[-2, .655], [-1.9, .685], [-1.5, .745], [-1, .815], [-.7, .855], [-.3, .878], [.6, .893], [1.3, .9], [1.62, .9], [1.8, .872], [1.98, .795], [2.02, .785]]);
const crown = curve([[-2, .008], [-1.5, .03], [-.8, .04], [1.5, .05], [1.66, .045], [1.98, .012]]);
const prof = (y, t) => (y < .35 ? lerp(.94, .985, (y - .2) / .15) : y < .46 ? lerp(.985, 1, (y - .35) / .11) : y < .575 ? 1 : 1 - .035 * ((y - .575) / Math.max(.05, t - .575)) ** 2);
const sideX = (z, y) => wid(z) * prof(y, top(z));
const topP = (z, u) => { const w = wid(z), a = Math.abs(u), y = top(z); return a > .9 ? [Math.sign(u) * w * lerp(.9, .965, (a - .9) / .1), y + .022 * (1 - (a - .9) / .1), z] : [u * w, y + .022 + crown(z) * (1 - (a / .9) ** 2), z]; };
const arch = (z, zc) => RY + Math.sqrt(Math.max(0, ARCH ** 2 - (z - zc) ** 2));

// Kabine als Loft über Stationen [z, y] der Seitenkante mit Wölbung und Bogen
const CAB = [[-.7, .88, .025, -.15], [0, 1.27, .045, -.07], [.3, 1.284, .05, 0], [.65, 1.284, .05, 0], [.92, 1.262, .05, .02], [1.28, 1.108, .045, .035], [1.64, .925, .03, .035]];
const cabX = (y) => .742 - (y - .9) * .46;
function cabP(t, u, off = 0) {
  const at = (T, U) => { const i = Math.min(CAB.length - 2, Math.max(0, Math.floor(T))), f = T - i, s = CAB[i].map((v, k) => lerp(v, CAB[i + 1][k], f)), c = 1 - U * U; return new THREE.Vector3(U * cabX(s[1]), s[1] + s[2] * c, s[0] + s[3] * c); };
  const p = at(t, u); if (!off) return p.toArray();
  const e = .01, i = Math.floor(t - 1e-6), t0 = Math.max(i, t - e), t1 = Math.min(i + 1, t + e), n = at(t1, u).sub(at(t0, u)).cross(at(t, u + e).sub(at(t, u - e))).normalize(); if (n.y < 0) n.negate(); return p.addScaledVector(n, off).toArray();
}

// Um die Ecke laufender Pfad (Stossstangen, Leuchtenband); s = Bogenlänge ab Wagenmitte
function wrap(pts) {
  const full = [...pts.slice(1).reverse().map(([x, z]) => [-x, z]), ...pts], d = [0]; for (let i = 1; i < full.length; i++) d.push(d[i - 1] + Math.hypot(full[i][0] - full[i - 1][0], full[i][1] - full[i - 1][1]));
  const mid = d[pts.length - 1], sg = Math.sign(pts[0][1]);
  const nor = full.map((_, i) => { const a = full[Math.max(0, i - 1)], b = full[Math.min(full.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l * sg, (b[0] - a[0]) / l * sg]; });
  const P = (s, y, off = 0) => { const q = Math.min(d.at(-1), Math.max(0, s + mid)); let i = 1; while (i < d.length - 1 && d[i] < q) i++; const f = (q - d[i - 1]) / (d[i] - d[i - 1]), v = (k) => lerp(full[i - 1][k], full[i][k], f), n = (k) => lerp(nor[i - 1][k], nor[i][k], f); return [v(0) + n(0) * off, y, v(1) + n(1) * off]; };
  return { P, S: d.map((v) => v - mid) };
}
const cuts = (S, a, b) => [a, ...S.filter((s) => s > a + .004 && s < b - .004), b];
function band(m, w, y0, o0, y1, o1, col, a = w.S[0], b = w.S.at(-1), flatTop = false) {
  const C = cuts(w.S, a, b); for (let i = 0; i < C.length - 1; i++) { const q = [w.P(C[i], y0, o0), w.P(C[i + 1], y0, o0), w.P(C[i + 1], y1, o1), w.P(C[i], y1, o1)]; m.quad(...q, col, flatTop ? [q[0][0], y0 - flatTop, q[0][2]] : [0, (y0 + y1) / 2, 0]); }
}
// Fläche mit eigenem Material (Leuchten, Glas), uv je Ecke
function patch(quads, mat, uvs) {
  const p = [], u = []; quads.forEach((q, k) => { const w = uvs ? uvs[k] : [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); u.push(...w[i]); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return new THREE.Mesh(g, mat);
}
const lens = (w, a, b, y0, y1, off, mat) => { const C = cuts(w.S, a, b); return patch(C.slice(1).map((c, i) => [w.P(C[i], y0, off), w.P(c, y0, off), w.P(c, y1, off), w.P(C[i], y1, off)]), mat); };
const basic = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });

function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); }
const poly = (x, col, ...p) => { x.fillStyle = col; x.beginPath(); for (const q of p) x.lineTo(...q); x.fill(); };
const base = (x, w, h, a, b) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const rearGlass = () => paint(512, 384, (x, w, h) => { // Sitze, Reflexe, Heizdrähte
  base(x, w, h, '#1b2640', '#0b0f1a'); poly(x, '#2b3a5c', [96, 0], [250, 0], [210, 120], [70, 120]); poly(x, '#2b3a5c', [290, 0], [420, 0], [446, 120], [300, 120]);
  x.fillStyle = '#080b13'; for (const cx of [150, 362]) { x.beginPath(); x.roundRect(cx - 34, 62, 68, 46, 14); x.fill(); x.beginPath(); x.roundRect(cx - 62, 100, 124, 190, 26); x.fill(); } x.fillRect(0, 236, w, 150);
  x.strokeStyle = 'rgba(96,120,170,.32)'; x.lineWidth = 2; for (let y = 150; y < 370; y += 24) { x.beginPath(); x.moveTo(16, y); x.lineTo(w - 16, y); x.stroke(); }
  poly(x, 'rgba(150,178,232,.30)', [44, 0], [92, 0], [20, 384], [0, 384], [0, 200]); poly(x, 'rgba(150,178,232,.16)', [112, 0], [128, 0], [58, 384], [40, 384]);
});
const frontGlass = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#33456d', '#10172a'); x.fillStyle = '#0a0e18'; for (const cx of [140, 372]) { x.beginPath(); x.roundRect(cx - 52, 86, 104, 170, 30); x.fill(); } x.beginPath(); x.ellipse(140, 226, 60, 34, 0, 0, 7); x.lineWidth = 9; x.strokeStyle = '#05070c'; x.stroke();
  x.fillStyle = '#0a0d16'; x.fillRect(0, 0, w, 34); poly(x, 'rgba(160,188,240,.34)', [350, 0], [420, 0], [300, 256], [210, 256]); poly(x, 'rgba(160,188,240,.2)', [446, 0], [466, 0], [350, 256], [326, 256]); });
const sideGlass = (driver) => paint(384, 192, (x, w, h) => { base(x, w, h, '#26355a', '#0e1424'); x.fillStyle = '#080b13'; x.beginPath(); x.roundRect(270, 50, 70, 150, 22); x.fill();
  if (driver) { x.fillStyle = '#2a2430'; x.beginPath(); x.ellipse(232, 76, 27, 33, 0, 0, 7); x.fill(); x.fillStyle = '#c99d82'; x.beginPath(); x.ellipse(219, 86, 15, 21, 0, 0, 7); x.fill(); x.fillStyle = '#5c6a88'; x.beginPath(); x.roundRect(190, 110, 92, 90, 24); x.fill(); x.strokeStyle = '#c99d82'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(196, 136); x.lineTo(134, 126); x.stroke(); }
  x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(124, 142, 11, 38, .25, 0, 7); x.stroke(); poly(x, 'rgba(160,188,240,.26)', [250, 0], [300, 0], [190, 192], [120, 192]); });
const quarterGlass = () => paint(256, 128, (x, w, h) => { base(x, w, h, '#1d2946', '#0b101d'); poly(x, 'rgba(160,188,240,.34)', [10, 34], [18, 26], [150, 74], [142, 84]); x.fillStyle = '#070a12'; x.beginPath(); x.roundRect(30, 74, 110, 70, 16); x.fill(); });

function wheel(side) { // Achtspeichenfelge mit tiefem Bett, side = Aussenseite
  const m = new Mesh(), N = 28, R = .3, W = .098, ring = (list, o) => { for (let i = 0; i < N; i++) { const a = (i / N) * 6.28319, b = ((i + 1) / N) * 6.28319, P = ([x, r], t) => [side * x, Math.sin(t) * r, Math.cos(t) * r]; for (let k = 0; k < list.length - 1; k++) m.quad(P(list[k], a), P(list[k + 1], a), P(list[k + 1], b), P(list[k], b), list[k][2], o(list[k], list[k + 1], a)); } };
  const out = () => [0, 0, 0], inn = (p, q, a) => [side * (p[0] - .3), Math.sin(a) * (p[1] + .3), Math.cos(a) * (p[1] + .3)];
  ring([[-W, .2, 0x0d0f16], [-W, .272, 0x12141c], [-W + .02, .296, 0x171a23], [0, R, 0x171a23], [W - .02, .296, 0x12141c], [W, .272, 0x12141c], [W + .004, .232, 0x0b0d13], [W + .002, .222]], out);
  ring([[W + .008, .224, 0x8d94a6], [W + .008, .206, 0x5a6072], [W - .03, .196, 0x2b2f3c], [W - .055, .186]], inn);
  ring([[W - .056, .19, 0x0a0c12], [W - .056, .15, 0x4a4f5e], [W - .056, .06, 0x0a0c12], [W - .056, .001]], () => [-side, 0, 0]); // Bremsscheibe
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.28319, P = (x, r, t) => [side * x, Math.sin(a) * r + Math.cos(a) * t, Math.cos(a) * r - Math.sin(a) * t], r0 = .045, r1 = .2, x0 = W - .004, x1 = W - .022, o = P(.02, .12, 0);
    m.quad(P(x0, r0, -.017), P(x0, r0, .017), P(x1, r1, .021), P(x1, r1, -.021), 0x7a8194, o);
    for (const s of [-1, 1]) m.quad(P(x0, r0, s * .017), P(x1, r1, s * .021), P(x1 - .03, r1, s * .03), P(x0 - .03, r0, s * .024), 0x343947, o);
  }
  ring([[W + .002, .05, 0x7a8194], [W + .006, .034, 0xc3202b], [W + .012, .024, 0xc3202b], [W + .012, .001]], () => [-side, 0, 0]);
  return m;
}

export function buildHachi() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = new Mesh(), t = new Mesh(), dark = [];
  // Spalten der Karosserie, an den Radläufen feiner
  const arcs = Array.from({ length: 15 }, (_, i) => Math.cos((i / 14) * Math.PI) * ARCH), Z = [...new Set([-2, -1.95, -1.9, -1.8, -1.7, -.85, -.7, -.5, -.3, 0, .3, .6, .75, 1.55, 1.62, 1.7, 1.8, 1.89, 1.98, 2.02, ...arcs.map((a) => a + ZF), ...arcs.map((a) => a + ZR)].map((v) => +v.toFixed(4)))].sort((a, b) => a - b);
  const rows = [[.2, LOW], [.35, LOW], [.46, STRIP], [.508, TRIM], [.572, WHITE], [.66, WHITE], [null, WHITE]];
  for (let i = 0; i < Z.length - 1; i++) {
    const a = Z[i], b = Z[i + 1], c = (a + b) / 2, zc = Math.abs(c - ZF) < ARCH ? ZF : Math.abs(c - ZR) < ARCH ? ZR : null, ya = zc === null ? SILL : arch(a, zc), yb = zc === null ? SILL : arch(b, zc);
    const ends = c < ZF - ARCH || c > ZR + ARCH; // hier sitzen die Stossstangen davor
    for (const x of [-1, 1]) {
      for (let r = 0; r < rows.length - 1; r++) {
        const y = (z, k, lo) => Math.max(lo, Math.min(top(z), rows[k][0] === null ? top(z) : k === 5 ? (.572 + top(z)) / 2 : rows[k][0])), P = (z, yy) => [x * sideX(z, yy), yy, z];
        const a0 = y(a, r, ya), a1 = y(a, r + 1, ya), b0 = y(b, r, yb), b1 = y(b, r + 1, yb), o = [0, .55, c]; m.tri(P(a, a0), P(b, b0), P(b, b1), ends && r === 2 ? TRIM : rows[r][1], o); m.tri(P(a, a0), P(b, b1), P(a, a1), ends && r === 2 ? TRIM : rows[r][1], o);
      }
      if (zc !== null) { // Radhaus und schwarzer Radlauf
        const P = (z, y, X) => [x * X, y, z]; dark.push([P(a, ya, wid(a) - .004), P(b, yb, wid(b) - .004), P(b, yb, .48), P(a, ya, .48)], [P(a, SILL, .5), P(b, SILL, .5), P(b, yb, .5), P(a, ya, .5)]);
        const fl = (z, y, k, X) => [x * (sideX(z, Math.min(y, .6)) + X), RY + (y - RY) * k, zc + (z - zc) * k], o = [0, .3, zc];
        t.quad(fl(a, ya, .985, .024), fl(b, yb, .985, .024), fl(b, yb, 1.1, .02), fl(a, ya, 1.1, .02), TRIM, o); t.quad(fl(a, ya, 1.1, .02), fl(b, yb, 1.1, .02), fl(b, yb, 1.14, -.006), fl(a, ya, 1.14, -.006), 0x2a2f3d, o);
      }
    }
    for (const [u, v] of [[-1, -.9], [-.9, -.6], [-.6, -.3], [-.3, 0], [0, .3], [.3, .6], [.6, .9], [.9, 1]]) m.quad(topP(a, u), topP(a, v), topP(b, v), topP(b, u), WHITE, [0, .2, c]);
    dark.push([[-.72, SILL + .01, a], [.72, SILL + .01, a], [.72, SILL + .01, b], [-.72, SILL + .01, b]]);
  }
  for (const [z, w] of [[-1.995, .72], [2.015, .72]]) dark.push([[-w, SILL, z], [w, SILL, z], [w, top(z) - .004, z], [-w, top(z) - .004, z]]);
  // Kabine
  const U = [-1, -.85, -.6, -.3, 0, .3, .6, .85, 1], co = [0, .9, .5];
  for (let i = 0; i < CAB.length - 1; i++) for (let k = 0; k < U.length - 1; k++) m.quad(cabP(i, U[k]), cabP(i, U[k + 1]), cabP(i + 1, U[k + 1]), cabP(i + 1, U[k]), WHITE, co);
  for (const x of [-1, 1]) { const q = [...CAB.map(([z, y]) => [z, y]), [1.64, .86], [-.7, .86]], c = [.45, 1.0], P = ([z, y]) => [x * cabX(y), y, z]; q.forEach((p, i) => m.tri(P(c), P(p), P(q[(i + 1) % q.length]), WHITE, co)); }
  add(body, m, .02, false, .55);

  // Scheiben mit Gummirahmen
  const pane = (t0, t1, u1, brk, mat, off, tq) => { const T = [t0, ...brk, t1], V = [-1, -.6, -.2, .2, .6, 1], q = [], uv = [], f = (v) => (v - t0) / (t1 - t0); for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < 5; k++) { q.push([cabP(T[i], V[k] * u1, off), cabP(T[i], V[k + 1] * u1, off), cabP(T[i + 1], V[k + 1] * u1, off), cabP(T[i + 1], V[k] * u1, off)]); const w = (v, s) => [(v + 1) / 2, tq(f(s))]; uv.push([w(V[k], T[i]), w(V[k + 1], T[i]), w(V[k + 1], T[i + 1]), w(V[k], T[i + 1])]); } body.add(patch(q, mat, uv)); };
  const rub = basic(RUBBER), dn = (v) => 1 - v, up = (v) => v;
  pane(.05, .975, .945, [], rub, .005, up); pane(.1, .945, .9, [], frontGlass(), .009, up);
  pane(4.1, 5.95, .915, [5], rub, .005, dn); pane(4.2, 5.86, .865, [5], rearGlass(), .009, dn);
  const door = [[-.47, .925], [-.03, 1.198], [.1, 1.23], [.49, 1.236], [.45, .925]], quart = [[.57, .93], [.61, 1.234], [.87, 1.222], [1.2, 1.068], [1.37, .982], [1.31, .93]];
  for (const x of [-1, 1]) for (const [q, mat] of [[door, sideGlass(x > 0)], [quart, quarterGlass()]]) {
    const c = q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]), z0 = Math.min(...q.map((p) => p[0])), z1 = Math.max(...q.map((p) => p[0])), P = (p, o) => [x * (cabX(p[1]) + o), p[1], p[0]];
    const fan = (l, o, mt) => { const Q = [], V = [], uv = (p) => [(p[0] - z0) / (z1 - z0), (p[1] - .92) / .32]; l.forEach((p, i) => { const n = l[(i + 1) % l.length]; Q.push([P(c, o), P(p, o), P(n, o), P(n, o)]); V.push([uv(c), uv(p), uv(n), uv(n)]); }); body.add(patch(Q, mt, V)); };
    fan(q.map((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy); return [p[0] + (dx / l) * .034, p[1] + (dy / l) * .026]; }), .005, rub); fan(q, .009, mat);
  }

  // Stossstangen, Frontlippe, Leuchtenband
  const F = wrap([[0, -2.12], [.4, -2.105], [.67, -2.055], [.785, -1.95], [.815, -1.8], [.822, -1.6]]), H = wrap([[0, 2.14], [.4, 2.13], [.67, 2.09], [.775, 2.0], [.81, 1.85], [.822, 1.52]]), G = wrap([[0, 2.05], [.45, 2.04], [.69, 2.02], [.768, 1.965], [.79, 1.86]]);
  const bump = new Mesh();
  for (const [y0, a, y1, b, c] of [[.2, -.04, .26, 0, LOW], [.26, 0, .47, .008, LOW], [.47, -.006, .555, -.006, TRIM], [.555, .012, .59, .024, WHITE], [.59, .024, .632, .008, WHITE]]) band(bump, F, y0, a, y1, b, c);
  band(bump, F, .47, .008, .47, -.006, LOW, undefined, undefined, 1); band(bump, F, .632, .008, .65, -.09, WHITE, undefined, undefined, 1); band(bump, F, .555, .012, .555, -.006, TRIM, undefined, undefined, -1);
  for (const [y0, a, y1, b, c] of [[.22, -.05, .28, 0, LOW], [.28, 0, .462, .008, LOW], [.462, .016, .505, .03, WHITE], [.505, .026, .55, .014, WHITE]]) band(bump, H, y0, a, y1, b, c);
  band(bump, H, .462, .016, .462, .008, STRIP, undefined, undefined, -1); band(bump, H, .55, .014, .572, -.12, WHITE, undefined, undefined, 1);
  band(bump, F, .13, .035, .2, .05, TRIM, -1.02, 1.02); band(bump, F, .2, .05, .225, -.03, 0x232835, -1.02, 1.02, 1); // Lippe
  band(bump, G, .555, 0, .785, -.004, TRIM); band(bump, G, .785, -.004, .797, -.07, TRIM, undefined, undefined, 1); add(body, bump, .017, false, .5);
  add(body, t, 0, false, .5);

  // Anbauteile
  const d = new Mesh();
  for (const x of [-1, 1]) {
    d.box(.08, .03, .05, x * .775, .925, -.4, TRIM); d.box(.17, .115, .075, x * .865, .965, -.41, TRIM, .86); d.box(.13, .08, .012, x * .865, .962, -.368, 0x5b6c94, .9); // Spiegel
    // Klappscheinwerfer: hinten flach auslaufend, Deckel in Wagenfarbe
    const w = .165, cx = x * .5, zf = -1.965, zb = -1.66, yf = top(zf) + .015, hb = top(zb) + .05, hf = .865, P = (s, y, z) => [cx + s * w, y, z], o = [cx, .7, -1.84];
    for (const s of [-1, 1]) d.quad(P(s, yf, zf), P(s, hf, zf), P(s, hb, zb), P(s, yf, zb), TRIM, o);
    d.quad(P(-1, yf, zf), P(1, yf, zf), P(1, hf, zf), P(-1, hf, zf), TRIM, o); d.quad(P(-1.04, hf + .004, zf + .03), P(1.04, hf + .004, zf + .03), P(1.04, hb + .006, zb), P(-1.04, hb + .006, zb), WHITE, o); d.quad(P(-1.06, hf, zf - .035), P(1.06, hf, zf - .035), P(1.04, hf + .004, zf + .03), P(-1.04, hf + .004, zf + .03), TRIM, o); d.quad(P(-1.06, hf, zf - .035), P(1.06, hf, zf - .035), P(1, hf - .03, zf), P(-1, hf - .03, zf), TRIM, [cx, 1.2, zf]);
  }
  add(body, d, .012, true);
  const pipe = new Mesh(); // Auspuff und Abschlepphaken
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28319, b = ((i + 1) / 12) * 6.28319, P = (t, r, z) => [-.33 + Math.cos(t) * r, .205 + Math.sin(t) * r, z]; pipe.quad(P(a, .042, 1.75), P(b, .042, 1.75), P(b, .046, 2.17), P(a, .046, 2.17), 0x9aa1b3, [-.33, .205, 1.95]); dark.push([P(a, .038, 2.168), P(b, .038, 2.168), [-.33, .205, 2.168], [-.33, .205, 2.168]]); }
  pipe.box(.022, .05, .07, .56, .215, 2.08, 0x3b4150); add(body, pipe, .01, false, .8);
  body.add(patch(dark, basic(0x05070c)));

  // Leuchten
  const red = basic(0xc01f26), core = basic(0xffb04a), amber = basic(0xe2701c), beam = basic(0xfff3b0), clear = basic(0xc9d2e4), chrome = basic(0x8e97ad), deep = basic(0x6d0f18), ink = basic(INK), put = (...a) => body.add(lens(...a));
  for (const x of [-1, 1]) {
    const R = (a, b, ...r) => put(G, x > 0 ? a : -b, x > 0 ? b : -a, ...r);
    R(.33, .85, .59, .765, .006, deep); R(.7, .84, .598, .757, .01, amber); R(.345, .69, .598, .757, .01, red); // Blinker, Rücklicht
    R(.62, .672, .625, .73, .014, core); R(.5, .59, .625, .73, .014, core); R(.385, .47, .606, .672, .014, clear); // Kammern, Rückfahrlicht
    for (const s of [.482, .605, .695]) R(s - .004, s + .004, .594, .761, .018, ink); R(.34, .84, .682, .687, .018, deep);
    R(.215, .25, .6, .66, .012, clear); // Kennzeichenlicht
    const f = (a, b, ...r) => put(F, x > 0 ? a : -b, x > 0 ? b : -a, ...r); f(.34, .47, .482, .545, .0, amber); f(.48, .7, .482, .545, .0, clear); f(.475, .48, .48, .547, .002, ink);
    const y0 = .676, P = (z, y) => [x * (sideX(z, Math.min(y, top(z))) + .007), y, z]; body.add(patch([[P(-1.93, .636), P(-1.72, .64), P(-1.72, .69), P(-1.93, y0)]], amber)); // Seitenblinker
    const L = (w, h, z, mt) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); q.rotation.y = Math.PI; q.position.set(x * .5, .772, z); body.add(q); }; L(.27, .135, -1.969, chrome); L(.235, .105, -1.973, beam);
  }
  for (const y of [.492, .512, .532]) put(F, -.32, .32, y, y + .007, .001, basic(0x39405a)); // Kühlerlamellen

  // Fugen und Kleinteile als Tuschestriche
  const lines = [], stripe = (Q, w, f) => { const P = [Q[0]]; for (let i = 1; i < Q.length; i++) { const n = Math.ceil(Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) / .07); for (let k = 1; k <= n; k++) P.push([lerp(Q[i - 1][0], Q[i][0], k / n), lerp(Q[i - 1][1], Q[i][1], k / n)]); } for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w / 2, ny = ((b[0] - a[0]) / l) * w / 2; lines.push([f(a[0] - nx, a[1] - ny), f(b[0] - nx, b[1] - ny), f(b[0] + nx, b[1] + ny), f(a[0] + nx, a[1] + ny)]); } };
  const chr = [];
  for (const x of [-1, 1]) {
    const sd = (z, y) => [x * (sideX(z, Math.min(y, top(z))) + .005), y, z];
    stripe([[-.55, .85], [-.56, .7], [-.55, .575], [-.55, .46], [-.53, .3], [-.5, .23]], .009, sd); stripe([[.53, .87], [.54, .575], [.54, .46], [.52, .23]], .009, sd); stripe([[-.5, .23], [.52, .23]], .007, sd); // Tür
    stripe([[-.55, .846], [.53, .874]], .006, sd);
    stripe([[.33, .798], [.47, .798]], .034, (z, y) => [x * (sideX(z, y) + .008), y, z]); stripe([[.4, .745], [.416, .745]], .016, sd); // Griff, Schloss
    if (x > 0) stripe([[1.3, .84], [1.46, .84], [1.46, .73], [1.3, .73], [1.3, .84]], .006, sd); // Tankdeckel
    stripe([[-.72, .892], [-.02, 1.262], [.3, 1.277], [.65, 1.277], [.9, 1.256]], .012, (z, y) => [x * (cabX(y) + .004), y, z]); // Regenleiste
    stripe([[-1.985, .84], [-1.5, .86], [-.76, .885]], .008, (z, u) => { const p = topP(z, x * u); return [p[0], p[1] + .004, z]; }); // Haubenfuge
    stripe([[-1.55, .3], [-1.0, .34]], .005, (z, u) => { const p = topP(z, x * u); return [p[0], p[1] + .004, z]; });
    stripe([[-.79, .1], [-.79, .62]], .02, (z, u) => { const p = topP(z, x * u); return [p[0], p[1] + .012, z + .07 * u]; }); // Frontwischer
    stripe([[.93, .97], [1.62, .955]], .007, (z, u) => cabP(z < .94 ? 4.02 : 5.95, x * u, .004));
    stripe([[-.3, .966], [.42, .966]], .007, (z, y) => [x * (cabX(.915) + .012), .915 + (y - .966), z]);
  }
  stripe([[-.95, 0], [.95, 0]], .008, (u, k) => cabP(4.04, u, .004 + k)); // Oberkante Heckklappe
  stripe([[-.9, 0], [.9, 0]], .009, (u, k) => { const p = topP(1.965 + k, u); return [p[0], p[1] + .004, p[2]]; }); stripe([[-.86, 0], [.86, 0]], .012, (u, k) => { const p = topP(-1.975 + k, u); return [p[0], p[1] + .004, p[2]]; });
  // Heckwischer: Arm und Blatt auf der Scheibe
  const gl = (off) => (u, v) => cabP(v, u, off); { const f = gl(.016), a = [.02, 5.93], b = [-.5, 5.2], c = [-.74, 4.85]; for (const [p, q, w] of [[a, b, .02], [[-.3, 5.62], c, .034]]) lines.push([f(p[0] - w, p[1]), f(q[0] - w * .6, q[1]), f(q[0] + w * .6, q[1]), f(p[0] + w, p[1])]); }
  { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28319, b = ((i + 1) / 10) * 6.28319, q = topP(1.875, 0), P = (t, r) => [q[0] + Math.cos(t) * r, q[1] + .006 + Math.sin(t) * r * .5, q[2] - Math.sin(t) * r * .85]; lines.push([P(a, .019), P(b, .019), [q[0], q[1] + .006, q[2]], [q[0], q[1] + .006, q[2]]]); chr.push([P(a, .011), P(b, .011), [q[0], q[1] + .01, q[2]], [q[0], q[1] + .01, q[2]]]); } }
  body.add(patch(lines, ink), patch(chr, chrome));

  // Schriften
  const deck = (txt, w, h, u, font, box) => { const q = label(txt, w, h, '#151925', box, font), a = topP(1.83, u), b = topP(1.93, u); q.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .006, 1.88 + .004); q.rotation.x = -Math.atan2(.1, a[1] - b[1]); body.add(q); };
  deck('TWIN CAM 16', .36, .05, -.6, 'italic 900 34px Arial,sans-serif'); deck('HACHI', .22, .058, .68, '900 58px Arial,sans-serif', '#c9cedb');
  const tag = label('HACHI', .17, .036, '#d9deea', null, '700 40px Arial,sans-serif'); tag.position.set(0, .757, 2.052); body.add(tag);
  const plate = label('峠 08-15', .33, .165, '#1d3a2c', '#eceadb', 'bold 74px sans-serif'); plate.position.set(0, .652, 2.064); body.add(plate);
  const nose = label('HACHI', .17, .045, '#f0f2f8', '#a3141f', '900 54px Arial,sans-serif'); nose.rotation.y = Math.PI; nose.position.set(0, .515, -2.122); body.add(nose);
  const fp = label('峠 08-15', .33, .165, '#1d3a2c', '#eceadb', 'bold 74px sans-serif'); fp.rotation.y = Math.PI; fp.position.set(0, .38, -2.133); body.add(fp);
  for (const x of [-1, 1]) { const q = label('夜走り', .6, .18, '#10131c', null, '900 74px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'); q.position.set(x * .814, .69, -.1); q.rotation.y = (x * Math.PI) / 2; q.rotation.order = 'YXZ'; q.rotation.x = -.06; body.add(q); }

  // Flächen mit gleichem Material zusammenfassen: deutlich weniger Zeichenaufrufe auf dem Handy
  const groups = new Map(); for (const o of [...body.children]) if (o.material.isMeshBasicMaterial && !o.material.transparent && o.geometry.attributes.uv && !o.geometry.index) { body.remove(o); groups.set(o.material, [...(groups.get(o.material) || []), o.geometry]); }
  for (const [mat, g] of groups) body.add(new THREE.Mesh(mergeGeometries(g), mat));

  const wheels = [];
  for (const z of [ZF, ZR]) for (const x of [-1, 1]) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * .7, RY, z); st.add(sp); add(sp, wheel(x), .009, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, lamps: [-1, 1].map((x) => new THREE.Vector3(x * .56, .68, 2.06)), brake(on) { red.color.set(on ? 0xff2b2b : 0xc01f26); core.color.set(on ? 0xfff0b0 : 0xffb04a); deep.color.set(on ? 0xa3141f : 0x6d0f18); } };
}
