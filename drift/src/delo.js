import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// DeLorean: flacher Keil aus gebürstetem Edelstahl, umgebaut zur Zeitmaschine. Beim Losfahren klappen die Räder
// waagrecht und er schwebt (pop), mit Licht aus den Radnaben. Im Verkehr und beim Parkieren steht er auf den Rädern
const STEEL = 0xaab3c4, DARK = 0x12151e, INNER = 0x0a0c12, PIPE = 0xc4ccda, NEON = 0x7fdcff, BOX = 0x1b1f2a;
const ZF = -1.2, ZR = 1.22, RY = .315, ARCH = .35, LIFT = .36;
const SHAPE = { col: STEEL, ZF, ZR, RY, ARCH, hump: .004,
  outline: [[0, -2.08], [.4, -2.07], [.66, -2.03], [.8, -1.94], [.862, -1.78], [.88, -1.5], [.888, -1.2], [.884, -.6], [.884, 0], [.888, .6], [.9, 1.2], [.898, 1.6], [.882, 1.88], [.84, 2.02], [.7, 2.075], [.4, 2.095], [0, 2.1]],
  shoulder: [[-2.08, .575], [-1.95, .605], [-1.6, .655], [-1.2, .7], [-.8, .74], [0, .8], [.8, .858], [1.4, .895], [1.85, .9], [2.1, .885]],
  middle: [[-2.08, .58], [-1.9, .62], [-1.6, .67], [-1.2, .725], [-.8, .78], [0, .82], [1, .885], [1.5, .91], [2.1, .89]],
  sill: [[-2.08, .235], [-1.8, .2], [-.8, .175], [.8, .18], [1.7, .22], [2.1, .29]],
  inset: [[0, .055], [.12, .024], [.3, .006], [.48, 0], [.56, .004], [.75, .024], [.92, .052], [1, .078]],
  tuck: [[-2.08, .8], [-1.6, 1], [1.7, 1], [2.1, .75]],
  cabin: [[-.86, .782, .73, .018, -.17], [-.1, 1.082, .59, .032, -.06], [.14, 1.128, .57, .034, 0], [.5, 1.13, .565, .034, 0], [.82, 1.075, .57, .03, .01], [1.32, .985, .6, .02, .02], [1.72, .905, .64, .008, .03]] };

const seat = (x, cx, y, s) => { x.fillStyle = '#070a12'; x.beginPath(); x.roundRect(cx - 30 * s, y - 20 * s, 60 * s, 44 * s, 12 * s); x.fill(); x.beginPath(); x.roundRect(cx - 56 * s, y + 18 * s, 112 * s, 240, 24 * s); x.fill(); };
const screen = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#33456d', '#10172a'); seat(x, 140, 92, 1); seat(x, 372, 92, 1); x.beginPath(); x.ellipse(140, 226, 60, 34, 0, 0, 7); x.lineWidth = 9; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 232, w, 30); x.fillRect(0, 0, w, 26);
  x.fillStyle = '#ff5a3a'; x.fillRect(222, 214, 34, 7); x.fillStyle = '#7dff8a'; x.fillRect(222, 224, 34, 7); x.fillStyle = '#ffd05a'; x.fillRect(222, 234, 34, 7); // Zeitanzeige auf dem Armaturenbrett
  poly(x, 'rgba(160,188,240,.36)', [330, 26], [396, 26], [290, 256], [206, 256]); poly(x, 'rgba(160,188,240,.2)', [424, 26], [442, 26], [336, 256], [316, 256]); });
const doorGlass = (wheel) => paint(420, 150, (x, w, h) => { base(x, w, h, '#2a3a60', '#0d1322'); seat(x, 286, 50, .8);
  if (wheel) { x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(150, 118, 10, 32, .25, 0, 7); x.stroke(); } // Rechtslenker: Lenkrad nur auf der rechten Seite
  poly(x, 'rgba(160,188,240,.3)', [250, 0], [306, 0], [206, 150], [130, 150]); x.strokeStyle = '#080a10'; x.lineWidth = 5; x.beginPath(); x.moveTo(170, 150); x.lineTo(196, 66); x.lineTo(388, 66); x.stroke(); }); // kleines Fenster in der Scheibe
// Rückleuchten im Raster: aussen gelb, dann rot, eine dunkle Lücke, rot, innen das weisse Rückfahrlicht
const lampTex = (on) => paint(420, 128, (x, w, h) => { x.fillStyle = '#080a10'; x.fillRect(0, 0, w, h); const C = [['#fff', '#e9ecf4', 1], [on ? '#ff3a30' : '#c71f28', on ? '#ff9a80' : '#e8483f', 1], ['#14171f', '#1b1f2a', 1], [on ? '#ff3a30' : '#c71f28', on ? '#ff9a80' : '#e8483f', 2], ['#e8952a', '#f8c25a', 2]]; let i = 0;
  for (const [a, b, n] of C) for (let k = 0; k < n; k++, i++) for (let j = 0; j < 3; j++) { x.fillStyle = a; x.fillRect(i * 60 + 5, j * 42 + 5, 50, 34); x.fillStyle = b; x.fillRect(i * 60 + 11, j * 42 + 9, 34, 12); } });
const headTex = () => paint(256, 100, (x, w, h) => { x.fillStyle = '#11141c'; x.fillRect(0, 0, w, h); for (const a of [6, 132]) { x.fillStyle = '#cfd8ea'; x.fillRect(a, 8, 118, 84); x.fillStyle = '#fff6c8'; x.fillRect(a + 8, 16, 102, 68); x.fillStyle = '#ffffff'; x.fillRect(a + 26, 28, 66, 42); x.fillStyle = 'rgba(90,104,140,.35)'; for (let i = 14; i < 112; i += 16) x.fillRect(a + i, 8, 3, 84); } });
// Lüfterkasten von hinten: zwei mal vier tiefe Fächer mit hellen Kanten
const ventTex = () => paint(200, 260, (x, w, h) => { x.fillStyle = '#2c3140'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const a = 10 + i * 94, b = 10 + j * 62; x.fillStyle = '#05060b'; x.fillRect(a, b, 86, 54); poly(x, '#171b26', [a, b + 54], [a + 86, b + 54], [a + 70, b + 36], [a + 14, b + 36]); poly(x, '#0d1018', [a, b], [a + 14, b + 12], [a + 14, b + 36], [a, b + 54]); x.fillStyle = '#59627a'; x.fillRect(a, b + 52, 86, 4); } });
const code = () => paint(256, 128, (x, w, h) => { x.fillStyle = '#e8823a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4a45e'; x.fillRect(0, 0, w, 24); x.strokeStyle = '#0a0c12'; x.lineWidth = 8; x.strokeRect(0, 0, w, h); x.fillStyle = '#14161f'; [[26, 7], [40, 14], [62, 6], [76, 20], [104, 7], [118, 12], [138, 24], [170, 7], [184, 16], [208, 6], [220, 10]].forEach(([a, b], i) => x.fillRect(a, 30, b, i % 3 ? 70 : 84)); });
const softTex = () => { const m = paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(236,250,255,.95)'); g.addColorStop(.35, 'rgba(170,225,255,.5)'); g.addColorStop(1, 'rgba(120,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }); return Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); };
const jetTex = () => { const m = paint(32, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(225,246,255,.62)'); g.addColorStop(.5, 'rgba(170,225,255,.24)'); g.addColorStop(1, 'rgba(140,210,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128); }); return Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); };

// Schlauch oder Rohr durch die Punkte P
function hose(M, P, r, col, n = P.length * 5, sides = 8) {
  const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), Q = c.getPoints(n), f = c.computeFrenetFrames(n), at = (i, a) => Q[i].clone().addScaledVector(f.normals[i], Math.cos(a) * r).addScaledVector(f.binormals[i], Math.sin(a) * r).toArray();
  for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { const a = (k / sides) * 6.2832, b = ((k + 1) / sides) * 6.2832; M.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), col, Q[i].clone().lerp(Q[i + 1], .5).toArray()); }
}
const lathe = (M, cx, cz, R, col, cy = 0) => { const N = 16; for (let i = 0; i < N; i++) for (let k = 0; k < R.length - 1; k++) { const P = ([y, r], t) => [cx + Math.cos(t) * r, cy + y, cz + Math.sin(t) * r], a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832; M.quad(P(R[k], a), P(R[k + 1], a), P(R[k + 1], b), P(R[k], b), R[k][2] ?? col, [cx, cy + (R[k][0] + R[k + 1][0]) / 2 - .02, cz]); } };

export function buildDelo() {
  const S = shell(SHAPE), { root, body, lines, dz, roof, side, pane, strip, seam, glass, grow, mirror, pipe, put, back, front, flank, finish, rub } = S;
  const gloss = basic(DARK), inner = basic(INNER), neon = basic(NEON), core = basic(0xe6fbff), rib = basic(0x343a4a), steel2 = basic(0x8791a6);
  pane(.05, .99, .95, .08, rub, .005, false); pane(.1, .95, .915, .09, screen(), .009, false);
  // Heckklappe mit breiten Lamellen
  pane(3.75, 5.95, .9, .1, rub, .006, true);
  { const d = new Mesh(); for (let i = 0; i < 5; i++) { const t = 3.95 + i * .4, U = range(-.8, .8, 6); for (let k = 0; k < 6; k++) { const a = roof(t, U[k], .012), b = roof(t, U[k + 1], .012), c = roof(t + .3, U[k + 1], .05), e = roof(t + .3, U[k], .05), dn = (p) => [p[0], p[1] - .04, p[2]]; d.quad(a, b, c, e, 0x232836, [0, .5, 1.2]); d.quad(e, c, dn(c), dn(e), DARK, [0, 1, .9]); } } add(body, d, 0, true, .4); }
  const DF = [[-.6, .815], [-.42, .905], [-.2, 1.0], [-.06, 1.055], [.12, 1.085], [.5, 1.088], [.6, 1.07], [.66, .872]], cf = [.12, .96], bf = [-.6, .81, 1.26, .28];
  const DR = [[.76, .885], [.72, 1.055], [.86, 1.03], [1.06, .975], [1.2, .925]], cr = [.9, .955];
  for (const x of X2) { glass(grow(DF, cf, .03, .022), cf, x, .005, rub, bf); glass(DF, cf, x, .009, doorGlass(x > 0), bf); glass(DR, cr, x, .005, rub, [.7, .88, .5, .2]); }

  // Front: Kühlergrill mit vier rechteckigen Lampen, darunter die dunkle Stossstange mit dem blauen Leuchtband
  const bar = (bk, a, b, y0, y1, off, mat, n = 14) => strip(bk, a, b, () => y0, () => y1, off, mat, n), end = 1.02;
  bar(false, -.94, .94, .43, .562, .006, gloss, 40); for (const y of [.462, .487, .512, .537]) bar(false, -.36, .36, y, y + .006, .01, rib, 12); bar(false, -.94, .94, .555, .566, .012, steel2, 40);
  const lampT = headTex(); lampT.userData.head = true; for (const x of X2) strip(false, x * .4, x * .8, () => .442, () => .55, .014, lampT, 14, (s, f) => [(Math.abs(s) - .4) / .4, f]);
  for (const x of X2) bar(false, x * .83, x * .92, .448, .545, .014, basic(0xe2701c), 5);
  bar(false, -1.32, 1.32, .27, .415, .02, gloss, 60); bar(false, -1.27, 1.27, .335, .392, .03, neon, 60); bar(false, -1.25, 1.25, .352, .375, .034, core, 60);
  bar(false, -.5, .5, .25, .315, .026, inner, 20);

  // Heck: schwarze Blende mit den Rasterleuchten, dunkle Stossstange, Lüftungsschlitze
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone();
  bar(true, -.98, .98, .625, .84, .007, gloss, 50); for (const x of X2) strip(true, x * .3, x * .92, () => .645, () => .82, .013, tail, 20, (s, f) => [(Math.abs(s) - .3) / .62, f]);
  bar(true, -1.3, 1.3, .36, .575, .018, gloss, 60); bar(true, -1.3, 1.3, .565, .58, .024, rib, 60); for (let i = 0; i < 11; i++) bar(true, .06 + i * .068, .11 + i * .068, .4, .416, .023, inner, 2);
  bar(true, -.5, .5, .28, .35, .012, inner, 20);

  // Lüfterkästen, Reaktor, Dachgerät
  const d = new Mesh(), blk = new Mesh(), tube = new Mesh(), white = new Mesh(), vent = ventTex();
  for (const x of X2) { const w = .185, cx = x * .47, B = [[cx - w, .87, 2.13], [cx + w, .87, 2.13], [cx + w, 1.36, 2.0], [cx - w, 1.36, 2.0]], F = [[cx - w * .8, .93, 1.55], [cx + w * .8, .93, 1.55], [cx + w * .8, 1.17, 1.22], [cx - w * .8, 1.17, 1.22]], o = [cx, 1.08, 1.75];
    blk.quad(...B, BOX, o); blk.quad(...F, BOX, o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; blk.quad(F[i], F[j], B[j], B[i], BOX, o); }
    const n = [0, .26, 1].map((v) => v * .012), I = (p, sx, sy) => [p[0] + sx * .012, p[1] + sy * .012 + n[1], p[2] + n[2] - sy * .004]; body.add(patch([[I(B[0], 1, 1), I(B[1], -1, 1), I(B[2], -1, -1), I(B[3], 1, -1)]], vent)); }
  d.box(.52, .24, .34, 0, .98, 1.68, 0x99a3b8, .8); d.box(.3, .05, .2, 0, 1.12, 1.68, 0x6b7488); // Sockel zwischen den Kästen
  lathe(white, .04, 1.7, [[0, .001], [0, .125], [.05, .125], [.08, .1], [.1, .09, 0xb8c2d6], [.13, .09], [.38, .078], [.41, .055], [.41, .001]], 0xeef2fa, 1.13); add(body, white, .012, false, .7);
  body.add(patch([[[-.005, 1.3, 1.79], [.085, 1.3, 1.79], [.085, 1.4, 1.785], [-.005, 1.4, 1.785]]], basic(0x59627a)));
  d.box(.34, .05, .16, .02, 1.185, .62, 0x7d879c); d.box(.12, .06, .1, .02, 1.23, .62, 0x4a5266); d.box(.1, .07, .2, -.33, 1.17, .72, 0x5a6378);
  for (const x of X2) { // Kabelbündel vom Dach über den hinteren Radlauf bis zur Stossstange, mit blau leuchtendem Band darunter
    const f = (z, y, off) => flank(z, y, x, off), s = (z, y, off) => side(z, y, x, off), top = (z, u, h) => { const p = dz(z, x * u); return [p[0], p[1] + h, p[2]]; };
    hose(tube, [[x * .2, 1.2, .62], [x * .42, 1.2, .56], s(.62, 1.1, .035), s(.68, .95, .04), f(.76, .83, .04), f(.8, .72, .05), f(.95, .74, .05), f(1.22, .76, .055), f(1.5, .72, .055), f(1.66, .56, .06), f(1.8, .4, .06), f(1.98, .33, .055)], .026, PIPE, 60);
    hose(tube, [[x * .18, 1.19, .7], [x * .45, 1.16, .74], [x * .6, 1.06, .95], top(1.3, .78, .06), top(1.6, .8, .07), top(1.8, .74, .07)], .02, PIPE, 34);
    hose(tube, [f(-.84, .3, .03), f(-.78, .23, .04), f(-.2, .215, .045), f(.5, .22, .045), f(.8, .3, .04), f(.84, .6, .045), f(.8, .72, .05)], .02, PIPE, 40);
    for (const [z, y, k] of [[.95, .74, 1], [1.5, .72, 1], [1.72, .49, 1], [1.97, .33, 1.7]]) { const p = f(z, y, .055); d.box(.05 * k, .075 * k, .07 * k, ...p, k > 1 ? 0x232836 : 0x6b7488); }
    const G = [s(.7, 1.07, .02), s(.78, .94, .025), f(.88, .85, .03), f(1.0, .815, .035), f(1.22, .83, .035), f(1.5, .8, .035), f(1.7, .66, .035), f(1.84, .52, .035)], glow = new Mesh(); hose(glow, G, .024, 0xffffff, 40, 6); const g = glow.geo(); g.deleteAttribute('color'); g.deleteAttribute('normal'); body.add(new THREE.Mesh(g, neon));
  }
  hose(tube, [[-.5, .33, 2.13], [-.3, .4, 2.16], [-.05, .36, 2.165], [.2, .42, 2.16], [.5, .33, 2.13]], .014, 0xa8323c, 26);
  for (const x of X2) mirror(blk, x, [x * .95, .87, -.42], [.085, .05, .07, .035], [x * .8, .815, -.44], .8, STEEL);
  add(body, blk, .012, true); add(body, d, .01, true); add(body, tube, .007, false, 1.2);
  const ex = new Mesh(); for (const x of X2) pipe(ex, x * .62, .335, [[.06, 1.9], [.062, 2.04], [.085, 2.06], [.088, 2.2], [.078, 2.205], [.066, 2.08]], 3, 2.12); add(body, ex, .01, false, .8);

  // Fugen und kleine Teile
  const quad = (x, a, b, y0, y1, mat, off) => { const n = 8, q = []; for (let i = 0; i < n; i++) { const P = (f, y) => flank(lerp(a, b, f), y, x, off); q.push([P(i / n, y0), P((i + 1) / n, y0), P((i + 1) / n, y1), P(i / n, y1)]); } body.add(patch(q, mat)); };
  for (const x of X2) {
    const fl = S.fl(x), hd = S.hd(x);
    seam([[-.7, .76], [-.74, .6], [-.74, .3], [-.68, .245], [.56, .245], [.68, .33], [.72, .6], [.7, .85]], .009, fl); seam([[.7, .86], [.665, 1.09]], .009, (z, y) => side(z, y, x, .012)); // Flügeltür bis ins Dach
    lines.push(...[[.66, .67]].flatMap(([a, b]) => range(0, 1, 6).slice(1).map((k, i) => { const u0 = lerp(.98, .36, i / 6), u1 = lerp(.98, .36, k), t = 3.35; return [roof(t, x * u0, .008), roof(t, x * u1, .008), roof(t + .03, x * u1, .008), roof(t + .03, x * u0, .008)]; }))); { const u = .36; lines.push([roof(1.2, x * u, .008), roof(1.2, x * (u - .02), .008), roof(3.38, x * (u - .02), .008), roof(3.38, x * u, .008)]); }
    for (const [a, b] of [[-1.92, ZF - ARCH - .015], [ZF + ARCH + .015, ZR - ARCH - .015], [ZR + ARCH + .015, 1.9]]) { quad(x, a, b, .492, .525, gloss, .012); quad(x, a, b, .506, .511, steel2, .015); } // Zierleiste
    seam([[-.84, .4], [-.76, .4]], .007, fl); quad(x, -1.8, -1.66, .43, .47, basic(0xe2701c), .012); quad(x, 1.72, 1.86, .6, .635, basic(0x8c141d), .012);
    seam([[-.95, .8], [-1.4, .8], [-1.85, .78], [-1.95, .7], [-1.96, 0]], .008, hd); seam([[-1.0, .42], [-1.9, .36]], .007, hd); seam([[-.86, .1], [-.85, .7]], .02, (z, u) => { const p = hd(z - .1 * (1 - u * u), u); return [p[0], p[1] + .006, p[2]]; });
    for (const s of [.12, .3]) seam([[-1.1, s], [-1.1, s + .13]], .03, hd);
    { const p = flank(.32, .735, x, .008); body.add(patch([[[p[0], .72, .22], [p[0], .72, .4], [p[0], .75, .4], [p[0], .75, .22]]], gloss)); } // Türgriff
  }
  { const f = (u, v) => roof(v, u, .018), W = (p, q, w) => lines.push([f(p[0] - w, p[1]), f(q[0] - w * .6, q[1]), f(q[0] + w * .6, q[1]), f(p[0] + w, p[1])]); W([.05, .06], [-.5, .5], .018); W([-.45, .1], [-.75, .62], .014); } // Wischer
  finish();
  { const p = back(-.52, .47, .03); put(label('DELOREAN', .5, .095, '#c8cfdd', null, '900 46px "Arial Black",Arial,sans-serif'), p[0], p[1], p[2] + .012, Math.sin(-.06)); const q = new THREE.Mesh(new THREE.PlaneGeometry(.34, .15), code()); put(q, 0, .735, back(0, .735, .03)[2], 0); }
  { const p = front(0, .5, .03); put(label('88', .13, .06, '#c8cfdd', null, '900 100px "Arial Black",Arial,sans-serif'), 0, .5, p[2], Math.PI); }
  merge(body);

  // Räder: st lenkt, arm klappt, sp dreht. Aus der Nabe strahlt beim Schweben Licht nach unten
  const wheels = [], arms = [], soft = softTex(), jet = jetTex(), light = new THREE.Group(); root.add(light);
  for (const z of [ZF, ZR]) for (const x of X2) {
    const st = new THREE.Group(), arm = new THREE.Group(), sp = new THREE.Group(), px = x * .785; st.position.set(px, RY, z); st.add(arm); arm.add(sp); add(sp, wheel(x, { R: RY, W: .108, n: 14, b: .012, face: 0xb7bfcf, edge: 0x4a5164, lip: 0xc3cbd9, hub: 0x3a4152 }), .009, false, .5); body.add(st); wheels.push({ st, sp, front: z < 0 });
    const hub = patch([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const P = (k) => [x * .125, Math.sin(k * .7854) * .15, Math.cos(k * .7854) * .15]; return [P(i), P(i + 1), [x * .125, 0, 0], [x * .125, 0, 0]]; }), core); arm.add(hub);
    const disc = (r, k, m) => arm.add(patch(range(0, 1, 16).slice(1).map((_, i) => { const P = (j) => [-x * k, Math.sin(j * .3927) * r, Math.cos(j * .3927) * r]; return [P(i), P(i + 1), [-x * k, 0, 0], [-x * k, 0, 0]]; }), m)); disc(.2, .101, steel2); disc(.16, .104, rib); disc(.07, .107, steel2); // Innenseite, von oben zu sehen
    const cone = patch(range(0, 9, 10).slice(0, 10).map((_, i) => { const P = (k, r, y) => [Math.cos(k * .62832) * r, y, Math.sin(k * .62832) * r]; return [P(i, .3, -LIFT - .14), P(i + 1, .3, -LIFT - .14), P(i + 1, .15, -.09), P(i, .15, -.09)]; }), jet), spot = patch([[[-.62, 0, -.62], [.62, 0, -.62], [.62, 0, .62], [-.62, 0, .62]]], soft); spot.position.set(x * .72, .035, z); light.add(spot); st.add(cone); arms.push({ arm, hub, cone, x });
  }
  const lamps = X2.map((x) => new THREE.Vector3(x * .74, .73, 2.08));
  const pop = (k) => { const e = ss(0, 1, k); body.position.y = LIFT * e; light.visible = k > .02; soft.opacity = jet.opacity = e; for (const a of arms) { a.arm.rotation.z = -a.x * 1.5708 * ss(0, .75, k); a.arm.position.set(-a.x * .07 * e, -.13 * e, 0); a.hub.visible = a.cone.visible = k > .3; } root.userData.air = k; }; pop(0);
  const fly = (h) => { light.visible = light.visible && h < 4.5; light.position.y = -h; light.scale.set(1 + h * .22, 1, 1 + h * .22);  for (const a of arms) a.cone.scale.y = 1 + 2.2 * Math.min(1, h); }; // die Lichtkreise bleiben am Boden, ganz hoch oben gibt es keine mehr, dafür längere Strahlen
  return { root, body, wheels, tails: [tail], R: RY, flux: true, pipes: [[-.62, .335, 2.2, 1.2], [.62, .335, 2.2, 1.2]], lamps, brake(on) { tail.map = on ? hot.map : dim.map; }, pop, fly };
}
