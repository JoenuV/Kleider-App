import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// R32 im Detail: schwarzes Allrad-Coupé mit breiten Backen, Ladeluftkühler und vier runden Rückleuchten.
// Auf dem dunklen Lack wären Tuschefugen unsichtbar, darum sind sie hier heller als die Karosserie
const BLACK = 0x1a1b21, DEEP = 0x121318, TRIM = 0x0a0b11, INNER = 0x05060a, SEAM = 0x4c5263, SILVER = 0x99a2b6;
const ZF = -1.33, ZR = 1.24, RY = .322, ARCH = .362;
const SHAPE = { col: BLACK, seam: SEAM, lack: 1, ZF, ZR, RY, ARCH, hump: .01, drop: .02,
  outline: [[0, -2.17], [.42, -2.158], [.69, -2.112], [.808, -2.01], [.856, -1.84], [.884, -1.58], [.898, -1.33], [.886, -1.02], [.852, -.72], [.846, -.2], [.85, .3], [.866, .68], [.9, 1.0], [.91, 1.24], [.896, 1.56], [.862, 1.86], [.8, 2.06], [.64, 2.15], [.38, 2.18], [0, 2.19]],
  shoulder: [[-2.17, .69], [-2, .724], [-1.7, .768], [-1.33, .815], [-.85, .85], [-.4, .87], [.2, .888], [.7, .912], [1.24, .945], [1.7, .95], [2, .942], [2.19, .925]],
  middle: [[-2.17, .695], [-2, .745], [-1.5, .83], [-1, .884], [-.75, .9], [0, .91], [1.2, .965], [1.7, .985], [2, .975], [2.19, .932]],
  sill: [[-2.17, .185], [-1.65, .175], [-.9, .165], [.8, .165], [1.6, .195], [2.19, .23]],
  inset: [[0, .05], [.12, .02], [.3, .004], [.5, 0], [.66, .004], [.78, .016], [.9, .04], [1, .09]],
  tuck: [[-2.17, 1], [-1.7, 1], [1.8, 1], [2.19, .55]],
  cabin: [[-.76, .885, .7, .02, -.17], [-.07, 1.222, .585, .045, -.08], [.16, 1.272, .558, .05, 0], [.48, 1.28, .552, .052, 0], [.8, 1.246, .558, .052, .02], [1.12, 1.112, .59, .05, .05], [1.46, .958, .64, .03, .07]] };

const seats = (x, l, y, w, h) => { x.fillStyle = '#1c1f2b'; for (const cx of l) { x.beginPath(); x.roundRect(cx - w / 2, y, w, h, 26); x.fill(); } };
const screen = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#3a4d76', '#10172a'); seats(x, [140, 372], 82, 104, 184); x.beginPath(); x.ellipse(140, 226, 60, 34, 0, 0, 7); x.lineWidth = 9; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 0, w, 28); x.fillRect(228, 28, 56, 20); poly(x, 'rgba(160,188,240,.38)', [340, 28], [420, 28], [306, 256], [212, 256]); poly(x, 'rgba(160,188,240,.2)', [446, 28], [466, 28], [356, 256], [334, 256]); });
const rearGlass = () => paint(512, 320, (x, w, h) => { base(x, w, h, '#24304f', '#0c101c'); seats(x, [150, 362], 84, 124, 170); x.fillStyle = '#070910'; x.fillRect(0, 214, w, 160);
  x.strokeStyle = 'rgba(110,134,186,.3)'; x.lineWidth = 2; for (let y = 60; y < 306; y += 20) { x.beginPath(); x.moveTo(24, y); x.lineTo(w - 24, y); x.stroke(); } poly(x, 'rgba(150,178,232,.32)', [330, 0], [410, 0], [500, 320], [402, 320]); poly(x, 'rgba(150,178,232,.17)', [290, 0], [306, 0], [384, 320], [362, 320]); });
const door = (wheel) => paint(384, 176, (x, w, h) => { base(x, w, h, '#2c3c64', '#0d1322'); seats(x, [306], 40, 70, 160);
  if (wheel) { x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(146, 134, 11, 36, .25, 0, 7); x.stroke(); } // Rechtslenker: Lenkrad nur auf der rechten Seite
  poly(x, 'rgba(160,188,240,.28)', [252, 0], [308, 0], [204, 176], [128, 176]); });
// Schmale Scheinwerfer: aussen das Abblendlicht, innen das Fernlicht, ganz aussen klares Standlicht (u = 0 innen)
const headTex = () => paint(384, 80, (x, w, h) => { x.fillStyle = '#4a546c'; x.fillRect(0, 0, w, h); x.fillStyle = '#8894b0'; x.fillRect(5, 5, 300, 70); const c = (cx, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, 40, r, 0, 7); x.fill(); };
  for (const [cx, k] of [[74, .86], [212, 1]]) { c(cx, 36 * k, '#2b3246'); c(cx, 32 * k, '#d6def0'); c(cx, 24 * k, '#fff3b0'); c(cx, 13 * k, '#ffffff'); } x.fillStyle = '#2b3246'; x.fillRect(302, 0, 7, h); x.fillStyle = '#c2cce2'; x.fillRect(309, 5, 70, 70); x.fillStyle = 'rgba(40,50,76,.4)'; for (let i = 318; i < 384; i += 13) x.fillRect(i, 0, 3, h); poly(x, 'rgba(255,255,255,.32)', [0, 0], [384, 0], [384, 9], [0, 16]); });
// Zwei runde Rückleuchten je Seite in einem schwarzen Feld
const lampTex = (on) => paint(480, 197, (x, w, h) => { x.fillStyle = '#0b0c13'; x.fillRect(0, 0, w, h); const c = (cx, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, 98, r, 0, 7); x.fill(); };
  for (const [cx, k] of [[120, 1.04], [358, 1.12]]) { if (on) c(cx, 87 * k, 'rgba(255,40,40,.32)'); c(cx, 80 * k, '#4b536a'); c(cx, 75 * k, '#19070b'); c(cx, 70 * k, on ? '#ff2b2b' : '#c01f29'); c(cx, 47 * k, on ? '#8f1019' : '#5c0d15'); c(cx, 41 * k, on ? '#ff5a3c' : '#a81a24'); c(cx, 22 * k, on ? '#fff0cc' : '#e2473a');
    x.strokeStyle = 'rgba(12,5,9,.3)'; x.lineWidth = 3; for (let d = -60; d <= 60; d += 20) { const q = Math.sqrt(Math.max(0, (70 * k) ** 2 - d * d)); x.beginPath(); x.moveTo(cx - q, 98 + d); x.lineTo(cx + q, 98 + d); x.stroke(); } x.strokeStyle = 'rgba(255,225,225,.5)'; x.lineWidth = 6; x.beginPath(); x.arc(cx, 98, 58 * k, 3.6, 4.6); x.stroke(); } });
// Ladeluftkühler hinter dem grossen Einlass
const cooler = () => paint(512, 128, (x, w, h) => { base(x, w, h, '#3c4356', '#6d768c'); x.fillStyle = '#20242f'; for (let y = 8; y < h; y += 17) x.fillRect(0, y, w, 6); x.fillStyle = 'rgba(12,14,20,.4)'; for (let i = 0; i < w; i += 9) x.fillRect(i, 0, 3, h); x.fillStyle = '#8b94a8'; x.fillRect(0, 0, 46, h); x.fillRect(w - 46, 0, 46, h); base2(x, w, h); });
const base2 = (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(5,6,10,.75)'); g.addColorStop(.5, 'rgba(5,6,10,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); };

export function buildR32() {
  const S = shell(SHAPE), { root, body, flank, dz, roof, side, pane, strip, pill, seam, lines, glass, grow, slab, mirror, pipe, put, back, front, finish, rub } = S;
  const gloss = basic(TRIM), inner = basic(INNER), amber = basic(0xe2701c), chrome = basic(0x9aa3b8), deep = basic(0x8a1620), bars = basic(0x39405a), dark = basic(DEEP), clear = basic(0xaab6d0);
  pane(.05, .985, .95, .06, rub, .005, false); pane(.1, .95, .915, .07, screen(), .009, false);
  pane(4.02, 5.93, .95, .1, rub, .005, true); pane(4.12, 5.84, .91, .11, rearGlass(), .009, true);
  const DOOR = [[-.52, .912], [-.36, .995], [-.18, 1.09], [-.02, 1.168], [.1, 1.2], [.22, 1.212], [.56, 1.216], [.6, 1.2], [.63, .93]], dc = [.12, 1.03], db = [-.52, .912, 1.15, .31];
  const REAR = [[.69, .94], [.665, 1.2], [.74, 1.206], [.86, 1.17], [.98, 1.075], [1.09, .99], [1.07, .962]], rc = [.83, 1.06];
  for (const x of X2) { glass(grow(DOOR, dc, .032, .024), dc, x, .005, rub, db); glass(DOOR, dc, x, .009, door(x > 0), db); glass(grow(REAR, rc, .03, .022), rc, x, .005, rub, db); glass(REAR, rc, x, .009, basic(0x1a2540), db); }

  const box = (bk, x, a, b, y0, y1, off, mat, uv, n = 10) => strip(bk, x * a, x * b, typeof y0 === 'function' ? y0 : () => y0, typeof y1 === 'function' ? y1 : () => y1, off, mat, n, uv);
  // Front: schmale Leuchten, Grill mit zwei Stäben, riesiger Einlass mit Ladeluftkühler, Blinker in der Stossstange
  const h0 = .35, h1 = .95, hu = (s) => .655 + .014 * ss(.55, h1, Math.abs(s)), hl = (s) => .558 + .022 * ss(.5, h1, Math.abs(s)), head = headTex(); head.userData.head = true;
  for (const x of X2) { box(false, x, h0 - .012, h1 + .012, (s) => hl(s) - .011, (s) => hu(s) + .009, .012, gloss, undefined, 26); box(false, x, h0, h1, hl, hu, .017, head, (s, f) => [(Math.abs(s) - h0) / (h1 - h0), f], 26); }
  strip(false, -.33, .33, () => .564, () => .653, .01, gloss, 18); strip(false, -.31, .31, () => .571, () => .645, .013, inner, 18); for (const y of [.587, .617]) strip(false, -.31, .31, () => y, () => y + .01, .017, chrome, 10);
  const mu = (s) => .465 - .012 * ss(.4, .52, Math.abs(s)), ml = (s) => .222 + .05 * ss(.4, .52, Math.abs(s)); strip(false, -.535, .535, (s) => ml(s) - .008, (s) => mu(s) + .008, .006, basic(SEAM), 26); strip(false, -.525, .525, ml, mu, .008, inner, 26);
  strip(false, -.47, .47, () => .242, () => .442, .01, cooler(), 20, (s, f) => [(s + .47) / .94, f]); strip(false, -.53, .53, () => .345, () => .361, .014, basic(BLACK), 20); for (const s of [-.24, .24]) strip(false, s - .01, s + .01, ml, mu, .014, basic(BLACK), 1);
  for (const x of X2) { box(false, x, .6, .86, .412, .47, .007, gloss, undefined, 12); box(false, x, .61, .77, .419, .463, .011, amber); box(false, x, .775, .85, .419, .463, .011, clear); pill(false, x, .6, .85, .24, .335, .007, inner); }
  // Heck: Leuchtenfeld, Kennzeichenmulde in der Stossstange, Schürze
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(), a0 = .345, a1 = .9, t0 = .612, t1 = .84;
  strip(true, -.925, .925, (s) => t0 - .012 + .012 * ss(.84, .925, Math.abs(s)), (s) => t1 + .012 - .012 * ss(.84, .925, Math.abs(s)), .006, gloss, 50);
  for (const x of X2) { box(true, x, a0, a1, t0, t1, .011, tail, (s, f) => [(Math.abs(s) - a0) / (a1 - a0), f], 22); pill(true, x, .56, .82, .4, .435, .008, deep); }
  strip(true, -.325, .325, () => t0 + .004, () => t1 - .004, .01, dark, 14);
  strip(true, -.27, .27, () => .385, () => .575, .005, basic(SEAM), 14); strip(true, -.262, .262, () => .393, () => .567, .008, dark, 14);
  strip(true, -.8, .8, () => .232, (s) => .325 - .09 * ss(.6, .8, Math.abs(s)), .006, inner, 32); for (const s of [-.3, -.1, .1, .3]) strip(true, s - .004, s + .004, () => .242, () => .312, .009, bars, 1);

  // Anbauteile
  const d = new Mesh(), lip = new Mesh();
  { const Q = range(-1.14, 1.14, 26), P = (off, y) => Q.map((s) => { const p = front(s, .23, off); return [p[0], y + .035 * ss(.75, 1.14, Math.abs(s)), p[2]]; }); slab(lip, P(-.1, .132), P(.06, .124), .05, DEEP); }
  for (const x of X2) { const Z = range(ZF + ARCH + .02, ZR - ARCH - .01, 10); slab(lip, Z.map((z) => flank(z, .235, x, -.08).map((v, k) => (k === 1 ? .134 : v))), Z.map((z) => flank(z, .235, x, .035).map((v, k) => (k === 1 ? .128 : v))), .08, DEEP); }
  add(body, lip, .011, false, .5);
  { // Heckflügel: gerades Blatt, aussen in zwei Stützen auf den Kofferraumdeckel gezogen, darunter ein kleiner Bügel
    const Q = range(-1, 1, 22), f = (z, h) => Q.map((u) => [u * .765, 1.142 + h - .012 * Math.abs(u) ** 6, z - .06 * Math.abs(u) ** 3]); slab(d, f(1.8, 0), f(2.09, .034), .03, BLACK);
    for (const x of X2) { const A = [[1.68, .945], [2.05, .94], [2.045, 1.17], [1.8, 1.15]], X = (k) => A.map(([z, y]) => [x * (y > 1 ? k : k - .015), y, z]), p = X(.655), q = X(.755), o = [x * .7, 1.05, 1.9]; d.quad(...p, BLACK, o); d.quad(...q, BLACK, o); for (let i = 0; i < 4; i++) d.quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i], BLACK, o); }
    slab(d, range(-1, 1, 12).map((u) => [u * .66, .985 + .012 * (1 - u * u), 2.0]), range(-1, 1, 12).map((u) => [u * .66, 1.0 + .012 * (1 - u * u), 2.12]), .024, BLACK);
    body.add(patch([[[-.16, 1.187, 2.094], [.16, 1.187, 2.094], [.16, 1.2, 2.094], [-.16, 1.2, 2.094]]], deep)); }
  for (const x of X2) mirror(d, x, [x * .92, .965, -.45], [.112, .066, .105, .045], [x * .752, .905, -.48], .66, BLACK);
  add(body, d, .012, false, .6);
  const ex = new Mesh(); pipe(ex, -.52, .222, [[.045, 1.7], [.05, 1.98], [.076, 2.05], [.08, 2.27], [.072, 2.274], [.066, 2.12]], 3, 2.17); add(body, ex, .01, false, .8);

  // Fugen und kleine Teile
  const quad = (x, a, b, y0, y1, mat, off = .008) => { const n = 5, q = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (f, g) => flank(lerp(a, b, f), lerp(y0, y1, g), x, off); q.push([P(i / n, j / n), P((i + 1) / n, j / n), P((i + 1) / n, (j + 1) / n), P(i / n, (j + 1) / n)]); } body.add(patch(q, mat)); };
  for (const x of X2) {
    const fl = S.fl(x), hd = S.hd(x);
    seam([[-.62, .82], [-.65, .6], [-.65, .3], [-.61, .23], [.56, .23], [.64, .3], [.69, .5], [.69, .74], [.66, .9]], .009, fl); // Tür
    quad(x, .46, .62, .735, .768, gloss); quad(x, .472, .608, .746, .762, basic(SEAM), .012); // Griff
    seam([[ZF + ARCH + .02, .475], [ZR - ARCH - .03, .475]], .009, fl); seam([[ZR + ARCH + .03, .6], [2.02, .606]], .009, fl); seam([[-2.0, .546], [ZF - ARCH - .02, .555]], .009, fl);
    for (const z of [ZF, ZR]) seam(range(.12, Math.PI - .12, 22).map((a) => [z + Math.cos(a) * (ARCH + .034), RY + Math.sin(a) * (ARCH + .034)]), .007, fl); // Bördelkante der breiten Backen
    quad(x, -.89, -.82, .64, .67, amber); quad(x, -1.97, -1.86, .44, .475, amber); quad(x, 1.8, 1.92, .47, .5, deep);
    seam([[-.77, .93], [-1.25, .91], [-1.78, .88], [-1.98, .8]], .009, hd); // Haube
    seam([[-1.72, .42], [-1.2, .5], [-.86, .56]], .008, hd); // Sicken
    seam([[-.8, .08], [-.8, .62]], .02, (z, u) => { const p = hd(z + .05 * u, u); return [p[0], p[1] + .01, p[2]]; }); seam([[-.91, .3], [-.895, .3]], .02, hd);
    if (x > 0) seam([[1.36, .855], [1.52, .855], [1.52, .72], [1.36, .72], [1.36, .855]], .007, fl); // Tankdeckel
    seam([[1.55, .84], [1.95, .85], [2.12, .8]], .009, hd); seam([[.335, .84], [.34, .91]], .009, (s, y) => back(x * s, y, .006)); // Kofferraumdeckel
    { const q = []; for (let k = 0; k < 4; k++) { const s0 = .62 + k * .052, P = (s, y) => front(x * s, y, .009); q.push([P(s0, .505), P(s0 + .034, .505), P(s0 + .034, .522), P(s0, .522)]); } body.add(patch(q, inner)); }
  }
  seam([[-.88, 0], [.88, 0]], .01, (u, k) => { const p = dz(-1.99 + k - .06 * (1 - u * u), u); return [p[0], p[1] + .008, p[2]]; });
  { const q = [], P = (u, t) => { const p = dz(-2.075 + t * .03, u); return [p[0], p[1] + .009, p[2]]; }; for (const s of X2) for (let k = 0; k < 5; k++) q.push([P(s * (.06 + k * .1), 0), P(s * (.14 + k * .1), 0), P(s * (.14 + k * .1), 1), P(s * (.06 + k * .1), 1)]); body.add(patch(q, inner)); } // Schlitze vor der Haube
  seam([[-1.1, 0], [1.1, 0]], .01, (s, k) => back(s, .59 + k, .006)); seam([[-1.02, 0], [1.02, 0]], .01, (s, k) => front(s, .538 + .02 * ss(.5, 1, Math.abs(s)) + k, .006));
  { const f = (u, v) => roof(v, u, .017), [p, q, w] = [[.12, 5.8], [-.34, 5.25], .018]; body.add(patch([[f(p[0] - w, p[1]), f(q[0] - w * .6, q[1]), f(q[0] + w * .6, q[1]), f(p[0] + w, p[1])]], gloss)); } // Heckwischer
  finish();

  // Schriften
  const plate = () => label('峠 32-R', .33, .15, '#1d3a2c', '#eceadb', 'bold 74px sans-serif');
  { const p = back(0, .48, .022); put(plate(), 0, .48, p[2], 0); const q = front(0, .4, .03); put(plate(), 0, .4, q[2] - .004, Math.PI); }
  { const p = back(.2, .74, .018); put(label('R32', .17, .07, '#f2f4fa', null, 'italic 900 100px Arial,sans-serif'), .2, .74, p[2], .05); const g = front(.17, .608, .024); put(label('R', .06, .06, '#ff3b3b', null, 'italic 900 220px Arial,sans-serif'), .17, .608, g[2] - .004, Math.PI); }
  merge(body);

  const wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * (z < 0 ? .785 : .797), RY, z); st.add(sp); add(sp, wheel(x, { R: RY, W: .108, n: 5, b: .027, face: SILVER, edge: 0x4a5164, lip: 0xc6cddb, hub: 0x14161e }), .009, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, tails: [tail], pipes: [[-.52, .222, 2.27, 1.15]], eyes: [.55, .607, -2.14], lamps: X2.map((x) => new THREE.Vector3(x * .62, .727, 2.15)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}
