// Endlose Passstrasse. Heading a: 0 = -z, positiv = Rechtskurve.
// Links (d < 0) liegt das Tal, rechts (d > 0) der Berg.
export const STEP = 2; // Meter pro Knoten
export const HALF_W = 6; // halbe Strassenbreite
const MAX_A = 1.3; // Heading bleibt begrenzt, damit sich die Strecke nie kreuzt

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Track {
  constructor(seed) {
    this.r = rng(seed);
    this.nodes = [{ x: 0, y: 0, z: 0, a: 0, k: 0 }];
    this.corners = [];
    this.heading = 0;
    this.straight(130);
    this.ensure(400);
  }
  get length() { return (this.nodes.length - 1) * STEP; }
  push(k) {
    const n = this.nodes[this.nodes.length - 1];
    const a = n.a + k * STEP, m = n.a + (k * STEP) / 2;
    const s = this.nodes.length * STEP;
    const grade = -0.055 - 0.025 * Math.sin(s / 170);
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
    turn = Math.min(turn, dir < 0 ? left : right);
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
  ensure(s) {
    while (this.length < s) {
      this.corner();
      this.straight(this.r() < 0.35 ? 10 : 25 + this.r() * 75);
    }
  }
  at(s) {
    const f = Math.max(0, s / STEP), i = Math.min(this.nodes.length - 2, f | 0), t = f - i;
    const p = this.nodes[i], q = this.nodes[i + 1], l = (u, v) => u + (v - u) * t;
    return { x: l(p.x, q.x), y: l(p.y, q.y), z: l(p.z, q.z), a: l(p.a, q.a), k: l(p.k, q.k) };
  }
}
