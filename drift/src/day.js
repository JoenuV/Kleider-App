// Alles für den Tag: Himmel, Seifenblasen, Lichtflecken der Linse und Schatten unter den Autos
import * as THREE from 'three';
import { rng } from './rng.js';

export const SUN_AT = [.441, -.897]; // Richtung der Sonne (x, z), am Himmel steht sie dort, wo nachts der Mond steht
// Himmel: tiefes Blau, glänzende Wolken, geschwungene Lichtbänder, grüne Hügel, Windräder, Glastürme und Ballone am Horizont
export function daySky() {
  const C = document.createElement('canvas'); C.width = 4096; C.height = 1024; const x = C.getContext('2d'), r = rng(88), H = 560, wrap = (f) => { for (const o of [0, -4096, 4096]) { x.save(); x.translate(o, 0); f(); x.restore(); } };
  const g = x.createLinearGradient(0, 0, 0, H); for (const [p, c] of [[0, '#0b5fc4'], [.3, '#1f8ae6'], [.62, '#5cbcf5'], [.86, '#b4e8fc'], [1, '#e6f9ff']]) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, 0, 4096, H); x.fillStyle = '#c4ecf6'; x.fillRect(0, H, 4096, 1024 - H);
  const S = x.createRadialGradient(1750, 190, 0, 1750, 190, 560); for (const [p, c] of [[0, 'rgba(255,255,255,1)'], [.075, 'rgba(255,255,246,1)'], [.09, 'rgba(255,250,214,.75)'], [.3, 'rgba(255,250,226,.32)'], [1, 'rgba(255,255,255,0)']]) S.addColorStop(p, c); x.fillStyle = S; x.fillRect(1190, 0, 1120, H);
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + r() * .1, l = 180 + r() * 250; x.fillStyle = 'rgba(255,255,240,.13)'; x.beginPath(); x.moveTo(1750, 190); x.lineTo(1750 + Math.cos(a - .025) * l, 190 + Math.sin(a - .025) * l); x.lineTo(1750 + Math.cos(a + .025) * l, 190 + Math.sin(a + .025) * l); x.fill(); }
  for (let i = 0; i < 7; i++) { const X = i * 585 + r() * 200, Y = 90 + r() * 170, w = 700 + r() * 500, h = 60 + r() * 70; wrap(() => { const q = x.createLinearGradient(X - w / 2, 0, X + w / 2, 0); for (const [p, a] of [[0, 0], [.5, .34], [1, 0]]) q.addColorStop(p, `rgba(${i % 2 ? '190,255,236' : '255,255,255'},${a})`); x.fillStyle = q; x.beginPath(); x.moveTo(X - w / 2, Y); x.bezierCurveTo(X - w / 5, Y - h * 1.6, X + w / 5, Y + h * 1.6, X + w / 2, Y - h * .3); x.bezierCurveTo(X + w / 5, Y + h * 2.2, X - w / 5, Y - h * .9, X - w / 2, Y); x.fill(); }); } // Lichtbänder
  const cloud = (X, Y, z) => { const B = Array.from({ length: 11 }, (_, i) => { const t = (i / 10 - .5) * 2; return [X + t * z * 1.5 + (r() - .5) * z * .2, Y - (1 - t * t) * z * (.35 + r() * .4), z * (.3 + (1 - t * t) * .32 + r() * .1)]; }); wrap(() => { x.save(); x.beginPath(); x.rect(X - z * 3, Y - z * 3, z * 6, z * 3); x.clip(); // unten flach
    for (const [d, c] of [[0, '#8fcdf0'], [-.09, '#d3f0fd'], [-.2, '#ffffff']]) { x.fillStyle = c; for (const [a, b, q] of B) { x.beginPath(); x.arc(a + d * q * .6, b + d * q, q * (1 + d * .9), 0, 7); x.fill(); } } x.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, b, q] of B) { x.beginPath(); x.ellipse(a - q * .3, b - q * .45, q * .34, q * .2, -.5, 0, 7); x.fill(); } x.restore(); }); };
  for (let i = 0; i < 12; i++) cloud(i * 341 + r() * 160, 250 + r() * 190, 42 + r() * 62); for (let i = 0; i < 16; i++) cloud(r() * 4096, 470 + r() * 40, 16 + r() * 20);
  const ridge = (base, amp, top, bot, f, ph) => { const q = x.createLinearGradient(0, base - amp, 0, base); q.addColorStop(0, top); q.addColorStop(1, bot); x.fillStyle = q; x.beginPath(); x.moveTo(0, 720); for (let i = 0; i <= 4096; i += 8) { const t = i / 4096 * 6.2832; x.lineTo(i, base - amp * (.5 + .3 * Math.sin(t * f + ph) + .2 * Math.sin(t * (f * 2 + 1) + 1.3))); } x.lineTo(4096, 720); x.fill(); };
  ridge(556, 74, '#a5dff0', '#c9eff8', 7, 0); for (let i = 0; i < 46; i++) { const X = [500, 2500, 3500][i % 3] + (r() - .5) * 420, w = 10 + r() * 22, h = 24 + r() * r() * 110, q = x.createLinearGradient(X, 0, X + w, 0); q.addColorStop(0, '#eafcff'); q.addColorStop(.45, '#a6def2'); q.addColorStop(1, '#6fbfe0'); x.fillStyle = q; x.beginPath(); x.roundRect?.(X, 556 - h, w, h + 20, [w / 2, w / 2, 0, 0]); x.fill(); } // Glastürme
  ridge(570, 62, '#a8e070', '#5cb84a', 9, 2); for (let i = 0; i < 26; i++) { const X = r() * 4096, h = 46 + r() * 46, a = r() * 2; x.strokeStyle = '#ffffff'; x.lineCap = 'round'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(X, 552); x.lineTo(X, 552 - h); for (let k = 0; k < 3; k++) { x.moveTo(X, 552 - h); x.lineTo(X + Math.cos(a + k * 2.094) * h * .55, 552 - h + Math.sin(a + k * 2.094) * h * .55); } x.stroke(); }
  ridge(584, 44, '#c6f07c', '#6cc650', 13, 4);
  for (const [X, Y, z, c] of [[930, 300, 34, '#ff7d3c'], [1190, 380, 20, '#ff4f8e'], [2870, 260, 38, '#28c3d6'], [3120, 370, 22, '#ffc233'], [3890, 330, 27, '#8a6be0']]) { for (let k = 0; k < 5; k++) { x.fillStyle = k % 2 ? '#ffffff' : c; const w = z * (1 - k * .21); x.beginPath(); x.ellipse(X, Y, w, z * 1.12, 0, 0, 7); x.fill(); } x.strokeStyle = '#7a5a3a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X - z * .5, Y + z); x.lineTo(X - z * .16, Y + z * 1.62); x.moveTo(X + z * .5, Y + z); x.lineTo(X + z * .16, Y + z * 1.62); x.stroke(); x.fillStyle = '#9a6a3c'; x.fillRect(X - z * .18, Y + z * 1.6, z * .36, z * .28); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(X - z * .36, Y - z * .45, z * .22, z * .38, .4, 0, 7); x.fill(); } // Heissluftballone
  const q = x.createLinearGradient(0, 540, 0, 640); q.addColorStop(0, 'rgba(214,244,252,0)'); q.addColorStop(1, 'rgba(208,242,250,1)'); x.fillStyle = q; x.fillRect(0, 540, 4096, 484);
  const t = new THREE.CanvasTexture(C); t.wrapS = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.CylinderGeometry(499, 499, 760, 48, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: { t: { value: t }, k: { value: 1 }, gold: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', // gold: Abendrot, die Wolken leuchten nach
    fragmentShader: `uniform sampler2D t;uniform float k,gold;uniform vec3 tint;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*tint;float h=clamp((u.y-.45)/.4,0.,1.),w=smoothstep(.55,1.,min(c.r,min(c.g,c.b)));
      vec3 e=mix(mix(vec3(1.,.80,.44),vec3(.98,.45,.36),smoothstep(0.,.3,h)),mix(vec3(.50,.24,.50),vec3(.13,.13,.36),smoothstep(.55,1.,h)),smoothstep(.22,.62,h));gl_FragColor=vec4(mix(c,mix(e,vec3(1.,.70,.52),w*.55),gold),k);}` })); m.renderOrder = -9.5; m.frustumCulled = false; m.visible = false; return m;
}
// Seifenblasen: schillernder Rand, zwei Glanzpunkte
export class Bubbles {
  constructor(scene, n = 60) {
    this.a = 0; this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uS: { value: 500 } }; const r = rng(4), p = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([r(), r(), r()], i * 3); e[i] = i / n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute float e;uniform float uT,uA,uS;uniform vec3 uC;varying float w,k;void main(){vec3 B=vec3(46.,13.,46.);vec3 p=position*B;float h=position.x*40.+e*9.;p.y+=uT*(.35+fract(e*7.)*.5);p.x+=sin(uT*.5+h)*.8;p.z+=cos(uT*.4+h)*.8;vec3 O=uC+vec3(0.,3.,0.);p=mod(p-O,B)-B*.5+O;vec4 q=viewMatrix*vec4(p,1.);float z=max(1.,-q.z);k=step(e,uA)*smoothstep(3.,7.,-q.z)*smoothstep(24.,17.,-q.z);w=h;gl_Position=projectionMatrix*q;gl_PointSize=step(.01,k)*min(uS*.085,uS*(.2+fract(e*13.)*.55)/z);}',
      fragmentShader: 'varying float w,k;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;if(d>1.)discard;float a=atan(p.y,p.x);vec3 c=.72+.28*cos(a*2.+w+vec3(0.,2.1,4.2)+d*5.);float r=smoothstep(.62,.98,d),h=step(length(p-vec2(-.17,-.2)),.085)+.7*step(length(p-vec2(.19,.2)),.045);gl_FragColor=vec4(mix(c,vec3(1.),min(1.,h)),k*max(min(1.,h)*.95,.1+r*.72));}' })); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; scene.add(this.o);
  }
  update(dt, want, pos) { this.a += (want - this.a) * (1 - Math.exp(-dt * 1.4)); this.u.uA.value = this.a; this.u.uT.value += dt; this.u.uC.value.copy(pos); this.o.visible = this.a > .01; }
}
// Lichtflecken, wenn die Sonne ins Bild scheint
export class Ghosts {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const L = [[0, .75, 1, .95, .8, .5], [.42, .07, .5, .9, .6, .3], [.62, .13, .4, .8, 1, .2], [.86, .05, 1, .75, .4, .35], [1.25, .19, .5, 1, .75, .16], [1.5, .1, .6, .75, 1, .26], [1.85, .28, .45, .95, .9, .13]]; g.instanceCount = L.length;
    g.setAttribute('t', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l) => l.slice(0, 2))), 2)); g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l) => l.slice(2))), 4)); this.u = { uP: { value: new THREE.Vector2() }, uK: { value: 0 }, uAs: { value: 1 } }; this.v = new THREE.Vector3();
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'attribute vec2 t;attribute vec4 c;uniform vec2 uP;uniform float uAs;varying vec2 q;varying vec4 k;void main(){q=position.xy;k=c;if(t.x<.1)k.a=-c.a;gl_Position=vec4(uP*(1.-t.x)+position.xy*t.y*vec2(1./max(1.,uAs),min(1.,uAs)),0.,1.);}',
      fragmentShader: 'uniform float uK;varying vec2 q;varying vec4 k;void main(){float d=length(q);if(d>1.)discard;float a=k.a<0.?-k.a*pow(1.-d,2.6):k.a*(.45+.55*smoothstep(.55,1.,d))*smoothstep(1.,.96,d);gl_FragColor=vec4(k.rgb*a*uK,1.);}' })); this.o.frustumCulled = false; this.o.renderOrder = 9; this.o.visible = false; scene.add(this.o);
  }
  update(cam, k) { // k: Stärke
    const v = this.v.set(SUN_AT[0] * 499, 253, SUN_AT[1] * 499).applyQuaternion(cam.quaternion.clone().invert()), on = k > .02 && v.z < 0; let e = 0; if (on) { v.applyMatrix4(cam.projectionMatrix); e = Math.max(0, 1 - Math.max(0, Math.max(Math.abs(v.x), Math.abs(v.y)) - .7) / .6); this.u.uP.value.set(v.x, v.y); this.u.uK.value = k * e; this.u.uAs.value = cam.aspect; } this.o.visible = on && e > 0;
  }
}
// Schatten unter fremden Autos (der eigene steckt im Licht, siehe sunlit in shader.js)
export class Shades {
  constructor(scene, n = 48) {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); this.n = n; this.o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x0a1424, transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), n); this.o.frustumCulled = false; this.o.renderOrder = 1; this.o.visible = false; scene.add(this.o);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.y = new THREE.Vector3(0, 1, 0);
  }
  update(cars, track, k) { let i = 0; if (k > .03) for (const c of cars) { if (i >= this.n || c.over) continue; const y = track.at(c.s).y; this.o.setMatrixAt(i++, this.m.compose(this.p.set(c.x + .3, y + .035, c.z - .2), this.q.setFromAxisAngle(this.y, -c.phi - (c.beta ?? 0)), this.s.set(c.spec.box[1] + .12, 1, c.spec.box[0] + .1))); } this.o.count = i; this.o.visible = i > 0; this.o.material.opacity = .4 * k; if (i) this.o.instanceMatrix.needsUpdate = true; }
}
