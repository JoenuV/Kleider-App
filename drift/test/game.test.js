import test from 'node:test';
import assert from 'node:assert/strict';
import { Track, HALF_W } from '../src/track.js';
import { CARS, newCar, step, newRun, score, reach } from '../src/physics.js';
import { makeBot } from './bot.js';
import { drive } from './human.mjs';
import { duel } from './duel.mjs';

export function play(seed, spec, wet, input = makeBot(), max = 400) {
  const track = new Track(seed), c = newCar(track, spec, wet), run = newRun(wet);
  let worst = -9, hits = 0, driftT = 0;
  while (!run.over && run.t < max) {
    track.ensure(c.s + 400);
    step(c, input(c), 1 / 120); score(run, c, 1 / 120);
    if (c.hit) hits++;
    const e = reach(c, track.at(c.s)); worst = Math.max(worst, e.right - HALF_W, -HALF_W - e.left);
    if (c.drift) driftT += 1 / 120;
    assert.ok(Number.isFinite(c.x + c.z + c.v + c.s) && Math.abs(c.d) <= HALF_W);
  }
  assert.ok(worst < 0.05, 'Karosserie in der Wand: ' + worst.toFixed(2)); return { worst: +worst.toFixed(3), hits, m: Math.round(c.s), t: Math.round(run.t), score: run.score, driftT: Math.round(driftT), top: Math.round(run.top * 3.6), gates: run.gates };
}

test('jedes Auto schafft die Strecke, trocken und nass', () => {
  for (const spec of CARS) for (const wet of [false, true]) {
    const r = [1, 2, 3, 4].map((s) => play(s, spec, wet));
    console.log(spec.id, wet ? 'nass' : 'trocken', JSON.stringify(r));
    for (const x of r) { assert.ok(x.gates >= 3, 'zu schwer'); assert.ok(x.score > 1000); }
  }
});
test('nur Vollgas ohne Lenken endet bald', () => {
  const r = play(1, CARS[0], false, () => ({ steer: 0 }));
  console.log(JSON.stringify(r)); assert.ok(r.gates < 5);
});
test('Strecke kreuzt sich nicht und bleibt fahrbar', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s); t.ensure(8000);
    for (const n of t.nodes) { assert.ok(Math.abs(n.a) < 1.45); assert.ok(Math.abs(n.k) < 1 / 28, 'Radius ' + 1 / n.k); }
  }
});
test('Fahrgefühl: Twingo beherrschbar und klar schneller, Miata in der Mitte', () => {
  const r = Object.fromEntries(CARS.map((s) => [s.id, drive(s)])); console.log(JSON.stringify(r));
  assert.ok(r.king.aufprallProKm < .3, 'Twingo knallt zu oft in die Wand'); assert.ok(r.king.schnitt > r.oni.schnitt * 1.2);
  assert.ok(r.miata.schnitt > r.hachi.schnitt && r.miata.schnitt < r.oni.schnitt); assert.ok(r.miata.aufprallProKm < .3);
});
test('Rennstrecke: Stadt mit Ziel, kreuzt sich nicht, Zielgerade gerade und flach', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s, true); assert.equal(t.city % 60, 0); assert.ok(t.finish > 2900 && t.finish < 4200, 'Länge ' + t.finish); assert.ok(t.length > t.finish + 600);
    for (const n of t.nodes) { assert.ok(Math.abs(n.a) < 1.45); assert.ok(Math.abs(n.k) < 1 / 28); }
    for (let m = t.finish - 200; m < t.finish + 600; m += 20) { const p = t.at(m); assert.ok(Math.abs(p.k) < 1e-6 && Math.abs(p.a) < .2); assert.ok(Math.abs(t.at(m + 2).y - p.y) < .01); }
  }
});
test('Rennen: beide kommen an, bleiben auf der Strasse, es ist knapp und beide können gewinnen', () => {
  let wins = 0, n = 0;
  for (const wet of [false, true]) for (const me of CARS) for (const own of CARS) if (own !== me) {
    const r = duel(me, own, 20 + n, wet), id = me.id + ' gegen ' + own.id; n++; if (r.won) wins++;
    assert.ok(r.me && r.foe, id + ' nicht angekommen'); assert.ok(Math.abs(r.me - r.foe) < 6, id + ' Abstand ' + (r.me - r.foe)); assert.ok(r.worst < .05, id + ' in der Wand ' + r.worst); assert.ok(r.deep < .12, id + ' ineinander ' + r.deep);
    const [s, d, v, fs, fd, fv] = r.park; assert.ok(v < .5 && fv < .5 && s > 100 && fs > 100 && Math.abs(d - fd) > 3, id + ' geparkt ' + r.park);
  }
  console.log('Siege', wins, 'von', n); assert.ok(wins > n * .3 && wins < n * .85);
});
test('Hinter dem Start geht die Strasse nahtlos weiter und kreuzt die Strecke nicht', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s, s % 2 === 0); t.ensure(1200);
    for (let i = -170; i < 0; i++) { const a = t.node(i), b = t.node(i + 1); assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 2) < .01 && Math.abs(a.a - b.a) < .02); }
    for (let i = -170; i < -20; i += 5) for (let j = 0; j < 600; j += 5) { const a = t.node(i), b = t.nodes[j]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 30); }
  }
});
