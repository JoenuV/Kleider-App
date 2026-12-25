import * as THREE from 'three';
import { Mesh, add, label, lerp, patch, basic, paint, poly, base, merge } from './carparts.js';
import { shell, range, ss, X2 } from './shell.js';
import { lathe, spike, rod, skull, tyre, mix, rnd, reseed } from './mad.js';
// MadDemon: breites amerikanisches Muscle-Coupé (Dodge Demon), für die Endzeit umgebaut. Vorne ist -z.
// Motor mit Kompressor durch die Haube, Rohre nach oben, Rammbügel mit Stacheln, Gitter vor den Scheiben, Geländereifen
const COAL = 0x33353f, DARK = 0x1c1e27, IRON = 0x6b6a70, RUST = 0x8a5230, SAND = 0x8f7d62, BONE = 0xe6dcc0, CHROME = 0xbcc4d4, RED = 0x9a231f, INNER = 0x0a0c12, TAU = Math.PI * 2;
const ZF = -1.52, ZR = 1.42, RY = .43, ARCH = .49;
const SHAPE = { col: COAL, ZF, ZR, RY, ARCH, hump: .02, drop: .03,
  outline: [[0, -2.42], [.5, -2.415], [.78, -2.385], [.89, -2.29], [.925, -2.08], [.955, -1.52], [.94, -1], [.905, -.5], [.905, .05], [.93, .7], [.975, 1.42], [.96, 1.85], [.92, 2.16], [.84, 2.33], [.5, 2.4], [0, 2.41]],
  shoulder: [[-2.42, .9], [-2.1, .945], [-1.52, .99], [-.9, 1.0], [0, 1.0], [.6, 1.03], [1.42, 1.115], [1.9, 1.12], [2.41, 1.09]],
  middle: [[-2.42, .91], [-2.1, .975], [-1.52, 1.045], [-.95, 1.075], [-.6, 1.08], [1.5, 1.13], [2.1, 1.15], [2.41, 1.1]],
  sill: [[-2.42, .5], [-1.9, .4], [-.95, .36], [.9, .36], [1.95, .42], [2.41, .5]],
  inset: [[0, .06], [.12, .02], [.3, .004], [.55, 0], [.7, .014], [.85, .032], [.95, .058], [1, .095]],
  tuck: [[-2.42, 1.1], [-1.9, 1], [1.8, 1], [2.41, .6]],
  cabin: [[-.74, 1.075, .74, .02, -.2], [-.04, 1.4, .63, .045, -.1], [.26, 1.465, .6, .05, 0], [.62, 1.475, .59, .052, 0], [.98, 1.435, .6, .052, .02], [1.36, 1.3, .65, .05, .05], [1.8, 1.14, .71, .03, .06]] };
const glass = () => paint(256, 128, (x, w, h) => { base(x, w, h, '#2c3a58', '#0a0e18'); poly(x, 'rgba(176,204,250,.3)', [150, 0], [205, 0], [90, 128], [24, 128]); });
// Rückleuchte: durchgehendes schwarzes Band mit zwei breiten roten Rahmen
const lampTex = (on) => paint(256, 64, (x, w, h) => { x.fillStyle = '#12060a'; x.fillRect(0, 0, w, h); x.fillStyle = on ? '#ff2b2b' : '#b01c24'; x.beginPath(); x.roundRect(6, 6, 244, 52, 22); x.fill(); x.fillStyle = on ? '#ff9a7a' : '#5a0f17'; x.beginPath(); x.roundRect(26, 20, 204, 24, 11); x.fill(); });

export function buildDemon() {
  reseed(5); const T = tyre(RY, .2);
  reseed(11); const S = shell(SHAPE), { root, body, lines, LEN, skin, flank, dz, roof, side, pane, strip, seam, glass: win, grow, mirror, put, back, front, finish, rub } = S;
  // Rost und blankes Blech: Flecken je Fläche, unten mehr
  body.traverse((o) => { const c = o.geometry?.attributes.color, p = o.geometry?.attributes.position; if (!c || !o.material.isShaderMaterial) return; const N = (a, b) => { const s = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return s - Math.floor(s); }, k = new THREE.Color(), R = new THREE.Color(RUST), G = new THREE.Color(SAND), B = new THREE.Color(DARK);
    for (let i = 0; i < c.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, n = N(Math.floor(z * 3.1 + x), Math.floor(y * 5 + Math.sign(x) * 9)), m = N(i, 3), low = ss(.75, .4, y); k.fromBufferAttribute(c, i); if (n < .13 + low * .4) k.lerp(R, .3 + m * .4); else if (n > .93) k.lerp(G, .35); else if (m < .16) k.lerp(B, .5); for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b); } });
  const gloss = basic(0x10121a), inner = basic(INNER), beam = basic(0xfff3b0), pan = glass(), black = basic(INNER);
  pane(.05, .985, .95, .05, rub, .005, false); pane(.1, .95, .915, .06, pan, .009, false); pane(4.0, 5.95, .95, .1, rub, .005, true); pane(4.1, 5.85, .9, .11, pan, .009, true);
  const DOOR = [[-.45, 1.04], [-.26, 1.16], [-.08, 1.27], [.1, 1.34], [.28, 1.365], [.6, 1.365], [.64, 1.34], [.67, 1.07], [.6, 1.045]], dc = [.2, 1.2], db = [-.47, 1.04, 1.2, .33], REAR = [[.76, 1.09], [.75, 1.35], [.98, 1.31], [1.2, 1.22], [1.26, 1.13], [1.1, 1.1]], rc = [.96, 1.2];
  for (const x of X2) for (const [P, c] of [[DOOR, dc], [REAR, rc]]) { win(grow(P, c, .03, .02), c, x, .005, rub, db); win(P, c, x, .009, pan, db); }
  // Verblichene rote Doppelstreifen über Haube, Dach und Heck
  const st = new Mesh(), Z = (a, b, n, f) => { for (let i = 0; i < n; i++) for (const x of X2) { if (rnd() < .1) continue; const u = [.12, .36].map((v) => v * x), p = i / n, q = (i + 1) / n; st.quad(f(lerp(a, b, p), u[0]), f(lerp(a, b, p), u[1]), f(lerp(a, b, q), u[1]), f(lerp(a, b, q), u[0]), rnd() < .2 ? mix(RED, RUST, .6) : RED, [0, .5, 0]); } };
  Z(-2.3, -.8, 14, (z, u) => dz(z, u, .006)); Z(1.95, 2.34, 4, (z, u) => dz(z, u, .006)); { const f = (t, u) => roof(t, u * 1.25, .006); Z(1.1, 3.9, 9, f); } add(body, st, 0, false, .6);

  // Gesicht: schwarzer Schlitz mit vier runden Lampen, darunter der Einlass
  const box = (bk, a, b, y0, y1, off, mat, n = 14, uv) => strip(bk, a, b, () => y0, () => y1, off, mat, n, uv);
  box(false, -.84, .84, .69, .87, .006, inner, 30); box(false, -.6, .6, .52, .62, .006, inner, 20);
  const f1 = new Mesh(); for (const y of [.735, .78, .825]) for (let i = 0; i < 8; i++) { const a = front(lerp(-.32, .32, i / 8), y, .012), b = front(lerp(-.32, .32, (i + 1) / 8), y, .012); f1.quad([a[0], y - .008, a[2]], [b[0], y - .008, b[2]], [b[0], y + .008, b[2]], [a[0], y + .008, a[2]], IRON, [0, y, 0]); }
  const disc = (x, y, z, r, mat, N = 16) => body.add(patch(range(0, N - 1, N - 1).map((i) => { const P = (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; return [[x, y, z], P(i / N * TAU), P((i + .5) / N * TAU), P((i + 1) / N * TAU)]; }), mat)), halo = basic(0xffffff);
  for (const x of X2) for (const [cx, r] of [[.7, .082], [.47, .072]]) { const z = front(cx, .78, 0)[2] - .02; lathe(f1, [x * cx, .78, z], 'z', [[-.012, r, IRON], [-.03, r + .016, CHROME], [.05, r + .02, DARK]], 16); disc(x * cx, .78, z - .012, r, halo); disc(x * cx, .78, z - .016, r * .74, inner); disc(x * cx, .78, z - .02, r * .56, beam); }
  add(body, f1, .008, false, .5);

  // Rammbügel: gebogenes Rohr, Platte mit Nieten, Stacheln und gehörnter Schädel
  const p = new Mesh(), PX = (s) => [s * 1.0, -2.66 + .24 * s * s]; for (const y of [.42, .6]) for (let i = 0; i < 8; i++) { const [x0, z0] = PX(-1 + i / 4), [x1, z1] = PX(-1 + (i + 1) / 4); rod(p, [x0, y, z0], [x1, y, z1], .042, i % 3 ? IRON : RUST, 7); }
  for (let i = 0; i < 10; i++) { const [x0, z0] = PX(-.94 + i * .188), [x1, z1] = PX(-.94 + (i + 1) * .188), c = [SAND, 0x7c7264, RUST][i % 3]; for (const o of [0, .03]) p.quad([x0, .24, z0 - .03 + o], [x1, .24, z1 - .03 + o], [x1, .56, z1 + o], [x0, .56, z0 + o], c, [0, .4, o ? -9 : 9]); if (i % 2 === 0) spike(p, [(x0 + x1) / 2, .34, (z0 + z1) / 2 - .03], [(x0 + x1) * .06, -.03, -.27], .05, i % 4 ? BONE : IRON); }
  for (const x of X2) { rod(p, [x * .5, .42, -2.58], [x * .5, .96, -2.46], .035, IRON); rod(p, [x * .5, .96, -2.46], [x * .3, .99, -2.44], .035, IRON); rod(p, [x * .62, .5, -2.52], [x * .55, .55, -2.2], .045, IRON); rod(p, [x * 1.0, .42, -2.42], [x * .86, .5, -2.1], .035, IRON); } rod(p, [-.3, .99, -2.44], [.3, .99, -2.44], .035, IRON); add(body, p, .01, false, .6);
  const eyes = [], k = new Mesh(); skull(k, eyes, [0, .72, -2.56], .27); for (const x of X2) { const H = [[.09, .84], [.2, .9], [.29, .98], [.31, 1.09], [.26, 1.17]]; for (let i = 0; i < 4; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; rod(k, [x * a, b, -2.56 - i * .02], [x * c, d, -2.58 - i * .02], .034 - i * .008, i % 2 ? BONE : SAND, 6); } } add(body, k, .007, false, .7);

  // Motor ragt aus der Haube: Block, Zylinderköpfe, Kompressor, Lufthutze mit drei Klappen
  const e = new Mesh(), Y = 1.05; e.box(.62, .1, .82, 0, Y, -1.3, DARK); e.box(.4, .14, .7, 0, Y + .1, -1.3, 0x4e5160); for (const x of X2) e.box(.17, .13, .7, x * .27, Y + .1, -1.3, RED, .8);
  e.box(.34, .17, .56, 0, Y + .25, -1.28, CHROME, .86); for (let i = 0; i < 6; i++) e.box(.36, .012, .03, 0, Y + .2 + (i % 2) * .05, -1.5 + i * .09, IRON); lathe(e, [0, Y + .24, -1.66], 'z', [[0, .001, IRON], [0, .13, IRON], [.07, .13, IRON], [.07, .001]], 12); lathe(e, [0, Y + .03, -1.68], 'z', [[0, .001, RUST], [0, .09, RUST], [.07, .09, RUST], [.07, .001]], 10); for (const x of X2) rod(e, [x * .12, Y + .25, -1.63], [x * .085, Y + .03, -1.65], .012, INNER, 4);
  e.box(.48, .06, .34, 0, Y + .36, -1.26, IRON); { const z0 = -1.46, z1 = -1.04, y0 = Y + .39, V = (x, y, z) => [x, y, z], o = [0, y0 + .06, -1.25], w = .25; e.quad(V(-w, y0 + .17, z0), V(w, y0 + .17, z0), V(w, y0 + .05, z1), V(-w, y0 + .05, z1), CHROME, o); e.quad(V(-w, y0, z0), V(w, y0, z0), V(w, y0, z1), V(-w, y0, z1), CHROME, o); e.quad(V(-w, y0, z1), V(w, y0, z1), V(w, y0 + .05, z1), V(-w, y0 + .05, z1), CHROME, o); for (const x of X2) e.quad(V(x * w, y0, z0), V(x * w, y0 + .17, z0), V(x * w, y0 + .05, z1), V(x * w, y0, z1), CHROME, o);
    body.add(patch([[V(-w + .02, y0 + .015, z0 - .012), V(w - .02, y0 + .015, z0 - .012), V(w - .02, y0 + .155, z0 - .012), V(-w + .02, y0 + .155, z0 - .012)]], inner), patch([-1, 0, 1].map((i) => range(0, 0, 1).length && [V(i * .15 - .058, y0 + .03, z0 - .018), V(i * .15 + .058, y0 + .03, z0 - .018), V(i * .15 + .058, y0 + .14, z0 - .018), V(i * .15 - .058, y0 + .14, z0 - .018)]), basic(0xc8302a))); }
  // Je vier offene Rohre pro Seite, nach oben und aussen
  for (const x of X2) for (let i = 0; i < 4; i++) { const z = -1.56 + i * .17, a = [x * .34, Y + .06, z], b = [x * .6, Y + .1, z + .05], c = [x * .86, Y + .42, z + .22]; rod(e, a, b, .042, RUST, 7); rod(e, b, c, .046, i % 2 ? CHROME : mix(CHROME, RUST, .35), 8); rod(e, [c[0] - x * .02, c[1] - .025, c[2] - .012], [c[0] + x * .008, c[1] + .01, c[2] + .005], .054, IRON, 8); }
  add(body, e, .009, false, .5);

  // Kotflügelbreiten mit Nieten, Schweller, Platten, Stacheln an der Seite
  const v = new Mesh(); for (const x of X2) { for (const z of [ZF, ZR]) { lathe(v, [x * .95, RY, z], 'x', [[-.1, .5, INNER], [-.09, .545, SAND], [.15, .56, SAND], [.17, .5, RUST]].map(([a, r, c]) => [x > 0 ? a : -a, r, c]).sort((a, b) => a[0] - b[0]), 11, { a0: .12, a1: Math.PI - .12, worn: true }); for (let i = 0; i < 6; i++) { const a = .3 + i * .5; spike(v, [x * 1.03, RY + Math.sin(a) * .555, z + Math.cos(a) * .555], [0, Math.sin(a) * .03, Math.cos(a) * .03], .02, CHROME); } }
    rod(v, [x * .96, .36, -.98], [x * .96, .36, .9], .05, IRON, 7); for (const z of [-.6, 0, .6]) rod(v, [x * .96, .36, z], [x * .7, .4, z], .03, IRON, 5); for (let i = 0; i < 4; i++) spike(v, [x * .98, .37, -.72 + i * .46], [x * .13, -.01, .05], .035, i % 2 ? BONE : IRON);
    const pl = (z0, z1, y0, y1, c) => { const q = [[z0, y0], [z1, y0 + .015], [z1 - .02, y1], [z0 + .01, y1 - .01]].map(([z, y]) => flank(z, y, x, .02)); v.quad(...q, c, [0, .6, (z0 + z1) / 2]); for (const [z, y] of [[z0 + .05, y0 + .05], [z1 - .05, y0 + .06], [z1 - .06, y1 - .05], [z0 + .06, y1 - .05]]) { const o = flank(z, y, x, .022); spike(v, o, [x * .014, 0, 0], .014, CHROME); } }; pl(-.5, .12, .48, .86, x > 0 ? RUST : 0x5a5c66); pl(.2, .62, .52, .78, x > 0 ? 0x5a5c66 : SAND);
    // Gitterstäbe vor den Seitenscheiben
    for (const z of [-.12, .14, .4]) { const a = side(z, 1.04, x, .035), b = side(z + .03, z < 0 ? 1.27 : 1.38, x, .035); rod(v, a, b, .014, IRON, 5); } rod(v, side(-.4, 1.15, x, .035), side(.68, 1.17, x, .035), .014, IRON, 5); for (const z of [.86, 1.04]) rod(v, side(z, 1.08, x, .035), side(z, 1.33, x, .035), .014, IRON, 5);
    mirror(v, x, [x * .98, 1.12, -.42], [.1, .06, .08, .04], [x * .82, 1.04, -.44], .7, IRON); }
  // Bügel vor der Frontscheibe, Lamellen auf der Heckscheibe
  for (const u of [-.55, 0, .55]) rod(v, roof(.05, u, .05), roof(.98, u, .05), .015, IRON, 5); rod(v, roof(.5, -.92, .05), roof(.5, .92, .05), .015, IRON, 5);
  for (let i = 0; i < 6; i++) { const t = 4.15 + i * .29, a = [-.86, 0, .86].map((u) => roof(t, u, .07)), b = [-.86, 0, .86].map((u) => roof(t + .2, u, .02)); for (let j = 0; j < 2; j++) v.quad(a[j], a[j + 1], b[j + 1], b[j], i % 3 === 1 ? RUST : IRON, [0, 1, 1]); }
  // Dach: Gestell mit vier Lampen, Ersatzrad, Kanistern und Fass
  for (const x of X2) { rod(v, [x * .52, 1.62, -.02], [x * .52, 1.62, .98], .022, IRON, 6); for (const z of [.02, .94]) rod(v, [x * .52, 1.62, z], [x * .56, 1.44, z], .02, IRON, 5); } for (const z of [-.02, .32, .66, .98]) rod(v, [-.52, 1.62, z], [.52, 1.62, z], .02, IRON, 5); const amb = basic(0xd9a441);
  for (const i of [-1.5, -.5, .5, 1.5]) { lathe(v, [i * .24, 1.72, -.06], 'z', [[-.02, .075, IRON], [-.03, .09, IRON], [.03, .085, DARK], [.06, .05, DARK], [.06, .001]], 12); disc(i * .24, 1.72, -.083, .076, amb, 12); }
  for (const [x, c] of [[-.4, RED], [-.27, SAND]]) { v.box(.115, .24, .3, x, 1.76, .8, c); v.box(.06, .03, .08, x, 1.895, .74, IRON); } lathe(v, [-.33, 1.75, .18], 'z', [[-.0, .001, RUST], [0, .115, RUST], [.12, .125, 0x6d3f26], [.14, .115, RUST], [.28, .125, 0x6d3f26], [.3, .115, RUST], [.42, .115, RUST], [.42, .001]], 10, { worn: true });

  // Heck: Leuchtenband, Kennzeichen, Stossfänger aus Rohr, Spoiler mit Stacheln, Schädel
  box(true, -.86, .86, .85, 1.02, .006, gloss, 30); const dim = lampTex(false), hot = lampTex(true), tail = dim.clone(); for (const x of X2) box(true, x * .14, x * .84, .87, 1.0, .011, tail, 10, (s, f) => [(Math.abs(s) - .14) / .7, f]);
  box(true, -.62, .62, .5, .58, .006, inner, 16);
  for (const y of [.44, .62]) { rod(v, [-.86, y, 2.52], [.86, y, 2.52], .04, y > .5 ? RUST : IRON, 7); for (const x of X2) rod(v, [x * .86, y, 2.52], [x * .97, y + .02, 2.2], .04, IRON, 7); } for (const x of X2) { rod(v, [x * .5, .44, 2.52], [x * .5, .62, 2.52], .03, IRON); rod(v, [x * .5, .53, 2.52], [x * .5, .55, 2.3], .04, IRON); spike(v, [x * .8, .62, 2.55], [x * .05, 0, .14], .04, BONE); spike(v, [x * .3, .44, 2.55], [0, 0, .14], .04, IRON); }
  { const q = range(-.9, .9, 10), sp = (z, h) => q.map((u) => [u, 1.23 + h - .03 * (u / .9) ** 4, z]); const a = sp(2.12, 0), b = sp(2.4, .05); for (let i = 0; i < 10; i++) for (const o of [0, -.025]) { const d = (r) => [r[0], r[1] + o, r[2]]; v.quad(d(a[i]), d(a[i + 1]), d(b[i + 1]), d(b[i]), i % 4 === 1 ? RUST : COAL, [0, o ? 9 : 0, 2.2]); } for (const x of [-.7, 0, .7]) v.box(.04, .1, .16, x, 1.17, 2.24, IRON); for (let i = 0; i < 9; i++) spike(v, [-.8 + i * .2, 1.27, 2.4], [0, .05, .13], .032, i % 2 ? BONE : IRON); }
  for (const x of X2) lathe(v, [x * .5, .5, 2.4], 'z', [[-.2, .06, IRON], [.02, .066, CHROME], [.03, .05, INNER], [-.05, .045, INNER], [-.05, .001]], 12);
  add(body, v, .01, false, .5);
  const rs = [], sk = new Mesh(); skull(sk, rs, [0, .92, 2.47], .2, 1); for (const x of X2) rod(sk, [-x * .13, .8, 2.45], [x * .13, 1.06, 2.44], .016, BONE, 5); add(body, sk, .006, false, .7); body.add(patch(eyes, black), patch(rs, black));
  const pl = label('DEMON', .36, .16, '#d8c8a0', '#2a1a14', 'bold 70px sans-serif'); { const q = back(0, .7, .03); put(pl, 0, .72, q[2], 0); }
  { const t = T[0].clone(); t.scale.setScalar(.72); t.rotation.set(0, 0, -Math.PI / 2); t.position.set(.18, 1.74, .56); body.add(t); }

  for (const x of X2) { const fl = S.fl(x), hd = S.hd(x); seam([[-.6, .97], [-.62, .5], [-.56, .4], [.62, .4], [.74, .6], [.76, .99]], .009, fl); seam([[.56, .88], [.7, .88]], .03, fl); seam([[-.85, .78], [-2.1, .72]], .001, hd); seam([[-1.0, .74], [ZF - .5, .74], [ZF - .5, .3]], .006, hd); seam([[1.92, .76], [2.3, .72]], .008, hd); seam([[1.0, .82], [1.9, .8]], .006, fl); }
  finish(); merge(body);
  const wheels = []; for (const z of [ZF, ZR]) for (const x of X2) { const s = new THREE.Group(), sp = new THREE.Group(); s.position.set(x * .88, RY, z); sp.add(T[x > 0 ? 1 : 0].clone()); s.add(sp); root.add(s); wheels.push({ st: s, sp, front: z < 0 }); }
  return { root, body, wheels, R: RY, tails: [tail], motor: [1.2, -1.3], eyes: [.7, .78, -2.44], pipes: X2.map((x) => [x * .87, Y + .43, -1.0, 1.05, true]), lamps: X2.map((x) => new THREE.Vector3(x * .5, .935, 2.42)), brake(on) { tail.map = on ? hot.map : dim.map; } };
}
