// Fotomodus: freie Kamera um das stehende Auto (reine Rechnung) und das fertige Bild sichern
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// So weit darf die Kamera links und rechts von der Strassenmitte stehen, dahinter kommen Häuser, Felswand oder Bäume
export const SPACE = { strand: [-14, 8.5], reis: [-14, 14], stadt: [-9.5, 6.2], vorort: [-7.4, 6.6], himmel: [-60, 60], wueste: [-14, 14] }, NARROW = [-8, 5.6];
export class Eye {
  // turn: 0 = von vorn, wächst nach rechts um das Auto; tilt = Höhe, dist = Abstand, big = grosse Autos (Sattelzug)
  constructor(turn, tilt, port, big = 1) { this.turn = turn; this.tilt = tilt; this.big = big; this.dist = (port ? 9.6 : 6.6) * big; this.f = port ? 56 : 40; this.x = this.y = 0; }
  drag(dx, dy) { this.turn += dx * .0085; this.tilt = clamp(this.tilt + dy * .005, -.06, 1.35); }
  zoom(k) { this.dist = clamp(this.dist / k, 3 * this.big, 19 * this.big); }
  shift(dx, dy) { const k = this.dist * .0016; this.x = clamp(this.x - dx * k, -4 * this.big, 4 * this.big); this.y = clamp(this.y + dy * k, -2.5 * this.big, 2.5 * this.big); }
  // Kamera, Blickpunkt und Öffnung. h = Richtung des Autos. Ist es seitlich eng, geht sie näher heran und dafür weiter auf
  view(car, track, h) {
    const p = track.at(car.s), F = [Math.sin(h), -Math.cos(h)], R = [Math.cos(h), Math.sin(h)], ct = Math.cos(this.tilt), a = Math.cos(this.turn) * ct, b = Math.sin(this.turn) * ct, dx = F[0] * a + R[0] * b, dz = F[1] * a + R[1] * b, y0 = p.y + (car.alt ?? 0) + .62 * this.big;
    const over = (r) => { const x = car.x + dx * r, z = car.z + dz * r; let s = car.s; for (let i = 0; i < 3; i++) { const q = track.at(Math.max(0, s)); s += (x - q.x) * Math.sin(q.a) - (z - q.z) * Math.cos(q.a); } s = Math.max(0, s); const q = track.at(s), d = (x - q.x) * Math.cos(q.a) + (z - q.z) * Math.sin(q.a); let [l, m] = SPACE[track.biome(s)] ?? NARROW; if (track.fly) [l, m] = SPACE.himmel; if (track.bay?.(s) || track.bay?.(car.s)) l = Math.min(l, -11); return { out: d < Math.min(l, car.d - 2.2) || d > Math.max(m, car.d + 2.2), s, y: q.y }; };
    let r = this.dist; if (over(r).out) { let lo = 1.5, hi = r; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (over(m).out) hi = m; else lo = m; } r = lo; }
    const e = over(r), roof = track.scene?.(Math.floor(e.s / 60)) === 'galerie' ? 5 : 99, x = car.x + dx * r, z = car.z + dz * r, y = clamp(y0 + Math.sin(this.tilt) * r, e.y + .28, e.y + roof), fov = clamp(Math.atan(Math.tan(this.f * Math.PI / 360) * this.dist / r) * 360 / Math.PI, 10, 92);
    const n = Math.hypot(dx, dz) || 1, k = r / this.dist; return { x, y, z, fov, r, at: [car.x - dz / n * this.x * k, y0 + this.y * k, car.z + dx / n * this.x * k] };
  }
}
// Bild sichern: am Handy über das Teilen-Menü (dort steht «Bild sichern»), sonst als Datei
export async function keep(file, url) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
}
