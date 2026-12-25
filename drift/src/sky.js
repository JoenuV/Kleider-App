import * as THREE from 'three';
import { Track, STEP, rng } from './track.js';

// Geheimes Level nur für den DeLorean: 500 m durch die Stadt, dann hebt er ab und fliegt über den Wolken.
// Die Knoten der Strecke bleiben am Boden (danach baut sich die Stadt), at(s) liefert die Höhe der Flugbahn
export const TAKE = 500, LANE_W = 11, CLOUD = 66, HIGH = 106, HIMMEL = { name: 'Skyway', fog: [.31, .27, .57], sky: [4.6, 2.1, 2.5] };
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export class SkyTrack extends Track {
  constructor(seed) { super(seed, false, 'stadt'); this.fly = true; this.free = true; }
  corner() {
    const r = this.r;
    if (this.length < TAKE + 60) { if (this.length < 200) this.arc(340, .3, this.heading > 0 || r() < .5 ? -1 : 1); else if (this.length < 330 && Math.abs(this.heading) > .1) this.arc(340, Math.abs(this.heading), -Math.sign(this.heading)); this.straight(this.length < 230 ? 40 : Math.max(STEP, TAKE + 90 - this.length)); return; }
    const L = this.heading + 1.3, R = 1.3 - this.heading, dir = (r() < .6 ? L > R : r() < .5) ? -1 : 1, room = dir < 0 ? L : R; if (room < .4) return this.arc(230 + r() * 90, .4 + r() * .5, -dir); this.arc(200 + r() * 120, Math.min(room, .4 + r() * .7), dir);
  }
  biome(s) { return s < TAKE + 460 || s >= this.city ? 'stadt' : 'himmel'; }
  land() { return 'stadt'; }
  scene() { return null; }
  // Höhe über dem Boden bei Meter s
  lift(s) {
    if (this.flat || s <= TAKE) return 0; const up = ss(TAKE, TAKE + 520, s); let h = up * HIGH + ss(TAKE + 400, TAKE + 900, s) * (5 * Math.sin(s / 95) + 3 * Math.sin(s / 41 + 1));
    if (this.down) h *= 1 - ss(this.down[0], this.down[1], s); return h;
  }
  at(s) { const p = super.at(s); if (this.fly) p.y += this.lift(s); return p; }
  // Heimweg: ab hier (car = Lage des Autos) im Sturzflug durch die Wolken hinunter in die Stadt
  goHome(from, car = from) { super.goHome(from); this.city = from; if (car < TAKE) this.flat = true; else this.down = [car + 25, from + 200]; }
  // Ring Nummer k: Meter, quer, Höhe zur Bahn
  ring(k) { const a = (this.seed % 97) * .7; return { s: TAKE + 660 + k * 110, d: 5.4 * Math.sin(k * .86 + a) * (k ? 1 : .3), h: k < 2 ? 0 : 3.1 * Math.sin(k * .62 + a * 1.7) }; }
}

function cloudTex() { // Wolken in drei Tönen, flach unten
  const C = document.createElement('canvas'); C.width = 2048; C.height = 512; const x = C.getContext('2d'), r = rng(77);
  for (let k = 0; k < 4; k++) { const o = k * 512, B = []; for (let i = 0; i < 26; i++) { const u = r() * 2 - 1, h = 1 - u * u; B.push([o + 256 + u * 178, 440 - h * (60 + r() * 190), 34 + h * 46 * (.6 + r() * .6)]); }
    for (const [c, dy, k2] of [['#2b2c66', 26, 1.1], ['#4b4c9a', 8, 1], ['#7a7ccb', -14, .84], ['#a9adea', -34, .55], ['#d6dafb', -52, .26]]) { x.fillStyle = c; for (const [a, b, q] of B) { x.beginPath(); x.arc(a, Math.min(452, b + dy), q * k2, 0, 7); x.fill(); } }
    x.clearRect(o, 486, 512, 26); }
  const t = new THREE.CanvasTexture(C); t.anisotropy = 4; return t;
}
const LINES = [['SKYWAY - GRID 4      RN...88 MPH', 'TOKYO : KYOTO : OSAKA', 'LOCAL: PASS VALLEY EXIT  NEXT RIGHT'], ['SKYWAY - GRID 8      CLEAR NIGHT', 'HAKONE : NIKKO : HARUNA', 'SLOW TRAFFIC KEEP LEFT'], ['SKYWAY - GRID 12      NO ROADS', 'OSAKA : KOBE : NAGOYA', 'REPAIR AND FUEL  EXIT 88']];
function signTex([a, b, c]) {
  const C = document.createElement('canvas'); C.width = 1024; C.height = 272; const x = C.getContext('2d'), t = new THREE.CanvasTexture(C), draw = () => {
    x.fillStyle = '#0a4a24'; x.fillRect(0, 0, 1024, 272); x.strokeStyle = '#2f9c58'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 262); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7dffa4'; x.font = '42px Nightpass,Impact,sans-serif'; x.fillText(a, 512, 50, 940); x.fillText(c, 512, 226, 940); x.fillStyle = '#d6ffe0'; x.font = '92px Nightpass,Impact,sans-serif'; x.fillText(b, 512, 138, 960);
    x.fillStyle = 'rgba(2,30,14,.4)'; for (let y = 0; y < 272; y += 6) x.fillRect(0, y, 1024, 2); t.needsUpdate = true; };
  draw(); document.fonts?.load('42px Nightpass', a).then(draw, () => {}); return t;
}
function shieldTex() { const C = document.createElement('canvas'); C.width = C.height = 128; const x = C.getContext('2d'); x.fillStyle = '#eafcff'; x.beginPath(); for (const p of [[14, 10], [114, 10], [122, 66], [64, 122], [6, 66]]) x.lineTo(...p); x.fill(); x.fillStyle = '#2a62b8'; x.font = '900 60px Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('88', 64, 62); return new THREE.CanvasTexture(C); }

let shared;
export const skyMats = (sprite) => (shared ??= { cloud: sprite(cloudTex()), signs: LINES.map((l) => new THREE.MeshBasicMaterial({ map: signTex(l), side: THREE.DoubleSide })), shield: new THREE.MeshBasicMaterial({ map: shieldTex(), side: THREE.DoubleSide, alphaTest: .5, transparent: false }) });

// Ein Abschnitt Himmel. Buf: Netzbauer der Welt, M: Materialien {solid, city, ...}
export function buildSky(T, i0, n, G, Buf, M, mats) {
  const r = rng(i0 * 911 + 3), solid = new Buf(), cloud = new Buf(), city = new Buf(), S0 = i0 * STEP, up = (i) => T.lift(i * STEP), high = up(i0) > 50 || up(i0 + n) > 50; if (!high) return;
  const at = (i, d, y) => { const p = T.node(i); return [p.x + Math.cos(p.a) * d, p.y + y, p.z + Math.sin(p.a) * d]; }, P = (i, d, h) => at(i, d, up(i) + h);
  for (let i = i0; i < i0 + n; i++) solid.quad(at(i, -260, CLOUD), at(i, 260, CLOUD), at(i + 1, 260, CLOUD), at(i + 1, -260, CLOUD), undefined, [.3, .29, .62]); // Wolkendecke
  for (let j = 0; j < 34; j++) { const i = i0 + ((r() * n) | 0), g = r() < .5 ? -1 : 1, d = g * (j < 12 ? r() * 40 : 30 + r() * 170), w = 26 + r() * 34, h = w * (.3 + r() * .16), y = CLOUD - 5 + r() * 3, k = (r() * 4) | 0, u0 = k / 4 + .004, u1 = (k + 1) / 4 - .004, f = r() < .5, v = .8 + r() * .35, p = T.node(i), a = p.a + (r() - .5) * .5, o = at(i, d, y), cx = Math.cos(a) * w / 2, cz = Math.sin(a) * w / 2;
    cloud.quad([o[0] - cx, o[1], o[2] - cz], [o[0] + cx, o[1], o[2] + cz], [o[0] + cx, o[1] + h, o[2] + cz], [o[0] - cx, o[1] + h, o[2] - cz], [f ? u0 : u1, .05, f ? u1 : u0, .05, f ? u1 : u0, 1, f ? u0 : u1, 1], [v, v, v]); }
  // Hochhäuser ragen durch die Wolken
  const e = 3 / 2048; for (let j = 0; j < 4; j++) { const i = i0 + ((r() * (n - 10)) | 0), g = j % 2 ? 1 : -1, D = g * (44 + r() * 110), wd = g * (12 + r() * 12), l = 6 + ((r() * 5) | 0), H = CLOUD + 24 + r() * 58, a = at(i, D, 0), b = at(i + l, D, 0), c = at(i, D + wd, 0), f = (r() * 8) | 0;
    for (const [q, s, v] of [[a, b, .85], [a, c, .6]]) for (let y = CLOUD - 6; y < H; y += 40) { const t = Math.min(H, y + 40), u0 = f / 8 + e, u1 = (f + 1) / 8 - e; city.quad([q[0], q[1] + y, q[2]], [s[0], s[1] + y, s[2]], [s[0], s[1] + t, s[2]], [q[0], q[1] + t, q[2]], [u0, 1 - (t - y) / 80, u1, 1 - (t - y) / 80, u1, 1 - e, u0, 1 - e], [v, v, v * 1.1]); }
    const m = at(i, D + wd / 2, H), z = [.05, .055, .09]; solid.quad([m[0] - .4, m[1], m[2]], [m[0] + .4, m[1], m[2]], [m[0] + .1, m[1] + 12, m[2]], [m[0] - .1, m[1] + 12, m[2]], undefined, z); }
  if (!(T.down && S0 >= T.city)) {
    const start = TAKE + 420; for (let i = i0; i < i0 + n; i++) { if (i * STEP < start) continue;
      for (const g of [-1, 1]) { const d = g * (LANE_W + 2); solid.quad(P(i, d, -1.25), P(i + 1, d, -1.25), P(i + 1, d, -1.17), P(i, d, -1.17), undefined, [1, 2.6, 2.4]);
        if (i % 6 === 0) { const c = P(i, d, -1.2), q = .26, V = [[q, 0, 0], [0, 0, q], [-q, 0, 0], [0, 0, -q]].map((v) => v.map((w, k) => w + c[k])); for (let k = 0; k < 4; k++) for (const h of [-.42, .42]) { const t = [c[0], c[1] + h, c[2]]; solid.quad(V[k], V[(k + 1) % 4], t, t, undefined, h > 0 ? [5, 7, 7] : [1.4, 3, 3.4]); } }
        if (i % 24 === (g > 0 ? 12 : 0)) { // schwebende Laternen
          const D = g * (LANE_W + 6.5), a = P(i, D, 0), p = T.node(i), X = Math.cos(p.a), Z = Math.sin(p.a), F = [Math.sin(p.a), -Math.cos(p.a)], bar = (x0, x1, y0, y1, col, z = 0) => solid.quad(...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, y]) => [a[0] + X * u + F[0] * z, a[1] + y, a[2] + Z * u + F[1] * z]), undefined, col);
          bar(-.13, .13, -44, 5, [.09, .1, .2]); bar(-2.7, 2.7, 4.9, 5.15, [.12, .13, .24]); for (const s of [-1, 1]) { bar(s * .9, s * 2.8, 4.45, 4.85, [3.2, 7, 5.2], -.06); bar(s * .9, s * 2.8, 4.45, 4.85, [3.2, 7, 5.2], .06); } } } }
    for (let m = 0; m < 400; m++) { const s = TAKE + 600 + m * 480; if (s < S0) continue; if (s >= S0 + n * STEP) break; // Anzeigetafel über der Bahn
      const i = s / STEP, box = (d0, d1, h0, h1, col, z = 0) => solid.quad(...[[d0, h0], [d1, h0], [d1, h1], [d0, h1]].map(([d, h]) => { const o = P(i, d, h), p = T.node(i); return [o[0] + Math.sin(p.a) * z, o[1], o[2] - Math.cos(p.a) * z]; }), undefined, col), K = [.1, .11, .2];
      for (const z of [.12, .5]) { box(-14, 14, 9.1, 9.4, K, z); box(-14, 14, 14.9, 15.2, K, z); for (let d = -14; d < 14; d += 2) for (const [a, b] of [[0, 2], [2, 0]]) solid.quad(P(i, d + a, 15), P(i, d + a + .16, 15), P(i, d + b + .16, 17), P(i, d + b, 17), undefined, K); box(-14, 14, 16.9, 17.2, K, z); }
      for (const g of [-1, 1]) { box(g * 14 - .9, g * 14 + .9, 8, 17.6, [.14, .15, .27], .05); box(g * 14 - .7, g * 14 + .7, 7.7, 8, [3, 7, 8], .02); box(g * 14 - .5, g * 14 + .5, 5.2, 7.7, [.5, .9, 1.5], .2); box(g * 14 - .2, g * 14 + .2, 17.6, 18, [7, 1, 1], 0); }
      const Q = new Buf(); Q.quad(P(i, -10.8, 9.4), P(i, 10.8, 9.4), P(i, 10.8, 14.9), P(i, -10.8, 14.9)); G.add(Q.mesh(mats.signs[m % 3])); const Z = new Buf(); Z.quad(P(i, 11.4, 5.9), P(i, 14.2, 5.9), P(i, 14.2, 8.8), P(i, 11.4, 8.8)); G.add(Z.mesh(mats.shield)); }
  }
  G.add(solid.mesh(M.solid), cloud.mesh(mats.cloud), city.mesh(M.city));
}

// Alles, was sich im Himmel bewegt: Ringe zum Durchfliegen, Autos auf den Nebenbahnen, Lichterketten
export class SkyShow {
  constructor(scene) {
    this.o = new THREE.Group(); this.o.visible = false; scene.add(this.o); const tor = new THREE.TorusGeometry(2.7, .13, 8, 36), halo = new THREE.TorusGeometry(2.7, .34, 6, 36);
    this.rings = Array.from({ length: 5 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(tor, new THREE.MeshBasicMaterial({ color: 0xffffff })), b = new THREE.Mesh(halo, new THREE.MeshBasicMaterial({ color: 0x38b6ff, transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(a, b); g.a = a; g.b = b; this.o.add(g); return g; });
    const n = this.n = 330, g = this.g = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['color', 3], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w)); this.u = { uS: { value: 500 } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'attribute vec3 color;attribute float size;uniform float uS;varying vec3 c;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float z=max(1.,-p.z);c=color*exp(-z/260.);gl_Position=projectionMatrix*p;gl_PointSize=uS*size*(1.+min(z,300.)*.011)/z;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.4);gl_FragColor=vec4(c*a+vec3(1.)*smoothstep(.24,.1,d)*step(.25,max(c.r,max(c.g,c.b))),1.);}' })); this.pts.frustumCulled = false; this.pts.renderOrder = 5; this.o.add(this.pts);
  }
  start(track, kinds, specs) {
    this.track = track; this.next = 0; this.streak = 0; this.t = 0; this.pop = []; const r = rng(track.seed + 9); this.o.visible = !!track.fly; if (!track.fly) return;
    this.cars = kinds.map((kind, j) => { const back = j % 2 === 0; return { id: 'sky' + j, kind, spec: specs[j], back, s: TAKE + 700 + j * 95, side: (back ? 1 : -1) * (19 + r() * 11), h: -3 + r() * 9, v: back ? -(30 + r() * 14) : 34 + r() * 14, rx: 0, rz: 0, fly: 0, x: 0, y: 0, z: 0, phi: 0 }; });
    this.far = Array.from({ length: 84 }, (_, j) => { const L = j % 4; return { s: r() * 700, side: [-62, 58, -100, 105][L] + r() * 3, h: [9, 15, -4, 26][L], v: [-46, 50, 60, -52][L] }; });
  }
  // Ringe werten; gibt 'ring' oder 'miss' zurück
  step(car, run) {
    const q = this.track.ring(this.next); if (car.s < q.s) return null; this.next++; const ok = Math.abs(car.d - q.d) < 3.1 && Math.abs(car.alt - q.h) < 2.9; if (!ok) { this.streak = 0; return 'miss'; }
    this.streak++; this.pop.push({ k: this.next - 1, t: 0 }); run.rings = (run.rings ?? 0) + 1; run.chain += 100 * Math.min(10, this.streak); run.chainT = 1.6; car.boost = Math.max(car.boost, 1.1); return 'ring';
  }
  // Lage je Bild. Gibt die Autos der Nebenbahnen zurück (gezeichnet von Crowd)
  update(dt, car, way) {
    const T = this.track; if (!T?.fly) { this.o.visible = false; return []; } this.t += dt; const on = car.s > TAKE - 250 && !(way && T.lift(car.s) < 30); this.pts.visible = on; for (const p of this.pop) p.t += dt; this.pop = this.pop.filter((p) => p.t < .5);
    const spot = (s, d, h) => { const p = T.at(s); return [p.x + Math.cos(p.a) * d, p.y + h, p.z + Math.sin(p.a) * d, p]; }, list = [];
    const show = [...this.pop.map((p) => [p.k, p.t]), ...(way ? [] : [0, 1, 2, 3].map((j) => [this.next + j, 0]))].slice(0, 5); this.rings.forEach((g, i) => { const e = show[i], q = e && T.ring(e[0]); g.visible = !!e && q.s < T.length - 8 && q.s - car.s < 330; if (!g.visible) return; const o = spot(q.s, q.d, q.h), k = 1 + e[1] * 2.6, near = e[0] === this.next; g.position.set(o[0], o[1] + .55, o[2]); g.rotation.set(0, -o[3].a, 0); g.scale.setScalar(k * (near ? 1 + .04 * Math.sin(this.t * 9) : 1)); g.a.visible = !e[1]; g.b.material.color.set(e[1] ? 0xffd45a : near ? 0x38b6ff : 0x5a4cff); g.b.material.opacity = e[1] ? .6 * (1 - e[1] * 2) : near ? .55 : .35; g.a.material.color.set(near ? 0xe8fbff : 0xa9b4ff); });
    if (!on) return []; const add = (p, c, w) => { if (list.length < this.n) list.push([p, c, w]); };
    const s0 = Math.max(TAKE + 420, Math.ceil((car.s - 20) / 12) * 12); if (!way) for (let s = s0; s < Math.min(T.length - 4, car.s + 320); s += 12) for (const g of [-1, 1]) { add(spot(s, g * (LANE_W + 2), -1.2), [.45, 1, .85], 2); const i = Math.round(s / STEP); if (i % 24 === (g > 0 ? 12 : 0)) for (const e of [-1.85, 1.85]) add(spot(s, g * (LANE_W + 6.5) + e, 4.6), [.5, 1, .62], 5); }
    for (const f of this.far) { f.s += (f.v - car.v) * dt; if (f.s < -60) f.s += 700; if (f.s > 640) f.s -= 700; const s = car.s + f.s; if (s < TAKE + 200 || s > T.length - 6) continue; const p = spot(s, f.side, f.h + Math.sin(this.t + f.side) * .5), w = f.v < 0; for (const e of [-.7, .7]) add([p[0] + Math.cos(p[3].a) * e, p[1], p[2] + Math.sin(p[3].a) * e], w ? [1, .95, .75] : [1, .16, .14], w ? 1.2 : .8); }
    const out = []; for (const c of this.cars) { c.s += c.v * dt; if (c.s < car.s - 50) c.s = car.s + 280 + (c.kind % 5) * 26; if (c.s > car.s + 420) c.s = car.s - 40; if (c.s < TAKE + 640 || c.s > T.length - 8 || way) continue; const p = spot(c.s, c.side, 0); c.x = p[0]; c.y = p[1]; c.z = p[2]; c.phi = p[3].a + (c.back ? Math.PI : 0); c.rz = Math.sin(this.t * 1.3 + c.side) * .05; add([p[0], p[1] + c.h - .25, p[2]], [.4, .8, 1], 3.2); out.push(c); }
    const G = this.g.attributes; list.forEach(([p, c, w], i) => { G.position.setXYZ(i, p[0], p[1], p[2]); G.color.setXYZ(i, ...c); G.size.setX(i, w); }); this.g.setDrawRange(0, list.length); for (const k of ['position', 'color', 'size']) G[k].needsUpdate = true; return out;
  }
}
