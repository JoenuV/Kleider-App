import { HALF_W } from './track.js';
import { SCENE } from './biome.js';

// Werte in SI. grip/slide = Querbeschleunigung im Griff bzw. im Drift.
// stats: 1-10 für die Anzeige in der Garage.
// Reihenfolge in der Garage: zuerst die Strassenautos von stark bis gemütlich, dann der übertriebene Twingo,
// zuletzt die drei mit eigenem Special. Gespeichert wird die id, die Reihenfolge darf sich also ändern
export const CARS = [
  // die Legende vom Pass: nicht mehr Endtempo als der RX7 FC, aber in den Kurven allen ausser dem Twingo überlegen und im Regen kaum langsamer
  { id: 'hachi', box: [2.1, .88], name: 'AE86', kind: 'Downhill legend', note: 'Delivers tofu. Unbeatable in corners.',
    top: 54, acc: 15, grip: 16, slide: 28, angle: 0.74, wet: 0.95, brake: 26, calm: 15, stats: [9, 9, 10, 10] },
  // Gegenstück zum AE86: mehr Leistung und Endtempo, weniger Griff. Trocken etwa gleich schnell, im Regen dahinter
  { id: 'kaze', box: [2.1, .93], name: 'RX7', kind: 'Twin-turbo rotary', note: 'Raw power, huge angles. Hates rain.',
    top: 55, acc: 16.5, grip: 10.2, slide: 24.5, angle: 0.8, wet: 0.82, brake: 24, calm: 15, stats: [10, 10, 8, 10] },
  // der dritte Stern vom Pass: Allrad mit viel Druck und Griff, auch nass stark, dafür schwer und nur mit kleinem Winkel
  { id: 'r32', box: [2.17, .94], name: 'R32', kind: 'AWD twin-turbo', note: 'Black beast. Launches hard, hates big angles.',
    top: 55, acc: 16.8, grip: 12.6, slide: 21.5, angle: 0.52, wet: 0.93, brake: 25, calm: 15, stats: [10, 10, 9, 4] },
  { id: 'oni', box: [2.12, .92], name: 'RX7 FC', kind: 'Turbo coupe', note: 'Fast and heavy. Start your drifts early.',
    top: 54, acc: 12, grip: 8.8, slide: 18, angle: 0.58, wet: 0.74, stats: [9, 9, 5, 5] },
  { id: 'yuki', box: [2.14, .91], name: 'Impreza', kind: 'AWD rally sedan', note: 'Glued to the road, even in the rain.',
    top: 49, acc: 11.5, grip: 11, slide: 18.8, angle: 0.48, wet: 0.95, stats: [7, 8, 10, 3] },
  { id: 'miata', box: [1.98, .88], name: 'Miataaaaaaa', kind: 'Open-top roadster', note: 'Good at everything, bad at nothing.',
    top: 48.5, acc: 10.6, grip: 9.8, slide: 19.4, angle: 0.64, wet: 0.83, stats: [7, 7, 7, 7] },
  { id: 'kei', box: [1.7, .79], name: 'Kei Truck', kind: 'Mid-engine mini truck', note: 'Slow on the straights, slides like a toy.',
    top: 43.5, acc: 9.6, grip: 9.6, slide: 19.8, angle: 0.72, wet: 0.78, stats: [4, 4, 7, 9] },
  // absichtlich viel zu stark. calm = Lenkung bleibt unter diesem Tempo sanft, line = bremst vor Kurven selbst auf fahrbares Tempo
  { id: 'king', box: [1.72, .86], name: 'Twingo', kind: 'Pocket rocket', note: 'Overpowered. Long live the king.',
    top: 78, acc: 26, grip: 24, slide: 34, angle: 0.62, wet: 1, brake: 32, calm: 26, line: 0.75, stats: [10, 10, 10, 10] },
  // fährt auf Rädern, fly: kann auf Knopfdruck abheben (glide). Zeitsprung bei 88 Meilen pro Stunde: main.js (flux) und time.js
  { id: 'delo', box: [2.16, 1.03], fly: true, name: 'DeLorean', kind: 'Flying time machine', note: 'Can lift off. Hit 88 mph to jump in time.',
    top: 46, acc: 10.5, grip: 9, slide: 19.4, angle: 0.72, wet: 0.84, brake: 22, calm: 15, stats: [6, 6, 7, 9] },
  // Endzeit-Auto: rammt wie der MadTruck, aber schnell und ohne Anhänger (tough: Mauern schaden weniger)
  { id: 'demon', box: [2.72, 1.13], ram: true, tough: 0.65, name: 'MadDemon', kind: 'Wasteland muscle', note: 'Blown V8 with spikes. Rams and drifts.',
    top: 56, acc: 17.5, grip: 9.4, slide: 21.5, angle: 0.72, wet: 0.84, brake: 24, calm: 16, stats: [10, 10, 6, 9] },
  // Sattelzug: tow = Anhänger (Kupplung hinter der Mitte, Kupplung bis Achse, bis Heck, halbe Breite), ram = schleudert andere Autos weg, ohne selbst Schaden zu nehmen
  { id: 'mad', box: [2.8, 1.16], tow: { hitch: 1.5, axle: 4.6, tail: 6.35, w: 1.12 }, ram: true, name: 'MadTruck', kind: 'War machine', note: 'Rams everything off the road.',
    top: 47, acc: 11, grip: 10, slide: 19, angle: 0.4, wet: 0.92, brake: 21, calm: 14, stats: [6, 7, 7, 4] },
];
// Bis Dezember 2026 wurde die Nummer in dieser alten Reihenfolge gespeichert
const OLD = ['hachi', 'kaze', 'oni', 'yuki', 'king', 'miata', 'kei', 'mad', 'delo', 'demon'];
export const carAt = (v, none = 0) => { const i = CARS.findIndex((c) => c.id === (typeof v === 'number' ? OLD[v] : v)); return i < 0 ? none : i; };
export const MAD = CARS.findIndex((c) => c.id === 'mad');
// Womit der Gegenverkehr unterwegs ist: zwei weisse Kastenwagen und zwei blaue Mini-Pritschen, jeder mit eigenem Modell
const TRUCK = { id: 'truck', box: [2.45, .97] }, KEI = CARS.find((c) => c.id === 'kei');
export const FLEET = [TRUCK, KEI, TRUCK, KEI];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

// phi = Fahrtrichtung, beta = Driftwinkel (Karosserie = phi + beta), s/d = Lage auf der Strecke
export const START = 6, LONG = 15; // Startplatz; mit Anhänger weiter vorne, damit er ganz auf der Strecke steht
export function newCar(track, spec, wet, d = 0, s = spec.tow ? LONG : START) {
  const p = track.at(s);
  return hitch({ track, spec, wet: +wet, x: p.x + Math.cos(p.a) * d, y: p.y, z: p.z + Math.sin(p.a) * d, phi: p.a, beta: 0, v: 0, s, d, steer: 0,
    drift: 0, driftT: 0, manji: 0, flick: 0, glide: 0, sway: 0, idle: 0, swung: false, peak: 0, fixed: false, spin: 0, whirl: 0, whip: 0, wayL: 9, wayR: 9, spinT: 0, alt: 0, climb: 0, air: 0, spun: 0, back: 0, valet: false, pit: 0, served: -1, flipT: 0, held: 9, sweep: 0, side: 0, aim: 0, turn: 0, boost: 0, hit: 0, braking: false, k: 0, gap: 9, touch: 0, touchAt: 0, harm: 0, rest: 0 });
}
// Anhänger: psi = seine Richtung, c.tow.b = sein Rechteck für Zusammenstösse. hitch() stellt ihn gerade hinter das Auto
export function hitch(c) {
  if (!c.spec.tow) return c;
  c.tow ??= { b: { track: c.track, spec: { box: [(c.spec.tow.tail + 0.6) / 2, c.spec.tow.w] }, beta: 0 } }; c.tow.psi = c.tow.kin = c.phi + c.beta; tow(c, 0, true); return c;
}
// Die Achse folgt der Kupplung wie an einer Schnur (kin). Dazu schleudert das Heck nach aussen (out): die Fliehkraft zieht,
// eine weiche Feder hält dagegen, darum schwingt es nach und schlägt beim Richtungswechsel um. Das Heck bleibt zwischen den Mauern
// Wohin die Nase zeigt: Fahrtrichtung, Driftwinkel und Pirouette
export const head = (c) => c.phi + c.beta + (c.spin || 0);

export function tow(c, dt, fresh = false) {
  const t = c.tow; if (!t) return; const w = c.spec.tow, h = head(c), hx = c.x - Math.sin(h) * w.hitch, hz = c.z + Math.cos(h) * w.hitch;
  if (fresh || !(Math.hypot(hx - t.ax, hz - t.az) < w.axle * 2)) { t.kin = t.psi; t.ax = hx - Math.sin(t.psi) * w.axle; t.az = hz + Math.cos(t.psi) * w.axle; t.out = t.whip = t.pull = t.touch = 0; t.last = c.phi; }
  const kin = Math.atan2(hx - t.ax, t.az - hz); t.kin = h + clamp(Math.atan2(Math.sin(kin - h), Math.cos(kin - h)), -0.8, 0.8);
  if (dt > 0) {
    t.pull += (clamp((c.v * (c.phi - t.last)) / dt, -24, 24) - t.pull) * (1 - Math.exp(-dt * 12)); t.last = c.phi; const goal = clamp(t.pull * (c.drift ? 0.038 : 0.02), -0.72, 0.72) * Math.min(1, c.v / 12);
    t.whip += ((goal - t.out) * 26 - t.whip * 3.4) * dt; t.out += t.whip * dt;
  }
  let psi = h + clamp(t.kin + t.out - h, -1, 1);
  const p = c.track.at(Math.max(0, c.s - w.hitch - w.tail)), end = (hx - Math.sin(psi) * w.tail - p.x) * Math.cos(p.a) + (hz + Math.cos(psi) * w.tail - p.z) * Math.sin(p.a), lim = WALL - w.w, wide = lim + c.track.bay(c.s - w.hitch - w.tail), over = end > lim ? end - lim : end < -wide ? end + wide : 0;
  t.touch = Math.sign(over); if (over) { psi += Math.asin(clamp(over / w.tail, -0.9, 0.9)); t.out = psi - t.kin; if (t.whip * over < 0) t.whip *= -0.35; } // Heck prallt von der Mauer ab
  const b = t.b, m = b.spec.box[0] - 0.6; t.psi = psi; t.ax = hx - Math.sin(t.kin) * w.axle; t.az = hz + Math.cos(t.kin) * w.axle; b.phi = psi; b.v = c.v; b.x = hx - Math.sin(psi) * m; b.z = hz + Math.cos(psi) * m; b.s = Math.max(0, c.s - w.hitch - m); const q = c.track.at(b.s); b.d = (b.x - q.x) * Math.cos(q.a) + (b.z - q.z) * Math.sin(q.a);
}

// Zwei Fahrarten, wählbar unter «Settings / Drift». Beide stellen Winkel (beta) und Fahrtrichtung (phi), alles andere ist gleich.
// Drift zu Ende: zu langsam oder Taste losgelassen, nach langem Drift mit Schub
function leave(c, input) {
  if (c.v < 8) c.drift = 0;
  else if (!input.drift) {
    if (c.driftT > 0.9) c.boost = Math.min(1.5, c.driftT * 0.45);
    c.drift = 0;
  }
}

function free(c, input, dt, w) {
  const { spec, track } = c;
  // Freier Drift: der Daumen gibt den Winkel stufenlos vor, von ganz links bis ganz rechts. Die Seite wechselt von selbst,
  // sobald der Lenker über die Mitte geht. Wer den Lenker loslässt, behält den Winkel (glide) und rutscht der Strasse nach
  const even = 1 - ramp(0.002, 0.008, Math.max(Math.abs(c.k), Math.abs(track.at(c.s + c.v * 0.5).k)));
  c.manji = Math.max(0, c.manji - dt); c.idle = Math.abs(input.steer) < 0.08 ? c.idle + dt : 0;
  if (c.drift) {
    c.driftT += dt; c.peak = Math.max(c.peak, c.beta * c.drift);
    if (input.drift && c.steer * c.drift < -0.12) { c.drift = -c.drift; c.swung = c.peak > spec.angle * 0.4; c.peak = 0; if (c.swung) c.manji = MANJI; }
    if (c.swung && c.peak > spec.angle * 0.4) { c.flick = 1; c.swung = false; } // zählt, wenn das Heck auf der neuen Seite angekommen ist
    leave(c, input);
  }
  c.glide = ease(c.glide, c.drift && c.driftT > 0.15 && c.idle > 0.13 ? 1 : 0, 9, dt);
  const s = c.steer, want = c.drift ? spec.angle * (1.38 * s * (1.35 - 0.35 * Math.abs(s)) * (1 - c.glide) + 0.95 * c.drift * c.glide) * (1 + 0.12 * c.wet) : s * 0.07;
  // Das Heck ist träge wie ein Pendel: es nimmt Schwung auf und wird weich abgefangen
  const om = c.drift ? 8.5 : 9 - 2 * c.wet; c.aim = ease(c.aim, want, 22, dt); c.turn += (om * om * (c.aim - c.beta) - 1.75 * om * c.turn) * dt; c.beta += c.turn * dt;

  // Kurvenfahrt: im Griff schiebt das Auto bei Tempo über die Vorderräder.
  // Im Drift in die Kurve hinein zieht es wie eh und je. Auf der Geraden (even) und gegen die Kurve (away) schiebt es nur sanft zur Seite,
  // und nach einem Umschwung (sway) schwingt fast nur die Karosserie, der Weg folgt der Strasse
  c.sway = c.drift ? ease(c.sway, Math.min(1, c.manji / 0.6), 8, dt) : 0;
  const sway = c.sway, away = c.drift ? ramp(0, 0.35, -s * Math.sign(c.k)) * (1 - even) : 0, soft = Math.max(even, away);
  const wide = c.drift ? spec.slide * pull(s) * (1 - c.glide) * (1 - 0.75 * soft) : s * spec.grip * (1 + (track.fly ? 1.4 : 0.9) * c.air);
  const lat = wide + (s * Math.min(5, spec.slide * 0.3) - wide) * sway;
  let rate = (lat * w) / Math.max(c.v, spec.calm ?? 9);
  rate = clamp(rate, -1.1, 1.1) * Math.min(1, c.v / 6);
  c.phi += (rate + c.k * c.v * (0.36 + Math.max(0.64 * sway, 0.34 * Math.max(c.glide, away)))) * dt;
  if (sway > 0.01) { const q = track.at(c.s), d = clamp(-c.d * 0.07, -0.22, 0.22); c.phi += (q.a + d - c.phi) * Math.min(1, 3.4 * sway * dt); }
  const keep = c.drift ? Math.max(c.glide * (0.6 + 4.9 * even), 1.6 * soft) * (1 - sway) : 0;
  if (keep > 0.01) { const q = track.at(c.s), d = clamp(-c.d * 0.03, -0.1, 0.1); c.phi += (q.a + d - c.phi) * Math.min(1, keep * dt); }
}

// Fester Drift (c.fixed): der Lenker wählt nur die Seite, das Auto stellt sich von selbst voll quer. swipe = wie schnell der Lenker gerade wandert
function fixed(c, input, dt, w, swipe) {
  const { spec, track } = c;
  if (c.drift) {
    c.driftT += dt;
    c.flipT = c.steer * c.drift < -0.85 ? c.flipT + dt : 0; // nur voller Gegeneinschlag dreht um, leichter hält den geraden Drift
    // Hin und her: wer den Lenker in einem Zug von einer Seite auf die andere zieht, ob weich oder schnell, schwingt das Heck hinüber (flick).
    // Bleibt der Lenker unterwegs stehen, wird es ein gerader Drift, erst voller Einschlag dreht dann nach einer Weile um
    c.held = c.steer * c.drift > 0.4 ? 0 : c.held + dt; c.manji = Math.max(0, c.manji - dt); c.peak = Math.max(c.peak, c.beta * c.drift);
    const flick = input.drift && c.steer * c.drift < -0.73 && c.held < 0.7 && c.peak > spec.angle * 0.4;
    if (flick || (input.drift && c.flipT > 0.28)) { c.drift = -c.drift; c.flipT = c.peak = 0; if (flick) { c.flick = 1; c.manji = MANJI; c.held = 0; } }
    leave(c, input);
  }
  const into = c.steer * c.drift; // 1 = eindrehen, -1 = gegenlenken
  // Gerader Drift (glide 0..1): leicht gegenlenken, oder auf gerader Strasse einfach den Lenker loslassen. Das Auto bleibt quer und rutscht geradeaus
  const even = 1 - ramp(0.002, 0.008, Math.max(Math.abs(c.k), Math.abs(track.at(c.s + c.v * 0.5).k)));
  c.glide = ease(c.glide, c.drift && c.driftT > 0.15 ? Math.max(ramp(0.15, 0.35, -into), even * (1 - ramp(0.1, 0.3, into))) : 0, 9, dt);
  // Solange der Lenker hinüberwandert (sweep 0..1), kommt das Heck schon mit, darum fliesst der Umschwung statt zu springen
  c.sweep = ease(c.sweep, c.drift && c.held < 0.7 ? ramp(0.8, 2.2, -swipe * c.drift) : 0, 14, dt);
  const stay = 1 + 0.38 * Math.max(into, -0.1 - 0.9 * (1 - c.glide)), turn = c.drift ? stay + ((into > 0 ? 0.6 + 0.78 * into : 0.6 + 1.2 * into) - stay) * c.sweep : 0;
  const want = c.drift ? c.drift * spec.angle * turn * (1 + 0.12 * c.wet) : c.steer * 0.07;
  // Das Heck ist träge wie ein Pendel: es nimmt Schwung auf und wird weich abgefangen
  const om = c.drift ? 9.5 - 3 * Math.max(c.sweep, Math.min(1, c.manji / 0.6)) : 9 - 2 * c.wet; c.aim = ease(c.aim, want, 22, dt); c.turn += (om * om * (c.aim - c.beta) - 1.75 * om * c.turn) * dt; c.beta += c.turn * dt;

  // Kurvenfahrt: im Griff schiebt das Auto bei Tempo über die Vorderräder
  // Beim Hin und Her (sway 0..1) schwingt nur die Karosserie, der Weg folgt der Strasse und pendelt leicht mit dem Lenker
  c.side = c.drift ? ease(c.side, c.drift, 7, dt) : 0; c.sway = c.drift ? ease(c.sway, Math.max(Math.min(1, c.manji / 0.45), c.sweep * (1 - ramp(0, 0.6, into))), 10, dt) : 0;
  const sway = c.sway, wide = c.drift ? spec.slide * (0.52 * c.side + 0.48 * c.steer) * (1 - c.glide) * (1 - 0.45 * even) : c.steer * spec.grip * (1 + (c.track.fly ? 1.4 : 0.9) * c.air);
  const lat = wide + (c.steer * Math.min(5, spec.slide * 0.3) - wide) * sway;
  let rate = (lat * w) / Math.max(c.v, spec.calm ?? 9);
  rate = clamp(rate, -1.1, 1.1) * Math.min(1, c.v / 6);
  c.phi += (rate + c.k * c.v * (0.36 + Math.max(0.64 * sway, 0.34 * c.glide))) * dt;
  if (sway > 0.01) { const q = track.at(c.s), d = clamp(-c.d * 0.07, -0.22, 0.22); c.phi += (q.a + d - c.phi) * Math.min(1, 3.4 * sway * dt); }
  if (c.drift && c.glide > 0.01) { const q = track.at(c.s), d = clamp(-c.d * 0.03, -0.1, 0.1); c.phi += (q.a + d - c.phi) * Math.min(1, c.glide * (1 - sway) * (0.6 + 4.9 * even) * dt); }
}

// Pirouette: ohne Drift den Lenker abrupt von einem Anschlag zum anderen reissen dreht das Auto einmal ganz herum (360). Wer den Lenker
// dort hält, bleibt bei 180 Grad stehen und rutscht rückwärts, beim Loslassen dreht das Auto fertig. Mit Anhänger geht das nicht.
// Zählt nur mit dem Daumen oder der Maus (input.thumb), Tasten springen immer. Taste E löst es dort direkt aus
const RIP = 0.2; // so viele Sekunden darf der Weg von Anschlag zu Anschlag höchstens dauern
const TAU = Math.PI * 2, WHIRL = 4.3; // WHIRL: Drehtempo in rad/s, ein 360 dauert so gut anderthalb Sekunden
function twirl(c, input, dt) {
  c.spun = 0; const u = input.steer; let rip = 0; c.wayL = u < -0.75 ? 0 : c.wayL + dt; c.wayR = u > 0.75 ? 0 : c.wayR + dt;
  if (input.thumb && !input.drift && !c.spin && ((u > 0.75 && c.wayL < RIP) || (u < -0.75 && c.wayR < RIP))) { rip = Math.sign(u); c.wayL = c.wayR = 9; }
  if (rip) c.whip = rip; else if (u * c.whip < 0.55) c.whip = 0;
  const press = !!input.spin || !!c.whip, fresh = press && !c.pressed; c.pressed = press;
  if (!c.spin) {
    if (!fresh || c.spec.tow || c.v < 11 || c.pit || c.rest) return;
    c.whirl = (c.whip || c.drift || Math.sign(c.steer) || 1) * 0.5; c.back = c.spinT = 0; c.halfway = c.foul = c.undo = false;
  }
  c.spinT += dt; if (input.drift && c.spinT < 0.2) c.undo = true; // gleich darauf Drift gedrückt: es war nur der Schwung in die Kurve
  if (c.undo) { c.whirl = 0; c.spin = ease(c.spin, 0, 9, dt); if (Math.abs(c.spin) < 0.01) c.spin = 0; return; }
  const sg = Math.sign(c.spin) || Math.sign(c.whirl) || 1, at = Math.abs(c.spin), stay = press && c.v > 6 && at < Math.PI + 0.3 && !c.pit, err = (stay ? Math.PI : TAU) - at;
  c.whirl = ease(c.whirl, sg * Math.min(WHIRL, err * 5 + (stay ? 0 : 1.2)), at < 1.5 ? 11 : 24, dt); c.spin += c.whirl * dt; if (c.hit) c.foul = true;
  if (stay && err < 0.2) { c.back += dt; if (c.back > 0.25 && !c.halfway) { c.halfway = true; if (!c.foul) c.spun = 180; } }
  if (Math.abs(c.spin) >= TAU - 0.02) { c.turn += sg * 6; c.spin = c.whirl = 0; // das Heck schwingt noch einmal nach
    if (!c.halfway && !c.foul) c.spun = 360; }
}
// Ausserhalb von step (Ziel, Garage): eine angefangene Pirouette zu Ende drehen
export function settle(c, dt) { if (!c.spin) return; const to = Math.round(c.spin / TAU) * TAU; c.spin += (to - c.spin) * (1 - Math.exp(-5 * dt)); if (Math.abs(to - c.spin) < 0.005) c.spin = 0; }

// Tankstelle (valet, nur das Auto des Spielers): wer auf den Platz fährt oder davor ohne Drift nach links zieht, wird
// weich abgebremst, an der Leitplanke vorbei hineingeführt und steht am Schluss gerade vor den Zapfsäulen
const PIT = 32;
function arrive(c) {
  if (!c.valet || c.pit || c.air || c.d > -2) return;
  const k = Math.floor((c.s + 26) / SCENE), left = k * SCENE + PIT - c.s; if (k === c.served || left < 2 || (c.v * c.v) / (2 * left) > 75 || c.track.scene(k) !== 'tank') return;
  if (c.d < -HALF_W - 0.4 || (!c.drift && !c.spin && c.steer < -0.25 && c.phi - c.track.at(c.s).a < -0.06)) { c.pit = k * SCENE + PIT; c.brake = Math.max(16, (c.v * c.v) / (2 * left)); }
}
function park(c, dt) {
  const { track } = c, left = Math.max(0, c.pit - c.s), q = track.at(c.s), far = Math.min(Math.max(4, c.v * 0.3), Math.max(2, left)), side = -Math.min(HALF_W + 4.4, HALF_W + Math.min(track.bay(c.s + far), track.bay(c.s + 3)) - c.spec.box[1] - 0.45);
  c.drift = c.boost = c.glide = c.sway = 0; c.braking = true; c.steer = ease(c.steer, 0, 8, dt);
  c.aim = ease(c.aim, 0, 12, dt); c.turn += (64 * (c.aim - c.beta) - 14 * c.turn) * dt; c.beta += c.turn * dt;
  c.v = Math.min(c.v < 8 ? c.v + 14 * dt : c.v, Math.sqrt(2 * c.brake * left), left * 5 + 0.2);
  c.phi = ease(c.phi, q.a + clamp((side - c.d) / far, -0.5, 0.5) * Math.min(1, left / 5), 11, dt);
  if (c.v < 0.3) { c.v = 0; c.served = Math.floor(c.s / SCENE); c.pit = 0; c.rest = 1; }
}

// Himmel-Level (track.fly): in der Luft gibt es keine Mauern, die Bahn hält das Auto weich zwischen den Lichterketten.
// air 0..1 = wie frei es fliegt, alt = Höhe über der Bahn (input.lift: Daumen hoch oder runter)
const LANE_FLY = 11;
function soar(c, input, p, dt) {
  const up = c.track.lift(c.s); c.air = ramp(0.3, 6, up); const wide = 3.6 + (LANE_FLY - 3.6) * ramp(20, 45, up), room = 5.6 * ramp(60, 95, up);
  c.climb = ease(c.climb, clamp(input.lift ?? 0, -1, 1) * 9.5, 5, dt); const to = c.alt + c.climb * dt; c.alt = clamp(to, -room, room); if (c.alt !== to) c.climb = 0;
  if (c.air) keep(c, p, wide, dt);
}
function keep(c, p, wide, dt) {
  const over = Math.abs(c.d) - (wide - 2.5); if (over > 0) { const sg = Math.sign(c.d), k = Math.min(1, over / 2.5); if ((c.phi - p.a) * sg > -0.12) c.phi += (p.a - sg * 0.12 - c.phi) * Math.min(1, (2 + 14 * k * k) * dt); }
  const out = Math.abs(c.d) - wide; if (out > 0) { const m = Math.sign(c.d) * out * Math.min(1, 9 * dt); c.x -= Math.cos(p.a) * m; c.z -= Math.sin(p.a) * m; c.d -= m; }
}

// Abheben im normalen Spiel (spec.fly): up = gewünscht. Steigt weich auf HOVER und gleitet dort über dem Verkehr, etwas langsamer als auf Rädern
export const HOVER = 2.75, OVER = 1.8; // OVER: ab dieser Höhe berührt es andere Autos nicht mehr
export function glide(c, p, dt) {
  const to = c.up && !c.pit && !c.rest ? HOVER : 0; if (!to && !c.alt) { c.air = c.climb = 0; return; }
  c.climb += (9 * (to - c.alt) - 5.6 * c.climb) * dt; c.alt = Math.max(0, c.alt + c.climb * dt); if (!to && c.alt < 0.03) c.alt = c.climb = 0;
  c.air = ramp(0.2, 1.5, c.alt); if (c.air) keep(c, p, 4.8, dt);
}

export function step(c, input, dt) {
  const { spec, track } = c;
  const w = 1 + (spec.wet - 1) * c.wet * (1 - c.air); // wet: 0 trocken bis 1 nass, dazwischen trocknet die Strasse
  const s0 = c.steer; c.steer = ease(c.steer, c.spin && !c.undo ? 0 : clamp(input.steer, -1, 1), 11, dt); const swipe = (c.steer - s0) / dt;
  c.hit = 0; c.flick = 0;
  c.braking = !!input.brake; twirl(c, input, dt);
  // Auf dem Rastplatz bis zum Stillstand gebremst: das Auto bleibt geparkt, bis man nach dem Loslassen wieder lenkt oder Drift drückt
  if (c.rest) {
    const go = input.drift || Math.abs(input.steer) > 0.4; if (!input.brake && !go) c.rest = 2;
    if (c.rest === 2 && go) c.rest = 0; else { c.turn = c.aim = c.v = c.drift = c.touch = c.boost = 0; c.beta = ease(c.beta, 0, 5, dt); if (c.track.scene(Math.floor(c.s / SCENE)) === 'tank') c.harm = Math.max(0, c.harm - dt / 3.5); tow(c, dt); return; } // an der Tankstelle wird repariert
  }

  arrive(c); if (c.pit) park(c, dt); else {
    // Drift einleiten, Richtung wechseln, beenden
    if (!c.drift && input.drift && Math.abs(c.steer) > 0.15 && c.v > 11) {
      c.drift = Math.sign(c.steer); c.driftT = 0; c.manji = c.peak = c.idle = c.flipT = 0; c.swung = false; c.held = 9; c.side = c.drift;
    }
    (c.fixed ? fixed : free)(c, input, dt, w, swipe);
    if (c.spin) { // Beim Drehen hilft die Strasse mit, beim langen Rückwärtsrutschen immer weniger. Dazu schleudert es das Auto erst zur einen, dann zur anderen Seite (fling)
      const q = track.at(c.s), sg = Math.sign(c.spin), room = clamp((HALF_W - 2.3 - c.d * sg * Math.sign(Math.sin(Math.abs(c.spin) + 0.8))) / 3, 0, 1), fling = c.undo ? 0 : 0.17 * sg * Math.sin(Math.min(TAU, Math.abs(c.spin) + 0.8)) * room, d = clamp(-c.d * 0.06, -0.2, 0.2) + fling;
      c.phi += (q.a + d - c.phi) * Math.min(1, 4.2 * (1 - ramp(1.2, 3, c.back)) * dt);
    }

    // Einlenken ohne Anschlag: in der ersten Sekunde eines Drifts nähert sich das Auto der Mauer auf der Innenseite nur weich,
    // so bleibt Platz für den ersten Schwung. Wer länger voll einschlägt, trifft sie trotzdem
    if (c.drift && c.driftT < 1.5) {
      const q = track.at(c.s), e = reach(c, q), room = Math.max(0, (c.drift > 0 ? WALL - e.right : -e.out) - 0.15), over = (c.phi - q.a) * c.drift - (room * 2.6) / Math.max(c.v, 9);
      if (over > 0) c.phi -= c.drift * over * Math.min(1, 14 * (1 - ramp(0.9, 1.5, c.driftT)) * dt);
    }

    // Längsdynamik
    c.boost = Math.max(0, c.boost - dt);
    const top = (c.drift ? spec.top * 0.74 : spec.top + (c.boost > 0 ? 5 : 0)) + (track.fly ? 8 : -4) * c.air;
    let a = spec.acc * (c.boost > 0 ? 1.7 : 1) * (1 - (c.v / top) ** 2);
    if (c.drift) a = Math.max(a, -5) - 1.2;
    if (c.spin) a = Math.min(a, 0) - 5; // quer und rückwärts kostet Tempo
    if (spec.line) { // Fahrhilfe: schaut etwa eine Sekunde voraus
      let k = 0; for (let i = 0; i < 6; i++) k = Math.max(k, Math.abs(track.at(c.s + c.v * i * 0.2).k));
      const safe = Math.sqrt((spec.slide * spec.line * w) / Math.max(k * 0.64, 1e-4));
      if (c.v > safe) a = Math.min(a, -Math.min(spec.brake, (c.v - safe) * 5));
    }
    if (input.brake) a = -(spec.brake ?? 17) * w;
    c.v = Math.max(0, c.v + a * dt);
  }

  c.x += Math.sin(c.phi) * c.v * dt;
  c.z -= Math.cos(c.phi) * c.v * dt;
  project(c);

  // Leitplanke und Mauer: gerechnet wird mit den vier Ecken des gedrehten Autos
  const p = track.at(c.s); c.touch = 0;
  const push = () => {
    const e = reach(c, p), over = beyond(e);
    c.gap = over ? 0 : Math.min(WALL - e.right, -e.out);
    if (over) { c.x -= Math.cos(p.a) * over; c.z -= Math.sin(p.a) * over; c.d -= over; c.touch = Math.sign(over); c.touchAt = over > 0 ? e.rightAt : e.outAt; }
  };
  if (track.fly) soar(c, input, p, dt); else if (spec.fly) glide(c, p, dt);
  if (c.air > 0.02) c.gap = 9; else push();
  if (c.touch) {
    const at = c.s + c.touchAt, along = p.a + (c.touch < 0 ? Math.atan((track.bay(at - 1) - track.bay(at + 1)) / 2) : 0), rel = c.phi - along; // Richtung der Wand, am Rastplatz steht sie schräg
    if (rel * c.touch > 0) {
      const impact = c.v * Math.sin(Math.min(1.5, Math.abs(rel))) * (c.touch < 0 && track.bay(at) ? 0.4 : 1); // Leitplanke an Ein- und Ausfahrt ist gutmütig
      c.phi = along - rel * 0.25;
      c.v *= 1 - clamp(impact * 0.075, 0.005, 0.6);
      if (impact > 2.2) { c.hit = impact; harm(c, impact * 0.012 * (spec.tough ?? 1)); c.drift = 0; c.boost = 0; c.beta *= 0.3; c.turn = c.aim = 0; }
      push(); // der Aufprall dreht das Auto, die Ecken nochmals prüfen
    } else c.v *= 1 - 0.35 * dt; // Heck streift nur
  }
  c.k = p.k; c.y = p.y + c.alt; tow(c, dt); if (c.braking && c.v < 0.3 && c.d < -HALF_W - 1 && track.bay(c.s) > 3) c.rest = 1;
}

// Schaden 0..1: ab SMOKE raucht der Motor, bei 1 ist das Auto kaputt und muss in die Garage
export const SMOKE = 0.4, MANJI = 1.7; // MANJI: so viele Sekunden nach einem Umschwung hilft die Strasse mit
// Querkraft im Drift je Lenkeinschlag (-1..1), und umgekehrt: welcher Einschlag zu welcher Querkraft gehört (für die Fahrer am Computer)
export const pull = (s) => s * (1.7 - 0.7 * Math.abs(s)), lock = (q) => Math.sign(q) * (1.7 - Math.sqrt(2.89 - 2.8 * Math.min(1, Math.abs(q)))) / 1.4;
export function harm(c, k, max = 0.22) { c.harm = Math.min(1, c.harm + Math.min(k, max)); }

// Wie weit die Ecken des Autos nach links/rechts reichen (d-Koordinate), samt Krümmung der Strasse
export const WALL = HALF_W - 0.06;
export function reach(c, p) {
  const [L, W] = c.spec.box, h = head(c) - p.a, sin = Math.sin(h), cos = Math.cos(h), r = { right: -99, left: 99, rightAt: 0, leftAt: 0, out: -99, outAt: 0 }, T = c.track, wide = T.bay(c.s - L) || T.bay(c.s + L); // out: so weit über den linken Rand
  for (const l of [-L, 0, L]) for (const w of [-W, W]) {
    const along = l * cos - w * sin, d = c.d + l * sin + w * cos - (p.k * along * along) / 2;
    if (d > r.right) { r.right = d; r.rightAt = along; } if (d < r.left) { r.left = d; r.leftAt = along; } const o = -d - WALL - (wide ? T.bay(c.s + along) : 0); if (o > r.out) { r.out = o; r.outAt = along; }
  }
  return r;
}

// Meter in der Mauer: rechts positiv, links negativ, 0 = frei
export const beyond = (e) => (e.right > WALL ? e.right - WALL : e.out > 0 ? -e.out : 0);

function project(c) {
  for (let i = 0; i < 4; i++) {
    const p = c.track.at(c.s), dx = c.x - p.x, dz = c.z - p.z;
    c.s = Math.max(0, c.s + dx * Math.sin(p.a) - dz * Math.cos(p.a));
    c.d = dx * Math.cos(p.a) + dz * Math.sin(p.a);
  }
}

// Zeitangriff mit Punktekette
export const GATE = 700;
// free: endloser Lauf ohne Uhr und ohne Zeittore
export function newRun(wet, free = false) {
  return { free, time: free ? Infinity : 38, t: 0, gate: free ? Infinity : GATE, gates: 0, score: 0, chain: 0, chainT: 0, mult: 1, held: 0, bestChain: 0, top: 0, wet: +wet, over: false };
}
export function score(run, c, dt) {
  const ev = [];
  run.t += dt; if (!c.rest) run.time -= dt; /* geparkt steht die Uhr */ run.top = Math.max(run.top, c.v);
  if (c.flick) { // Umschwung: jeder weitere in Folge zählt mehr
    run.swings = run.t - (run.swingT ?? -9) < 2.2 ? run.swings + 1 : 1; run.swingT = run.t; run.bestSwings = Math.max(run.bestSwings ?? 0, run.swings); run.chain += 60 * Math.min(8, run.swings); run.chainT = 1.4; ev.push('swing');
  }
  if (c.spun) { run.spun = c.spun; run.chain += c.spun === 360 ? 420 : 260; run.chainT = 1.4; ev.push('spin'); } // Pirouette geschafft
  const lean = c.spin ? 0.85 : c.drift ? Math.abs(c.beta) : 0;
  if (lean > 0.2) {
    run.held += dt; run.chainT = 1.4;
    const m = Math.min(8, 1 + Math.floor(run.held / 1.5));
    if (m > run.mult) ev.push('mult');
    run.mult = m;
    const near = c.gap < 0.9 ? 1.5 : 1;
    run.chain += c.v * lean * (9 - 3.5 * c.glide) * near * (1 + 0.25 * run.wet) * dt;
  } else if (run.chain && (run.chainT -= dt) <= 0) {
    const pts = Math.round(run.chain * run.mult);
    run.score += pts; run.bestChain = Math.max(run.bestChain, pts);
    run.banked = pts; run.chain = 0; run.held = 0; run.mult = 1; ev.push('bank');
  }
  if (c.hit) { if (run.chain) ev.push('lost'); run.chain = 0; run.held = 0; run.mult = 1; }
  if (c.s >= run.gate) {
    run.gates++; run.gate += GATE;
    run.added = Math.max(17, 25 - run.gates * 0.7) + 2 * run.wet;
    run.time += run.added; run.score += 500 * run.gates; ev.push('gate');
  }
  if (run.time <= 0) {
    run.time = 0; run.over = true;
    const pts = Math.round(run.chain * run.mult);
    run.score += pts; run.bestChain = Math.max(run.bestChain, pts); run.chain = 0;
  }
  return ev;
}
