import { settle } from './physics.js';
import * as THREE from 'three';
import { rng } from './track.js';
import { roll } from './race.js';

// Der kleine Laden in der Stadt: hier wohnen die Autos und hier endet jeder Drift-Lauf.
// Masse in Metern: u entlang der Strasse ab T.home, d quer (rechts +), h hoch. Der Laden steht rechts, der Parkplatz direkt davor.
export const BAY = 24, FRONT = 7.6, DEEP = FRONT + 1.3; // DEEP: Mitte des geparkten Autos
const INK = '#06080f', W1 = [1, 1, 1], SANS = '"Hiragino Kaku Gothic StdN","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",sans-serif';
export function shopTex() {
  const C = document.createElement('canvas'); C.width = C.height = 1024; const x = C.getContext('2d'), t = new THREE.CanvasTexture(C); t.anisotropy = 8;
  const box = (c, a, b, w, h, o = 3) => { if (o) { x.fillStyle = INK; x.fillRect(a - o, b - o, w + 2 * o, h + 2 * o); } x.fillStyle = c; x.fillRect(a, b, w, h); };
  const text = (s, a, b, size, col, font = `900 ${size}px ${SANS}`) => { x.font = font; x.fillStyle = col; x.fillText(s, a, b); };
  const paint = () => {
    const r = rng(31); x.textAlign = 'center'; x.textBaseline = 'middle'; box('#2a3040', 0, 0, 1024, 1024, 0);
    const clip = (a, b, w, h, f) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); f(); x.restore(); };
    const stains = (a, b, w, h, n = 26) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(6,8,15,${.08 + r() * .14})`; x.fillRect(a + r() * w, b + r() * h * .7, 2 + r() * 5, 16 + r() * 60); } };
    const stone = (a, b, w, h) => clip(a, b, w, h, () => { box('#4d4e55', a, b, w, h, 0); for (let j = 0; j * 26 < h; j++) for (let i = -1; i * 58 < w; i++) { const ox = a + i * 58 + (j % 2) * 29, oy = b + j * 26, v = r(); x.fillStyle = v < .3 ? '#7d7b7c' : v < .65 ? '#706f73' : '#8b8783'; x.beginPath(); x.roundRect(ox + 2, oy + 2, 54, 22, 5); x.fill(); x.fillStyle = 'rgba(255,250,235,.16)'; x.fillRect(ox + 6, oy + 4, 30 + r() * 14, 3); x.fillStyle = 'rgba(6,8,15,.22)'; x.fillRect(ox + 8 + r() * 24, oy + 12 + r() * 6, 12, 3); } stains(a, b, w, h); });
    const pane = (a, b, w, h, lit, bars = 1) => { box(lit ? '#ffe3a0' : '#2c4560', a, b, w, h); if (lit) { x.fillStyle = '#d9a860'; x.fillRect(a, b, w * .22, h); } else { x.fillStyle = 'rgba(150,190,230,.35)'; x.beginPath(); x.moveTo(a + w * .2, b); x.lineTo(a + w * .5, b); x.lineTo(a + w * .2, b + h); x.lineTo(a, b + h); x.lineTo(a, b + h * .6); x.fill(); } for (let i = 1; i <= bars; i++) box(INK, a + w * i / (bars + 1) - 2, b, 4, h, 0); };
    // Ladenfront 8.3 x 6.2 m
    stone(0, 0, 512, 384); box('#8d97a8', 96, 34, 300, 20); box('#1b2740', 110, 58, 272, 92); for (let i = 0; i < 4; i++) pane(114 + i * 67, 62, 62, 84, i === 1 || i === 2, 0); x.strokeStyle = '#d8dce6'; x.lineWidth = 4; x.strokeRect(92, 104, 306, 58); for (let i = 1; i < 16; i++) { x.beginPath(); x.moveTo(92 + i * 19.2, 104); x.lineTo(92 + i * 19.2, 162); x.stroke(); } box('#6f5a48', 404, 78, 26, 74);
    box('#0f1420', 0, 232, 512, 152, 0); for (const a of [0, 232, 470]) { box('#6b2a28', a, 236, 42, 148); for (let j = 0; j < 9; j++) { x.fillStyle = 'rgba(6,8,15,.4)'; x.fillRect(a, 248 + j * 16, 42, 3); } }
    pane(280, 250, 180, 126, true, 1); box('#e8ebf2', 280, 300, 180, 5, 0); pane(54, 250, 78, 128, true, 0); box('#c9cedb', 118, 312, 6, 22, 0); pane(146, 250, 74, 62, true, 1); box('#7a4a38', 146, 320, 74, 58); x.fillStyle = INK; for (const [a, z] of [[320, 1], [404, .9]]) { x.beginPath(); x.arc(a, 312, 15 * z, 0, 7); x.fill(); x.fillRect(a - 21 * z, 326, 42 * z, 50); } box('#8892a6', 160, 344, 46, 36);
    stone(512, 0, 512, 352); for (const a of [548, 690]) { box('#23252e', a, 176, 128, 90); x.strokeStyle = '#4a4d5c'; x.lineWidth = 3; for (let i = -8; i < 14; i++) clip(a, 176, 128, 90, () => { x.beginPath(); x.moveTo(a + i * 14, 176); x.lineTo(a + i * 14 + 90, 266); x.moveTo(a + i * 14 + 90, 176); x.lineTo(a + i * 14, 266); x.stroke(); }); } // Gitter an der Seitenwand
    // Reinigung nebenan 6.5 x 5 m
    clip(0, 384, 448, 352, () => { box('#6a7078', 0, 384, 448, 352, 0); stains(0, 384, 448, 352); }); pane(40, 398, 200, 74, false, 3); pane(270, 398, 130, 74, true, 1); box('#8a93a4', 0, 384, 448, 12); box('#a9b83c', 0, 494, 448, 76); x.fillStyle = 'rgba(40,50,20,.35)'; for (let i = 0; i < 26; i++) x.fillRect(r() * 440, 494, 2 + r() * 6, 14 + r() * 40); text('クリーニング', 214, 546, 40, '#141a10');
    box('#1a1f2b', 0, 574, 448, 162, 0); for (const a of [0, 206, 408]) box('#7b818a', a, 574, 40, 162); pane(54, 590, 60, 142, true, 2); pane(128, 600, 66, 66, true, 0); box('#54402f', 124, 676, 74, 56); pane(262, 590, 62, 80, true, 0); pane(336, 590, 60, 140, false, 1); box('#54402f', 258, 680, 70, 52);
    // Haus mit Rautenmuster und offene Werkstatt 16 x 5 m
    clip(448, 384, 576, 352, () => { box('#4a5364', 448, 384, 576, 352, 0); x.strokeStyle = '#2b3242'; x.lineWidth = 3; for (let i = -10; i < 26; i++) { x.beginPath(); x.moveTo(448 + i * 34, 384); x.lineTo(448 + i * 34 + 150, 560); x.moveTo(448 + i * 34 + 150, 384); x.lineTo(448 + i * 34, 560); x.stroke(); } });
    pane(480, 410, 130, 76, true, 2); pane(850, 410, 130, 76, false, 2); box(INK, 640, 398, 184, 88); x.strokeStyle = '#ff3d4a'; x.lineWidth = 6; x.strokeRect(648, 406, 168, 72); text('GARAGE', 732, 446, 0, '#ff6a6a', '50px Nightpass,Impact,sans-serif');
    box('#8f98ab', 448, 506, 576, 26); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(6,8,15,.3)'; x.fillRect(448 + i * 14.6, 506, 3, 26); } box('#5a6580', 470, 536, 532, 200); box('#ffe9b0', 470, 536, 532, 14, 0); box('#39435e', 470, 640, 532, 96, 0); box('#c8302f', 470, 636, 532, 6, 0); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { x.fillStyle = '#12151e'; x.beginPath(); x.arc(506 + i * 36, 576 + j * 38, 16, 0, 7); x.fill(); x.fillStyle = i % 2 ? '#c9a13a' : '#aab2c6'; x.beginPath(); x.arc(506 + i * 36, 576 + j * 38, 8, 0, 7); x.fill(); } box('#c8302f', 652, 658, 90, 76); for (let i = 0; i < 4; i++) box('#e04a40', 659, 664 + i * 17, 76, 11, 2); box('#8a6a45', 660, 566, 130, 56); for (let i = 0; i < 7; i++) box('#aab2c6', 674 + i * 16, 576, 5, 20 + (i % 3) * 8, 1); box('#6d5238', 770, 672, 140, 10); box('#4b3a2a', 776, 684, 10, 50); box('#4b3a2a', 894, 684, 10, 50); box('#2f6fae', 930, 650, 54, 84); box('#f7f5ef', 830, 560, 66, 66); box('#e0222b', 834, 564, 58, 26, 0); text('DRIFT', 863, 608, 0, INK, '22px Nightpass,Impact,sans-serif');
    // Markise 8.3 x 1.3 m, senkrechtes Schild, Putz, Bretterzaun
    box('#f4f5f0', 0, 736, 768, 112, 0); box('#c6d83e', 0, 736, 206, 112, 0); text('とうふ', 103, 768, 44, '#1c2a10'); text('油あげ', 103, 816, 44, '#1c2a10'); text('夜走豆腐店', 484, 800, 86, '#12151c'); text('手づくりの店', 484, 750, 20, '#4a5262'); x.fillStyle = 'rgba(80,96,120,.35)'; for (let i = 1; i < 6; i++) x.fillRect(206 + i * 94, 736, 3, 112); box(INK, 0, 736, 768, 5, 0); box('#d8dce4', 0, 838, 768, 10, 0);
    box('#e9ecf4', 768, 736, 64, 192); [...'クリーニング'].forEach((c, i) => text(c === 'ー' ? '｜' : c, 800, 754 + i * 31, 27, i < 3 ? '#d0202c' : '#2450a8'));
    clip(832, 736, 192, 288, () => { box('#7a7263', 832, 736, 192, 288, 0); for (let i = 0; i < 500; i++) { x.fillStyle = r() < .5 ? 'rgba(255,244,214,.1)' : 'rgba(20,16,10,.14)'; x.fillRect(832 + r() * 192, 736 + r() * 288, 3 + r() * 9, 2 + r() * 3); } }); pane(880, 770, 90, 70, true, 1); box('#4f4a40', 832, 736, 192, 10); box('#3f3a34', 832, 980, 192, 44, 0);
    for (let i = 0; i < 8; i++) box(i % 2 ? '#4a3527' : '#57402f', 640, 928 + i * 12, 192, 9, 2);
    t.needsUpdate = true;
  };
  paint(); document.fonts?.load('50px Nightpass', 'GARAGE').then(paint, () => {}); return t;
}

export function buildShop(T, { solid, city, spr }) {
  const n = T.node(T.home / 2), S = Math.sin(n.a), K = Math.cos(n.a), r = rng(8), F = FRONT, B0 = BAY - 2.2, B1 = BAY + 2.2;
  const P = (u, d, h) => [n.x + S * u + K * d, n.y + h, n.z - K * u + S * d], q = (B, a, b, c, e, uv, col) => B.quad(P(...a), P(...b), P(...c), P(...e), uv, col);
  const cell = (a, b, w, h) => { const e = 1.5, f = 1 / 1024, u0 = (a + e) * f, u1 = (a + w - e) * f, v0 = 1 - (b + h - e) * f, v1 = 1 - (b + e) * f; return [u0, v0, u1, v0, u1, v1, u0, v1]; };
  const front = (u0, u1, h0, h1, c, col = W1, d = F) => q(city, [u1, d, h0], [u0, d, h0], [u0, d, h1], [u1, d, h1], cell(...c), col); // zur Strasse: links im Bild ist weiter vorn
  const side = (u, d0, d1, h0, h1, c, col = W1) => q(city, [u, d0, h0], [u, d1, h0], [u, d1, h1], [u, d0, h1], cell(...c), col);
  const top = (u0, u1, d0, d1, h, col) => q(solid, [u0, d0, h], [u0, d1, h], [u1, d1, h], [u1, d0, h], undefined, col), PLASTER = [832, 736, 192, 288], ink = [.05, .06, .1], grey = [.5, .54, .6];
  // Platz ohne Bordstein: alter Beton mit Platten und Rissen
  for (let i = 0; i < 30; i++) { const c = .27 + r() * .06; top(i * 2, i * 2 + 2, 6, F, .02, [c, c * 1.02, c * 1.1]); if (i * 2 + 2 > B0 && i * 2 < B1) top(Math.max(B0, i * 2), Math.min(B1, i * 2 + 2), F, 16, .02, [c, c * 1.02, c * 1.1]); } top(0, 60, 16, 46, .0, [.03, .035, .06]);
  // Häuser: Putzbau, Parkplatz, Laden, Reinigung, Durchgang, Haus mit Werkstatt
  front(0, 10.6, 0, 6.4, PLASTER, [.72, .8, 1]); front(10.6, B0, 0, 5.4, PLASTER); q(city, [B0, 16, 0], [B0, F, 0], [B0, F, 5.4], [B0, 16, 5.4], cell(832, 850, 100, 120), [.6, .6, .6]); side(0, F, 18, 0, 6.4, [832, 850, 100, 120], [.45, .5, .62]);
  front(B1, 34.5, 0, 6.2, [0, 0, 512, 384]); side(B1, F, 17, 0, 6.2, [512, 0, 512, 352], [.86, .86, .9]);
  front(34.5, 41, 0, 5, [0, 384, 448, 352]); front(44, 60, 0, 5.4, [448, 384, 576, 352]); side(44, F, 18, 0, 5.4, [832, 850, 100, 120], [.5, .56, .7]); q(city, [41, 18, 0], [41, F, 0], [41, F, 5], [41, 18, 5], cell(832, 850, 100, 120), [.4, .45, .55]);
  front(B0, B1, 0, 2.3, [640, 928, 192, 96], [.8, .8, .8], 16); for (const g of [B0 + .1, B1 - .1]) q(solid, [g - .09, 15.9, 0], [g + .09, 15.9, 0], [g + .09, 15.9, 3], [g - .09, 15.9, 3], undefined, [.2, .13, .1]); q(solid, [B0, 15.9, 2.85], [B1, 15.9, 2.85], [B1, 15.9, 3.05], [B0, 15.9, 3.05], undefined, [.26, .17, .12]);
  for (const [a, b, h] of [[0, 10.6, 6.4], [10.6, B0, 5.4], [34.5, 41, 5], [44, 60, 5.4]]) { q(solid, [b, F - .15, h - .02], [a, F - .15, h - .02], [a, F - .15, h + .26], [b, F - .15, h + .26], undefined, ink); top(a, b, F - .15, 18, h + .26, ink); }
  // Markise über dem Laden, Schild der Reinigung
  q(city, [34.6, F - 1.05, 2.45], [B1 - .1, F - 1.05, 2.45], [B1 - .1, F - .02, 3.75], [34.6, F - .02, 3.75], cell(0, 736, 768, 112), [1.05, 1.05, 1.05]); for (const g of [B1 - .1, 34.6]) q(solid, [g, F - 1.05, 2.45], [g, F, 2.45], [g, F, 3.75], [g, F - .02, 3.75], undefined, [.8, .82, .84]); q(solid, [34.6, F - 1.06, 2.36], [B1 - .1, F - 1.06, 2.36], [B1 - .1, F - 1.06, 2.46], [34.6, F - 1.06, 2.46], undefined, ink);
  for (const [u, k] of [[34.95, 1], [35.02, -1]]) q(city, [u, F - 1.1 + (k < 0 ? .9 : 0), 2.9], [u, F - 1.1 + (k < 0 ? 0 : .9), 2.9], [u, F - 1.1 + (k < 0 ? 0 : .9), 5.5], [u, F - 1.1 + (k < 0 ? .9 : 0), 5.5], cell(768, 736, 64, 192), [1.05, 1.05, 1.05]);
  // Efeu: dichte Büsche über Dachkante und Seitenwand
  const leaf = (a, b, h, z) => { const v = .75 + r() * .5, f = r() < .5 ? [.502, .748] : [.748, .502], g = [f[0], .19, f[1], .19, f[1], .92, f[0], .92]; q(spr, [a[0], a[1], h], [b[0], b[1], h], [b[0], b[1], h + z], [a[0], a[1], h + z], g, [v, v * 1.05, v]); };
  // Jeder Busch liegt in seiner eigenen Tiefe und keiner schneidet die Ecke, sonst flimmern die Blätter ineinander
  for (let i = 0; i < 17; i++) { const z = 1.5 + r() * 1.1, u = Math.max(B1 + z * .7, B1 - .4 + r() * 8.4), h = 5.6 + r() * .55 - (u > 33 || u < B1 + 2.4 ? .7 : 0); leaf([u + z * .7, F - .1 - i * .035], [u - z * .7, F - .1 - i * .035], h, z); }
  for (let i = 0; i < 22; i++) { const z = 1.6 + r() * 1.2, d = Math.max(F - .1 + z * .7, F + .2 + r() * 9), u = B1 - .08 - i * .03; leaf([u, d - z * .7], [u, d + z * .7], 4.6 + r() * 1.5, z); }
  for (let i = 0; i < 12; i++) { const z = 2 + r(), u = B1 + z * .7 + r() * 7, d = F + 1.5 + i * .5; leaf([u + z * .7, d], [u - z * .7, d], 5.7, z); }
  // Strommasten mit Trafos und durchhängenden Kabeln
  const tube = (u, d, h0, h1, R0, col, R1 = R0) => { for (let i = 0; i < 8; i++) { const a = i * .7854, b = a + .7854, f = (t, h, R) => [u + Math.cos(t) * R, d + Math.sin(t) * R, h], s = .75 + .35 * Math.sin(a - 2); q(solid, f(a, h0, R0), f(b, h0, R0), f(b, h1, R1), f(a, h1, R1), undefined, col.map((c) => c * s)); if (h1 - h0 < 2) q(solid, f(a, h1, R1), f(b, h1, R1), [u, d, h1], [u, d, h1], undefined, col); } };
  const poles = [[2, 6.45], [B1 + .55, 6.4], [42.4, 6.5], [59, 6.5]], Z = [-.8, 0, .8]; for (const [u, d] of poles) { tube(u, d, 0, 8.6, .15, grey, .11); for (const h of [8.1, 7.4]) q(solid, [u, d - 1, h], [u, d + 1, h], [u, d + 1, h + .13], [u, d - 1, h + .13], undefined, [.4, .43, .5]); tube(u - .1, d + .5, 6.1, 7, .27, [.52, .56, .62]); }
  q(solid, [B1 + .55, 6.4, 5.2], [B1 + .55, 5.3, 5.55], [B1 + .55, 5.3, 5.62], [B1 + .55, 6.4, 5.3], undefined, grey); q(solid, [B1 + .25, 5.0, 5.5], [B1 + .85, 5.0, 5.5], [B1 + .85, 5.6, 5.5], [B1 + .25, 5.6, 5.5], undefined, [6, 5.4, 3.6]);
  const wire = (a, b, sag, w = .022) => { for (let i = 0; i < 10; i++) { const f = (t) => a.map((v, k) => v + (b[k] - v) * t - (k === 2 ? sag * 4 * t * (1 - t) : 0)), A = f(i / 10), E = f((i + 1) / 10); q(solid, A, E, [E[0], E[1], E[2] + w], [A[0], A[1], A[2] + w], undefined, [.02, .02, .04]); } };
  for (let i = 0; i < 3; i++) for (const z of Z) wire([poles[i][0], poles[i][1] + z, 8.25], [poles[i + 1][0], poles[i + 1][1] + z, 8.25], .55); wire([B1 + .55, 6.4, 7.2], [30, F, 5.9], .3); wire([42.4, 6.5, 7.2], [39, F, 4.9], .3);
  // Kisten und Eimer vor dem Laden
  const crate = (u, d, w, h, c) => { for (const [a, b] of [[[u + w, d], [u, d]], [[u, d], [u, d + .5]], [[u + w, d + .5], [u + w, d]]]) { q(solid, [...a, .02], [...b, .02], [...b, h], [...a, h], undefined, c); q(solid, [...a, h - .07], [...b, h - .07], [...b, h], [...a, h], undefined, ink); } top(u, u + w, d, d + .5, h, c.map((v) => v * 1.2)); };
  crate(31.4, F - .6, .75, .7, [.36, .42, .5]); crate(35.6, F - .6, .9, .55, [.42, .29, .18]); tube(38.6, F - .35, .02, .6, .24, [.18, .4, .62]);
}

// Rückwärts einparken: heranrollen, nach links ausholen, dann in einem Zug neben den Laden
const TH = 0.7, R1 = 9, R2 = 5.5, DE = 5.4, DP = DEEP, V1 = 4.5, H = Math.PI / 2, ease = (t) => t * t * (3 - 2 * t);
const U2 = BAY + R2 * (1 - Math.sin(TH)), D2 = DE - R2 * Math.cos(TH), U1 = U2 - R1 * Math.sin(TH), D1 = D2 + R1 * (1 - Math.cos(TH));
export const APPROACH = U1; // hier beginnt das Einparken, Meter ab T.home
export class Parking {
  constructor(c) { this.c = c; this.t = 0; this.T = c.track; this.s0 = c.s; this.d0 = c.d; this.v0 = Math.max(V1, c.v); this.phase = 0; this.end = this.T.home + U1; }
  get done() { return this.phase === 4; }
  step(dt) {
    const c = this.c, T = this.T; c.drift = 0; c.touch = 0; c.hit = 0; c.boost = 0; c.beta *= Math.exp(-dt * 4); settle(c, dt);
    let u, d, th = 0;
    if (this.phase === 0) {
      const len = Math.max(1, this.end - this.s0), f = Math.min(1, (c.s - this.s0) / len); c.v = Math.sqrt(this.v0 ** 2 + (V1 * V1 - this.v0 ** 2) * f); c.s = Math.min(this.end, c.s + c.v * dt); c.braking = c.v > V1 + .5;
      const g = Math.min(1, (c.s - this.s0) / len), slope = (6 * g * (1 - g) * (D1 - this.d0)) / len; c.d = this.d0 + (D1 - this.d0) * ease(g); c.steer *= Math.exp(-dt * 6);
      const p = T.at(c.s); c.phi += (p.a + Math.atan(slope) - c.phi) * Math.min(1, dt * 7); c.x = p.x + Math.cos(p.a) * c.d; c.z = p.z + Math.sin(p.a) * c.d; c.y = p.y; if (g >= 1) { this.phase = 1; this.t = 0; } return;
    }
    this.t += dt;
    if (this.phase === 1) { const L = R1 * TH, D = 2 * L / V1, t = Math.min(1, this.t / D); th = TH * (1 - (1 - t) ** 2); u = U1 + R1 * Math.sin(th); d = D1 - R1 * (1 - Math.cos(th)); c.v = V1 * (1 - t); c.steer += (-1 - c.steer) * Math.min(1, dt * 6); c.braking = true; if (t >= 1) { this.phase = 2; this.t = 0; } }
    else if (this.phase === 2) { th = TH; u = U2; d = D2; c.v = 0; c.steer += (1 - c.steer) * Math.min(1, dt * 9); c.braking = true; if (this.t > .35) { this.phase = 3; this.t = 0; } }
    else { const A = R2 * (H - TH), L = A + DP - DE, D = 3.3, t = Math.min(1, this.t / D), l = L * ease(t); c.v = -L * 6 * t * (1 - t) / D; c.braking = t > .6 || this.phase === 4;
      if (l < A) { th = TH + l / R2; u = U2 - R2 * (Math.sin(th) - Math.sin(TH)); d = D2 + R2 * (Math.cos(TH) - Math.cos(th)); } else { th = H; u = BAY; d = DE + l - A; c.steer *= Math.exp(-dt * 5); } if (t >= 1) { this.phase = 4; c.v = 0; } }
    const p = T.at(T.home + u); c.s = T.home + u; c.d = d; c.x = p.x + Math.cos(p.a) * d; c.z = p.z + Math.sin(p.a) * d; c.y = p.y; c.phi = p.a - th;
  }
}

// Mit Anhänger passt niemand auf den Parkplatz: am Strassenrand vor dem Laden ausrollen
export class Halt {
  constructor(c) { this.c = c; this.halt = true; this.phase = 0; this.end = c.track.home + 28; }
  get done() { return this.phase === 4; }
  step(dt) { const c = this.c; if (this.phase === 4) { c.braking = true; return; } roll(c, -3.4, this.end, dt); this.phase = c.v > 6 ? 0 : c.v > 0 ? 1 : 4; }
}
