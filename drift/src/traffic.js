// Gegenverkehr: ab und zu kommt ein Auto auf der rechten Strassenseite entgegen
import { bump, hold } from './race.js';
import { harm } from './physics.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const AHEAD = 280, SIDE = 3; // taucht so viele Meter voraus auf, fährt so weit rechts der Mitte
const FIRST = [350, 500], GAP = [550, 800]; // Meter bis zum ersten und zwischen zweien: Minimum und Zufall dazu

export class Traffic {
  constructor(track, rnd = Math.random) { this.track = track; this.rnd = rnd; this.car = null; this.next = FIRST[0] + rnd() * FIRST[1]; }
  spawn(s, spec) {
    const c = this.car = { track: this.track, spec, wet: 0, s: s + AHEAD, d: SIDE, v: 17, x: 0, y: 0, z: 0, phi: 0, beta: 0, steer: 0, drift: 0, boost: 0, braking: false, harm: 0, crashed: 0, skew: 0 };
    this.place(c); return c;
  }
  place(c) { const p = this.track.at(c.s); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.y = p.y; c.phi = p.a + Math.PI + c.skew; }
  // Ein Schritt nach dem des Spielers. Gibt die Wucht eines Zusammenstosses zurück, sonst 0
  step(me, dt, pick) {
    if (!this.car) { if (pick && me.s >= this.next && this.track.length > me.s + AHEAD + 20) this.spawn(me.s, pick()); return 0; }
    const c = this.car, k = Math.abs(this.track.at(c.s).k);
    if (c.crashed) { c.crashed += dt; c.braking = true; c.v = Math.max(0, c.v - 22 * dt); c.d += (4.7 - c.d) * Math.min(1, dt * 1.6); } // nach dem Unfall an den Rand und stehen bleiben
    else { c.v += clamp(Math.min(18, Math.sqrt(7 / Math.max(k, 1e-4))) - c.v, -8 * dt, 4 * dt); c.steer = clamp(-this.track.at(c.s).k * 12, -1, 1); }
    c.s -= c.v * dt; this.place(c);
    let hit = 0, touch = false;
    for (let i = 0; i < 3; i++) { const b = c.crashed ? bump(me, c, .1, .12) : bump(me, c, .4); if (b === null) break; touch = true; hold(me); hold(c); this.pushed(c); if (b > 1 && !c.crashed) { hit = b; c.crashed = dt; c.skew = clamp((me.d - c.d) * .16, -.4, .4); c.v *= .5; harm(me, b * .009, .38); me.drift = 0; me.boost = 0; me.hit = b; } }
    // Nach dem Unfall rutscht der Spieler am stehenden Auto links vorbei, so bleibt niemand hängen
    if (touch && c.crashed) { const p = this.track.at(me.s), w = 3.2 * dt; me.x -= Math.cos(p.a) * w; me.z -= Math.sin(p.a) * w; me.d -= w; hold(me); }
    if (me.s - c.s > 30) { this.car = null; this.next = me.s + GAP[0] + this.rnd() * GAP[1]; }
    return hit;
  }
  pushed(c) { const p = this.track.at(c.s); c.d = clamp((c.x - p.x) * Math.cos(p.a) + (c.z - p.z) * Math.sin(p.a), -4.9, 4.9); this.place(c); }
}
