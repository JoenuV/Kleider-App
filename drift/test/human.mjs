// Fahrverhalten mit menschlichem Testfahrer: folgt der Strassenmitte, reagiert spät, lenkt grob und bremst nie. Aufruf: node test/human.mjs [auto]
import { Track } from '../src/track.js';
import { CARS, newCar, step, lock } from '../src/physics.js';
const LAG = 12, cl = (v) => Math.max(-1, Math.min(1, v));
// Ein Fahrer mit Gedächtnis: liefert je Schritt (60 Hz) die Eingabe von vor 0.2 s
export function human(LEAD = .1, BRAKE = false, lane = () => 0) {
  const q = []; let drift = false, pp = 0;
  return (c) => {
    const { track: tr, spec, v } = c, w = c.wet ? spec.wet : 1, g = tr.at(c.s + v * LEAD), rel = c.phi - tr.at(c.s).a + (c.phi - pp) * 60 * .2 - (tr.at(c.s + v * .2).a - tr.at(c.s).a), d = c.d - lane(c) + v * rel * .2;
    pp = c.phi; const rate = v * g.k + (cl(-d / Math.max(v, 12) * 1.1) - rel) * 2.2, lat = Math.max(v, 9) * (rate - tr.at(c.s + v * .2).k * v * .36) / w; // nötige Querbeschleunigung
    let far = 0; for (let k = 0; k < 7; k++) far = Math.max(far, Math.abs(tr.at(c.s + v * (.2 + k * .22)).k));
    if (!drift && Math.abs(lat) > spec.grip) drift = true; else if (drift && lat * (c.drift || lat) < spec.slide * .1) drift = false;
    const sg = c.drift || Math.sign(lat), st = drift ? c.fixed ? sg * ((lat * sg) / spec.slide - .52) / .48 : lock(lat / spec.slide) : lat / spec.grip;
    q.push({ steer: drift && !c.drift ? Math.sign(lat) : Math.round(cl(st) * 4) / 4, drift, brake: BRAKE && far * v * v * .64 > spec.slide * w * .95 });
    return q.length > LAG ? q.shift() : { steer: 0 };
  };
}
export function drive(spec, wet = false, LEAD, BRAKE) {
  let hits = 0, hard = 0, m = 0, t = 0, wall = 0, wob = 0, top = 0, brk = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const tr = new Track(seed), c = newCar(tr, spec, wet), h = human(LEAD, BRAKE); let last = 0;
    for (let i = 0; i < 60 * 60; i++) {
      tr.ensure(c.s + 500); const u = h(c);
      step(c, u, 1 / 60); wob += Math.abs(c.steer - last); last = c.steer; if (c.touch) wall++; if (u.brake) brk++; if (c.hit) { hits++; if (c.hit > 5) hard++; } top = Math.max(top, c.v); t += 1 / 60;
    } m += c.s;
  }
  return { schnitt: Math.round(m / t * 3.6), spitze: Math.round(top * 3.6), aufprallProKm: +(hits / m * 1000).toFixed(2), hart: +(hard / m * 1000).toFixed(2), wandProzent: +(wall / 60 / t * 100).toFixed(1), unruhe: +(wob / t).toFixed(2), bremse: Math.round(brk / 60 / t * 100) };
}
if (process.argv[1].endsWith('human.mjs')) for (const s of CARS) if (!process.argv[2] || process.argv[2] === s.id) console.log(s.id.padEnd(6), JSON.stringify(drive(s)), 'nass', JSON.stringify(drive(s, true)));
