import * as THREE from 'three';
import { lerp } from './carparts.js';
// Rauch, Funken, Reifenspuren, Rücklichtbahnen, Regen
export class Puffs {
  constructor(scene, n = 170) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 500 } },
      vertexShader: 'attribute vec4 a;varying vec4 v;uniform float uS;void main(){v=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=a.x>0.?a.x*uS/-p.z:0.;}',
      fragmentShader: `varying vec4 v;void main(){vec2 p=gl_PointCoord-.5;float a=atan(p.y,p.x)+v.z,r=length(p);
        if(v.w>.5&&v.w<1.5){if(r>.5*(1.-smoothstep(.0,.5,abs(p.y))*.3))discard;gl_FragColor=vec4(1.,.8,.35,v.y);return;}
        if(v.w>2.5){float k=v.z+v.y*9.;p=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);if(max(abs(p.x)*1.5,abs(p.y))>.34)discard;gl_FragColor=vec4(vec3(.05,.055,.08),1.);return;} // Trümmer
        if(v.w>1.5){ // Feuer: gezackt, innen weissgelb, aussen dunkelrot, wird mit dem Alter röter und kleiner
          p.y-=.08;a=atan(p.y,p.x)+v.z;r=length(p*vec2(1.12,p.y<0.?.82:1.15));float j=.27+.12*abs(sin(a*2.5+v.y*5.))+.05*abs(sin(a*5.5-v.y*9.));j*=smoothstep(0.,.3,v.y);if(r>j)discard;float q=r/j+(1.-v.y)*.55;
          gl_FragColor=vec4(q<.5?vec3(1.,.97,.8):q<.82?vec3(1.,.72,.2):q<1.2?vec3(.96,.35,.1):vec3(.5,.07,.08),1.);return;}
        float e=.36+.085*abs(sin(a*3.5+v.z))+.03*abs(sin(a*6.+v.z*3.));if(r>e)discard;float s=step(.36,length(p+vec2(.1,.16)));
        vec3 c=mix(vec3(.66,.7,.8),vec3(.40,.44,.56),s)*(1.-v.w*2.);if(r>e-.018)c=vec3(.24,.27,.38)*(1.-v.w*1.8);gl_FragColor=vec4(c,v.y);}` });
    const p = new THREE.Points(g, this.m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
  }
  clear() { for (const p of this.d) p.life = 0; }
  emit(x, y, z, o) { const p = this.d[this.i++ % this.n]; Object.assign(p, { x, y, z, vx: 0, vy: .6, vz: 0, size: 1, grow: 1.5, max: .8, spark: 0, g: 0, rot: Math.random() * 6 }, o); p.life = p.max; }
  update(dt) {
    const P = this.g.attributes.position, A = this.g.attributes.a;
    this.d.forEach((p, i) => { if (p.life > 0) { p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; const t = Math.max(0, p.life / p.max); P.setXYZ(i, p.x, p.y, p.z); A.setXYZW(i, p.size, p.spark >= 1 ? t : Math.min(.5, t * .7), p.rot, p.spark); } else A.setX(i, 0); });
    P.needsUpdate = A.needsUpdate = true;
  }
}
export class Ribbon { // Leuchtbahn hinter einem Rücklicht
  constructor(scene, n = 34, w = .1) {
    this.n = n; this.w = w; this.h = []; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  }
  clear() { this.h = []; }
  update(p, rx, rz, k) {
    this.h.unshift({ x: p.x, y: p.y, z: p.z, rx, rz, k }); if (this.h.length > this.n) this.h.pop();
    const P = this.g.attributes.position, C = this.g.attributes.color;
    for (let i = 0; i < this.n; i++) { const e = this.h[Math.min(i, this.h.length - 1)], f = Math.pow(1 - i / (this.n - 1), 1.3) * e.k, w = this.w;
      P.setXYZ(i * 2, e.x - e.rx * w, e.y, e.z - e.rz * w); P.setXYZ(i * 2 + 1, e.x + e.rx * w, e.y + .06, e.z + e.rz * w); C.setXYZ(i * 2, f, f * .1, f * .12); C.setXYZ(i * 2 + 1, f, f * .16, f * .16); }
    P.needsUpdate = C.needsUpdate = true;
  }
}
export class Skids {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.last = [null, null, null, null]; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    const ix = []; for (let i = 0; i < n; i++) { const k = i * 4; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x05070d, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }
  clear() { this.g.attributes.position.array.fill(0); this.g.attributes.position.needsUpdate = true; this.last = [null, null, null, null]; }
  add(k, p, rx, rz) {
    if (!p) { this.last[k] = null; return; } const l = this.last[k], c = [p.x - rx * .1, p.y, p.z - rz * .1, p.x + rx * .1, p.y, p.z + rz * .1];
    if (l) { if (Math.hypot(l[0] - c[0], l[2] - c[2]) < .5) return; const a = this.g.attributes.position; a.array.set([...l, ...c], (this.i++ % this.n) * 12); a.needsUpdate = true; } this.last[k] = c;
  }
}
// Scheinwerfer des Gegenverkehrs: zwei Lichtpunkte, die schon von weitem auffallen
export class Glow {
  constructor() {
    const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64;
    g.addColorStop(0, '#fffdf0'); g.addColorStop(.2, '#fff3c0'); g.addColorStop(.24, '#7d7048'); g.addColorStop(.55, '#2b2618'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; this.o = new THREE.Group(); this.o.visible = false;
    for (let i = 0; i < 2; i++) this.o.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  }
  // m: Lage des Autos, x/y/z: Lampe rechts im Auto, far: Abstand zur Kamera
  set(m, x, y, z, far) { this.o.children.forEach((s, i) => { s.position.set(i ? x : -x, y, z - .12).applyMatrix4(m); s.scale.setScalar(.9 + Math.min(far, 200) * .012); }); }
}
export class Rain {
  constructor(scene, n = 750) {
    this.u = { uK: { value: 1 }, uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() } }; const p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.o = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute float e;uniform float uT;uniform vec3 uC,uV;varying float v;void main(){vec3 B=vec3(30.,14.,30.);vec3 p=position*B;p.y-=uT*17.;p=mod(p-uC,B)-B*.5+uC;p+=e*(vec3(0.,.55,0.)+uV*.018);v=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float uK;varying float v;void main(){gl_FragColor=vec4(.72,.8,1.,.42*uK*(1.-v*.8));}' })); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o);
  }
}

// Was durch die Luft schwebt: Blütenblätter, Bambusblätter, Glühwürmchen. a = Menge 0..1
export class Air {
  constructor(scene, fly = false, n = fly ? 90 : 240) {
    this.a = 0; this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uS: { value: 500 }, uCol: { value: new THREE.Color(1, .74, .85) } }; const p = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); e[i] = i / n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, blending: fly ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute float e;uniform float uT,uA,uS;uniform vec3 uC;varying float v,w;void main(){vec3 B=vec3(${fly ? '40.,5.,40.' : '30.,11.,30.'});vec3 p=position*B;float k=position.x*40.+e*9.;` + (fly ? 'p+=vec3(sin(uT*.6+k),sin(uT*.9+k*2.)*.4,cos(uT*.5+k));w=smoothstep(.1,.9,sin(uT*1.7+k*3.));vec3 O=uC-vec3(0.,1.4,0.);' : 'p.y-=uT*(.9+e*.6);p.x+=uT*.7+sin(uT*1.3+k)*.6;p.z+=cos(uT*1.1+k)*.5;w=k+uT*(2.+e*2.);vec3 O=uC;') + `p=mod(p-O,B)-B*.5+O;vec4 q=viewMatrix*vec4(p,1.);v=step(e,uA)*smoothstep(2.,4.5,-q.z);gl_Position=projectionMatrix*q;gl_PointSize=v*uS*${fly ? '.34' : '.15'}/max(1.,-q.z);}`,
      fragmentShader: 'uniform vec3 uCol;varying float v,w;void main(){vec2 p=gl_PointCoord-.5;' + (fly ? 'float d=length(p);float g=smoothstep(.5,.0,d);gl_FragColor=vec4(vec3(.75,1.,.35)*g*g*w+vec3(1.,1.,.8)*step(d,.09)*w,g);}' : 'float c=cos(w),s=sin(w);p=vec2(c*p.x-s*p.y,(s*p.x+c*p.y)*(1.6+sin(w*1.7)*.7));float d=length(p);if(d>.46)discard;gl_FragColor=vec4(d>.36?uCol*.35:uCol,1.);}') })); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; scene.add(this.o);
  }
  update(dt, want, pos, col) { this.a += (want - this.a) * (1 - Math.exp(-dt * 1.4)); this.u.uA.value = this.a; this.u.uT.value += dt; this.u.uC.value.copy(pos); if (col) this.u.uCol.value.lerp(col, 1 - Math.exp(-dt * 3)); this.o.visible = this.a > .01; }
}

export class Flame { // Stichflamme aus dem Auspuff: gezackte Hüllen von Dunkelrot bis Weiss, 24 Bilder pro Sekunde
  constructor(scene) {
    this.t = 0; this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.N = 14; this.R = [[0, .45], [.08, .8], [.2, 1], [.36, .95], [.52, .8], [.7, .55], [1, .16]];
    this.L = [[0x7a0f12, 1.13, 1.05], [0xf2541b, 1, 1], [0xffb52e, .72, .8], [0xfff6cf, .42, .55]].map(([color, r, l], i) => { const g = new THREE.BufferGeometry(), n = this.R.length, ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * this.N * 3), 3)); for (let k = 0; k < n - 1; k++) for (let j = 0; j < this.N; j++) { const a = k * this.N + j, b = k * this.N + (j + 1) % this.N; ix.push(a, b, a + this.N, b, b + this.N, a + this.N); } g.setIndex(ix);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, depthWrite: false })); m.renderOrder = 7 + i; m.frustumCulled = false; this.g.add(m); return { g, r, l }; });
  }
  update(dt, k, pipe, body) { // k: Stärke 0..1.6, pipe: [x, y, z, Grösse]
    this.g.visible = !!pipe && k > .05; if (!this.g.visible) return; this.g.matrixAutoUpdate = false; this.g.matrix.copy(body.matrixWorld); this.g.matrixWorldNeedsUpdate = true;
    if ((this.t -= dt) > 0) return; this.t = 1 / 24; const s = pipe[3] * Math.min(1.25, .45 + k * .6), len = s * (.35 + k * .75) * (.8 + Math.random() * .4), rad = s * .15, bend = (Math.random() - .5) * .1, J = this.R.map(() => Array.from({ length: this.N }, () => .8 + Math.random() * .4)), T = Array.from({ length: this.N }, (_, j) => (j % 2 ? .42 + Math.random() * .2 : .72 + Math.random() * .4)); // T: jede zweite Zunge kurz, das gibt Zacken
    for (const { g, r, l } of this.L) { const p = g.attributes.position; this.R.forEach(([f, w], a) => { for (let j = 0; j < this.N; j++) { const q = (j / this.N) * 6.2832, e = w * rad * r * (a ? J[a][j] : 1), z = f * len * l * lerp(1, T[j], f * f); p.setXYZ(a * this.N + j, pipe[0] + Math.cos(q) * e + bend * f * f, pipe[1] + Math.sin(q) * e + f * f * len * .16, pipe[2] - .01 + z); } }); p.needsUpdate = true; }
  }
}
