import { STEP } from './track.js';
import { rng } from './rng.js';
import { bay, BAY } from './biome.js';
import { A, uv, kit, apron, PATH } from './suburb.js';

// Abwechslung am Berg: Weiler, Hof mit Absperrtonnen, Rastplatz, Steinschlag-Galerie und Schrein, dazu Strommasten und Werbetafeln.
// Welcher Abschnitt was bekommt, sagt Track.scene(k); das passende Gelände steht in HILL (src/biome.js)
export function buildHill(o, S) {
  const { T, r, i0, n, W, gy, board, tube, beam, solid, town, pt, S0 } = o, { level, lot, face, house, wall, crate, g3 } = kit(o), end = i0 + n;
  const box = (i, u0, u1, d0, d1, h0, h1, col) => { // Quader: u entlang, d quer, h über der Strasse beim Knoten i
    const m = T.node(i), Q = (u, d, h) => { const p = pt(m, d, h); return [p[0] + Math.sin(m.a) * u, p[1], p[2] - Math.cos(m.a) * u]; }, V = [[u0, d0], [u1, d0], [u1, d1], [u0, d1]];
    V.forEach((a, k) => { const b = V[(k + 1) % 4]; solid.quad(Q(...a, h0), Q(...b, h0), Q(...b, h1), Q(...a, h1), undefined, col); }); solid.quad(Q(u0, d0, h1), Q(u1, d0, h1), Q(u1, d1, h1), Q(u0, d1, h1), undefined, col.map((c) => c * 1.1)); };
  const wire = (P, Q, sag, m = 7) => { const at = (t) => P.map((v, k) => v + (Q[k] - v) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0)); for (let k = 0; k < m; k++) { const a = at(k / m), b = at((k + 1) / m); solid.quad(a, b, [b[0], b[1] + .035, b[2]], [a[0], a[1] + .035, a[2]], undefined, [.015, .017, .03]); } };
  const lamp = (i, g) => { tube(i, g * (W + 1.5), g > 0 ? .1 : -.6, 5.4, .07, [.3, .33, .4], .055, 6); const [a, b] = g > 0 ? [W - .4, W + 1.5] : [-W - 1.5, -W + .4]; beam(i, a, b, g > 0 ? 5.55 : 5.35, g > 0 ? 5.35 : 5.55, .08, .05, [.3, .33, .4]); const [c, d] = g > 0 ? [W - .75, W + .1] : [-W - .1, -W + .75]; beam(i, c, d, 5.52, 5.52, .14, .15, [.4, .42, .48]); beam(i, c + .05, d - .05, 5.42, 5.42, .1, .12, [6, 5.6, 4]); };
  const yard = (i, j, g, d0, d1, col = [.17, .18, .2]) => { for (let k = i; k < j; k++) { const a = T.node(k), b = T.node(k + 1); solid.quad(pt(a, g * d0, .03), pt(a, g * d1, .03), pt(b, g * d1, .03), pt(b, g * d0, .03), undefined, k % 2 ? col : col.map((c) => c * 1.08)); } };
  const home = (i, j, g, D, dep, k, front) => { const P = level(i, j, .2), v = .82 + r() * .3, d = g * (W + D), b = d + g * dep; house(P, g, d, dep, .06, .94, k, !!front || r() < .25, [v, v * .97, v * .95], front); // Haus steht waagrecht auf einem Sockel
    for (const [q, w] of [[d - g * .12, false], [b + g * .12, true]]) face(P, g, .04, .96, q, w && g < 0 ? -7 : -1.6, .02, uv(A.block), g3(.8), w); for (const t of [.04, .96]) town.quad(P(t, d, -1.6), P(t, b, g < 0 ? -7 : -1.6), P(t, b, .02), P(t, d, .02), uv(A.block), g3(.65)); };
  // Strommasten auf der Talseite, die Leitung läuft über den ganzen Berg
  const next = T.biome(S0 + n * STEP) === 'berg'; const px = (i) => -W - 1.8 - (S === 'rast' && i === i0 + 15 ? BAY + .2 : 0); for (const i of [i0, i0 + 15]) { const X = px(i), Y = px(i + 15); tube(i, X, -2.2, 8.6, .15, [.34, .34, .37], .1, 7); beam(i, X - 1, X + 1, 7.9, 7.9, .11, .06, [.26, .27, .32]); beam(i, X - .7, X + .7, 7.1, 7.1, .1, .06, [.26, .27, .32]); if (i === i0) tube(i, X + .45, 6.3, 7.2, .25, [.5, .53, .58], .25, 8);
    if (i === i0 || next) for (const [d, h, s] of [[-.9, 8.05, .6], [0, 8.1, .6], [.9, 8.05, .6], [.6, 7.25, .7], [.1, 6.3, .8]]) wire(pt(T.node(i), X + d, h), pt(T.node(i + 15), Y + d, h), s); }
  // Blauer Wegweiser zum Rastplatz, zweimal davor
  const K = S0 / 60; T.ensure(S0 + 240); const sign = T.scene(K + 1) === 'rast' ? [20] : T.scene(K + 2) === 'rast' ? [14] : []; for (const k of S === 'galerie' || S === 'rast' ? [] : S === 'hof' ? sign.map(() => 14) : sign) { const i = i0 + k, d = -W - 3.2; board(i, d, 2.3, 4.6, 1.15, uv(A.sign), .12, [1, 1, 1], town); beam(i, d - 2.3, d + 2.3, 2.26, 2.26, 1.23, .03, [.3, .32, .36], .12); for (const e of [-1.7, 1.7]) tube(i, d + e, -2.5, 2.4, .07, [.5, .52, .58], .07, 5, .14); }
  // Werbetafeln aussen in manchen Kurven: hinter der Leitplanke oder als Plakat an der Bergmauer
  for (const c of T.corners) { if (c.end < S0 || c.s > S0 + n * STEP) continue; const q = rng((c.s | 0) * 131 + 5), on = q() < .5, k = (q() * 6) | 0; if (!on) continue;
    for (let s = c.s + 6.5, m = 0; s < c.end; s += 11, m++) { const i = Math.round(s / STEP); if (i < i0 || i >= end - 1) continue; const u = uv(A.ad((k + (m % 3 === 2 ? 1 : 0)) % 6));
      if (c.dir > 0) { if (S === 'rast' || (S === null && sign.includes(i - i0))) continue; board(i, -W - 1.05, 1, 2.2, 1.1, u, .45, [.85, .85, .87], town); { const p = T.node(i), a = p.a + .45, m = pt(p, -W - 1.05, 1), V = (x, h) => [m[0] + Math.cos(a) * x + Math.sin(a) * .06, m[1] + h, m[2] + Math.sin(a) * x - Math.cos(a) * .06]; solid.quad(V(-1.1, 0), V(1.1, 0), V(1.1, 1.1), V(-1.1, 1.1), undefined, [.2, .21, .25]); } // Rückseite
        for (const d of [-1.8, -.3]) tube(i, -W - d - 2.1, -.5, 1.05, .04, [.4, .42, .48], .04, 4); }
      else if (gy(i, W) > 2.5 && gy(i + 1, W) > 2.5 && S !== 'galerie') { const a = T.node(i), b = T.node(i + 1), d = (h) => W + .25 * h / 2.6 - .03; town.quad(pt(a, d(1.05), 1.05), pt(b, d(1.05), 1.05), pt(b, d(2.05), 2.05), pt(a, d(2.05), 2.05), u, [.85, .85, .87]); } } }
  if (S === 'dorf') { // Weiler am Hang: Häuser mit Mauer und Automat
    let i = i0 + 5; for (let h = 0; h < 3; h++) { const w = h === 1 ? 7 : 6, wood = r() < .35; home(i, i + w, 1, 4.2 + r() * .8, 6.6, (r() * 8) | 0, wood ? A.wood((r() * 2) | 0) : 0); const P = lot(i, i + w), hedge = r() < .4; if (!wood) { wall(P, 1, .03, .3, i, i + w, hedge, 1.1, g3(1)); wall(P, 1, .55, .97, i, i + w, hedge, 1.1, g3(1)); } else yard(i, i + w, 1, W + .8, W + 5); if (h === 1 || r() < .4) crate(i + 1, W + 1.25, .95, .62, 1.9, uv(A.vend((r() * 3) | 0)), [.4, .42, .48]); i += w; }
    for (const k of [5, 15, 25]) lamp(i0 + k, 1);
  }
  if (S === 'hof') { // Haus auf der Talseite, davor rot-weisse Tonnen statt der Leitplanke
    yard(i0 + 4, i0 + 27, -1, W + .9, W + 8.6); const a = i0 + 6 + ((r() * 2) | 0); home(a, a + 6, -1, 3.4 + r() * .8, 5.2, (r() * 8) | 0); if (r() < .7) home(a + 10, a + 16, -1, 3.2 + r(), 5, (r() * 8) | 0, r() < .5 ? A.wood(1) : 0);
    for (let q = 0; q < 48; q++) { const i = i0 + 3 + (q >> 1), c = [[.86, .24, .09], [.8, .8, .78]]; for (let b = 0; b < 5; b++) tube(i, -W - .44, b * .2 - .02, b * .2 + .19, .43, c[b % 2], .4, 8, q % 2 ? 1 : 0); const p = T.node(i), m = q % 2 ? 1 : 0, C = pt(p, -W - .44, .97), P = (t) => [C[0] + Math.cos(t) * .4 + Math.sin(p.a) * m, C[1], C[2] + Math.sin(t) * .4 - Math.cos(p.a) * m]; for (let k = 0; k < 4; k++) solid.quad(C, P(k * 1.571), P(k * 1.571 + .785), P(k * 1.571 + 1.571), undefined, [.55, .16, .07]); }
    for (const k of [5, 15, 25]) lamp(i0 + k, -1);
  }
  if (S === 'rast') { // Rastplatz zum Hineinfahren: Platz neben der Strasse, hinten Teehaus, Automaten und Fahnen
    const E = (k) => bay(k * 2), lights = [[8, -W - 6], [14, -W - 7], [20, -W - 6]]; apron(o, lights, [9, 19]);
    for (let k = 9; k < 19; k++) { if (k % 2) box(i0 + k, -.07, .07, -W - BAY + .3, -W - 4.6, .03, .05, [.8, .82, .85]); } home(i0 + 11, i0 + 17, -1, BAY + 1.3, 5, 1, A.wood(0));
    for (const [k, m] of [[9, 0], [10, 1], [18, 2]]) crate(i0 + k, -(W + BAY + .5), 1, .7, 1.95, uv(A.vend(m)), [.4, .42, .48]);
    for (let k = 0; k < 6; k++) { const i = i0 + 9 + k * 2, d = -W - BAY - .55, c = [[.85, .16, .12], [.92, .9, .84], [.95, .72, .12]][k % 3]; tube(i, d, 0, 3.3, .03, [.6, .62, .66], .03, 4, 1); beam(i, d, d + .5, 1.1, 1.1, 2.1, .01, c, 1); }
    for (const [k, d] of lights) { const i = i0 + k, a = -W - E(k) - .6; tube(i, a, -1, 5.4, .08, [.3, .33, .4], .06, 6); beam(i, a, d, 5.4, 5.55, .08, .05, [.3, .33, .4]); beam(i, d - .5, d + .4, 5.5, 5.5, .14, .15, [.4, .42, .48]); beam(i, d - .45, d + .35, 5.4, 5.4, .1, .12, [6, 5.6, 4]); }
  }
  if (S === 'galerie') { // Dach gegen Steinschlag: Talseite offen mit Pfeilern
    const a = i0 + 5, b = i0 + 26, H = 6.7, con = [.36, .38, .43]; for (let i = a; i < b; i++) { const p = T.node(i), q = T.node(i + 1), s = (d0, h0, d1, h1, c) => solid.quad(pt(p, d0, h0), pt(p, d1, h1), pt(q, d1, h1), pt(q, d0, h0), undefined, c); s(W + .2, 0, W + .42, H, [.3, .32, .37]); s(-W - 1, H, W + .5, H, [.2, .21, .26]); s(-W - 1, H, -W - 1, H + .75, con); s(-W - 1, H + .75, W + 6, H + 2.4, [.24, .27, .28]);
      if ((i - a) % 3 === 0) { box(i, -.32, .32, -W - .95, -W - .4, -3, H, con); beam(i, -W - .9, W + .4, H - .42, H - .42, .42, .22, [.3, .32, .37]); } if (i % 5 === 0) { beam(i, W - 1.6, W - .5, H - .55, H - .55, .12, .16, [6, 5.2, 3.6]); beam(i, -1.2, 1.2, H - .5, H - .5, .1, .12, [6, 5.2, 3.6]); } }
    for (const i of [a, b]) { beam(i, -W - 1, W + .6, H - .1, H - .1, 1, .3, con); beam(i, W + .15, W + 5, 0, 0, H + 1.6, .3, con); for (let k = 0; k < 12; k++) beam(i, -W + .2 + k, -W + .7 + k, H + .18, H + .18, .36, .33, k % 2 ? [.9, .68, .1] : [.05, .05, .07]); }
  }
  if (S === 'schrein') { // Rotes Tor, Steintreppe mit Laternen, oben der kleine Schrein
    const m = i0 + 15, red = [.86, .2, .13], ink = [.09, .09, .13], st = [.42, .44, .47], c = W + 2.4; for (const u of [-1.9, 1.9]) { box(m, u - .2, u + .2, c - .2, c + .2, 0, 4.3, red); box(m, u - .28, u + .28, c - .28, c + .28, 0, .45, ink); } box(m, -2.5, 2.5, c - .12, c + .12, 3.35, 3.65, red); box(m, -3, 3, c - .17, c + .17, 4.2, 4.55, red); box(m, -3.3, 3.3, c - .26, c + .26, 4.55, 4.75, ink); box(m, -.25, .25, c - .1, c + .1, 3.65, 4.2, ink);
    box(m, -2.6, 2.6, W + .7, c + 1, -.2, .06, st); for (let k = 0; k < 16; k++) { const d = c + 1 + k * .42; box(m, -1.4, 1.4, d, d + .5, k * .3 - 1.4, k * .3 + .34, k % 2 ? st : st.map((v) => v * .85)); }
    for (let k = 0; k < 4; k++) for (const u of [-1.95, 1.95]) { const d = c + 1.2 + k * 2, h = Math.max(.1, (k * 2 + .2) / .42 * .3); box(m, u - .16, u + .16, d - .16, d + .16, h - 1.2, h + .8, st); box(m, u - .24, u + .24, d - .24, d + .24, h + .8, h + 1.2, [5, 3.4, 1.4]); box(m, u - .36, u + .36, d - .36, d + .36, h + 1.2, h + 1.34, ink); }
    const e = c + 7.8, Y = 4.95; box(m, -4, 4, e - .3, e + 6, 1, Y, [.34, .35, .38]); box(m, -2, 2, e + 1.6, e + 4.6, Y, Y + 2.3, [.42, .16, .11]); box(m, -1.3, 1.3, e + 1.52, e + 1.6, Y + .3, Y + 1.9, [5, 3.6, 1.7]); for (const u of [-1.3, -.45, .4, 1.25]) box(m, u - .05, u + .05, e + 1.44, e + 1.5, Y + .3, Y + 1.9, ink);
    const q = T.node(m), R = (u, d, h) => { const p = pt(q, d, h); return [p[0] + Math.sin(q.a) * u, p[1], p[2] - Math.cos(q.a) * u]; }, y = Y + 2.1; for (const [d, col] of [[e + .7, [.22, .26, .3]], [e + 5.5, [.15, .18, .21]]]) solid.quad(R(-3, d, y), R(3, d, y), R(2.5, e + 3.1, y + 1.7), R(-2.5, e + 3.1, y + 1.7), undefined, col); box(m, -2.8, 2.8, e + 2.95, e + 3.25, y + 1.6, y + 1.9, ink);
    for (const u of [-1.98, 1.98]) solid.quad(R(u, e + 1.6, Y + 2.2), R(u, e + 4.6, Y + 2.2), R(u, e + 3.1, y + 1.6), R(u, e + 3.1, y + 1.6), undefined, [.42, .16, .11]);
  }
}
