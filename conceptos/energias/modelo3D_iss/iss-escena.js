/* Escena 3D: geometría, pivotes articulados, Tierra, luces y vistas. Metros; X babor, -Y proa, +Z cenit. */
window.ISS=(function(){
const D=window.ISS_DATOS,V=THREE.Vector3,M4=THREE.Matrix4;
const lienzo=document.getElementById('lienzo');
const render=new THREE.WebGLRenderer({canvas:lienzo,antialias:true,powerPreference:'high-performance'});
render.outputEncoding=THREE.sRGBEncoding;render.toneMapping=THREE.ACESFilmicToneMapping;render.toneMappingExposure=.92;
render.shadowMap.enabled=true;render.shadowMap.type=THREE.PCFSoftShadowMap;render.shadowMap.autoUpdate=false;
const tactil=matchMedia('(pointer:coarse)').matches;
render.localClippingEnabled=true;
const escena=new THREE.Scene();escena.background=new THREE.Color('#03050a');
const cam=new THREE.PerspectiveCamera(42,1,.08,9000);cam.up.set(0,0,1);cam.position.set(75,-120,50);
const control=new THREE.OrbitControls(cam,lienzo);control.enableDamping=true;control.minDistance=.5;control.maxDistance=420;
const sol=new THREE.DirectionalLight('#fff4e2',3.7);sol.castShadow=true;sol.shadow.mapSize.setScalar(tactil?2048:4096);
Object.assign(sol.shadow.camera,{left:-68,right:68,top:68,bottom:-68,near:20,far:290});sol.shadow.bias=-.0004;sol.shadow.normalBias=.05;
const cielo=new THREE.HemisphereLight('#26303c','#5f8fc4',.5); // de abajo llega la luz que refleja la Tierra
const linterna=new THREE.PointLight('#fff4e0',0,30,1.2);cam.add(linterna);escena.add(sol,sol.target,cielo,cam);
const sombras=()=>{render.shadowMap.needsUpdate=true};

// --- reflejos: un entorno simple con espacio negro, Tierra azul abajo y el brillo del Sol
const pmrem=new THREE.PMREMGenerator(render),entorno=new THREE.Scene();
entorno.add(new THREE.Mesh(new THREE.SphereGeometry(50,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);float h=n.z+.34;
  vec3 c=mix(vec3(.30,.46,.72),vec3(.62,.80,1.),exp(-abs(h)*9.));c=mix(c,vec3(.018,.022,.032),smoothstep(-.03,.05,h));
  c+=vec3(1.1,1.05,.95)*smoothstep(.72,.98,dot(n,normalize(vec3(.6,-.5,.62))))+vec3(.35,.38,.42)*smoothstep(.6,.95,dot(n,normalize(vec3(-.7,.2,.68))));gl_FragColor=vec4(c,1.);}`})));
escena.environment=pmrem.fromScene(entorno,.03).texture;

// --- geometría
const bin=(s,T)=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return new T(u.buffer)};
// cada superficie se reconoce por su color: [rugosidad, metal]
function superficie(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?(mx-mn)/mx:0;
  if(mx<110&&b>r&&sat>.4)return[.24,.62];      // celdas solares: vidrio oscuro
  if(sat>.38&&r>g&&g>b&&r>150)return[.32,.95]; // láminas doradas y cobre
  if(mx<225&&mx>125&&b>=r&&sat<.12)return[.40,.72]; // aluminio
  return[.58,.04]}                             // pintura y mantas blancas
const geos=D.geo.map(g=>{
  const q=bin(g.p,Uint16Array),p=new Float32Array(q.length);
  for(let i=0;i<q.length;i++){const k=i%3;p[i]=g.lo[k]+q[i]/65535*(g.hi[k]-g.lo[k])}
  const c=bin(g.c,Uint8Array),pbr=new Float32Array(c.length/3*2),col=new Float32Array(c.length),t=new THREE.Color();
  for(let i=0;i<c.length;i+=3){t.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255).convertSRGBToLinear();col[i]=t.r;col[i+1]=t.g;col[i+2]=t.b;const s=superficie(c[i],c[i+1],c[i+2]);pbr[i/3*2]=s[0];pbr[i/3*2+1]=s[1]}
  const b=new THREE.BufferGeometry();
  b.setAttribute('position',new THREE.BufferAttribute(p,3));
  b.setAttribute('normal',new THREE.BufferAttribute(bin(g.n,Int16Array),3,true));
  b.setAttribute('color',new THREE.BufferAttribute(col,3));
  b.setAttribute('pbr',new THREE.BufferAttribute(pbr,2));
  b.setIndex(new THREE.BufferAttribute(bin(g.i,g.w?Uint32Array:Uint16Array),1));
  b.computeBoundingSphere();b.computeBoundingBox();return b});
D.geo=null;

// --- pivotes: cada articulación gira sobre su eje real y arrastra lo que cuelga de ella
const raiz=new THREE.Group();escena.add(raiz);
const juntas={};
D.juntas.forEach(j=>{const g=new THREE.Group();g.name=j.n;juntas[j.n]={...j,g,eje:new V(...j.a).normalize(),valor:j.q}});
Object.values(juntas).forEach(j=>{const p=j.p&&juntas[j.p];j.g.position.set(...j.o);if(p)j.g.position.sub(new V(...p.o));(p?p.g:raiz).add(j.g)});
function girar(n,grados){const j=juntas[n];j.valor=grados;j.g.quaternion.setFromAxisAngle(j.eje,(grados-j.q)*Math.PI/180);sombras()}

const SEG={'Estados Unidos':'#4c8dff','Rusia':'#e5484d','Europa':'#3fb56b','Japón':'#a970ff','Canadá':'#ff9f2e'};
const cuerpos={},lista=[];
D.cuerpos.forEach(c=>{
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{ // rugosidad y metal por vértice, más una leve variación de tono para que no parezca plástico
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 pbr;varying vec2 vPbr;varying vec3 vLoc;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPbr=pbr;vLoc=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     varying vec2 vPbr;varying vec3 vLoc;
     float hh(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
     float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
     .replace('#include <color_fragment>','#include <color_fragment>\nfloat vv=nn(vLoc*1.7+7.)*.6+nn(vLoc*7.+3.)*.4;diffuseColor.rgb*=.90+.14*vv;')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*vPbr.x*(.82+.36*vv),.05,1.);')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vPbr.y;')};
  mat.customProgramCacheKey=()=>'iss';
  const m=new THREE.Mesh(geos[c.g],mat);m.matrixAutoUpdate=false;m.castShadow=m.receiveShadow=true;m.name=c.id;
  const reposo=new M4().fromArray(c.m),o=c.j?new V(...juntas[c.j].o):new V();
  const b={...c,malla:m,mat,reposo,desde:new M4().makeTranslation(-o.x,-o.y,-o.z),centro:geos[c.g].boundingSphere.center.clone().applyMatrix4(reposo),interior:/_interior$|^suit_/.test(c.id),oculto:false,mover:new M4()};
  m.userData.id=c.id;(c.j?juntas[c.j].g:raiz).add(m);cuerpos[c.id]=b;lista.push(b)});
const casco=id=>id.startsWith('suit_')?'quest':({kibo_interior:'kibo_pm'})[id]||id.replace(/_interior$/,'');
lista.forEach(b=>{if(b.interior)b.centro=cuerpos[casco(b.id)].centro.clone()});

// --- estado visual
const estado={modo:'realista',opacidad:1,explosion:0,corte:null,corteEn:0,etapa:38};
const plano=new THREE.Plane(new V(1,0,0),0);
const bordes=new Map();
function borde(b){ // líneas de arista, calculadas una vez por forma
  let g=bordes.get(b.g);if(!g){g=new THREE.EdgesGeometry(geos[b.g],28);bordes.set(b.g,g)}
  if(!b.linea){b.linea=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#33424c',transparent:true,opacity:.75,depthWrite:false}));b.linea.raycast=()=>{};b.malla.add(b.linea)}
  return b.linea}
function pintar(){
  const x=estado.modo==='rayosx',e=estado.modo==='esquema',c=estado.modo==='cad';
  const cortes=estado.corte?[plano]:[];
  lista.forEach(b=>{const m=b.mat,a=x?.13:estado.opacidad;
    m.vertexColors=!(x||e||c);m.color.set(x?'#7fdcff':e?SEG[b.a]:c?'#4d6f86':'#ffffff').convertSRGBToLinear();
    m.metalness=e||c?0:1;m.roughness=e||c?1.3:1;b.malla.castShadow=a>=1;
    m.transparent=a<1;m.opacity=a;m.depthWrite=a>=1;m.blending=x?THREE.AdditiveBlending:THREE.NormalBlending;
    m.clippingPlanes=cortes;m.needsUpdate=true;
    if(c||x||a>=1){const l=borde(b);l.visible=true;l.material.color.set(x?'#5fd0ff':c?'#e6f5ff':'#0b1218');l.userData.fijo=c||x;l.material.opacity=x?.28:c?.75:.3;l.material.clippingPlanes=cortes}else if(b.linea)b.linea.visible=false});
  escena.background.set(c?'#0d1c28':'#03050a');fondo.visible=!c&&!x;sombras()}
function colocar(){
  const k=estado.explosion;
  lista.forEach(b=>{const e=new M4().makeTranslation(b.centro.x*k*.55,b.centro.y*k*.9,(b.centro.z)*k*1.5);
    b.malla.matrix.copy(b.desde).multiply(e).multiply(b.mover).multiply(b.reposo);b.malla.matrixWorldNeedsUpdate=true;
    b.malla.visible=!b.oculto&&b.e<=estado.etapa});sombras()}

// --- fondo: va siempre centrado en la cámara, como corresponde a algo tan lejano; la Tierra respeta la proporción real 6371 / 6791 km
const fondo=new THREE.Group();escena.add(fondo);
const RT=3185.5,DT=3395.5,uni={sol:{value:new V(0,0,1)},dia:{value:null},noche:{value:null},nubes:{value:null},lista:{value:0},giro:{value:new THREE.Matrix3()}};
const RUIDO=`float h(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
 float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fb(vec3 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(q);q=q*2.07+3.1;a*=.5;}return s;}`;
const lejos='gl_Position.z=gl_Position.w*.999999;';
const capa=(geo,orden,o)=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uni,...o}));m.renderOrder=orden;m.frustumCulled=false;fondo.add(m);return m};
// Vía Láctea tenue
capa(new THREE.SphereGeometry(5000,48,32),-9,{side:THREE.BackSide,vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${lejos}}`,
 fragmentShader:`varying vec3 d;${RUIDO}void main(){vec3 p=normalize(d);float b=dot(p,normalize(vec3(.45,.38,.81)))+.10*(fb(p*3.)-.5);float k=exp(-b*b*26.);
  float g=k*(.35+.9*fb(p*7.+2.))*(1.-.75*smoothstep(.48,.72,fb(p*11.+9.))*exp(-b*b*160.));
  gl_FragColor=vec4(vec3(.0016,.0022,.0042)+mix(vec3(.020,.026,.046),vec3(.050,.042,.038),k*.7)*g,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
 }`});
{const N=5200,p=[],c=[],s=[],t=new THREE.Color(),plano0=new V(.45,.38,.81).normalize();
 for(let i=0;i<N;i++){const v=new V().randomDirection();if(i%2){v.addScaledVector(plano0,-v.dot(plano0)*(.75+.25*Math.random())).normalize()}
  p.push(v.x*4800,v.y*4800,v.z*4800);const b=Math.pow(Math.random(),7);t.setHSL(Math.random()<.72?.60:.09,.25+.35*Math.random(),.82);const k=.16+1.5*b;c.push(t.r*k,t.g*k,t.b*k);s.push(1.1+2.1*b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('c',new THREE.Float32BufferAttribute(c,3));g.setAttribute('s',new THREE.Float32BufferAttribute(s,1));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{px:{value:Math.min(devicePixelRatio,2)}},
  vertexShader:`attribute vec3 c;attribute float s;uniform float px;varying vec3 k;void main(){k=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${lejos}gl_PointSize=s*px;}`,
  fragmentShader:'varying vec3 k;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(k*smoothstep(.5,.12,r),1.);}'}));m.renderOrder=-8;m.frustumCulled=false;fondo.add(m)}
// Sol
const astro=capa(new THREE.PlaneGeometry(2600,2600),-7,{blending:THREE.AdditiveBlending,vertexShader:`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${lejos}}`,
 fragmentShader:`varying vec2 u;void main(){float r=length(u);float a=atan(u.y,u.x);float f=max(0.,1.-r);
  float v=smoothstep(.030,.022,r)*6.+.010/(r*r+.004)*f*f+.05*f*f*f*(1.+.5*sin(a*6.));gl_FragColor=vec4(vec3(1.,.95,.86)*v,1.);}`});
// Tierra: imágenes satelitales, nubes con sombra, mar que refleja, luces de noche y atmósfera
const tierra=capa(new THREE.SphereGeometry(RT,160,96),-6,{
 vertexShader:`varying vec3 N,P;void main(){N=normalize(position);P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${lejos}}`,
 fragmentShader:`varying vec3 N,P;uniform vec3 sol;uniform sampler2D dia,noche,nubes;uniform float lista;uniform mat3 giro;${RUIDO}
 const float PI=3.14159265;
 vec2 g(vec3 p){return vec2(atan(p.z,-p.x)/(2.*PI),acos(clamp(p.y,-1.,1.))/PI);} // u se corrige con fract, v desde el polo norte
 vec4 leer(sampler2D t,vec3 p){vec2 u=g(p);vec2 a=vec2(fract(u.x),1.-u.y),b=vec2(fract(u.x+.5)-.5,1.-u.y);vec2 da=fwidth(a),db=fwidth(b);
  bool q=da.x<=db.x;vec2 w=q?a:b;return textureGrad(t,w,q?dFdx(a):dFdx(b),q?dFdy(a):dFdy(b));}
 float nube(vec3 p,float det){float c=leer(nubes,p).r;return smoothstep(.10,.92,c+(det-.5)*.55*smoothstep(.02,.35,c));}
 void main(){vec3 n0=normalize(N),E=normalize(vec3(0.,0.,${DT})-P); // cámara a 420 km sobre el punto de abajo
  vec3 p=giro*n0;float dist=length(vec3(0.,0.,${DT})-P),cerca=smoothstep(1900.,250.,dist);
  float det=mix(.5,fb(p*150.+fb(p*60.)*2.),.45+.55*cerca);
  vec3 tx=leer(dia,p).rgb;float mar=smoothstep(.02,.10,tx.b-tx.r)*smoothstep(.34,.18,tx.r);
  vec3 col=pow(tx,vec3(2.2))*1.55;col*=mix(.88+.24*fb(p*260.),1.,mar);col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.22,.55,1.05)+vec3(.002,.010,.026),mar);
  float mu=dot(n0,sol),d=smoothstep(-.06,.22,mu)*max(mu,.0)+.02*smoothstep(-.12,.1,mu);
  float c=nube(p,det),so=nube(normalize(p+giro*(sol-n0*mu)*.0035),det);
  vec3 H=normalize(E+sol);float br=pow(max(dot(n0,H),0.),90.)*mar*(1.-c);
  vec3 tinte=mix(vec3(1.,.50,.26),vec3(1.),smoothstep(.0,.30,mu));
  vec3 luz=tinte*d*2.1;
  vec3 r=col*luz*(1.-.55*so)+vec3(1.,.86,.66)*br*1.3*smoothstep(0.,.15,mu);
  r=mix(r,vec3(.80,.84,.90)*(.55+.55*det)*luz*.62,c*.94);
  vec3 nx=leer(noche,p).rgb;float lu=smoothstep(.05,.42,nx.r-1.2*max(nx.b-nx.r,0.));r+=(lu*vec3(1.9,1.12,.48)*(.10+9.*pow(fb(p*900.),4.)*(.4+lu))+col*vec3(.10,.13,.20)+vec3(.003,.006,.012)+c*vec3(.026,.034,.050))*smoothstep(.06,-.10,mu)*(1.-.8*c);
  float f=1.-max(dot(n0,E),0.);vec3 aire=mix(vec3(.75,.36,.16),vec3(.20,.46,1.),smoothstep(-.04,.24,mu));
  float at=(.045+.95*pow(f,3.6))*smoothstep(-.14,.22,mu);r=mix(r,aire*.95*max(mu+.18,.0),clamp(at,0.,.92));
  r=mix(vec3(.02,.06,.14)*d,r,lista);
  gl_FragColor=vec4(r,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
 }`});
const halo=capa(new THREE.SphereGeometry(RT*1.03,160,96),-7,{blending:THREE.AdditiveBlending,side:THREE.BackSide,
 vertexShader:`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${lejos}}`,
 fragmentShader:`varying vec3 P;uniform vec3 sol;void main(){vec3 o=vec3(0.,0.,${DT}),d=normalize(P-o);vec3 q=o-d*dot(o,d);float a=(length(q)/${RT}-1.);
  float mu=dot(normalize(q),sol),l=smoothstep(-.16,.12,mu);vec3 k=mix(vec3(1.,.42,.16),vec3(.22,.50,1.),smoothstep(-.06,.22,mu));
  float v=exp(-max(a,0.)/.0034)*.80+exp(-abs(a-.0145)/.0014)*.035;gl_FragColor=vec4(k*v*l+vec3(.10,.22,.08)*exp(-abs(a-.0145)/.0012)*.05,1.);}`});
tierra.position.z=halo.position.z=-DT;
// Pasada real: rumbo noreste con 51,6° de inclinación, empezando sobre la Argentina
const pasada={fase:0};{const la=-37*Math.PI/180,lo=-66*Math.PI/180;
 const pos=(a,o)=>new V(Math.cos(a)*Math.cos(o),Math.sin(a),-Math.cos(a)*Math.sin(o));
 const arriba=pos(la,lo),norte=new V(0,1,0).addScaledVector(arriba,-arriba.y).normalize(),este=norte.clone().cross(arriba);
 const az=Math.asin(Math.cos(51.6*Math.PI/180)/Math.cos(la)),rumbo=norte.multiplyScalar(Math.cos(az)).addScaledVector(este,Math.sin(az)).normalize();
 pasada.base=new M4().makeBasis(rumbo.clone().cross(arriba).negate(),rumbo.clone().negate(),arriba)}
function pasar(dt){pasada.fase+=dt*.0035;const m=pasada.base.clone().multiply(new M4().makeRotationX(pasada.fase));uni.giro.value.setFromMatrix4(m)}
pasar(0);
function texturas(){const T=window.ISS_TIERRA;let n=0;for(const k in T){const i=new Image();i.onload=()=>{const t=new THREE.Texture(i);t.wrapS=THREE.RepeatWrapping;t.anisotropy=Math.min(8,render.capabilities.getMaxAnisotropy());t.needsUpdate=true;uni[k].value=t;if(++n===3)uni.lista.value=1};i.src=T[k]}window.ISS_TIERRA=null}

// --- sombreado de contacto: oscurece rincones y uniones leyendo la profundidad de la imagen
const post={activo:!tactil&&render.capabilities.isWebGL2,rt:null};
{const u=post.u={c:{value:null},z:{value:null},iv:{value:new M4()},pr:{value:new M4()},t:{value:new THREE.Vector2()},k:{value:1}};
 post.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);post.esc=new THREE.Scene();
 post.esc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D c,z;uniform mat4 iv,pr;uniform vec2 t;uniform float k;
 vec3 pos(vec2 q){vec4 v=iv*vec4(vec3(q,texture2D(z,q).r)*2.-1.,1.);return v.xyz/v.w;}
 void main(){vec4 col=texture2D(c,u);float d=texture2D(z,u).r;
  if(d<.99999&&k>0.){vec3 p=pos(u),a=pos(u+vec2(t.x,0.))-p,a2=p-pos(u-vec2(t.x,0.)),b=pos(u+vec2(0.,t.y))-p,b2=p-pos(u-vec2(0.,t.y));
   vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
   float R=clamp(-p.z*.035,.10,1.5),rad=min(R*pr[1][1]/-p.z*.5,.12),g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.;
   for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,w=g+float(i)*2.4;vec2 q=u+vec2(cos(w)*t.x/t.y,sin(w))*rad*sqrt(f);vec3 v=pos(q)-p;float l=length(v);o+=max(0.,dot(n,v)/(l+1e-4)-.12)*smoothstep(R*1.6,R*.3,l);}
   col.rgb*=1.-k*clamp(o/14.*2.1,0.,.80);}
  gl_FragColor=vec4(col.rgb,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
 }`})))}
function dibujar(){fondo.position.copy(cam.position);fondo.updateMatrixWorld(true);
  if(!post.activo){render.setRenderTarget(null);render.render(escena,cam);return}
  const s=render.getDrawingBufferSize(new THREE.Vector2());
  if(!post.rt||post.rt.width!==s.x||post.rt.height!==s.y){if(post.rt){post.rt.depthTexture.dispose();post.rt.dispose()}post.rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:4,depthTexture:new THREE.DepthTexture(s.x,s.y,THREE.UnsignedIntType)});post.u.c.value=post.rt.texture;post.u.z.value=post.rt.depthTexture;post.u.t.value.set(1/s.x,1/s.y)}
  render.setRenderTarget(post.rt);render.render(escena,cam);render.setRenderTarget(null);
  post.u.iv.value.copy(cam.projectionMatrixInverse);post.u.pr.value.copy(cam.projectionMatrix);post.u.k.value=estado.modo==='rayosx'||estado.opacidad<1?0:1;render.render(post.esc,post.cam)}
// si la máquina no llega, baja la calidad sola
let calidad=2,suma=0,cuenta=0;
function vigilar(ms){if(document.hidden||++cuenta<20)return;suma+=ms;if(cuenta<80)return;const m=suma/60;suma=cuenta=0;if(m>38&&calidad>0){calidad--;if(post.activo)post.activo=false;medida()}}

// --- cámara
let vuelo=null;const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
function volar(az,el,en,ancho,ojo,s=1.6){ // ojo: posición exacta de cámara, para mirar desde adentro
  az*=Math.PI/180;el*=Math.PI/180;const at=new V(...en),f=innerWidth/innerHeight;
  const d=ancho/2/Math.tan(cam.fov*Math.PI/360)*(ancho>10?Math.max(.72,.95/f):1/Math.min(1,Math.max(f,.55)));
  const p=ojo?new V(...ojo):new V(Math.sin(az)*Math.cos(el),-Math.cos(az)*Math.cos(el),Math.sin(el)).multiplyScalar(d).add(at);
  cam.fov=ojo?78:42;medida();
  if(quieto){cam.position.copy(p);control.target.copy(at);vuelo=null}else vuelo={a:cam.position.clone(),b:p,c:control.target.clone(),d:at,t:0,s}}
control.addEventListener('start',()=>vuelo=null);
let interior=false;
function dentro(si){interior=si;document.body.classList.toggle('interior',si);linterna.intensity=si?1.1:0;cielo.intensity=si?.9:.5;cielo.color.set(si?'#dfe6ee':'#26303c');cielo.groundColor.set(si?'#8e9aa6':'#5f8fc4');lista.forEach(b=>b.mat.envMapIntensity=si?.35:1)}
function luzSolar(v,int=3.7){const u=v.clone().normalize();sol.position.copy(u).multiplyScalar(150);sol.intensity=int;uni.sol.value.copy(u);astro.position.copy(u).multiplyScalar(4700);astro.lookAt(0,0,0);
  const dia=Math.max(.06,Math.min(1,u.z*2+.35));if(!interior)cielo.intensity=.5*Math.max(dia,.35);lista.forEach(b=>b.mat.envMapIntensity=(interior?.35:1)*(int<1?.30:.35+.65*dia));sombras()}

const cadaCuadro=[];
function medida(){const w=innerWidth,h=innerHeight;render.setPixelRatio(calidad?Math.min(devicePixelRatio,calidad===2?2:1.25):Math.min(devicePixelRatio,1));render.setSize(w,h,false);cam.aspect=w/h;
  cam.setViewOffset(w,h,0,Math.min(70,h*.10),w,h)}
addEventListener('resize',medida);medida();
let antes=performance.now();
function cuadro(t){requestAnimationFrame(cuadro);vigilar(t-antes);const dt=Math.min(.05,(t-antes)/1000);antes=t;
  if(vuelo){vuelo.t=Math.min(1,vuelo.t+dt/vuelo.s);const k=vuelo.t*vuelo.t*(3-2*vuelo.t);cam.position.lerpVectors(vuelo.a,vuelo.b,k);control.target.lerpVectors(vuelo.c,vuelo.d,k);if(vuelo.t===1)vuelo=null}
  if(!quieto)pasar(dt);
  const lej=cam.position.distanceTo(control.target);lista.forEach(b=>{if(b.linea&&b.linea.visible&&!b.linea.userData.fijo)b.linea.material.opacity=Math.max(.05,Math.min(.38,14/lej))});
  cadaCuadro.forEach(f=>f(dt));control.update();dibujar()}
luzSolar(new V(.62,-.30,.62));pintar();colocar();
return{D,V,M4,escena,cam,control,juntas,girar,cuerpos,lista,casco,estado,pintar,colocar,volar,dentro,luzSolar,SEG,cadaCuadro,quieto,medida,sobre(f){pasada.fase=f;pasar(0)},get listo(){return uni.lista.value===1},iniciar(){const e=document.createElement('script');e.src='iss-tierra.js';e.onload=texturas;document.body.append(e);requestAnimationFrame(cuadro)}};
})();
