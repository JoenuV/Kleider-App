import * as THREE from 'three';
import { Mesh, add, INK, lerp, smooth, patch, basic } from './carparts.js';
// Karosserie-Baukasten: Der Umriss von oben läuft einmal ums Auto, die Flanke entsteht daraus mit einem
// Höhenprofil (inset), die Kabine sitzt als weiche Schale darauf. Vorn ist -z, Masse in Metern.
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
export const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const X2 = [-1, 1];
export function shell(C) {
const { col, ZF, ZR, RY, ARCH } = C, INNER = 0x0a0c12, sh = smooth(C.shoulder), mid = smooth(C.middle), sill = smooth(C.sill), inset = smooth(C.inset), tuck = smooth(C.tuck), CAB = C.cabin, DROP = C.drop ?? .03, HUMP = C.hump ?? 0;
const OUT = (() => { // dicht abgetastet, mit Bogenlänge l und Normale
  const c = new THREE.CatmullRomCurve3(C.outline.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), p = c.getPoints(500), r = []; let l = 0;
  p.forEach((q, i) => { if (i) l += q.distanceTo(p[i - 1]); const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], h = Math.hypot(b.x - a.x, b.z - a.z); r.push([l, q.x, q.z, (b.z - a.z) / h, -(b.x - a.x) / h]); }); r[0][3] = r.at(-1)[3] = 0; return r;
})();
const LEN = OUT.at(-1)[0];
const find = (v, k) => { let a = 0, b = OUT.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (OUT[m][k] < v) a = m; else b = m; } const f = Math.min(1, Math.max(0, (v - OUT[a][k]) / (OUT[b][k] - OUT[a][k] || 1))); return OUT[a].map((e, i) => lerp(e, OUT[b][i], f)); };
const lOf = (z) => find(z, 2)[0];
// Punkt auf der Haut: l = Bogenlänge ab Nase, y = Höhe, x = Seite, off = Abstand nach aussen
const skin = (l, y, x = 1, off = 0) => { const [, X, z, nx, nz] = find(l, 0), v = (y - sill(z)) / (sh(z) - sill(z)), d = inset(v) * tuck(z) - off; return [x * Math.max(0, X - nx * d), y, z - nz * d]; };
const flank = (z, y, x = 1, off = 0) => skin(lOf(z), y, x, off);
const deck = (l, u, off = 0) => { const z0 = find(l, 0)[2], r = skin(l, sh(z0)), a = Math.abs(u), g = ss(.1, .85, l) * ss(.1, .85, LEN - l), hump = HUMP * Math.exp(-(((a - .78) / .15) ** 2)) * ss(.6, .9, Math.abs(z0)) * (1 - a ** 8); return [u * r[0], r[1] + g * ((mid(z0) - sh(z0)) * (1 - a * a) + .012 * (1 - a ** 6) + hump) + off, r[2]]; };
const dz = (z, u, off) => deck(lOf(z), u, off);

const cab = [0, 1, 2, 3, 4].map((k) => smooth(CAB.map((s, i) => [i, s[k]])));
const roof = (t, u, off = 0) => {
  const at = (T, U) => { const c = 1 - U * U; return new THREE.Vector3(U * cab[2](T), cab[1](T) + cab[3](T) * c, cab[0](T) + cab[4](T) * c); }, p = at(t, u); if (!off) return p.toArray();
  const e = .02, n = at(Math.min(6, t + e), u).sub(at(Math.max(0, t - e), u)).cross(at(t, u + e).sub(at(t, u - e))).normalize(); if (n.y < 0) n.negate(); return p.addScaledVector(n, off).toArray();
};
const tOf = (z) => { let a = 0, b = 6; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (cab[0](m) < z) a = m; else b = m; } return a; };
const side = (z, y, x, off = 0) => { const t = tOf(z), top = cab[1](t), lo = sh(z) - DROP, v = Math.min(1, Math.max(0, (y - lo) / Math.max(.02, top - lo))), b = flank(z, sh(z))[0] + .012; return [x * (lerp(b, cab[2](t), v) + .03 * Math.sin(v * Math.PI) * Math.min(1, (top - lo) * 4) + off), y, z]; };

const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = new Mesh(), dark = [], lines = [];
  const arcs = range(0, Math.PI, 16).map((a) => Math.cos(a) * ARCH), arch = (z, zc) => RY + Math.sqrt(Math.max(0, ARCH ** 2 - (z - zc) ** 2));
  const inArch = (z) => (Math.abs(z - ZF) < ARCH ? ZF : Math.abs(z - ZR) < ARCH ? ZR : null);
  const cols = [...range(0, LEN, 58).filter((l) => inArch(find(l, 0)[2]) === null), ...arcs.flatMap((a) => [lOf(ZF + a), lOf(ZR + a)]), ...(C.hole ? [lOf(C.hole[0]), lOf(C.hole[1])] : [])].sort((a, b) => a - b).filter((v, i, q) => !i || v - q[i - 1] > .004);
  const V = [0, .06, .14, .26, .4, .54, .66, .76, .85, .92, .965, 1], us = [-1, -.96, -.88, -.78, -.66, -.5, -.3, 0, .3, .5, .66, .78, .88, .96, 1];
  for (let i = 0; i < cols.length - 1; i++) {
    const a = cols[i], b = cols[i + 1], za = find(a, 0)[2], zb = find(b, 0)[2], c = (za + zb) / 2, zc = inArch(c), lo = (z) => (zc === null ? sill(z) : Math.max(sill(z), arch(z, zc))), ya = lo(za), yb = lo(zb), Y = (z, v, l) => Math.max(l, lerp(sill(z), sh(z), v)), o = [0, .5, c * .8];
    for (const x of X2) {
      for (let k = 0; k < V.length - 1; k++) { const p = skin(a, Y(za, V[k], ya), x), q = skin(b, Y(zb, V[k], yb), x), r = skin(b, Y(zb, V[k + 1], yb), x), s = skin(a, Y(za, V[k + 1], ya), x); m.tri(p, q, r, col, o); m.tri(p, r, s, col, o); }
      const p = skin(a, ya, x, -.004), q = skin(b, yb, x, -.004);
      if (zc !== null) { const inn = (z, y) => [x * .5, y, z]; dark.push([p, q, inn(zb, yb), inn(za, ya)], [inn(za, .16), inn(zb, .16), inn(zb, yb), inn(za, ya)]); }
    }
    m.noHull = a < .7 || b > LEN - .7; // schmale Streifen an Nase und Heck
    const open = C.hole && c > C.hole[0] && c < C.hole[1]; for (let k = 0; k < us.length - 1; k++) if (!open || Math.abs(us[k] + us[k + 1]) / 2 > C.hole[2]) m.quad(deck(a, us[k]), deck(a, us[k + 1]), deck(b, us[k + 1]), deck(b, us[k]), col, [0, .1, c]);
    m.noHull = false; const f = (l, z, x) => { const p = skin(l, sill(z), x); return [Math.sign(p[0]) * Math.min(.76, Math.abs(p[0])), p[1] + .004, p[2]]; }; dark.push([f(a, za, -1), f(a, za, 1), f(b, zb, 1), f(b, zb, -1)]);
  }
  // Kabine: Dachschale und Flanken
  const T = range(0, 6, 48), UU = range(-1, 1, 12), co = [0, .75, .4];
  if (!C.hole) for (let i = 0; i < T.length - 1; i++) { // offene Autos (hole = [z vorn, z hinten, u]) haben kein Dach
    for (let k = 0; k < UU.length - 1; k++) m.quad(roof(T[i], UU[k]), roof(T[i], UU[k + 1]), roof(T[i + 1], UU[k + 1]), roof(T[i + 1], UU[k]), col, co);
    for (const x of X2) for (let k = 0; k < 9; k++) { const P = (t, v) => { const z = cab[0](t); return side(z, lerp(Math.min(sh(z) - DROP, cab[1](t)), cab[1](t), v), x); }; m.quad(P(T[i], k / 9), P(T[i + 1], k / 9), P(T[i + 1], (k + 1) / 9), P(T[i], (k + 1) / 9), col, co); }
  }
  add(body, m, .02, false, 1.0, C.lack);

  // Scheiben mit runden Ecken und schwarzem Rand
  const rub = basic(0x080a10), pane = (t0, t1, u1, round, mat, off, flip) => { const q = [], uv = [], ts = range(0, 1, 18).map((f) => (1 - Math.cos(f * Math.PI)) / 2), us = range(-1, 1, 10), W = (f) => { const e = Math.min(1, Math.min(f, 1 - f) / round); return u1 * (.8 + .2 * Math.sqrt(1 - (1 - e) ** 2)); };
    for (let i = 0; i < ts.length - 1; i++) for (let k = 0; k < us.length - 1; k++) { const P = (f, u) => roof(lerp(t0, t1, f), u * W(f), off), v = (f, u) => [(u * W(f) / u1 + 1) / 2, flip ? 1 - f : f]; q.push([P(ts[i], us[k]), P(ts[i], us[k + 1]), P(ts[i + 1], us[k + 1]), P(ts[i + 1], us[k])]); uv.push([v(ts[i], us[k]), v(ts[i], us[k + 1]), v(ts[i + 1], us[k + 1]), v(ts[i + 1], us[k])]); } body.add(patch(q, mat, uv)); };
  // Flächen auf der Haut: s = Abstand von Nasen- bzw. Heckmitte, untere und obere Kante als Funktion
  const strip = (back, a, b, lo, hi, off, mat, n = 14, uvd) => { const S = range(a, b, n), q = [], uv = []; for (let i = 0; i < n; i++) { const P = (s, f) => { const x = Math.sign(s) || 1, l = back ? LEN - Math.abs(s) : Math.abs(s), y0 = lo(s), y1 = hi(s); return skin(l, lerp(y0, y1, f), x, off); }, U = (s, f) => (uvd ? uvd(s, f, lo(s), hi(s)) : [0, f]); for (let k = 0; k < 5; k++) { q.push([P(S[i], k / 5), P(S[i + 1], k / 5), P(S[i + 1], (k + 1) / 5), P(S[i], (k + 1) / 5)]); uv.push([U(S[i], k / 5), U(S[i + 1], k / 5), U(S[i + 1], (k + 1) / 5), U(S[i], (k + 1) / 5)]); } } body.add(patch(q, mat, uv)); };
  const pill = (back, x, a, b, y0, y1, off, mat, r = .4) => { const c = (y0 + y1) / 2, h = (y1 - y0) / 2, k = (s) => { const f = (Math.abs(s) - a) / (b - a), e = Math.min(1, Math.min(f, 1 - f) / r); return h * (.25 + .75 * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2))); }; strip(back, x * a, x * b, (s) => c - k(s), (s) => c + k(s), off, mat, 16); };
  const ink = basic(C.seam ?? INK);
  const seam = (Q, w, f) => { const P = [Q[0]]; for (let i = 1; i < Q.length; i++) { const n = Math.ceil(Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) / .05); for (let k = 1; k <= n; k++) P.push([lerp(Q[i - 1][0], Q[i][0], k / n), lerp(Q[i - 1][1], Q[i][1], k / n)]); } for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w / 2, ny = ((b[0] - a[0]) / l) * w / 2; lines.push([f(a[0] - nx, a[1] - ny), f(b[0] - nx, b[1] - ny), f(b[0] + nx, b[1] + ny), f(a[0] + nx, a[1] + ny)]); } };
  const curveOf = (P, n = 24) => new THREE.CatmullRomCurve3(P.map(([a, b]) => new THREE.Vector3(a, b, 0))).getPoints(n).map((p) => [p.x, p.y]), oval = (a, b, ra, rb) => range(0, 6.2832, 22).map((t) => [a + Math.cos(t) * ra, b + Math.sin(t) * rb]);
  // Fläche auf der Kabinenflanke: Vieleck l um Mitte c, Textur über das Rechteck box = [z0, y0, Breite, Höhe]
  const glass = (l0, c, x, off, mat, box) => { const l = []; l0.forEach((p, i) => { const n = l0[(i + 1) % l0.length], k = Math.ceil(Math.hypot(n[0] - p[0], n[1] - p[1]) / .05); for (let j = 0; j < k; j++) l.push([lerp(p[0], n[0], j / k), lerp(p[1], n[1], j / k)]); }); const q = [], uv = [], w = (p) => [(p[0] - box[0]) / box[2], (p[1] - box[1]) / box[3]]; l.forEach((p, i) => { const n = l[(i + 1) % l.length]; for (const [f0, f1] of [[0, .3], [.3, .55], [.55, .75], [.75, .9], [.9, 1]]) { const g = (e, f) => [lerp(c[0], e[0], f), lerp(c[1], e[1], f)], r = [g(p, f0), g(n, f0), g(n, f1), g(p, f1)]; q.push(r.map((e) => side(e[0], e[1], x, off + .004))); uv.push(r.map(w)); } }); body.add(patch(q, mat, uv)); };
  const grow = (l, c, a, b) => l.map(([z, y]) => { const p = z - c[0], q = y - c[1], r = Math.hypot(p, q); return [z + (p / r) * a, y + (q / r) * b]; });
  const slab = (M, P0, P1, h, cl) => { for (let i = 0; i < P0.length - 1; i++) { const up = (p) => [p[0], p[1] + h, p[2]], a = P0[i], b = P0[i + 1], c = P1[i + 1], e = P1[i], o = [0, 1, 2].map((k) => (a[k] + b[k] + c[k] + e[k]) / 4 + (k === 1 ? h / 2 : 0)); M.quad(up(a), up(b), up(c), up(e), cl, o); M.quad(a, b, c, e, cl, o); M.quad(a, b, up(b), up(a), cl, o); M.quad(e, c, up(c), up(e), cl, o); if (!i) M.quad(a, e, up(e), up(a), cl, o); if (i === P0.length - 2) M.quad(b, c, up(c), up(b), cl, o); } };
  // Aussenspiegel: c Mitte, r halbe Masse [Breite, Höhe, Tiefe vorn, hinten], foot Ansatz an der Tür
  const mirror = (M, x, c, r, foot, sq = 1, tint = col) => { const N = 14, J = 7, pw = (v) => Math.sign(v) * Math.abs(v) ** sq, P = (i, j) => { const a = (i / N) * 6.2832, b = (j / J) * Math.PI, s = Math.sin(b) ** sq; return [c[0] + pw(Math.cos(a)) * s * r[0], c[1] + pw(Math.sin(a)) * s * r[1], c[2] - (Math.cos(b) > 0 ? Math.cos(b) * r[2] : Math.cos(b) * r[3])]; }; for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) M.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), tint, c); const s = foot, e = c[0] - x * r[0] * .55; M.quad([s[0], s[1], s[2] - .04], [s[0], s[1], s[2] + .05], [e, c[1] - .015, c[2] + .02], [e, c[1] - .015, c[2] - .06], tint, [s[0], 0, s[2]]);
    const g = []; for (let i = 0; i < 14; i++) { const Q = (t, k) => [c[0] + pw(Math.cos(t)) * r[0] * .82 * k, c[1] + pw(Math.sin(t)) * r[1] * .76 * k, c[2] + r[3] + .004]; g.push([Q((i / 14) * 6.2832, 1), Q(((i + 1) / 14) * 6.2832, 1), Q(0, 0), Q(0, 0)]); } body.add(patch(g, basic(0x6f82b4))); };
  // Auspuffrohr mit Profil [Radius, z]; ab Ring `inn` liegt die Fläche innen
  const pipe = (M, cx, cy, ring, inn, zd) => { const N = 20, r0 = ring.at(-1)[0]; for (let i = 0; i < N; i++) { const P = ([r, z], t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r, z], a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; for (let k = 0; k < ring.length - 1; k++) M.quad(P(ring[k], a), P(ring[k + 1], a), P(ring[k + 1], b), P(ring[k], b), k >= inn ? 0x5b6480 : 0xb4bbcb, k >= inn ? [cx + Math.cos(a) * .3, cy + Math.sin(a) * .3, zd] : [cx, cy, (ring[k][1] + ring[k + 1][1]) / 2 - .03]); dark.push([P([r0 + .004, zd], a), P([r0 + .004, zd], b), P([0, zd], 0), P([0, zd], 0)]); } };
  const fl = (x) => (z, y) => flank(z, y, x, .005), hd = (x) => (z, u) => { const p = dz(z, x * u); return [p[0], p[1] + .005, p[2]]; };
  const put = (q, x, y, z, ry, rx = 0) => { q.rotation.order = 'YXZ'; q.rotation.set(rx, ry, 0); q.position.set(x, y, z); body.add(q); return q; };
  const back = (s, y, off) => skin(LEN - Math.abs(s), y, Math.sign(s) || 1, off), front = (s, y, off) => skin(Math.abs(s), y, Math.sign(s) || 1, off);
  const finish = () => { body.add(patch(lines, ink), patch(dark, basic(0x05070c))); };
  return { root, body, dark, lines, ink, rub, LEN, sh, skin, flank, deck, dz, roof, side, pane, strip, pill, seam, curveOf, oval, glass, grow, slab, mirror, pipe, fl, hd, put, back, front, finish };
}
