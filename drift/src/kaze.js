import * as THREE from 'three';
import { Mesh, add, label, lerp, smooth, patch, basic, paint, poly, base, wheel, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
// Kaze im Detail: runder 90er-Sportwagen in Gelb
const YEL = 0xf5bd18, DARK = 0x10121a, INNER = 0x0a0c12;
const ZF = -1.26, ZR = 1.17, RY = .315, ARCH = .347;
const SHAPE = { col: YEL, ZF, ZR, RY, ARCH, hump: .022,
  outline: [[0, -2.13], [.3, -2.112], [.53, -2.035], [.69, -1.91], [.795, -1.73], [.85, -1.5], [.872, -1.25], [.858, -.85], [.838, -.4], [.838, .1], [.858, .6], [.888, 1.15], [.884, 1.5], [.85, 1.78], [.765, 1.97], [.59, 2.075], [.31, 2.12], [0, 2.132]],
  shoulder: [[-2.13, .52], [-2.0, .55], [-1.8, .605], [-1.5, .68], [-1.25, .715], [-.85, .735], [-.4, .765], [.1, .8], [.6, .84], [1.15, .872], [1.5, .872], [1.8, .85], [2.0, .825], [2.132, .81]],
  middle: [[-2.13, .52], [-1.9, .59], [-1.5, .678], [-1, .755], [-.75, .79], [0, .81], [1, .89], [1.6, .895], [1.9, .865], [2.132, .81]],
  sill: [[-2.13, .185], [-1.7, .17], [-.9, .16], [.8, .16], [1.7, .19], [2, .235], [2.132, .24]],
  inset: [[0, .06], [.12, .024], [.3, .004], [.5, 0], [.68, .012], [.82, .042], [.92, .08], [1, .14]],
  tuck: [[-2.13, 1.35], [-1.6, 1], [1.8, 1], [2.05, .62], [2.132, .6]],
  cabin: [[-.68, .772, .69, .02, -.2], [-.12, 1.085, .575, .045, -.09], [.12, 1.142, .545, .052, 0], [.42, 1.145, .54, .055, 0], [.72, 1.1, .55, .062, .02], [1.12, .985, .58, .062, .06], [1.56, .868, .62, .03, .08]] }; // Dachkante [z, y, halbe Breite, Wölbung, Bogen]

const hatch = () => paint(512, 384, (x, w, h) => { base(x, w, h, '#1a2440', '#080b14'); x.fillStyle = '#070910'; for (const cx of [165, 347]) { x.beginPath(); x.roundRect(cx - 36, 56, 72, 54, 18); x.fill(); x.beginPath(); x.roundRect(cx - 60, 96, 120, 150, 30); x.fill(); } x.fillRect(0, 214, w, 200);
  poly(x, 'rgba(150,178,232,.34)', [330, 0], [420, 0], [512, 170], [512, 300]); poly(x, 'rgba(150,178,232,.18)', [286, 0], [304, 0], [500, 384], [470, 384]); x.strokeStyle = 'rgba(96,120,170,.28)'; x.lineWidth = 2; for (let y = 130; y < 370; y += 26) { x.beginPath(); x.moveTo(20, y); x.lineTo(w - 20, y); x.stroke(); } });
const screen = () => paint(512, 256, (x, w, h) => { base(x, w, h, '#33456d', '#10172a'); x.fillStyle = '#0a0e18'; for (const cx of [140, 372]) { x.beginPath(); x.roundRect(cx - 52, 80, 104, 180, 34); x.fill(); } x.beginPath(); x.ellipse(140, 226, 60, 34, 0, 0, 7); x.lineWidth = 9; x.strokeStyle = '#05070c'; x.stroke(); x.fillStyle = '#0a0d16'; x.fillRect(0, 0, w, 44); poly(x, 'rgba(160,188,240,.36)', [330, 44], [392, 44], [290, 256], [206, 256]); poly(x, 'rgba(160,188,240,.2)', [420, 44], [438, 44], [336, 256], [316, 256]); });
const window_ = (driver) => paint(384, 192, (x, w, h) => { base(x, w, h, '#26355a', '#0d1322'); x.fillStyle = '#070a12'; x.beginPath(); x.roundRect(226, 54, 66, 150, 24); x.fill();
  if (driver) { x.fillStyle = '#1d1a22'; x.beginPath(); x.ellipse(200, 82, 25, 31, 0, 0, 7); x.fill(); x.fillStyle = '#c99d82'; x.beginPath(); x.ellipse(188, 91, 14, 20, 0, 0, 7); x.fill(); x.fillStyle = '#8d3038'; x.beginPath(); x.roundRect(160, 114, 86, 90, 24); x.fill(); x.strokeStyle = '#c99d82'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(166, 146); x.lineTo(112, 140); x.stroke(); }
  x.strokeStyle = '#05070c'; x.lineWidth = 8; x.beginPath(); x.ellipse(104, 152, 10, 32, .25, 0, 7); x.stroke(); poly(x, 'rgba(160,188,240,.28)', [214, 0], [262, 0], [150, 192], [84, 192]); x.fillStyle = '#080a10'; x.fillRect(292, 0, 13, h); });
const lampTex = (on) => paint(384, 108, (x, w, h) => { // Rauchglas: innen zwei leuchtende Rundlampen, aussen eine dunklere
  x.fillStyle = '#100c12'; x.fillRect(0, 0, w, h); const disc = (cx, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, 52, r, 0, 7); x.fill(); };
  disc(300, 41, '#2c1014'); disc(300, 34, on ? '#8a2a18' : '#5a1c14'); disc(300, 18, on ? '#b8431f' : '#7a2a18');
  for (const cx of [66, 176]) { disc(cx, 48, on ? '#8a1018' : '#4a0d14'); disc(cx, 42, on ? '#ff3a22' : '#d3241f'); disc(cx, 30, on ? '#ff9a3c' : '#f0522c'); disc(cx, 17, on ? '#fff3c4' : '#ffb060'); x.strokeStyle = on ? 'rgba(160,20,20,.55)' : 'rgba(110,10,16,.55)'; x.lineWidth = 3; for (const o of [-20, 0, 20]) { const q = Math.sqrt(40 * 40 - o * o); x.beginPath(); x.moveTo(cx - q, 52 + o); x.lineTo(cx + q, 52 + o); x.moveTo(cx + o, 52 - q); x.lineTo(cx + o, 52 + q); x.stroke(); } }
  poly(x, 'rgba(190,205,245,.16)', [0, 0], [w, 0], [w, 12], [0, 22]); });

export function buildKaze() {
  const S = shell(SHAPE), { root, body, lines, LEN, skin, flank, dz, roof, side, pane, strip, pill, seam, curveOf, oval, glass, grow, slab, mirror, pipe, put, back, finish, rub } = S;
  const gloss = basic(DARK), amber = basic(0xe2701c), clear = basic(0xc3cde2), chrome = basic(0x9aa3b8), deep = basic(0x6d0f18), beam = basic(0xfff3b0);
  pane(.06, .99, .95, .1, rub, .005, false); pane(.12, .95, .91, .12, screen(), .009, false);
  pane(3.86, 5.93, .95, .26, rub, .005, true); pane(3.95, 5.84, .91, .28, hatch(), .009, true);
  const WIN = [[-.47, .802], [-.32, .888], [-.14, .982], [.04, 1.046], [.22, 1.076], [.42, 1.072], [.6, 1.026], [.74, .955], [.81, .905], [.79, .876], [.6, .862], [.2, .832], [-.2, .81]];
  const wc = [.2, .94], box = [-.47, .8, 1.28, .28]; for (const x of X2) { glass(grow(WIN, wc, .038, .024), wc, x, .005, rub, box); glass(WIN, wc, x, .009, window_(x > 0), box); }

  // Heck: dünnes schwarzes Band, aussen die abgerundeten Leuchten
  const end = 1.03, rnd = (t) => 1 - Math.sqrt(1 - Math.min(1, Math.max(0, t)) ** 2), lo = (s) => { const a = Math.abs(s); return lerp(.76, .63, ss(.38, .5, a)) + .08 * rnd((a - .9) / (end - .9)); }, hi = (s) => .792 - .05 * ss(.84, end, Math.abs(s));
  strip(true, -end, end, lo, hi, .007, gloss, 84);
  const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(), a0 = .47, a1 = .95;
  for (const x of X2) strip(true, x * a0, x * a1, (s) => lo(s) + .012, (s) => Math.min(.772, hi(s) - .012), .011, tail, 16, (s, f, l, h) => [(Math.abs(s) - a0) / (a1 - a0), (lerp(l, h, f) - .64) / .134]);
  for (const x of X2) { // Rückstrahler: rot, innen das Rückfahrlicht
    const t0 = .43, t1 = .7, m = (s) => (Math.abs(s) - t0) / (t1 - t0), up = (g) => (s) => .512 - .008 * m(s) + g - .012 * rnd(1 - m(s) / .08), dn = (g) => (s) => .462 + .022 * m(s) ** 2 - g + .012 * rnd(1 - m(s) / .08);
    strip(true, x * t0, x * t1, dn(.006), up(.006), .006, gloss, 16); strip(true, x * (t0 + .01), x * (t1 - .012), dn(-.003), up(-.003), .01, basic(0xc01d24), 16); strip(true, x * (t0 + .018), x * (t0 + .1), dn(-.008), up(-.008), .013, basic(0x9a93a0), 6); }
  strip(true, -.88, .88, (s) => .238, (s) => .335 - .1 * ss(.64, .88, Math.abs(s)), .006, basic(INNER), 44); // Diffusor, aussen läuft die Schürze gelb nach unten
  for (const s of [-.36, -.18, 0, .18]) strip(true, s - .004, s + .004, () => .245, () => .318, .009, basic(0x2d3346), 1);
  strip(true, -.215, .215, () => .345, () => .56, .004, basic(0xb98a10), 10); strip(true, -.215, .215, () => .538, () => .56, .007, gloss, 10); for (const x of X2) strip(true, x * .205, x * .215, () => .352, () => .55, .007, gloss, 1); // Kennzeichenmulde
  strip(true, -.009, .009, () => .612, () => .63, .007, gloss, 2); // Schloss
  // Front: Lufteinlass, Bremsluft, Leuchten
  strip(false, -.36, .36, (s) => .2 + .06 * (s / .36) ** 4, (s) => .322 - .035 * (s / .36) ** 2, .006, basic(INNER), 16); strip(false, -.3, .3, () => .255, () => .262, .009, basic(0x39405a), 10);
  for (const x of X2) {
    const disc = (s0, y0, a, b, off, m) => { const q = [], P = (t, r) => skin(Math.abs(s0 + Math.cos(t) * a * r), y0 + Math.sin(t) * b * r, x, off); for (let i = 0; i < 24; i++) q.push([P((i / 24) * 6.2832, 1), P(((i + 1) / 24) * 6.2832, 1), P(0, 0), P(0, 0)]); body.add(patch(q, m)); };
    // Schmale Leuchte in der Stossstange, aussen der Blinker; darunter Bremsluft, im Einlass gelbe Nebellampen
    pill(false, x, .44, .74, .432, .5, .012, gloss, .22); pill(false, x, .455, .725, .441, .491, .016, basic(0x4a5063), .2); pill(false, x, .465, .6, .447, .485, .02, clear, .25);
    for (let i = 0; i < 5; i++) strip(false, x * (.615 + i * .021), x * (.622 + i * .021), () => .447, () => .485, .02, basic(0x232734), 1); pill(false, x, .775, .85, .448, .484, .012, amber, .3);
    strip(false, x * .5, x * .72, (s) => .262, (s) => .318 - .012 * ss(.6, .72, Math.abs(s)), .006, basic(INNER), 14);
    disc(.3, .262, .05, .046, .02, gloss); disc(.3, .262, .042, .039, .024, basic(0xd9b23a)); disc(.3, .266, .03, .028, .027, basic(0xffe98a));
  }

  // Anbauteile
  const d = new Mesh(), cf = new Mesh();
  { const S = range(-1.12, 1.12, 26), P = (off, y) => S.map((s) => { const p = skin(Math.abs(s), .2, Math.sign(s) || 1, off); return [p[0], y + .05 * ss(.75, 1.12, Math.abs(s)), p[2]]; }); slab(cf, P(-.12, .125), P(.085, .118), .024, 0x1b1f2a); } // Kohlefaserlippe
  for (const x of X2) { const Z = range(ZF + ARCH + .03, ZR - ARCH - .02, 10); slab(cf, Z.map((z) => flank(z, .2, x, -.1).map((v, k) => (k === 1 ? .118 : v))), Z.map((z) => flank(z, .2, x, .035).map((v, k) => (k === 1 ? .112 : v))), .03, 0x1b1f2a); } // Schweller
  add(body, cf, .008, false, .5);
  // Heckflügel: gerades Blatt zwischen zwei hochgezogenen Endplatten, die unten in die Abrisskante auslaufen
  { const sweep = (W, th, both = X2) => { const M = W.length - 1, f = [0, 1, 2, 3].map((k) => smooth(W.map((p, i) => [i, p[k]]))), N = range(0, M, M * 4); for (const x of both) for (let i = 0; i < N.length - 1; i++) { const sec = (n) => { const e = .05, tx = f[0](Math.min(M, n + e)) - f[0](Math.max(0, n - e)), ty = f[1](Math.min(M, n + e)) - f[1](Math.max(0, n - e)), l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, h = th(n), X = f[0](n), Y = f[1](n), a = f[2](n), b = f[3](n), P = (k, z) => [x * (X + nx * h * k), Y + ny * h * k, z]; return [P(0, a), P(1, lerp(a, b, .25)), P(.8, lerp(a, b, .7)), P(.2, b), P(-.4, lerp(a, b, .7)), P(-1, lerp(a, b, .25))]; }, A = sec(N[i]), B = sec(N[i + 1]), n2 = (N[i] + N[i + 1]) / 2, o = [x * f[0](n2), f[1](n2), (f[2](n2) + f[3](n2)) / 2]; for (let k = 0; k < 6; k++) d.quad(A[k], B[k], B[(k + 1) % 6], A[(k + 1) % 6], YEL, o); if (!i && M > 3) { d.quad(A[0], A[1], A[2], A[3], YEL, o); d.quad(A[0], A[3], A[4], A[5], YEL, o); } } };
    sweep([[0, 1.07, 1.87, 2.055], [.38, 1.071, 1.865, 2.055], [.76, 1.074, 1.86, 2.055]], () => .017);
    sweep([[.742, 1.152, 1.975, 2.01], [.752, 1.146, 1.93, 2.045], [.768, 1.11, 1.85, 2.075], [.778, 1.04, 1.76, 2.08], [.772, .965, 1.66, 2.065], [.735, .905, 1.56, 2.04], [.65, .876, 1.58, 2.03], [.5, .862, 1.72, 2.03], [.36, .83, 1.86, 2.025]], (n) => .013 + .017 * ss(0, 1.4, n) + .008 * ss(3, 5, n) - .014 * ss(6, 8, n));
    const S = range(-.78, .78, 20), L = (u, z, h) => { const p = dz(z, u); return [p[0], p[1] + h, p[2]]; }; for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], o = [0, .7, 1.95]; d.quad(L(a, 1.86, 0), L(b, 1.86, 0), L(b, 2.03, .038), L(a, 2.03, .038), YEL, o); d.quad(L(a, 2.03, .038), L(b, 2.03, .038), L(b, 2.045, .0), L(a, 2.045, .0), YEL, o); } } // Abrisskante
  // Spiegel
  for (const x of X2) mirror(d, x, [x * .9, .865, -.4], [.115, .062, .13, .07], [x * .74, .815, -.43]);
  add(body, d, .012, false, .7);
  const ex = new Mesh(); pipe(ex, .5, .235, [[.05, 1.7], [.052, 1.95], [.085, 2.02], [.09, 2.2], [.082, 2.205], [.076, 2.19], [.07, 2.05]], 4, 2.1); add(body, ex, .01, false, .8);

  // Klappscheinwerfer: im Stand versenkt, beim Losfahren oben
  const rr = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return new THREE.ShapeGeometry(s, 6); };
  const pods = X2.map((x) => { // klein und weit vorn: gelber Keildeckel, dunkle Wangen, darunter der rundlich-eckige Scheinwerfer
    const g = new THREE.Group(), q = new Mesh(), z0 = -1.56, h = dz(z0, .66); g.position.set(x * h[0], h[1] - .01, z0); const w = .118, L = .28, H = .088, P = (s, y, z) => [s * w, y, z], T = (f) => H * (1 - (1 - f) ** 1.5), o = [0, 0, -.16], F = [0, .2, .4, .6, .8, 1], W = (f) => lerp(.5, 1, ss(-.1, .75, f));
    for (let i = 0; i < F.length - 1; i++) { const a = F[i], b = F[i + 1], A = W(a), B = W(b), t = .014; q.quad(P(-A, T(a), -L * a), P(A, T(a), -L * a), P(B, T(b), -L * b), P(-B, T(b), -L * b), YEL, o); for (const s of X2) { q.quad(P(s * A, T(a) - t, -L * a), P(s * A, T(a), -L * a), P(s * B, T(b), -L * b), P(s * B, T(b) - t, -L * b), YEL, o); const lo = (f) => (f > .9 ? -.035 : -.13); q.quad(P(s * A * .97, lo(a), -L * a), P(s * A * .97, T(a) - t, -L * a), P(s * B * .97, T(b) - t, -L * b), P(s * B * .97, lo(b), -L * b), DARK, o); } }
    q.quad(P(-.97, -.035, -L), P(.97, -.035, -L), P(.97, H - .012, -L), P(-.97, H - .012, -L), DARK, o); q.quad(P(-.97, -.13, -L + .1), P(.97, -.13, -L + .1), P(.97, -.035, -L), P(-.97, -.035, -L), DARK, o);
    q.quad(P(-1, H, -L), P(1, H, -L), P(.98, H + .002, -L - .028), P(-.98, H + .002, -L - .028), YEL, o); q.quad(P(-.98, H + .002, -L - .028), P(.98, H + .002, -L - .028), P(.98, H - .012, -L - .024), P(-.98, H - .012, -L - .024), YEL, [0, .08, -.2]); add(g, q, .01, false, .5);
    for (const [a, b, r, k, m] of [[.196, .108, .03, .003, chrome], [.182, .096, .027, .006, basic(0xffffff)], [.12, .054, .022, .009, beam]]) { const e = new THREE.Mesh(rr(a, b, r), m); e.rotation.y = Math.PI; e.position.set(0, .017, -L - k); g.add(e); }
    body.add(g); return g; });

  // Fugen und kleine Teile
  for (const x of X2) {
    const fl = S.fl(x), hd = S.hd(x);
    seam(curveOf([[-.5, .752], [-.535, .66], [-.54, .5], [-.5, .34], [-.4, .25], [-.2, .215], [.3, .215], [.5, .27], [.6, .42], [.64, .6], [.66, .8]], 40), .009, fl); // Tür
    seam(curveOf([[-.36, .3], [-.05, .36], [.35, .44], [.6, .52]], 20), .006, fl); // Lichtkante
    seam(curveOf([[-.79, .55], [-.76, .46], [-.79, .34]], 10), .034, fl); // Kiemen hinter dem Rad
    seam([[-1.0, .6], [-.95, .605]], .03, fl); seam(oval(.72, .885, .035, .012), .008, (z, y) => side(z, y, x, .012));
    seam(curveOf([[-.74, .9], [-1.05, .83], [-1.35, .85], [-1.6, .93]], 20), .007, hd); seam(curveOf([[-1.53, .6], [-1.62, .47], [-1.86, .44], [-1.89, .6], [-1.86, .85], [-1.7, .86], [-1.56, .74], [-1.53, .6]], 40), .008, hd); // Haube, Scheinwerferdeckel
    seam([[-1.12, .54], [-1.12, .66]], .055, hd); seam([[-.8, .14], [-.79, .66]], .018, (z, u) => { const p = hd(z - .06 * (1 - u), u); return [p[0], p[1] + .008, p[2]]; });
    seam(curveOf([[-1.87, .44], [-1.9, .2], [-1.905, .001]], 12), .008, hd);
    { const q = []; const P = oval(1.72, .5, .06, .026); for (let i = 0; i < P.length - 1; i++) q.push([flank(...P[i], x, .007), flank(...P[i + 1], x, .007), flank(1.72, .5, x, .007), flank(1.72, .5, x, .007)]); body.add(patch(q, deep)); }
    if (x < 0) seam(oval(1.42, .72, .065, .055), .007, fl);
  }
  seam([[-1.0, 0], [1.0, 0]], .007, (u, k) => { const s = u * .95, p = skin(LEN - Math.abs(s), .598 + k, Math.sign(s) || 1, .005); return p; });
  { const a = [.1, 5.8], b = [-.42, 4.95], c = [-.66, 4.7], f = (u, v) => roof(v, u, .017); for (const [p, q, w] of [[a, b, .018], [[-.2, 5.35], c, .03]]) lines.push([f(p[0] - w, p[1]), f(q[0] - w * .6, q[1]), f(q[0] + w * .6, q[1]), f(p[0] + w, p[1])]); }
  finish();

  // Schriften
  const blk = '#10121a';
  { const p = back(0, .69, .014); put(label('風', .085, .085, '#f5bd18', blk, '900 190px sans-serif'), p[0], p[1], p[2], 0, -.12); const q = back(0, .45, .02); put(label('峠 13-B', .34, .16, '#f2f3f7', '#141822', 'bold 74px sans-serif'), 0, .445, q[2], 0); }
  { const p = skin(0, .402, 1, .02); put(label('峠 13-B', .33, .15, '#1d3a2c', '#eceadb', 'bold 74px sans-serif'), 0, .395, p[2], Math.PI); const q = skin(0, .492, 1, .012); put(label('風', .06, .06, '#f5bd18', blk, '900 190px sans-serif'), 0, .497, q[2] - .004, Math.PI, .5); }
  for (const x of X2) { const p = flank(.08, .63, x, .014); put(label('風', .24, .24, blk, null, '900 220px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'), p[0], p[1], p[2], (x * Math.PI) / 2, -.1); }
  merge(body);

  const wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x * (z < 0 ? .755 : .772), RY, z); st.add(sp); add(sp, wheel(x, { R: RY, W: .108, n: 6, b: .024, face: 0x9a7a55, edge: 0x4a3a2b, lip: 0xa98b66, hub: 0x23262f }), .009, false, .5); root.add(st); wheels.push({ st, sp, front: z < 0 }); }
  return { root, body, wheels, tails: [tail], pipes: [[.5, .235, 2.2, 1.15]], lamps: X2.map((x) => new THREE.Vector3(x * .53, .66, 2.08)), brake(on) { tail.map = on ? hot.map : dim.map; }, pop(k) { for (const g of pods) { g.rotation.x = lerp(-.66, 0, k); g.visible = k > .02; } } };
}
