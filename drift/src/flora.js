import * as THREE from 'three';
import { rng } from './rng.js';

// Pflanzen und Dinge der neuen Landschaften als Tuschezeichnung: Zellen [x, y, Breite, Höhe] im Bild 2048 x 1024
export const CELL = { sakura1: [0, 0, 512, 512], sakura2: [512, 0, 512, 512], busch: [1024, 0, 512, 512], lampion: [1536, 0, 192, 256], scheuche: [1792, 0, 256, 512], bambus1: [0, 512, 512, 512], bambus2: [512, 512, 512, 512], laub: [1024, 512, 512, 512], reis: [1536, 512, 512, 128], gras: [1536, 640, 512, 160] };
export const cellUv = (n, flip = false) => { const [a, b, w, h] = CELL[n], e = 3, u0 = (a + e) / 2048, u1 = (a + w - e) / 2048, v0 = 1 - (b + h - e) / 1024, v1 = 1 - (b + e) / 1024, [l, r] = flip ? [u1, u0] : [u0, u1]; return [l, v0, r, v0, r, v1, l, v1]; };

// Baum oder Busch aus vielen gezackten Blattbüscheln, cols von hell nach dunkel, zuletzt die Kontur
export function crown(x, r, ox, oy, bush, cols, bark = '#2a2830') {
  const leaf = (px, py, s, col) => { x.fillStyle = col; x.beginPath(); const a = r() * 6.28; for (let i = 0; i < 7; i++) { const t = a + (i / 7) * 6.28, q = s * (i % 2 ? .45 : 1) * (.7 + r() * .5); x.lineTo(px + Math.cos(t) * q, py + Math.sin(t) * q * .75); } x.fill(); }, ink = cols[4];
  x.save(); x.beginPath(); x.rect(ox + 4, oy, 504, 512); x.clip(); x.translate(0, oy);
  if (!bush) { x.lineCap = 'round'; for (const [w, c] of [[30, '#05080c'], [17, bark]]) { x.strokeStyle = c; for (const [dx, h] of [[0, 180], [-70, 190], [80, 210]]) { x.lineWidth = w * (dx ? .55 : 1); x.beginPath(); x.moveTo(ox + 256, 530); x.quadraticCurveTo(ox + 250, 400, ox + 256 + dx, h); x.stroke(); } } }
  const B = [], n = bush ? 11 : 13;
  for (let i = 0; i < n; i++) { const t = r() * 6.28, q = Math.sqrt(r()); B.push([ox + 256 + Math.cos(t) * q * 165, (bush ? 330 : 190) + Math.sin(t) * q * (bush ? 90 : 115), 58 + r() * 34]); }
  B.sort((a, b) => a[1] - b[1]);
  for (const [bx, by, br] of B) {
    for (let i = 0; i < 46; i++) { const t = r() * 6.28; leaf(bx + Math.cos(t) * br, by + Math.sin(t) * br * .82, 15 + r() * 8, ink); }
    x.fillStyle = ink; x.beginPath(); x.ellipse(bx, by, br, br * .82, 0, 0, 7); x.fill();
    for (let i = 0; i < 150; i++) { const t = r() * 6.28, q = Math.sqrt(r()) * br * .97, dx = Math.cos(t) * q, dy = Math.sin(t) * q * .82, l = -dy / br - dx / br * .5 + r() * .5 - .1; leaf(bx + dx, by + dy, 8 + r() * 7, l > .6 ? cols[0] : l > .28 ? cols[1] : l > -.05 ? cols[2] : cols[3]); }
  }
  if (bush) { x.fillStyle = ink; x.fillRect(ox + 70, 420, 372, 92); }
  x.restore();
}
export function floraTex() {
  const C = document.createElement('canvas'); C.width = 2048; C.height = 1024; const x = C.getContext('2d'), r = rng(19), INK = '#070a10', P = ['#ffd3e2', '#ef9fc0', '#b3628f', '#5e2f58', '#180b1a'];
  crown(x, r, 0, 0, false, P, '#3a2630'); crown(x, r, 512, 0, false, P, '#3a2630'); crown(x, r, 1024, 0, true, ['#f3b4cc', '#c97aa2', '#6d3a62', '#2f1c36', '#12091a']);
  // Lampion
  x.fillStyle = INK; x.fillRect(1626, 0, 12, 40); x.beginPath(); x.ellipse(1632, 134, 84, 100, 0, 0, 7); x.fill(); x.fillRect(1590, 26, 84, 216); x.save(); x.beginPath(); x.ellipse(1632, 134, 74, 90, 0, 0, 7); x.clip(); x.fillStyle = '#fff3cf'; x.fillRect(1540, 30, 190, 210); x.fillStyle = '#ef3b34'; x.fillRect(1540, 30, 190, 52); x.fillRect(1540, 186, 190, 60); x.fillStyle = 'rgba(120,40,20,.28)'; for (let i = 0; i < 9; i++) x.fillRect(1540, 48 + i * 22, 190, 3); x.restore(); x.fillStyle = INK; x.font = '900 70px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('桜', 1632, 136);
  // Vogelscheuche
  const line = (w, c, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); for (const q of p) x.lineTo(...q); x.stroke(); };
  for (const [w, c] of [[24, INK], [12, '#7a5a38']]) { line(w, c, [1920, 180], [1920, 520]); line(w, c, [1806, 232], [2034, 226]); }
  for (const [o, c] of [[9, INK], [0, '#3d5f96']]) { x.fillStyle = c; x.beginPath(); for (const p of [[1836 - o, 204 - o], [2004 + o, 200 - o], [2010 + o, 262 + o], [1968 + o, 262], [1974 + o, 400 + o], [1868 - o, 400 + o], [1874 - o, 264], [1832 - o, 266 + o]]) x.lineTo(...p); x.fill(); } line(7, '#c8412f', [1872, 322], [1970, 322]);
  for (const [q, c] of [[50, INK], [42, '#e9d9b0']]) { x.fillStyle = c; x.beginPath(); x.arc(1920, 152, q, 0, 7); x.fill(); } x.fillStyle = INK; for (const a of [-15, 15]) { x.beginPath(); x.arc(1920 + a, 152, 5, 0, 7); x.fill(); } line(4, INK, [1904, 172], [1920, 178], [1936, 172]); for (const [o, c] of [[8, INK], [0, '#c99a4c']]) { x.fillStyle = c; x.beginPath(); for (const p of [[1840 - o * 1.6, 128 + o], [1920, 58 - o], [2000 + o * 1.6, 128 + o]]) x.lineTo(...p); x.fill(); }
  // Bambus: Halme mit Knoten, oben schmale Blätter
  const blade = (px, py, a, l, w, c) => { const cx = Math.cos(a), sy = Math.sin(a); x.fillStyle = c; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + cx * l * .4 - sy * w, py + sy * l * .4 + cx * w, px + cx * l, py + sy * l); x.quadraticCurveTo(px + cx * l * .4 + sy * w, py + sy * l * .4 - cx * w, px, py); x.fill(); };
  const G = ['#8fc46a', '#4f9150', '#28603f', '#143a2e'], tuft = (px, py, s) => { const n = 5 + (r() * 3 | 0), a0 = r() * .8 + .3, L = []; for (let i = 0; i < n; i++) L.push([a0 + (i / n) * 2.3 + r() * .2, s * (.7 + r() * .5)]); for (const [a, l] of L) blade(px, py, a, l + 7, l * .16 + 5, '#06120f'); for (const [a, l] of L) blade(px, py, a, l, l * .13 + 1, G[(r() * 4) | 0]); };
  const clip = (a, b, w, h, f) => { x.save(); x.beginPath(); x.rect(a + 3, b, w - 6, h); x.clip(); f(); x.restore(); };
  for (const k of [0, 1]) clip(k * 512, 512, 512, 512, () => { const o = k * 512, N = 8, H = Array.from({ length: N }, (_, i) => [o + 50 + i * 58 + r() * 22, (r() - .5) * 46, .75 + r() * .5]);
    for (const [a, l, z] of H) for (const [w, c, e] of [[25, '#06120f', 0], [14, z > 1 ? '#5b9a4a' : '#356f42', 0], [4, z > 1 ? '#b7dc7e' : '#6fae62', -3]]) line(w * z, c, [a + e, 1030], [a + l * .4 + e, 770], [a + l + e, 512]);
    for (const [a, l, z] of H) for (let y = 1010 - r() * 40; y > 520; y -= 44 + r() * 12) { const f = (1030 - y) / 518, px = a + l * f; line(6, '#06120f', [px - 9 * z, y], [px + 9 * z, y]); line(2.5, '#d7ecab', [px - 6 * z, y + 4], [px + 6 * z, y + 4]); }
    for (let i = 0; i < 95; i++) tuft(o + r() * 512, 512 + Math.pow(r(), 1.5) * 300 - 20, 26 + r() * 26); });
  clip(1024, 512, 512, 512, () => { for (let i = 0; i < 190; i++) { const t = r() * 6.28, q = Math.sqrt(r()); tuft(1280 + Math.cos(t) * q * 205, 730 + Math.sin(t) * q * 170, 28 + r() * 26); } });
  // Reihe Reispflanzen, Grasbüschel
  clip(1536, 512, 512, 128, () => { for (let i = 0; i < 15; i++) { const px = 1554 + i * 34; for (const [e, c] of [[5, '#07140f'], [0, 0]]) for (let j = 0; j < 7; j++) { const a = -1.57 + (j - 3) * .2, l = 78 + ((i * 7 + j * 13) % 5) * 7; blade(px, 640, a, l + e, 5 + e, c || ['#d9e88a', '#a3cb5c', '#6da24c'][j % 3]); } } });
  clip(1536, 640, 512, 160, () => { for (let i = 0; i < 70; i++) { const px = 1550 + r() * 484, a = -1.57 + (r() - .5) * .9, l = 60 + r() * 84; blade(px, 800, a, l + 6, 12, '#07100f'); blade(px, 800, a, l, 7, ['#4d7d4a', '#2f5a42', '#7ba05a'][(r() * 3) | 0]); } });
  const t = new THREE.CanvasTexture(C); t.anisotropy = 4; return t;
}
