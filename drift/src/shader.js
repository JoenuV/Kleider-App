import * as THREE from 'three';
// Ein gemeinsames Licht für die ganze Welt: Mond, Scheinwerferkegel, Rücklichtschein, Nebel.
export const U = {
  uCar: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3(0, 0, -1) }, uR: { value: new THREE.Vector3(1, 0, 0) },
  uCam: { value: new THREE.Vector3() }, uBrake: { value: 0 }, uFire: { value: 0 }, uOn: { value: 1 }, uWet: { value: 0 }, uT: { value: 0 }, uBlaze: { value: 0 }, uChar: { value: 0 }, // uBlaze: Feuerschein um das Auto, uChar: verkohlt
  uFace: { value: 0 }, // 1 im Fotomodus: Bilder von Bäumen und Schildern drehen sich zur Kamera
  uDay: { value: 0 }, // 0 Nacht, 1 Tag, dazwischen Abend
  uFog: { value: new THREE.Color(0x0c1630) }, uHaze: { value: 1 }, // uHaze: Dichte des Nebels, im Sandsturm höher
};
const common = `
uniform vec3 uCar,uF,uR,uCam,uFog; uniform float uBrake,uFire,uOn,uWet,uT,uBlaze,uChar,uHaze,uDay; varying vec3 vP;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float sq(float a){return a*a;}
float lamp(vec3 p){vec3 L=p-uCar;float z=dot(L,uF),x=dot(L,uR);float s=1.+max(z,0.)*.27;
 float c=exp(-sq((x-.55-z*.05)/s)*2.2)+exp(-sq((x+.55+z*.05)/s)*2.2);
 return uOn*min(1.25,c)*smoothstep(2.4,8.,z)*exp(-max(z-8.,0.)/24.)*smoothstep(7.,1.5,abs(L.y+z*.055));}
float band(float l){float s=l*4.,f=fract(s);return (floor(s)+smoothstep(.35,.65,f))/4.;}
vec3 litN(vec3 c,vec3 p,float n){float l=band(clamp(lamp(p)+(n-.5)*.14,0.,1.25));
 vec3 L=p-uCar;float z=max(-dot(L,uF),0.),x=dot(L,uR);
 float r=uOn*smoothstep(1.9,2.8,z)*exp(-max(z-2.,0.)/(2.6+uBrake*2.5))*exp(-x*x/(2.+z*.8))*smoothstep(3.,.0,abs(L.y));
 c+=c*vec3(3.4,3.2,1.9)*l+vec3(.34,.32,.15)*l*l;
 if(uBlaze>.01)c+=(c*2.4+.05)*vec3(1.,.5,.14)*band(min(1.25,uBlaze*exp(-dot(L,L)/48.)));
 return c+vec3(.62,.05,.06)*band(r)*(.6+uBrake*.7)+vec3(1.,.42,.07)*band(r)*uFire*.8;}
// Am Tag: die dunkel gemalten Farben im Sonnenlicht, Grün wärmer, zu Helles wird weiss
vec3 sunny(vec3 c){float g=clamp((c.g-max(c.r,c.b)*1.05)/max(c.g,.02)*5.,0.,1.);vec3 x=c*mix(vec3(2.4,2.3,2.15),vec3(2.9,2.65,1.4),g);float m=max(x.r,max(x.g,x.b));x/=max(1.,m);return mix(x,vec3(1.),clamp((m-1.7)*.16,0.,.55))*(1.-.2*uWet);}
// Schatten des eigenen Autos und Schein von Bremslicht und Feuer am Tag
vec3 sunlit(vec3 c,vec3 p){vec3 L=p-uCar;vec2 q=L.xz-vec2(.34,-.24);float z=dot(q,uF.xz),x=dot(q,uR.xz),e=max(abs(x)-.92,abs(z)-2.);c*=1.-.58*smoothstep(.16,-.02,e)*step(L.y,.25)*smoothstep(7.,0.,-L.y);
 float b=max(-dot(L,uF),0.);c+=vec3(.5,.03,.03)*uBrake*smoothstep(1.9,2.8,b)*exp(-max(b-2.,0.)/3.)*exp(-dot(L.xz,uR.xz)*dot(L.xz,uR.xz)/3.)*smoothstep(1.,0.,abs(L.y))*.5;
 if(uBlaze>.01)c+=vec3(1.,.5,.14)*.35*min(1.25,uBlaze*exp(-dot(L,L)/48.));return c*mix(vec3(1.),vec3(1.1,.8,.68),4.*uDay*(1.-uDay));} // am Abend golden
vec3 lit(vec3 c,vec3 p,float n){if(uDay<.002)return litN(c,p,n);vec3 d=sunlit(sunny(c),p);return uDay>.998?d:mix(litN(c,p,n),d,uDay);}
vec3 raw(vec3 c,vec3 p){if(uDay>.998)return sunlit(c*(1.-.16*uWet),p);return mix(litN(c*vec3(.31,.38,.56),p,.5),sunlit(c,p),uDay);} // für hell gemalte Tagesbilder
vec3 fog(vec3 c,vec3 p){float d=distance(p,uCam);return mix(c,uFog,1.-exp(-pow(d*mix(.0058,.0082,uWet)*uHaze,1.6)));}
`;
const vs = `attribute vec3 color; attribute vec2 side; uniform float uFace; uniform vec3 uCam; varying vec3 vP,vC,vN; varying vec2 vU;
void main(){vec3 p=position;float l=length(side);if(uFace>.5&&l>.01){vec2 c=p.xz-side,d=c-uCam.xz;float e=max(.01,length(d));d/=e;vec2 r=vec2(-d.y,d.x);p.xz=c+r*l*(dot(r,side)<0.?-1.:1.);if(e<2.4)p.y-=99.;}
 vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vC=color;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`; // nicht über w: weit weg vom Start wäre das zu ungenau, Scheiben und Blech flackern
const mat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...o.uniforms }, vertexShader: vs, side: o.side ?? THREE.DoubleSide,
  fragmentShader: `precision highp float;${common} varying vec3 vC,vN; varying vec2 vU; ${o.head || ''} void main(){${frag}}` });

// uv.x = quer, uv.y = Strecke in Metern
export const roadMat = () => mat(`
 float d=vU.x,s=vU.y; float n=vn(vec2(d*7.,s*.16)),m=vn(vec2(d*19.,s*.5));
 vec3 c=mix(mix(vec3(.115,.135,.195),vec3(.17,.19,.25),vn(vec2(d*.8,s*.05))),mix(vec3(.17,.185,.225),vec3(.205,.22,.262),vn(vec2(d*.8,s*.05))),uDay);
 c*=mix(1.,.55,smoothstep(.70,.78,n)); c*=mix(1.,.74,smoothstep(.76,.8,m)); c+=.035*smoothstep(.72,.8,vn(vec2(d*11.+40.,s*.2)));
 float w=.012*distance(vP,uCam)*.12+.01, wear=.75+.25*step(.3,vn(vec2(d*30.,s*1.3)));
 float y=smoothstep(.13+w,.13,abs(d)); c=mix(c,vec3(.66,.42,.12)*wear,y);
 float e=smoothstep(.1+w,.1,abs(abs(d)-5.3)); c=mix(c,vec3(.72,.75,.8)*wear,e);
 if(uWet>.01){vec3 dry=c;float pu=smoothstep(.5,.62,vn(vec2(d*.45+9.,s*.09)));
  c=mix(c*.72,mix(vec3(.10,.16,.30),vec3(.17,.22,.29),uDay),pu*.75);
  vec2 g=vec2(d,s)*1.6;vec2 id=floor(g);float t=fract(uT*1.6+h1(id)*7.);float r=length(fract(g)-.5);
  c+=.16*smoothstep(.05,.0,abs(r-t*.45))*(1.-t);
  c+=vec3(.5,.45,.22)*lamp(vP)*smoothstep(.55,.8,vn(vec2(d*3.,s*.25)))*.7;c=mix(dry,c,uWet);}
 float L=vC.b-1.; if(L>.5){ // Stadt: Zebrastreifen, Zielfeld, Laternenlicht
  if(vC.g>2.5)c=mix(c,vec3(.74,.76,.8)*wear,step(.5,fract(d*.8))*step(abs(d),5.2));
  else if(vC.g>1.5)c=mix(vec3(.03,.035,.05),vec3(.95,.94,.9),mod(floor(d)+floor(s),2.));
  float q=mod(s,20.)-10.; c+=(1.-uDay)*(c*2.+.03)*vec3(1.,.82,.5)*band(exp(-q*q/34.-sq(abs(d)-4.6)/9.));}
 if(uDay>.01){float t=smoothstep(.5,.56,vn(vec2(d*.42+3.,s*.13)))*smoothstep(1.5,5.,abs(d)-vn(vec2(s*.06,4.))*2.);c*=1.-.26*t*uDay*(1.-uWet);} // Schatten der Bäume
 if(vC.r>1.5){ // Kirschblüten auf der Strasse, am Rand dichter
  float D=distance(vP,uCam),dn=mix(.08,.75,smoothstep(2.,5.9,abs(d)))*(.35+.9*vn(vec2(d*.7,s*.22))); vec2 g=vec2(d,s)*4.6,id=floor(g),f=fract(g)-.5-(vec2(h1(id+7.),h1(id+3.))-.5)*.5; float a=h1(id)*6.3;
  f=vec2(f.x*cos(a)-f.y*sin(a),f.x*sin(a)+f.y*cos(a)); float k=step(h1(id+1.),dn)*smoothstep(.3,.22,length(f*vec2(1.,1.7))); c=mix(c,vec3(.8,.5,.64)*(.75+.4*h1(id+5.)),mix(k,dn*.32,smoothstep(14.,40.,D)));}
 if(vC.r<.99){ // Ödland: Risse, vom Rand her verwehter Sand
  float k=1.-vC.r,cr=abs(vn(vec2(d*1.1,s*.35))*2.-1.),sm=smoothstep(.34,.72,vn(vec2(d*.32+s*.05,s*.11))*.62+smoothstep(1.5,5.8,abs(d))*.62),rp=.86+.14*step(.5,fract(s*1.3+vn(vec2(d,s)*.7)*2.));
  c=mix(c,c*vec3(1.35,1.05,.82),k); c*=1.-.6*k*smoothstep(.07,.03,cr); c=mix(c,vec3(.36,.215,.115)*rp,sm*k*.94);}
 gl_FragColor=vec4(fog(lit(c,vP,n),vP),1.);`);
// Wüstensand mit Windrippen; Sonnenseite und Schatten nach der Neigung
export const sandMat = () => mat(`
 vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; if(N.y<0.)N=-N; float m=vn(vP.xz*.09),D=distance(vP,uCam),w=vn(vP.xz*.3)*5.,rp=step(.55,fract(dot(vP.xz,vec2(.42,.9))*.55+w*.22)),n=vn(vP.xz*2.3);
 vec3 c=mix(vec3(.33,.185,.1),vec3(.43,.255,.135),m)*vC; c*=mix(1.,.84,rp*smoothstep(70.,20.,D)); c*=mix(.74,1.12,step(.86,dot(N,normalize(vec3(-.3,.93,.2))))); c*=1.-.3*step(.83,n)*smoothstep(40.,10.,D);
 gl_FragColor=vec4(fog(lit(c,vP,n)*.72+c*.34,vP),1.);`);
// Rostige Autos im Ödland: die Farbe des Modells schimmert nur noch durch
export const rustMat = () => new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec3 color;varying vec3 vP,vC,vN,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;vC=color;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `precision highp float;${common} varying vec3 vC,vN,vL;void main(){vec3 N=normalize(vN);float l=dot(N,normalize(vec3(-.45,.8,.3))),b=.46+.26*step(-.1,l)+.3*step(.45,l),g=dot(vC,vec3(.3,.59,.11)),n=vn(vL.zy*vec2(2.1,3.4)+vL.x*2.),m=vn(vL.zy*8.+vL.x*5.);
  vec3 c=mix(vec3(g),vC,.45)*.62; c=mix(c,mix(vec3(.45,.21,.1),vec3(.29,.13,.08),step(.5,m)),step(.4,n+m*.18-vL.y*.12)*step(.07,g)); gl_FragColor=vec4(fog(c*b*1.1,vP),1.);}` });
// Reisfeld: Wasser spiegelt Himmel und Mond, dazwischen Dämme; uv = quer, Strecke in Metern
export const riceMat = () => mat(`
 float a=abs(vU.x)-7.4,s=vU.y; vec3 V=vP-uCam; float D=length(V),fr=pow(1.-abs(V.y)/D,2.5),n=vn(vec2(vU.x*1.3,s*1.3+uT*.5)),m=vn(vec2(vU.x*.35+uT*.12,s*.35));
 vec3 c=mix(vec3(.03,.07,.16),vec3(.27,.42,.74),fr*(.72+.28*step(.45,m))); c+=vec3(.10,.14,.2)*step(.74,n)*smoothstep(50.,10.,D);
 float q=max(dot(normalize(V.xz),vec2(.441,-.897)),0.); c+=vec3(.95,.92,.72)*exp(-(1.-q)*2600.)*step(.42,vn(vec2(vU.x*2.,s*2.+uT)))*.9;
 float row=abs(fract(a/1.15)-.5),col=abs(fract(s*2.5)-.5),g=smoothstep(.24,.12,row)*smoothstep(.42,.2,col); c=mix(c,vec3(.17,.27,.10),mix(g,.3,smoothstep(14.,34.,D))*(h1(floor(vec2((a-5.4)/12.,(s+15.)/30.)))<.5?.18:.95)*step(5.4,a));
 vec2 st=floor(vec2(vU.x,s)*1.4); c+=vec3(.8,.85,1.)*step(.988,h1(st))*step(.35,sin(uT*2.+h1(st+4.)*40.))*smoothstep(.3,.1,length(fract(vec2(vU.x,s)*1.4)-.5))*smoothstep(45.,20.,D);
 float w=.02+D*.004,dk=min(abs(mod(s+15.,30.)-15.),abs(mod(a+.6,12.)-.6)); dk=smoothstep(.55+w,.5,dk); c=mix(c,mix(vec3(.035,.075,.05),vec3(.08,.14,.08),n),dk);
 vec3 o=lit(c,vP,n);
 if(uDay>.002){vec3 w=mix(vec3(.24,.52,.60),vec3(.72,.92,1.),fr*(.75+.25*step(.45,m)))+vec3(.22)*step(.74,n)*smoothstep(50.,10.,D)+vec3(1.,.97,.8)*exp(-(1.-q)*500.)*step(.42,vn(vec2(vU.x*2.,s*2.+uT)))*.7;
  w=mix(w,mix(vec3(.36,.66,.16),vec3(.62,.86,.28),n),mix(g,.45,smoothstep(14.,34.,D))*(h1(floor(vec2((a-5.4)/12.,(s+15.)/30.)))<.5?.35:.95)*step(5.4,a)); w=mix(w,mix(vec3(.34,.50,.16),vec3(.55,.68,.24),n),dk); o=mix(o,w*(1.-.18*uWet),uDay);}
 gl_FragColor=vec4(fog(o,vP),1.);`);
// Bambuszaun: senkrechte Rohre, drei Querstangen; uv = Höhe, Strecke
export const fenceMat = () => mat(`
 float h=vU.x,s=vU.y,D=distance(vP,uCam),k=floor(s*8.),q=fract(s*8.)-.5,f=smoothstep(34.,9.,D); vec3 c=mix(vec3(.30,.34,.15),vec3(.44,.40,.21),h1(vec2(k,3.)));
 c*=mix(.62,.25+.85*sqrt(max(0.,1.-4.*q*q)),f); float o=fract(h*1.3+h1(vec2(k,9.))); c*=1.-.5*f*smoothstep(.05,.02,abs(o-.5));
 float b=min(min(abs(h-.28),abs(h-.82)),abs(h-1.3)); c=mix(c,vec3(.03,.035,.03),smoothstep(.085,.075,b)); c=mix(c,vec3(.55,.50,.27)*(.8+.3*step(.0,q)),smoothstep(.058,.05,b));
 c*=mix(.3,1.,smoothstep(.0,.03,1.5-h)); gl_FragColor=vec4(fog(lit(c,vP,.5),vP),1.);`);
// Häuser: helle Farben im Bild leuchten selbst, dunkle bekommen Licht von der Strasse
export const cityMat = (map, pale = 0) => mat(`
 vec4 t=texture2D(tMap,vU); float l=max(t.r,max(t.g,t.b)); vec3 c=t.rgb*vC,o=lit(c,vP,.5),e=mix(fog(o,vP),mix(o,fog(c,vP),.45),smoothstep(.62,.8,l));
 if(uDay>.002){float w=step(.93,t.r)*step(.74,t.g)*step(.16,t.g-t.b)*step(.42,t.b),y=step(.5,fract((vP.x+vP.z)*.22+vP.y*.3)); // am Tag spiegeln die Fenster den Himmel
  vec3 d=mix(mix(sunny(c),min(vec3(1.),sunny(c)*1.25+vec3(.17,.165,.15)*smoothstep(.03,.12,l)),uPale),min(c,1.),smoothstep(.62,.8,l)); // die dunkle Stadt wird am Tag heller
  d=mix(d,mix(vec3(.38,.64,.80),vec3(.72,.90,.98),y),w); e=mix(e,fog(d,vP),uDay);}
 gl_FragColor=vec4(e,1.);`, { uniforms: { tMap: { value: map }, uPale: { value: pale } }, head: 'uniform sampler2D tMap;uniform float uPale;' });
// Zerstörte Stadt: dieselben Fassaden, aber russig, die meisten Fenster schwarz, in einzelnen brennt es
export const ruinMat = (map) => mat(`
 vec4 t=texture2D(tMap,vU); float l=max(t.r,max(t.g,t.b)),w=smoothstep(.5,.62,l),y=vU.y*80.; vec2 q=vec2(floor(vU.x*48.),floor(y/3.2)); float h=h1(q+floor(vC.g*97.)*3.1),n=vn(vec2(vP.x+vP.z,y)*.35),m=vn(vec2(vP.x-vP.z,y)*1.7);
 vec3 c=mix(vec3(dot(t.rgb,vec3(.33))),t.rgb,.35)*vC*1.25; c*=mix(1.,.45,smoothstep(.45,.75,n+m*.2)); c=mix(c,vec3(.36,.2,.12),.35*step(.62,m)); vec3 o=lit(mix(c,vec3(.035,.022,.03),w),vP,m);
 float g=step(.86,h)*w; vec3 f=mix(vec3(1.,.36,.06),vec3(1.,.72,.22),step(.5,vn(vec2(vU.x*300.,y*1.3-uT*2.5))))*(.8+.2*sin(uT*9.+h*40.));
 gl_FragColor=vec4(mix(fog(o,vP),mix(f,fog(f,vP),.5),g),1.);`, { uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;' });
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
 float n=vn(vP.xz*1.7),m=vn(vP.xz*.4); vec3 c=mix(vec3(.02,.05,.055),vec3(.05,.105,.085),m)*vC; c*=mix(1.,.4,step(.6,n));
 vec3 o=lit(c,vP,n); if(uDay>.002){vec3 g=mix(vec3(.30,.56,.15),vec3(.54,.78,.24),m);o=mix(o,sunlit(g*mix(1.,.84,step(.6,n))*(1.-.18*uWet),vP),uDay);}
 gl_FragColor=vec4(fog(o,vP),1.);`);
export const spriteMat = (map) => mat(`
 vec4 t=texture2D(tMap,vU); if(t.a<.42)discard; vec3 c=t.rgb*vC; c*=mix(vec3(1.),vec3(1.5,1.4,.85),uDay*step(t.r,t.g)*step(t.b*.9,t.g)*(1.-smoothstep(.28,.6,t.g))); gl_FragColor=vec4(fog(lit(c,vP,.5),vP),1.);`, // am Tag ist das Laub frischer

 { uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;' });
// Weites Land unter dem Horizont am Tag: Felder, Hecken und Wäldchen, verschwindet im Dunst. Nachts unsichtbar, dort liegen die Lichter der Stadt
export const landMat = () => Object.assign(mat(`
 vec2 q=vP.xz*mat2(.94,-.34,.34,.94),g=q/vec2(34.,22.); g.x+=h1(vec2(floor(g.y),3.))*.8; vec2 i=floor(g),f=fract(g); float D=distance(vP,uCam),h=h1(i),w=vn(q*.021+7.),e=min(min(f.x,1.-f.x)*34.,min(f.y,1.-f.y)*22.);
 vec3 c=h<.3?vec3(.50,.76,.26):h<.55?vec3(.40,.66,.22):h<.75?vec3(.62,.80,.30):h<.9?vec3(.80,.80,.38):vec3(.45,.74,.70); c*=1.-.1*step(.5,fract(q.x*.35+h*7.))*smoothstep(140.,50.,D); c=mix(c,vec3(.24,.46,.18),smoothstep(1.6,1.1,e)*.8);
 c=mix(c,mix(vec3(.17,.38,.17),vec3(.26,.50,.20),step(.5,vn(q*.22))),smoothstep(.60,.64,w+.05*vn(q*.3))); gl_FragColor=vec4(fog(c*(1.-.18*uWet)*mix(vec3(1.),vec3(1.1,.8,.68),4.*uDay*(1.-uDay)),vP),smoothstep(.02,.4,uDay));`), { transparent: true, depthWrite: false });
// Strand: Bilder in Tageslichtfarben
// vC um 2: Haus oder Laterne, das Glas leuchtet nachts warm; um 3: Leuchtreklame und Riesenrad, nachts bunt
export const aeroMat = (map) => mat(` vec4 t=texture2D(tMap,vU); if(t.a<.42)discard; float k=step(1.5,vC.r),n=step(2.5,vC.r); vec3 a=t.rgb*(vC-k-n),c=raw(a,vP);
 if(uDay<.998){float w=k*(1.-n)*smoothstep(.72,.82,t.b)*smoothstep(.45,.55,t.g)*smoothstep(.12,.2,t.b-t.r);c=mix(c,mix(mix(vec3(1.,.74,.36),vec3(1.,.93,.70),smoothstep(.3,.8,t.r)),a*.9,n),max(w,n)*.92*(1.-uDay));}
 gl_FragColor=vec4(fog(c,vP),1.);`, { uniforms: { tMap: { value: map } }, head: 'uniform sampler2D tMap;' });
// Sand mit Rippen, gegen das Wasser hin nass (vC.r)
export const beachMat = () => mat(`
 float n=vn(vP.xz*2.6),m=vn(vP.xz*.35),D=distance(vP,uCam),r=step(.62,fract(dot(vP.xz,vec2(.5,.86))*1.1+vn(vP.xz*.5)*2.2)); vec3 c=mix(vec3(.93,.82,.58),vec3(1.,.93,.72),m); c*=1.-.09*r*smoothstep(45.,12.,D); c*=1.-.12*step(.8,n)*smoothstep(30.,8.,D);
 c=mix(c,vec3(.70,.60,.42),smoothstep(.25,.8,vC.r+(m-.5)*.25)); gl_FragColor=vec4(fog(raw(c,vP),vP),1.);`);
// Meer: nur nach Ort in der Welt gemalt, so passen überlappende Flächen nahtlos zusammen
const water = `vec3 sea(vec3 P,float D){vec3 V=P-uCam;float a=vn(P.xz*.16+uT*vec2(.10,.16)),b=vn(P.xz*.55-uT*vec2(.22,.12)),k=abs(vn(P.xz*.42+uT*.13)-.5);
 vec3 d=mix(vec3(.10,.74,.78),vec3(.05,.47,.82),smoothstep(24.,170.,D)); d=mix(d,d*1.14+.03,step(.55,a)); d+=vec3(.20,.22,.18)*smoothstep(.035,.01,k)*smoothstep(75.,18.,D); d+=vec3(.55)*step(.86,b)*smoothstep(130.,50.,D);
 float q=max(dot(normalize(V.xz),vec2(.441,-.897)),0.); d+=vec3(1.,.96,.8)*exp(-(1.-q)*60.)*step(.6,vn(P.xz*vec2(.9)+uT*.7))*.55;
 vec3 e=vec3(.03,.10,.21)+vec3(.05,.09,.14)*step(.6,a)+vec3(.10,.16,.24)*smoothstep(.035,.01,k)*smoothstep(60.,12.,D)+(vec3(.7,.42,.22)*4.*uDay*(1.-uDay)+vec3(.62,.74,.92)*(1.-uDay))*exp(-(1.-q)*70.)*step(.5,b)*.75; return mix(e,d*(1.-.2*uWet),uDay);}`;
export const seaMat = () => mat(` gl_FragColor=vec4(fog(sea(vP,distance(vP,uCam)),vP),1.);`, { head: water });
// Ufer: uv.x = Meter ab der Wasserlinie, Wellen laufen aus und lassen Schaum zurück
export const shoreMat = () => mat(`
 float x=vU.x,s=vU.y,D=distance(vP,uCam),j=vn(vec2(s*.11,x*.05))*3.,w=sin(uT*.55+vn(vec2(s*.02,1.))*5.)*1.3; vec3 c=sea(vP,D);
 float f=0.; for(int i=0;i<4;i++){float o=float(i)*4.2+w*(1.-float(i)*.2)+j+1.2,g=vn(vec2(s*.7+float(i)*9.,x*.9-uT*.3));f=max(f,smoothstep(1.,.45,abs(x-o)*(1.6+float(i)*.7)+g*.7));} 
 vec3 p=mix(vec3(.62,.93,.86),vec3(.30,.85,.83),smoothstep(0.,9.,x)); c=mix(mix(p*mix(vec3(.12,.16,.26),vec3(1.),uDay),c,smoothstep(3.,20.,x)),mix(vec3(.3,.34,.42),vec3(1.),uDay),f*smoothstep(24.,12.,x));
 gl_FragColor=vec4(fog(c,vP),1.);`, { head: water });
// lack = 1: glänzender schwarzer Lack, spiegelt Lichterband am Horizont, Himmel und Kanten
export const carMat = (lack = 0) => mat(`
 vec3 N=normalize(vN); float l=dot(N,normalize(vec3(-.45,.8,.3))); vec3 V=normalize(uCam-vP);
 float b=.46+.26*step(-.1,l)+.3*step(.45,l); float sh=max(vC.r,max(vC.g,vC.b));
 vec3 c=vC*b*vec3(.93,.96,1.06); float sp=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.35,.8,-.5)))),10.);
 c+=vec3(.34,.38,.5)*step(.42,sp)*mix(.42,.75,uWet)*(.4+sh*.6);
 if(uLack>.5){vec3 R=reflect(-V,N); float w=.02*sin(vP.x*3.+vP.z*2.2); c+=vec3(.03,.034,.05)*step(.5,R.y)+vec3(.25,.27,.33)*step(.05+w,R.y)*step(R.y,.17+w)+vec3(.15,.16,.2)*step(.215+w,R.y)*step(R.y,.245+w)+vec3(.09,.1,.13)*step(.8,1.-max(0.,dot(N,V)));}
 if(uDay>.002){float k=.64+.27*step(-.1,l)+.25*step(.45,l),f=1.-max(0.,dot(N,V));vec3 d=min(vC,1.)*k*vec3(1.13,1.1,1.05)+vec3(.95,.98,1.)*step(.5,sp)*.5*(.35+sh*.65)+vec3(.10,.17,.22)*step(.62,f)*step(0.,N.y+.2);if(uLack>.5)d+=c*.9;c=mix(c,d*(1.-.14*uWet),uDay);}
 if(uChar>.01)c=mix(c,vec3(.05,.05,.065)*(.5+b)+vec3(.4,.14,.03)*uBlaze*(1.-b)*.5,uChar*.95*smoothstep(3.1,2.3,distance(vP.xz,uCar.xz))); gl_FragColor=vec4(c,1.);`, { side: THREE.FrontSide, head: 'uniform float uLack;', uniforms: { uLack: { value: lack } } });
// Ausgebrannt: schwarz mit etwas Glut, die Form bleibt lesbar
export const wreckMat = () => mat(`
 vec3 N=normalize(vN); float l=dot(N,normalize(vec3(-.45,.8,.3))); float b=.5+.3*step(-.1,l)+.45*step(.45,l);
 vec3 c=vec3(.075,.075,.095)*b; c+=vec3(.55,.17,.03)*step(.72,vn(vP.xz*2.3+vP.y*3.+uT*.7))*.6; gl_FragColor=vec4(fog(c,vP),1.);`, { side: THREE.FrontSide });
