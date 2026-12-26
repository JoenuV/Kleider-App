import { head, OVER } from './physics.js';
// FuryRumble: Strasse voller Autos zum Wegrammen. Reine Logik, das Zeichnen macht crowd.js
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const FULL = 28, LANES = [-4.2, -1.45, 1.45, 4.2], RUSH = 90; // so viele Autos zugleich; zwei Spuren je Richtung; Sekunden eines Laufs auf Zeit
const FAR = 230, NEAR = 140, SPACE = 11, G = 15, HOLD = 1.7; // Auftauchen zwischen NEAR und FAR Metern voraus, HOLD: so lange lebt eine Serie
const EDGE = 5.2, RAIL = 1.3; // Leitplanke: wer tiefer fliegt, prallt ab, wer höher fliegt, geht über den Rand

export class Mob {
  // kinds: Werte der Automodelle; dense = volle Strasse, sonst entstehen keine eigenen Autos (nur übernommene)
  constructor(track, kinds, dense = true, rnd = Math.random) { this.track = track; this.kinds = kinds; this.dense = dense; this.rnd = rnd; this.cars = []; this.id = 0; this.bag = []; this.full = FULL; }
  // Reihum aus einem gemischten Beutel, so kommt jedes Modell gleich oft
  kind() { if (!this.bag.length) { this.bag = this.kinds.map((_, i) => i).filter((i) => !this.kinds[i].fly); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return this.bag.pop(); }
  add(s, lane, kind = this.kind()) {
    const back = lane >= 2, c = { id: this.id++, kind, spec: this.kinds[kind], lane, back, s, d: LANES[lane] + (this.rnd() - 0.5) * 0.7, v: back ? 13 + this.rnd() * 4 : 11 + this.rnd() * 5, x: 0, y: 0, z: 0, phi: 0, rx: 0, rz: 0, h: 0, fly: 0, boom: 0, rest: false };
    this.place(c); this.cars.push(c); return c;
  }
  place(c) { const p = this.track.at(c.s); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.y = p.y; c.phi = p.a + (c.back ? Math.PI : 0); }
  free(s, lane) { return this.cars.every((c) => c.fly || c.lane !== lane || Math.abs(c.s - s) > SPACE); }
  fill(s, from) { // an einem freien Ort auftauchen
    for (let i = 0; i < 8 && this.cars.length < this.full; i++) { const at = s + from + this.rnd() * (FAR - from), lane = Math.floor(this.rnd() * 4); if (at + 20 < this.track.length && this.free(at, lane)) this.add(at, lane); }
  }
  start(s) { for (let i = 0; i < 40; i++) this.fill(s, 45); }
  // Ein Schritt. Gibt Ereignisse zurück: hit (gerammt), boom (explodiert), land (Aufschlag), jeweils { type, car, power, chain }
  // more: neue Autos nachschieben; hit: kann noch gerammt werden (beim Einparken nicht mehr)
  step(me, dt, more = true, hit = true) {
    const ev = []; if (this.dense && more) this.fill(me.s, NEAR);
    for (const c of this.cars) if (c.fly) this.flight(c, dt, ev); else this.drive(c, me, dt);
    if (hit) { this.ram(me, me, ev); if (me.tow) this.ram(me, me.tow.b, ev); }
    // Kettenreaktion: ein fliegendes oder explodierendes Auto reisst andere mit
    for (const a of this.cars) if (a.fly && a.fly < 1.6) for (const c of this.cars) if (!c.fly) {
      const r = a.boom && a.boom < 0.12 ? 5 : 2.4, dx = c.x - a.x, dz = c.z - a.z; if (dx * dx + dz * dz > r * r || a.h > 2.6) continue;
      const l = Math.hypot(dx, dz) || 1; this.launch(c, a.vx * 0.5 + dx / l * 6, a.vz * 0.5 + dz / l * 6, 5 + this.rnd() * 4, a.side || 1); ev.push({ type: 'hit', car: c, power: 14, chain: true });
    }
    this.cars = this.cars.filter((c) => c.s > me.s - 32 && c.s < me.s + (more || !this.dense || c.fly ? FAR + 60 : 150) && (hit || c.fly || c.s > me.s + 5) && c.fly < 6 && c.h > -14);
    return ev;
  }
  // Druckwelle: alle Autos bis r Meter um me fliegen vom Punkt (x, z) weg (zählt nicht als gerammt)
  blast(me, x, z, r) { for (const c of this.cars) { if (c.fly || Math.abs(c.s - me.s) > r) continue; const dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz) || 1; this.launch(c, dx / l * (9 + this.rnd() * 8), dz / l * (9 + this.rnd() * 8), 6 + this.rnd() * 5, this.rnd() < 0.5 ? -1 : 1); c.fuse = 0.1 + this.rnd() * 0.9; } }
  drive(c, me, dt) {
    const g = c.back ? -1 : 1; let gap = 99; for (const o of this.cars) if (o !== c && !o.fly && o.lane === c.lane) { const q = (o.s - c.s) * g; if (q > 0 && q < gap) gap = q; }
    c.v += clamp((gap < 9 ? 6 : gap < 14 ? 10 : c.back ? 15 : 13) - c.v, -9 * dt, 3 * dt); c.s = Math.max(0, c.s + g * c.v * dt); this.place(c);
  }
  // Berührt das Rechteck b (Zugmaschine oder Anhänger) ein Auto?
  ram(me, b, ev) {
    if (me.alt > OVER) return; // der DeLorean fliegt drüber
    const h = head(b), fx = Math.sin(h), fz = -Math.cos(h);
    for (const c of this.cars) {
      if (c.h > 2.2 || (c.fly && c.fly < 0.5)) continue; const hit = this.touch(b, c); if (!hit) continue; // fliegt drüber oder gerade erst weggeschleudert
      const [u, w] = hit, vf = c.fly ? 0 : c.v * Math.cos(c.phi - h), power = Math.max(0, me.v - vf), front = b === me && u > 0, side = Math.sign(w + (this.rnd() - 0.5) * 0.6) || 1, out = (front ? 3 + this.rnd() * 5 : 7 + this.rnd() * 4) * side, push = front ? me.v * (0.95 + this.rnd() * 0.4) + 5 : me.v * 0.7;
      const first = !c.fly; this.launch(c, fx * push - fz * out, fz * push + fx * out, first ? 4 + Math.min(6, power * 0.16) + this.rnd() * 3 : 3, side, first);
      if (first) ev.push({ type: 'hit', car: c, power, chain: false }); // Trümmer noch einmal wegschieben zählt nicht
    }
  }
  launch(c, vx, vz, vy, side, first = true) {
    c.vx = vx; c.vz = vz; c.vy = vy; c.rest = false; c.side = side; c.wx = (this.rnd() - 0.35) * 7; c.wz = side * (2 + this.rnd() * 6); c.wy = side * (this.rnd() - 0.2) * 5; c.h = Math.max(c.h, 0.05);
    if (first) { c.fly = 0.001; c.fuse = 0.1 + this.rnd() * 0.32; }
  }
  flight(c, dt, ev) {
    c.fly += dt; if (c.boom) c.boom += dt; else if ((c.fuse -= dt) <= 0) { c.boom = 0.001; c.vy += 2.5; ev.push({ type: 'boom', car: c, power: 1 }); }
    const p = this.track.at(c.s), S = Math.sin(p.a), C = Math.cos(p.a); c.x += c.vx * dt; c.z += c.vz * dt; c.s = Math.max(0, c.s + (c.vx * S - c.vz * C) * dt);
    const q = this.track.at(c.s); c.d = (c.x - q.x) * Math.cos(q.a) + (c.z - q.z) * Math.sin(q.a); c.y = q.y; c.vy -= G * dt; c.h += c.vy * dt; c.phi += c.wy * dt; c.rx += c.wx * dt; c.rz += c.wz * dt;
    const out = Math.abs(c.d) > EDGE; if (out && !c.over) { if (c.h > RAIL) c.over = true; else { const vd = c.vx * Math.cos(q.a) + c.vz * Math.sin(q.a), sg = Math.sign(c.d); if (vd * sg > 0) { c.vx -= 1.5 * vd * Math.cos(q.a); c.vz -= 1.5 * vd * Math.sin(q.a); } const back = Math.abs(c.d) - EDGE; c.x -= sg * back * Math.cos(q.a); c.z -= sg * back * Math.sin(q.a); c.d = sg * EDGE; } }
    if (c.over) return; // über die Leitplanke: fällt den Hang hinunter
    // Boden: je nach Lage ragt eine Ecke tiefer; low = so hoch muss die Mitte mindestens sein
    const low = Math.abs(Math.sin(c.rz)) * 0.35 + Math.abs(Math.sin(c.rx)) * 1.5; if (c.h > low) return;
    if (c.vy < -3) ev.push({ type: 'land', car: c, power: -c.vy }); c.h = low; c.vy = c.vy < -2.5 ? -c.vy * 0.36 : 0; const f = Math.exp(-dt * (c.vy ? 9 : 1.5)); c.vx *= f; c.vz *= f; c.wy *= Math.exp(-dt * 3);
    if (c.vy) { c.wx *= 0.6; c.wz *= 0.7; } else { c.wx *= Math.exp(-dt * 7); c.wz *= Math.exp(-dt * 7); const k = 1 - Math.exp(-dt * 7), near = (a) => Math.round(a / Math.PI) * Math.PI; c.rx += (near(c.rx) - c.rx) * k; c.rz += (near(c.rz) - c.rz) * k; } // bleibt auf Rädern oder Dach liegen
  }
  // Autos aus dem normalen Gegenverkehr übernehmen, sobald der Truck sie berührt
  adopt(me, flow, kindOf, ev) {
    if (me.alt > OVER) return;
    const take = (c, kind) => {
      if (c.crashed || !this.touch(me, c, 0.9) && !(me.tow && this.touch(me.tow.b, c, 0.9))) return true;
      const o = this.add(c.s, c.dir < 0 ? 2 : 1, kind()); o.d = c.d; o.v = c.v; this.place(o); this.ram(me, me, ev); if (!o.fly && me.tow) this.ram(me, me.tow.b, ev); if (!o.fly) { this.launch(o, Math.sin(me.phi) * me.v, -Math.cos(me.phi) * me.v, 7, 1); ev.push({ type: 'hit', car: o, power: me.v, chain: false }); } return false;
    };
    flow.cars = flow.cars.filter((c) => take(c, () => kindOf(c.model))); if (flow.jam.length) flow.jam = flow.jam.filter((c) => take(c, () => c.kind));
  }
  // Lage von c im Rechteck b: [u längs, w quer], null ohne Berührung. more: Zugabe längs und quer
  touch(b, c, more = 0) {
    const dx = c.x - b.x, dz = c.z - b.z; if (dx * dx + dz * dz > 64) return null; const h = head(b), fx = Math.sin(h), fz = -Math.cos(h), u = dx * fx + dz * fz, w = -dx * fz + dz * fx, e = c.phi - h, cs = Math.abs(Math.cos(e)), sn = Math.abs(Math.sin(e)), [L, W] = b.spec.box, [l, k] = c.spec.box;
    return Math.abs(u) > L + l * cs + k * sn + more || Math.abs(w) > W + l * sn + k * cs + more * 0.15 ? null : [u, w];
  }
}
// Punkte: jedes Auto zählt 250 mal Serie (bis 10). Die Serie reisst nach HOLD Sekunden ohne Treffer
export function smash(run) {
  run.wrecks = (run.wrecks ?? 0) + 1; run.combo = run.t - (run.last ?? -99) < HOLD ? run.combo + 1 : 1; run.last = run.t; run.bestCombo = Math.max(run.bestCombo ?? 0, run.combo); const pts = 250 * Math.min(10, run.combo); run.score += pts; return pts;
}
export const combo = (run) => (run.combo && run.t - run.last < HOLD ? run.combo : 0);
