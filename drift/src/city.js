import * as THREE from 'three';
import { STEP, HALF_W, rng } from './track.js';

// Die Stadt am Ziel. Ein gemalter Atlas: oben Fassaden (12 x 40 m), dann Läden (12 x 4.5 m), unten Leuchtschilder.
const INK = '#06080f', LIT = ['#ffe9a8', '#ffd98a', '#fff6d8', '#ffc877'], NEON = ['#ff3d4a', '#f6e98a', '#58d6ff', '#ff7ac8', '#7dffb0', '#ffb347'];
const SHOPS = ['Ramen', 'Coffee', 'Tyres', '24 h', 'Karaoke', 'Records', 'Sushi', 'Arcade'], SIGNS = ['Hotel', 'Ramen', 'Bar', 'Taxi', 'Sushi', 'Game', 'Park', 'Cafe', 'Books', 'Garage', 'Club', 'Night', 'Noodle', 'Bowl', 'Disco', '24 h'];
export function cityTex() {
  const C = document.createElement('canvas'); C.width = C.height = 2048; const x = C.getContext('2d'), t = new THREE.CanvasTexture(C); t.anisotropy = 8;
  const box = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const paint = () => {
    const r = rng(23), pick = (l) => l[(r() * l.length) | 0]; box('#10141f', 0, 0, 2048, 2048); x.textAlign = 'center'; x.textBaseline = 'middle';
    const wall = ['#2b3145', '#3a3344', '#26364a', '#443b3d', '#2f3a3f', '#1f2740', '#3d4258', '#352c3c'];
    for (let k = 0; k < 8; k++) { // Fassaden
      const o = k * 256; box(wall[k], o, 0, 256, 1024); for (let i = 0; i < 60; i++) { x.globalAlpha = .16; box(INK, o + r() * 250, r() * 1000, 2 + r() * 5, 20 + r() * 120); } x.globalAlpha = 1;
      const office = k % 3 === 1, cols = office ? 2 : 4 + (k % 2), rows = office ? 13 : 12, cw = 256 / cols, rh = 1024 / rows;
      for (let j = 0; j < rows; j++) { const dark = r() < .25; for (let i = 0; i < cols; i++) {
        const a = o + i * cw + cw * (office ? .05 : .16), b = j * rh + rh * .2, w = cw * (office ? .9 : .68), h = rh * (office ? .56 : .6), on = !dark && r() < (office ? .62 : .5), c = pick(LIT);
        box(INK, a - 3, b - 3, w + 6, h + 6); box(on ? c : r() < .5 ? '#141c31' : '#1c2742', a, b, w, h);
        if (on) { if (r() < .5) box('#b98a4c', a, b, w * (.2 + r() * .3), h); if (r() < .3) { x.fillStyle = INK; const q = a + w * (.4 + r() * .4), z = Math.min(w, h) * .18; x.beginPath(); x.arc(q, b + h * .5, z, 0, 7); x.fill(); x.fillRect(q - z * 1.5, b + h * .66, z * 3, h * .34); } }
        for (let m = 1; m < (office ? 5 : 2); m++) box(INK, a + w * m / (office ? 5 : 2) - 2, b, 4, h);
        if (!office && r() < .3) { box('#8b93a8', a + w * .1, b + h + 5, w * .6, rh * .14); box(INK, a + w * .22, b + h + 8, w * .16, rh * .09); } // Klimagerät
      } if (!office && k % 2) { box(INK, o, (j + 1) * rh - 8, 256, 7); box('#59617a', o, (j + 1) * rh - 14, 256, 5); } }
      box(INK, o, 0, 5, 1024); box(INK, o + 251, 0, 5, 1024); box(INK, o, 0, 256, 8);
    }
    for (let k = 0; k < 8; k++) { // Läden
      const o = (k % 4) * 512, b = 1024 + (k >> 2) * 256, n = NEON[k % 6]; box('#1a1f30', o, b, 512, 256); box(INK, o, b, 512, 8);
      box(k % 2 ? n : INK, o + 14, b + 14, 484, 70); if (!(k % 2)) { x.strokeStyle = n; x.lineWidth = 5; x.strokeRect(o + 18, b + 18, 476, 62); } x.fillStyle = k % 2 ? INK : n; x.font = '64px Nightpass,Impact,sans-serif'; x.fillText(SHOPS[k].toUpperCase(), o + 256, b + 52);
      if (k === 2) { for (let i = 0; i < 9; i++) box(i % 2 ? '#4a536b' : '#565f79', o + 20, b + 96 + i * 17, 472, 15); }
      else { box('#fff0be', o + 20, b + 96, 320, 124); box('#ffe08f', o + 366, b + 96, 100, 156); x.strokeStyle = INK; x.lineWidth = 7; x.strokeRect(o + 20, b + 96, 320, 124); x.strokeRect(o + 366, b + 96, 100, 160); box(INK, o + 178, b + 96, 6, 124); box(INK, o + 414, b + 96, 5, 160);
        for (let i = 0; i < 7; i++) { const q = o + 45 + i * 44 + r() * 14, z = 9 + r() * 5; x.fillStyle = i % 3 ? INK : '#8a3038'; x.beginPath(); x.arc(q, b + 152 + r() * 12, z, 0, 7); x.fill(); x.fillRect(q - z * 1.3, b + 172, z * 2.6, 48); }
        for (let i = 0; i < 8; i++) box(i % 2 ? '#c9ccd8' : '#b3262e', o + 14 + i * 61, b + 84, 61, 20); box(INK, o + 14, b + 102, 486, 4); }
    }
    SIGNS.forEach((s, k) => { // senkrechte Schilder
      const o = k * 128, n = NEON[(k * 5 + 1) % 6], full = k % 3 === 0; box(INK, o, 1536, 128, 512); if (full) box(n, o + 10, 1546, 108, 492); else { x.strokeStyle = n; x.lineWidth = 8; x.strokeRect(o + 12, 1548, 104, 488); }
      const l = s.toUpperCase().replace(' ', ''), h = 450 / l.length, z = Math.min(100, h * .98); x.fillStyle = full ? INK : n; x.font = z + 'px Nightpass,Impact,sans-serif'; [...l].forEach((c, i) => x.fillText(c, o + 64, 1570 + h * (i + .5) + z * .04));
    }); t.needsUpdate = true;
  };
  paint(); document.fonts?.load('64px Nightpass', 'RAMEN').then(paint, () => {}); return t;
}

export const WALK = HALF_W + 3.6; // hier beginnen die Häuser
// Ein Abschnitt Stadt. h: Werkzeuge aus der Welt {pt, Buf}
export function buildCity(T, i0, n, { pt, road, solid, city }, shop = false) {
  const r = rng(i0 * 613 + 5), W = HALF_W, UV = 1 / 2048, e = 3;
  const cell = (a, b, w, h) => [(a + e) * UV, 1 - (b + h - e) * UV, (a + w - e) * UV, 1 - (b + e) * UV];
  const quad = (a, b, y0, y1, [u0, v0, u1, v1], col) => city.quad([a[0], a[1] + y0, a[2]], [b[0], b[1] + y0, b[2]], [b[0], b[1] + y1, b[2]], [a[0], a[1] + y1, a[2]], [u0, v0, u1, v0, u1, v1, u0, v1], col);
  const zebra = (s) => Math.abs(s - T.city - 30) < 3 || Math.abs(s - T.finish - 120) < 3, goal = (s) => Math.abs(s - T.finish) < 2.1;
  for (let i = i0; i < i0 + n; i++) {
    const p = T.node(i), q = T.node(i + 1), s = i * STEP, z = s + STEP, m = s + 1, strip = (B, d0, h0, d1, h1, uv, col) => B.quad(pt(p, d0, h0), pt(p, d1, h1), pt(q, d1, h1), pt(q, d0, h0), uv, col);
    strip(road, -W, 0, W, 0, [-W, s, W, s, W, z, -W, z], [1, goal(m) ? 2 : zebra(m) ? 3 : 1, 2]);
    for (const g of shop ? [-1] : [-1, 1]) { const a = g * W, w = g * WALK, o = g * (W + .12), pave = i % 2 ? [.2, .215, .27] : [.225, .24, .3];
      strip(solid, a, 0, a + g * .02, .16, undefined, [.5, .52, .58]); strip(solid, a + g * .02, .16, w, .18, undefined, pave); strip(solid, w, .1, w + g * 26, .1, undefined, [.13, .145, .19]);
      const gate = shop && s - T.home >= 18 && s - T.home < 50; // gegenüber dem Laden offen, dort steht das Auto der Garage
      if (!gate) for (const h of [.5, .8]) strip(solid, o, h, o, h + .11, undefined, h > .6 ? [.8, .82, .86] : [.62, .64, .7]); // Geländer am Trottoir
      if (i % 2 === 0 && !gate) { const c = pt(p, o, .1), f = [Math.sin(p.a) * .09, -Math.cos(p.a) * .09]; solid.quad(c, [c[0] + f[0], c[1], c[2] + f[1]], [c[0] + f[0], c[1] + .82, c[2] + f[1]], [c[0], c[1] + .82, c[2]], undefined, [.6, .62, .68]); }
    }
    if (((i % 10) + 10) % 10 === 5) for (const g of shop ? [-1] : [-1, 1]) { // Laternen, das Licht auf der Strasse malt der Shader
      const x = Math.cos(p.a), y = Math.sin(p.a), b = pt(p, g * (W + .55), 0), k = pt(p, g * (W - 1.1), 6.5), up = (o, d, h) => [o[0] + x * d, o[1] + h, o[2] + y * d], ink = [.05, .06, .1], glow = [6, 5.2, 3.2];
      solid.quad(up(b, -.08, 0), up(b, .08, 0), up(b, .06, 6.6), up(b, -.06, 6.6), undefined, ink); solid.quad(up(b, 0, 6.5), up(b, 0, 6.65), up(k, 0, .12), up(k, 0, 0), undefined, ink);
      solid.quad(up(k, -.5, -.02), up(k, .5, -.02), up(k, .42, .16), up(k, -.42, .16), undefined, ink); solid.quad(up(k, -.42, -.14), up(k, .42, -.14), up(k, .5, -.02), up(k, -.5, -.02), undefined, glow);
    }
  }
  for (const g of [-1, 1]) for (const far of [0, 1]) { if (shop && g > 0 && !far) continue; // vordere Häuserzeile, dahinter Hochhäuser
    let i = i0; const end = i0 + n;
    while (i < end) {
      let w = far ? 8 + ((r() * 4) | 0) : 5 + ((r() * 3) | 0); if (end - i - w < 4) w = end - i;
      const H = far ? 34 + r() * 34 : 9 + r() * r() * 24, D = g * (far ? WALK + 17 : WALK), B = D + g * (far ? 16 : 13), j = Math.min(end, i + w - (far ? 1 : 0)), a = pt(T.node(i), D, .1), b = pt(T.node(j), D, .1), c = pt(T.node(i), B, .1), v = .82 + r() * .4, col = far ? [.62, .68, .86] : [v, v, v * 1.04], side = col.map((q) => q * .62);
      const l = g < 0 ? [a, b] : [b, a], f = (r() * 8) | 0, tow = (h) => { const q = cell(f * 256, 0, 256, 1024); q[1] = q[3] - Math.min(1, h / 40) * (q[3] - q[1]); return q; };
      const y = far ? 0 : 4.5; if (!far) { const k = (r() * 8) | 0; quad(...l, 0, 4.5, cell((k % 4) * 512, 1024 + (k >> 2) * 256, 512, 256), [1, 1, 1]); }
      for (let h = y; h < H; h += 40) quad(...l, h, Math.min(H, h + 40), tow(Math.min(40, H - h)), col);
      const sd = g < 0 ? [c, a] : [a, c]; for (let h = 0; h < H; h += 40) quad(...sd, h, Math.min(H, h + 40), tow(Math.min(40, H - h)), side); // Stirnseite zum Fahrer
      const z = pt(T.node(j), B, .1), at = (o, y) => [o[0], o[1] + y, o[2]]; for (const [m, n] of g < 0 ? [[b, z], [z, c]] : [[z, b], [c, z]]) for (let h = 0; h < H; h += 40) quad(m, n, h, Math.min(H, h + 40), tow(Math.min(40, H - h)), side); // andere Seite und Rückwand, von der Strasse unsichtbar, aber nicht für die freie Kamera
      solid.quad(at(a, H - .02), at(b, H - .02), at(z, H - .02), at(c, H - .02), undefined, far ? [.17, .19, .25] : [.2, .22, .27]); for (const [m, n] of [[a, b], [b, z], [z, c], [c, a]]) solid.quad(at(m, H - .1), at(n, H - .1), at(n, H + .5), at(m, H + .5), undefined, [.11, .13, .18]);
      if (!far) { quad(...l, H, H + .5, [.002, .497, .003, .4975], [.5, .5, .5]);
        if (r() < .75) { const m = Math.min(j - 1, i + 1 + ((r() * (w - 1)) | 0)), k = (r() * 16) | 0, h = 4.8 + r() * 2.5, z = 1.2 + r() * .5, u = cell(k * 128, 1536, 128, 512), e0 = g < 0 ? D + .1 : D - .1 - z, A = pt(T.node(m), e0, 0), E = pt(T.node(m), e0 + z, 0); quad(A, E, h, h + z * 3.6, u, [1.1, 1.1, 1.1]); const f = (o) => [o[0] + Math.sin(T.node(m).a) * .08, o[1], o[2] - Math.cos(T.node(m).a) * .08]; quad(f(E), f(A), h, h + z * 3.6, u, [1.1, 1.1, 1.1]); }
        if (r() < .3) { const k = (r() * 16) | 0, u = cell(k * 128, 1536, 128, 512); const m = i + 1, A = pt(T.node(m), D - g * .12, 0), E = pt(T.node(Math.min(j, m + 1)), D - g * .12, 0); if (H > 13) quad(...(g < 0 ? [A, E] : [E, A]), H - 8, H - 1.4, u, [1.1, 1.1, 1.1]); } }
      i += w;
    }
  }
}
