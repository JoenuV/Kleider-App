import * as THREE from 'three';
import { Mesh, add, label, lerp, smooth, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// Oni im Detail: kantiges 80er-Turbo-Coupé in Weiss mit Haubenhutze
const WHITE = 0xeef0f6, TRIM = 0x10121a, INNER = 0x0a0c12;
const ZF = -1.25, ZR = 1.18, RY = .312, ARCH = .352;
const SHAPE = { col: WHITE, ZF, ZR, RY, ARCH, hump: .006, drop: .02,
  outline: [[0, -2.13], [.36, -2.108], [.6, -2.06], [.735, -1.955], [.79, -1.78], [.822, -1.5], [.845, -1.25], [.84, -.85], [.826, -.4], [.826, .1], [.836, .6], [.852, 1.18], [.847, 1.5], [.828, 1.8], [.78, 1.99], [.62, 2.105], [.35, 2.145], [0, 2.155]],
  shoulder: [[-2.13, .585], [-1.95, .615], [-1.7, .665], [-1.5, .705], [-1.25, .742], [-.85, .792], [-.4, .828], [.1, .848], [.6, .866], [1.18, .888], [1.6, .892], [1.95, .884], [2.155, .872]],
  middle: [[-2.13, .59], [-1.95, .63], [-1.5, .73], [-.9, .815], [-.72, .84], [0, .86], [1.2, .91], [1.7, .925], [1.95, .905], [2.155, .875]],
  sill: [[-2.13, .2], [-1.6, .185], [-.9, .17], [.8, .17], [1.6, .2], [2.155, .235]],
  inset: [[0, .05], [.12, .018], [.3, .002], [.55, 0], [.75, .012], [.88, .034], [.95, .058], [1, .095]],
  tuck: [[-2.13, 1.3], [-1.7, 1], [1.8, 1], [2.155, .5]],
  cabin: [[-.72, .842, .7, .02, -.17], [-.02, 1.168, .59, .045, -.09], [.22, 1.216, .562, .05, 0], [.55, 1.22, .556, .052, 0], [.86, 1.188, .562, .055, .02], [1.22, 1.07, .59, .058, .05], [1.68, .908, .64, .03, .06]] };

const hatch = () => paint(512, 384, (x, w, h) => { base(x, w, h, '#1c2744', '#090c16'); x.fillStyle = '#070910'; for (const cx of [158, 354]) { x.fillStyle = '#2b1218'; x.beginPath(); x.roundRect(cx - 34, 54, 68, 48, 14); x.fill(); x.beginPath(); x.roundRect(cx - 60, 92, 120, 170, 26); x.fill(); } x.fillStyle = '#070910'; x.fillRect(0, 220, w, 200);
  x.strokeStyle = 'rgba(110,134,186,.3)'; x.lineWidth = 2; for (let y = 120; y < 376; y += 20) { x.beginPath(); x.moveTo(18, y); x.lineTo(w - 18, y); x.stroke(); } poly(x, 'rgba(150,178,232,.3)', [60, 0], [130, 0], [40, 384], [0, 384], [0, 230]); poly(x, 'rgba(150,178,232,.16)', [152, 0], [168, 0], [82, 384], [62, 384]); });
const screen = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#33456d', '#10172a'); for (const cx of [140, 372]) { x.fillStyle = '#1d0f16'; x.beginPath(); x.roundRect(cx - 52, 84, 104, 180, 26); x.fill(); } x.beginPath(); x.ellipse(140, 226, 60, 34, 0, 0, 7); x.lineWidth = 9; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 0, w, 30); poly(x, 'rgba(160,188,240,.36)', [350, 30], [424, 30], [316, 256], [226, 256]); poly(x, 'rgba(160,188,240,.2)', [450, 30], [470, 30], [366, 256], [344, 256]); });
const door = (driver) => paint(384, 192, (x, w, h) => { base(x, w, h, '#26355a', '#0d1322'); x.fillStyle = '#2b1218'; x.beginPath(); x.roundRect(268, 46, 72, 150, 20); x.fill();
  if (driver) { x.fillStyle = '#b9bdc9'; x.beginPath(); x.ellipse(236, 74, 27, 32, 0, 0, 7); x.fill(); x.fillStyle = '#c99d82'; x.beginPath(); x.ellipse(224, 84, 15, 21, 0, 0, 7); x.fill(); x.fillStyle = '#22252f'; x.beginPath(); x.roundRect(196, 108, 90, 90, 24); x.fill(); x.strokeStyle = '#c99d82'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(200, 138); x.lineTo(146, 130); x.stroke(); }
  x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(136, 144, 11, 36, .25, 0, 7); x.stroke(); poly(x, 'rgba(160,188,240,.28)', [240, 0], [294, 0], [186, 192], [112, 192]); });
// Rückleuchte: Rippenglas in Rot, aussen Orange, unten das Rückfahrlicht
const lampTex = (on) => paint(256, 128, (x, w, h) => { x.fillStyle = '#16060a'; x.fillRect(0, 0, w, h); const r = on ? '#ff2b2b' : '#b01c24', d = on ? '#c21a22' : '#7a121b';
  x.fillStyle = d; x.fillRect(4, 6, 186, 116); x.fillStyle = r; x.fillRect(4, 6, 186, 52); x.fillStyle = on ? '#fff0b0' : '#ff9a4a'; x.fillRect(22, 18, 64, 26); x.fillRect(104, 18, 64, 26); x.fillStyle = '#c9d2e4'; x.fillRect(22, 74, 58, 34); x.fillStyle = r; x.fillRect(100, 74, 80, 34);
  x.fillStyle = '#e2701c'; x.fillRect(196, 6, 56, 116); x.fillStyle = '#f39a3c'; x.fillRect(204, 18, 40, 26); x.fillStyle = 'rgba(12,5,9,.62)'; for (const y of [30, 60, 90]) x.fillRect(0, y, w, 5); x.fillRect(190, 0, 6, h); x.fillRect(92, 0, 5, h); poly(x, 'rgba(255,220,220,.2)', [0, 6], [256, 6], [256, 14], [0, 16]); });

export function buildOni() {
  const S = shell(SHAPE), { root, body, lines, LEN, skin, flank, dz, roof, side, pane, strip, seam, curveOf, glass, grow, slab, mirror, pipe, put, back, front, finish, rub } = S;
  const gloss = basic(TRIM), inner = basic(INNER), amber = basic(0xe2701c), smoke = basic(0x59647e), clear = basic(0xaab6d0), chrome = basic(0x9aa3b8), deep = basic(0x8a1620), beam = basic(0xfff3b0);
  pane(.05, .985, .95, .05, rub, .005, false); pane(.1, .95, .915, .06, screen(), .009, false);
  pane(3.98, 5.95, .97, .1, rub, .005, true); pane(4.08, 5.87, .93, .11, hatch(), .009, true);
  const DOOR = [[-.47, .885], [-.3, .968], [-.1, 1.07], [.06, 1.13], [.16, 1.15], [.52, 1.158], [.57, 1.14], [.665, .905], [.65, .885]], dc = [.16, 1.0], db = [-.47, .885, 1.14, .275];
  const REAR = [[.985, 1.12], [1.2, 1.045], [1.42, .965], [1.58, .922], [1.4, .918], [1.24, .922], [1.12, .955]], rc = [1.2, .98];
  for (const x of X2) { glass(grow(DOOR, dc, .032, .024), dc, x, .005, rub, db); glass(DOOR, dc, x, .009, door(x > 0), db); glass(grow(REAR, rc, .03, .016), rc, x, .005, rub, db); glass(REAR, rc, x, .009, basic(0x18213a), db); }

  const box = (back_, x, a, b, y0, y1, off, mat, uv) => strip(back_, x * a, x * b, typeof y0 === 'function' ? y0 : () => y0, typeof y1 === 'function' ? y1 : () => y1, off, mat, 10, uv);
  // Heck: Leuchten, schwarzes Mittelfeld mit Kennzeichen, Rillen der Stossstange
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(), a0 = .235, a1 = .865;
  strip(true, -.885, .885, (s) => .598 + .012 * ss(.8, .885, Math.abs(s)), (s) => .772 - .012 * ss(.8, .885, Math.abs(s)), .006, gloss, 50);
  for (const x of X2) { box(true, x, a0, a1, .608, .762, .01, tail, (s, f) => [(Math.abs(s) - a0) / (a1 - a0), f]); }
  strip(true, -.62, .62, () => .238, (s) => .275 - .03 * ss(.45, .62, Math.abs(s)), .006, inner, 20);
  strip(true, -.075, .075, () => .826, () => .843, .008, deep, 4); // drittes Bremslicht
  // Front: Leuchten, Blinker, Nebellampen, Einlass
  for (const x of X2) {
    box(false, x, .39, .69, (s) => .488, (s) => .545 - .008 * Math.abs(s), .006, gloss); box(false, x, .405, .545, .496, .534, .01, smoke); box(false, x, .552, .675, .496, .533, .01, clear);
    box(false, x, .43, .69, .404, .444, .007, amber); box(false, x, .44, .7, (s) => .265 + .03 * ss(.6, .7, Math.abs(s)), (s) => .335, .006, inner); box(false, x, .52, .67, .282, .326, .01, clear);
  }
  strip(false, -.37, .37, (s) => .238 + .05 * ss(.25, .37, Math.abs(s)), () => .33, .006, inner, 16); for (const y of [.262, .288, .312]) strip(false, -.31, .31, () => y, () => y + .006, .009, basic(0x39405a), 10);

  // Anbauteile
  const d = new Mesh(), lip = new Mesh();
  { const Q = range(-1.1, 1.1, 26), P = (off, y) => Q.map((s) => { const p = front(s, .24, off); return [p[0], y + .035 * ss(.7, 1.1, Math.abs(s)), p[2]]; }); slab(lip, P(-.1, .148), P(.045, .14), .062, WHITE); }
  for (const x of X2) { const Z = range(ZF + ARCH + .02, ZR - ARCH - .01, 10); slab(lip, Z.map((z) => flank(z, .24, x, -.08).map((v, k) => (k === 1 ? .145 : v))), Z.map((z) => flank(z, .24, x, .03).map((v, k) => (k === 1 ? .14 : v))), .085, WHITE); }
  add(body, lip, .011, false, .5);
  { // Spoiler auf der Heckklappe, leicht geschwungen, auf kleinen Füssen
    const Q = range(-1, 1, 22), f = (z, h) => Q.map((u) => [u * .735, .99 + h - .03 * Math.abs(u) ** 4, z - .1 * Math.abs(u) ** 3]); slab(d, f(1.8, 0), f(2.03, .035), .024, WHITE); for (const x of [-.52, -.18, .18, .52]) d.box(.045, .1, .09, x, .945, 1.87, WHITE); }
  { // Lufthutze: Öffnung nach vorn
    const c = -.17, w = .2, z0 = -1.2, z1 = -.8, y = (z) => dz(z, 0)[1] - .006, H = .062, P = (s, z, h, k = 1) => [c + s * w * k, y(z) + h, z], o = [c, y(-1), -1];
    d.quad(P(-1, z0, H), P(1, z0, H), P(1.02, z1, .008), P(-1.02, z1, .008), WHITE, o); for (const s of X2) { d.tri(P(s, z0, H), P(s * 1.02, z1, .008), P(s * 1.25, z1 + .02, 0), WHITE, o); d.quad(P(s, z0, H), P(s * 1.25, z0 + .02, 0), P(s * 1.25, z1 + .02, 0), P(s * 1.25, z1 + .02, 0), WHITE, o); d.tri(P(s, z0, H), P(s * 1.25, z0 + .02, 0), P(s, z0, 0), WHITE, o); }
    d.quad(P(-1, z0, 0), P(1, z0, 0), P(1, z0, H), P(-1, z0, H), WHITE, o); body.add(patch([[P(-.92, z0 - .004, .014), P(.92, z0 - .004, .014), P(.92, z0 - .004, H - .012), P(-.92, z0 - .004, H - .012)]], inner)); }
  for (const x of X2) mirror(d, x, [x * .895, .935, -.42], [.112, .062, .1, .045], [x * .735, .885, -.44], .62);
  add(body, d, .012, false, .6);
  const ex = new Mesh(); for (const cx of [-.5, -.39]) pipe(ex, cx, .215, [[.036, 1.7], [.038, 2.1], [.046, 2.12], [.046, 2.23], [.038, 2.232], [.034, 2.12]], 3, 2.16); add(body, ex, .009, false, .8);

  // Klappscheinwerfer
  const pods = X2.map((x) => { const g = new THREE.Group(), q = new Mesh(), h = dz(-1.6, .66); g.position.set(x * .53, h[1] - .012, -1.6); const w = .165, L = .3, H = .118, P = (s, y, z) => [s * w, y, z], o = [0, .03, -.15];
    q.quad(P(-1, 0, 0), P(1, 0, 0), P(1, H, -L), P(-1, H, -L), WHITE, o); q.quad(P(-1, -.05, -L), P(1, -.05, -L), P(1, H, -L), P(-1, H, -L), TRIM, o); for (const s of X2) q.tri(P(s, -.05, -L), P(s, H, -L), P(s, 0, 0), TRIM, o); add(g, q, .012, true);
    const e = (a, b, k, m) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(a, b), m); r.rotation.y = Math.PI; r.position.set(0, .05, -L - k); g.add(r); }; e(.27, .1, .004, chrome); e(.235, .074, .007, beam); body.add(g); return g; });

  // Fugen und kleine Teile
  for (const x of X2) {
    const fl = S.fl(x), hd = S.hd(x);
    seam([[-.55, .82], [-.575, .6], [-.575, .3], [-.55, .235], [.5, .235], [.6, .32], [.72, .6], [.725, .72], [.68, .86]], .009, fl); // Tür
    for (const [y, w] of [[.515, .006], [.485, .011], [.455, .006]]) { seam([[ZF + ARCH + .03, y], [ZR - ARCH - .04, y]], w, fl); seam([[ZR + ARCH + .03, y], [1.9, y]], w * .8, fl); if (y > .47) seam([[-1.9, y - .012], [ZF - ARCH - .02, y - .012]], w * .8, fl); }
    seam([[.52, .775], [.64, .775], [.64, .725], [.52, .725], [.52, .775]], .007, fl); seam([[.535, .757], [.625, .757]], .018, fl); // Griffmulde
    seam([[-1.86, .46], [-1.7, .46]], .001, fl); body.add(patch([[flank(-1.86, .425, x, .008), flank(-1.68, .425, x, .008), flank(-1.68, .462, x, .008), flank(-1.86, .462, x, .008)]], amber), patch([[flank(1.72, .4, x, .008), flank(1.84, .4, x, .008), flank(1.84, .435, x, .008), flank(1.72, .435, x, .008)]], deep));
    seam([[-.74, .93], [-1.2, .915], [-1.58, .9]], .008, hd); seam([[-1.58, .92], [-1.58, .46], [-1.9, .43]], .009, hd); seam([[-1.58, .92], [-1.88, .9]], .009, hd); // Haube, Deckel
    seam([[-.8, .1], [-.8, .62]], .02, (z, u) => { const p = hd(z + .05 * u, u); return [p[0], p[1] + .01, p[2]]; }); seam([[-.94, .28], [-.925, .28]], .018, hd);
    if (x > 0) seam([[1.4, .81], [1.56, .81], [1.56, .68], [1.4, .68], [1.4, .81]], .007, fl); // Tankdeckel
    seam([[.76, .9], [.9, 1.15]], .006, (z, y) => side(z, y, x, .006));
  }
  seam([[-.86, 0], [.86, 0]], .012, (u, k) => { const p = dz(-1.9 + k, u); return [p[0], p[1] + .01, p[2]]; });
  for (const [y, w] of [[.515, .006], [.485, .011], [.455, .006], [.345, .007]]) seam([[-1.0, 0], [1.0, 0]], w, (s, k) => back(s, y + k, .005));
  for (const [y, w] of [[.473, .009]]) seam([[-1.02, 0], [1.02, 0]], w, (s, k) => front(s, y + k, .005));
  { const f = (u, v) => roof(v, u, .017); for (const [p, q, w] of [[[.12, 5.85], [-.36, 5.2], .018], [[-.16, 5.5], [-.6, 4.75], .03]]) lines.push([f(p[0] - w, p[1]), f(q[0] - w * .6, q[1]), f(q[0] + w * .6, q[1]), f(p[0] + w, p[1])]); }
  finish();

  // Schriften
  const plate = () => label('峠 13-T', .33, .15, '#1d3a2c', '#eceadb', 'bold 74px sans-serif');
  { const p = back(0, .685, .02); put(plate(), 0, .685, p[2], 0); const q = front(0, .395, .025); put(plate(), 0, .395, q[2] - .004, Math.PI); }
  for (const [t, s, w] of [['ONI', -.62, .1], ['TURBO', .6, .18]]) { const p = back(s, .806, .014); put(label(t, w, .042, '#10121a', null, 'italic 900 66px Arial,sans-serif'), p[0], p[1], p[2], Math.sign(s) * .2, -.3); }
  for (const x of X2) { const p = flank(.08, .67, x, .012); put(label('鬼', .25, .25, '#c81f2c', null, '900 224px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'), p[0], p[1], p[2], (x * Math.PI) / 2, -.08); }
  merge(body);

  const wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * (z < 0 ? .735 : .742), RY, z); st.add(sp); add(sp, wheel(x, { R: RY, W: .102, n: 5, b: .03, face: 0xb8976c, edge: 0x5e4a34, lip: 0xcfd4e0, hub: 0x14161e }), .009, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, tails: [tail], pipes: [[-.5, .215, 2.23, .8], [-.39, .215, 2.23, .8]], lamps: X2.map((x) => new THREE.Vector3(x * .53, .685, 2.12)), brake(on) { tail.map = on ? hot.map : dim.map; }, pop(k) { for (const g of pods) { g.rotation.x = lerp(-.62, 0, k); g.visible = k > .02; } } };
}
