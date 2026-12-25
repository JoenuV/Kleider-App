// Gegenverkehr: Autos auf der rechten Strassenseite, die entgegenkommen
import { bump, hold } from './race.js';
import { harm } from './physics.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const AHEAD = 280, SIDE = 3, MOST = 3; // taucht so viele Meter voraus auf, fährt so weit rechts der Mitte, höchstens so viele zugleich
// first/gap: Meter, die der Spieler bis zum ersten und zwischen zwei Autos fährt (Minimum, Zufall dazu); warn: ab wie vielen Metern gewarnt wird
export const LEVELS = { off: null, low: { first: [350, 500], gap: [720, 800], warn: 210 }, medium: { first: [200, 250], gap: [280, 300], warn: 170 }, high: { first: [90, 120], gap: [100, 130], warn: 120 } };
export const FRONTAL = 30, BRUSH = 8; // Wucht: ab FRONTAL explodiert ein rauchendes Auto, ab BRUSH fängt es Feuer

export class Traffic {
  constructor(track, level = 'low', rnd = Math.random) { this.track = track; this.rnd = rnd; this.cars = []; this.level = level; this.next = this.draw('first'); }
  draw(k) { const L = LEVELS[this.level]; return L ? L[k][0] + this.rnd() * L[k][1] : Infinity; }
  // Umschalten während der Fahrt: wer schon entgegenkommt verschwindet bei «off», Unfallwagen bleiben stehen
  set(level, s) { if (level === this.level) return; this.level = level; if (!LEVELS[level]) this.cars = this.cars.filter((c) => c.crashed); this.next = s + this.draw('first'); }
  spawn(s, spec, model = 0) {
    const c = { track: this.track, spec, model, wet: 0, s: s + AHEAD, d: SIDE, v: 17, x: 0, y: 0, z: 0, phi: 0, beta: 0, steer: 0, drift: 0, boost: 0, alt: 0, braking: false, harm: 0, crashed: 0, skew: 0 };
    this.place(c); this.cars.push(c); return c;
  }
  place(c) { const p = this.track.at(c.s); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.y = p.y; c.phi = p.a + Math.PI + c.skew; }
  // Ein Schritt nach dem des Spielers. pick() liefert [Werte, Modell] des nächsten Autos, null = keine neuen.
  // Gibt bei einem Zusammenstoss { car, b: Wucht, before: Schaden davor } zurück, sonst null
  step(me, dt, pick) {
    if (pick && me.s >= this.next && this.cars.length < MOST && this.track.length > me.s + AHEAD + 20 && this.cars.every((c) => c.s < me.s + AHEAD - 30)) { this.spawn(me.s, ...pick()); this.next = me.s + this.draw('gap'); }
    let hit = null;
    for (const c of this.cars) hit = this.move(c, me, dt) ?? hit;
    if (this.cars.some((c) => me.s - c.s > 30)) this.cars = this.cars.filter((c) => me.s - c.s <= 30);
    return hit;
  }
  move(c, me, dt) {
    if (c.crashed) { c.crashed += dt; c.braking = true; c.v = Math.max(0, c.v - 22 * dt); c.d += (4.7 - c.d) * Math.min(1, dt * 1.6); } // nach dem Unfall an den Rand und stehen bleiben
    else {
      // Vor einem Hindernis wird gebremst: Unfallwagen, Vordermann oder der Spieler, wenn er auf dieser Seite steht
      let free = 1e3; for (const o of this.cars) if (o !== c && o.s < c.s) free = Math.min(free, c.s - o.s - 8); if (me.v < 4 && me.d > .9 && me.s < c.s) free = Math.min(free, c.s - me.s - 8);
      const k = Math.abs(this.track.at(c.s).k), want = Math.min(18, Math.sqrt(7 / Math.max(k, 1e-4)), Math.sqrt(14 * Math.max(0, free))); c.braking = want < c.v - 1; c.v += clamp(want - c.v, -12 * dt, 4 * dt); c.steer = clamp(-this.track.at(c.s).k * 12, -1, 1);
    }
    c.s -= c.v * dt; this.place(c);
    let hit = null, touch = false;
    for (let i = me.spec.ram ? 3 : 0; i < 3; i++) { // wer rammt, bekommt seine Treffer aus rumble.js und nie einen normalen Unfall
      const b = c.crashed ? bump(me, c, .1, .12) : bump(me, c, .4); if (b === null) break; touch = true; hold(me); hold(c); this.pushed(c);
      if (b > 1 && !c.crashed) { hit = { car: c, b, before: me.harm }; c.crashed = dt; c.skew = clamp((me.d - c.d) * .16, -.4, .4); c.v *= .5; harm(me, b * .009, .42); me.drift = 0; me.boost = 0; me.hit = b; }
    }
    // Der Spieler rutscht an einem stehenden Auto links vorbei, so bleibt niemand hängen
    if (touch && (c.crashed || c.v < 1)) { const p = this.track.at(me.s), w = 3.2 * dt; me.x -= Math.cos(p.a) * w; me.z -= Math.sin(p.a) * w; me.d -= w; hold(me); }
    return hit;
  }
  pushed(c) { const p = this.track.at(c.s); c.d = clamp((c.x - p.x) * Math.cos(p.a) + (c.z - p.z) * Math.sin(p.a), -4.9, 4.9); this.place(c); }
}
// Was ein Zusammenstoss anrichtet: nur ein Auto, dessen Motor schon raucht, brennt oder explodiert
export const outcome = ({ b, before }, smoke) => (before < smoke || b < BRUSH ? 'dent' : b < FRONTAL ? 'fire' : 'blast');
