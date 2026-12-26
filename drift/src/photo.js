// Fotomodus: freie Kamera um das stehende Auto (reine Rechnung) und das fertige Bild sichern
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// So weit darf die Kamera links und rechts von der Strassenmitte stehen, dahinter kommen Häuser, Felswand oder Bäume
export const SPACE = { strand: [-14, 8.5], reis: [-14, 14], stadt: [-9.5, 6.2], vorort: [-7.4, 6.6], himmel: [-60, 60], wueste: [-14, 14] }, NARROW = [-8, 5.6];
// Frei herumfliegen: so weit seitlich, zwischen Häusern bleibt es bei SPACE
export const ROAM = { strand: [-60, 22], reis: [-32, 32], stadt: SPACE.stadt, vorort: SPACE.vorort, himmel: [-90, 90], berg: [-26, 18], sakura: [-24, 18], bambus: [-20, 16] }, WASTELAND = [-24, 24], CEIL = 30;
// Meter entlang der Strecke und quer dazu für einen Punkt, gesucht ab s
export function locate(track, x, z, s) { for (let i = 0; i < 5; i++) { const q = track.at(Math.max(0, s)), u = (x - q.x) * Math.sin(q.a) - (z - q.z) * Math.cos(q.a); s = Math.max(0, s + u); if (Math.abs(u) < .02) break; } const q = track.at(s); return { s, d: (x - q.x) * Math.cos(q.a) + (z - q.z) * Math.sin(q.a), q }; }
// Boden neben der Strasse über der Fahrbahn, gleicher Querschnitt wie in world.js
export function ground(track, s, d) { if (Math.abs(d) < 6 || track.fly) return 0; const p = track.profile(s), a = Math.abs(d) - 6, l = (x, y, t) => x + (y - x) * clamp(t, 0, 1); return d > 0 ? (a < 8 ? l(p.w, p.r1, (a - .8) / 7.2) : l(p.r1, p.r2, (a - 8) / 20)) : a < 9 ? l(-.1, p.l1, (a - 1.2) / 7.8) : l(p.l1, p.l2, (a - 9) / 19); }
// Kreist um einen Punkt. Am Anfang ist das die Mitte des Autos, zwei Finger schieben ihn frei durch die Welt
export class Eye {
  // turn: 0 = von vorn, wächst nach rechts um das Auto; tilt = Höhe, dist = Abstand, big = grosse Autos (Sattelzug)
  constructor(turn, tilt, port, big = 1) { this.turn = turn; this.tilt = tilt; this.big = big; this.dist = (port ? 9.6 : 6.6) * big; this.f = port ? 56 : 40; this.home(); }
  // o = Punkt ab der Mitte des Autos in Metern, v = Schwung, todo = was die Finger seit dem letzten Bild geschoben haben (rechts, hoch, vor)
  home() { this.d0 ??= this.dist; this.dist = this.d0; this.o = [0, 0, 0]; this.v = [0, 0, 0]; this.todo = [0, 0, 0]; this.s = null; }
  get moved() { return Math.hypot(...this.o); }
  get free() { return this.moved > .5; }
  drag(dx, dy) { this.turn += dx * .0085; this.tilt = clamp(this.tilt + dy * .005, -.5, 1.35); }
  // näher als ganz nah fliegt nach vorn, weiter als ganz weit nach hinten
  zoom(k) { const d = this.dist / k, lo = 3 * this.big, hi = (this.free ? 34 : 19) * this.big; this.dist = clamp(d, lo, Math.max(hi, Math.min(this.dist, 34 * this.big))); if (d < lo) this.todo[2] += Math.log(lo / d) * 7; else if (d > hi && this.free) this.todo[2] -= Math.log(d / hi) * 12; }
  shift(dx, dy) { const k = this.dist * .0022; this.todo[0] -= dx * k; this.todo[1] += dy * k; }
  axes(h) { const F = [Math.sin(h), -Math.cos(h)], R = [Math.cos(h), Math.sin(h)], a = Math.cos(this.turn), b = Math.sin(this.turn); return [F[0] * a + R[0] * b, F[1] * a + R[1] * b]; } // waagrecht vom Punkt zur Kamera
  // Grenzen quer zur Strasse: am Auto eng, unterwegs weiter
  wide(track, s) { const b = track.biome(s), n = SPACE[b] ?? NARROW, w = track.fly ? SPACE.himmel : ROAM[b] ?? WASTELAND, u = clamp(this.moved / 7, 0, 1), k = u * u * (3 - 2 * u); return track.fly ? [w[0], w[1]] : [n[0] + (w[0] - n[0]) * k, n[1] + (w[1] - n[1]) * k]; }
  // Ein Bild weiter: schieben, Schwung, Tasten go = [rechts, hoch, vor] je -1..1. hold: Finger liegen auf, span = erlaubte Meter der Strecke
  roam(dt, go, hold, car, track, h, span = [0, 1e9]) {
    const [dx, dz] = this.axes(h), S = Math.sin(this.tilt), C = Math.cos(this.tilt), T = this.todo.map((v, i) => v + go[i] * (i === 1 ? 6 : 13) * dt); this.todo = [0, 0, 0]; const some = Math.hypot(...T) > 1e-5, u = go[1] ? 0 : S, w = go[1] ? 1 : C; // Tasten heben senkrecht
    const m = [dz * T[0] - dx * u * T[1] - dx * C * T[2], w * T[1] - S * T[2] * (go[2] ? 0 : 1), -dx * T[0] - dz * u * T[1] - dz * C * T[2]];
    if (some) { if (dt) for (let i = 0; i < 3; i++) this.v[i] += (m[i] / dt - this.v[i]) * .35; } else { const k = Math.exp(-dt * (hold ? 18 : 3.2)); for (let i = 0; i < 3; i++) { this.v[i] *= k; if (!hold) m[i] = this.v[i] * dt; } if (Math.hypot(...this.v) < .05) this.v = [0, 0, 0]; }
    if (Math.hypot(...m) < 1e-6) return; const l = Math.hypot(...m), top = 60 * Math.max(dt, .001) + 3, g = l > top ? top / l : 1; for (let i = 0; i < 3; i++) this.o[i] += m[i] * g;
    const y0 = track.at(car.s).y + (car.alt ?? 0) + .62 * this.big, x = car.x + this.o[0], z = car.z + this.o[2]; let q = locate(track, x, z, this.s ?? car.s); const s = clamp(q.s, ...span), [lo, hi] = this.wide(track, s), d = clamp(q.d, Math.min(lo + 2.2, car.d), Math.max(hi - 2.2, car.d)); if (s !== q.s || d !== q.d) { const p = track.at(s); this.o[0] = p.x + Math.cos(p.a) * d - car.x; this.o[2] = p.z + Math.sin(p.a) * d - car.z; q = { s, d, q: p }; }
    this.s = q.s; const low = Math.min(q.q.y + ground(track, q.s, q.d) + .3, y0); this.o[1] = clamp(y0 + this.o[1], this.free ? low : y0 - 2.5, q.q.y + (track.fly ? 70 : CEIL)) - y0;
  }
  // Kamera, Blickpunkt und Öffnung. h = Richtung des Autos. Ist es seitlich eng, geht sie näher heran und dafür weiter auf
  view(car, track, h) {
    const [ax, az] = this.axes(h), C = Math.cos(this.tilt), dx = ax * C, dz = az * C, X = car.x + this.o[0], Z = car.z + this.o[2], Y = track.at(car.s).y + (car.alt ?? 0) + .62 * this.big + this.o[1], me = this.moved ? locate(track, X, Z, this.s ?? car.s) : { s: car.s, d: car.d };
    const over = (r) => { const q = locate(track, X + dx * r, Z + dz * r, me.s); let [l, m] = this.wide(track, q.s); if (track.bay?.(q.s) || track.bay?.(me.s)) l = Math.min(l, -11); return { out: q.d < Math.min(l, me.d - 2.2) || q.d > Math.max(m, me.d + 2.2), s: q.s, d: q.d, y: q.q.y }; };
    let r = this.dist; if (over(r).out) { let lo = 1.5, hi = r; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (over(m).out) hi = m; else lo = m; } r = lo; }
    const e = over(r), hall = track.scene?.(Math.floor(e.s / 60)) === 'galerie' && Math.abs(e.d) < 8.5, under = Y - e.y < 5.4, roof = hall && under ? 5 : 99, // unter dem Dach der Galerie bleiben, von oben nicht hinein
      x = X + dx * r, z = Z + dz * r, y = clamp(Y + Math.sin(this.tilt) * r, e.y + (hall && !under ? 7 : Math.max(0, ground(track, e.s, e.d)) + .28), e.y + roof), fov = clamp(Math.atan(Math.tan(this.f * Math.PI / 360) * this.dist / r) * 360 / Math.PI, 10, 92);
    return { x, y, z, fov, r, at: [X, Y, Z] };
  }
}
// Bild sichern: am Handy über das Teilen-Menü (dort steht «Bild sichern»), sonst als Datei
export async function keep(file, url) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
}
