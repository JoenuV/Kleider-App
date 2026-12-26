// Verkehr auf beiden Fahrbahnen: rechts kommen Autos entgegen (dir -1), links fahren langsamere in die gleiche Richtung (dir 1)
import { bump, hold } from './race.js';
import { harm } from './physics.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const AHEAD = 280, SIDE = 3, SLOW = -4, EACH = 3, MOST = 5; // taucht so viele Meter voraus auf, fährt so weit rechts bzw. links der Mitte, höchstens so viele je Richtung und insgesamt
// first/gap: Meter, die der Spieler bis zum ersten und zwischen zwei Autos einer Richtung fährt (Minimum, Zufall dazu); warn: ab wie vielen Metern gewarnt wird
export const LEVELS = { off: null, low: { first: [350, 500], gap: [720, 800], warn: 210 }, medium: { first: [200, 250], gap: [280, 300], warn: 170 }, high: { first: [90, 120], gap: [100, 130], warn: 120 } };
// Stau: nur bei «high» und selten, auf einer Fahrbahn. first/gap wie oben, n: Anzahl Autos. Die andere Fahrbahn bleibt solange frei
export const JAM = { first: [900, 2600], gap: [2600, 3400], n: [6, 5] };
export const FRONTAL = 30, BRUSH = 8; // Wucht: ab FRONTAL explodiert ein rauchendes Auto, ab BRUSH fängt es Feuer

export class Traffic {
  constructor(track, level = 'low', rnd = Math.random) { this.track = track; this.rnd = rnd; this.cars = []; this.level = level; this.kinds = null; this.id = 0; this.start(0); } // kinds: [Werte, Art] der Autos im Stau, null = kein Stau
  start(s) { this.cars = []; this.jam = []; this.jamAt = this.level === 'high' ? s + JAM.first[0] + this.rnd() * JAM.first[1] : Infinity; this.next = s + this.draw('first'); this.lead = s + this.draw('first') * 1.2; } // next: nächstes Auto entgegen, lead: nächstes in gleicher Richtung
  draw(k) { const L = LEVELS[this.level]; return L ? L[k][0] + this.rnd() * L[k][1] : Infinity; }
  // Umschalten während der Fahrt: wer schon unterwegs ist verschwindet bei «off», Unfallwagen bleiben stehen
  set(level, s) { if (level === this.level) return; const old = this.cars; this.level = level; if (!LEVELS[level]) this.cars = this.cars.filter((c) => c.crashed); const l = this.cars, j = this.jam; this.start(s); this.cars = LEVELS[level] ? old : l; if (LEVELS[level]) this.jam = j; }
  spawn(s, spec, model = 0, dir = -1) {
    const c = { track: this.track, spec, model, dir, wet: 0, s: s + AHEAD, d: dir < 0 ? SIDE : SLOW, v: dir < 0 ? 17 : 14, x: 0, y: 0, z: 0, phi: 0, beta: 0, steer: 0, drift: 0, boost: 0, alt: 0, braking: false, harm: 0, crashed: 0, skew: 0 };
    this.place(c); this.cars.push(c); return c;
  }
  place(c) { const p = this.track.at(c.s); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.y = p.y; c.phi = p.a + (c.dir < 0 ? Math.PI : 0) + c.skew; }
  // Ein Schritt nach dem des Spielers. pick() liefert [Werte, Modell] des nächsten Autos, null = keine neuen.
  // Gibt bei einem Zusammenstoss { car, b: Wucht, before: Schaden davor } zurück, sonst null
  step(me, dt, pick) {
    const wait = this.kinds && me.s >= this.jamAt; if (pick && wait && !this.jam.length && this.track.length > me.s + AHEAD + 130 && this.cars.every((c) => c.s < me.s + 20)) this.block(me.s);
    if (pick && !wait && !this.jam.length && this.cars.length < MOST && this.track.length > me.s + AHEAD + 20) for (const [k, dir] of [['next', -1], ['lead', 1]]) { const l = this.cars.filter((c) => c.dir === dir); if (me.s >= this[k] && l.length < EACH && l.every((c) => c.s < me.s + AHEAD - 30) && this.fair(me, dir)) { this.spawn(me.s, ...pick(), dir); this[k] = me.s + this.draw('gap') * (dir < 0 ? 1 : 1.25); break; } }
    let hit = null;
    for (const c of this.cars) hit = this.move(c, me, dt) ?? hit;
    if (this.jam.length) { for (const c of this.jam) hit = this.creep(c, me, dt) ?? hit; this.jam = this.jam.filter((c) => me.s - c.s < 34); if (!this.jam.length) this.jamAt = me.s + JAM.gap[0] + this.rnd() * JAM.gap[1]; }
    const gone = (c) => me.s - c.s > 30 || c.s > me.s + AHEAD + 40 || c.s > this.track.length - 20; if (this.cars.some(gone)) this.cars = this.cars.filter((c) => !gone(c));
    return hit;
  }
  block(s) { // ein Stau entsteht
    const dir = this.rnd() < .5 ? -1 : 1, n = JAM.n[0] + Math.floor(this.rnd() * JAM.n[1]); let at = s + AHEAD; for (let i = 0; i < n; i++) {
      const [spec, kind] = this.kinds[Math.floor(this.rnd() * this.kinds.length)], c = { id: --this.id, track: this.track, spec, kind, dir, back: dir < 0, wet: 0, s: at, d: (dir < 0 ? SIDE : SLOW) + (this.rnd() - .5) * .4, v: 0, x: 0, y: 0, z: 0, phi: 0, beta: 0, alt: 0, harm: 0, crashed: 0, skew: 0, rx: 0, rz: 0, h: 0, fly: 0, boom: 0, t: i * .35 * dir };
      this.place(c); this.jam.push(c); at += 8.4 + this.rnd() * 1.6; }
  }
  creep(c, me, dt) { c.t += dt; c.v = c.crashed ? 0 : Math.max(0, 1.5 * Math.sin(c.t * .5)); if (c.crashed) c.crashed += dt; c.s += c.dir * c.v * dt; this.place(c); return this.contact(c, me, dt); } // ruckt langsam vorwärts
  // Es bleibt immer eine Spur frei: nichts Neues, wenn der Spieler dann links und rechts zugleich ein Auto neben sich hätte
  fair(me, dir) {
    const when = (d, q) => q / Math.max(6, me.v - d * (d < 0 ? 17 : 14)), t = when(dir, AHEAD); return this.cars.every((c) => c.dir === dir || c.crashed || c.s < me.s || Math.abs(when(c.dir, c.s - me.s) - t) > 2.4);
  }
  move(c, me, dt) {
    if (c.crashed) { c.crashed += dt; c.braking = true; c.v = Math.max(0, c.v - 22 * dt); c.d += (-4.7 * c.dir - c.d) * Math.min(1, dt * 1.6); } // nach dem Unfall an den Rand und stehen bleiben
    else {
      // Vor einem Hindernis wird gebremst: Unfallwagen, Vordermann oder der Spieler, wenn er auf dieser Seite steht
      let free = 1e3; const g = c.dir, block = (o) => { const q = (o.s - c.s) * g; if (q > 0 && o.d * g < -.9 && Math.abs(o.d) < 5.4) free = Math.min(free, q - 8); }; for (const o of this.cars) if (o !== c) block(o); if (me.v < (g < 0 ? 4 : 20) && !(me.alt > 1.8)) block(me);
      const k = Math.abs(this.track.at(c.s).k), want = Math.min(c.dir < 0 ? 18 : 14, Math.sqrt(7 / Math.max(k, 1e-4)), Math.sqrt(14 * Math.max(0, free))); c.braking = want < c.v - 1; c.v += clamp(want - c.v, -12 * dt, 4 * dt); c.steer = clamp(c.dir * this.track.at(c.s).k * 12, -1, 1);
    }
    c.s += c.dir * c.v * dt; this.place(c); return this.contact(c, me, dt);
  }
  contact(c, me, dt) { // Zusammenstoss mit dem Spieler
    let hit = null, touch = false;
    for (let i = me.spec.ram ? 3 : 0; i < 3; i++) { // wer rammt, bekommt seine Treffer aus rumble.js und nie einen normalen Unfall
      const b = c.crashed ? bump(me, c, .1, .12) : bump(me, c, .4); if (b === null) break; touch = true; hold(me); hold(c); this.pushed(c);
      if (b > 1 && !c.crashed) { hit = { car: c, b, before: me.harm }; c.crashed = dt; c.skew = clamp((me.d - c.d) * .16, -.4, .4); c.v *= .5; harm(me, b * .009, .42); me.drift = 0; me.boost = 0; me.hit = b; }
    }
    // Der Spieler rutscht an einem stehenden Auto zur Strassenmitte hin vorbei, so bleibt niemand hängen
    if (touch && (c.crashed || c.v < 1)) { const p = this.track.at(me.s), w = -3.2 * dt * c.dir; me.x -= Math.cos(p.a) * w; me.z -= Math.sin(p.a) * w; me.d -= w; hold(me); }
    return hit;
  }
  pushed(c) { const p = this.track.at(c.s); c.d = clamp((c.x - p.x) * Math.cos(p.a) + (c.z - p.z) * Math.sin(p.a), -4.9, 4.9); this.place(c); }
}
// Was ein Zusammenstoss anrichtet: nur ein Auto, dessen Motor schon raucht, brennt oder explodiert
export const outcome = ({ b, before }, smoke) => (before < smoke || b < BRUSH ? 'dent' : b < FRONTAL ? 'fire' : 'blast');
