import test from 'node:test';
import assert from 'node:assert/strict';
import { Track, HALF_W } from '../src/track.js';
import { Duel, LANE, rivalSpec } from '../src/race.js';
import { HOVER, OVER } from '../src/physics.js';
import { ERAS, zoneOf, JUMP } from '../src/time.js';
import { WasteTrack, STRIKE } from '../src/waste.js';
import { SkyTrack, TAKE } from '../src/sky.js';
import { WALL, CARS, FLEET, MAD, carAt, newCar, step, newRun, score, reach, harm, SMOKE, head } from '../src/physics.js';
import { makeBot } from './bot.js';
import { drive, human } from './human.mjs';
import { Parking, APPROACH, BAY, FRONT, DEEP } from '../src/shop.js';
import { duel } from './duel.mjs';
import { buildHill } from '../src/hill.js';
import { BIOMES, PLACES, WASTE, ZONE, bay, placesOf, chosen, timeOf, code } from '../src/biome.js';
import { Eye, SPACE, NARROW, ROAM, WASTELAND, CEIL, ground, locate } from '../src/photo.js';
import { SEATS, VIEWS, seat, turnOf } from '../src/cabin.js';
import { forecast, dryBeach } from '../src/weather.js';
import { ENGINES, GEARS, Motor, Tyres, loop, squeal } from '../src/engine.js';
import { Traffic, outcome } from '../src/traffic.js';
import { Mob, FULL, RUSH, smash } from '../src/rumble.js';
import { rng } from '../src/rng.js';

export function play(seed, spec, wet, input = makeBot(), max = 400) {
  const track = new Track(seed), c = newCar(track, spec, wet), run = newRun(wet);
  let worst = -9, hits = 0, driftT = 0;
  while (!run.over && run.t < max) {
    track.ensure(c.s + 400);
    step(c, input(c), 1 / 120); score(run, c, 1 / 120);
    if (c.hit) hits++;
    const e = reach(c, track.at(c.s)); worst = Math.max(worst, e.right - HALF_W, e.out - (HALF_W - WALL)); // out: über der Leitplanke links, am Rastplatz steht sie weiter weg
    if (c.drift) driftT += 1 / 120;
    assert.ok(Number.isFinite(c.x + c.z + c.v + c.s) && c.d <= HALF_W && c.d >= -HALF_W - track.bay(c.s));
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
test('nur Vollgas ohne Lenken endet bald: jedes Auto ist in weniger als 50 s kaputt', () => {
  for (const spec of CARS) for (const seed of [1, 2, 3]) {
    const t = new Track(seed), c = newCar(t, spec, false); let s = 0;
    while (c.harm < 1 && s < 50) { t.ensure(c.s + 400); step(c, { steer: 0 }, 1 / 120); s += 1 / 120; }
    assert.ok(c.harm >= 1, spec.id + ' fährt ohne Lenken weiter');
  }
});
test('Strecke kreuzt sich nicht und bleibt fahrbar', () => {
  for (let s = 0; s < 40; s++) {
    const t = new Track(s); t.ensure(8000);
    for (const n of t.nodes) { assert.ok(Math.abs(n.a) < 1.45); assert.ok(Math.abs(n.k) < 1 / 28, 'Radius ' + 1 / n.k); }
  }
});
test('Fahrgefühl: Twingo beherrschbar und klar schneller, dahinter AE86 und RX7 etwa gleichauf, Miata in der Mitte', () => {
  const r = Object.fromEntries(CARS.map((s) => [s.id, drive(s)])); console.log(JSON.stringify(r));
  assert.ok(r.king.aufprallProKm < .3, 'Twingo knallt zu oft in die Wand'); assert.ok(r.king.schnitt > r.oni.schnitt * 1.2);
  assert.ok(r.miata.schnitt > r.kei.schnitt && r.miata.schnitt < r.oni.schnitt);
  for (const top of ['hachi', 'kaze']) { for (const id of ['oni', 'yuki', 'miata', 'kei']) assert.ok(r[top].schnitt > r[id].schnitt * 1.04, top + ' nicht klar vor ' + id); assert.ok(r[top].schnitt < r.king.schnitt * .9); }
  assert.ok(Math.abs(r.hachi.schnitt - r.kaze.schnitt) < 5, 'AE86 und RX7 nicht gleichauf'); assert.ok(r.kaze.spitze > r.hachi.spitze); assert.ok(r.kaze.aufprallProKm < .7);
  const n = ['hachi', 'kaze'].map((id) => drive(CARS.find((c) => c.id === id), true).schnitt); console.log('nass', n); assert.ok(n[0] > n[1], 'AE86 im Regen nicht vorne'); assert.ok(r.hachi.spitze < r.oni.spitze * 1.05); assert.ok(r.hachi.aufprallProKm < .3); assert.ok(r.miata.aufprallProKm < .3);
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
    assert.ok(r.me && r.foe, id + ' nicht angekommen'); assert.ok(Math.abs(r.me - r.foe) < 6, id + ' Abstand ' + (r.me - r.foe)); assert.ok(r.worst < .05, id + ' in der Wand ' + r.worst); assert.ok(r.deep < .12, id + ' ineinander ' + r.deep); assert.ok(r.towT < .15, id + ' im Anhänger ' + r.towT);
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
test('Heimweg: ab jeder Stelle führt die Strasse stetig und flach in die Stadt, jedes Auto parkt neben dem Laden', () => {
  for (let s = 0; s < 48; s++) {
    const t = new Track(s), from = 420 + s * 180; t.ensure(from + 120); t.goHome(from);
    assert.ok(t.city % 60 === 0 && t.home % 60 === 0 && t.length >= t.home + 480 && t.corners.every((c) => c.end <= from + 18 || c.s >= t.city));
    for (let i = 1; i < t.nodes.length; i++) { const a = t.nodes[i - 1], b = t.nodes[i]; assert.ok(Math.abs(a.k - b.k) < .008 && Math.hypot(a.x - b.x, a.z - b.z) > 1.99 && Math.abs(b.a) < 1.45); }
    const g = t.at(t.home); assert.ok(Math.abs(t.at(t.home + 60).a - g.a) < 1e-9 && Math.abs(t.at(t.home + 60).y - g.y) < 1e-6);
    for (let i = 0; i < from / 2 - 60; i += 3) assert.ok(Math.hypot(t.nodes[i].x - g.x, t.nodes[i].z - g.z) > 80);
    const c = newCar(t, CARS[s % 6], s % 12 < 6), H = human(); let u, i = 0; const at = () => t.home + APPROACH - Math.min(215, Math.max(45, c.v * c.v / 20));
    for (; c.s < at() && i < 120 * 400; i++) { if (i % 2 === 0) u = H(c); step(c, u, 1 / 120); }
    assert.ok(c.s >= at() && c.s < t.home); const p = new Parking(c); let n = 0, o = { x: c.x, z: c.z, phi: c.phi, v: c.v };
    for (; !p.done && n < 60 * 30; n++) { p.step(1 / 60); const m = Math.hypot(c.x - o.x, c.z - o.z); assert.ok(m < Math.max(.12, o.v / 50) + .05 && Math.abs(c.phi - o.phi) < .12, `Sprung ${s} ${p.phase} ${m}`); o = { x: c.x, z: c.z, phi: c.phi, v: c.v }; }
    assert.ok(p.done && n < 60 * 16, 'dauert ' + n / 60); assert.ok(Math.abs(c.s - t.home - BAY) < .01 && Math.abs(c.d - DEEP) < .01 && Math.abs(c.phi - t.at(c.s).a + Math.PI / 2) < .01 && c.v === 0);
  }
});
test('Einparken: das Auto berührt weder Laden noch Nachbarhaus', () => {
  const t = Track.street(), c = newCar(t, CARS[0], false); c.s = t.home - 60; c.v = 25; const p = new Parking(c);
  for (let n = 0; !p.done && n < 1800; n++) { p.step(1 / 60); const a = c.phi - t.at(c.s).a; for (const f of [-2.15, 0, 2.05]) for (const r of [-.86, .86]) { const u = c.s - t.home + Math.cos(a) * f - Math.sin(a) * r, d = c.d + Math.sin(a) * f + Math.cos(a) * r; assert.ok(d < FRONT - .3 || (d < 16 && u > BAY - 2.2 && u < BAY + 2.2), `Ecke ${u} ${d}`); } }
  assert.ok(p.done);
});
test('Landschaften: Zufall wechselt durch alle, einzeln bleibt fest, die Kurven sind überall dieselben', () => {
  for (const day of [false, true]) {
  const all = placesOf(day).slice(1), starts = new Set(); assert.ok(all.every((k) => !!BIOMES[k].day === day));
  for (let s = 0; s < 60; s++) {
    const t = new Track(s, false, 'zufall', day), b = Array.from({ length: 20 }, (_, i) => t.biome(i * ZONE + 1)); starts.add(b[0]); t.ensure(3000);
    for (let i = 1; i < 20; i++) assert.notEqual(b[i], b[i - 1]);
    for (let i = 0; i + all.length <= 20; i += all.length) assert.equal(new Set(b.slice(i, i + all.length)).size, all.length);
    const one = all[s % all.length], o = new Track(s, false, one); o.ensure(3000); for (let m = -300; m < 9000; m += 60) assert.equal(o.biome(m), one);
    for (let i = 0; i < 1400; i++) assert.ok(Math.abs(t.nodes[i].x - o.nodes[i].x) < 1e-9 && Math.abs(t.nodes[i].z - o.nodes[i].z) < 1e-9);
    const r = new Track(s, true, 'zufall', day); for (let m = 0; m < r.city; m += 60) assert.notEqual(r.biome(m), 'stadt'); assert.equal(r.biome(r.finish), 'stadt');
    t.goHome(1800); for (const k of [t, r]) { let p = k.profile(2), y = k.nodes[1].y; for (let m = 4; m < (k.city + 200); m += 2) { const q = k.profile(m), g = k.nodes[m / 2].y - k.nodes[m / 2 - 1].y; for (const e of ['w', 'r1', 'l1', 'r2', 'l2']) assert.ok(Math.abs(q[e] - p[e]) < (day ? 3.2 : 1.6), `Stufe ${e} bei ${m}: ${p[e]} ${q[e]}`); assert.ok(g <= 1e-9 && Math.abs(g - y) < .02, `Knick bei ${m}: ${y} ${g}`); p = q; y = g; } }
  }
  assert.equal(starts.size, all.length); }
  assert.equal(PLACES.length, 8); assert.deepEqual(placesOf(true), ['zufall', 'reis', 'vorort', 'strand']); assert.deepEqual(placesOf(false), ['zufall', 'berg', 'sakura', 'bambus', 'stadt']);
});
test('Schaden: sauber gefahren bleibt das Auto heil, wer ständig in die Wand fährt raucht zuerst und ist dann kaputt', () => {
  for (const spec of CARS) for (const wet of [false, true]) {
    const run = (f, max) => { const t = new Track(3), c = newCar(t, { ...spec }, wet, -2.4), r = { hits: 0, smoke: 0, dead: 0 }; for (let i = 0; i < 120 * max && !r.dead; i++) { t.ensure(c.s + 400); const h = c.harm; step(c, f(c, i), 1 / 120); assert.ok(c.harm >= h && c.harm - h <= .22 + 1e-9 && c.harm <= 1); if (c.hit) r.hits++; if (!r.smoke && c.harm >= SMOKE) r.smoke = i / 120; if (c.harm >= 1) r.dead = i / 120; } return { ...r, harm: c.harm }; };
    const H = human(.1, true); let u; const good = run((c, i) => (i % 2 ? u : (u = H(c))), 90), bad = run((c, i) => ({ steer: Math.sin(i / 120 * 1.9) }), 180);
    console.log(spec.id, wet ? 'nass' : 'trocken', JSON.stringify({ good, bad })); assert.ok(good.harm < SMOKE, spec.id + ' raucht ohne Grund'); assert.ok(bad.dead > bad.smoke + 1 && bad.smoke > 2 && bad.hits >= 6, spec.id + ' ' + JSON.stringify(bad));
  }
});
test('Wetter: Regen kommt und geht, trocken ist es öfter, klar und Regen bleiben fest, der Grip ändert sich weich', () => {
  let wet = 0, n = 0, turns = 0, starts = 0;
  for (let seed = 0; seed < 200; seed++) {
    const f = forecast(seed, 'zufall'); let last = f(0), at = 0; if (last) starts++;
    for (let s = 0; s < 9000; s += 10) { const w = f(s); n++; if (w) wet++; if (w !== last) { turns++; if (at) assert.ok(s - at >= 400, 'wechselt zu schnell ' + (s - at)); assert.ok(s % ZONE > 80 && s % ZONE < ZONE - 40); at = s; last = w; } assert.equal(f(s), w); }
    assert.ok(!forecast(seed, 'klar')(seed * 50) && forecast(seed, 'regen')(seed * 50));
  }
  console.log('nass', (wet / n).toFixed(2), 'Wechsel je 9 km', (turns / 200).toFixed(1), 'Start im Regen', starts / 200); assert.ok(wet / n > .25 && wet / n < .45 && turns / 200 > 5 && starts > 15 && starts < 70);
  const r = [0, .5, 1].map((w) => { const t = new Track(2), c = newCar(t, CARS[1], w); c.v = 20; for (let i = 0; i < 60; i++) step(c, { steer: .5 }, 1 / 120); return c.phi; }); assert.ok(r[0] > r[1] && r[1] > r[2]);
});
// Ausweichen: Gegenverkehr links, langsame Autos rechts, beide zugleich in der Mitte
const dodge = (F, c) => () => { let on = false, up = false; for (const o of [...F.cars, ...F.jam]) { const q = o.s - c.s; if (q < -7) continue; const t = q / Math.max(4, c.v - o.dir * o.v); if (t < 4 || q < 14) { if (o.dir < 0) on = true; else up = true; } } return on && up ? -.5 : up ? 2.2 : -2.6; };
const MIX = [...FLEET, ...CARS.filter((c) => !c.tow)]; // was entgegenkommen kann
test('Gegenverkehr: vier Stufen, beide Fahrbahnen, wer ausweicht wird so gut wie nie getroffen, ein Unfall macht Schaden und man kommt immer weiter', () => {
  const rnd = rng(5), per = {}, bad = []; let met = 0;
  for (const level of ['off', 'low', 'medium', 'high']) {
    let n = 0, same = 0, m = 0, most = 0;
    for (const [i, spec] of CARS.entries()) {
      const t = new Track(i + 1), c = newCar(t, { ...spec }, i > 2, -2.4), F = new Traffic(t, level, rnd), H = human(.1, true, dodge(F, c)), seen = new Set(); let u, w = i;
      for (let k = 0; k < 120 * 70; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); { const b = F.step(c, 1 / 120, () => [MIX[w++ % MIX.length], 0]); if (b) bad.push(`${spec.id} ${level} bei ${c.s | 0}: Richtung ${b.car.dir}, quer ${b.car.d.toFixed(1)} / ${c.d.toFixed(1)}, ${JSON.stringify(F.cars.map((o) => [o.dir, (o.s - c.s) | 0]))}`); } most = Math.max(most, F.cars.length); for (const o of F.cars) { seen.add(o); if (k % 4 === 0) { const e = o.spec.box[1]; assert.ok(o.dir < 0 ? o.d - e > .4 : o.d + e < -.4, 'fährt über die Mitte'); assert.ok(Math.abs(o.d) + e < 5.6, 'streift die Mauer'); for (const q of F.cars) assert.ok(q === o || q.dir !== o.dir || Math.abs(q.s - o.s) > 5, 'ineinander'); } } }
      m += c.s; n += seen.size; met += seen.size; for (const o of seen) if (o.dir > 0) same++;
    }
    per[level] = n / m * 1000; console.log(level, 'Autos je km', per[level].toFixed(2), 'davon gleiche Richtung', (same / Math.max(1, n)).toFixed(2), 'höchstens zugleich', most); assert.ok(most <= 5); assert.ok(!n || (same / n > .28 && same / n < .7));
  }
  console.log('getroffen', bad.length, 'von', met, bad); assert.ok(bad.length <= met * .02, 'zu oft getroffen'); // der Testfahrer bremst nie und lenkt grob
  assert.ok(per.off === 0 && per.low > .9 && per.low < 2.2 && per.medium > 1.7 * per.low && per.high > 1.7 * per.medium);
  for (const spec of CARS.filter((c) => !c.ram)) for (const lane of [3, 2, 1, -.2, 4.4]) { // absichtlich hinein, danach nur Gas geradeaus auf derselben Spur
    const t = new Track(7), c = newCar(t, { ...spec }, false, lane), F = new Traffic(t, 'low', rng(7)), H = human(.1, true, () => lane); c.s = 6; F.next = 0; F.lead = Infinity; let u, hit = null, hits = 0, after = 0, stuck = 0, room = 9;
    for (let k = 0; k < 120 * 60 && !(hits && !F.cars.length); k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); const h = c.harm; step(c, u, 1 / 120); const b = F.step(c, 1 / 120, hits ? null : () => [FLEET[lane === 2 ? 1 : 0], 0]); if (b) { hits++; hit = b; after = c.harm - h; } for (const o of F.cars) if (Math.abs(o.s - c.s) < 3) room = Math.min(room, Math.abs(o.d - c.d) - o.spec.box[1] - spec.box[1]); if (hits) stuck++; assert.ok(Number.isFinite(c.x + c.z + c.v) && Math.abs(c.d) < HALF_W); }
    console.log(spec.id, lane, 'Treffer', hits, 'Wucht', (hit?.b ?? 0).toFixed(0), 'Schaden', after.toFixed(2), 'vorbei nach', (stuck / 120).toFixed(1) + 's');
    if (lane === 1 && !hits) assert.ok(room > .1 && room < 9, spec.id + ' fährt durch ein Auto hindurch'); // grob gelenkt und knapp vorbei
    else if (lane !== -.2) assert.ok(hits === 1 && after > .05 && after <= .43 && !F.cars.length && stuck < 120 * 6, spec.id + ' hängt fest auf ' + lane);
    if (lane === 3) assert.ok(outcome({ b: hit.b, before: 0 }, SMOKE) === 'dent' && c.harm >= SMOKE && outcome({ b: hit.b, before: c.harm }, SMOKE) === 'blast', spec.id + ' zweiter Frontalunfall muss explodieren');
  }
  assert.equal(outcome({ b: 15, before: .5 }, SMOKE), 'fire'); assert.equal(outcome({ b: 4, before: .9 }, SMOKE), 'dent');
});
test('Gegenverkehr hoch, immer auf der falschen Seite: nichts bleibt stecken, alle halten vor Unfallwagen', () => {
  for (const [i, spec] of CARS.entries()) { if (spec.ram) continue; // der MadTruck hat seinen eigenen Test
    const t = new Track(20 + i), c = newCar(t, { ...spec }, false, 3), F = new Traffic(t, 'high', rng(i + 1)), H = human(.1, true, () => 3); let n = 0, u, hits = 0, slow = 0, worst = 0;
    for (let k = 0; k < 120 * 120; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); if (F.step(c, 1 / 120, () => [MIX[n++ % MIX.length], 0])) hits++; slow = c.v < 3 ? slow + 1 : 0; worst = Math.max(worst, slow); }
    console.log(spec.id, 'Unfälle', hits, 'Strecke', c.s | 0, 'längster Stillstand', (worst / 120).toFixed(1) + 's'); assert.ok(hits > 3 && worst < 120 * 6 && c.s > 800);
  }
});

test('Endlos: keine Uhr und keine Tore, Punkte zählen, die Strecke hält auch nach 100 km', () => {
  const track = new Track(3), c = newCar(track, CARS[0], false), run = newRun(false, true), bot = makeBot();
  while (run.t < 600) { track.ensure(c.s + 400); step(c, bot(c), 1 / 120); assert.ok(!score(run, c, 1 / 120).includes('gate')); assert.ok(!run.over); }
  assert.ok(c.s > 12000 && run.score > 1000 && run.gates === 0);
  track.ensure(100400); for (let s = 0; s < 100000; s += 50) { const p = track.at(s); assert.ok(Number.isFinite(p.x + p.y + p.z) && Math.abs(p.a) < 1.7); }
  track.goHome(99960); assert.ok(track.home > 99960 && track.length > track.home + 400);
});
test('FuryRumble: volle Strasse, Autos fliegen und explodieren, der Truck bleibt heil und schnell', () => {
  const KIND = CARS.filter((c) => !c.tow), out = [];
  for (const seed of [1, 2, 3]) {
    let r = seed * 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, t = new Track(seed), c = newCar(t, CARS[MAD], false), run = newRun(false), M = new Mob(t, KIND, true, rnd), H = human(.1, false, (q) => Math.sin(q.s / 40) * 2.5); t.ensure(500); M.start(c.s); run.time = RUSH; run.gate = Infinity;
    let u, booms = 0, hits = 0, most = 0, few = 99, slow = 99;
    for (let k = 0; !run.over && k < 120 * 200; k++) {
      t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); for (const e of M.step(c, 1 / 120)) { if (e.type === 'boom') booms++; if (e.type === 'hit') { hits++; smash(run); if (!e.chain) c.v *= .988; } } score(run, c, 1 / 120);
      most = Math.max(most, M.cars.length); if (k > 600) { few = Math.min(few, M.cars.length); slow = Math.min(slow, c.v); }
      if (k % 60 === 0) for (const o of M.cars) { for (const q of ['x', 'y', 'z', 'h', 'phi', 'rx', 'rz', 's', 'd']) assert.ok(Number.isFinite(o[q]), q); if (!o.fly) for (const p of M.cars) assert.ok(p === o || p.fly || p.lane !== o.lane || Math.abs(p.s - o.s) > 4.2, 'Autos ineinander'); if (o.fly && !o.over) assert.ok(Math.abs(o.d) < 5.4 || o.h > 1, 'steckt in der Mauer'); }
    }
    assert.ok(run.over); assert.equal(run.wrecks, hits); assert.ok(booms > hits * .9 && booms <= hits, `${booms} von ${hits} explodiert`); assert.ok(hits > 70, 'nur ' + hits); assert.ok(few >= 12 && most <= FULL); assert.ok(slow > 22, 'bleibt hängen: ' + slow); assert.ok(c.harm < .4); out.push([hits, run.bestCombo, Math.round(run.score), few, most, Math.round(slow * 3.6), Math.round(c.s)]);
  } console.log('rumble', JSON.stringify(out));
});
test('FuryRumble endlos hört nicht auf, am Ziel wird nicht mehr gerammt', () => {
  const t = new Track(4), c = newCar(t, CARS[MAD], false), run = newRun(false, true), M = new Mob(t, CARS.filter((q) => !q.tow)), H = human(); t.ensure(500); M.start(c.s); let u; for (let k = 0; k < 120 * 200; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); for (const e of M.step(c, 1 / 120)) if (e.type === 'hit') smash(run); score(run, c, 1 / 120); }
  assert.ok(!run.over && run.wrecks > 120, run.wrecks); c.v = 0; let hits = 0; for (let k = 0; k < 1200; k++) for (const e of M.step(c, 1 / 120, false, false)) if (e.type === 'hit' && !e.chain) hits++; assert.equal(hits, 0); assert.ok(M.cars.length < 8);
});
test('Anhänger bleibt zwischen den Mauern und knickt nicht um', () => {
  for (const seed of [1, 2, 3]) for (const wet of [0, 1]) { const t = new Track(seed), c = newCar(t, CARS[MAD], wet), H = human(), w = CARS[MAD].tow; let u; for (let i = 0; i < 120 * 60; i++) { t.ensure(c.s + 500); if (i % 2 === 0) u = H(c); if (i % 900 > 780) u = { steer: 1, drift: true }; step(c, u, 1 / 120);
    assert.ok(Math.abs(c.tow.psi - c.phi - c.beta) < 1.1); const h = c.phi + c.beta, p = t.at(Math.max(0, c.s - w.hitch - w.tail)), x = c.x - Math.sin(h) * w.hitch - Math.sin(c.tow.psi) * w.tail, z = c.z + Math.cos(h) * w.hitch + Math.cos(c.tow.psi) * w.tail; assert.ok(Math.abs((x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a)) + w.w * .9 < 6.1, 'Heck in der Mauer'); } }
});
test('MadTruck räumt auch den normalen Gegenverkehr weg', () => {
  for (const seed of [5, 6, 7, 8, 9, 10]) { const t = new Track(seed), c = newCar(t, CARS[MAD], false), F = new Traffic(t, 'high', rng(seed)), M = new Mob(t, CARS.filter((q) => !q.tow), false), H = human(.1, false, () => 3); let u, n = 0, dent = 0;
  for (let k = 0; k < 120 * 90; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); const l = []; M.adopt(c, F, () => 0, l); l.push(...M.step(c, 1 / 120, false)); n += l.filter((e) => e.type === 'hit').length; for (const o of F.cars) if (M.touch(c, o)) dent++; if (F.step(c, 1 / 120, () => [CARS[0], 0])) dent++; }
  assert.ok(n > 8, n); assert.equal(dent, 0); }
});
test('Anhänger schleudert in Kurven nach aussen, schwingt um und beruhigt sich auf der Geraden', () => {
  let outside = 0, bends = 0, most = 0, left = 0, right = 0;
  for (const seed of [1, 2, 3]) { const t = new Track(seed), c = newCar(t, CARS[MAD], false), H = human(); let u; for (let i = 0; i < 120 * 90; i++) { t.ensure(c.s + 500); if (i % 2 === 0) u = H(c); step(c, u, 1 / 120); const off = c.tow.psi - c.phi; if (Math.abs(c.k) > .008) { bends++; const e = off * Math.sign(c.k); if (e > .03) outside++; most = Math.max(most, e); } if (off > .3) left++; if (off < -.3) right++; } }
  assert.ok(outside / bends > .85, 'nur ' + outside / bends); assert.ok(most > .5 && most < 1); assert.ok(left > 100 && right > 100);
  const t = Track.street(), c = newCar(t, CARS[MAD], false); c.v = 25; c.tow.out = .5; for (let i = 0; i < 120 * 4; i++) { t.ensure(c.s + 500); step(c, { steer: 0 }, 1 / 120); } assert.ok(Math.abs(c.tow.psi - c.phi) < .05, 'pendelt weiter ' + (c.tow.psi - c.phi));
});
test('Hin und her: schnelles Umlegen wirft das Auto in der Kurve herum, ohne in die Wand zu fahren', () => {
  for (const fixed of [false, true]) for (const spec of CARS) for (const per of [.45, .7, 1]) {
    let swings = 0, bends = 0, hits = 0, lo = 0, hi = 0, best = 0;
    for (const seed of [1, 2, 3, 4]) { const t = new Track(seed); t.ensure(9000); for (const co of t.corners.filter((q) => q.s > 200 && q.turn > .6).slice(0, 5)) {
      const p = t.at(co.s - 90), c = newCar(t, spec, false), H = human(), run = newRun(false, true); Object.assign(c, { fixed, s: co.s - 90, x: p.x, z: p.z, phi: p.a, d: 0, v: spec.top * .72 }); let u, T = 0; bends++;
      for (let i = 0; i < 1500 && c.s < co.end; i++) { if (c.s < co.s + 4) { if (i % 2 === 0) u = H(c); } else { T += 1 / 120; u = { steer: co.dir * (Math.floor(T / per + 1 - .35 / per) % 2 ? -1 : 1), drift: true }; } step(c, u, 1 / 120); score(run, c, 1 / 120); if (c.s > co.s + 4) { swings += c.flick; if (c.hit) hits++; lo = Math.min(lo, c.beta); hi = Math.max(hi, c.beta); } } best = Math.max(best, run.bestSwings ?? 0); } }
    const id = (fixed ? 'fest ' : 'frei ') + spec.id + ' Takt ' + per; assert.ok(swings / bends >= 1.5, id + ' nur ' + swings / bends); assert.ok(hits / bends < .8, id + ' Aufpralle ' + hits / bends); assert.ok(lo < -.35 && hi > .35, id + ' Winkel ' + lo + ' ' + hi); assert.ok(best >= 2, id);
  }
});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
test('Gerader Drift: loslassen hält das Auto quer und geradeaus, ein ruhig gehaltener Daumen auch, mit seinem Winkel', () => {
  for (const spec of CARS) for (const hold of [0, .3, .6, -.3, -.6]) for (const dir of [1, -1]) for (const wet of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, wet), id = `${spec.id} ${hold} ${dir}`, side = hold < 0 ? -dir : dir; c.v = spec.top * .7; let hits = 0, most = 0, lo = 9;
    for (let i = 0; i < 120 * 6; i++) { t.ensure(c.s + 500); step(c, { steer: i < 42 ? dir : hold * dir, drift: true }, 1 / 120); if (c.hit) hits++; if (i > 360) { assert.equal(c.drift, side, id + ' falsche Seite'); lo = Math.min(lo, c.beta * side); most = Math.max(most, Math.abs(c.phi)); } }
    assert.ok(lo > spec.angle * (hold ? Math.abs(hold) * 1.2 : .8), id + ' nicht mehr quer ' + lo); assert.equal(hits, 0, id + ' in der Wand'); assert.ok(most < .12, id + ` nicht gerade ${most}`); assert.ok(c.v > 20, id);
  }
});
test('Freier Drift: der Winkel folgt dem Daumen stufenlos, wer in der Kurve nur loslässt, rutscht trotzdem hinaus', () => {
  for (const spec of CARS) {
    let last = 0; for (const s of [.2, .4, .6, .8, 1]) { const c = newCar(Track.street(), spec, false); c.v = spec.top * .6; for (let i = 0; i < 240; i++) step(c, { steer: s, drift: true }, 1 / 120); assert.ok(c.beta > last + spec.angle * .12, `${spec.id} Winkel wächst nicht bei ${s}`); last = c.beta; }
    let hits = 0, err = 0, n = 0; // der Daumen spielt frei herum und lenkt nur grob in die Kurve
    for (let q = 1; q < 4; q++) { const t = new Track(q * 17, false, 'berg'), c = newCar(t, spec, false), log = []; for (let i = 0; i < 120 * 40; i++) { const T = i / 120; t.ensure(c.s + 500); const base = clamp(t.at(c.s + c.v * .35).k * 45 - c.d * .12 - (c.phi - t.at(c.s).a) * 1.5, -.8, .8), u = clamp(base + .55 * Math.sin(T * (2.2 + q * .55)) + .3 * Math.sin(T * (5 + q * .45) + q), -1, 1); log.push(u); step(c, T < 3 ? { steer: 0 } : { steer: u, drift: true }, 1 / 120); if (c.hit) hits++; if (T > 4 && c.drift) { n++; err += Math.abs(c.beta / spec.angle / 1.38 - log[i - 30]); } } }
    assert.ok(hits <= (spec.id === 'king' ? 6 : 1), spec.id + ' Aufpralle ' + hits); /* der Twingo ist rund 50 km/h schneller als alle anderen */ assert.ok(err / n < .22, spec.id + ' folgt nicht ' + err / n);
  }
  let out = 0, n = 0; for (const seed of [1, 2, 3]) { const t = new Track(seed, false, 'berg'); t.ensure(6000); for (const co of t.corners.filter((q) => q.s > 200 && q.turn > .7).slice(0, 6)) { const p = t.at(co.s), c = newCar(t, CARS[0], false); Object.assign(c, { s: co.s, x: p.x, z: p.z, phi: p.a, d: 0, v: 35 }); n++; for (let i = 0; i < 960 && c.s < co.end; i++) { step(c, { steer: i < 30 ? co.dir * .6 : 0, drift: true }, 1 / 120); if (c.hit) { out++; break; } } } } assert.ok(out > n * .3, 'Kurven fahren sich von selbst ' + out + '/' + n);
});
test('Berg: Szenen kommen gemischt, nur mitten im Berg, und nichts ragt in die Fahrbahn', () => {
  const seen = {}, W = 6, SEG = 30; let all = 0;
  for (let s = 1; s < 60; s++) {
    const t = new Track(s * 7717, false, s % 2 ? 'berg' : 'zufall', s % 4 === 0); t.ensure(4000); assert.equal(t.scene(0) ?? t.scene(1), null);
    for (let k = 0; k < 60; k++) {
      const S = t.scene(k); if (S === 'tank') { assert.equal(t.biome(k * 60), 'vorort'); continue; } if (S) { assert.equal(t.biome(k * 60), 'berg'); assert.notEqual(S, t.scene(k - 1)); } if (t.biome(k * 60) !== 'berg') continue; all++; seen[S] = (seen[S] || 0) + 1; if (seen[S] > 6) continue;
      const pts = [], quad = (...q) => pts.push(...q.slice(0, 4)), B = { quad }, i0 = k * SEG, prof = Array.from({ length: SEG + 1 }, (_, i) => t.profile(k * 60 + Math.min(59.99, i * 2))), pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d];
      const tube = (i, d, h0, h1, R, c, R1 = R, N = 6, off = 0) => { const n = t.node(i), e = pt(n, d, h0); for (const q of [-R, R]) for (const h of [h0, h1]) { const p = pt(n, d + q, h); pts.push([p[0] + Math.sin(n.a) * off, p[1], p[2] - Math.cos(n.a) * off]); } }, beam = (i, d0, d1, h0, h1) => pts.push(pt(t.node(i), d0, h0), pt(t.node(i), d1, h1)), board = (i, d, h, w) => { const n = t.node(i); pts.push(pt(n, d - w / 2, h), pt(n, d + w / 2, h)); };
      buildHill({ T: t, r: rng(k * 7919 + 13), i0, n: SEG, W, gy: (i, d) => (d > 0 ? prof[i - i0].w : 0), board, tube, beam, solid: B, town: B, pt, S0: k * 60 }, S); assert.ok(pts.length > 20);
      for (const p of pts) { let best = 1e9, n, u = 0; for (let i = i0 - 2; i <= i0 + SEG + 2; i++) { const q = t.node(i), e = (p[0] - q.x) ** 2 + (p[2] - q.z) ** 2; if (e < best) { best = e; n = q; u = (i - i0) * 2; } } const d = (p[0] - n.x) * Math.cos(n.a) + (p[2] - n.z) * Math.sin(n.a), h = p[1] - n.y; assert.ok(p.every(Number.isFinite)); assert.ok(h > 5 || Math.abs(d) > W - .1 && (d > 0 || S !== 'rast' || h < .06 || -d > W + bay(u) - .8), `${S}: d ${d.toFixed(2)} h ${h.toFixed(2)}`); }
    }
  }
  for (const S of ['dorf', 'hof', 'rast', 'galerie', 'schrein']) assert.ok(seen[S] > all * .02, S); assert.ok(seen.null > all * .35 && seen.null < all * .75);
});
test('Rastplatz und Tankstelle: man kann hineinfahren, parken, weiterfahren; nur die Tankstelle repariert', () => {
  let n = 0; for (const [place, name] of [['berg', 'rast'], ['vorort', 'tank']]) for (const spec of CARS) for (let s = 1; s < 5; s++) {
    const t = new Track(s * 911, false, place); let k = 2; while (k < 200 && t.scene(k) !== name) k++; assert.equal(t.scene(k), name); t.ensure(k * 60 + 900); const a = k * 60, id = `${spec.id} ${name} ${s}`;
    assert.ok(t.bay(a) === 0 && t.bay(a + 60) === 0 && t.bay(a + 28) > 9); const c = newCar(t, spec, false, 0, a - 60), run = newRun(false); c.v = 18; c.harm = .5; let clock = 0;
    const go = (sec, f) => { for (let i = 0; i < sec * 120; i++) { step(c, f(), 1 / 120); score(run, c, 1 / 120); const e = reach(c, t.at(c.s)); assert.ok(e.out < .05 && e.right < HALF_W + .05, id + ' in der Wand ' + e.out); } };
    const lane = (d) => () => ({ steer: Math.max(-1, Math.min(1, ((d - c.d) * .09 - (c.phi - t.at(c.s).a)) * 5)), brake: c.v > 10 && c.s < a + 26, drift: false });
    for (let i = 0; i < 1200 && c.s < a + 22; i++) go(1 / 120, lane(c.s < a + 3 ? -3.5 : -11)); const h = c.harm; go(1.5, () => ({ steer: 0, brake: true, drift: false })); assert.ok(c.rest, `${id} parkt nicht: s ${c.s - a} d ${c.d} v ${c.v}`); clock = run.time;
    go(5, () => ({ steer: 0, brake: false, drift: false })); assert.equal(c.v, 0, id + ' rollt weg'); assert.equal(run.time, clock, 'Uhr läuft'); if (name === 'tank') assert.equal(c.harm, 0); else assert.ok(c.harm >= h);
    go(.3, () => ({ steer: .6, brake: false, drift: false })); go(12, () => ({ ...lane(0)(), brake: c.v > 12 })); assert.ok(c.s > a + 90 && c.d > -HALF_W, `${id} kommt nicht hinaus: ${c.s - a} ${c.d}`); if (name === 'tank') assert.ok(c.harm < .12, id + ' Schaden beim Hinausfahren ' + c.harm); n++;
  }
  assert.equal(n, CARS.length * 8);
  let z = 0, have = 0; for (let s = 1; s < 80; s++) { const t = new Track(s * 31, false, 'zufall', true); for (let q = 0; q < 14; q++) if (t.biome(q * ZONE + 1) === 'vorort') { z++; const l = []; for (let j = 0; j < 10; j++) if (t.scene(q * 10 + j) === 'tank') l.push(j); assert.ok(l.length < 2); if (l.length) have++; } }
  for (let s = 1; s < 30; s++) { const t = new Track(s * 13, false, 'vorort'), l = []; for (let k = 0; k < 120; k++) if (t.scene(k) === 'tank') l.push(k); for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] > 9, 'Tankstellen zu dicht'); assert.ok(l.length > 2); }
  console.log('Tankstellen in', have, 'von', z, 'Vorstädten'); assert.ok(have > z * .55);
});
test('Hin und her schwingt wie ein Pendel: weich gezogen oder gerissen, das Heck springt nie', () => { // auf gerader Strasse, langsamere Takte brauchen eine Kurve
  for (const spec of CARS) for (const per of [.55, .7, .8]) for (const snap of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, false, -2), id = `${spec.id} Takt ${per} ${snap ? 'gerissen' : 'weich'}`; c.v = spec.top * .6; let last = 0, turn = 0, swings = 0, lo = 0, hi = 0, hits = 0, acc = 0, top = 0, yaw = 0, phi = c.phi, kink = 0;
    for (let i = 0; i < 120 * 6; i++) { const T = i / 120 - .25, w = Math.cos((T / per) * Math.PI), u = T < 0 ? 1 : snap ? Math.max(-1, Math.min(1, w * 8)) : w; step(c, { steer: u, drift: true }, 1 / 120); swings += c.flick; if (c.hit) hits++;
      const v = (c.beta - last) * 120, y = (c.phi - phi) * 120; if (T > 0) { acc = Math.max(acc, Math.abs(v - turn) * 120); if (T > per) top = Math.max(top, Math.abs(v)); kink = Math.max(kink, Math.abs(y - yaw) * 120); lo = Math.min(lo, c.beta); hi = Math.max(hi, c.beta); } last = c.beta; turn = v; phi = c.phi; yaw = y; }
    assert.equal(hits, 0, id + ' in der Wand'); assert.ok(swings >= Math.floor(5.6 / per) - 1, `${id} nur ${swings} Umschwünge`); assert.ok(lo < -spec.angle * .7 && hi > spec.angle * .7, `${id} Winkel ${lo} ${hi}`); if (!snap) assert.ok(top < (hi - lo) / 2 * Math.PI / per * 1.5, `${id} klappt um statt dem Daumen zu folgen`); assert.ok(acc < 80 && kink < 40, `${id} ruckt: ${acc.toFixed(0)} ${kink.toFixed(0)}`);
  }
});
test('Fester Drift, Gerader Drift: leicht gegenlenken oder loslassen hält das Auto quer und geradeaus, voller Gegeneinschlag dreht um', () => {
  for (const spec of CARS) for (const hold of [-.5, -.7, 0]) for (const dir of [1, -1]) for (const wet of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, wet), id = `${spec.id} ${hold} ${dir}`; c.fixed = true; c.v = spec.top * .7; let hits = 0, most = 0;
    for (let i = 0; i < 120 * 6; i++) { t.ensure(c.s + 500); step(c, { steer: i < 42 ? dir : hold * dir, drift: true }, 1 / 120); if (c.hit) hits++; if (i > 240) { assert.ok(c.drift === dir && c.beta * dir > spec.angle * .6, id + ' nicht mehr quer ' + c.beta); most = Math.max(most, Math.abs(c.phi)); } }
    assert.equal(hits, 0, id + ' in der Wand'); assert.ok(most < .12 && Math.abs(c.d) < 2, id + ` nicht gerade ${most} ${c.d}`); assert.ok(c.v > 20, id);
  }
  const t = Track.street(), c = newCar(t, CARS[0], false); c.fixed = true; c.v = 25; for (let i = 0; i < 260; i++) { t.ensure(c.s + 500); step(c, { steer: i < 40 ? 1 : i < 130 ? -.5 : -1, drift: true }, 1 / 120); } assert.equal(c.drift, -1);
});
test('Fester Drift, Hin und her schwingt wie ein Pendel: weich gezogen oder gerissen, das Heck springt nie', () => { // auf gerader Strasse, langsamere Takte brauchen eine Kurve
  for (const spec of CARS) for (const per of [.55, .7, .8]) for (const snap of [false, true]) {
    const t = Track.street(), c = newCar(t, spec, false, -2), id = `${spec.id} Takt ${per} ${snap ? 'gerissen' : 'weich'}`; c.fixed = true; c.v = spec.top * .6; let last = 0, turn = 0, swings = 0, lo = 0, hi = 0, hits = 0, acc = 0, top = 0, yaw = 0, phi = c.phi, kink = 0;
    for (let i = 0; i < 120 * 6; i++) { const T = i / 120 - .25, w = Math.cos((T / per) * Math.PI), u = T < 0 ? 1 : snap ? Math.max(-1, Math.min(1, w * 8)) : w; step(c, { steer: u, drift: true }, 1 / 120); swings += c.flick; if (c.hit) hits++;
      const v = (c.beta - last) * 120, y = (c.phi - phi) * 120; if (T > 0) { acc = Math.max(acc, Math.abs(v - turn) * 120); if (T > per) top = Math.max(top, Math.abs(v)); kink = Math.max(kink, Math.abs(y - yaw) * 120); lo = Math.min(lo, c.beta); hi = Math.max(hi, c.beta); } last = c.beta; turn = v; phi = c.phi; yaw = y; }
    assert.equal(hits, 0, id + ' in der Wand'); assert.ok(swings >= Math.floor(5.6 / per) - 1, `${id} nur ${swings} Umschwünge`); assert.ok(lo < -spec.angle * .7 && hi > spec.angle * .7, `${id} Winkel ${lo} ${hi}`); if (!snap) assert.ok(top < (hi - lo) / 2 * Math.PI / per * 1.5, `${id} klappt um statt dem Daumen zu folgen`); assert.ok(acc < 80 && kink < 40, `${id} ruckt: ${acc.toFixed(0)} ${kink.toFixed(0)}`);
  }
});

test('Tankstelle: das Auto des Spielers bremst von selbst, Gegner und Bots nicht', () => {
  for (const spec of CARS) for (const v of [12, 26]) for (let s = 1; s < 4; s++) {
    const t = new Track(s, false, 'vorort'); let k = 2; while (t.scene(k) !== 'tank') k++; t.ensure(k * 60 + 900); const id = `${spec.id} ${v} ${s}`;
    for (const valet of [true, false]) {
      const c = newCar(t, spec, false, -4, k * 60 - 15), q = () => t.at(c.s); c.v = v; c.valet = valet; c.harm = .5; let hits = 0, jerk = 0;
      for (let i = 0; i < 900 && !c.rest && c.s < k * 60 + 45; i++) { const v0 = c.v; step(c, { steer: Math.max(-1, Math.min(1, (q().a - .3 - c.phi) * 4)), drift: false, brake: false }, 1 / 120); jerk = Math.max(jerk, (v0 - c.v) * 120); hits += !!c.hit; }
      if (!valet) { assert.ok(!c.rest && !c.pit, id + ' bremst ohne valet'); continue; }
      assert.ok(c.rest, id + ' hält nicht'); assert.equal(hits, 0, id + ' Aufprall'); assert.ok(jerk < 76); const e = reach(c, q()); assert.ok(Math.abs(c.s - k * 60 - 32) < .5 && c.d < -HALF_W - 2 && e.out < 0, id + ' steht falsch ' + c.d);
      for (let i = 0; i < 500; i++) step(c, { steer: 0, drift: false, brake: false }, 1 / 120); assert.equal(c.harm, 0); assert.equal(c.v, 0);
      for (let i = 0; i < 900 && c.s < k * 60 + 80; i++) step(c, { steer: i < 20 ? .6 : Math.max(-1, Math.min(1, (q().a + Math.max(-.4, Math.min(.4, -c.d * .09)) - c.phi) * 5)), drift: false, brake: c.v > 12 }, 1 / 120); assert.ok(c.s >= k * 60 + 80, id + ' bleibt hängen');
    }
  }
  const t = new Track(1, false, 'vorort'); let k = 2; while (t.scene(k) !== 'tank') k++; const c = newCar(t, CARS[0], false, 2, k * 60 - 20); c.v = 25; c.valet = true; while (c.s < k * 60 + 60) { step(c, { steer: Math.max(-1, Math.min(1, (t.at(c.s).a + (2 - c.d) * .1 - c.phi) * 4)), drift: false, brake: false }, 1 / 120); assert.ok(!c.pit, 'bremst beim Vorbeifahren'); }
});

test('Spin: antippen dreht 360, halten rutscht bei 180 rückwärts, danach steht die Nase wieder vorne', () => {
  for (const spec of CARS) for (const [hold, want] of [[8, 360], [150, 180]]) {
    const t = Track.street(), c = newCar(t, spec, false, 0), run = newRun(false); c.v = 28; let got = 0, last = 0, far = 0, back = 0; const events = [];
    for (let i = 0; i < 540; i++) { step(c, { steer: 0, drift: false, brake: false, spin: i >= 10 && i < 10 + hold }, 1 / 120); events.push(...score(run, c, 1 / 120)); got ||= c.spun; far = Math.max(far, Math.abs(c.spin)); if (Math.abs(Math.abs(c.spin) - Math.PI) < .3) back++; const jump = Math.abs(Math.sin((head(c) - last) / 2)); assert.ok(!i || jump < .06, spec.id + ' springt ' + jump); last = head(c); assert.ok(!c.hit); }
    if (spec.tow) { assert.equal(far, 0, 'Sattelzug dreht'); continue; }
    assert.equal(got, want, spec.id); assert.equal(c.spin, 0); assert.ok(events.includes('spin')); assert.equal(run.spun, want); assert.ok(want === 180 ? back > 60 : back < 30, spec.id + ' ' + back); assert.ok(run.score + run.chain + (run.banked ?? 0) > 100, spec.id + ' keine Punkte');
  }
});

test('Spin durch abruptes Lenken: von Anschlag zu Anschlag ohne Drift, sonst nie', () => {
  const run = (spec, inp, s = 2.4) => { const t = Track.street(), c = newCar(t, spec, false, 0); c.v = 28; let far = 0, end = 0; for (let i = 0; i < s * 120; i++) { step(c, { steer: 0, drift: false, brake: false, thumb: true, ...inp(i / 120) }, 1 / 120); far = Math.max(far, Math.abs(c.spin)); end ||= c.spun; } return { far, end, spin: c.spin, d: c.d }; };
  const rip = (gap, hold, g = 1) => (t) => ({ steer: t < .15 ? -g : t < .15 + gap ? 0 : t < .15 + gap + hold ? g : 0 });
  for (const spec of CARS) {
    const quick = run(spec, rip(.08, .1)); if (spec.tow) { assert.equal(quick.far, 0); continue; }
    assert.equal(quick.end, 360, spec.id); assert.equal(run(spec, rip(.08, .1, -1)).end, 360, spec.id + ' links'); assert.ok(Math.abs(quick.d) < 3.2);
    const held = run(spec, rip(.08, 9), 1.4); assert.ok(Math.abs(Math.abs(held.spin) - Math.PI) < .3, spec.id + ' ' + held.spin);
    assert.equal(run(spec, rip(.35, .3)).far, 0, 'langsam'); assert.equal(run(spec, (t) => ({ steer: Math.sin(t * 7) })).far, 0, 'weiches Hin und Her');
    assert.equal(run(spec, (t) => ({ ...rip(.08, .3)(t), drift: true })).far, 0, 'im Drift'); assert.equal(run(spec, (t) => ({ ...rip(.08, .3)(t), thumb: false })).far, 0, 'Tasten und Bots');
    const late = run(spec, (t) => ({ ...rip(.05, .6)(t), drift: t > .32 })); assert.equal(late.end, 0, 'Schwung in die Kurve'); assert.equal(late.spin, 0); assert.ok(late.far < 1.2, spec.id + ' ' + late.far);
  }
});

test('Skyway: 500 m Strasse, dann Flug ohne Mauern, Heimweg landet in der Stadt', () => {
  const spec = CARS.find((c) => c.id === 'delo');
  for (const seed of [3, 44, 901]) for (const wild of [0, 1]) {
    const T = new SkyTrack(seed), c = newCar(T, spec, false, 0), bot = makeBot(1); let hit = 0, wide = 0, jump = 0, y = T.at(0).y, home = false, i = 0;
    assert.equal(T.lift(TAKE), 0); assert.ok(T.lift(TAKE + 200) > 10); assert.ok(T.lift(TAKE + 520) > 90);
    for (; i < 120 * 150; i++) {
      T.ensure(c.s + 900); const u = wild && c.air > .5 ? { steer: Math.sin(i / 300) > 0 ? 1 : -1, drift: i % 700 < 200, lift: Math.sign(Math.sin(i / 170)), thumb: true } : bot(c); step(c, u, 1 / 120); if (c.air > .05) hit = Math.max(hit, c.hit);
      wide = Math.max(wide, Math.abs(c.d)); const h = T.at(c.s).y + c.alt; jump = Math.max(jump, Math.abs(h - y)); y = h; if (c.s < TAKE) assert.equal(c.air, 0);
      if (!home && c.s > 2600) { home = true; T.goHome(Math.ceil((c.s + 420) / 60) * 60, c.s); } if (home && c.s > T.home - 20) break;
    }
    assert.ok(home && c.s > T.home - 21, 'kommt an: ' + c.s); assert.equal(T.lift(c.s), 0); assert.equal(hit, 0); assert.ok(wide < 12.5, 'Bahn ' + wide); assert.ok(jump < .6, 'Sprung ' + jump); assert.equal(c.harm, 0, 'Schaden ' + c.harm);
  }
  const T = new SkyTrack(5); T.ensure(900); T.goHome(900, 300); for (let s = 0; s < 1300; s += 10) assert.equal(T.lift(s), 0);
  for (let k = 0; k < 60; k++) { const q = T.ring(k); assert.ok(Math.abs(q.d) < 8.5 && Math.abs(q.h) < 5.6); }
  assert.ok(!PLACES.includes('himmel'));
});

test('Spin schleudert: gut anderthalb Sekunden, das Auto rutscht zur Seite und das Heck schwingt nach', () => {
  for (const spec of CARS) for (const g of [-1, 1]) for (const v of [16, 30]) {
    if (spec.tow) continue; const t = Track.street(), c = newCar(t, spec, false, 0); c.v = v; let from = 0, to = 0, lo = 0, hi = 0, sway = 0, last = 0, hit = 0;
    for (let i = 0; i < 360; i++) { const T = i / 120; step(c, { steer: T < .15 ? -g : T < .23 ? 0 : T < .33 ? g : 0, thumb: true }, 1 / 120); if (c.spin) { from ||= T; lo = Math.min(lo, c.d); hi = Math.max(hi, c.d); } else if (from) { to ||= T; sway = Math.max(sway, Math.abs(c.beta)); } hit += !!c.hit; if (i) assert.ok(Math.abs(Math.sin((head(c) - last) / 2)) < .06); last = head(c); }
    const id = `${spec.id} ${v}`; assert.ok(to - from > 1.4 && to - from < 2, id + ' dauert ' + (to - from)); assert.ok(hi - lo > (v > 20 ? 1.2 : .6), id + ' schleudert nur ' + (hi - lo)); assert.ok(sway > .15, id + ' schwingt nicht nach ' + sway); assert.equal(hit, 0, id);
  }
});

test('Special der Endzeit-Autos: Einschlag über gerader Strasse, dann fünf Zonen Ödland, Heimweg in die Stadt', () => {
  const Z = Object.keys(WASTE), rams = CARS.filter((c) => c.ram); assert.deepEqual(rams.map((c) => c.id), ['demon', 'mad']);
  for (const k of Z) assert.ok(!PLACES.includes(k), k + ' wählbar');
  for (const seed of [3, 44, 901]) for (const spec of rams) {
    const T = new WasteTrack(seed), c = newCar(T, spec, false, -2), bot = makeBot(1), seen = []; assert.ok(STRIKE < 200); T.ensure(7000); for (let s = 0; s < 600; s += 10) { assert.equal(T.biome(s), 'reis'); assert.ok(Math.abs(T.at(s).k) < .006, 'am Anfang fast gerade'); }
    for (let z = 1; z < 11; z++) { const b = T.biome(z * 600 + 5); assert.ok(Z.includes(b), b); assert.notEqual(b, seen.at(-1)); seen.push(b); } assert.equal(new Set(seen.slice(0, 5)).size, 5); assert.equal(new Set(seen.slice(5)).size, 5);
    const z = (seen.indexOf('sturm') + 1) * 600; assert.equal(T.storm(z + 300), 1); assert.equal(T.storm(z - 50), 0); assert.equal(T.storm(z + 650), 0); let last = 0; for (let s = z - 60; s < z + 660; s++) { const q = T.storm(s); assert.ok(Math.abs(q - last) < .03); last = q; }
    let home = false; for (let i = 0; i < 120 * 200; i++) { T.ensure(c.s + 900); step(c, bot(c), 1 / 120); if (!home && c.s > 3700) { home = true; T.goHome(4140); } if (c.s > 4200) break; } assert.ok(c.s > 4200, spec.id + ' bleibt stehen ' + c.s); assert.ok(c.harm < .9, spec.id + ' Schaden ' + c.harm);
    assert.equal(T.biome(T.home), 'stadt'); assert.equal(T.storm(T.home), 0);
  }
});

test('Druckwelle: Autos in der Nähe fliegen vom Einschlag weg und explodieren, zählen aber nicht', () => {
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, T = new WasteTrack(5), c = newCar(T, CARS.at(-1), false), M = new Mob(T, CARS.filter((q) => !q.tow), true, rnd); T.ensure(600); M.full = 10; M.start(c.s); assert.equal(M.cars.length, 10);
  const l = M.cars.filter((q) => Math.abs(q.s - c.s) <= 150), z0 = l.map((q) => q.z); M.blast(c, T.at(0).x, -5000, 150); assert.ok(l.length > 2 && l.every((q) => q.fly)); let booms = 0; for (let i = 0; i < 240; i++) for (const e of M.step(c, 1 / 120, false, false)) { booms += e.type === 'boom'; assert.notEqual(e.type === 'hit' && !e.chain, true); } assert.ok(booms >= l.length); assert.ok(l.every((q, i) => q.z > z0[i]));
});

test('Gegenverkehr hat alles, was zum Zeichnen nötig ist (sonst wird er unsichtbar)', () => {
  const T = new Track(3), c = newCar(T, CARS[0], false), F = new Traffic(T, 'high', rng(5)); c.v = 25; let n = 0;
  for (let i = 0; i < 120 * 30; i++) { T.ensure(c.s + 600); step(c, makeBot(1)(c), 1 / 120); F.step(c, 1 / 120, () => [CARS[1], 1]); for (const q of F.cars) { n++; for (const k of ['x', 'y', 'z', 's', 'd', 'v', 'phi', 'beta', 'steer', 'drift', 'alt']) assert.ok(Number.isFinite(q[k]), k + ' fehlt'); assert.ok(q.spec.box); } } assert.ok(n > 0);
});

test('Special als Rennen: alle fünf Zonen, dann Stadt und Ziel, der Gegner kommt an', () => {
  for (const seed of [3, 44, 901]) for (const [i, j] of [['demon', 'hachi'], ['mad', 'demon'], ['demon', 'mad']]) {
    const A = CARS.find((c) => c.id === i), B = CARS.find((c) => c.id === j), T = new WasteTrack(seed, true), me = newCar(T, A, false, -LANE), foe = newCar(T, rivalSpec(B, A), false, LANE), D = new Duel(me, foe), H = human(); let u, k = 0;
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((z) => T.biome(z * 600 + 300)), ['reis', 'ruine', 'wueste', 'sturm', 'schlucht', 'oel']); assert.equal(T.city % 60, 0); assert.ok(T.city >= 3600 && T.city < 3900, 'Stadt bei ' + T.city); assert.ok(T.finish > T.city + 300); assert.equal(T.biome(T.finish), 'stadt');
    for (; k < 120 * 200 && !(D.tMe && D.tFoe); k++) { if (k % 2 === 0) u = H(me); if (!D.tMe) step(me, u, 1 / 120); D.step(1 / 120); } assert.ok(D.tMe && D.tFoe, `${i} gegen ${j}: ${D.tMe} ${D.tFoe}`); assert.ok(Math.abs(D.tMe - D.tFoe) < 25, 'Abstand ' + (D.tMe - D.tFoe));
  }
});

test('DeLorean: fährt auf Rädern, hebt auf Wunsch ab, fliegt über den Verkehr und landet wieder', () => {
  const spec = CARS.find((c) => c.id === 'delo'), T = new Track(12), c = newCar(T, spec, false), H = human(); let top = 0;
  const run = (s) => { let u; for (let i = 0; i < s * 120; i++) { if (i % 2 === 0) u = H(c); step(c, u, 1 / 120); assert.ok(c.alt >= 0 && c.alt < HOVER + .4); assert.ok(Math.abs(c.d) < 6); top = Math.max(top, c.v); } };
  run(6); assert.equal(c.alt, 0); assert.equal(c.air, 0); c.up = true; run(3); assert.ok(Math.abs(c.alt - HOVER) < .05 && c.air === 1); assert.ok(Math.abs(c.y - T.at(c.s).y - c.alt) < .01);
  const F = new Traffic(T, 'off'), o = F.spawn(c.s, CARS[0]); o.s = c.s + 1; o.d = c.d; F.place(o); assert.equal(F.step(c, 1 / 120, null), null); // drüber hinweg
  const M = new Mob(T, [CARS[0]], false), m = M.add(c.s, 2, 0); m.d = c.d; M.place(m); assert.equal(M.step(c, 1 / 120, false).length, 0);
  c.up = false; run(3); assert.equal(c.alt, 0); assert.equal(c.air, 0); assert.ok(HOVER > OVER);
  c.up = true; c.harm = 0; run(20); assert.equal(c.harm, 0, 'in der Luft gibt es keine Mauern'); assert.ok(top > JUMP && top < 52, 'Spitze ' + top); assert.ok(spec.top < CARS.find((q) => q.id === 'kaze').top);
});
test('Zeitsprung: gleiche Kurven, andere Landschaft, Höhe ohne Knick und wieder zurück', () => {
  assert.equal(JUMP.toFixed(1), (88 * .44704).toFixed(1));
  for (const race of [false, true]) for (const seed of [2, 77]) {
    const T = new Track(seed, race, 'berg'), base = T.zone; T.ensure(1500); const k = T.nodes.map((n) => n.x), at = 700; let n = 0;
    for (const E of [...ERAS.slice(1), ERAS[0]]) {
      T.shift(zoneOf(E, Math.floor(at / 600), T.biome(at), base), 250, E.west, !!E.day); T.ensure(2000); assert.ok(T.biome(at) && (!E.zones || E.zones.includes(T.biome(at)))); assert.ok(T.nodes.slice(0, k.length).every((q, i) => q.x === k[i]));
      for (let i = 1; i < T.nodes.length; i++) { const g = (T.nodes[i].y - T.nodes[i - 1].y) / 2; assert.ok(Number.isFinite(g) && g < .001 && g > -.09, `${E.year} ${i * 2} ${g}`); if (i > 126) assert.ok(Math.abs(g - (T.nodes[i - 1].y - T.nodes[i - 2].y) / 2) < .0031); } n++;
    } assert.equal(n, 4); assert.equal(T.zone, base); assert.equal(T.biome(at), 'berg'); if (race) assert.equal(T.biome(T.finish), 'stadt');
  }
});

test('Reihenfolge der Autos: die mit Special am Schluss, alte Speicherstände zeigen noch auf dasselbe Auto', () => {
  assert.deepEqual(CARS.map((c) => c.name), ['AE86', 'RX7', 'R32', 'RX7 FC', 'Impreza', 'Miataaaaaaa', 'Kei Truck', 'Twingo', 'DeLorean', 'MadDemon', 'MadTruck']);
  ['hachi', 'kaze', 'oni', 'yuki', 'king', 'miata', 'kei', 'mad', 'delo', 'demon'].forEach((id, i) => { assert.equal(CARS[carAt(i)].id, id); assert.equal(CARS[carAt(id)].id, id); });
  assert.equal(carAt(-1, -1), -1); assert.equal(carAt('weg'), 0); assert.equal(CARS[MAD].id, 'mad');
});

test('Langsame Autos in der gleichen Richtung: Auffahren macht Schaden, danach kommt jedes Auto weiter, wer steht wird nicht gerammt', () => {
  for (const spec of CARS.filter((c) => !c.ram)) for (const lane of [-4, -3, -2.6]) {
    const t = new Track(7), c = newCar(t, { ...spec }, false, lane), F = new Traffic(t, 'low', rng(7)), H = human(.1, true, () => lane); c.s = 6; F.lead = 0; F.next = Infinity; let u, hits = 0, after = 0, stuck = 0;
    for (let k = 0; k < 120 * 90 && !(hits && !F.cars.length); k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); const h = c.harm; step(c, u, 1 / 120); const b = F.step(c, 1 / 120, hits ? null : () => [FLEET[0], 0]); if (b) { hits++; after = c.harm - h; assert.ok(b.car.dir > 0 && b.b < spec.top - 10, 'Wucht ' + b.b); } if (hits) stuck++; assert.ok(Number.isFinite(c.x + c.z + c.v) && Math.abs(c.d) < HALF_W); }
    assert.ok(hits === 1 && after > 0 && after <= .43 && !F.cars.length && stuck < 120 * 7, `${spec.id} auf ${lane}: ${hits} ${after} ${stuck}`);
  }
  const t = new Track(9), c = newCar(t, CARS[0], false, -2.4), F = new Traffic(t, 'off'); c.s = 400; const o = F.spawn(c.s, FLEET[0], 0, 1); o.s = c.s - 25; c.v = 0; const p = t.at(c.s); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.phi = p.a;
  for (let k = 0; k < 1200; k++) assert.ok(!F.step(c, 1 / 120, null), 'von hinten gerammt'); assert.ok(o.v < .5 && c.s - o.s > 4.5);
});

test('Stau: nur bei high, selten, nie auf beiden Fahrbahnen, wer ausweicht kommt durch, wer hineinfährt kommt wieder los', () => {
  const kinds = CARS.filter((c) => !c.ram).map((c, k) => [c, k]); let km = 0, jams = 0; const dirs = new Set(), bad = [];
  for (let i = 0; i < 12; i++) for (const level of i < 2 ? ['medium', 'high'] : ['high']) {
    const spec = kinds[i % kinds.length][0], t = new Track(i + 50), c = newCar(t, { ...spec }, false, -2.4), F = new Traffic(t, level, rng(i + 3)), H = human(.1, true, dodge(F, c)); F.kinds = kinds; let u, n = i, last = 0;
    for (let k = 0; k < 120 * 200; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); const b = F.step(c, 1 / 120, () => [MIX[n++ % MIX.length], 0]); if (b && F.jam.includes(b.car)) bad.push([spec.id, c.s | 0, b.car.dir, c.d]);
      if (F.jam.length && !last) { jams++; dirs.add(F.jam[0].dir); assert.equal(level, 'high'); } last = F.jam.length;
      if (last && k % 6 === 0) { const d = F.jam[0].dir; assert.ok(last <= 10); for (const [q, o] of F.jam.entries()) { assert.ok(o.dir === d && o.d * d < -2 && Math.abs(o.d) + o.spec.box[1] < 5.6); if (q) assert.ok(o.s - F.jam[q - 1].s > o.spec.box[0] + F.jam[q - 1].spec.box[0], 'ineinander'); } assert.ok(F.cars.every((o) => o.s < c.s + 25 || o.crashed), 'andere Fahrbahn nicht frei'); } }
    if (level === 'high') km += c.s / 1000;
  }
  console.log('Stau', jams, 'auf', km.toFixed(0), 'km', bad); assert.ok(dirs.size === 2 && jams / km > .1 && jams / km < .35); assert.ok(bad.length <= jams * .1, 'im Stau getroffen');
  for (const [spec] of kinds) for (const dir of [-1, 1]) { // mitten hinein
    const t = new Track(7), lane = dir < 0 ? 3 : -4, c = newCar(t, { ...spec }, false, lane), F = new Traffic(t, 'high', rng(7)), H = human(.1, true, () => lane); F.kinds = kinds; let u, stuck = 0, hits = 0; c.s = 6; for (let q = 0; q < 50; q++) { F.jam = []; F.block(c.s); if (F.jam[0].dir === dir) break; }
    for (let k = 0; k < 120 * 90 && F.jam.length; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); if (F.step(c, 1 / 120, null)) hits++; if (hits) stuck++; assert.ok(Number.isFinite(c.x + c.z + c.v) && Math.abs(c.d) < HALF_W); } assert.ok(hits > 0 && !F.jam.length && stuck < 120 * 40, `${spec.id} ${dir}: ${hits} ${stuck}`);
  }
  const t = new Track(5), c = newCar(t, CARS[MAD], false, 3), F = new Traffic(t, 'high', rng(5)), M = new Mob(t, kinds.map((q) => q[0]), false), H = human(.1, false, () => 3); F.kinds = kinds; c.s = 60; do { F.jam = []; F.block(c.s); } while (F.jam[0].dir > 0); const all = F.jam.length; let u, n = 0;
  for (let k = 0; k < 120 * 40 && F.jam.length; k++) { t.ensure(c.s + 500); if (k % 2 === 0) u = H(c); step(c, u, 1 / 120); const l = []; M.adopt(c, F, () => 0, l); l.push(...M.step(c, 1 / 120, false)); n += l.filter((e) => e.type === 'hit').length; assert.equal(F.step(c, 1 / 120, null), null); } assert.ok(n >= all - 2, 'MadTruck räumt den Stau: ' + n + ' von ' + all);
});

test('Tag und Nacht: jeder Ort geht zu beiden Zeiten, die Sonne scheint bis vor die Stadt, nachts bleibt es dunkel', () => {
  for (const b of Object.keys(BIOMES)) for (let s = 1; s < 5; s++) for (const race of [false, true]) {
    const t = new Track(s, race, b + ':tag'); t.ensure(3000); assert.equal(t.day, true); if (race) assert.equal(t.sun(t.finish), 0); else { assert.equal(t.sun(2000), 1); t.goHome(1800); assert.equal(t.sun(t.home), 0); assert.equal(t.sun(1500), 1); }
    let p = 1; for (let m = 0; m < t.city; m += 5) { const q = t.sun(m); assert.ok(q <= p && p - q < .05); p = q; }
    const n = new Track(s, race, b + ':nacht'); n.ensure(3000); assert.equal(n.day, false); assert.equal(n.sun(700), 0); if (!race || b !== 'stadt') assert.equal(n.biome(700), b); }
  assert.ok(new Track(4, false, 'strand').day && !new Track(4, false, 'berg').day);
});
test('Meer: am Strand ist die Strasse eben, und auch danach liegt sie nie unter dem Wasser', () => {
  let hits = 0, low = 0; for (let s = 1; s < 60; s++) { const t = new Track(s, false, s % 2 ? ['strand:tag', 'berg:nacht'] : ['strand:nacht', 'berg:nacht']); t.ensure(7000); const N = t.nodes; assert.ok(N.length > 3400);
    for (let i = 0; i < 3400; i += 6) { if (t.biome(i * 2 + 1) !== 'strand') continue; const a = N[i], F = [Math.sin(a.a), -Math.cos(a.a)], L = [-Math.cos(a.a), -Math.sin(a.a)]; for (const b of N.slice(i, i + 420)) assert.ok(b.y <= a.y + 1e-9);
      for (let j = i; j < Math.min(N.length, i + 420); j += 2) { const x = N[j].x - a.x, z = N[j].z - a.z, f = x * F[0] + z * F[1], l = x * L[0] + z * L[1]; if (f >= -1 && f < 13 && l > 25 && l < 336) { hits++; assert.ok(N[j].y > a.y - 1.3, `Seed ${s}: Strasse bei ${j * 2} m unter dem Meer von ${i * 2} m, ${(N[j].y - a.y).toFixed(1)}`); } } }
    low = Math.min(low, N[3400].y); }
  assert.ok(low < -30, 'am Berg geht es bergab'); console.log('Meer geprüft', hits);
});

test('Am Strand regnet es nie: der Regen hört vorher auf, sonst bleibt das Wetter, wie es ist', () => {
  let wet = 0, sand = 0; for (let s = 1; s < 60; s++) { const t = new Track(s, false, 'zufall', true), sky = forecast(s, 'regen'), f = dryBeach(t, sky), g = dryBeach(t, forecast(s, 'zufall'));
    for (let m = 0; m < 6000; m += 20) { const near = [0, 100, 200, 320].some((d) => t.biome(m + d) === 'strand'); if (near) { sand++; assert.ok(!f(m) && !g(m)); } else if (![160].some((d) => t.biome(m + d) === 'strand')) { assert.ok(f(m)); wet++; } } }
  assert.ok(wet > 3000 && sand > 3000); const n = new Track(3, false, 'berg'); assert.ok(dryBeach(n, forecast(3, 'regen'))(500)); const b = new Track(3, false, 'strand', true); assert.ok(!dryBeach(b, forecast(3, 'regen'))(500));
});
test('Motor: schaltet sauber hoch und zurück, reagiert auf Gas, Steigung und Drift', () => {
  const dt = 1 / 60; for (const c of CARS) {
    const m = new Motor(c.id, c); assert.ok(ENGINES[c.id], c.id); let v = 0, ups = 0, downs = 0, last = -9, t = 0; const go = (secs, i, a) => { for (let k = 0; k < secs * 60; k++) { v = Math.max(0, v + a(v) * dt); t += dt; const ev = m.step(dt, { v, brake: false, drift: 0, beta: 0, ...i }); for (const e of ev) { if (e === 'up') ups++; if (e === 'down') downs++; if (e === 'up' || e === 'down') { assert.ok(t - last > .2, c.id + ' schaltet hektisch'); last = t; } } assert.ok(m.rpm >= 0 && m.rpm < 1.05 && m.load >= 0 && m.load <= 1.01 && m.boost >= 0 && m.boost <= 1); } };
    const gas = (v) => c.acc * (1 - (v / c.top) ** 2); go(14, {}, gas); assert.equal(ups, 4, c.id + ' Gänge'); assert.equal(m.gear, 5); assert.ok(m.rpm > .75); const flat = m.load; go(1, { slope: .12 }, () => 0); assert.ok(m.load > flat + .05, 'bergauf mehr Gas');
    ups = 0; const calm = m.rpm; go(1.2, { drift: 1, beta: .5 }, () => 0); assert.ok(m.rpm > calm, 'Räder drehen durch'); assert.ok(m.step(dt, { v, brake: false, drift: -1, beta: -.2 }).includes('kick')); go(3, { brake: true }, () => -c.top / 2.4); assert.ok(downs >= 3 && m.gear === 1 && m.load < .05, c.id + ' zurück'); assert.equal(ups, 0);
    m.step(dt, { v: 0, rev: 1 }); for (let i = 0; i < 20; i++) m.step(dt, { v: 0, rev: 1 }); assert.ok(m.rpm > .8); }
  assert.ok(GEARS.every((g, i) => !i || g > GEARS[i - 1]));
});
test('Reifen: quietschen mit dem Winkel, nass zischen sie, im Sand knirschen sie, in der Luft sind sie still', () => {
  const run = (o) => { const y = new Tyres(), ev = []; for (let i = 0; i < 60; i++) ev.push(...y.step(1 / 60, { v: 30, phi: 0, beta: 0, drift: 0, grip: 10, wet: 0, dust: 0, ...o })); y.ev = ev; return y; };
  const roll = run({}), a = run({ drift: 1, beta: .2 }), b = run({ drift: 1, beta: .45 }), wet = run({ drift: 1, beta: .45, wet: 1 }), sand = run({ drift: 1, beta: .45, dust: .85 }), air = run({ drift: 1, beta: .45, air: true });
  assert.ok(roll.cry < .01 && a.cry > .15 && b.cry > a.cry + .15); assert.ok(b.pitch < a.pitch); assert.ok(wet.cry < b.cry * .2 && wet.spray > .4 && b.spray === 0); assert.ok(sand.cry < b.cry * .2 && sand.grit > .4); assert.ok(air.cry < .01 && air.scrub < .01 && !air.ev.length); assert.deepEqual(b.ev, ['break']);
  const hard = new Tyres(); let phi = 0; for (let i = 0; i < 60; i++) hard.step(1 / 60, { v: 40, phi: (phi += .3 / 60), beta: 0, drift: 0, grip: 10, wet: 0, dust: 0 }); assert.ok(hard.cry > .15, 'am Limit in der Kurve quietscht es leise');
});
test('Klangschleifen: gleich laut, ohne Knackser an der Naht, jeder Motor klingt anders', () => {
  const sum = new Set(); for (const [id, E] of Object.entries(ENGINES)) for (const f of [.1, .45, .84]) { const x = loop(E, E.idle + (E.red - E.idle) * f, 24000); let p = 0, d = 0; for (let i = 0; i < x.length; i++) { p += x[i] ** 2; if (i) d = Math.max(d, Math.abs(x[i] - x[i - 1])); } assert.ok(x.length > 12000 && x.length < 40000); assert.ok(Math.abs(Math.sqrt(p / x.length) - .22) < .001); assert.ok(Math.abs(x[0] - x.at(-1)) <= d * 1.01, id); if (f === .45) sum.add(x[500].toFixed(4)); }
  assert.equal(sum.size, Object.keys(ENGINES).length); const q = squeal(24000); assert.ok(q.every(Number.isFinite) && Math.abs(q[0] - q.at(-1)) < .5);
});

test('Fotokamera: bleibt über dem Boden und vor Häusern und Felswand, zeigt immer auf das Auto, Zoom und Drehen haben Grenzen', () => {
  let n = 0, close = 0; for (let s = 1; s < 14; s++) for (const [place, day] of [['berg', false], ['stadt', false], ['bambus', false], ['vorort', true], ['strand', true], ['reis', true]]) {
    const t = new Track(s, false, place, day); t.ensure(1500); for (let i = 0; i < 60; i++) {
      const at = 200 + i * 15, d = -5 + (i * 7) % 10, p = t.at(at), car = { s: at, d, x: p.x + Math.cos(p.a) * d, z: p.z + Math.sin(p.a) * d, alt: 0 }, e = new Eye(i * .7, .1, i % 2 === 0, i % 5 ? 1 : 1.9); e.drag(i * 31 % 400, i * 53 % 500 - 250); e.zoom(.3 + i % 9 * .4);
      const v = e.view(car, t, p.a + (i % 7 - 3) * .2); assert.ok([v.x, v.y, v.z, v.fov, ...v.at].every(Number.isFinite)); assert.ok(v.fov >= 10 && v.fov <= 92 && v.r <= 19 * 1.9 + .01 && v.r >= 1.5);
      let q = null, b = 1e9; for (let m = Math.max(0, at - 45); m < at + 45; m += .5) { const w = t.at(m), k = Math.hypot(v.x - w.x, v.z - w.z); if (k < b) { b = k; q = w; } } const side = (v.x - q.x) * Math.cos(q.a) + (v.z - q.z) * Math.sin(q.a), [l, r] = SPACE[t.biome(at)] ?? NARROW;
      assert.ok(side > Math.min(l, d - 2.2, t.bay(at) ? -11 : 0) - .8 && side < Math.max(r, d + 2.2) + .8, place + ' ' + side.toFixed(1)); assert.ok(v.y > q.y + .1); n++; if (v.r < e.dist - .1) close++; } }
  assert.ok(n > 4000 && close > 300 && close < n * .8); const e = new Eye(0, .1, false); e.drag(0, 9999); assert.equal(e.tilt, 1.35); e.zoom(100); assert.equal(e.dist, 3); e.zoom(.001); assert.equal(e.dist, 19);
});

test('Eigene Orte: es kommen nur die gewählten zu ihrer Zeit, alle gleich oft, bei Tag und Nacht gemischt geht die Sonne sanft auf und unter', () => {
  const all = Object.keys(BIOMES).flatMap((b) => [code(b, true), code(b, false)]); assert.equal(all.length, 14); assert.deepEqual(chosen([]), ['berg:nacht']); assert.deepEqual(chosen(['stadt', 'quatsch', 'berg']), ['berg:nacht', 'stadt:nacht']); assert.deepEqual(chosen(['strand', 'strand:nacht']), ['strand:tag', 'strand:nacht']); assert.deepEqual(chosen(['stadt:tag'], ['stadt']), ['stadt:tag']);
  assert.deepEqual([timeOf(['strand:tag', 'berg:tag']), timeOf(['strand:nacht']), timeOf(['berg:tag', 'berg:nacht'])], [true, false, 'beide']); const r = rng(99);
  for (let set = 1; set < 220; set++) { const mine = set <= 14 ? [all[set - 1]] : set === 15 ? all : all.filter(() => r() < .15 + (set % 5) * .15); if (!mine.length) continue; const t = new Track(set, false, mine), at = (T, m) => T.biome(m) + (T.sun(m) > .5 ? ':tag' : ':nacht'), b = Array.from({ length: 34 }, (_, i) => at(t, i * ZONE + 300)), n = {}; for (const k of b) n[k] = (n[k] ?? 0) + 1;
    assert.deepEqual(Object.keys(n).sort(), [...mine].sort()); if (timeOf(mine) !== 'beide') assert.ok(Math.max(...Object.values(n)) - Math.min(...Object.values(n)) <= 1); 
    // Blöcke: gleiche Zeit bleibt mindestens drei Orte zusammen, beide Zeiten dauern ähnlich lange, bei mehreren Orten einer Zeit nie zweimal derselbe
    if (timeOf(mine) === 'beide') { const L = [], D = b.map((c) => c.endsWith(':tag')); for (const d of D) if (L.length && L[L.length - 1][0] === d) L[L.length - 1][1]++; else L.push([d, 1]); const full = L.slice(0, -1); assert.ok(full.length >= 1 && full.every(([, k]) => k >= 3), JSON.stringify(L)); for (let i = 1; i < full.length; i++) { const q = full[i][1] / full[i - 1][1]; assert.ok(q > .59 && q < 1.7, JSON.stringify(L)); } }
    for (let i = 1; i < 34; i++) if (b[i] === b[i - 1]) assert.equal(mine.filter((c) => c.split(':')[1] === b[i].split(':')[1]).length, 1);
    const race = new Track(set, true, mine), names = mine.map((c) => c.split(':')[0]), city = names.every((k) => k === 'stadt'); for (let m = 0; m < race.city; m += 60) assert.ok(names.includes(race.biome(m)) && (city || race.biome(m) !== 'stadt')); assert.equal(race.biome(race.finish), 'stadt'); assert.equal(race.sun(race.finish), 0);
    if (set % 6) continue; t.ensure(9000); const one = new Track(set, false, 'berg'); one.ensure(9000); for (let i = 0; i < 4500; i += 9) assert.ok(Math.abs(t.nodes[i].x - one.nodes[i].x) < 1e-9);
    if (set % 4) t.goHome(6000); let p = t.sun(0), y = t.nodes[1].y; for (let m = 2; m < 9000 && (!t.home || m < t.home); m += 2) { const q = t.sun(m), g = t.nodes[m / 2].y - t.nodes[m / 2 - 1].y; assert.ok(Math.abs(q - p) < .03, 'Sonne springt'); assert.ok(g <= 1e-9 && Math.abs(g - y) < .02, 'Knick'); if (t.biome(m) === 'strand') assert.ok(g > -.03, 'Meer schief ' + g); if (m > t.city) assert.equal(q, 0); p = q; y = g; } }
});

test('Perspektiven: jedes Auto hat einen Platz für Fahrer, Haube und Kamera hinten, im Drift dreht der Blick zur Fahrtrichtung', () => {
  assert.deepEqual(VIEWS, ['Chase', 'Fixed', 'Hood', 'Driver']);
  for (const { id, box } of CARS) { const S = SEATS[id]; assert.ok(S, id); const [x, y, z] = S.eye; assert.ok(x > .2 && x < S.w - .2, id + ' sitzt rechts'); assert.ok(y > S.cut[0] + .1 && y < S.roof[0], id + ' Augen zwischen Brett und Dach'); assert.ok(z > S.roof[1] && z < 1 && S.cut[1] < S.roof[1]);
    for (const port of [false, true]) for (const v of [1, 2, 3]) { const q = seat(v, id, 0, port), l = seat(v, id, .7, port), r = seat(v, id, -.7, port); assert.ok([...q.at, q.yaw, q.pitch, q.fov].every(Number.isFinite)); assert.ok(l.yaw <= q.yaw && r.yaw >= q.yaw && Math.abs(l.yaw) < .7); if (v === 1) { assert.ok(q.at[2] > box[0] && q.at[1] > 2.9, id + ' hinten oben'); if (!port) assert.ok(!l.yaw); } } }
  assert.ok(turnOf({ drift: 1, beta: .7, steer: 0 }) < -1 && turnOf({ drift: 0, beta: 0, steer: 1 }) > 1); // Gegenlenken im Drift
});

test('Fotokamera frei: zwei Finger schieben sie überall hin, nie unter den Boden oder neben die Welt, mit Schwung, und heim zum Auto', () => {
  let far = 0; for (let s = 1; s < 9; s++) for (const place of ['berg', 'sakura', 'bambus', 'stadt', 'vorort', 'strand', 'reis']) {
    const t = new Track(s, false, place); t.ensure(4000); const p = t.at(600), car = { s: 600, d: -2, x: p.x - Math.cos(p.a) * 2, z: p.z - Math.sin(p.a) * 2, alt: 0 }, e = new Eye(s, .4, s % 2 === 0), r = (k) => Math.sin(s * 12.9 + k * 78.2); let last = e.view(car, t, p.a);
    for (let i = 0; i < 500; i++) { const g = Math.floor(i / 50); if (i % 50 < 30) { e.shift(r(g) * 26, r(g + .5) * 26); if (g % 3 === 0) e.zoom(1 + r(g + .2) * .05); if (g % 4 === 1) e.drag(r(g + .7) * 12, r(g + .9) * 5); }
      e.roam(1 / 60, [0, 0, 0], i % 50 < 30, car, t, p.a, [0, 1e9]); const v = e.view(car, t, p.a), q = locate(t, v.x, v.z, e.s ?? 600), [lo, hi] = ROAM[place]; assert.ok([v.x, v.y, v.z, v.fov, ...v.at].every(Number.isFinite));
      assert.ok(q.d > lo - 2.6 && q.d < hi + 2.6, place + ' quer ' + q.d.toFixed(1)); assert.ok(v.y > q.q.y + ground(t, q.s, q.d) + .1, place + ' unter dem Boden'); assert.ok(e.o.every((x) => Math.abs(x) < 4000) && v.at[1] < q.q.y + CEIL + 40); last = v; }
    far = Math.max(far, e.moved); assert.ok(e.free); e.home(); assert.ok(!e.free); const b = e.view(car, t, p.a); assert.ok(Math.hypot(b.at[0] - car.x, b.at[2] - car.z) < 1e-9); }
  assert.ok(far > 40, 'kommt weit: ' + far); assert.ok(WASTELAND[0] < 0);
  const t = new Track(3, false, 'reis'); t.ensure(3000); const p = t.at(500), car = { s: 500, d: 0, x: p.x, z: p.z, alt: 0 }, e = new Eye(Math.PI, .3, false); e.dist = 3; for (let i = 0; i < 40; i++) { e.zoom(1.05); e.roam(1 / 60, [0, 0, 0], true, car, t, p.a); } const a = locate(t, car.x + e.o[0], car.z + e.o[2], 500).s; assert.ok(a > 508, 'fliegt nach vorn ' + a); for (let i = 0; i < 60; i++) e.roam(1 / 60, [0, 0, 0], false, car, t, p.a); assert.ok(locate(t, car.x + e.o[0], car.z + e.o[2], 500).s > a + 1, 'Schwung');
});
