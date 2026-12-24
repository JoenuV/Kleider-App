import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import ADS from './img/ads.webp';
// Zwei Frontlenker nach Fotos: blauer Mini-Pritschenwagen (auch fahrbar) und weisser Kastenwagen (nur Verkehr)
const TRIM = 0x11131b, INNER = 0x0a0c12, FRAME = 0x1b1e28, ALU = 0xb4bbc9, X2 = [-1, 1];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round2 = (P, n = 2) => { for (let k = 0; k < n; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], m = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; Q.push(m(.25), m(.75)); } Q.push(P.at(-1)); P = Q; } return P; };
// Eigene Punkte [z, y]: Vieleck in Dreiecke zerlegen
const cut = (pts) => THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), []);
const clip = (pts, y, up) => { const Q = [], ok = (p) => (up ? p[1] >= y : p[1] <= y); pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (ok(a)) Q.push(a); if (ok(a) !== ok(b)) { const t = (y - a[1]) / (b[1] - a[1]); Q.push([lerp(a[0], b[0], t), y]); } }); return Q; };

// Fahrerhaus: Seitenlinie quer durchgezogen, an den Kanten rund, oben schmaler, mit echtem Radausschnitt
// prof: [z, y] von der Stossstange über das Dach bis zur Rückwand; w halbe Breite; belt Höhe der Fensterkante; tum: so viel schmaler am Dach
function cab(body, { prof, w, belt, tum, r, bow, zc, arch, col }) {
  const Q = round2(prof), top = Math.max(...Q.map((p) => p[1])), z0 = Math.min(...Q.map((p) => p[0])), sx = (y) => w - tum * Math.max(0, (y - belt) / (top - belt));
  const N = Q.map((_, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const zb = (z, f) => z + bow * f * f * clamp((zc - z) / (zc - z0), 0, 1), m = new Mesh();
  const at = (k, u, off = 0) => { // u -1..1 quer, die letzten r Meter sind gerundet
    const i = Math.min(Q.length - 2, Math.floor(k)), t = k - i, z = lerp(Q[i][0], Q[i + 1][0], t), y = lerp(Q[i][1], Q[i + 1][1], t), nz = lerp(N[i][0], N[i + 1][0], t), ny = lerp(N[i][1], N[i + 1][1], t), W = sx(y), x = Math.abs(u) * W, c = Math.max(0, (x - (W - r)) / r), e = r * (1 - Math.sqrt(Math.max(0, 1 - c * c))) - off;
    return [Math.sign(u) * x, y - ny * e, zb(z - nz * e, x / w)]; };
  const U = [0, .3, .6, .8]; for (const a of [0, 25, 45, 62, 78, 90]) U.push(1 - r / w + r / w * Math.sin(a * Math.PI / 180)); const V = [...U.slice(1).reverse().map((v) => -v), ...U], o = [0, (top + prof[0][1]) / 2, (z0 + Q.at(-1)[0]) / 2];
  for (let k = 0; k < Q.length - 1; k++) for (let i = 0; i < V.length - 1; i++) m.quad(at(k, V[i]), at(k, V[i + 1]), at(k + 1, V[i + 1]), at(k + 1, V[i]), col, o);
  const yb = prof[0][1], arc = []; const a0 = Math.asin((yb - arch.y) / arch.R); for (let i = 0; i <= 16; i++) { const a = lerp(a0, Math.PI - a0, i / 16); arc.push([arch.z + Math.cos(a) * arch.R, arch.y + Math.sin(a) * arch.R]); }
  const ring = [...Q.map((p, i) => [p[0] - N[i][0] * r, i && i < Q.length - 1 ? p[1] - N[i][1] * r : p[1]]), ...arc];
  const side = (z, y, x, off = 0) => [x * (sx(y) + off), y, zb(z, 1)];
  for (const x of X2) { for (const up of [false, true]) { const P = clip(ring, belt, up); for (const [a, b, c] of cut(P)) m.tri(side(...P[a], x), side(...P[b], x), side(...P[c], x), col, [0, P[a][1], P[a][0]]); } }
  add(body, m, .012, false, .62);
  body.add(patch(X2.flatMap((x) => arc.slice(1).map((p, i) => [side(...arc[i], x), side(...p, x), [x * (w - .34), p[1], p[0]], [x * (w - .34), arc[i][1], arc[i][0]]])), basic(INNER)));
  // Höhe -> Lage auf der Front
  const kAt = (y) => { let i = 0; while (i < Q.length - 2 && Q[i + 1][1] < y) i++; return i + clamp((y - Q[i][1]) / (Q[i + 1][1] - Q[i][1] || 1), 0, 1); }, front = (x, y, off = 0) => { const k = kAt(y); return at(k, x / sx(y), off); };
  // Vieleck auf der Seite mit Bild, uv über die umschliessende Fläche
  const pane = (x, pts, off, mat) => { const zs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), a = Math.min(...zs), b = Math.max(...zs), c = Math.min(...ys), d = Math.max(...ys), q = [], uv = []; for (const t of cut(pts)) { const P = [...t, t[2]]; q.push(P.map((i) => side(...pts[i], x, off))); uv.push(P.map((i) => [(pts[i][0] - a) / (b - a), (pts[i][1] - c) / (d - c)])); } body.add(patch(q, mat, uv)); };
  const line = (x, pts, t = .008, mat = basic(INNER), off = .006) => body.add(patch(pts.slice(1).map((b, i) => { const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / l * t, ny = (b[0] - a[0]) / l * t; return [side(a[0] - nz, a[1] - ny, x, off), side(b[0] - nz, b[1] - ny, x, off), side(b[0] + nz, b[1] + ny, x, off), side(a[0] + nz, a[1] + ny, x, off)]; }), mat));
  // Feld auf der Front: xa..xb, ya..yb, in Streifen, damit es der Wölbung folgt
  const field = (xa, xb, ya, yb2, off, mat, n = 8, j = 4) => { const q = [], uv = []; for (let i = 0; i < n; i++) for (let k = 0; k < j; k++) { const f = (a, b) => front(lerp(xa, xb, a), lerp(ya, yb2, b), off), A = i / n, B = (i + 1) / n, C = k / j, D = (k + 1) / j; q.push([f(A, C), f(B, C), f(B, D), f(A, D)]); uv.push([[A, C], [B, C], [B, D], [A, D]]); } body.add(patch(q, mat, uv)); };
  return { at, front, side, sx, pane, line, field, Q, kAt };
}
const grow = (P, k) => { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); return P.map((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * k, p[1] + (p[1] - c[1]) / d * k]; }); };

const seat = (x, cx, y, s) => { x.fillStyle = '#1a2036'; x.beginPath(); x.roundRect(cx - 34 * s, y - 20 * s, 68 * s, 42 * s, 9 * s); x.fill(); x.fillRect(cx - 14 * s, y + 14 * s, 28 * s, 20 * s); x.beginPath(); x.roundRect(cx - 62 * s, y + 30 * s, 124 * s, 260, 18 * s); x.fill(); };
const screen = () => paint(512, 300, (x, w, h) => { base(x, w, h, '#3a5078', '#10172a'); seat(x, 140, 120, 1); seat(x, 372, 120, 1); x.beginPath(); x.ellipse(140, 268, 74, 34, 0, 0, 7); x.lineWidth = 11; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 278, w, 30); x.fillRect(224, 10, 64, 22); poly(x, 'rgba(176,204,250,.42)', [0, 0], [300, 0], [230, 80], [110, 230], [30, 270], [0, 270]); poly(x, 'rgba(176,204,250,.2)', [380, 0], [410, 0], [270, 300], [240, 300]); });
const backGlass = () => paint(512, 200, (x, w, h) => { base(x, w, h, '#2b3b60', '#0c111e'); seat(x, 146, 70, 1); seat(x, 366, 70, 1); poly(x, 'rgba(170,198,246,.34)', [60, 0], [170, 0], [80, 200], [0, 200], [0, 120]); poly(x, 'rgba(170,198,246,.18)', [200, 0], [222, 0], [140, 200], [116, 200]); });
const doorGlass = (drive, sit) => paint(420, 260, (x, w, h) => { base(x, w, h, '#30436c', '#0e1424'); seat(x, sit, 100, 1.05); if (drive) { x.strokeStyle = '#05070c'; x.lineWidth = 10; x.beginPath(); x.ellipse(sit - 130, 216, 20, 50, .75, 0, 7); x.stroke(); } poly(x, 'rgba(176,204,250,.3)', [240, 0], [310, 0], [180, 260], [96, 260]); });
// Stahlfelge: silberne Schale mit runden Löchern
const steelTex = (holes, hub) => paint(256, 256, (x) => { x.fillStyle = '#c3c9d6'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); const disc = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }; disc(126, '#8d94a6'); disc(114, '#c9cfdb'); disc(72, '#9aa1b3'); disc(66, '#d3d8e2'); for (let i = 0; i < holes; i++) { x.rotate(6.2832 / holes); x.fillStyle = '#12151e'; x.beginPath(); x.ellipse(0, -92, 12, 9, 0, 0, 7); x.fill(); } for (let i = 0; i < 6; i++) { x.rotate(6.2832 / 6); x.fillStyle = '#6d7488'; x.beginPath(); x.arc(0, -46, 7, 0, 7); x.fill(); } disc(27, hub); disc(18, '#aab1c2'); });
function rims(root, { ZF, ZR, R, W, X, cap }) {
  const out = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(), k = R / .3; st.position.set(x * X, R, z); st.add(sp); add(sp, wheel(x, { R, W, n: 6, b: .03, face: 0xc3c9d6, edge: 0x6d7488, lip: 0xb4bbc9, hub: 0x9aa1b3 }), .009, false, .5);
    const q = [], uv = [], r1 = .212 * k, P = (t, r) => [x * (W + .014 - .007 * Math.sin(Math.min(1, r / r1) * 3.1)), Math.sin(t) * r, Math.cos(t) * r], U = (t, r) => [.5 + Math.cos(t) * r / (2 * r1), .5 + Math.sin(t) * r / (2 * r1)]; for (let i = 0; i < 28; i++) for (const [a, b] of [[0, .3], [.3, .55], [.55, .8], [.8, 1]]) { const s = (i / 28) * 6.2832, t = ((i + 1) / 28) * 6.2832; q.push([P(s, a * r1), P(t, a * r1), P(t, b * r1), P(s, b * r1)]); uv.push([U(s, a * r1), U(t, a * r1), U(t, b * r1), U(s, b * r1)]); }
    sp.add(patch(q, cap, uv)); root.add(st); out.push({ st, sp, front: z < 0 }); } return out;
}
const flat = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]; // stehendes Feld quer zur Fahrt
const wall = (x, z0, z1, y0, y1) => [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]]; // stehendes Feld längs
const plate = (body, text, y, z, turn = 0, w = .34, bg = '#f4f4ee', ink = '#14161f') => { const p = label(text, w, w * .5, ink, bg, 'bold 62px sans-serif'); p.position.set(0, y, z); p.rotation.y = turn; body.add(p); };
const shell = () => { const root = new THREE.Group(), body = new THREE.Group(); root.add(body); return { root, body }; };

export function buildKei() {
  const { root, body } = shell(), BLUE = 0x628fdc, DEEP = 0x4a72bd, ZF = -.99, ZR = .93, R = .275, W = .74;
  const gloss = basic(TRIM), inner = basic(INNER), grey = basic(0x2b2e39), amber = basic(0xe2701c), silver = basic(0x9aa1b3);
  const C = cab(body, { col: BLUE, w: W, belt: 1.02, tum: .1, r: .075, bow: .1, zc: -1.36, arch: { z: ZF, y: R, R: .325 },
    prof: [[-1.66, .27], [-1.665, .42], [-1.665, .6], [-1.65, .78], [-1.6, .93], [-1.53, 1.02], [-1.36, 1.3], [-1.19, 1.57], [-1.1, 1.7], [-.9, 1.755], [-.62, 1.76], [-.46, 1.745], [-.385, 1.68], [-.37, 1.5], [-.365, .9], [-.365, .34]] });
  // Frontscheibe, Wischer, schwarzes Band unter der Scheibe
  C.field(-.62, .62, 1.035, 1.655, .004, gloss, 10, 6); C.field(-.585, .585, 1.075, 1.62, .008, screen(), 10, 6); C.field(-.5, .5, .985, 1.03, .006, grey, 8, 1);
  for (const [a, b] of [[-.1, -.5], [.42, .02]]) { const q = []; for (let i = 0; i < 5; i++) { const f = (t, d) => C.front(lerp(a, b, t), lerp(1.045, 1.17, t) + d, .016); q.push([f(i / 5, 0), f((i + 1) / 5, 0), f((i + 1) / 5, .016), f(i / 5, .016)]); } body.add(patch(q, gloss)); }
  // Gesicht: Scheinwerfer mit Blinker aussen, Grillschlitz, Stossstange mit Lufteinlass
  const head = paint(256, 128, (x, w, h) => { x.fillStyle = '#c3cde2'; x.fillRect(0, 0, w, h); x.fillStyle = '#eef2fb'; x.fillRect(0, 0, w, 56); x.fillStyle = '#fff3b0'; x.beginPath(); x.ellipse(128, 68, 72, 46, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(128, 68, 40, 26, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(70,84,118,.35)'; for (let i = 14; i < 256; i += 24) x.fillRect(i, 0, 5, h); }); head.userData.head = true;
  for (const x of X2) { C.field(x * .345, x * .715, .665, .845, .006, gloss, 8, 2); C.field(x * .36, x * .6, .68, .83, .012, head, 6, 2); C.field(x * .612, x * .703, .68, .83, .012, amber, 4, 2); C.field(x * .625, x * .69, .775, .815, .015, basic(0xf6a04a), 3, 1); C.field(x * .43, x * .56, .4, .47, .02, basic(0xfff0a8), 3, 1); }
  C.field(-.33, .33, .775, .8, .008, inner, 8, 1); C.field(-.33, .33, .72, .745, .008, inner, 8, 1); C.field(-.05, .05, .82, .875, .012, silver, 2, 1);
  const bar = new Mesh(), S = 14; { const f = (i, y, e) => C.front(lerp(-.735, .735, i / S), y, e); for (let i = 0; i < S; i++) for (const [a, ea, b, eb] of [[.275, 0, .29, .035], [.29, .035, .55, .042], [.55, .042, .575, .03], [.575, .03, .58, 0]]) bar.quad(f(i, a, ea), f(i + 1, a, ea), f(i + 1, b, eb), f(i, b, eb), BLUE, [0, .43, -1.2]); } add(body, bar, .01, false, .5);
  C.field(-.34, .34, .33, .39, .046, inner, 8, 1); C.field(-.6, .6, .505, .52, .046, basic(DEEP), 10, 1); plate(body, '峠 660', .46, -1.722, Math.PI, .3, '#f2c230');
  // Türen
  const DG = [[-1.36, 1.05], [-1.285, 1.17], [-1.06, 1.56], [-1.0, 1.6], [-.56, 1.61], [-.5, 1.56], [-.49, 1.05]];
  for (const x of X2) {
    C.pane(x, grow(DG, .03), .004, gloss); C.pane(x, DG, .008, doorGlass(x > 0, 270)); C.line(x, [[-1.2, 1.05], [-1.2, 1.32]], .011, gloss, .011);
    C.line(x, [[-1.4, 1.03], [-1.42, .8], [-1.4, .62], [-1.31, .5]]); C.line(x, [[-.455, 1.62], [-.445, 1.0], [-.445, .36], [-.68, .36]]); C.line(x, [[-1.4, .98], [-.45, .98]], .004); C.line(x, [[-1.5, .6], [-1.33, .6]], .005); C.line(x, [[-.67, .6], [-.45, .6]], .005);
    C.pane(x, [[-.64, .84], [-.5, .84], [-.5, .9], [-.64, .9]], .006, inner); C.pane(x, [[-.63, .865], [-.51, .865], [-.51, .89], [-.63, .89]], .02, gloss); C.pane(x, [[-1.5, .7], [-1.43, .7], [-1.43, .735], [-1.5, .735]], .01, amber);
  }
  { const m = new Mesh(); for (const x of X2) { m.box(.035, .035, .1, x * .76, 1.1, -1.36, TRIM); m.box(.12, .19, .06, x * .835, 1.14, -1.38, TRIM, .86); } add(body, m, .009, false, .6); body.add(patch(X2.map((x) => flat(x * .835 - .045, x * .835 + .045, 1.065, 1.215, -1.348)), basic(0x7f93bd))); }
  // Rückwand: Fenster mit schwarzem Schutzbügel
  { const z = -.352; body.add(patch([flat(-.54, .54, 1.13, 1.58, z)], gloss)); body.add(patch([flat(-.51, .51, 1.16, 1.55, z + .005)], backGlass())); const m = new Mesh(); m.box(1.3, .035, .035, 0, 1.36, -.29, TRIM); m.box(1.3, .035, .035, 0, 1.12, -.29, TRIM); for (const x of [-.65, -.22, .22, .65]) m.box(.035, .44, .035, x, 1.15, -.29, TRIM); add(body, m, .007, false); }

  // Pritsche: gerippter Boden, drei klappbare Wände mit Sicken, Haken und Scharnieren
  const bed = new Mesh(), z0 = -.31, z1 = 1.66, H0 = .665, H1 = .985, BX = .745;
  bed.box(BX * 2, .05, z1 - z0, 0, .665, (z0 + z1) / 2, 0x7d8597); for (let i = -5; i <= 5; i++) bed.box(.05, .016, z1 - z0 - .09, i * .127, .697, (z0 + z1) / 2, 0x9ba3b5);
  for (const x of X2) bed.box(.035, H1 - H0, z1 - z0, x * BX, (H0 + H1) / 2, (z0 + z1) / 2, BLUE); bed.box(BX * 2 - .03, H1 - H0, .035, 0, (H0 + H1) / 2, z1 - .018, BLUE); bed.box(BX * 2 - .03, H1 - H0 + .02, .035, 0, (H0 + H1) / 2 + .01, z0 + .018, BLUE);
  for (const x of X2) { bed.box(.055, .028, z1 - z0 + .01, x * BX, H1 + .004, (z0 + z1) / 2, DEEP); for (const z of [z0 + .03, z1 - .03]) bed.box(.06, H1 - H0 + .03, .05, x * BX, (H0 + H1) / 2 + .008, z, DEEP); } bed.box(BX * 2, .028, .055, 0, H1 + .004, z1 - .018, DEEP);
  add(body, bed, .01, true);
  for (const x of X2) { const e = x * (BX + .0185), q = [], h = []; for (const y of [.745, .825, .905]) q.push(wall(e, z0 + .1, z1 - .1, y, y + .012)); for (const z of [.02, .5, .98, 1.4]) h.push(wall(e + x * .004, z, z + .07, .66, .74)); body.add(patch(q, basic(0x3f63a8)), patch(h, basic(0x2f4a80))); }
  { const e = z1 + .001, q = [.745, .825, .905].map((y) => flat(-.62, .62, y, y + .012, e)); body.add(patch(q, basic(0x3f63a8)), patch([-.45, 0, .45].map((x) => flat(x - .035, x + .035, .655, .735, e + .004)), basic(0x2f4a80))); }
  // Rahmen, Tank, Schutzbleche, Heck mit Leuchten
  const u = new Mesh(); for (const x of X2) { u.box(.07, .12, 2.9, x * .36, .52, .15, FRAME); u.box(.2, .02, .74, x * .64, .62, ZR, TRIM); u.box(.2, .3, .02, x * .64, .47, ZR + .37, TRIM); }
  u.box(1.2, .1, 1.05, 0, .42, -.95, FRAME); u.box(.24, .24, .5, -.6, .46, .12, 0x343947); u.box(.2, .18, .36, .6, .49, .1, FRAME); u.box(.62, .3, .5, 0, .44, .42, 0x232733); u.box(1.1, .08, .08, 0, R, ZR, FRAME); u.box(1.42, .13, .05, 0, .53, 1.63, 0x20232e); u.box(1.3, .05, .05, 0, .36, 1.6, TRIM); add(body, u, .009, false);
  const ex = new Mesh(); ex.box(.07, .07, .5, .3, .33, 1.42, 0x9aa1b3); add(body, ex, .008, false); body.add(patch([flat(.275, .325, .305, .355, 1.672)], inner));
  const lamp = (on) => paint(256, 96, (x, w, h) => { x.fillStyle = on ? '#ff2b2b' : '#b81d26'; x.fillRect(0, 0, 118, h); x.fillStyle = on ? '#ffd8a0' : '#d8433c'; x.fillRect(16, 18, 86, 26); x.fillStyle = '#e2701c'; x.fillRect(118, 0, 74, h); x.fillStyle = '#f8b04e'; x.fillRect(132, 18, 46, 26); x.fillStyle = '#d5dbe8'; x.fillRect(192, 0, 64, h); x.fillStyle = 'rgba(12,5,9,.8)'; x.fillRect(115, 0, 6, h); x.fillRect(189, 0, 6, h); }), dim = lamp(false), hot = lamp(true), tail = dim.clone();
  body.add(patch(X2.map((x) => flat(x * .7, x * .36, .47, .59, 1.662)), tail, X2.map(() => [[0, 0], [1, 0], [1, 1], [0, 1]]))); plate(body, '峠 660', .53, 1.668, 0, .27, '#f2c230');
  merge(body);
  const wheels = rims(root, { ZF, ZR, R, W: .08, X: W - .092, cap: steelTex(10, '#7d869b') });
  return { root, body, wheels, tails: [tail], eyes: [.48, .755, -1.66], motor: [.85, .1], pipes: [[.3, .33, 1.67, .8]], lamps: X2.map((x) => new THREE.Vector3(x * .58, .53, 1.67)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}

// Drei Werbeplakate nebeneinander in einem Bild (1390 x 640); Material nur einmal für alle Kastenwagen
const AD = [0, 502, 953, 1390], H = 640; let ads;
const posters = () => { if (ads) return ads; let ctx; ads = paint(AD[3], H, (x, w, h) => { ctx = x; x.fillStyle = '#dfe4f0'; x.fillRect(0, 0, w, h); }); ads.color.set(0xdde1ee); ads.map.anisotropy = 8; const i = new Image(); i.onload = () => { ctx.drawImage(i, 0, 0); ads.map.needsUpdate = true; }; i.src = ADS; return ads; };

export function buildTruck() {
  const { root, body } = shell(), WHITE = 0xe9edf6, ZF = -1.42, ZR = .95, R = .335, W = .86;
  const gloss = basic(TRIM), inner = basic(INNER), grey = basic(0x3a3e4c), amber = basic(0xe2701c), alu = basic(ALU);
  const C = cab(body, { col: WHITE, w: W, belt: 1.2, tum: .09, r: .085, bow: .13, zc: -1.84, arch: { z: ZF, y: R, R: .395 },
    prof: [[-2.4, .34], [-2.41, .5], [-2.405, .9], [-2.39, 1.14], [-2.35, 1.24], [-2.25, 1.55], [-2.14, 1.84], [-2.07, 1.94], [-1.9, 1.99], [-1.4, 2.0], [-1.13, 1.98], [-1.04, 1.9], [-1.02, 1.7], [-1.01, 1.1], [-1.01, .42]] });
  C.field(-.76, .76, 1.22, 1.9, .004, gloss, 12, 6); C.field(-.72, .72, 1.27, 1.86, .008, screen(), 12, 6);
  for (const [a, b] of [[-.08, -.6], [.55, .03]]) { const q = []; for (let i = 0; i < 5; i++) { const f = (t, d) => C.front(lerp(a, b, t), lerp(1.24, 1.38, t) + d, .016); q.push([f(i / 5, 0), f((i + 1) / 5, 0), f((i + 1) / 5, .018), f(i / 5, .018)]); } body.add(patch(q, gloss)); }
  const head = paint(128, 256, (x, w, h) => { x.fillStyle = '#c3cde2'; x.fillRect(0, 0, w, h); x.fillStyle = '#e2701c'; x.fillRect(0, 0, w, 58); x.fillStyle = '#f8b04e'; x.fillRect(18, 14, 92, 22); for (const y of [112, 200]) { x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(64, y, 46, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, y, 26, 0, 7); x.fill(); } }); head.userData.head = true;
  for (const x of X2) { C.field(x * .575, x * .835, .705, 1.09, .006, gloss, 6, 4); C.field(x * .595, x * .82, .725, 1.07, .012, head, 6, 4); C.field(x * .52, x * .68, .455, .52, .05, basic(0xfff0a8), 3, 1); }
  C.field(-.52, .52, .95, 1.07, .006, inner, 10, 2); for (const y of [.975, 1.015]) C.field(-.5, .5, y, y + .016, .012, alu, 10, 1); C.field(-.52, .52, .76, .79, .006, inner, 10, 1); C.field(-.52, .52, .82, .85, .006, inner, 10, 1);
  const bar = new Mesh(), S = 16; { const f = (i, y, e) => C.front(lerp(-.855, .855, i / S), y, e); for (let i = 0; i < S; i++) for (const [a, ea, b, eb] of [[.345, 0, .36, .045], [.36, .045, .62, .052], [.62, .052, .655, .035], [.655, .035, .66, 0]]) bar.quad(f(i, a, ea), f(i + 1, a, ea), f(i + 1, b, eb), f(i, b, eb), WHITE, [0, .5, -1.9]); } add(body, bar, .012, false, .5); C.field(-.42, .42, .4, .5, .056, inner, 10, 1); plate(body, '峠 20-24', .575, -2.478, Math.PI, .36, '#2f7a4a', '#f4f4ee');
  const DG = [[-2.1, 1.22], [-2.05, 1.36], [-1.9, 1.76], [-1.84, 1.82], [-1.25, 1.83], [-1.2, 1.78], [-1.2, 1.44], [-1.62, 1.34], [-1.76, 1.22]];
  for (const x of X2) {
    C.pane(x, grow(DG, .028), .004, gloss); C.pane(x, DG, .008, doorGlass(x > 0, 280)); C.line(x, [[-1.88, 1.24], [-1.88, 1.74]], .013, gloss, .011);
    C.line(x, [[-2.15, 1.26], [-2.2, 1.0], [-2.17, .8], [-1.83, .62]]); C.line(x, [[-1.155, 1.86], [-1.15, .82]]); C.line(x, [[-1.83, .62], [-1.75, .76], [-1.6, .84], [-1.2, .84], [-1.15, .8]], .006); C.pane(x, [[-1.34, 1.02], [-1.22, 1.02], [-1.22, 1.16], [-1.34, 1.16]], .007, inner); C.pane(x, [[-1.32, 1.075], [-1.24, 1.075], [-1.24, 1.105], [-1.32, 1.105]], .02, grey);
    C.pane(x, [[-2.2, .72], [-2.06, .72], [-2.06, .775], [-2.2, .775]], .008, amber); C.pane(x, [[-2.2, .9], [-2.06, .9], [-2.06, .925], [-2.2, .925]], .008, inner);
  }
  { const m = new Mesh(); for (const x of X2) { m.box(.14, .03, .03, x * .9, 1.62, -2.12, TRIM); m.box(.14, .03, .03, x * .92, 1.26, -2.2, TRIM); m.box(.15, .32, .07, x * 1.02, 1.44, -2.2, TRIM, .9); } add(body, m, .01, false, .6); body.add(patch(X2.map((x) => flat(x * 1.02 - .055, x * 1.02 + .055, 1.31, 1.57, -2.163)), basic(0x7f93bd))); }

  // Koffer: weisse Wände, Aluprofile an allen Kanten, Lämpchen oben, hinten zwei Türen mit Riegelstangen
  const k = new Mesh(), z0 = -.8, z1 = 2.38, y0 = .78, y1 = 2.62, B = .93, zm = (z0 + z1) / 2, L = z1 - z0; k.box(B * 2, y1 - y0, L, 0, (y0 + y1) / 2, zm, WHITE); add(body, k, .014, false);
  const a = new Mesh(), T = .05; for (const x of X2) { a.box(T, .1, L + .03, x * B, y1 - .04, zm, ALU); a.box(T, .13, L + .03, x * B, y0 + .06, zm, ALU); for (const z of [z0, z1]) a.box(T + .01, y1 - y0, .1, x * B, (y0 + y1) / 2, z + (z < 0 ? .04 : -.04), ALU); } for (const z of [z0, z1]) { a.box(B * 2, .1, T, 0, y1 - .04, z, ALU); a.box(B * 2, .12, T, 0, y0 + .055, z, ALU); } add(body, a, .009, true);
  for (const z of [z0 - .027, z1 + .027]) body.add(patch([-.7, .7].map((x) => flat(x - .06, x + .06, y1 - .06, y1 - .02, z)), z < 0 ? amber : basic(0xc01f26)));
  for (const x of X2) { const e = x * (B + .028); body.add(patch([wall(e, z0 + .25, z0 + .35, y1 - .06, y1 - .025)], amber), patch([wall(e, z1 - .35, z1 - .25, y1 - .06, y1 - .025)], basic(0xc01f26)), patch([1, 1.62, 2.24].map((y) => wall(e + x * .006, z1 - .1, z1 + .01, y, y + .1)), grey), patch([wall(x * (B + .004), 1.6, 1.64, .95, 1.03)], grey)); }
  // Plakate auf beiden Seiten, von links nach rechts lesbar (rechts am Wagen läuft links nach hinten)
  { const h = 1.32, y = 1.09, gap = .05, k = h / H, q = [], rim = [], uv = [], all = AD[3] * k + 2 * gap; for (const x of X2) for (let i = 0; i < 3; i++) { const u0 = AD[i], u1 = AD[i + 1], l = -all / 2 + u0 * k + i * gap, r = l + (u1 - u0) * k, e = x * (B + .012), z = (v) => zm - x * v; q.push([[e, y, z(l)], [e, y, z(r)], [e, y + h, z(r)], [e, y + h, z(l)]]); uv.push([[u0 / AD[3], 0], [u1 / AD[3], 0], [u1 / AD[3], 1], [u0 / AD[3], 1]]); const t = .012, f = x * (B + .006); rim.push([[f, y - t, z(l - t)], [f, y - t, z(r + t)], [f, y + h + t, z(r + t)], [f, y + h + t, z(l - t)]]); } body.add(patch(rim, inner), patch(q, posters(), uv)); }
  { const e = z1 + .004; body.add(patch([flat(-.008, .008, y0 + .12, y1 - .1, e)], inner), patch([-.62, -.12, .12, .62].map((x) => flat(x - .014, x + .014, y0 + .1, y1 - .08, e + .012)), basic(0x7d869b)), patch([-.37, .37].map((x) => flat(x - .2, x + .2, 1.2, 1.23, e + .016)), basic(0x7d869b))); }
  // Rahmen und alles, was darunter hängt
  const u = new Mesh(); for (const x of X2) { u.box(.09, .15, 4.3, x * .38, .66, .1, FRAME); u.box(.3, .02, .86, x * .74, .755, ZR, TRIM); u.box(.3, .4, .025, x * .74, .5, ZR + .45, TRIM); u.box(.05, .26, .05, x * .55, .55, 2.28, 0x343947); }
  u.box(1.7, .06, .06, 0, .74, z0 + .3, FRAME); u.box(1.7, .06, .06, 0, .74, .2, FRAME); u.box(1.7, .06, .06, 0, .74, 1.7, FRAME); u.box(1.4, .14, 1.2, 0, .5, -1.5, FRAME); u.box(.34, .3, .62, .68, .56, -.32, 0x4a4f5e); u.box(.3, .28, .46, -.68, .57, -.42, 0x343947); u.box(.14, 1.0, .12, .5, 1.4, -.92, TRIM); u.box(1.3, .09, .09, 0, R, ZR, FRAME); u.box(1.7, .1, .06, 0, .43, 2.3, 0x343947); u.box(.6, .13, .6, 0, .53, 1.75, 0x14161f); add(body, u, .01, false);
  const lamp = (on) => paint(256, 80, (x, w, h) => { x.fillStyle = on ? '#ff2b2b' : '#b81d26'; x.fillRect(0, 0, 130, h); x.fillStyle = '#e2701c'; x.fillRect(130, 0, 66, h); x.fillStyle = '#d5dbe8'; x.fillRect(196, 0, 60, h); x.fillStyle = on ? '#ffd8a0' : '#d8433c'; x.fillRect(18, 16, 94, 20); }), dim = lamp(false), hot = lamp(true), tail = dim.clone();
  body.add(patch(X2.map((x) => flat(x * .84, x * .44, .6, .71, 2.34)), tail, X2.map(() => [[0, 0], [1, 0], [1, 1], [0, 1]]))); plate(body, '峠 20-24', .6, 2.345, 0, .3, '#2f7a4a', '#f4f4ee');
  merge(body);
  const wheels = rims(root, { ZF, ZR, R, W: .1, X: W - .112, cap: steelTex(8, '#8d94a6') });
  return { root, body, wheels, tails: [tail], eyes: [.7, .86, -2.36], pipes: [[-.4, .4, 1.4, .9]], lamps: X2.map((x) => new THREE.Vector3(x * .64, .65, 2.35)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}
