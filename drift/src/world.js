import * as THREE from 'three';
import { STEP, HALF_W, rng } from './track.js';
import { roadMat, wallMat, solidMat, groundMat, spriteMat, cityMat } from './shader.js';
import { cityTex, buildCity } from './city.js';
import { shopTex, buildShop } from './shop.js';
import { GATE } from './physics.js';

const SEG = 30; // Knoten je Abschnitt
export const BACK = 330; // Sichtweite nach hinten, wenn die Kamera das Auto von vorn zeigt

// Bäume und Schilder werden als Tuschezeichnung in einen Atlas gemalt.
function atlas() {
  const C = document.createElement('canvas'); C.width = 2048; C.height = 512; const x = C.getContext('2d'), r = rng(7);
  const leaf = (px, py, s, col) => { x.fillStyle = col; x.beginPath(); const a = r() * 6.28; for (let i = 0; i < 7; i++) { const t = a + (i / 7) * 6.28, q = s * (i % 2 ? .45 : 1) * (.7 + r() * .5); x.lineTo(px + Math.cos(t) * q, py + Math.sin(t) * q * .75); } x.fill(); };
  for (let k = 0; k < 3; k++) {
    const ox = k * 512, bush = k === 2; x.save(); x.beginPath(); x.rect(ox + 4, 0, 504, 512); x.clip();
    if (!bush) { x.strokeStyle = '#05080c'; x.lineCap = 'round'; for (const [w, c] of [[30, '#05080c'], [17, '#2a2830']]) { x.strokeStyle = c; for (const [dx, h] of [[0, 180], [-70, 190], [80, 210]]) { x.lineWidth = w * (dx ? .55 : 1); x.beginPath(); x.moveTo(ox + 256, 530); x.quadraticCurveTo(ox + 250, 400, ox + 256 + dx, h); x.stroke(); } } }
    const B = []; const n = bush ? 11 : 13;
    for (let i = 0; i < n; i++) { const t = r() * 6.28, q = Math.sqrt(r()); B.push([ox + 256 + Math.cos(t) * q * 165, (bush ? 330 : 190) + Math.sin(t) * q * (bush ? 90 : 115), 58 + r() * 34]); }
    B.sort((a, b) => a[1] - b[1]);
    for (const [bx, by, br] of B) {
      for (let i = 0; i < 46; i++) { const t = r() * 6.28; leaf(bx + Math.cos(t) * br, by + Math.sin(t) * br * .82, 15 + r() * 8, '#04090d'); }
      x.fillStyle = '#04090d'; x.beginPath(); x.ellipse(bx, by, br, br * .82, 0, 0, 7); x.fill();
      for (let i = 0; i < 150; i++) { const t = r() * 6.28, q = Math.sqrt(r()) * br * .97, dx = Math.cos(t) * q, dy = Math.sin(t) * q * .82, l = -dy / br - dx / br * .5 + r() * .5 - .1; leaf(bx + dx, by + dy, 8 + r() * 7, l > .6 ? '#2f5548' : l > .28 ? '#1f3f38' : l > -.05 ? '#13292b' : '#0a171c'); }
    }
    if (bush) { x.fillStyle = '#04090d'; x.fillRect(ox + 70, 420, 372, 92); }
    x.restore();
  }
  for (const s of [0, 1]) { // Kurvenpfeile
    const ox = 1536 + s * 256; x.fillStyle = '#07090f'; x.fillRect(ox, 0, 256, 512); x.fillStyle = '#eebf28'; x.fillRect(ox + 20, 20, 216, 472); x.fillStyle = '#07090f';
    x.save(); x.translate(ox + 128, 256); if (!s) x.scale(-1, 1); x.beginPath(); for (const p of [[-80, -190], [0, -190], [85, 0], [0, 190], [-80, 190], [5, 0]]) x.lineTo(...p); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(C); t.anisotropy = 4; return t;
}

class Buf {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
  quad(a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1], col = [1, 1, 1]) {
    const n = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.u.push(...uv); for (let k = 0; k < 4; k++) this.c.push(...col);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
}

export class World {
  constructor(scene) {
    this.scene = scene; this.chunks = new Map();
    this.m = { road: roadMat(), wall: wallMat(), solid: solidMat(), ground: groundMat(), sprite: spriteMat(atlas()) };
    this.gateMat = [['+ TIME', '#e0222b'], ['CITY', '#1c7a55'], ['FINISH', '#07090f']].map(([s, c]) => new THREE.MeshBasicMaterial({ map: gateTex(s, c), side: THREE.DoubleSide }));
  }
  reset(track, s = 0) { for (const g of this.chunks.values()) this.drop(g); this.chunks.clear(); this.track = track; this.paint(); this.update(s, 99, BACK); }
  drop(g) { this.scene.remove(g); g.traverse((o) => o.geometry?.dispose()); }
  update(s, budget = 1, back = 25) { // back: so weit bleibt die Strasse hinter dem Auto stehen
    const L = SEG * STEP, a = Math.max(-Math.ceil(BACK / L), Math.floor((s - back) / L)), b = Math.floor((s + 330) / L);
    this.track.ensure((b + 2) * L);
    for (const [k, g] of this.chunks) if (k < a || k > b) { this.drop(g); this.chunks.delete(k); }
    for (let k = a; k <= b && budget > 0; k++) if (!this.chunks.has(k)) { const g = this.build(k); this.chunks.set(k, g); this.scene.add(g); budget--; }
  }
  // Der Lauf ist vorbei: hinter dem letzten gebauten Abschnitt führt die Strasse in die Stadt
  goHome() { this.track.goHome((Math.max(...this.chunks.keys()) + 1) * SEG * STEP); this.paint(); }
  paint() { if (this.track.city) this.m.city ??= cityMat(cityTex()); if (this.track.home) this.m.shop ??= cityMat(shopTex()); }
  build(k) {
    const T = this.track, r = rng(k * 7919 + 13), i0 = k * SEG, W = HALF_W;
    const road = new Buf(), wall = new Buf(), ground = new Buf(), solid = new Buf(), spr = new Buf();
    const pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d];
    if (T.city <= i0 * STEP) {
      const city = new Buf(), G = new THREE.Group(); const shop = i0 * STEP === T.home; buildCity(T, i0, SEG, { pt, road, solid, city }, shop);
      if (shop) { const own = new Buf(); buildShop(T, { solid, city: own, spr }); G.add(own.mesh(this.m.shop), spr.mesh(this.m.sprite)); }
      G.add(road.mesh(this.m.road), solid.mesh(this.m.solid), city.mesh(this.m.city)); this.gate(G, i0, pt); return G;
    }
    // Vor der Stadt laufen Hang und Tal flach aus
    const edge = T.city, flat = (s) => (edge ? Math.min(1, Math.max(.04, (edge - s) / 90)) : 1), hill = (n, d, h) => pt(n, d, h > 0 ? 2.6 + (h - 2.6) * flat(n.i * STEP) : h * flat(n.i * STEP));
    const blue = [.36, .42, .56], hi = [.55, .62, .76], ink = [.02, .025, .05];
    for (let i = i0; i < i0 + SEG; i++) {
      const p = T.node(i), q = T.node(i + 1), s = i * STEP, e = s + STEP;
      p.i = i; q.i = i + 1;
      const slope = (B, d0, h0, d1, h1) => B.quad(hill(p, d0, h0), hill(p, d1, h1), hill(q, d1, h1), hill(q, d0, h0));
      const strip = (B, d0, h0, d1, h1, uv, col) => B.quad(pt(p, d0, h0), pt(p, d1, h1), pt(q, d1, h1), pt(q, d0, h0), uv, col);
      strip(road, -W, 0, W, 0, [-W, s, W, s, W, e, -W, e]);
      strip(wall, W, 0, W + .25, 2.6, [0, s, 2.6, s, 2.6, e, 0, e]);
      strip(wall, W + .25, 2.6, W + .8, 2.62, [2.6, s, 2.7, s, 2.7, e, 2.6, e]);
      slope(ground, W + .8, 2.6, W + 8, 7); slope(ground, W + 8, 7, W + 28, 24);
      strip(ground, -W, 0, -W - 1.2, -.1); slope(ground, -W - 1.2, -.1, -W - 9, -7); slope(ground, -W - 9, -7, -W - 28, -20);
      // Leitplanke
      const g = -W - .1;
      strip(solid, g, .42, g, .46, undefined, ink); strip(solid, g + .02, .46, g + .1, .56, undefined, blue); strip(solid, g + .1, .56, g + .02, .64, undefined, hi); strip(solid, g + .02, .64, g + .1, .74, undefined, blue); strip(solid, g + .1, .74, g, .84, undefined, hi); strip(solid, g, .84, g, .89, undefined, ink);
      if (i % 2 === 0) { const a = pt(p, g - .08, -.3), c = pt(p, g - .08, .8), f = [Math.sin(p.a) * .16, 0, -Math.cos(p.a) * .16], add = (u) => [u[0] + f[0], u[1], u[2] + f[2]]; solid.quad(a, add(a), add(c), c, undefined, [.25, .29, .4]); }
    }
    const board = (n, d, h, w, ht, cell, tw, col) => { // Bild quer zur Fahrbahn
      const a = n.a + tw, cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2, o = (Math.abs(d) > W + 3 ? hill : pt)(n, d, h), u0 = cell[0], u1 = cell[1];
      spr.quad([o[0] - cx, o[1], o[2] - cz], [o[0] + cx, o[1], o[2] + cz], [o[0] + cx, o[1] + ht, o[2] + cz], [o[0] - cx, o[1] + ht, o[2] - cz], [u0, 0, u1, 0, u1, 1, u0, 1], col);
    };
    const tint = () => { const v = .8 + r() * .5; return [v, v, v * (.9 + r() * .2)]; };
    const cell = (c) => (r() < .5 ? [c / 4 + .002, (c + 1) / 4 - .002] : [(c + 1) / 4 - .002, c / 4 + .002]);
    for (let j = 0; j < 40; j++) { // Bergwald
      const n = T.node(i0 + ((r() * SEG) | 0)), t = r(), d = W + 3.5 + t * 20, h = d < W + 8 ? 2.6 + (d - W - .8) * .6 : 7 + (d - W - 8) * .85, z = 8 + r() * 6;
      board(n, d, h - 1.2, z, z, cell(r() < .5 ? 0 : 1), -.35 + r() * .3, tint());
    }
    for (let j = 0; j < 26; j++) { const n = T.node(i0 + ((r() * SEG) | 0)), z = 3 + r() * 2; board(n, W + 1.6 + r() * 2, 2.3, z, z * .9, cell(2), -.3, tint()); }
    for (let j = 0; j < 24; j++) { // Talseite, Kronen unterhalb der Strasse
      const n = T.node(i0 + ((r() * SEG) | 0)), d = -W - 3.2 - r() * 16, z = 7 + r() * 4; board(n, d, d * .78 + 3 - z * .42 - r() * 2, z, z, cell(r() < .5 ? 0 : 1), .3, tint());
    }
    for (let j = 0; j < 14; j++) { const n = T.node(i0 + ((r() * SEG) | 0)), z = 2 + r() * 1.4; board(n, -W - 1.9 - r() * 1.5, -1.6, z, z * .9, cell(2), .3, tint()); }
    for (const c of T.corners) if (c.radius < 82 && c.end > i0 * STEP && c.s < (i0 + SEG) * STEP) for (let s = c.s + 12; s < c.end - 4; s += 11) {
      const i = Math.round(s / STEP); if (i < i0 || i >= i0 + SEG) continue; const n = T.node(i), u = c.dir > 0 ? [.8755, .9995] : [.7505, .8745];
      board(n, c.dir > 0 ? -W - .5 : W - .12, c.dir > 0 ? .95 : 1, .85, 1.35, u, c.dir * .6, [1.05, 1.05, 1.05]);
    }
    const G = new THREE.Group();
    G.add(road.mesh(this.m.road), wall.mesh(this.m.wall), ground.mesh(this.m.ground), solid.mesh(this.m.solid), spr.mesh(this.m.sprite));
    this.gate(G, i0, pt); return G;
  }
  gate(G, i0, pt) { // Zeittor, im Rennen Ortstafel und Ziel
    const T = this.track, W = HALF_W, on = (s) => s >= i0 * STEP && s < (i0 + SEG) * STEP, l = T.city ? [[T.city - 2, 1], ...(T.finish ? [[T.finish, 2]] : [])] : [[Math.ceil((i0 * STEP + .01) / GATE) * GATE, 0]];
    for (const [s, k] of l) if (on(s)) {
      const n = T.nodes[s / STEP], a = pt(n, -W - .4, 4.6), b = pt(n, W + .2, 4.6), B = new Buf(), P = new Buf();
      B.quad(a, b, [b[0], b[1] + 1.5, b[2]], [a[0], a[1] + 1.5, a[2]]); G.add(B.mesh(this.gateMat[k]));
      for (const o of [a, b]) { const x = Math.cos(n.a) * .18, z = Math.sin(n.a) * .18; P.quad([o[0] - x, n.y, o[2] - z], [o[0] + x, n.y, o[2] + z], [o[0] + x, o[1] + 1.6, o[2] + z], [o[0] - x, o[1] + 1.6, o[2] - z], undefined, [[.8, .1, .12], [.5, .54, .62], [.86, .86, .84]][k]); }
      G.add(P.mesh(this.m.solid));
    }
  }
}
function gateTex(text, col) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 1024, 128); x.fillStyle = col; if (text === 'FINISH') { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32); } else for (let i = -1; i < 24; i++) { if (i > 4 && i < 17) continue; x.beginPath(); x.moveTo(i * 48, 128); x.lineTo(i * 48 + 24, 128); x.lineTo(i * 48 + 60, 0); x.lineTo(i * 48 + 36, 0); x.fill(); }
  x.fillStyle = '#07090f'; x.fillRect(0, 0, 1024, 8); x.fillRect(0, 120, 1024, 8); const t = new THREE.CanvasTexture(c), write = () => { x.fillStyle = '#f4f1ea'; x.fillRect(300, 12, 470, 104); x.fillStyle = '#07090f'; x.font = '104px Nightpass,Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(text, 535, 103); t.needsUpdate = true; };
  write(); document.fonts?.load('104px Nightpass', text).then(write, () => {}); return t;
}

export function sky() { // Panorama: Sterne, Mond, Bergketten, Stadtlichter
  const C = document.createElement('canvas'); C.width = 4096; C.height = 1024; const x = C.getContext('2d'), r = rng(42), H = 560;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#050a1a'); g.addColorStop(.6, '#0d1c42'); g.addColorStop(1, '#1d3566'); x.fillStyle = g; x.fillRect(0, 0, 4096, 1024);
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${r() < .5 ? '8,16,40' : '44,72,122'},.3)`; const px = r() * 4096, py = 150 + r() * 330, w = 200 + r() * 420; x.beginPath(); x.moveTo(px - w, py); x.quadraticCurveTo(px, py - 14 - r() * 26, px + w, py); x.quadraticCurveTo(px, py + 10 + r() * 14, px - w, py); x.fill(); }
  for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(235,240,255,${.35 + r() * .65})`; const s = r() < .06 ? 4 : 1 + r() * 1.6; x.fillRect(r() * 4096, r() * 430, s, s); }
  x.fillStyle = '#f2efd2'; x.beginPath(); x.arc(1750, 215, 50, 0, 7); x.fill(); x.fillStyle = '#d7d3b2'; for (const [a, b, c] of [[1735, 200, 11], [1770, 232, 15], [1742, 240, 6]]) { x.beginPath(); x.arc(a, b, c, 0, 7); x.fill(); }
  const ridge = (base, amp, col, f) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 1024); for (let i = 0; i <= 4096; i += 8) { const t = (i / 4096) * 6.2832; x.lineTo(i, base - amp * (.5 + .3 * Math.sin(t * f) + .2 * Math.sin(t * f * 2 + 1.3) + .08 * Math.sin(t * f * 7))); } x.lineTo(4096, 1024); x.fill(); };
  ridge(560, 120, '#142449', 5); ridge(575, 70, '#0c1734', 8);
  x.fillStyle = '#0a1228'; x.fillRect(0, 572, 4096, 460);
  for (let i = 0; i < 3600; i++) { const cl = (r() * 14 | 0) * 300 + r() * 260 - 60, d = Math.pow(r(), 2.2); x.fillStyle = ['#fff6d8', '#cfe0ff', '#ffd48a', '#ffffff', '#ff8a6b'][(r() * 4.3) | 0]; x.globalAlpha = .4 + r() * .6; const s = 1.5 + d * 3; x.fillRect(cl, 566 + d * 120, s * (r() < .1 ? 4 : 1), s); }
  for (let i = 0; i < 70; i++) { const px = r() * 4096, h = 8 + r() * 30; x.globalAlpha = 1; x.fillStyle = '#0a1228'; x.fillRect(px, 572 - h, 12, h + 4); x.fillStyle = '#ffe9b0'; for (let y = 0; y < h; y += 5) if (r() < .6) x.fillRect(px + 2 + (r() * 7 | 0), 574 - h + y, 2, 2); }
  const t = new THREE.CanvasTexture(C); t.wrapS = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(500, 500, 760, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
}
