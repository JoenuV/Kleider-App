// Rennen ohne Bild: menschlicher Testfahrer gegen den Gegner. Aufruf: node test/duel.mjs
import { Track, HALF_W } from '../src/track.js';
import { CARS, newCar, step, reach } from '../src/physics.js';
import { Duel, rivalSpec, LANE } from '../src/race.js';
import { human } from './human.mjs';
export function duel(me, own, seed, wet = false, lead = .1, brake = true) {
  const T = new Track(seed, true), a = newCar(T, me, wet, -LANE), b = newCar(T, rivalSpec(own, me), wet, LANE), D = new Duel(a, b), H = human(lead, brake, (c) => (c.s < 80 ? -LANE : -1)), r = { hitsFoe: 0, bumps: 0, worst: -9, lead: 0, near: 0, drift: 0, over: 0, len: T.finish, deep: 0, tow: 0, towT: 0 }, dt = 1 / 120;
  let u, rest = 0; for (let i = 0; D.t < 260 && rest < 25; i++) { if (i % 2 === 0) u = H(a);
    if (!D.tMe) step(a, u, dt); D.step(dt); if (b.hit) r.hitsFoe++; if (D.bump > .5) r.bumps++; D.bump = 0;
    for (const c of [a, b]) { const e = reach(c, T.at(c.s)); r.worst = Math.max(r.worst, e.right - HALF_W, -HALF_W - e.left); }
    r.deep = Math.max(r.deep, overlap(a, b)); for (const [p, q] of [[a, b], [b, a]]) if (p.tow) { const o = overlap(p.tow.b, q); r.tow = Math.max(r.tow, o); if (o > .3) r.towT += dt; } if (b.drift) r.drift += dt; if (D.tMe && D.tFoe) rest += dt; else if (!D.tMe && !D.tFoe) { if (Math.abs(D.gap) < 40) r.near += dt; const l = Math.sign(D.gap); if (Math.abs(D.gap) > 3 && l !== r.lead) { r.lead = l; r.over++; } } }
  return { ...r, me: D.tMe, foe: D.tFoe, won: D.won, park: [a.s - T.finish, a.d, a.v, b.s - T.finish, b.d, b.v] };
}
// Wie tief sich die Karosserien durchdringen (nur der Rest nach dem Auflösen)
function overlap(a, b) { const x = b.x - a.x, z = b.z - a.z; if (x * x + z * z > 30) return 0; const A = (c) => { const h = c.phi + c.beta; return [[Math.sin(h), -Math.cos(h), c.spec.box[0]], [Math.cos(h), Math.sin(h), c.spec.box[1]]]; }, P = A(a), Q = A(b), half = (q, n, m) => q.reduce((s, [i, k, l]) => s + Math.abs(i * n + k * m) * l, 0); return Math.max(0, Math.min(...[...P, ...Q].map(([n, m]) => half(P, n, m) + half(Q, n, m) - Math.abs(x * n + z * m)))); }
if (process.argv[1].endsWith('duel.mjs')) for (const wet of [false, true]) for (const me of CARS) { let w = 0, n = 0, g = 0, T = 0, h = 0, b = 0, o = 0, ne = 0, dr = 0, wo = -9, L = 0, dp = 0, pk = 0, vv = 0, side = 9;
  for (const own of CARS) if (own !== me) for (const s of [11, 12, 13]) { const r = duel(me, own, s, wet); n++; if (r.won) w++; dp = Math.max(dp, r.deep); pk = Math.max(pk, Math.abs(r.park[0] - 150), Math.abs(r.park[3] - 150)); vv = Math.max(vv, r.park[2], r.park[5]); side = Math.min(side, Math.abs(r.park[1] - r.park[4])); g += Math.abs(r.me - r.foe); T += r.foe; h += r.hitsFoe; b += r.bumps; o += r.over - 1; ne += r.near / Math.min(r.me, r.foe); dr += r.drift / r.foe; wo = Math.max(wo, r.worst); L += r.len; }
  console.log(wet ? 'nass   ' : 'trocken', me.id.padEnd(6), `Siege ${w}/${n}`, 'Abstand', (g / n).toFixed(1) + 's', 'Gegnerzeit', (T / n).toFixed(0) + 's', 'Wandtreffer', (h / n).toFixed(1), 'Rempler', (b / n).toFixed(1), 'Überholungen', (o / n).toFixed(1), 'nah', Math.round(ne / n * 100) + '%', 'Drift', Math.round(dr / n * 100) + '%', 'Wand', wo.toFixed(2), 'tief', dp.toFixed(2), 'Parken', pk.toFixed(1), vv.toFixed(1), side.toFixed(1)); }
