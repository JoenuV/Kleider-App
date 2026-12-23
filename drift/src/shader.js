import * as THREE from 'three';
// Ein gemeinsames Licht für die ganze Welt: Mond, Scheinwerferkegel, Rücklichtschein, Nebel.
export const U = {
  uCar: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: new THREE.Vector3(1, 0, 0) },
  uCam: { value: new THREE.Vector3() }, uBrake: { value: 0 }, uFire: { value: 0 }, uOn: { value: 1 }, uWet: { value: 0 }, uT: { value: 0 },
  uFog: { value: new THREE.Color(0x0c1630) },
};
const common = `
uniform vec3 uCar,uF,uR,uCam,uFog; uniform float uBrake,uFire,uOn,uWet,uT; varying vec3 vP;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float sq(float a){return a*a;}
float lamp(vec3 p){vec3 L=p-uCar;float z=dot(L,uF),x=dot(L,uR);float s=1.+max(z,0.)*.27;
 float c=exp(-sq((x-.55-z*.05)/s)*2.2)+exp(-sq((x+.55+z*.05)/s)*2.2);
 return uOn*min(1.25,c)*smoothstep(2.4,8.,z)*exp(-max(z-8.,0.)/24.)*smoothstep(7.,1.5,abs(L.y+z*.055));}
float band(float l){float s=l*4.,f=fract(s);return (floor(s)+smoothstep(.35,.65,f))/4.;}
vec3 lit(vec3 c,vec3 p,float n){float l=band(clamp(lamp(p)+(n-.5)*.14,0.,1.25));
 vec3 L=p-uCar;float z=max(-dot(L,uF),0.),x=dot(L,uR);
 float r=uOn*smoothstep(1.9,2.8,z)*exp(-max(z-2.,0.)/(2.6+uBrake*2.5))*exp(-x*x/(2.+z*.8))*smoothstep(3.,.0,abs(L.y));
 c+=c*vec3(3.4,3.2,1.9)*l+vec3(.34,.32,.15)*l*l;
 return c+vec3(.62,.05,.06)*band(r)*(.6+uBrake*.7)+vec3(1.,.42,.07)*band(r)*uFire*.8;}
vec3 fog(vec3 c,vec3 p){float d=distance(p,uCam);return mix(c,uFog,1.-exp(-pow(d*(uWet>.5?.0082:.0058),1.6)));}
`;
const vs = `attribute vec3 color; varying vec3 vP,vC,vN; varying vec2 vU;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vC=color;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`; // nicht über w: weit weg vom Start wäre das zu ungenau, Scheiben und Blech flackern
const mat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...o.uniforms }, vertexShader: vs, side: o.side ?? THREE.DoubleSide,
  fragmentShader: `precision highp float;${common} varying vec3 vC,vN; varying vec2 vU; ${o.head || ''} void main(){${frag}}` });

// uv.x = quer, uv.y = Strecke in Metern
export const roadMat = () => mat(`
 float d=vU.x,s=vU.y; float n=vn(vec2(d*7.,s*.16)),m=vn(vec2(d*19.,s*.5));
 vec3 c=mix(vec3(.115,.135,.195),vec3(.17,.19,.25),vn(vec2(d*.8,s*.05)));
 c*=mix(1.,.55,smoothstep(.70,.78,n)); c*=mix(1.,.74,smoothstep(.76,.8,m)); c+=.035*smoothstep(.72,.8,vn(vec2(d*11.+40.,s*.2)));
 float w=.012*distance(vP,uCam)*.12+.01, wear=.75+.25*step(.3,vn(vec2(d*30.,s*1.3)));
 float y=smoothstep(.13+w,.13,abs(d)); c=mix(c,vec3(.66,.42,.12)*wear,y);
 float e=smoothstep(.1+w,.1,abs(abs(d)-5.3)); c=mix(c,vec3(.72,.75,.8)*wear,e);
 if(uWet>.5){float pu=smoothstep(.5,.62,vn(vec2(d*.45+9.,s*.09)));
  c=mix(c*.72,vec3(.10,.16,.30),pu*.75);
  vec2 g=vec2(d,s)*1.6;vec2 id=floor(g);float t=fract(uT*1.6+h1(id)*7.);float r=length(fract(g)-.5);
  c+=.16*smoothstep(.05,.0,abs(r-t*.45))*(1.-t);
  c+=vec3(.5,.45,.22)*lamp(vP)*smoothstep(.55,.8,vn(vec2(d*3.,s*.25)))*.7;}
 float L=vC.b-1.; if(L>.5){ // Stadt: Zebrastreifen, Zielfeld, Laternenlicht
  if(vC.g>2.5)c=mix(c,vec3(.74,.76,.8)*wear,step(.5,fract(d*.8))*step(abs(d),5.2));
  else if(vC.g>1.5)c=mix(vec3(.03,.035,.05),vec3(.95,.94,.9),mod(floor(d)+floor(s),2.));
  float q=mod(s,20.)-10.; c+=(c*2.+.03)*vec3(1.,.82,.5)*band(exp(-q*q/34.-sq(abs(d)-4.6)/9.));}
 gl_FragColor=vec4(fog(lit(c,vP,n),vP),1.);`);
// Häuser: helle Farben im Bild leuchten selbst, dunkle bekommen Licht von der Strasse
export const cityMat = (map) => mat(`
 vec4 t=texture2D(tMap,vU); float l=max(t.r,max(t.g,t.b)); vec3 c=t.rgb*vC,o=lit(c,vP,.5);
 gl_FragColor=vec4(mix(fog(o,vP),mix(o,fog(c,vP),.45),smoothstep(.62,.8,l)),1.);`, { uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;' });
export const wallMat = () => mat(`
 float s=vU.y,h=vU.x; float n=vn(vec2(s*.5,h*7.)); vec3 c=mix(vec3(.17,.19,.23),vec3(.27,.29,.33),smoothstep(.2,2.6,h));
 c*=mix(1.,.6,smoothstep(.66,.74,n)); c*=mix(1.,.72,smoothstep(.6,.7,vn(vec2(s*3.,h*.6)))*step(1.2,h));
 float j=abs(fract(s/8.)-.5)*8.; c*=mix(.35,1.,smoothstep(.03,.08,abs(j-4.))); c*=mix(.3,1.,smoothstep(.02,.07,abs(h-2.45)));
 gl_FragColor=vec4(fog(lit(c,vP,n),vP),1.);`);
export const solidMat = () => mat(`
 vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; float l=dot(N,normalize(vec3(-.45,.8,.3)));
 float b=.5+.28*step(-.05,l)+.27*step(.5,l); float n=vn(vP.xz*2.+vP.y*3.);
 gl_FragColor=vec4(fog(lit(vC*b,vP,n),vP),1.);`);
export const groundMat = () => mat(`
 float n=vn(vP.xz*1.7),m=vn(vP.xz*.4); vec3 c=mix(vec3(.02,.05,.055),vec3(.05,.105,.085),m); c*=mix(1.,.4,step(.6,n));
 gl_FragColor=vec4(fog(lit(c,vP,n),vP),1.);`);
export const spriteMat = (map) => mat(`
 vec4 t=texture2D(tMap,vU); if(t.a<.42)discard; gl_FragColor=vec4(fog(lit(t.rgb*vC,vP,.5),vP),1.);`,
 { uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;' });
export const carMat = () => mat(`
 vec3 N=normalize(vN); float l=dot(N,normalize(vec3(-.45,.8,.3))); vec3 V=normalize(uCam-vP);
 float b=.46+.26*step(-.1,l)+.3*step(.45,l); float sh=max(vC.r,max(vC.g,vC.b));
 vec3 c=vC*b*vec3(.93,.96,1.06); float sp=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.35,.8,-.5)))),10.);
 c+=vec3(.34,.38,.5)*step(.42,sp)*(uWet>.5?.75:.42)*(.4+sh*.6); gl_FragColor=vec4(c,1.);`, { side: THREE.FrontSide });
