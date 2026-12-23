import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// Twingo: kleiner himmelblauer Stadtflitzer der 90er mit Froschaugen, dicken grauen Stossstangen und Radkappen
const BLUE = 0x7ac3e1, GREY = 0x2b2e39, TRIM = 0x11131b, INNER = 0x0a0c12, GOLD = '#f2c230';
const ZF = -1.19, ZR = 1.21, RY = .3, ARCH = .345;
const SHAPE = { col: BLUE, ZF, ZR, RY, ARCH, hump: 0, drop: .02,
  outline: [[0, -1.715], [.36, -1.7], [.58, -1.655], [.705, -1.565], [.77, -1.42], [.8, -1.19], [.808, -.7], [.812, 0], [.812, .7], [.804, 1.21], [.782, 1.45], [.72, 1.6], [.56, 1.672], [.3, 1.695], [0, 1.7]],
  shoulder: [[-1.715, .65], [-1.655, .685], [-1.58, .755], [-1.48, .82], [-1.25, .885], [-1, .93], [-.7, .955], [0, .965], [.8, .975], [1.4, .965], [1.7, .94]],
  middle: [[-1.715, .655], [-1.64, .72], [-1.55, .8], [-1.4, .875], [-1.2, .94], [-1, .995], [-.8, 1.05], [0, 1.08], [1.4, 1], [1.7, .945]],
  sill: [[-1.715, .235], [-1.4, .21], [-.8, .195], [.8, .195], [1.4, .23], [1.7, .27]],
  inset: [[0, .05], [.12, .02], [.3, .004], [.5, 0], [.7, .008], [.86, .026], [.95, .046], [1, .07]],
  tuck: [[-1.715, .7], [-1.4, 1], [1.4, 1], [1.7, .7]],
  cabin: [[-.86, 1.0, .705, .045, -.13], [-.3, 1.335, .605, .045, -.07], [.08, 1.405, .58, .04, 0], [.6, 1.42, .578, .038, 0], [1.2, 1.385, .58, .035, .03], [1.42, 1.15, .645, .022, .06], [1.585, .93, .7, .01, .08]] };

const seat = (x, cx, y, s) => { x.fillStyle = '#2a3a9c'; x.beginPath(); x.ellipse(cx, y, 34 * s, 30 * s, 0, 0, 7); x.fill(); x.beginPath(); x.roundRect(cx - 58 * s, y + 24 * s, 116 * s, 240, 40 * s); x.fill(); x.fillStyle = '#7c4fc0'; for (const [a, b] of [[-14, -8], [12, 4], [-4, 14], [-34, 56], [6, 62], [34, 78], [-12, 92]]) { x.beginPath(); x.ellipse(cx + a * s, y + b * s, 7 * s, 4 * s, a, 0, 7); x.fill(); } };
const screen = () => paint(512, 300, (x, w, h) => { base(x, w, h, '#3a5078', '#10172a'); seat(x, 140, 110, 1.05); seat(x, 372, 110, 1.05); x.beginPath(); x.ellipse(372, 262, 66, 42, 0, 0, 7); x.lineWidth = 10; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 276, w, 30); x.fillRect(222, 18, 68, 24); poly(x, 'rgba(176,204,250,.42)', [0, 0], [330, 0], [250, 60], [130, 210], [40, 262], [0, 262]); poly(x, 'rgba(176,204,250,.2)', [400, 0], [424, 0], [300, 300], [270, 300]); });
const rearGlass = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#2b3b60', '#0c111e'); seat(x, 146, 84, 1); seat(x, 366, 84, 1); x.fillStyle = '#080a12'; x.fillRect(0, 196, w, 70); x.strokeStyle = 'rgba(120,144,196,.3)'; x.lineWidth = 2; for (let y = 44; y < 236; y += 18) { x.beginPath(); x.moveTo(24, y); x.lineTo(w - 24, y); x.stroke(); } poly(x, 'rgba(170,198,246,.34)', [60, 0], [170, 0], [80, 256], [0, 256], [0, 150]); poly(x, 'rgba(170,198,246,.18)', [196, 0], [214, 0], [124, 256], [104, 256]); });
const doorGlass = (driver) => paint(420, 176, (x, w, h) => { base(x, w, h, '#30436c', '#0e1424'); seat(x, 326, 58, 1);
  if (driver) { x.fillStyle = '#f0f2f8'; x.beginPath(); x.ellipse(282, 66, 29, 33, 0, 0, 7); x.fill(); x.fillStyle = GOLD; x.beginPath(); for (const p of [[252, 44], [250, 14], [266, 28], [281, 6], [296, 28], [312, 14], [310, 44]]) x.lineTo(...p); x.fill(); x.fillStyle = '#141a2a'; x.beginPath(); x.roundRect(248, 58, 36, 22, 6); x.fill(); x.fillStyle = '#b3222a'; x.beginPath(); x.roundRect(240, 100, 92, 100, 24); x.fill(); x.strokeStyle = '#b3222a'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(246, 126); x.lineTo(186, 122); x.stroke(); }
  if (driver) { x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(174, 134, 11, 34, .25, 0, 7); x.stroke(); } poly(x, 'rgba(176,204,250,.3)', [250, 0], [316, 0], [206, 176], [120, 176]); });
const quarter = () => paint(320, 176, (x, w, h) => { base(x, w, h, '#2b3b60', '#0c111e'); seat(x, 206, 70, .85); poly(x, 'rgba(176,204,250,.3)', [110, 0], [176, 0], [76, 176], [0, 176], [0, 172]); });
const lampTex = (on) => paint(256, 256, (x, w, h) => { const r = on ? '#ff2b2b' : '#b81d26'; x.fillStyle = r; x.fillRect(0, 0, w, h); x.fillStyle = on ? '#ff6a5a' : '#d8433c'; x.fillRect(0, 26, w, 44); x.fillStyle = '#e2701c'; x.fillRect(0, 96, w, 74); x.fillStyle = '#f8b04e'; x.beginPath(); x.arc(118, 133, 28, 0, 7); x.fill(); x.fillStyle = on ? '#fff0c0' : '#8c141d'; x.fillRect(0, 182, 150, 74); x.fillStyle = '#d5dbe8'; x.fillRect(150, 182, 106, 74); x.fillStyle = 'rgba(12,5,9,.4)'; for (let y = 12; y < 256; y += 21) x.fillRect(0, y, w, 4); x.fillStyle = 'rgba(12,5,9,.8)'; x.fillRect(0, 90, w, 6); x.fillRect(0, 172, w, 8); });
const headTex = () => paint(256, 256, (x, w, h) => { x.fillStyle = '#c3cde2'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9eefa'; x.fillRect(0, 0, w, 130); x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(128, 150, 76, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 150, 42, 0, 7); x.fill(); x.fillStyle = 'rgba(70,84,118,.4)'; for (let i = 14; i < 256; i += 26) x.fillRect(i, 0, 5, h); x.fillRect(0, 180, w, 6); });
const crown = (w, h) => { const m = label('', w, h, GOLD, null, '10px sans-serif'), c = m.material.map.image, x = c.getContext('2d'), k = c.height; x.beginPath(); for (const [a, b] of [[.12, .9], [.04, .22], [.28, .55], [.5, .06], [.72, .55], [.96, .22], [.88, .9]]) x.lineTo(a * 256, b * k); x.closePath(); x.fillStyle = GOLD; x.fill(); x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = '#0a0c12'; x.stroke(); x.fill(); x.fillStyle = '#c42a22'; for (const a of [.3, .5, .7]) { x.beginPath(); x.arc(a * 256, .74 * k, 13, 0, 7); x.fill(); } return m; };
// Radkappe: silberne Schale mit sieben flachen Feldern und Schlitzen am Rand
const capTex = () => paint(256, 256, (x) => { x.fillStyle = '#aab1c2'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); for (let i = 0; i < 7; i++) { x.rotate(6.2832 / 7); x.fillStyle = '#c6ccda'; x.beginPath(); for (const p of [[-17, -46], [17, -46], [37, -98], [24, -113], [-24, -113], [-37, -98]]) x.lineTo(...p); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#c6ccda'; x.stroke(); x.fill(); x.strokeStyle = '#7d869b'; x.lineWidth = 3; x.beginPath(); x.moveTo(-23, -46); x.lineTo(-42, -98); x.stroke(); x.fillStyle = '#12151e'; x.beginPath(); x.roundRect(-21, -119, 42, 15, 7); x.fill(); } x.fillStyle = '#b9c0d0'; x.beginPath(); x.arc(0, 0, 41, 0, 7); x.fill(); x.strokeStyle = '#7d869b'; x.lineWidth = 5; x.stroke(); x.fillStyle = GOLD; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); });

export function buildKing() {
  const S = shell(SHAPE), { root, body, lines, LEN, skin, flank, dz, roof, side, pane, strip, seam, glass, grow, slab, mirror, pipe, put, back, front, finish, rub } = S;
  const gloss = basic(TRIM), inner = basic(INNER), grey = basic(GREY), dull = basic(0x3a3e4c), amber = basic(0xe2701c), flat = (z, u, off = 0) => dz(z, u, off);
  pane(.05, .985, .95, .07, rub, .005, false); pane(.09, .95, .915, .08, screen(), .009, false);
  pane(4.07, 5.72, .95, .13, rub, .005, true); pane(4.14, 5.62, .905, .14, rearGlass(), .009, true);
  const DF = [[-.67, .975], [-.655, 1.055], [-.5, 1.15], [-.3, 1.262], [-.1, 1.325], [.12, 1.35], [.4, 1.357], [.44, 1.33], [.475, .985]], cf = [.02, 1.14], bf = [-.67, .97, 1.15, .4];
  const DR = [[.61, .995], [.575, 1.33], [.61, 1.36], [1.0, 1.352], [1.14, 1.33], [1.24, 1.23], [1.3, 1.1], [1.275, 1.045], [1.1, 1.02]], cr = [.92, 1.18], br = [.57, .99, .74, .38];
  for (const x of X2) { glass(grow(DF, cf, .026, .022), cf, x, .005, rub, bf); glass(DF, cf, x, .009, doorGlass(x < 0), bf); glass(grow(DR, cr, .026, .022), cr, x, .005, rub, br); glass(DR, cr, x, .009, quarter(), br); }

  // Stossstangen: dicke graue Schalen bis an die Radhäuser
  const bump = new Mesh(), lF = .99, lB = 1.02;
  const shellBar = (at, L, y0, y1) => { const P = [[y0, -.02], [y0 + .02, .012], [.36, .03], [.5, .036], [y1 - .035, .036], [y1 - .008, .024], [y1, -.03]]; const q = range(-L, L, 44), o = at(0, .45, -.4); for (let i = 0; i < q.length - 1; i++) for (let k = 0; k < P.length - 1; k++) { const f = (s, [y, e]) => { const z = at(s, .5, 0)[2], dz0 = z - (z < 0 ? ZF : ZR), c = Math.abs(dz0) < ARCH + .003 ? RY + Math.sqrt((ARCH + .003) ** 2 - dz0 ** 2) : 0; return at(s, Math.max(y, Math.min(c, y1)), e); }; bump.quad(f(q[i], P[k]), f(q[i + 1], P[k]), f(q[i + 1], P[k + 1]), f(q[i], P[k + 1]), GREY, [o[0], (P[k][0] + P[k + 1][0]) / 2 - (k > 3 ? .05 : 0), o[2]]); } };
  shellBar(front, lF, .205, .645); shellBar(back, lB, .235, .665); add(body, bump, .012, false, .7);
  const bar = (bk, a, b, y0, y1, off, mat, n = 14) => strip(bk, a, b, typeof y0 === 'function' ? y0 : () => y0, typeof y1 === 'function' ? y1 : () => y1, off, mat, n);
  bar(false, -.36, .36, (s) => .583 + .012 * ss(.33, .36, Math.abs(s)), .618, .041, inner, 18); bar(false, -.6, .6, (s) => .275 + .05 * ss(.42, .6, Math.abs(s)), (s) => .365 - .02 * ss(.42, .6, Math.abs(s)), .037, inner, 22); for (const s of [-.32, -.16, 0, .16, .32]) bar(false, s - .004, s + .004, .285, .35, .041, dull, 1);
  for (const bk of [false, true]) { const at = bk ? back : front; seam([[-1, 0], [1, 0]], .008, (s, k) => at(s, (bk ? .545 : .53) + k, .04)); }
  bar(true, -.62, .62, .3, (s) => .4 - .06 * ss(.5, .62, Math.abs(s)), .037, inner, 22); bar(true, -.05, .05, .625, .65, .041, inner, 6);

  // Froschaugen: Glaskuppeln auf der steilen Haube, darunter der orange Blinker in der Stossstange
  const up = (px, y, off) => { let a = -1.655, b = -1.0; const f = (z) => dz(z, px / dz(z, 1)[0]); for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (f(m)[1] < y) a = m; else b = m; } const p = f((a + b) / 2); return [px, y + off * .45, p[2] - off]; };
  const dome = (x, k, off, bulge, mat) => { const N = 28, R = range(0, 1, 5), cx = .525, y0 = .648, P = (t, r) => { const a = Math.cos(t), b = Math.sin(t), px = cx + Math.sign(a) * Math.abs(a) ** .85 * .118 * k * r, h = b > 0 ? b ** .8 * .155 * k * r : -.006 * k * r; return up(x * px, y0 + h, off + bulge * (1 - r * r)); }, U = (t, r) => [.5 + Math.cos(t) * r * .5, Math.max(0, Math.sin(t) * r)], q = [], uv = []; for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; q.push([P(a, R[j]), P(b, R[j]), P(b, R[j + 1]), P(a, R[j + 1])]); uv.push([U(a, R[j]), U(b, R[j]), U(b, R[j + 1]), U(a, R[j + 1])]); } body.add(patch(q, mat, uv)); };
  const head = headTex(); head.userData.head = true; for (const x of X2) { dome(x, 1.12, .02, .022, gloss); dome(x, 1, .028, .03, head); bar(false, x * .405, x * .665, (s) => .575 + .02 * ss(.6, .665, Math.abs(s)), .64, .039, gloss, 10); bar(false, x * .42, x * .65, (s) => .585 + .018 * ss(.6, .65, Math.abs(s)), .632, .043, amber, 10); bar(false, x * .42, x * .65, .616, .624, .046, basic(0xf6a04a), 10); }

  // Rückleuchten an den Ecken: oben rund
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(), a0 = .6, a1 = .93, tp = (s, e) => { const f = (Math.abs(s) - (a0 - e)) / (a1 - a0 + 2 * e); return .905 + e - .085 * Math.max(0, 1 - f / .4) ** 2 - .07 * Math.max(0, (f - .55) / .45) ** 2; };
  for (const x of X2) { bar(true, x * (a0 - .013), x * (a1 + .013), .655, (s) => tp(s, .013), .009, gloss, 20); strip(true, x * a0, x * a1, () => .672, (s) => tp(s, 0), .016, tail, 20, (s, f, lo, hi) => [(Math.abs(s) - a0) / (a1 - a0), (lerp(lo, hi, f) - .672) / .235]); }

  // Anbauteile
  const d = new Mesh(), blk = new Mesh();
  for (const x of X2) mirror(blk, x, [x * .9, 1.03, -.62], [.098, .066, .085, .035], [x * .755, .985, -.62], 1, GREY);
  for (const x of X2) { const Z = range(1.05, 4.05, 14); slab(blk, Z.map((t) => { const p = roof(t, x * .9); return [p[0], p[1] - .008, p[2]]; }), Z.map((t) => { const p = roof(t, x * .965); return [p[0], p[1] - .008, p[2]]; }), .024, TRIM); } // Dachleisten
  { const p = roof(.12, -.965); blk.quad([p[0], p[1], p[2]], [p[0] - .01, p[1], p[2]], [p[0] - .035, p[1] + .74, p[2] + .32], [p[0] - .03, p[1] + .74, p[2] + .32], TRIM, [0, 1, 1]); } // Antenne
  add(body, blk, .009, false, .6);
  { const Q = range(-.56, .56, 14), f = (z, y) => Q.map((u) => [u, y - .05 * u * u, z - .06 * u * u]); slab(d, f(1.17, 1.4), f(1.4, 1.425), .024, BLUE); add(body, d, .01, false, .6); body.add(patch([[[-.09, 1.41, 1.405], [.09, 1.41, 1.405], [.09, 1.436, 1.405], [-.09, 1.436, 1.405]]], basic(0x8a1620))); } // Dachkantenflügel
  const ex = new Mesh(); for (const cx of [-.4, .4]) pipe(ex, cx, .262, [[.05, 1.4], [.055, 1.62], [.082, 1.68], [.088, 1.83], [.08, 1.835], [.072, 1.7]], 3, 1.75); add(body, ex, .01, false, .8);

  // Fugen und kleine Teile
  const quad = (x, a, b, y0, y1, k, mat, off = .008) => { const n = 5, q = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (f, g) => flank(lerp(a, b, f) + k * g, lerp(y0, y1, g), x, off); q.push([P(i / n, j / n), P((i + 1) / n, j / n), P((i + 1) / n, (j + 1) / n), P(i / n, (j + 1) / n)]); } body.add(patch(q, mat)); };
  const ring = (x, z, y, rz, ry, mat, off) => { const q = [], P = (t, k) => flank(z + Math.cos(t) * rz * k, y + Math.sin(t) * ry * k, x, off); for (let i = 0; i < 20; i++) q.push([P(i * .31416, 1), P((i + 1) * .31416, 1), P(0, 0), P(0, 0)]); body.add(patch(q, mat)); };
  for (const x of X2) {
    const fl = S.fl(x), hd = S.hd(x);
    seam([[-.76, .94], [-.77, .6], [-.755, .4], [-.7, .325], [-.6, .3], [.4, .3], [.5, .34], [.54, .45], [.545, .95]], .009, fl); seam([[.54, .94], [.51, 1.36]], .009, (z, y) => side(z, y, x, .01));
    quad(x, -.72, .5, .565, .605, 0, grey, .014); quad(x, .57, .84, .565, .605, 0, grey, .014); quad(x, -.72, .5, .594, .6, 0, dull, .017); quad(x, .57, .84, .594, .6, 0, dull, .017); // Rammschutz
    ring(x, .565, .8, .05, .062, basic(0x3a74b0), .007); ring(x, .575, .8, .03, .045, gloss, .011); // Griffmulde
    ring(x, -.845, .635, .032, .017, amber, .009); seam([[-.84, .4], [-.77, .4]], .008, fl); seam([[.54, .4], [ZR - ARCH - .01, .4]], .008, fl);
    if (x > 0) { const c = range(0, 6.2832, 16).map((t) => [.8 + Math.cos(t) * .075, .74 + Math.sin(t) * .075]); seam(c, .007, fl); } // Tankdeckel
    seam([[-.82, .88], [-1.1, .87], [-1.4, .87], [-1.56, .88]], .009, hd);
    for (const s of [.2]) { const p = flat(-.95, x * s, .012); body.add(patch([[[p[0] - .012, p[1], p[2] - .01], [p[0] + .012, p[1], p[2] - .01], [p[0] + .012, p[1] + .012, p[2] + .012], [p[0] - .012, p[1] + .012, p[2] + .012]]], gloss)); } // Spritzdüsen
    seam([[.58, .7], [.59, .92]], .008, (s, y) => back(x * s, y, .006));
  }
  for (let i = 0; i < 3; i++) { // die drei Lüftungsschlitze auf der Haube
    const c = .335 + i * .115, w = .046, P = (f, g, k, off) => { const px = c + (f * 2 - 1) * w * k * (1 - .22 * Math.abs(g * 2 - 1) ** 4), z = lerp(-1.0 - .05 * k, -1.0 + .05 * k, g); const p = dz(z, px / dz(z, 1)[0], off); return p; }, sheet = (k, off, mat) => { const q = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) q.push([P(a / 4, b / 4, k, off), P((a + 1) / 4, b / 4, k, off), P((a + 1) / 4, (b + 1) / 4, k, off), P(a / 4, (b + 1) / 4, k, off)]); body.add(patch(q, mat)); }; sheet(1, .012, inner);
    body.add(patch([.22, .4, .6, .78].map((f) => [P(f - .035, .1, 1, .016), P(f + .035, .1, 1, .016), P(f + .035, .9, 1, .016), P(f - .035, .9, 1, .016)]), dull)); }
  { const f = (u, v) => roof(v, u, .018), W = (p, q, w, a = .6) => lines.push([f(p[0] - w, p[1]), f(q[0] - w * a, q[1]), f(q[0] + w * a, q[1]), f(p[0] + w, p[1])]); W([.0, .06], [.62, .2], .02); W([-.7, .13], [.62, .2], .012, 1); W([.2, 5.97], [.16, 5.42], .024); W([.17, 5.45], [-.5, 5.2], .016); } // Wischer
  finish();

  // Schriften
  const round = '"Arial Rounded MT Bold","Hiragino Maru Gothic ProN","Varela Round",Arial,sans-serif', plate = () => label('峠 19-93', .36, .11, '#14161f', '#f4f4ee', 'bold 58px sans-serif');
  { const p = back(0, .77, .02); put(plate(), 0, .755, p[2] + .012, 0); const q = front(0, .47, .055); put(plate(), 0, .47, q[2] - .008, Math.PI); put(crown(.085, .066), 0, .885, back(0, .885, .03)[2], 0); const g = up(0, .715, .03); put(crown(.095, .074), 0, .73, g[2] - .02, Math.PI, -.6); }
  for (const [t, s, w] of [['Twingo', -.4, .17], ['16V BITURBO', .4, .24]]) { const p = back(s, .72, .018); put(label(t, w, .05, '#10141f', null, 'italic 900 38px ' + round), p[0], p[1], p[2] + .006, Math.sign(s) * .1); }
  merge(body);

  const cap = capTex(), wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * .708, RY, z); st.add(sp); add(sp, wheel(x, { R: RY, W: .1, n: 7, b: .02, face: 0xc9cfdc, edge: 0x5a6072, lip: 0xc9cfdc, hub: 0xf2c230 }), .009, false, .5);
    const q = [], uv = [], P = (t, r) => [x * (.112 + .012 * (1 - (r / .215) ** 2)), Math.sin(t) * r, Math.cos(t) * r], U = (t, r) => [.5 + Math.cos(t) * r / .43, .5 + Math.sin(t) * r / .43]; for (let i = 0; i < 32; i++) for (const [a, b] of [[0, .08], [.08, .16], [.16, .215]]) { const s = (i / 32) * 6.2832, t = ((i + 1) / 32) * 6.2832; q.push([P(s, a), P(t, a), P(t, b), P(s, b)]); uv.push([U(s, a), U(t, a), U(t, b), U(s, b)]); } sp.add(patch(q, cap, uv)); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, tails: [tail], eyes: [.525, .72, -1.66], pipes: [[-.4, .262, 1.83, 1.45], [.4, .262, 1.83, 1.45]], lamps: X2.map((x) => new THREE.Vector3(x * .66, .8, 1.66)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}
