import * as THREE from 'three';
import { STEP, HALF_W, rng } from './track.js';
import { roadMat, wallMat, solidMat, groundMat, spriteMat, cityMat, riceMat, fenceMat, sandMat, ruinMat, aeroMat, beachMat, seaMat, shoreMat } from './shader.js';
import { cityTex, buildCity } from './city.js';
import { shopTex, buildShop } from './shop.js';
import { suburbTex, buildSuburb } from './suburb.js';
import { buildHill } from './hill.js';
import { GATE } from './physics.js';
import { ZONE, WASTE } from './biome.js';
import { buildWaste } from './waste.js';
import { floraTex, cellUv, crown } from './flora.js';
import { beachTex, buildBeach, SEA } from './beach.js';
import { buildSky, skyMats } from './sky.js';

const SEG = 30; // Knoten je Abschnitt
const RIM = [34, 46, 56, 72, 100]; // Meter ab der Strassenmitte: Rand des Geländes, Reisfeld und Waldstreifen, dann der Abhang
export const BACK = 330; // Sichtweite nach hinten, wenn die Kamera das Auto von vorn zeigt

// Bäume und Schilder werden als Tuschezeichnung in einen Atlas gemalt.
function atlas() {
  const C = document.createElement('canvas'); C.width = 2048; C.height = 512; const x = C.getContext('2d'), r = rng(7);
  for (let k = 0; k < 3; k++) crown(x, r, k * 512, 0, k === 2, ['#2f5548', '#1f3f38', '#13292b', '#0a171c', '#04090d']);
  for (const s of [0, 1]) { // Kurvenpfeile
    const ox = 1536 + s * 256; x.fillStyle = '#07090f'; x.fillRect(ox, 0, 256, 512); x.fillStyle = '#eebf28'; x.fillRect(ox + 20, 20, 216, 472); x.fillStyle = '#07090f';
    x.save(); x.translate(ox + 128, 256); if (!s) x.scale(-1, 1); x.beginPath(); for (const p of [[-80, -190], [0, -190], [85, 0], [0, 190], [-80, 190], [5, 0]]) x.lineTo(...p); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(C); t.anisotropy = 4; return t;
}

class Buf {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; this.b = null; }
  quad(a, b, c, d, uv = [0, 0, 1, 0, 1, 1, 0, 1], col = [1, 1, 1]) {
    const n = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.u.push(...uv); for (let k = 0; k < 4; k++) this.c.push(...col);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (this.b) { while (this.b.length < this.p.length / 3 * 2) this.b.push(0); g.setAttribute('side', new THREE.Float32BufferAttribute(this.b, 2)); }
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return new THREE.Mesh(g, mat);
  }
}

export class World {
  constructor(scene) {
    this.scene = scene; this.chunks = new Map();
    this.m = { road: roadMat(), wall: wallMat(), solid: solidMat(), ground: groundMat(), sprite: spriteMat(atlas()), rice: riceMat(), fence: fenceMat(), sand: sandMat() };
    this.gateMat = [['+ TIME', '#e0222b'], ['CITY', '#1c7a55'], ['FINISH', '#07090f']].map(([s, c]) => new THREE.MeshBasicMaterial({ map: gateTex(s, c), side: THREE.DoubleSide }));
  }
  reset(track, s = 0) { for (const g of this.chunks.values()) this.drop(g); this.chunks.clear(); this.track = track; this.paint(); this.update(s, 99, BACK); this.warmUp(); }
  drop(g) { this.scene.remove(g); g.traverse((o) => o.geometry?.dispose()); }
  update(s, budget = 1, back = 25) { // back: so weit bleibt die Strasse hinter dem Auto stehen
    const L = SEG * STEP, a = Math.max(-Math.ceil(BACK / L), Math.floor((s - back) / L)), b = Math.floor((s + 330) / L);
    this.track.ensure((b + 2) * L); if (this.warm && --this.warm.n < 0) { this.drop(this.warm); this.warm = null; }
    for (const [k, g] of this.chunks) if (k < a || k > b) { this.drop(g); this.chunks.delete(k); }
    for (let k = a; k <= b && budget > 0; k++) if (!this.chunks.has(k)) { const g = this.build(k); this.chunks.set(k, g); this.scene.add(g); budget--; }
  }
  sunny() { this.m.aero ??= aeroMat(beachTex()); this.m.beach ??= beachMat(); this.m.sea ??= seaMat(); this.m.shore ??= shoreMat(); }
  // Alle Materialien und Bilder schon beim Start auf die Grafikkarte laden, sonst ruckelt es beim Wechsel der Landschaft
  warmUp() {
    const w0 = this.warmed ??= {}, key = String(this.track.day), sea = this.track.places.includes('strand'); if ((w0[key] && (w0.sea || !sea)) || !(this.track.mixed || this.track.waste)) return; w0[key] = true; if (sea) { w0.sea = true; this.sunny(); } this.m.flora ??= spriteMat(floraTex()); this.m.city ??= cityMat(cityTex(), 1); this.m.town ??= cityMat(suburbTex()); if (this.track.waste) this.m.ruin ??= ruinMat(this.m.city.uniforms.tMap.value); const w = this.warm = new THREE.Group(); w.n = 4;
    for (const m of Object.values(this.m)) { const b = new Buf(); b.quad([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]); const q = b.mesh(m); q.frustumCulled = false; w.add(q); } this.scene.add(w);
  }
  // Der Lauf ist vorbei: hinter dem letzten gebauten Abschnitt führt die Strasse in die Stadt
  goHome(s) { this.track.goHome((Math.max(...this.chunks.keys()) + 1) * SEG * STEP, s); this.paint(); }
  paint() { if (this.track.zone(0) === 'berg') this.m.town ??= cityMat(suburbTex()); if (this.track.city) this.m.city ??= cityMat(cityTex(), 1); if (this.track.home) this.m.shop ??= cityMat(shopTex()); }
  build(k) {
    const T = this.track, r = rng(k * 7919 + 13), i0 = k * SEG, W = HALF_W, S0 = i0 * STEP, bio = T.biome(S0), scene = bio === 'berg' || bio === 'vorort' ? T.scene(k) : null;
    const road = new Buf(), wall = new Buf(), ground = new Buf(), solid = new Buf(), spr = new Buf(), flora = new Buf(), rice = new Buf(), fence = new Buf(), town = new Buf();
    const pt = (n, d, h) => [n.x + Math.cos(n.a) * d, n.y + h, n.z + Math.sin(n.a) * d];
    if (T.fly) { this.m.city ??= cityMat(cityTex(), 1); this.air ??= skyMats(spriteMat); }
    if (bio === 'himmel') { const G = new THREE.Group(); buildSky(T, i0, SEG, G, Buf, this.m, this.air); return G; }
    if (bio === 'stadt') {
      this.m.city ??= cityMat(cityTex(), 1); const city = new Buf(), G = new THREE.Group(); if (!T.fly) { this.rim(T, i0, pt, ground, () => -.3, undefined, [-1, 1]); for (let i = i0; i < i0 + SEG; i += 2) for (const g of [-1, 1]) solid.quad(pt(T.node(i), g * 7, -.28), pt(T.node(i), g * RIM[0], -.3), pt(T.node(i + 2), g * RIM[0], -.3), pt(T.node(i + 2), g * 7, -.28), undefined, [.17, .19, .25]); G.add(ground.mesh(this.m.ground)); } const shop = S0 === T.home; buildCity(T, i0, SEG, { pt, road, solid, city }, shop);
      if (shop) { const own = new Buf(); buildShop(T, { solid, city: own, spr }); G.add(own.mesh(this.m.shop), spr.mesh(this.m.sprite)); }
      G.add(road.mesh(this.m.road), solid.mesh(this.m.solid), city.mesh(this.m.city)); this.gate(G, i0, pt); if (T.fly) buildSky(T, i0, SEG, G, Buf, this.m, this.air); return G;
    }
    const dry = !!WASTE[bio], dead = new Buf(), sun = bio === 'strand', aero = new Buf(), sand = new Buf(), shore = new Buf(), sea = new Buf(); if (sun) this.sunny(); // dry: Ödland, dead: Fassaden der zerstörten Stadt
    // Gelände: Querschnitt je Knoten, an den Grenzen gehen die Landschaften ineinander über
    const prof = Array.from({ length: SEG + 1 }, (_, i) => T.profile(i === SEG ? S0 + SEG * STEP - .01 : S0 + i * STEP)), lerp = (a, b, t) => a + (b - a) * t;
    const gy = (i, d) => { const p = prof[i - i0], a = Math.abs(d) - W; return d > 0 ? (a < 8 ? lerp(p.w, p.r1, Math.max(0, a - .8) / 7.2) : lerp(p.r1, p.r2, (a - 8) / 20)) : a < 9 ? lerp(-.1, p.l1, Math.max(0, a - 1.2) / 7.8) : lerp(p.l1, p.l2, (a - 9) / 19); };
    const PETAL = bio === 'sakura' ? [2, 1, 1] : undefined, EARTH = { berg: undefined, sakura: [1.9, 1.05, 1.7], bambus: [1.15, 1.3, .8], reis: [1.1, 1.35, .9], vorort: [1.1, 1.35, .9] }[bio];
    const blue = dry ? [.33, .19, .13] : [.36, .42, .56], hi = dry ? [.52, .33, .22] : [.55, .62, .76], ink = [.02, .025, .05];
    for (let i = i0; i < i0 + SEG; i++) {
      const p = T.node(i), q = T.node(i + 1), s = i * STEP, e = s + STEP, A = prof[i - i0], B = prof[i - i0 + 1];
      const slope = (M, d0, d1) => M.quad(pt(p, d0, gy(i, d0)), pt(p, d1, gy(i, d1)), pt(q, d1, gy(i + 1, d1)), pt(q, d0, gy(i + 1, d0)), undefined, EARTH);
      const strip = (M, d0, h0, d1, h1, uv, col) => M.quad(pt(p, d0, h0), pt(p, d1, h1), pt(q, d1, h1), pt(q, d0, h0), uv, col);
      strip(road, -W, 0, W, 0, [-W, s, W, s, W, e, -W, e], bio === 'vorort' || (scene && scene !== 'schrein' && i > i0 + 1 && i < i0 + SEG - 2) ? [1, 1, 2] : dry ? [T.biome(S0 - 1) === 'reis' ? 1 - (i - i0) / SEG : 0, 1, 1] : PETAL); // Lichtkreise der Laternen
      if (A.w > .12 || B.w > .12) { const c = 2.6 - A.w, f = 2.6 - B.w; wall.quad(pt(p, W, 0), pt(p, W + .25, A.w), pt(q, W + .25, B.w), pt(q, W, 0), [c, s, 2.6, s, 2.6, e, f, e]); wall.quad(pt(p, W + .25, A.w), pt(p, W + .8, A.w + .02), pt(q, W + .8, B.w + .02), pt(q, W + .25, B.w), [2.6, s, 2.7, s, 2.7, e, 2.6, e]); }
      if (bio === 'reis') for (const g of [-1, 1]) { const o = g * W; strip(ground, o, 0, o + g * 1.4, -.55, undefined, EARTH); strip(rice, o + g * 1.4, -.55, o + g * 40, -.6, [o + g * 1.4, s, o + g * 40, s, o + g * 40, e, o + g * 1.4, e]); }
      else { if (A.w <= .12) strip(ground, W, 0, W + .8, 0, undefined, EARTH); slope(ground, W + .8, W + 8); slope(ground, W + 8, W + 28); if (!sun) strip(ground, -W, 0, -W - 1.2, -.1, undefined, EARTH); if (!sun) { slope(ground, -W - 1.2, -W - 9); slope(ground, -W - 9, -W - 28); } }
      if (!dry && !T.fly && i % 2 === 0) this.rim(T, i, pt, ground, (j, g) => (bio === 'reis' ? -.6 : gy(j, g * RIM[0])), EARTH, sun ? [1] : [-1, 1], 2);
      // Leitplanke, im Bambuswald stattdessen beidseits ein Zaun
      for (const f of [-1, 1]) {
        if (bio === 'bambus') { const o = f * (W + (f > 0 && Math.max(A.w, B.w) > .12 ? -.03 : .04)); strip(fence, o, -.05, o + f * .04, 1.5, [0, s, 1.5, s, 1.5, e, 0, e]); continue; }
        if (bio === 'vorort' || sun || (f > 0 && Math.max(A.w, B.w) > .5) || (dry && ((i * 7919 + f * 31 + k * 13) >>> 2) % 9 === 0) || (scene === 'rast' && f < 0 && (T.bay(s) || T.bay(e - .01))) || (scene === 'hof' && f < 0 && i > i0 + 2 && i < i0 + 27) || (scene === 'schrein' && f > 0 && Math.abs(i - i0 - 14.5) < 2)) continue;
        const g = f * (W + .1), n = (a, h0, b, h1, c) => strip(solid, g - f * a, h0, g - f * b, h1, undefined, c); n(0, .42, 0, .46, ink); n(.02, .46, .1, .56, blue); n(.1, .56, .02, .64, hi); n(.02, .64, .1, .74, blue); n(.1, .74, 0, .84, hi); n(0, .84, 0, .89, ink);
        if (i % 2 === 0) { const a = pt(p, g + f * .08, -.3), c = pt(p, g + f * .08, .8), u = [Math.sin(p.a) * .16, 0, -Math.cos(p.a) * .16], add = (v) => [v[0] + u[0], v[1], v[2] + u[2]]; solid.quad(a, add(a), add(c), c, undefined, dry ? [.27, .16, .12] : [.25, .29, .4]); }
      }
    }
    const board = (i, d, h, w, ht, uv, tw, col, B = spr) => { // Bild quer zur Fahrbahn, h über der Strasse
      const n = T.node(i), a = n.a + tw, cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2, o = pt(n, d, h); if (uv.length === 2) uv = [uv[0], 0, uv[1], 0, uv[1], 1, uv[0], 1];
      B.quad([o[0] - cx, o[1], o[2] - cz], [o[0] + cx, o[1], o[2] + cz], [o[0] + cx, o[1] + ht, o[2] + cz], [o[0] - cx, o[1] + ht, o[2] - cz], uv, col); B.b ??= []; while (B.b.length < (B.p.length / 3 - 4) * 2) B.b.push(0); B.b.push(-cx, -cz, cx, cz, cx, cz, -cx, -cz); // side: halbe Breite, damit sich das Bild im Fotomodus zur Kamera drehen kann
    };
    const any = () => i0 + ((r() * SEG) | 0), tint = (a = .8, b = .5) => { const v = a + r() * b; return [v, v, v * (.9 + r() * .2)]; };
    const cell = (c) => (r() < .5 ? [c / 4 + .002, (c + 1) / 4 - .002] : [(c + 1) / 4 - .002, c / 4 + .002]), pic = (n) => cellUv(n, r() < .5);
    const tube = (i, d, h0, h1, R0, col, R1 = R0, N = 6, off = 0) => { const n = T.node(i), f = Math.sin(n.a), g = -Math.cos(n.a); for (let j = 0; j < N; j++) { const a = j / N * 6.2832, b = (j + 1) / N * 6.2832, P = (t, h, R) => { const o = pt(n, d + Math.cos(t) * R, h), z = Math.sin(t) * R + off; return [o[0] + f * z, o[1], o[2] + g * z]; }; solid.quad(P(a, h0, R0), P(b, h0, R0), P(b, h1, R1), P(a, h1, R1), undefined, col.map((c) => c * (.72 + .38 * Math.sin(a + 2.4)))); } };
    const beam = (i, d0, d1, h0, h1, H, t, col, off = 0) => { const n = T.node(i), f = Math.sin(n.a), g = -Math.cos(n.a), P = (d, h, z) => { const o = pt(n, d, h); return [o[0] + f * (z + off), o[1], o[2] + g * (z + off)]; }, dk = col.map((c) => c * .5), lt = col.map((c) => Math.min(1, c * 1.15)); for (const z of [-t, t]) solid.quad(P(d0, h0, z), P(d1, h1, z), P(d1, h1 + H, z), P(d0, h0 + H, z), undefined, col); solid.quad(P(d0, h0, -t), P(d1, h1, -t), P(d1, h1, t), P(d0, h0, t), undefined, dk); solid.quad(P(d0, h0 + H, -t), P(d1, h1 + H, -t), P(d1, h1 + H, t), P(d0, h0 + H, t), undefined, lt); };
    const first = S0 >= 0 && S0 % ZONE === 0, mid = S0 >= 0 && S0 % ZONE === ZONE / 2;
    if (sun && !T.fly) { if (T.biome(S0 - 1) !== 'strand' && S0 > 0) this.coast(T, i0, -1, pt, ground, SEA); if (T.biome(S0 + SEG * STEP + 1) !== 'strand') this.coast(T, i0 + SEG, 1, pt, ground, SEA); }
    const G = new THREE.Group(), ctx = { T, r, i0, W, S0, gy, board, any, tint, cell, pic, tube, beam, spr, flora, solid, town, pt, first, mid, prof, scene, n: SEG, aero, sand, shore, sea }; if (dry) { this.m.city ??= cityMat(cityTex(), 1); this.m.ruin ??= ruinMat(this.m.city.uniforms.tMap.value); buildWaste(bio, { ...ctx, ground, city: dead, Buf }, G); } else this[bio](ctx);
    for (const c of T.corners) if (c.radius < 82 && c.end > S0 && c.s < S0 + SEG * STEP) for (let s = c.s + 12; s < c.end - 4; s += 11) {
      const i = Math.round(s / STEP); if (i < i0 || i >= i0 + SEG) continue; if (scene === 'rast' && c.dir > 0) continue; const u = c.dir > 0 ? [.8755, .9995] : [.7505, .8745], fen = bio === 'bambus' ? .55 : 0;
      board(i, c.dir > 0 ? -W - .5 : W - .12, (c.dir > 0 ? .95 : 1) + fen, .85, 1.35, u, c.dir * .6, [1.05, 1.05, 1.05]);
    }
    if (dead.i.length) G.add(dead.mesh(this.m.ruin));
    for (const [b, m] of [[road, 'road'], [wall, 'wall'], [ground, dry ? 'sand' : 'ground'], [solid, 'solid'], [rice, 'rice'], [fence, 'fence'], [spr, 'sprite'], [sand, 'beach'], [shore, 'shore'], [sea, 'sea'], [aero, 'aero']]) if (b.i.length) G.add(b.mesh(this.m[m]));
    if (town.i.length) G.add(town.mesh(this.m.town ??= cityMat(suburbTex())));
    if (flora.i.length) G.add(flora.mesh(this.m.flora ??= spriteMat(floraTex())));
    this.gate(G, i0, pt); return G;
  }
  // Rand der Landschaft: hinter dem Gelände geht der Boden weiter und fällt dann ab, bis er im weiten Land verschwindet. So sieht die freie Kamera nie ins Leere
  rim(T, i0, pt, ground, edge, col, sides, n = SEG) {
    const reis = (s) => T.biome(Math.max(0, s)) === 'reis', far = (s) => { const z = Math.floor(s / ZONE) * ZONE, m = s - z; return reis(s) ? 0 : Math.min(1, (reis(z - 1) ? m : 99) / 60, (reis(z + ZONE) ? ZONE - m : 99) / 60); };
    for (let i = i0; i < i0 + n; i += 2) for (const g of sides) { const H = (j) => { const s = Math.min(j, i0 + n) * STEP, k = far(Math.min(s, (i0 + n) * STEP - .1)), e = edge(Math.min(j, i0 + n), g), h = e + ((e - 1.5) - e) * k + (-.6 - e) * (1 - k); return [e, h, h - .5, h - 9, h - 62]; }, a = T.node(i), b = T.node(i + 2), A = H(i), B = H(i + 2);
      for (let q = T.biome(i * STEP + .1) === 'reis' ? 1 : 0; q < 4; q++) ground.quad(pt(a, g * RIM[q], A[q]), pt(a, g * RIM[q + 1], A[q + 1]), pt(b, g * RIM[q + 1], B[q + 1]), pt(b, g * RIM[q], B[q]), undefined, col); }
  }
  // Küste, wo das Meer zu Ende ist: ein flacher Damm quer zur Strasse, dahinter fällt er ab. dir: 1 am Ende des Strandes, -1 am Anfang
  coast(T, i, dir, pt, ground, sea) {
    const n = T.node(i), P = (d, f, h) => { const p = pt(n, d, h); return [p[0] + Math.sin(n.a) * f * dir, p[1], p[2] - Math.cos(n.a) * f * dir]; }, L = [[-1, sea - .4], [9, .7], [16, .4], [34, -9], [70, -62]], D = [-RIM[0], -60, -100, -160, -240, -345];
    for (let k = 0; k < D.length - 1; k++) for (let q = 0; q < L.length - 1; q++) { const [f0, h0] = L[q], [f1, h1] = L[q + 1]; ground.quad(P(D[k], f0, h0), P(D[k + 1], f0, h0), P(D[k + 1], f1, h1), P(D[k], f1, h1)); }
  }
  berg(o) {
    const { r, W, gy, board, any, tint, cell, prof, i0, scene } = o, near = { dorf: 13.5, hof: -11, rast: -17 }[scene] ?? 0, in_ = (i) => i > i0 + 2 && i < i0 + SEG - 2; // near: so weit bleibt der Wald von den Häusern weg
    for (let j = 0; j < 40; j++) { const i = any(), z = 8 + r() * 6; let d = W + 3.5 + r() * 20; if (near > 0 && in_(i)) d = Math.max(d, W + near + r() * 6); if (scene === 'galerie') d = Math.max(d, W + 1.8 + z * .55); if (scene === 'schrein' && Math.abs(i - i0 - 15) < 5) { if (d < W + 17) continue; } board(i, d, gy(i, d) - 1.2, z, z, cell(r() < .5 ? 0 : 1), -.35 + r() * .3, tint()); } // Bergwald
    for (let j = 0; j < 26; j++) { const i = any(), z = 3 + r() * 2, d = W + 1.6 + r() * 2; if ((near > 0 && in_(i)) || (scene === 'galerie' && in_(i)) || (scene === 'schrein' && Math.abs(i - i0 - 15) < 4)) continue; board(i, d, Math.min(gy(i, d), prof[i - i0].w) - .3, z, z * .9, cell(2), -.3, tint()); }
    for (let j = 0; j < 24; j++) { const i = any(), z = 7 + r() * 4, f = Math.min(1, prof[i - i0].l1 / -7); let d = -W - 3.2 - r() * 16; if (near < 0 && in_(i)) { d = Math.min(d, -W + near - r() * 5); board(i, d, gy(i, d) - 1, z, z, cell(r() < .5 ? 0 : 1), .3, tint()); } else board(i, d, (d * .78 + 3) * f - z * .42 - r() * 2, z, z, cell(r() < .5 ? 0 : 1), .3, tint()); } // Talseite, Kronen unterhalb der Strasse
    for (let j = 0; j < 14; j++) { const i = any(), z = 2 + r() * 1.4; if (near < 0 && in_(i)) continue; board(i, -W - 1.9 - r() * 1.5, -1.6, z, z * .9, cell(2), .3, tint()); }
    buildHill(o, scene);
  }
  // Kirschblüten: Bäume beidseits, Lampions an der Schnur, rote Tore über der Strasse
  sakura({ T, r, i0, W, gy, board, any, tint, cell, pic, tube, beam, spr, flora, solid, pt, first, mid }) {
    for (let i = i0; i < i0 + SEG; i += 5) for (const g of [-1, 1]) { const d = g * (W + 2.6 + r() * 1.6), z = 8 + r() * 2.5; board(i + ((r() * 4) | 0), d, gy(i, d) - .4, z, z, pic(r() < .5 ? 'sakura1' : 'sakura2'), g * -.25, tint(.95, .3), flora); }
    for (let j = 0; j < 44; j++) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 7 + r() * 19), z = 8 + r() * 5, pine = r() < .16; board(i, d, gy(i, d) - .8, z, z, pine ? cell(r() < .5 ? 0 : 1) : pic(r() < .5 ? 'sakura1' : 'sakura2'), g * -.3, tint(.6, .45), pine ? spr : flora); }
    for (let j = 0; j < 20; j++) { const i = any(), g = r() < .5 ? -1 : 1, d = g * (W + 1.7 + r() * 3), z = 1.8 + r() * 1.4; board(i, d, gy(i, d) - .35, z, z * .8, pic('busch'), g * -.3, tint(.8, .4), flora); }
    for (const g of [-1, 1]) for (let i = i0; i < i0 + SEG; i += 5) { const d = g * (W + .75), h = 3.5; tube(i, d, gy(i, d) - .3, h, .06, [.2, .14, .16], .05, 5);
      const A = pt(T.node(i), d, h - .05), B = pt(T.node(i + 5), d, h - .05), at = (t) => A.map((v, k) => v + (B[k] - v) * t - (k === 1 ? .5 * 4 * t * (1 - t) : 0)); for (let k = 0; k < 6; k++) { const a = at(k / 6), b = at((k + 1) / 6); solid.quad(a, b, [b[0], b[1] + .03, b[2]], [a[0], a[1] + .03, a[2]], undefined, [.03, .03, .05]); }
      for (const t of [.17, .39, .61, .83]) { const o = at(t), n = T.node(i + Math.round(t * 5)), c = Math.cos(n.a) * .23, s = Math.sin(n.a) * .23; flora.quad([o[0] - c, o[1] - .6, o[2] - s], [o[0] + c, o[1] - .6, o[2] + s], [o[0] + c, o[1], o[2] + s], [o[0] - c, o[1], o[2] - s], cellUv('lampion'), [1.7, 1.55, 1.35]); } }
    if (first || mid) { const i = i0 + 10, red = [.86, .2, .13], X = W + .75; for (const g of [-1, 1]) { tube(i, g * X, -.3, 6.4, .34, red, .28, 10); tube(i, g * X, -.3, .55, .42, [.08, .08, .11], .42, 10); } beam(i, -X - .9, X + .9, 5.1, 5.1, .5, .16, red); beam(i, -X - 1.5, 0, 6.65, 6.35, .5, .24, red); beam(i, 0, X + 1.5, 6.35, 6.65, .5, .24, red); beam(i, -X - 1.8, 0, 7.2, 6.85, .22, .34, [.09, .09, .13]); beam(i, 0, X + 1.8, 6.85, 7.2, .22, .34, [.09, .09, .13]); beam(i, -.4, .4, 5.6, 5.6, .8, .1, [.09, .09, .13]); }
  }
  // Bambuswald: Halme dicht an der Strasse, das Laub schliesst sich oben zum Tunnel
  bambus({ r, i0, W, gy, board, any, tint, pic, tube, beam, flora, first }) {
    for (let j = 0; j < 68; j++) { const i = any(), g = j % 2 ? -1 : 1, z = 10 + r() * 4, w = z * .45, d = g * (W + .7 + w / 2 + r() * r() * 19), u = pic(r() < .5 ? 'bambus1' : 'bambus2'), m = (u[0] + u[2]) / 2; if (r() < .5) u[0] = u[6] = m; else u[2] = u[4] = m; board(i, d, gy(i, d) - .6, w, z, u, g * -.3 + (r() - .5) * .3, tint(.55, .6), flora); }
    for (let j = 0; j < 34; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + .9 + r() * 2.6), v = .75 + r() * .5, R = .06 + r() * .05; tube(i, d, gy(i, d) - .4, 12, R, [.33 * v, .55 * v, .25 * v], R * .7, 5, r() * 1.6); }
    for (let j = 0; j < 15; j++) { const i = any(), d = (r() - .5) * 17, z = 6 + r() * 3; board(i, d, 7.2 + Math.abs(d) * -.12 + r() * 2, z * 1.25, z * .8, pic('laub'), (r() - .5) * .5, tint(.5, .5), flora); }
    for (let j = 0; j < 20; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + 1.35 + r() * 1.8); board(i, d, gy(i, d) - .1, 2.4, .8 + r() * .5, pic('gras'), g * -.3, tint(.6, .4), flora); }
    if (first) { const i = i0 + 10, w = [.3, .2, .14], X = W + .7; for (const g of [-1, 1]) tube(i, g * X, -.3, 6.3, .26, w, .24, 8); beam(i, -X - 1.2, X + 1.2, 5.2, 5.2, .42, .2, w); beam(i, -X - .8, X + .8, 6, 6, .3, .16, w); }
  }
  // Reisfelder: Wasserflächen mit Pflanzreihen, Strommasten, Bauernhäuser, am Rand ein Waldstreifen
  reis({ T, r, i0, W, board, any, tint, cell, pic, tube, flora, solid, pt }) {
    for (const g of [-1, 1]) for (let k = 0; k < 5; k++) for (let i = i0; i < i0 + SEG; i += 2) { if (i % 15 === 0 && k) continue; const a = T.node(i), b = T.node(i + 2), d = g * (W + 2.6 + k * 1.15), v = .8 + r() * .35; flora.quad(pt(a, d, -.62), pt(b, d, -.62), pt(b, d, -.05), pt(a, d, -.05), cellUv('reis', r() < .5), [v, v, v]); }
    for (let j = 0; j < 40; j++) { const i = any(), g = j % 2 ? -1 : 1, d = g * (W + 36 + r() * 8), z = 6 + r() * 6; board(i, d, -1.2, z * 1.3, z, cell(r() < .6 ? 2 : r() < .5 ? 0 : 1), 0, tint(.7, .4)); }
    for (let j = 0; j < 14; j++) { const i = any(), g = j % 2 ? -1 : 1; board(i, g * (W + .75 + r() * .5), -.35, 1.6, .5 + r() * .3, pic('gras'), 0, tint(.8, .4), flora); }
    const P = (i) => pt(T.node(i), -W - 1.7, 0); for (const i of [i0, i0 + 15]) { tube(i, -W - 1.7, -.7, 7.6, .12, [.36, .33, .36], .09); const n = T.node(i); for (const h of [6.6, 7.2]) solid.quad(pt(n, -W - 2.6, h), pt(n, -W - .8, h), pt(n, -W - .8, h + .1), pt(n, -W - 2.6, h + .1), undefined, [.24, .23, .27]);
      for (const z of [-.8, .8]) for (const h of [6.7, 7.3]) { const A = pt(T.node(i), -W - 1.7 + z, h), B = pt(T.node(i + 15), -W - 1.7 + z, h), at = (t) => A.map((v, k) => v + (B[k] - v) * t - (k === 1 ? .6 * 4 * t * (1 - t) : 0)); for (let k = 0; k < 8; k++) { const a = at(k / 8), b = at((k + 1) / 8); solid.quad(a, b, [b[0], b[1] + .025, b[2]], [a[0], a[1] + .025, a[2]], undefined, [.02, .02, .04]); } } }
    if (r() < .75) board(any(), (r() < .5 ? -1 : 1) * (W + 3.6 + r() * 3), -.7, 1.3, 2.6, pic('scheuche'), 0, [1, 1, 1], flora);
    for (const [g, j, far] of [[-1, 6, 19], [1, 21, 22]]) { if (r() < .3) continue; const n = T.node(i0 + j + ((r() * 4) | 0)), c = g * (W + far + r() * 7), Q = (u, d, h) => { const o = pt(n, c + d, h); return [o[0] + Math.sin(n.a) * u, o[1], o[2] - Math.cos(n.a) * u]; }, box = (u0, u1, d0, d1, h0, h1, col) => { const V = [[u0, d0], [u1, d0], [u1, d1], [u0, d1]]; V.forEach((a, k) => { const b = V[(k + 1) % 4]; solid.quad(Q(...a, h0), Q(...b, h0), Q(...b, h1), Q(...a, h1), undefined, col); }); };
    box(-6.5, 6.5, -4.6, 4.6, -.7, -.1, [.3, .28, .28]); box(-5, 5, -3.2, 3.2, -.1, 2.7, [.56, .5, .42]); // Bauernhaus mit Licht hinter Papierfenstern
    for (const f of [-3.23, 3.23]) for (const [a, b] of [[-4.2, -1.4], [-.6, 1.6], [2.5, 4.3]]) { solid.quad(Q(a, f, .3), Q(b, f, .3), Q(b, f, 2.1), Q(a, f, 2.1), undefined, [5, 3.7, 1.9]); for (let k = 0; k <= 4; k++) { const u = a + (b - a) * k / 4, z = f * 1.008; solid.quad(Q(u - .05, z, .3), Q(u + .05, z, .3), Q(u + .05, z, 2.1), Q(u - .05, z, 2.1), undefined, [.08, .06, .06]); } solid.quad(Q(a, f * 1.008, 1.15), Q(b, f * 1.008, 1.15), Q(b, f * 1.008, 1.25), Q(a, f * 1.008, 1.25), undefined, [.08, .06, .06]); }
    for (const u of [-5.02, 5.02]) solid.quad(Q(u, -1.5, .4), Q(u, 1.5, .4), Q(u, 1.5, 2), Q(u, -1.5, 2), undefined, [5, 3.7, 1.9]);
    const roof = [.2, .23, .33]; for (const f of [-1, 1]) solid.quad(Q(-6, f * 4.4, 2.3), Q(6, f * 4.4, 2.3), Q(4.4, 0, 5.4), Q(-4.4, 0, 5.4), undefined, roof); for (const u of [-1, 1]) solid.quad(Q(u * 6, -4.4, 2.3), Q(u * 6, 4.4, 2.3), Q(u * 4.4, 0, 5.4), Q(u * 4.4, 0, 5.4), undefined, roof.map((v) => v * .8)); box(-4.6, 4.6, -.25, .25, 5.3, 5.7, [.09, .1, .15]); }
  }
  vorort(o) { buildSuburb({ ...o, n: SEG }); } // Vorstadt
  strand(o) { buildBeach(o); }
  gate(G, i0, pt) { // Zeittor, im Rennen Ortstafel und Ziel
    const T = this.track, W = HALF_W, on = (s) => s >= i0 * STEP && s < (i0 + SEG) * STEP, l = T.city ? [...(T.biome(T.city - 2) === 'stadt' ? [] : [[T.city - 2, 1]]), ...(T.finish ? [[T.finish, 2]] : [])] : T.free ? [] : [[Math.ceil((i0 * STEP + .01) / GATE) * GATE, 0]];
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
