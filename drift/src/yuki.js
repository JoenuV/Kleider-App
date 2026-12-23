import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// Yuki im Detail: blaue Rallye-Limousine der 90er mit Allrad, Haubenhutze und hohem Flügel
const BLUE = 0x2a5fd6, DEEP = 0x173a8c, TRIM = 0x10121a, INNER = 0x0a0c12, SNOW = 0xf2f4fa;
const ZF = -1.3, ZR = 1.22, RY = .318, ARCH = .36;
const SHAPE = { col: BLUE, ZF, ZR, RY, ARCH, hump: .008, drop: .02,
  outline: [[0, -2.17], [.4, -2.15], [.63, -2.095], [.75, -1.99], [.805, -1.82], [.838, -1.56], [.868, -1.3], [.855, -.9], [.838, -.4], [.838, .1], [.846, .6], [.874, 1.22], [.862, 1.55], [.835, 1.85], [.79, 2.02], [.65, 2.12], [.38, 2.16], [0, 2.17]],
  shoulder: [[-2.17, .625], [-2, .665], [-1.7, .725], [-1.3, .795], [-.85, .855], [-.4, .885], [.2, .905], [.8, .925], [1.3, .94], [1.7, .945], [2, .935], [2.17, .915]],
  middle: [[-2.17, .63], [-2, .69], [-1.5, .8], [-1, .885], [-.8, .91], [0, .92], [1.2, .97], [1.7, .99], [2, .975], [2.17, .925]],
  sill: [[-2.17, .2], [-1.65, .185], [-.9, .17], [.8, .17], [1.6, .2], [2.17, .235]],
  inset: [[0, .05], [.12, .018], [.3, .002], [.55, 0], [.72, .01], [.86, .032], [.95, .06], [1, .1]],
  tuck: [[-2.17, 1.1], [-1.7, 1], [1.8, 1], [2.17, .6]],
  cabin: [[-.84, .9, .7, .02, -.17], [-.17, 1.262, .585, .045, -.08], [.1, 1.325, .558, .05, 0], [.46, 1.335, .552, .052, 0], [.84, 1.298, .556, .052, .02], [1.18, 1.13, .59, .05, .05], [1.52, .962, .635, .03, .07]] };

const screen = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#34486f', '#10172a'); for (const cx of [140, 372]) { x.fillStyle = '#0d1a3c'; x.beginPath(); x.roundRect(cx - 52, 80, 104, 184, 28); x.fill(); x.fillStyle = '#0a0d16'; x.fillRect(cx - 24, 96, 14, 60); x.fillRect(cx + 10, 96, 14, 60); } x.beginPath(); x.ellipse(140, 226, 60, 34, 0, 0, 7); x.lineWidth = 9; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 0, w, 28); x.fillRect(226, 28, 60, 22); poly(x, 'rgba(160,188,240,.36)', [340, 28], [420, 28], [306, 256], [212, 256]); poly(x, 'rgba(160,188,240,.2)', [446, 28], [466, 28], [356, 256], [334, 256]); });
const rearGlass = () => paint(512, 320, (x, w, h) => { base(x, w, h, '#1c2744', '#090c16'); for (const cx of [150, 362]) { x.fillStyle = '#0d1734'; x.beginPath(); x.roundRect(cx - 34, 48, 68, 46, 14); x.fill(); x.beginPath(); x.roundRect(cx - 64, 86, 128, 170, 24); x.fill(); } x.fillStyle = '#070910'; x.fillRect(0, 214, w, 160);
  x.strokeStyle = 'rgba(110,134,186,.3)'; x.lineWidth = 2; for (let y = 60; y < 306; y += 20) { x.beginPath(); x.moveTo(24, y); x.lineTo(w - 24, y); x.stroke(); } poly(x, 'rgba(150,178,232,.32)', [330, 0], [410, 0], [500, 320], [402, 320]); poly(x, 'rgba(150,178,232,.17)', [290, 0], [306, 0], [384, 320], [362, 320]); });
const doorF = (driver) => paint(384, 176, (x, w, h) => { base(x, w, h, '#28385f', '#0d1322'); x.fillStyle = '#0d1a3c'; x.beginPath(); x.roundRect(296, 38, 66, 160, 18); x.fill();
  if (driver) { x.fillStyle = '#f0f2f8'; x.beginPath(); x.ellipse(254, 72, 29, 33, 0, 0, 7); x.fill(); x.fillStyle = '#2a5fd6'; x.fillRect(226, 52, 56, 9); x.fillStyle = '#141a2a'; x.beginPath(); x.roundRect(222, 66, 34, 22, 6); x.fill(); x.fillStyle = '#d7dbe6'; x.beginPath(); x.roundRect(212, 108, 94, 90, 24); x.fill(); x.strokeStyle = '#d7dbe6'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(216, 136); x.lineTo(164, 128); x.stroke(); }
  x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(152, 140, 11, 34, .25, 0, 7); x.stroke(); poly(x, 'rgba(160,188,240,.28)', [262, 0], [318, 0], [214, 176], [138, 176]); });
const doorR = () => paint(320, 176, (x, w, h) => { base(x, w, h, '#22304f', '#0b101d'); x.fillStyle = '#0d1734'; x.beginPath(); x.roundRect(150, 74, 90, 120, 20); x.fill(); x.fillStyle = '#080a10'; x.fillRect(238, 0, 11, h); poly(x, 'rgba(160,188,240,.24)', [96, 0], [150, 0], [64, 176], [0, 176], [0, 160]); });
// Scheinwerfer: Klarglas mit zwei Reflektoren, aussen der orange Blinker (u = 0 innen)
const headTex = () => paint(384, 96, (x, w, h) => { x.fillStyle = '#525c74'; x.fillRect(0, 0, w, h); x.fillStyle = '#7e8aa6'; x.fillRect(6, 6, 282, 84); const c = (cx, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, 48, r, 0, 7); x.fill(); };
  for (const cx of [70, 196]) { c(cx, 41, '#2b3246'); c(cx, 37, '#cfd8ec'); c(cx, 27, '#fff3b0'); c(cx, 14, '#ffffff'); } x.fillStyle = '#2b3246'; x.fillRect(284, 0, 8, h); x.fillStyle = '#e2701c'; x.fillRect(292, 0, 92, h); x.fillStyle = '#f6a04a'; x.fillRect(300, 14, 76, 24); x.fillStyle = 'rgba(80,30,8,.35)'; for (let i = 304; i < 384; i += 14) x.fillRect(i, 0, 4, h); poly(x, 'rgba(255,255,255,.3)', [0, 0], [384, 0], [384, 10], [0, 18]); });
// Rückleuchte: oben Rot mit Rippen, unten Blinker und Rückfahrlicht (u = 0 innen)
const lampTex = (on) => paint(320, 160, (x, w, h) => { const r = on ? '#ff2b2b' : '#b81d26', d = on ? '#c21a22' : '#7a121b'; x.fillStyle = '#14060a'; x.fillRect(0, 0, w, h); x.fillStyle = r; x.fillRect(6, 8, 308, 82); x.fillStyle = d; x.fillRect(6, 62, 308, 28);
  for (const cx of [78, 204]) { x.fillStyle = on ? '#ffd9a0' : '#ef5a3a'; x.fillRect(cx - 42, 22, 84, 34); if (on) { x.fillStyle = '#fff6d8'; x.fillRect(cx - 26, 29, 52, 20); } } x.fillStyle = '#cfd6e6'; x.fillRect(6, 98, 118, 54); x.fillStyle = '#e2701c'; x.fillRect(132, 98, 182, 54); x.fillStyle = '#f6a04a'; x.fillRect(140, 104, 166, 16); x.fillStyle = 'rgba(12,5,9,.42)'; for (const y of [18, 40, 62, 122, 138]) x.fillRect(0, y, w, 3); poly(x, 'rgba(255,225,225,.22)', [0, 8], [320, 8], [320, 16], [0, 20]); });

export function buildYuki() {
  const S = shell(SHAPE), { root, body, lines, LEN, skin, flank, dz, roof, side, pane, strip, pill, seam, glass, grow, slab, mirror, pipe, put, back, front, finish, rub } = S;
  const gloss = basic(TRIM), inner = basic(INNER), amber = basic(0xe2701c), chrome = basic(0x9aa3b8), deep = basic(0x8a1620), snow = basic(SNOW), bars = basic(0x39405a), navy = basic(DEEP);
  pane(.05, .985, .95, .06, rub, .005, false); pane(.1, .95, .915, .07, screen(), .009, false);
  pane(4.02, 5.93, .95, .1, rub, .005, true); pane(4.12, 5.84, .91, .11, rearGlass(), .009, true);
  const DF = [[-.6, .928], [-.46, 1.0], [-.3, 1.088], [-.14, 1.172], [0, 1.232], [.1, 1.258], [.205, 1.266], [.225, .934]], cf = [-.02, 1.07], bf = [-.6, .925, .83, .345];
  const DR = [[.275, .936], [.258, 1.268], [.5, 1.27], [.68, 1.254], [.8, 1.212], [.92, 1.09], [1.0, .985], [.985, .95]], cr = [.58, 1.09], br = [.25, .925, .76, .35];
  for (const x of X2) { glass(grow(DF, cf, .03, .024), cf, x, .005, rub, bf); glass(DF, cf, x, .009, doorF(x > 0), bf); glass(grow(DR, cr, .03, .024), cr, x, .005, rub, br); glass(DR, cr, x, .009, doorR(), br); }

  const box = (bk, x, a, b, y0, y1, off, mat, uv, n = 10) => strip(bk, x * a, x * b, typeof y0 === 'function' ? y0 : () => y0, typeof y1 === 'function' ? y1 : () => y1, off, mat, n, uv);
  const disc = (s0, y0, r, off, m) => { const q = [], x = Math.sign(s0), P = (t, k) => skin(Math.abs(s0) + Math.cos(t) * r * k, y0 + Math.sin(t) * r * k, x, off); for (let i = 0; i < 24; i++) q.push([P((i / 24) * 6.2832, 1), P(((i + 1) / 24) * 6.2832, 1), P(0, 0), P(0, 0)]); body.add(patch(q, m)); };
  // Front: Scheinwerfer, Grill, Stossstange mit grossem Einlass und runden Nebellampen
  const h0 = .33, h1 = .93, hu = (s) => .592 + .02 * ss(.55, h1, Math.abs(s)), hl = (s) => .487 + .03 * ss(.5, h1, Math.abs(s)), head = headTex(); head.userData.head = true;
  for (const x of X2) { box(false, x, h0 - .012, h1 + .012, (s) => hl(s) - .011, (s) => hu(s) + .009, .012, gloss, undefined, 26); box(false, x, h0, h1, hl, hu, .017, head, (s, f) => [(Math.abs(s) - h0) / (h1 - h0), f], 26); }
  strip(false, -.3, .3, (s) => .492 + .03 * ss(.2, .3, Math.abs(s)), () => .592, .012, gloss, 18); strip(false, -.278, .278, (s) => .503 + .026 * ss(.2, .278, Math.abs(s)), () => .583, .016, inner, 18);
  for (const y of [.525, .552]) strip(false, -.272, .272, () => y, () => y + .008, .019, chrome, 10);
  for (const x of X2) { box(false, x, .1, .34, .435, .456, .008, inner); // Schlitze über dem Kennzeichen
    disc(x * .63, .325, .098, .008, gloss); disc(x * .63, .325, .086, .014, chrome); disc(x * .63, .325, .076, .018, basic(0xf0cf4a)); disc(x * .63, .325, .05, .021, basic(0xfff0a8)); disc(x * .605, .35, .018, .024, snow); }
  strip(false, -.44, .44, (s) => .222 + .07 * ss(.34, .44, Math.abs(s)), (s) => .372 - .02 * ss(.36, .44, Math.abs(s)), .007, inner, 20); for (const y of [.255, .29, .325]) strip(false, -.38, .38, () => y, () => y + .006, .01, bars, 10); for (const s of [-.2, .2]) strip(false, s - .012, s + .012, () => .225, () => .37, .011, navy, 1);
  // Heck: Leuchten, Kennzeichenmulde, Schürze
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(), a0 = .4, a1 = .97, tu = (s) => .808 - .02 * ss(.75, a1, Math.abs(s)), tl = (s) => .628 + .025 * ss(.75, a1, Math.abs(s));
  for (const x of X2) { box(true, x, a0 - .012, a1 + .012, (s) => tl(s) - .011, (s) => tu(s) + .011, .007, gloss, undefined, 20); box(true, x, a0, a1, tl, tu, .012, tail, (s, f) => [(Math.abs(s) - a0) / (a1 - a0), f], 20); pill(true, x, .5, .74, .392, .43, .008, deep); }
  strip(true, -.27, .27, () => .618, () => .8, .006, navy, 14); strip(true, -.27, .27, () => .785, () => .8, .009, gloss, 14);
  strip(true, -.78, .78, () => .236, (s) => .335 - .095 * ss(.58, .78, Math.abs(s)), .006, inner, 32); for (const s of [-.3, -.1, .1, .3]) strip(true, s - .004, s + .004, () => .245, () => .322, .009, bars, 1);

  // Anbauteile
  const d = new Mesh(), lip = new Mesh(), flap = new Mesh();
  { const Q = range(-1.12, 1.12, 26), P = (off, y) => Q.map((s) => { const p = front(s, .24, off); return [p[0], y + .035 * ss(.7, 1.1, Math.abs(s)), p[2]]; }); slab(lip, P(-.1, .142), P(.055, .134), .05, DEEP); }
  for (const x of X2) { const Z = range(ZF + ARCH + .02, ZR - ARCH - .01, 10); slab(lip, Z.map((z) => flank(z, .24, x, -.08).map((v, k) => (k === 1 ? .142 : v))), Z.map((z) => flank(z, .24, x, .03).map((v, k) => (k === 1 ? .136 : v))), .075, DEEP); }
  add(body, lip, .011, false, .5);
  for (const x of X2) for (const z of [ZF, ZR]) flap.box(.2, .2, .016, x * .73, .185, z + ARCH + .012, 0xc3202b); add(body, flap, .008, false, .5); // Schmutzfänger
  { // hoher Flügel: gewölbtes Blatt mit Endplatten auf zwei nach vorn geneigten Stützen
    const Q = range(-1, 1, 22), f = (z, h) => Q.map((u) => [u * .75, 1.262 + h - .035 * Math.abs(u) ** 5, z - .05 * Math.abs(u) ** 3]); slab(d, f(1.82, 0), f(2.1, .042), .026, BLUE);
    for (const x of X2) { const A = [[1.72, .93], [1.98, .93], [2.06, 1.285], [1.85, 1.25]], X = (k) => A.map(([z, y]) => [x * k, y, z]), p = X(.575), q = X(.625), o = [x * .6, 1.09, 1.9]; d.quad(...p, BLUE, o); d.quad(...q, BLUE, o); for (let i = 0; i < 4; i++) d.quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i], BLUE, o);
      const E = [[1.74, 1.225], [2.07, 1.24], [2.09, 1.33], [1.8, 1.29]], Y = (k) => E.map(([z, y]) => [x * k, y, z]), a = Y(.745), b = Y(.765), oe = [x * .755, 1.27, 1.92]; d.quad(...a, BLUE, oe); d.quad(...b, BLUE, oe); for (let i = 0; i < 4; i++) d.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i], BLUE, oe); }
    body.add(patch([[[-.15, 1.31, 2.106], [.15, 1.31, 2.106], [.15, 1.326, 2.106], [-.15, 1.326, 2.106]]], deep)); }
  { // Lufthutze: breit, gerundet, Öffnung nach vorn
    const w = .29, z0 = -1.36, z1 = -.9, H = .088, U = range(-1, 1, 12), hgt = (u) => (1 - Math.abs(u) ** 5) ** .6, y = (z, u) => dz(z, u * .36)[1] - .008, P = (u, t) => { const z = lerp(z0, z1, t), k = lerp(1, 1.06, t); return [u * w * k, y(z, u) + H * hgt(u) * (1 - t ** 2.2), z - .03 * (1 - u * u) * (1 - t)]; }, o = [0, y(-1.1, 0) - .1, -1.1], T = range(0, 1, 6);
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < T.length - 1; j++) d.quad(P(U[i], T[j]), P(U[i + 1], T[j]), P(U[i + 1], T[j + 1]), P(U[i], T[j + 1]), BLUE, o);
    const F = (u, k, off) => { const p = P(u, 0), b = y(z0, u); return [p[0] * (1 - .1 * k), b + (p[1] - b) * (1 - .2 * k) + .012 * k, p[2] - off]; }, L = (u, k, off) => { const p = P(u, 0); return [p[0] * (1 - .1 * k), y(z0, u) + .014 * k, p[2] - off]; }, q = [], g = [];
    for (let i = 0; i < U.length - 1; i++) { q.push([L(U[i], 1, .006), L(U[i + 1], 1, .006), F(U[i + 1], 1, .006), F(U[i], 1, .006)]); d.quad(L(U[i], 0, 0), L(U[i + 1], 0, 0), F(U[i + 1], 0, 0), F(U[i], 0, 0), BLUE, [0, .8, -1]); } g.push(...[-.45, 0, .45].map((u) => [L(u - .02, 1, .009), L(u + .02, 1, .009), F(u + .02, 1, .009), F(u - .02, 1, .009)])); body.add(patch(q, inner), patch(g, bars)); }
  { // Dachlüfter
    const p = (u, t, h) => { const q = roof(t, u); return [q[0], q[1] + h, q[2]]; }, a = 1.55, b = 2.15, o = [0, 1.3, .1]; d.quad(p(-.2, a, .045), p(.2, a, .045), p(.22, b, .004), p(-.22, b, .004), BLUE, o); d.quad(p(-.2, a, -.01), p(.2, a, -.01), p(.2, a, .045), p(-.2, a, .045), TRIM, o); for (const s of X2) d.tri(p(s * .2, a, .045), p(s * .22, b, .004), p(s * .2, a, -.01), BLUE, o); }
  for (const x of X2) mirror(d, x, [x * .905, .985, -.5], [.108, .066, .105, .045], [x * .74, .93, -.53], .7);
  add(body, d, .012, false, .6);
  const ex = new Mesh(); pipe(ex, .5, .222, [[.045, 1.7], [.048, 1.98], [.07, 2.04], [.074, 2.25], [.066, 2.254], [.06, 2.1]], 3, 2.15); add(body, ex, .01, false, .8);

  // Fugen und kleine Teile
  const quad = (x, a, b, y0, y1, k, mat, off = .008) => { const n = 5, q = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (f, g) => flank(lerp(a, b, f) + k * g, lerp(y0, y1, g), x, off); q.push([P(i / n, j / n), P((i + 1) / n, j / n), P((i + 1) / n, (j + 1) / n), P(i / n, (j + 1) / n)]); } body.add(patch(q, mat)); };
  for (const x of X2) {
    const fl = S.fl(x), hd = S.hd(x);
    seam([[-.62, .84], [-.65, .62], [-.65, .3], [-.61, .235], [.24, .235], [.25, .88]], .009, fl); seam([[.25, .235], [.66, .235], [.76, .36], [.86, .62], [.98, .72], [1.0, .9]], .009, fl); // vier Türen
    seam([[.24, .9], [.23, 1.28]], .008, (z, y) => side(z, y, x, .01));
    for (const z of [.02, .74]) { quad(x, z, z + .15, .742, .772, 0, gloss); quad(x, z + .012, z + .138, .752, .768, 0, navy, .012); } // Griffe
    seam([[ZF + ARCH + .03, .46], [ZR - ARCH - .04, .46]], .008, fl); seam([[ZR + ARCH + .03, .585], [1.98, .592]], .009, fl); seam([[-1.98, .488], [ZF - ARCH - .02, .5]], .009, fl);
    quad(x, -.86, -.79, .66, .69, 0, amber); quad(x, 1.74, 1.86, .47, .5, 0, deep); quad(x, -1.92, -1.8, .4, .43, 0, amber);
    for (let i = 0; i < 3; i++) quad(x, .3 + i * .17, .4 + i * .17 - i * .02, .3, .68, .16, i === 1 ? basic(0x9fc0ff) : snow, .009); // Schneestreifen
    seam([[-.84, .93], [-1.3, .92], [-1.8, .9], [-1.97, .84]], .009, hd);
    seam([[-1.18, .52], [-1.02, .56]], .03, hd); seam([[-1.13, .62], [-.99, .66]], .022, hd); // Entlüftung in der Haube
    seam([[-.88, .08], [-.88, .62]], .02, (z, u) => { const p = hd(z + .05 * u, u); return [p[0], p[1] + .01, p[2]]; }); seam([[-.99, .3], [-.975, .3]], .02, hd);
    if (x > 0) seam([[1.32, .85], [1.48, .85], [1.48, .71], [1.32, .71], [1.32, .85]], .007, fl); // Tankdeckel
    seam([[1.6, .84], [1.95, .85], [2.1, .8]], .009, hd); seam([[.38, .82], [.385, .905]], .009, (s, y) => back(x * s, y, .006)); // Kofferraumdeckel
  }
  seam([[-.84, 0], [.84, 0]], .01, (u, k) => { const p = dz(-1.98 + k - .06 * (1 - u * u), u); return [p[0], p[1] + .008, p[2]]; });
  seam([[-1.08, 0], [1.08, 0]], .01, (s, k) => back(s, .592 + k, .006)); seam([[-1.0, 0], [1.0, 0]], .01, (s, k) => front(s, .47 + .02 * ss(.5, 1, Math.abs(s)) + k, .006));
  { const f = (u, v) => roof(v, u, .017); for (const [p, q, w] of [[[.12, 5.8], [-.34, 5.25], .018]]) lines.push([f(p[0] - w, p[1]), f(q[0] - w * .6, q[1]), f(q[0] + w * .6, q[1]), f(p[0] + w, p[1])]); }
  finish();

  // Schriften
  const plate = () => label('峠 20-W', .33, .15, '#1d3a2c', '#eceadb', 'bold 74px sans-serif'), jp = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';
  { const p = back(0, .7, .02); put(plate(), 0, .7, p[2], 0); const q = front(0, .405, .025); put(plate(), 0, .405, q[2] - .004, Math.PI); const g = front(0, .543, .026); put(label('雪', .085, .085, '#f2f4fa', '#173a8c', '900 190px sans-serif'), 0, .543, g[2] - .004, Math.PI, .1); }
  for (const [t, s, w] of [['YUKI', -.56, .17], ['AWD TURBO', .56, .24]]) { const p = back(s, .85, .016); put(label(t, w, .055, '#f2f4fa', null, 'italic 900 66px Arial,sans-serif'), p[0], p[1], p[2], Math.sign(s) * .2, -.2); }
  for (const x of X2) { const p = flank(-.2, .655, x, .012); put(label('雪', .27, .27, '#f2f4fa', null, '900 224px ' + jp), p[0], p[1], p[2], (x * Math.PI) / 2, -.06); }
  merge(body);

  const wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * (z < 0 ? .752 : .758), RY, z); st.add(sp); add(sp, wheel(x, { R: RY, W: .104, n: 10, b: .0125, face: 0xd8a637, edge: 0x7a5618, lip: 0xe0b75a, hub: 0x14161e }), .009, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, tails: [tail], pipes: [[.5, .222, 2.25, 1.1]], eyes: [.5, .55, -2.14], lamps: X2.map((x) => new THREE.Vector3(x * .6, .72, 2.13)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}
