// Motor und Reifen: reine Rechnung ohne Ton, damit man sie prüfen kann. Den Klang macht audio.js daraus.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2;

// Ein Motor je Auto. idle/red = Drehzahl im Stand und am Begrenzer, hits = Zündungen in einem Arbeitsspiel (2 Umdrehungen):
// [Zeitpunkt 0..1, Stärke]. tone = Töne des Auspuffs [Hz, Stärke, Nachklang in s], rasp = Rauschen, gain = Lautstärke
// turbo = Ladedruck (Pfeifen, Abblasen), whine = Kompressor, crack = Neigung zum Knallen beim Gaswegnehmen, mass = Trägheit
const even = (n, amps = [1]) => Array.from({ length: n }, (_, i) => [i / n, amps[i % amps.length]]);
export const ENGINES = {
  hachi: { idle: 950, red: 8600, hits: even(4, [1, .86, .94, .8]), tone: [[172, 1, .011], [430, .8, .006], [980, .62, .0032], [2150, .34, .0016]], rasp: .22, crack: .8, mass: .75, gain: 1 }, // Vierzylinder-Sauger, dreht hoch
  kaze: { idle: 900, red: 8800, hits: even(4, [1, .97, .72, 1.02]), tone: [[118, 1, .014], [305, .85, .008], [760, .7, .0042], [1650, .5, .002]], rasp: .36, turbo: 1, crack: 1, mass: .7, gain: 1 }, // Kreiskolben mit Doppelturbo
  oni: { idle: 850, red: 8000, hits: even(4, [1, .9, .66, .96]), tone: [[104, 1, .016], [262, .9, .009], [640, .62, .005], [1400, .4, .0024]], rasp: .34, turbo: .85, crack: .9, mass: .85, gain: 1 }, // Kreiskolben, ein grosser Turbo
  r32: { idle: 900, red: 8200, hits: even(6, [1, .93, .97, .9, .99, .94]), tone: [[138, 1, .012], [365, .9, .007], [820, .56, .0036], [1750, .3, .0018]], rasp: .16, turbo: .95, crack: .7, mass: .95, gain: 1.05 }, // Reihensechser, seidig
  yuki: { idle: 800, red: 7400, hits: [[0, 1], [.235, .52], [.5, .92], [.72, .46]], tone: [[92, 1.1, .018], [225, 1, .011], [520, .6, .005], [1180, .3, .0024]], rasp: .2, turbo: .8, crack: .7, mass: .9, gain: 1.05 }, // Boxer mit ungleich langen Krümmern, wummert
  miata: { idle: 900, red: 7400, hits: even(4, [1, .92, .97, .88]), tone: [[150, 1, .012], [372, .75, .007], [840, .45, .0034], [1700, .2, .0016]], rasp: .15, crack: .5, mass: .8, gain: .92 },
  kei: { idle: 1050, red: 7800, hits: even(3, [1, .84, .93]), tone: [[205, 1, .009], [520, .85, .005], [1240, .75, .0024]], rasp: .3, crack: .25, mass: .6, gain: .85 }, // Dreizylinder, knattert
  king: { idle: 1000, red: 8800, hits: even(4, [1, .84, 1.04, .78]), tone: [[126, 1.1, .014], [330, 1, .008], [790, .8, .0044], [1900, .5, .002]], rasp: .34, turbo: 1.3, crack: 1.3, mass: .55, gain: 1.05 },
  delo: { idle: 800, red: 6600, hits: [[0, 1], [.15, .8], [.333, .96], [.483, .82], [.667, 1], [.817, .78]], tone: [[108, 1, .015], [280, .8, .008], [660, .45, .004]], rasp: .15, crack: .3, mass: .9, gain: .95, hum: 1 }, // V6, in der Luft summt der Fluxkompensator
  demon: { idle: 700, red: 6400, hits: [[0, 1], [.11, .72], [.25, 1.05], [.375, .8], [.51, .95], [.61, .7], [.75, 1], [.88, .84]], tone: [[72, 1.2, .022], [176, 1, .013], [430, .7, .006], [1000, .4, .0028]], rasp: .3, whine: 1, crack: 1.2, mass: 1, gain: 1.1 }, // V8 mit Kompressor
  mad: { idle: 550, red: 3900, hits: [[0, 1], [.12, .8], [.25, 1], [.37, .74], [.5, 1.05], [.62, .8], [.75, .95], [.87, .78]], tone: [[54, 1.3, .03], [128, 1.1, .018], [330, .7, .008], [860, .42, .003]], rasp: .4, whine: .6, turbo: .6, crack: .6, mass: 1.7, gain: 1.15 },
  truck: { idle: 620, red: 3600, hits: even(4, [1, .9, .97, .86]), tone: [[88, 1, .02], [240, .8, .01], [900, .6, .0022], [2300, .45, .0008]], rasp: .3, turbo: .4, crack: 0, mass: 1.5, gain: 1 }, // Diesel, nagelt
};
export const engine = (id) => ENGINES[id] ?? ENGINES.miata;
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// Klangschleife bei fester Drehzahl: jede Zündung ist ein kurzer Schlag, der im Auspuff nachklingt. Die Schleife geht nahtlos in sich über
export function loop(E, rpm, sr, secs = .9) {
  const cyc = 120 / rpm, n = Math.max(2, Math.round(secs / cyc)), len = Math.round(n * cyc * sr), out = new Float32Array(len), r = seeded(Math.round(rpm) * 31 + E.red);
  for (let c = 0; c < n; c++) for (const [at, a] of E.hits) {
    const t0 = (c + at + (r() - .5) * .006) * cyc * sr, i0 = Math.ceil(t0), A = a * (.93 + r() * .14);
    for (const [f, g, tau] of E.tone) { const w = TAU * f / sr, d = Math.exp(-1 / (tau * sr)), m = Math.min(len, Math.ceil(tau * sr * 5)); let e = A * g * Math.exp(-(i0 - t0) / (tau * sr)); for (let i = 0; i < m; i++, e *= d) out[(i0 + i + len) % len] += e * Math.sin(w * (i0 + i - t0)); }
    const m = Math.ceil(.004 * sr); let q = 0; for (let i = 0; i < m; i++) { q += (r() * 2 - 1 - q) * .6; out[(i0 + i + len) % len] += A * E.rasp * q * (1 - i / m); }
  }
  let av = 0, p = 0; for (const x of out) av += x; av /= len; for (let i = 0; i < len; i++) p += (out[i] -= av) ** 2; p = .22 / Math.sqrt(p / len); for (let i = 0; i < len; i++) out[i] *= p; return out;
}
// Reifenquietschen: Gummi haftet und rutscht im schnellen Wechsel, darum ein rauer, wandernder Ton statt eines Pfeifens
export const SQUEAL = 780;
export function squeal(sr, secs = 2.6, seed = 7) {
  const over = Math.round(.12 * sr), len = Math.round(secs * sr), raw = new Float32Array(len + over), r = seeded(seed); let ph = 0, a = 0, b = 0, c = 0, n = 0;
  for (let i = 0; i < raw.length; i++) { a += (r() * 2 - 1 - a) * 22 / sr; b += (r() * 2 - 1 - b) * 260 / sr; c += (r() * 2 - 1 - c) * 420 / sr; n += (r() * 2 - 1 - n) * .35;
    ph += TAU * SQUEAL * (1 + a * 1.8 + b * .5) / sr; raw[i] = (Math.sin(ph) + .55 * Math.sin(ph * 2 + 1) + .32 * Math.sin(ph * 3 + 2) + .16 * Math.sin(ph * 5)) * clamp(.72 + c * 6, .15, 1.3) + n * .5; }
  const out = raw.slice(0, len); for (let i = 0; i < over; i++) { const k = i / over; out[i] = raw[i] * Math.sqrt(k) + raw[len + i] * Math.sqrt(1 - k); }
  let p = 0; for (const x of out) p += x * x; p = .22 / Math.sqrt(p / len); for (let i = 0; i < len; i++) out[i] *= p; return out;
}

// Gänge: Anteil des Endtempos, bei dem der Gang ausgedreht ist. Der letzte reicht etwas weiter als das Endtempo
export const GEARS = [.24, .42, .61, .81, 1.06];
export class Motor {
  constructor(id, spec) { this.set(id, spec); this.rpm = 0; this.load = 0; this.gear = 1; this.boost = 0; this.cut = 0; this.v = 0; this.acc = 0; this.drift = 0; this.t = 0; this.lift = 0; this.hold = 0; this.warm = false; }
  set(id, spec) { this.id = id; this.E = engine(id); this.top = spec?.top ?? 40; this.pull = spec?.acc ?? 11; }
  // i: v, brake, drift (-1/0/1), beta, spin, air, slope (bergauf > 0), launch 0..1, rev (Gasstoss im Stand, sonst null). Gibt Ereignisse zurück: up, down, lift, kick
  step(dt, i) {
    const ev = []; if (!(dt > 0)) return ev; const { E } = this, v = Math.abs(i.v), slip = i.spin ? 1 : i.drift ? clamp(Math.abs(i.beta) * 1.35, 0, 1) : 0; this.t += dt;
    if (!this.warm) { this.v = v; this.warm = true; } this.acc = ease(this.acc, (v - this.v) / dt, 9, dt); this.v = v;
    if (i.rev != null) { this.gear = 1; this.cut = 0; const up = i.rev > this.rpm; this.load = ease(this.load, up ? 1 : .08, 26, dt); this.rpm = ease(this.rpm, i.rev, (up ? 30 : 16) / E.mass, dt); this.boost = ease(this.boost, up ? i.rev : 0, up ? 5 : 7, dt); this.drift = 0; return ev; }
    // Schalten: im Drift bleibt der Gang länger drin, zwischen Hoch- und Zurückschalten liegt Abstand, sonst springt es hin und her
    const at = (g) => v / (this.top * GEARS[g - 1]), was = this.gear; this.hold -= dt;
    if (this.hold < 0 && !i.air) { if (this.gear < 5 && at(this.gear) > (i.drift || i.spin ? 1.1 : .985)) this.gear++; else if (this.gear > 1 && at(this.gear - 1) < (i.brake || i.drift ? .86 : .74)) this.gear--; }
    if (this.gear !== was) { const up = this.gear > was; this.hold = up ? .35 : .22; this.cut = up ? .13 * E.mass ** .5 : .06; ev.push(up ? 'up' : 'down'); }
    if (i.drift && this.drift && i.drift !== this.drift) { ev.push('kick'); this.rpm += .1; } this.drift = i.drift; this.cut = Math.max(0, this.cut - dt);
    // Gas: beim Beschleunigen und bergauf mehr, beim Rollen wenig, im Drift spielt der Fuss mit dem Winkel
    const feather = i.drift ? .12 * Math.sin(this.t * 9.1) + .1 * Math.sin(this.t * 5.3 + 1) : 0;
    const want = i.brake ? 0 : this.cut > 0 ? .05 : clamp(.42 * clamp(v / 5, .3, 1) + (this.acc > 0 ? .75 : .5) * this.acc / this.pull + (i.slope ?? 0) * 2.5 + slip * .5 + feather + (i.launch ?? 0), .12, 1), before = this.load;
    this.load = ease(this.load, want, want > this.load ? 14 : 22, dt); if (i.brake && before > .3 && !this.lift) { this.lift = 1; ev.push('lift'); } if (!i.brake) this.lift = 0;
    // Drehzahl folgt den Rädern; drehen sie durch, liegt sie höher. Beim Schalten fällt sie, in der Luft dreht sie frei
    const wheel = at(this.gear) * (1 + slip * .24) + (i.launch ?? 0) * .7 + (i.air ? .12 : 0), lo = E.idle / E.red; let to = clamp((Math.max(wheel, lo + (this.gear === 1 ? .1 * this.load : 0)) - lo) / (1 - lo), 0, 1.03);
    this.rpm = ease(this.rpm, to, (to > this.rpm ? 17 : 13) / E.mass, dt); if (this.rpm > 1) this.rpm = .955 + .03 * Math.sin(this.t * 90); // Begrenzer
    this.boost = ease(this.boost, this.load * clamp((this.rpm - .22) / .4, 0, 1), this.load > .3 ? 2.6 : 8, dt); return ev;
  }
}

// Reifen: aus Winkel, Tempo, Nässe und Untergrund wird Quietschen, Schaben, Spritzen oder Knirschen
export class Tyres {
  constructor() { this.phi = null; this.cry = this.scrub = this.spray = this.grit = this.pitch = this.lat = this.pan = 0; this.roll = 0; this.drift = 0; this.t = 0; this.wob = 0; }
  // i: v, phi, beta, drift, spin, grip (Querbeschleunigung), wet 0..1, dust 0..1, air, brake, burn (durchdrehende Räder im Stand 0..1)
  step(dt, i) {
    const ev = []; if (!(dt > 0)) return ev; const v = Math.abs(i.v), on = i.air ? 0 : 1; this.t += dt; let dp = this.phi == null ? 0 : i.phi - this.phi; dp -= TAU * Math.round(dp / TAU); this.phi = i.phi; this.lat = ease(this.lat, clamp(Math.abs(dp / dt) * v / i.grip, 0, 2), 10, dt);
    const ang = i.spin ? 1 : i.drift ? Math.abs(i.beta) : 0, slide = clamp((ang - .05) / .72, 0, 1) ** .7 * clamp((v - 4) / 11, 0, 1), edge = i.drift || i.spin ? 0 : clamp((this.lat - .72) / .5, 0, 1) * clamp((v - 12) / 14, 0, 1), lock = i.brake ? clamp((v - 14) / 26, 0, 1) * .4 : 0, burn = i.burn ?? 0;
    const s = Math.max(slide, edge * .45, lock, burn) * on, dry = (1 - .88 * i.wet) * (1 - i.dust);
    if (i.drift && i.drift !== this.drift && v > 9 && on) ev.push(this.drift ? 'swing' : 'break'); this.drift = i.drift;
    const to = (k, x, up = 16, down = 9) => { this[k] = ease(this[k], x, x > this[k] ? up : down, dt); };
    // Das Quietschen ist bei mittlerem Winkel am hellsten; ganz quer wird es tiefer und rauer, das Schaben übernimmt
    to('cry', s * (1 - .35 * clamp((ang - .5) / .5, 0, 1)) * dry); to('scrub', (s * (.45 + .55 * clamp(ang / .8, 0, 1))) * (1 - .5 * i.wet)); to('spray', i.wet * on * clamp(v / 40, 0, 1) * (.35 + .9 * s)); to('grit', i.dust * on * clamp(v / 34, 0, 1) * (.4 + .9 * s)); to('roll', on * clamp(v / 50, 0, 1));
    this.wob = ease(this.wob, Math.sin(this.t * 3.1) + Math.sin(this.t * 7.7 + 2) * .6, 8, dt); to('pitch', clamp(.78 + v * .0085 - ang * .3 + edge * .16 + burn * .1 + this.wob * .035, .55, 1.4), 9, 9); to('pan', (i.drift || 0) * -.3 * slide, 6, 6); return ev;
  }
}
