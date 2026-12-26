// Zeitsprung des DeLorean: bei 88 Meilen pro Stunde verschwindet er und taucht in einer anderen Zeit wieder auf
import * as THREE from 'three';
import { rng } from './rng.js';

export const JUMP = 39.34, HOLE = 0.85, AFTER = 29; // 88 mph in m/s, so lange ist das Auto weg, mit diesem Tempo kommt es an
// Reihenfolge wie in den Filmen. zones: Landschaften der Zeit (ohne = die gewählten), fog/sky wie in biome.js, dusk: Abendhimmel,
// day: Luft am Tag wie in biome.js, lanes: fliegender Verkehr, west: Wilder Westen (Ödland ohne Autowracks, ohne Regen und Gegenverkehr)
export const ERAS = [
  { year: 1985 },
  { year: 1955, zones: ['reis', 'vorort'], day: { fog: [.95, .86, .68], sky: [1.06, .95, .78] } },
  { year: 2015, zones: ['stadt'], fog: [.19, .06, .3], sky: [1.7, .75, 1.7], lanes: true },
  { year: 1885, zones: ['schlucht', 'wueste'], fog: [.56, .29, .2], sky: [1, .8, .8], dusk: true, west: true },
];
// Landschaft je Zone ab Zone now, beginnt wenn möglich mit einer anderen als der jetzigen
export function zoneOf(era, now, here, base) {
  const l = era.zones; if (!l) return base; const o = l[0] === here && l.length > 1 ? 1 : 0; return (n) => l[(((n - now + o) % l.length) + l.length) % l.length];
}

// Abend im Wilden Westen: Sonne am Horizont, lange Wolken, Tafelberge
function duskSky() {
  const C = document.createElement('canvas'); C.width = 2048; C.height = 512; const x = C.getContext('2d'), r = rng(1885), g = x.createLinearGradient(0, 0, 0, 290); for (const [p, c] of [[0, '#2a1a48'], [.4, '#6b2f5e'], [.72, '#d0603f'], [.92, '#ffab4a'], [1, '#ffd98a']]) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, 0, 2048, 512);
  for (const X of [512, 1536]) { const s = x.createRadialGradient(X, 262, 0, X, 262, 170); s.addColorStop(0, 'rgba(255,244,200,.95)'); s.addColorStop(.17, 'rgba(255,236,170,.9)'); s.addColorStop(.19, 'rgba(255,190,90,.5)'); s.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = s; x.fillRect(X - 170, 90, 340, 200); }
  for (let i = 0; i < 46; i++) { const y = 40 + r() * 200, w = 50 + r() * 190, h = 2 + r() * 7, X = r() * 2048; x.fillStyle = r() < .5 ? 'rgba(255,196,140,.5)' : 'rgba(96,36,84,.42)'; for (const o of [0, -2048, 2048]) { x.beginPath(); x.moveTo(X + o - w, y); x.quadraticCurveTo(X + o, y - h * 2, X + o + w, y); x.quadraticCurveTo(X + o, y + h, X + o - w, y); x.fill(); } }
  for (const [col, base, amp, n] of [['#a8543a', 288, 52, 9], ['#6e3030', 291, 34, 11]]) { x.fillStyle = col; for (let i = 0; i < n; i++) { const X = r() * 2048, w = 40 + r() * 120, h = amp * (.45 + r() * .55); for (const o of [0, -2048, 2048]) { x.beginPath(); for (const p of [[-w * .7, 0], [-w * .5, -h * .5], [-w * .44, -h], [w * .4, -h * .96], [w * .47, -h * .45], [w * .72, 0]]) x.lineTo(X + o + p[0], base + p[1]); x.fill(); } } }
  x.fillStyle = '#8a4a2e'; x.fillRect(0, 290, 2048, 222);
  const t = new THREE.CanvasTexture(C); t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.CylinderGeometry(498, 498, 760, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, transparent: true })); m.renderOrder = -9; m.frustumCulled = false; m.visible = false; return m;
}

// Was eine Zeit am Himmel zeigt: Abendrot oder fliegende Autos in Bahnen über der Strasse
const N = 46;
export class Times {
  constructor(scene) {
    this.dusk = duskSky(); scene.add(this.dusk); this.era = ERAS[0]; this.t = 0; const r = rng(2015), P = [], ix = [], box = (x, y, z, w, h, l) => { const o = P.length / 3; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) P.push(x + a * w / 2, y + b * h / 2, z + c * l / 2); for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) ix.push(o + f[0], o + f[1], o + f[2], o + f[0], o + f[2], o + f[3]); };
    for (const s of [-.75, .75]) { box(s, 0, 0, .42, .3, .5); box(s, 0, 2.6, .12, .08, 5); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix);
    this.cars = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }), N); this.cars.frustumCulled = false; this.cars.visible = false; scene.add(this.cars); const c = new THREE.Color();
    this.l = Array.from({ length: N }, (_, i) => { const back = i % 2 === 0; this.cars.setColorAt(i, c.set(back ? [0xdff4ff, 0x8fe6ff, 0xfff0c8][(r() * 3) | 0] : [0xff3a4a, 0xff4fc0, 0xff7a2a][(r() * 3) | 0])); return { back, u: r() * 360, v: 24 + r() * 26, d: (back ? 1 : -1) * (1.5 + r() * 5), h: 10 + ((r() * 4) | 0) * 4.2 + r() }; });
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  set(era) { this.era = era; this.dusk.visible = !!era.dusk; this.cars.visible = !!era.lanes; this.k = 1; }
  update(dt, cam, track, s, home) { // home: Heimweg, langsam zurück in die Gegenwart
    this.t += dt; if (home) this.k = Math.max(0, this.k - dt * .5); this.dusk.material.opacity = this.k; this.cars.material.opacity = .85 * this.k; if (this.dusk.visible) this.dusk.position.set(cam.position.x, cam.position.y + 14, cam.position.z); if (!this.cars.visible) return;
    this.l.forEach((c, i) => { c.u += (c.back ? -1 : 1) * c.v * dt; const w = c.u - s; if (w < -50 || w > 310) c.u = s - 50 + (((w + 50) % 360) + 360) % 360; const p = track.at(Math.max(0, Math.min(track.length - 4, c.u))); this.e.set(0, -p.a + (c.back ? Math.PI : 0), 0); this.m.compose(this.p.set(p.x + Math.cos(p.a) * c.d, p.y + c.h + Math.sin(this.t + i) * .25, p.z + Math.sin(p.a) * c.d), this.q.setFromEuler(this.e), this.one); this.cars.setMatrixAt(i, this.m); }); this.cars.instanceMatrix.needsUpdate = true;
  }
}
