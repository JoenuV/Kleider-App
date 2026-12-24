// Manga-Ebene: Speedlines und gemalte Lautzeichen, bewusst mit 15 Bildern pro Sekunde.
const G = { // Striche: x1,y1,x2,y2,Breite
  DO: [[34, 2, 32, 98, 20], [38, 36, 78, 62, 19], [62, 4, 72, 24, 11], [80, 0, 90, 20, 11]],
  GI: [[12, 32, 76, 22, 14], [8, 60, 86, 48, 15], [36, 4, 56, 98, 17], [74, 0, 81, 14, 9], [88, -4, 95, 10, 9]],
  YA: [[16, 52, 84, 40, 13], [84, 40, 66, 62, 11], [36, 28, 54, 98, 15]],
  A: [[10, 14, 88, 12, 17], [88, 12, 60, 44, 15], [50, 32, 40, 66, 15], [40, 66, 18, 96, 13]],
  GA: [[8, 32, 78, 28, 16], [78, 28, 66, 92, 16], [66, 92, 50, 82, 12], [44, 4, 38, 46, 17], [38, 46, 10, 96, 15], [80, 2, 86, 16, 9], [92, -2, 98, 12, 9]],
  BU: [[8, 24, 72, 20, 16], [72, 20, 40, 94, 16], [74, 0, 81, 13, 9], [87, -5, 94, 8, 9]],
  O: [[8, 32, 92, 26, 15], [60, 2, 64, 94, 16], [64, 94, 48, 84, 11], [56, 34, 14, 78, 13]],
  N: [[12, 18, 38, 36, 17], [14, 92, 52, 78, 17], [52, 78, 92, 24, 15]],
};
export class Overlay {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.s = []; this.f = []; this.t = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  size(w, h, r) { this.w = w; this.h = h; this.cv.width = w * r; this.cv.height = h * r; this.r = r; }
  shout(chars, x, y, size, rot, life = .8) { if (this.mute) return; this.s.push({ chars, x, y, size, rot, life, max: life }); if (this.s.length > 4) this.s.shift(); }
  star(x, y, size, life = .3) { this.f.push({ x, y, size, life, max: life }); } // Aufblitzen der Scheinwerfer
  clear() { this.s = []; this.f = []; }
  glyph(k, z, jit) {
    const c = this.x;
    for (const pass of [0, 1]) for (const [a, b, d, e, w] of G[k]) {
      const X = (a / 100) * z, Y = (b / 100) * z, dx = (d - a) / 100 * z, dy = (e - b) / 100 * z, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, W = (w / 100) * z * .62 + (pass ? 0 : z * .035), ex = pass ? 0 : z * .035;
      const p = (t, s, o = 0) => [X + dx * t - uy * W * s + ux * (o * z * .06 + (t ? ex : -ex)) + (Math.random() - .5) * jit, Y + dy * t + ux * W * s + uy * (o * z * .06 + (t ? ex : -ex)) + (Math.random() - .5) * jit];
      c.fillStyle = pass ? '#f7f5ef' : '#07090f'; c.beginPath();
      for (const q of [p(0, 1), p(1, .92, .4), p(1, .5, -.3), p(1, .2, .6), p(1, -.3, -.2), p(1, -.88, .7), p(0, -1, -.4), p(0, -.4, .4), p(0, .3, -.5)]) c.lineTo(...q); c.fill();
    }
  }
  draw(dt, k, fx, fy) {
    this.t += dt; for (const s of this.s) s.life -= dt; this.s = this.s.filter((s) => s.life > 0); for (const f of this.f) f.life -= dt; this.f = this.f.filter((f) => f.life > 0);
    if (this.t < 1 / 15) return; this.t = 0;
    const c = this.x, { w, h } = this; c.setTransform(this.r, 0, 0, this.r, 0, 0); c.clearRect(0, 0, w, h);
    if (k > .02 && !this.calm) { // Tuschelinien zum Fluchtpunkt
      const R = Math.hypot(w, h), n = 40 + k * 120 | 0; c.fillStyle = 'rgba(4,6,12,.88)';
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, ca = Math.cos(a), sa = Math.sin(a), edge = Math.min(ca > 0 ? (w - fx) / ca : ca < 0 ? -fx / ca : 1e9, sa > 0 ? (h - fy) / sa : sa < 0 ? -fy / sa : 1e9);
        const r0 = edge * (1 - (.1 + Math.random() * .38) * (.45 + k * .55)), t = (.6 + Math.random() * 2.6) * (.6 + k); c.beginPath(); c.moveTo(fx + ca * r0, fy + sa * r0); c.lineTo(fx + ca * R - sa * t, fy + sa * R + ca * t); c.lineTo(fx + ca * R + sa * t, fy + sa * R - ca * t); c.fill();
      }
    }
    for (const f of this.f) { const z = f.size * Math.sin(Math.min(1, f.life / f.max * 1.15) * 3.1416) ** .5; for (const [m, col] of [[1.12, '#07090f'], [1, '#fffbe0']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .3927 + .12, r = z * m * (i % 2 ? .13 : i % 4 ? .42 : i % 8 ? .7 : 1); c.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); } c.fill(); } }
    for (const s of this.s) {
      const u = 1 - s.life / s.max, z = s.size * (1 + .35 * Math.max(0, 1 - u * 7)) * (1 + u * .08); c.save(); c.globalAlpha = Math.min(1, s.life * 6); c.translate(s.x, s.y); c.rotate(s.rot); c.transform(1, 0, -.18, 1, 0, 0);
      s.chars.forEach((g, i) => { c.save(); c.translate((i - s.chars.length / 2) * z * .92, -z / 2 + i * z * .08); this.glyph(g, z * (g === 'YA' ? .8 : 1), this.calm ? 0 : z * .018); c.restore(); }); c.restore();
    }
  }
}
