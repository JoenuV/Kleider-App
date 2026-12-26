import { rng } from './rng.js';
import { ZONE, SCENE, zones, chosen, timeOf, nameOf, isDay, profile, hill, bay } from './biome.js';
// Endlose Passstrasse. Heading a: 0 = -z, positiv = Rechtskurve.
// Links (d < 0) liegt das Tal, rechts (d > 0) der Berg.
export const STEP = 2; // Meter pro Knoten
export const HALF_W = 6; // halbe Strassenbreite
export const PASS = 2400; // Rennen: so viel Bergstrasse, danach Stadt mit Ziel
const DUSK = 230; // Meter für Sonnenaufgang und Sonnenuntergang
const soft = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const MAX_A = 1.3; // Heading bleibt begrenzt, damit sich die Strecke nie kreuzt

export { rng };

export class Track {
  constructor(seed, race = false, place = 'berg', day = false) { // place: Name (auch mit «:tag» oder «:nacht»), «zufall» oder eigene Auswahl. day: gilt nur bei «zufall»
    this.r = rng(seed); this.seed = seed; const all = race === 'street' ? ['stadt:nacht'] : chosen(place, race ? ['stadt'] : [], day); this.day = timeOf(all); const list = zones(seed, all); this.zone = (n) => nameOf(list(n)); this.light = (n) => isDay(list(n)); this.places = all.map(nameOf); this.mixed = all.length > 1; // day: true Tag, false Nacht, 'beide'. light(n): Zone n am Tag?
    this.nodes = [{ x: 0, y: 0, z: 0, a: 0, k: 0 }];
    this.corners = [];
    this.heading = 0;
    if (race === 'street') { this.level = -1e4; this.city = -1e4; this.home = 360; this.straight(900); return; }
    this.straight(130);
    if (race) this.town(); else this.ensure(400);
  }
  // Landschaft und Geländequerschnitt bei Meter s
  biome(s) { return s >= this.city ? 'stadt' : this.zone(this.zoneAt(Math.floor(s / ZONE))); }
  zoneAt(z) { return z > 0 && this.city - z * ZONE < 120 ? z - 1 : z; } // kein Wechsel mehr kurz vor der Stadt
  // Szene am Berg im Abschnitt k (60 m), nur mitten im Berg
  scene(k) {
    const s = k * SCENE; if (this.biome(s) === 'vorort') return this.station(Math.floor(s / ZONE)) === k ? 'tank' : null;
    const b = (m) => this.biome(m) === 'berg'; if (!(k > 1 && b(s) && b(s - 1) && b(s + SCENE))) return null; const e = hill(this.seed, k); if (e !== 'rast') return e;
    return this.bend(k) < 0.009 ? e : null; // Rastplatz nur, wo die Strasse fast gerade ist
  }
  bend(k) { this.ensure((k + 1) * SCENE); if (this.length < (k + 1) * SCENE) return 9; let m = 0; for (let i = 0; i <= SCENE / STEP; i++) m = Math.max(m, Math.abs(this.nodes[(k * SCENE) / STEP + i].k)); return m; }
  // Tankstelle: höchstens eine je Vorstadt-Zone von 600 m, im geradesten Abschnitt (nicht am Rand und nicht unter der Fussgängerbrücke)
  station(z) {
    if (z < 0) return null; const M = this.stations ??= new Map(); if (M.has(z)) return M.get(z); if (z > 0 && this.biome(z * ZONE - 1) === 'vorort' && this.station(z - 1) !== null) { M.set(z, null); return null; } // vereinzelt: nicht in zwei Zonen hintereinander
    let at = null, min = 0.0125; for (let j = 1; j < 9; j++) { if (j === 5) continue; const k = (z * ZONE) / SCENE + j, b = this.biome((k + 1) * SCENE) === 'vorort' && k > 1 ? this.bend(k) : 9; if (b < min) { min = b; at = k; } } M.set(z, at); return at;
  }
  // So viel weiter links steht die Leitplanke bei Meter s (Rastplatz), sonst 0
  bay(s) {
    const k = Math.floor(s / SCENE); if (k < 2) return 0; let q = this.lay; if (q?.k !== k) { const e = this.scene(k); q = { k, on: e === 'rast' || e === 'tank' }; if (this.length >= (k + 1) * SCENE) this.lay = q; } return q.on ? bay(s - k * SCENE) : 0;
  }
  land(s) { return this.biome(s); } // Querschnitt neben der Strasse
  profile(s) { return profile((q) => this.land(q), s, this.city, this.scene(Math.floor(s / SCENE))); }
  get length() { return (this.nodes.length - 1) * STEP; }
  // Sonne bei Meter s: 1 am Tag, vor der Stadt geht sie unter
  // Wechseln Tag und Nacht, geht sie auf den letzten Metern der Nacht auf und auf den ersten wieder unter.
  sun(s) {
    if (!this.day) return 0; const home = soft(((this.city ?? Infinity) - 30 - s) / 330); return this.day === true ? home : Math.min(home, soft(1 - this.dusk(s) / DUSK));
  }
  bright(z) { return z * ZONE < (this.city ?? Infinity) && this.light(this.zoneAt(z)); }
  // Meter bis zur nächsten Zone am Tag, 0 = mittendrin
  dusk(s) { const z = Math.floor(s / ZONE), m = s - z * ZONE; return this.bright(z) ? 0 : Math.min(this.bright(z - 1) ? m : Infinity, this.bright(z + 1) ? ZONE - m : Infinity); }
  // Am Meer ist alles flach, vorher läuft das Gefälle aus. Danach bleibt es noch so weit eben, wie das Meer in Kurven reicht, sonst läge es über der Strasse
  calm(s) { const z = Math.floor(s / ZONE), m = s - z * ZONE, sea = (n) => this.biome(n * ZONE + 1) === 'strand'; return sea(z) ? 0 : (sea(z - 1) ? soft((m - 460) / 140) : 1) * (sea(z + 1) ? soft((ZONE - m) / 140) : 1); }
  // Gefälle bei Meter s, je nach Landschaft
  fall(s) {
    const calm = this.calm(s); if (!calm) return 0;
    const flat = this.level === undefined ? 1 : Math.max(0, Math.min(1, 1 - (s - this.level) / 120)), g = profile((q) => this.land(q), s, this.city).g; // ohne Szene, die braucht schon fertige Kurven
    return (-0.055 - 0.025 * Math.sin(s / 170)) * flat * g * calm;
  }
  // Zeitsprung: gleiche Kurven, andere Landschaft. Ab Meter `from` wird die Höhe neu gerechnet, danach muss die Welt neu gebaut werden
  shift(zone, from, west = false, day = false) {
    this.zone = zone; this.day = day; this.west = west; this.stations = new Map(); this.lay = null; let last;
    for (let i = Math.max(1, Math.floor(from / STEP)); i < this.nodes.length; i++) { const want = this.fall(i * STEP); last = last === undefined ? want : Math.min(last + 0.003, Math.max(last - 0.003, want)); this.nodes[i].y = this.nodes[i - 1].y + last * STEP; }
  }
  push(k) {
    const n = this.nodes[this.nodes.length - 1];
    const a = n.a + k * STEP, m = n.a + (k * STEP) / 2;
    const s = this.nodes.length * STEP;
    const want = this.fall(s), o = this.nodes[this.nodes.length - 2], last = o ? (n.y - o.y) / STEP : want;
    const grade = Math.min(last + 0.003, Math.max(last - 0.003, want)); // das Gefälle ändert sich immer weich
    this.nodes.push({ x: n.x + Math.sin(m) * STEP, y: n.y + grade * STEP, z: n.z - Math.cos(m) * STEP, a, k });
  }
  straight(len) { for (let i = 0; i < len / STEP; i++) this.push(0); }
  corner() {
    const hard = Math.min(1, this.length / 5000), r = this.r;
    const radius = 95 - 24 * hard - r() * (30 + 5 * hard) + (r() < 0.25 ? 35 : 0);
    let turn = 0.6 + r() * (1 + 0.8 * hard);
    const left = this.heading + MAX_A, right = MAX_A - this.heading; // Platz je Seite
    let dir = r() < 0.5 ? -1 : 1;
    if ((dir < 0 ? left : right) < 0.6 || (r() < 0.6 && (dir < 0 ? left < right : right < left))) dir = -dir;
    this.arc(radius, Math.min(turn, dir < 0 ? left : right), dir);
  }
  arc(radius, turn, dir) {
    const kMax = 1 / radius, ramp = 18;
    const hold = turn / kMax - ramp;
    const len = Math.max(ramp * 2, hold + ramp * 2);
    const peak = turn / (len - ramp);
    const n = Math.round(len / STEP), s0 = this.length;
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5) * STEP, u = Math.min(1, d / ramp, (n * STEP - d) / ramp);
      this.push(dir * peak * u);
    }
    this.heading = this.nodes[this.nodes.length - 1].a;
    this.corners.push({ s: s0, end: this.length, dir, radius: 1 / peak, turn });
  }
  // Rennstrecke mit Ende: Pass, dann Stadt mit weiten Bögen, Zielgerade und Auslauf
  town(pass = PASS) {
    while (this.length < pass) { this.corner(); this.straight(this.r() < 0.35 ? 10 : 25 + this.r() * 75); }
    this.straight(60 + (60 - (this.length % 60)) % 60); // Stadtgrenze auf einer Abschnittsgrenze
    while (this.length % 60) this.straight(STEP);
    this.city = this.level = this.length; this.straight(80);
    if (Math.abs(this.heading) > 0.12) this.arc(150, Math.abs(this.heading), -Math.sign(this.heading));
    const d = this.r() < 0.5 ? -1 : 1;
    this.straight(90); this.arc(130, 0.6, d); this.straight(60); this.arc(130, 0.6, -d); this.straight(220);
    this.finish = this.length; this.straight(900);
  }
  // Zeit abgelaufen: ab Meter `from` (noch nicht gebaut) neu weiterbauen, hinunter in die Stadt bis zum Laden bei `home`
  goHome(from) {
    this.lay = null; for (const [z, k] of this.stations ?? []) if (k * SCENE >= from - SCENE) this.stations.set(z, null);     this.nodes.length = from / STEP + 1; this.corners = this.corners.filter((c) => c.s < from - 4); for (const c of this.corners) c.end = Math.min(c.end, from + 18);
    const k = this.nodes[this.nodes.length - 1].k; this.level = from; for (let i = 1; i <= 9; i++) this.push(k * (1 - i / 9)); this.heading = this.nodes[this.nodes.length - 1].a;
    this.city = from + 120; this.straight(this.city + 30 - this.length); this.arc(this.fly ? 340 : 170, 0.3, this.heading > 0 ? -1 : 1);
    this.home = this.city + 240; this.straight(this.home + 480 - this.length);
  }
  // Die Strasse vor dem Laden, gerade und flach, für den Garage-Bildschirm
  static street() { return new Track(1, 'street'); }
  ensure(s) {
    if (this.finish || this.home) return;
    while (this.length < s) {
      this.corner();
      this.straight(this.r() < 0.35 ? 10 : 25 + this.r() * 75);
    }
  }
  // Knoten i, auch hinter dem Start: dort kommt die Strasse in einem weiten Bogen vom Berg herunter (nur zum Anschauen)
  node(i) {
    if (i >= 0) return this.nodes[i];
    const B = this.behind ??= [this.nodes[0]];
    while (B.length <= -i) {
      const n = B[B.length - 1], d = B.length * STEP, k = d > 50 && d < 200 ? Math.min(1, (d - 50) / 20, (200 - d) / 20) / 130 : 0, a = n.a - k * STEP, m = (n.a + a) / 2;
      B.push({ x: n.x - Math.sin(m) * STEP, y: n.y + 0.055 * STEP, z: n.z + Math.cos(m) * STEP, a, k });
    }
    return B[-i];
  }
  at(s) {
    const f = Math.max(0, s / STEP), i = Math.min(this.nodes.length - 2, f | 0), t = f - i;
    const p = this.nodes[i], q = this.nodes[i + 1], l = (u, v) => u + (v - u) * t;
    return { x: l(p.x, q.x), y: l(p.y, q.y), z: l(p.z, q.z), a: l(p.a, q.a), k: l(p.k, q.k) };
  }
}
