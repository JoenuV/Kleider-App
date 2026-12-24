import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, wheel, merge, INK } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// Miataaaaaaa: roter Roadster, offen oder mit Stoffverdeck, mit Klappscheinwerfern, lächelndem Maul und echtem Cockpit
const RED = 0xcf2420, TRIM = 0x10121a, INNER = 0x0a0c12, SEAT = 0x232734, CLOTH = 0x232733, SUIT = 0x2c56b8;
const ZF = -1.15, ZR = 1.15, RY = .298, ARCH = .338, HOLE = [-.42, .84, .85];
const SHAPE = { col: RED, ZF, ZR, RY, ARCH, hump: .02, drop: .02, hole: HOLE,
  outline: [[0, -1.975], [.3, -1.955], [.53, -1.895], [.69, -1.775], [.775, -1.58], [.822, -1.15], [.8, -.65], [.788, 0], [.798, .5], [.835, 1.15], [.815, 1.5], [.755, 1.76], [.6, 1.9], [.34, 1.96], [0, 1.975]],
  shoulder: [[-1.975, .475], [-1.89, .56], [-1.72, .645], [-1.45, .73], [-1.15, .785], [-.8, .805], [-.4, .81], [.2, .805], [.6, .82], [1.15, .855], [1.5, .85], [1.78, .81], [1.975, .765]],
  middle: [[-1.975, .48], [-1.89, .57], [-1.72, .665], [-1.45, .755], [-1.15, .815], [-.8, .855], [-.45, .87], [.2, .83], [.6, .84], [1, .885], [1.5, .885], [1.78, .835], [1.975, .77]],
  sill: [[-1.975, .2], [-1.5, .185], [-.9, .18], [.9, .18], [1.5, .21], [1.975, .27]],
  inset: [[0, .1], [.12, .045], [.3, .012], [.5, 0], [.68, .006], [.84, .026], [.94, .055], [1, .1]],
  tuck: [[-1.975, 1.1], [-1.6, 1], [1.5, 1], [1.975, .8]],
  cabin: [[-.57, .845, .69, .035, -.13], [-.33, 1.0, .645, .045, -.1], [-.12, 1.13, .6, .05, -.07], [.0, 1.2, .575, .05, -.055], [.1, 1.21, .57, .05, -.04], [.2, 1.21, .57, .05, 0], [.3, 1.21, .57, .05, 0]] };
const lampTex = (on) => paint(256, 128, (x, w, h) => { x.fillStyle = on ? '#e0222a' : '#8f141d'; x.fillRect(0, 0, w, h); x.fillStyle = on ? '#ff5a4a' : '#b81d26'; x.fillRect(0, 12, w, 34); x.fillStyle = '#d9661c'; x.fillRect(150, 0, 106, h); x.fillStyle = '#f29a44'; x.fillRect(150, 14, 106, 26); x.fillStyle = 'rgba(12,5,9,.35)'; for (let y = 8; y < h; y += 16) x.fillRect(0, y, w, 4); const c = (r, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(68, 64, r * .92, r, 0, 0, 7); x.fill(); }; c(54, '#2a070b'); c(47, on ? '#ff3b34' : '#c4222a'); c(26, '#2a070b'); c(21, on ? '#fff2cc' : '#cdd4e2'); });
const glassTex = () => paint(512, 200, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#0e1424'); g.addColorStop(1, '#30426c'); x.fillStyle = g; x.fillRect(0, 0, w, h); poly(x, 'rgba(160,188,240,.36)', [40, 0], [150, 0], [70, 200], [0, 200], [0, 90]); poly(x, 'rgba(160,188,240,.2)', [186, 0], [208, 0], [128, 200], [106, 200]); poly(x, 'rgba(160,188,240,.16)', [400, 0], [470, 0], [390, 200], [320, 200]); });

export function buildMiata() {
  const S = shell(SHAPE), { root, body, flank, dz, roof, strip, pill, seam, slab, mirror, pipe, put, back, front, finish } = S;
  const gloss = basic(TRIM), inner = basic(INNER), amber = basic(0xe2701c), chrome = basic(0xaab2c6), deep = basic(0x8a1620), ink = basic(INK);

  // Cockpit: Wanne, Armaturenbrett, Sitze, Lenkrad rechts
  const [z0, z1] = HOLE, U = .88, Z = range(z0, z1, 10), rim = (z, u) => { const p = dz(z, u); return [p[0], p[1] - .004, p[2]]; }, tub = [], fl = .36;
  for (const x of X2) for (let i = 0; i < Z.length - 1; i++) { const a = rim(Z[i], x * U), b = rim(Z[i + 1], x * U); tub.push([a, b, [b[0] * .92, fl, b[2]], [a[0] * .92, fl, a[2]]]); }
  const cross = range(-U, U, 10); for (const z of [z0, z1]) for (let i = 0; i < 10; i++) { const a = rim(z, cross[i]), b = rim(z, cross[i + 1]); tub.push([a, b, [b[0], fl, b[2]], [a[0], fl, a[2]]]); }
  tub.push([[-.7, fl, z0], [.7, fl, z0], [.7, fl, z1], [-.7, fl, z1]]); body.add(patch(tub, basic(0x12141d)));
  const ck = new Mesh();
  { const Q = range(-.62, .62, 14), hood = (u) => .03 * Math.exp(-(((u - .33) / .16) ** 2)); slab(ck, Q.map((u) => [u, .665, -.44 - .02 * (1 - u * u)]), Q.map((u) => [u, .67 + hood(u) * .4, -.17]), .125, 0x1b1f2b); ck.box(.2, .3, .8, 0, .47, .2, 0x181b26, .8); ck.box(.03, .1, .03, 0, .67, .12, 0x0d0f16); ck.box(.05, .05, .05, 0, .735, .12, 0xc9cfdc); }
  { const q = [], us = range(-.87, .87, 14), P = (u, f) => dz(lerp(-.52 - .125 * (1 - u * u), z0 + .004, f), u, .007); for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) q.push([P(us[i], j / 4), P(us[i + 1], j / 4), P(us[i + 1], (j + 1) / 4), P(us[i], (j + 1) / 4)]); body.add(patch(q, basic(0x1b1f2b))); } // Ablage unter der Scheibe
  // Rohr mit wechselndem Radius durch Punkte [x, y, z, rx, rz]
  const tube = (m, P, col, n = 12) => { for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const f = (p, t) => [p[0] + Math.cos(t) * p[3], p[1], p[2] + Math.sin(t) * (p[4] ?? p[3])], a = (j / n) * 6.2832, b = ((j + 1) / n) * 6.2832; m.quad(f(P[i], a), f(P[i], b), f(P[i + 1], b), f(P[i + 1], a), col, [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, (P[i][2] + P[i + 1][2]) / 2]); } };
  for (const x of [-.33, .33]) { ck.box(.46, .14, .5, x, .45, .3, SEAT, .92); tube(ck, [[x, .45, .56, .22, .06], [x, .6, .6, .235, .07], [x, .82, .66, .2, .06], [x, .885, .675, .12, .045], [x, .9, .68, .09, .035], [x, .93, .685, .115, .05], [x, 1.02, .7, .115, .05], [x, 1.05, .705, .07, .03], [x, 1.055, .706, .001, .001]], SEAT, 14); }
  { const wz = -.05, wy = .8, T = 18, R = .16, P = (t, r, o) => [.33 + Math.cos(t) * r, wy + Math.sin(t) * r * .92 + o * .3, wz + Math.sin(t) * r * .38 * -1 + o]; for (let i = 0; i < T; i++) { const a = (i / T) * 6.2832, b = ((i + 1) / T) * 6.2832, o = P((a + b) / 2, R - .01, .01); ck.quad(P(a, R, 0), P(b, R, 0), P(b, R, .024), P(a, R, .024), 0x0b0d13, P(a, 0, 0)); ck.quad(P(a, R - .024, .024), P(b, R - .024, .024), P(b, R, .024), P(a, R, .024), 0x2b3040, [o[0], o[1], o[2] - .2]); } for (const t of [.15, 2.99, 4.71]) ck.quad(P(t - .13, R - .02, .012), P(t + .13, R - .02, .012), P(t + .3, .04, .012), P(t - .3, .04, .012), 0x2b3040, [.33, wy, wz - .3]); }
  add(body, ck, .008, false, .5);
  // Fahrer am rechten Steuer: offen sieht man ihn über den Türen, hinter Glas nie (alle Scheiben sind dunkel getönt)
  const fig = new Mesh(), crew = new THREE.Group();
  { const x = .33; tube(fig, [[x, .5, .42, .16, .1], [x, .66, .46, .185, .11], [x, .8, .5, .2, .105], [x, .87, .51, .13, .08], [x, .9, .51, .065, .06], [x, .95, .505, .06, .06]], SUIT, 14);
    const H = [x, 1.045, .49], HN = 14, HJ = 9, h = (i, j, k = 1) => { const a = (i / HN) * 6.2832, b = (j / HJ) * Math.PI; return [H[0] + Math.cos(a) * Math.sin(b) * .118 * k, H[1] + Math.cos(b) * .128 * k, H[2] + Math.sin(a) * Math.sin(b) * .138 * k]; }; for (let i = 0; i < HN; i++) for (let j = 0; j < HJ; j++) fig.quad(h(i, j), h(i + 1, j), h(i + 1, j + 1), h(i, j + 1), 0xeef0f6, H);
    const v = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const p = (a, b) => { const t = Math.PI * 1.5 + (a / 10 - .5) * 2.5, q = 1.3 + b * .17; return [H[0] + Math.cos(t) * Math.sin(q) * .121, H[1] + Math.cos(q) * .131, H[2] + Math.sin(t) * Math.sin(q) * .141]; }; v.push([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]); } crew.add(patch(v, basic(0x141a2a)));
    const s = []; for (let j = 1; j < 9; j++) { const p = (w, b) => { const q = (b / 10) * Math.PI - .55; return [H[0] + w * .026, H[1] + Math.cos(q) * .132, H[2] + Math.sin(q) * .142]; }; s.push([p(-1, j), p(1, j), p(1, j + 1), p(-1, j + 1)]); } crew.add(patch(s, basic(RED)));
    for (const k of X2) { const a = [x + k * .19, .8, .47], e = [x + k * .235, .68, .24], g = [x + k * .14, .8, -.0], arm = (p, q, r0, r1) => { const N = 8, f = (c, t, r) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]]; for (let j = 0; j < N; j++) { const t = (j / N) * 6.2832, u = ((j + 1) / N) * 6.2832; fig.quad(f(p, t, r0), f(p, u, r0), f(q, u, r1), f(q, t, r1), SUIT, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]); } }; arm(a, e, .062, .05); arm(e, g, .05, .04); fig.box(.07, .07, .07, ...g, 0x14161e); } }
  add(crew, fig, .009, false, .6); merge(crew);
  const tuck = new THREE.Group();
  { const w = new Mesh(), Q = range(-.72, .72, 16), f = (z, y, k) => Q.map((u) => [u * k, y - .035 * u * u, z - .06 * u * u]); slab(w, f(.8, .845, .98), f(1.02, .885, .95), .055, TRIM); add(tuck, w, .012, false, .6); merge(tuck); body.add(tuck); } // zusammengelegtes Verdeck

  // Windschutzscheibe: roter Rahmen, getöntes Glas
  { const w = new Mesh(), k = new Mesh(), T = range(0, 3, 12), O = (t, u, a, b) => { const p = roof(t, u, a); return [p[0], p[1], p[2] + b]; };
    const beam = (P, Q, m, col) => { for (let i = 0; i < P.length - 1; i++) { const c = [0, 1, 2].map((e) => (P[i][0][e] + Q[i + 1][1][e]) / 2), q = (a, b, d, e) => m.quad(a, b, d, e, col, c); q(P[i][0], P[i + 1][0], Q[i + 1][0], Q[i][0]); q(P[i][1], P[i + 1][1], Q[i + 1][1], Q[i][1]); q(P[i][0], P[i + 1][0], P[i + 1][1], P[i][1]); q(Q[i][0], Q[i + 1][0], Q[i + 1][1], Q[i][1]); } };
    for (const x of X2) { beam(T.map((t) => [O(t, x * 1.03, .02, 0), O(t, x * 1.03, -.03, .02)]), T.map((t) => [O(t, x * .925, .02, 0), O(t, x * .925, -.03, .02)]), w, RED); beam(T.map((t) => [O(t, x * .925, .014, 0), O(t, x * .925, -.026, .02)]), T.map((t) => [O(t, x * .885, .012, 0), O(t, x * .885, -.026, .02)]), k, TRIM); }
    const Q = range(-1.03, 1.03, 14); beam(Q.map((u) => [O(3.12, u, .02, 0), O(3.12, u, -.03, .015)]), Q.map((u) => [O(2.76, u, .02, 0), O(2.76, u, -.03, .015)]), w, RED); const Q2 = range(-.92, .92, 14); beam(Q2.map((u) => [O(2.78, u, .014, 0), O(2.78, u, -.026, .015)]), Q2.map((u) => [O(2.6, u, .012, 0), O(2.6, u, -.026, .015)]), k, TRIM); beam(Q2.map((u) => [O(.22, u, .012, 0), O(.22, u, -.02, .015)]), Q2.map((u) => [O(-.02, u, .012, 0), O(-.02, u, -.02, .015)]), k, TRIM);
    k.box(.2, .055, .03, 0, 1.165, .0, TRIM); add(body, w, .012, false, .9); add(body, k, .006, false, .4);
    const g = [], uv = [], us = range(-.89, .89, 8), ts = range(.2, 2.62, 8), v = (t, u) => [(u / .89 + 1) / 2, (t - .2) / 2.42]; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const p = [[ts[i], us[j]], [ts[i], us[j + 1]], [ts[i + 1], us[j + 1]], [ts[i + 1], us[j]]]; g.push(p.map(([t, u]) => roof(t, u, 0))); uv.push(p.map(([t, u]) => v(t, u))); } body.add(patch(g, glassTex(), uv)); }

  // Klappscheinwerfer: Gehäuse um die hintere Kante drehbar, Deckel in Wagenfarbe
  const lids = [];
  const pods = X2.map((x) => { const g = new THREE.Group(), m = new Mesh(), lid = new Mesh(), W = .128, H = .215, D = .27, y = .735; g.position.set(x * .54, y, -1.4);
    const F = [[-W, -.12, -D + .03], [W, -.12, -D + .03], [W, H - .06, -D - .01], [-W, H - .06, -D - .01]], B = [[-W, -.1, 0], [W, -.1, 0], [W, .012, .0], [-W, .012, 0]], o = [0, 0, -.13]; m.quad(...F, 0x14161f, o); for (const i of [1, 3]) m.quad(F[i], F[(i + 1) % 4], B[(i + 1) % 4], B[i], 0x14161f, o);
    const a = [F[3], F[2], B[2], B[3]], up = (p, k) => [p[0] * 1.05, p[1] + k, p[2] - (p[2] < -.1 ? .012 : -.012)]; lid.quad(...a.map((p) => up(p, .016)), RED, [0, -1, -.1]); for (let i = 0; i < 4; i++) lid.quad(up(a[i], .016), up(a[(i + 1) % 4], .016), up(a[(i + 1) % 4], -.004), up(a[i], -.004), i === 0 ? TRIM : RED, [0, .1, -.13]);
    add(g, m, .009, false, .5); add(g, lid, .009, false, .6);
    const c = (r, off, mat, cy = 0) => { const q = [], P = (t, k) => { const py = .022 + cy + Math.sin(t) * r * k; return [Math.cos(t) * r * k, py, -D + .03 - .04 * ((py + .12) / .275) - off]; }; for (let i = 0; i < 24; i++) q.push([P(i * .2618, 1), P((i + 1) * .2618, 1), P(0, 0), P(0, 0)]); g.add(patch(q, mat)); }; c(.103, .003, chrome); c(.092, .006, basic(0xfff0a8)); c(.06, .009, basic(0xfffbe4)); c(.026, .012, basic(0xffffff));
    merge(g); body.add(g); return g; });
  for (const x of X2) { const q = [], P = (a, b) => { const px = lerp(.405, .675, a), z = lerp(-1.68, -1.39, b), p = dz(z, px / dz(z, 1)[0], .006); return [x * p[0], p[1], p[2]]; }; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) q.push([P(i / 6, j / 6), P((i + 1) / 6, j / 6), P((i + 1) / 6, (j + 1) / 6), P(i / 6, (j + 1) / 6)]); body.add(patch(q, inner)); // Schacht
    const m = new Mesh(), g = new THREE.Group(); for (const c of q) m.quad(...c.map((p) => [p[0], p[1] + .006, p[2] - .003]), RED, [x * .54, 0, -1.4]); add(g, m, .007, false, .6); g.visible = false; body.add(g); lids.push(g); } // Deckel, wenn die Scheinwerfer zu sind

  // Front: Blinkergläser, lächelndes Maul, Fugen
  for (const x of X2) { pill(false, x, .37, .7, .487, .555, .006, gloss, .3); pill(false, x, .38, .69, .493, .549, .012, basic(0xc9d2e4), .3); pill(false, x, .45, .6, .498, .544, .02, amber, .25); pill(false, x, .93, 1.05, .4, .432, .008, amber, .2); pill(true, x, .95, 1.1, .41, .44, .008, deep, .2); }
  const smile = (s, k) => { const f = Math.min(1, Math.abs(s) / k); return Math.sqrt(1 - f ** 4); };
  strip(false, -.44, .44, (s) => .318 - .088 * smile(s, .44) + .022 * (s / .44) ** 2, (s) => .318 + .056 * smile(s, .44) + .022 * (s / .44) ** 2, .006, basic(0x7d1416), 30);
  strip(false, -.415, .415, (s) => .318 - .072 * smile(s, .415) + .022 * (s / .44) ** 2, (s) => .318 + .042 * smile(s, .415) + .022 * (s / .44) ** 2, .011, inner, 30); strip(false, -.33, .33, () => .305, () => .312, .014, basic(0x39405a), 14);
  // Heck: ovale Leuchten, Kennzeichenmulde, Nebelschlussleuchte
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(), a0 = .37, a1 = .8, R4 = (s, e) => { const f = (Math.abs(s) - (a0 - e)) / (a1 - a0 + 2 * e), g = Math.min(1, Math.min(f, 1 - f) / .26); return .55 + .45 * Math.sqrt(Math.max(0, 1 - (1 - g) ** 2)); };
  for (const x of X2) { strip(true, x * (a0 - .014), x * (a1 + .014), (s) => .62 - .086 * R4(s, .014), (s) => .62 + .086 * R4(s, .014), .007, gloss, 24); strip(true, x * a0, x * a1, (s) => .62 - .074 * R4(s, 0), (s) => .62 + .074 * R4(s, 0), .012, tail, 24, (s, f, lo, hi) => [(Math.abs(s) - a0) / (a1 - a0), .5 + (lerp(lo, hi, f) - .62) / .148]); }
  strip(true, -.3, .3, () => .535, () => .69, .005, basic(0x8d1715), 12); strip(true, -.3, .3, () => .676, () => .69, .008, ink, 12);
  strip(true, -.6, .6, () => .272, (s) => .315 - .03 * ss(.45, .6, Math.abs(s)), .006, inner, 24); strip(true, -.065, .065, () => .29, () => .37, .012, gloss, 4); strip(true, -.052, .052, () => .3, () => .36, .017, basic(0xc4222a), 4);

  // Anbauteile
  const d = new Mesh(), blk = new Mesh(), sk = new Mesh();
  for (const x of X2) mirror(d, x, [x * .885, .92, -.36], [.082, .06, .085, .03], [x * .765, .83, -.36]);
  add(body, d, .012, false, .7);
  { const p = dz(1.12, -.86); blk.quad([p[0] - .004, p[1], p[2]], [p[0] + .004, p[1], p[2]], [p[0] - .01, p[1] + .72, p[2] + .06], [p[0] - .014, p[1] + .72, p[2] + .06], TRIM, [0, 1, 0]); blk.box(.03, .02, .03, p[0], p[1] + .01, p[2], TRIM); add(body, blk, .004, false, .3); }
  for (const x of X2) { const q = range(ZF + ARCH + .02, ZR - ARCH - .02, 8); slab(sk, q.map((z) => { const p = flank(z, .2, x, -.1); return [p[0], .135, p[2]]; }), q.map((z) => { const p = flank(z, .2, x, .0); return [p[0], .135, p[2]]; }), .06, TRIM); } add(body, sk, .008, false, .4);
  const ex = new Mesh(); pipe(ex, .52, .222, [[.036, 1.6], [.038, 1.84], [.052, 1.87], [.055, 1.985], [.047, 1.99], [.042, 1.88]], 3, 1.92); add(body, ex, .009, false, .8);

  // Fugen, Griffe, Schrift
  for (const x of X2) { const f = S.fl(x), hd = S.hd(x);
    seam([[-.5, .8], [-.52, .6], [-.52, .32], [-.48, .26], [.44, .26], [.53, .33], [.57, .5], [.58, .815]], .009, f); seam([[ZF + ARCH + .02, .45], [-.52, .45]], .007, f); seam([[.56, .45], [ZR - ARCH - .02, .45]], .007, f); seam([[-.52, .45], [.56, .45]], .006, f);
    const h = [], P = (a, b) => flank(lerp(.38, .52, a), lerp(.67, .712, b), x, .009), P2 = (a, b) => flank(lerp(.4, .47, a), lerp(.68, .702, b), x, .013), h2 = []; for (let i = 0; i < 4; i++) { h.push([P(i / 4, 0), P((i + 1) / 4, 0), P((i + 1) / 4, 1), P(i / 4, 1)]); h2.push([P2(i / 4, 0), P2((i + 1) / 4, 0), P2((i + 1) / 4, 1), P2(i / 4, 1)]); } body.add(patch(h, chrome), patch(h2, gloss));
    seam([[-.6, .86], [-1.0, .84], [-1.38, .82], [-1.4, .8]], .009, hd); // Haubenfuge bis zum Scheinwerfer
    seam([[1.06, .66], [1.5, .7], [1.8, .74], [1.95, .76]], .008, hd); }
  seam([[-.4, 0], [.4, 0]], .009, (u, k) => { const p = dz(-1.7 + k, u); return [p[0], p[1] + .006, p[2]]; }); seam([[-.66, 0], [.66, 0]], .008, (u, k) => { const p = dz(1.06 + k, u); return [p[0], p[1] + .006, p[2]]; });
  seam([[-1.12, 0], [1.12, 0]], .009, (s, k) => front(s, .455 + k, .006)); seam([[-1.12, 0], [1.12, 0]], .009, (s, k) => back(s, .5 + k, .006));
  finish();
  { const p = back(0, .605, .02); put(label('峠 19-89', .4, .105, '#1b1e28', '#f0c22e', 'bold 58px sans-serif'), 0, .605, p[2] + .006, 0); }
  for (const [t, s, w] of [['Miataaaaaaa', -.47, .22], ['ROADSTER', .47, .17]]) { const p = back(s, .725, .016); put(label(t, w, .045, '#f4f4f0', null, 'italic 900 46px Arial,sans-serif'), p[0], p[1], p[2] + .006, Math.sign(s) * .22, -.1); }
  merge(body);

  // Verdeck als Daumenkino: Bild 0 = offen, letztes Bild = am Scheibenrahmen eingerastet, die Seitenscheiben fahren am Schluss hoch
  const C = [[1.05, .885, .665], [.94, 1.0, .645], [.81, 1.115, .62], [.67, 1.195, .602], [.48, 1.24, .592], [.25, 1.25, .586], [.06, 1.238, .584]], N = 26, US = range(-1, 1, 12), dark = paint(256, 128, (x, w, h) => { x.fillStyle = '#1c2844'; x.fillRect(0, 0, w, h); poly(x, 'rgba(160,188,240,.34)', [40, 0], [92, 0], [40, 128], [0, 128], [0, 90]); poly(x, 'rgba(160,188,240,.2)', [112, 0], [124, 0], [72, 128], [58, 128]); }), side = glassTex(), tops = [];
  const front3 = (u, off) => { const p = roof(3, u, off); return [p[0], p[1], p[2] - .012]; };
  const shut = (i, u) => { if (i === 7) return front3(u * 1.03, .034); const [z, y, w] = C[i], a = Math.abs(u); return [w * u, y - .05 * u * u - .03 * a ** 6, z - .05 * u * u * (i / 7)]; };
  const at = (k, i, u, off = 0) => { const c = shut(i, u), f = [.64 * u, .872 + .006 * i, .84 + .17 * (i % 2 ? .1 : .9)], t = i / 7, m = [c[0], c[1] + .72 * t, c[2] * .4 + .62], g = (1 - k) ** 2, h = 2 * k * (1 - k), e = k * k; return [0, 1, 2].map((n) => f[n] * g + m[n] * h + c[n] * e + (n === 1 ? off * .75 : n === 2 ? off * .65 : 0)); };
  for (let n = 1; n < N; n++) {
    const k = n / (N - 1), g = new THREE.Group(), m = new Mesh(), o = [0, .7, .45]; for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) m.quad(at(k, i, US[j]), at(k, i, US[j + 1]), at(k, i + 1, US[j + 1]), at(k, i + 1, US[j]), CLOTH, o);
    const foot = (i, x) => { const p = dz(lerp(1.05, .5, i / 4), x * .9, .004); return p; }; for (const x of X2) for (let i = 0; i < 4; i++) m.quad(at(k, i, x), at(k, i + 1, x), foot(i + 1, x), foot(i, x), CLOTH, [0, .9, .4]);
    add(g, m, .01, false, .75);
    const V = [.45, 1, 2, 2.75], P = (q, u, off) => { const i = Math.min(6, Math.floor(q)), a = at(k, i, u, off), b = at(k, i + 1, u, off); return a.map((v, e) => lerp(v, b[e], q - i)); }, win = (grow, off, mat) => { const q = [], uv = [], ws = range(-.66 - grow, .66 + grow, 8), vs = [V[0] - grow, V[1], V[2], V[3] + grow]; for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { q.push([P(vs[i], ws[j], off), P(vs[i], ws[j + 1], off), P(vs[i + 1], ws[j + 1], off), P(vs[i + 1], ws[j], off)]); uv.push([[j / 8, i / 3], [(j + 1) / 8, i / 3], [(j + 1) / 8, (i + 1) / 3], [j / 8, (i + 1) / 3]]); } g.add(patch(q, mat, uv)); }; win(.05, .006, ink); win(0, .011, dark); // Heckscheibe im Stoff
    const s = Math.max(0, (k - .6) / .4); if (s > 0) for (const x of X2) { // Seitenscheibe: unten Türkante, oben Scheibenrahmen und Dachkante
      const top = [...range(.5, 3, 6).map((t) => { const p = roof(t, x * .99, 0); return [p[0], p[1], p[2] + .012]; }), ...[6, 5, 4].map((i) => { const p = shut(i, x); return [p[0] * .985, p[1] + .012, p[2]]; })], bot = top.map((p) => { const b = dz(p[2], x * .9, .002); return [b[0], b[1], p[2]]; }), up = top.map((p, i) => p.map((v, e) => lerp(bot[i][e], v, s))), q = [], uv = [], e = []; for (let i = 0; i < top.length - 1; i++) { q.push([bot[i], bot[i + 1], up[i + 1], up[i]]); const a = i / 8, b = (i + 1) / 8; uv.push([[a, 0], [b, 0], [b, 1], [a, 1]]); e.push([up[i], up[i + 1], [up[i + 1][0], up[i + 1][1] - .012, up[i + 1][2]], [up[i][0], up[i][1] - .012, up[i][2]]]); }
      g.add(patch(q, side, uv), patch(e, ink)); }
    merge(g); g.visible = false; body.add(g); tops.push(g); }
  body.add(crew); let shown = 0; let seated = true; const seat = (v) => { seated = v; crew.visible = v && shown < N - 1; }, top = (k) => { const n = Math.round(k * k * (3 - 2 * k) * (N - 1)); if (n === shown) return; if (shown) tops[shown - 1].visible = false; if (n) tops[n - 1].visible = true; tuck.visible = n < N * .3; crew.visible = seated && n < N - 1; shown = n; };

  const wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * .728, RY, z); st.add(sp); add(sp, wheel(x, { R: RY, W: .1, n: 7, b: .024, face: 0xc3c9d8, edge: 0x6a7288, lip: 0xb9c0d0, hub: 0xaab2c6 }), .009, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, tails: [tail], eyes: [.54, .76, -1.7], pipes: [[.52, .222, 1.985, .95]], lamps: X2.map((x) => new THREE.Vector3(x * .5, .62, 1.94)), brake(on) { tail.map = on ? hot.map : dim.map; }, top, seat, pop(k) { for (const g of pods) { g.rotation.x = lerp(-.66, 0, k); g.visible = k > .02; } for (const l of lids) l.visible = k <= .02; } };
}
