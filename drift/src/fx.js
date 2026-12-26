import * as THREE from 'three';
import { lerp } from './carparts.js';
// Rauch, Funken, Reifenspuren, Rücklichtbahnen, Regen
// Jedes Teilchen ist eine kleine Bildfläche zur Kamera (keine Punkte: die kappt das iPhone bei 511 Pixeln, grosse Feuerbälle blieben klein).
// spark: 0..0.5 Rauch (je höher, desto dunkler), 1 Funke, 2 Feuer, 3 Trümmer, 4 Lichtschein, 5 Druckwelle. Schein und Welle hellen nur auf (Alpha 0)
export class Puffs {
  constructor(scene, n = 170) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ life: 0 }));
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('p', this.P); g.setAttribute('a', this.A);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uS: { value: 500 } },
      vertexShader: `attribute vec3 p;attribute vec4 a;varying vec4 v;varying vec2 q;void main(){v=a;q=vec2(position.x,-position.y);vec4 c=modelViewMatrix*vec4(p,1.);if(a.x<=0.||c.z>-.35){gl_Position=vec4(2.,2.,2.,1.);return;}
        gl_Position=projectionMatrix*c;float b=a.w>3.5?a.x*.6+1.:a.w>1.5&&a.w<2.5?a.x*.35:0.;if(b>0.){vec4 k=projectionMatrix*vec4(c.xy,min(c.z+b,-.35),1.);gl_Position.z=k.z/k.w*gl_Position.w;} // Feuer und Schein etwas nach vorn, sonst schneidet die Strasse sie gerade ab
        gl_Position.xy+=position.xy*a.x*1.6*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);}`,
      fragmentShader: `varying vec4 v;varying vec2 q;
        float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){vec2 p=q;float r=length(p),t=v.y;
        if(v.w>5.5){float k=v.z+floor(t*7.)*2.1;p=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);float w=(vn(vec2(p.x*11.+k*5.,k))-.5)*.34*(1.-4.*p.x*p.x),b=max(0.,1.-abs(p.y-w)*26.)*step(abs(p.x),.47)+pow(max(0.,1.-r*2.),3.)*.35;gl_FragColor=vec4(mix(vec3(.2,.55,1.),vec3(.92,.98,1.),b)*b*t,0.);return;} // Blitz der Zeitmaschine
        if(v.w>4.5){float d=abs(r*2.-.84);gl_FragColor=vec4(vec3(1.,.72,.42)*smoothstep(.13,0.,d)*t*t*.55,0.);return;}
        if(v.w>3.5){float g=pow(max(0.,1.-r*2.),2.2);gl_FragColor=vec4(mix(vec3(1.,.36,.07),vec3(1.,.86,.56),t*t)*g*t*.95,0.);return;}
        if(v.w>2.5){float k=v.z+t*9.;p=vec2(cos(k)*p.x-sin(k)*p.y,sin(k)*p.x+cos(k)*p.y);if(max(abs(p.x)*1.5,abs(p.y))>.34)discard;gl_FragColor=vec4(mix(vec3(.05,.055,.08),vec3(1.,.4,.08),step(.2,p.x+p.y)*t),1.);return;}
        if(v.w>1.5){ // Feuer: züngelt nach oben, reisst mit dem Alter auf; Glut in Stufen von Weiss bis Russ
          float s=v.z*7.,a=1.-t,up=max(0.,-p.y);p.y-=.05;p.x*=1.+up*1.3;p.y*=p.y<0.?.86:1.25;
          float f=.8+.32*min(v.x,4.5); // grosse Bälle bekommen mehr Einzelheiten
          vec2 w=q*f+vec2(vn(q*5.*f+s+a*3.),vn(q*5.*f-s+a*2.))*.22; // verwirbelt
          float n=abs(vn(w*vec2(8.,5.)+vec2(s,s*1.7+a*7.*f))*2.-1.)*.5+abs(vn(w*vec2(17.,11.)+vec2(9.-s,s+a*13.*f))*2.-1.)*.32+vn(w*vec2(36.,24.)+vec2(s,a*22.*f))*.22;
          float e=1.-length(p)*2.2-(n-.2)*(.95+1.05*a)-(1.-smoothstep(0.,.4,t))*.45;if(e<0.)discard;float k=e*(.7+1.15*t);
          vec3 c=k>.72?vec3(1.,.98,.84):k>.47?vec3(1.,.86,.34):k>.27?vec3(1.,.6,.11):k>.13?vec3(.98,.33,.05):k>.045?vec3(.74,.13,.05):vec3(.34,.05,.05);gl_FragColor=vec4(c,1.);return;}
        if(v.w>.5){if(r>.5*(1.-smoothstep(.0,.5,abs(p.y))*.3))discard;gl_FragColor=vec4(mix(vec3(1.,.36,.08),vec3(1.,.9,.6),t)*t,t);return;}
        float a=atan(p.y,p.x)+v.z,e=.36+.085*abs(sin(a*3.5+v.z))+.03*abs(sin(a*6.+v.z*3.));if(r>e)discard;float s=step(.36,length(p+vec2(.1,.16)));
        vec3 c=mix(vec3(.66,.7,.8),vec3(.40,.44,.56),s)*(1.-v.w*2.);if(r>e-.018)c=vec3(.24,.27,.38)*(1.-v.w*1.8);gl_FragColor=vec4(c*t,t);}` });
    const p = new THREE.Mesh(g, this.m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p);
  }
  clear() { for (const p of this.d) p.life = 0; }
  // wait: erst nach so vielen Sekunden sichtbar, drag: Luftwiderstand (schnell auseinander, dann langsam)
  emit(x, y, z, o) { const p = this.d[this.i++ % this.n]; Object.assign(p, { x, y, z, vx: 0, vy: .6, vz: 0, size: 1, grow: 1.5, max: .8, spark: 0, g: 0, wait: 0, drag: 0, rot: Math.random() * 6 }, o); p.life = p.max; }
  update(dt) {
    const { P, A } = this;
    this.d.forEach((p, i) => { if (p.life > 0 && (p.wait -= dt) <= 0) { p.life -= dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy = p.vy * f + (1 - f) * 1.4; p.vz *= f; p.grow *= f; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; const t = Math.max(0, p.life / p.max); P.setXYZ(i, p.x, p.y, p.z); A.setXYZW(i, p.size, p.spark >= 1 ? t : Math.min(.5, t * .7), p.rot, p.spark); } else A.setX(i, 0); });
    P.needsUpdate = A.needsUpdate = true;
  }
}
// Explosion: Blitz und Druckwelle, Feuerball, aufsteigende Feuersäule, danach schwarzer Rauch. k: Grösse, vx/vz: Schwung des Autos, calm: ohne grellen Blitz
export function fireball(P, x, y, z, { k = 1, vx = 0, vz = 0, calm = false } = {}) {
  const r = () => Math.random() - .5, R = Math.random, put = (n, f) => { for (let i = 0; i < Math.round(n); i++) f(i); };
  put(10 * k, () => P.emit(x + r() * 2.4 * k, y + 1 + R() * 1.6 * k, z + r() * 2.4 * k, { size: (1.1 + R()) * k, grow: 1.5, max: 1.3 + R() * .9, wait: .22 + R() * .5, spark: .47, vy: 2.2 + R() * 2.4, vx: vx * .2 + r() * 2.5, vz: vz * .2 + r() * 2.5 }));
  P.emit(x, y + .8, z, { size: 7 * k, grow: 5 * k, max: 1.15, spark: 4, vy: 1.5, vx: vx * .3, vz: vz * .3 }); if (!calm) P.emit(x, y + .4, z, { size: 13 * k, grow: 16 * k, max: .24, spark: 4, vy: 0, vx: vx * .5, vz: vz * .5 }); P.emit(x, y + .3, z, { size: 1.5 * k, grow: 40 * k, max: .34, spark: 5, vy: 0, vx: vx * .5, vz: vz * .5 });
  put(8 * k, (i) => P.emit(x + r() * 1.2 * k, y + .3 + R() * .8, z + r() * 1.2 * k, { size: (1.3 + R() * .7) * k, grow: 2.8 * k, max: .75 + R() * .6, wait: i * .035, spark: 2, vy: 4.5 + R() * 5 * k, drag: 1.7, vx: vx * .3 + r() * 2.4, vz: vz * .3 + r() * 2.4 })); // Säule
  put(15 * k, () => { const a = R() * 6.283, v = (5 + R() * 9) * k; P.emit(x + r(), y + r() * .5, z + r(), { size: (1.2 + R() * 1.2) * k, grow: 7 * k, max: .42 + R() * .5, spark: 2, vy: .6 + R() * 5, drag: 4.2, vx: vx * .5 + Math.cos(a) * v, vz: vz * .5 + Math.sin(a) * v }); }); // Ball
  put(26 * k, (i) => P.emit(x, y, z, { size: i % 4 ? .06 + R() * .1 : .2 + R() * .26, grow: 0, spark: i % 4 ? 1 : 3, g: 9.8, vy: 3 + R() * 9, max: .9 + R() * .9, vx: vx * .4 + r() * 19, vz: vz * .4 + r() * 19 }));
}
// Brennende Trümmer: fliegen im Bogen, ziehen Feuer und Rauch hinter sich her, hüpfen und brennen am Boden aus
export class Brands {
  constructor(max = 22) { this.l = []; this.max = max; }
  clear() { this.l = []; }
  // ground(x, z): Höhe der Strasse an dieser Stelle
  add(ground, x, y, z, n, vx = 0, vz = 0, s = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 7; this.l.push({ ground, x, y, z, vx: vx * .4 + Math.cos(a) * v, vy: 5 + Math.random() * 6, vz: vz * .4 + Math.sin(a) * v, t: 1.1 + Math.random() * 1.3, s: s * (.7 + Math.random() * .6), e: 0 }); } if (this.l.length > this.max) this.l.splice(0, this.l.length - this.max); }
  update(dt, P) {
    for (const b of this.l) {
      b.t -= dt; b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const y = b.ground(b.x, b.z) + .12; if (b.y < y) { b.y = y; b.vy = b.vy < -2.5 ? -b.vy * .34 : 0; b.vx *= .55; b.vz *= .55; }
      if ((b.e -= dt) > 0) continue; b.e = .038; const f = Math.min(1, b.t * 1.6); P.emit(b.x, b.y + .12, b.z, { size: (.42 + Math.random() * .3) * b.s * f, grow: -.25, max: .3 + Math.random() * .26, spark: 2, vy: .9 + Math.random(), vx: b.vx * .25, vz: b.vz * .25 }); if (Math.random() < .22) P.emit(b.x, b.y + .4, b.z, { size: .3 * b.s, grow: .9, max: .8, spark: .45, vy: 1.6 });
    }
    this.l = this.l.filter((b) => b.t > 0);
  }
}
// Schein eigener Scheinwerfer, wenn man von vorn hineinschaut: heller Kern, warmer Hof, feine Strahlen wie im Auge oder in der Kamera
export class Flare {
  constructor(scene, n = 4) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('a', this.a);
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'attribute vec4 a;varying vec2 q;varying float k;void main(){k=a.w;q=position.xy*2.;vec4 c=modelViewMatrix*vec4(a.xyz,1.);c.xy+=position.xy*(2.+1.4*k);gl_Position=projectionMatrix*c;}',
      fragmentShader: `varying vec2 q;varying float k;void main(){float d=length(q),a=atan(q.y,q.x),f=smoothstep(1.,.35,d);
        float ray=pow(abs(cos(a*3.+.35)),70.)*.5+pow(abs(cos(a*7.+1.1)),40.)*.22,core=exp(-d*d*210.),halo=.085/(.05+d*d*14.),st=exp(-abs(q.y)*70.)*exp(-abs(q.x)*3.4);
        vec3 c=vec3(1.,.98,.9)*core*1.3+vec3(1.,.85,.55)*halo*.34*f+vec3(1.,.9,.68)*ray*exp(-d*7.5)*.55+vec3(.75,.85,1.)*st*.2*f;gl_FragColor=vec4(c*k,0.);}` })); this.o.frustumCulled = false; this.o.renderOrder = 8; scene.add(this.o);
  }
  set(l) { l.forEach(([p, k], i) => this.a.setXYZW(i, p.x, p.y, p.z, k)); this.a.needsUpdate = true; this.g.instanceCount = l.length; this.o.visible = l.length > 0; }
}
export class Ribbon { // Leuchtbahn hinter einem Rücklicht
  constructor(scene, n = 34, w = .1) {
    this.n = n; this.w = w; this.h = []; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.o = m;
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
    this.u = { uK: { value: 1 }, uN: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() } }; const p = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    this.o = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute float e;uniform float uT,uN;uniform vec3 uC,uV;varying float v,w;void main(){vec3 B=vec3(30.,14.,30.);vec3 p=position*B;p.y-=uT*17.;p=mod(p-uC,B)-B*.5+uC;p+=e*(vec3(0.,.55,0.)+uV*.018);v=e;vec4 q=viewMatrix*vec4(p,1.);w=step(uN,-q.z);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'uniform float uK;varying float v,w;void main(){if(w<.99)discard;gl_FragColor=vec4(.72,.8,1.,.42*uK*(1.-v*.8));}' })); this.o.frustumCulled = false; this.o.renderOrder = 6; scene.add(this.o);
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
