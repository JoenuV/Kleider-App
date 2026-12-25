import * as THREE from 'three';
// Pixel-Art-Filter: Szene klein rendern, dann mit Bayer-Raster auf eine feste Palette abbilden.
const PALETTE = [0x05070f, 0x0b1228, 0x131f42, 0x1f3468, 0x34508f, 0x5a7cc0, 0x9db4e0, 0x0a1a1c, 0x14312f, 0x235046, 0x3f7a5c, 0x7fae6c,
  0x1b1e2b, 0x2e3345, 0x4a5168, 0x737b92, 0xa7adbd, 0xd6dae4, 0xffffff, 0x3a0f1c, 0x7a1626, 0xc81f2c, 0xff4a4a, 0xff9a8a,
  0x6b3a14, 0xb8701c, 0xf0b91f, 0xfbe678, 0xfff6c8, 0x6e6a3c, 0xb5ae68, 0x2f62c9,
  0x211534, 0x43264f, 0x7a4272, 0xb56a98, 0xe39ec2, 0xffd3e6, 0x2c5a1e, 0x5c9a34, 0xa4d256, 0x0f2a14, 0x47202c, 0x5e2434, 0x5c4238, 0x8a6048], // Kirschblüten, Bambus, Bremslicht und Feuerschein auf der Strasse
  DUST = [0x2a1210, 0x45201a, 0x642f1c, 0x7e4526, 0xa05c30, 0xc67a40, 0xe09a54, 0xf2bd7c, 0x9a3e18, 0xd2601e, 0xf5882a, 0xb08a64], ALL = [...PALETTE, ...DUST]; // DUST: Sand und Glut, nur im Ödland
export class Pixel {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { t: { value: this.rt.texture }, pal: { value: ALL.map((c) => new THREE.Color(c)) }, n: { value: PALETTE.length } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec3 pal[${ALL.length}];uniform int n;
        float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
        float b4(vec2 a){return b2(a*.5)*.25+b2(a);}
        void main(){vec3 c=clamp(texture2D(t,u).rgb,0.,1.);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.18);
          c+=(b4(gl_FragCoord.xy)-.47)*(.04+.05*max(c.r,max(c.g,c.b)));
          float best=9.;vec3 o=c;for(int i=0;i<${ALL.length};i++){if(i>=n)break;vec3 d=(pal[i]-c)*vec3(.9,1.15,.8);float q=dot(d,d);if(q<best){best=q;o=pal[i];}}
          gl_FragColor=vec4(o,1.);}` });
    this.waste = (on) => { m.uniforms.n.value = on ? ALL.length : PALETTE.length; }; const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; this.scene.add(q);
  }
  render(gl, scene, cam) { gl.setRenderTarget(this.rt); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(this.scene, this.cam); }
}
