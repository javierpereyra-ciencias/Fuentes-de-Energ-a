/* Interfaz: secciones, controles y fichas. */
(function(){
const {D,V,M4,cuerpos,lista,juntas,estado,volar}=ISS,F=ISS_FISICA,panel=document.getElementById('panel'),ficha=document.getElementById('ficha'),modos=document.getElementById('modos');
const nf=(x,d=0)=>x.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/^-(0(,0+)?)$/,'$1');
const el=(t,a={},...h)=>{const e=document.createElement(t);for(const k in a)k.startsWith('on')?e[k]=a[k]:k==='html'?e.innerHTML=a[k]:e.setAttribute(k,a[k]);e.append(...h);return e};
const TODA=[32,18,[0,2,0],128];
let limpiar=()=>{},plegado=innerHeight<600; // embebido o en horizontal arranca plegado

function cabeza(t,p,clase){panel.append(el('button',{class:'plegar',type:'button',onclick(){plegado=!plegado;panel.classList.toggle('plegado',plegado);this.textContent=plegado?'Abrir':'Plegar';panel.scrollTop=0;ISS.medida()}},plegado?'Abrir':'Plegar'),el('h2',{},t));if(clase)panel.append(el('p',{class:'clase'},clase));if(p)panel.append(el('p',{},p))}
function control(t,min,max,val,paso,texto,al){const o=el('output',{},texto(val)),i=el('input',{type:'range',min,max,step:paso,value:val,'aria-label':t,oninput(){o.textContent=texto(+i.value);al(+i.value)}});
 const l=el('label',{class:'control'},el('span',{},t,o),i);l.poner=v=>{i.value=v;o.textContent=texto(v);al(+v)};return l}
function grupo(ops,actual,al){const g=el('div',{class:'grupo'});ops.forEach(([v,t])=>g.append(el('button',{type:'button','aria-pressed':v===actual,onclick(){[...g.children].forEach(b=>b.setAttribute('aria-pressed',b===this));al(v)}},t)));return g}
function tabla(filas){return el('dl',{},...filas.map(([t,v,n,al])=>el('div',{},el('span',{},el('dt',{},t),el('dd',al?{class:'alerta'}:{},v)),...(n?[el('small',{},n)]:[]))))}
function restaurar(){ISS.dentro(false);ISS.cortar(null);Object.assign(estado,{modo:'realista',opacidad:1,explosion:0,etapa:38});lista.forEach(b=>{b.mover.identity();b.oculto=false});
 Object.values(juntas).forEach(j=>ISS.girar(j.n,j.q));ISS.luzSolar(new V(.62,-.30,.62));ISS.elegir(null);ISS.pintar();ISS.colocar()}

// ficha de la pieza elegida
ISS.alElegir=id=>{ficha.replaceChildren();ficha.hidden=!id;if(!id)return;const b=cuerpos[id],h=D.historia[b.e-1];
 ficha.append(el('h2',{},b.t),el('p',{},`${h.f} · ${nf(b.kg)} kg · ${b.a}`),el('p',{},h.t),
  el('div',{class:'grupo'},el('button',{type:'button',onclick(){b.oculto=true;ISS.elegir(null);ISS.colocar()}},'Ocultar'),
   el('button',{type:'button',onclick(){const s=b.malla.geometry.boundingSphere.radius*2.6,c=new V().copy(b.malla.geometry.boundingSphere.center).applyMatrix4(b.malla.matrixWorld);volar(35,18,c.toArray(),Math.max(4,s))}},'Acercar'),
   el('button',{type:'button',onclick(){lista.forEach(x=>x.oculto=false);ISS.colocar();ISS.elegir(null)}},'Mostrar todo')))};

const paradas=[['Toda la estación',...TODA,'108,5 m de punta a punta: casi una cancha de fútbol. Da una vuelta a la Tierra cada 93 minutos.'],
 ['Segmento ruso',118,14,[0,24,-3],46,'Zarya fue la primera pieza, en 1998. Zvezda sumó la vivienda y los motores que mantienen la órbita.'],
 ['Laboratorios',28,20,[2,-7,0],38,'Destiny, Columbus y Kibō rodean a Harmony. Kibō tiene además una plataforma expuesta al vacío.'],
 ['Cupola',160,-12,[6.8,7,-2.5],15,'Siete ventanas que miran a la Tierra. Desde acá se maneja el brazo robótico.'],
 ['Esclusa Quest',-128,-6,[-5,7,0],22,'La puerta para salir al espacio con traje.'],
 ['Vigas y radiadores',150,28,[0,10,5],62,'Los radiadores blancos expulsan el calor como luz infrarroja: en el vacío no hay aire que lo lleve.']];
const cuartos=[['Destiny',0,3,[0,3.4,-.1],4.4,'Laboratorio estadounidense. Los racks se intercambian como cajones.'],
 ['Kibō',90,3,[4.4,-8.75,-.1],4.8,'Laboratorio japonés, el más grande de la estación.'],
 ['Zvezda',0,3,[0,36.6,-.1],4.4,'Módulo de servicio ruso: cabinas para dormir, mesa y puesto de mando.'],
 ['Tranquility',90,4,[2.9,7,-.15],4.4,'Soporte vital y ejercicio: se entrenan unas dos horas por día para no perder hueso ni músculo.'],
 ['Cupola',0,50,[6.85,6.75,-3.7],1.6,'La ventana a la Tierra: seis vidrios alrededor de uno redondo de 80 cm.',[6.85,7.35,-2.5]]];
function recorrer(ops,int){return()=>{restaurar();ISS.dentro(int);const p=el('p',{}),l=el('div',{class:'lista'});
 cabeza(int?'Por dentro':'Recorrido',int?'Interiores representativos: la disposición es aproximada.':'Arrastrá para girar, usá la rueda o dos dedos para acercarte y tocá una pieza para ver su ficha.',int?'APROXIMACIÓN':'');
 ops.forEach((o,i)=>l.append(el('button',{type:'button','aria-current':i===0,onclick(){[...l.children].forEach(b=>b.setAttribute('aria-current',b===this));volar(o[1],o[2],o[3],o[4],o[6]);p.textContent=o[5]}},o[0])));
 panel.append(l,p);p.textContent=ops[0][5];volar(...ops[0].slice(1,5))}}

// historia: cada pieza llega en su fecha; cinco conjuntos se mudaron después
const mudanzas=[{p:['p6','radiator_p6','wing_2b','wing_4b'],h:18,giro:120,eje:new V(1,-1,1).normalize(),en:[37.5,0,4.85],por:[-37.5,7,4.37]},
 {p:['pma_2'],h:6,por:[0,8.5,0]},{p:['pma_2'],h:18,por:[0,6.7,0]},
 {p:['pma_3'],h:32,giro:180,eje:new V(1,0,0),en:[0,-8.75,0],por:[0,15.75,0]},
 {p:['kibo_elm','kibo_elm_interior'],h:21,por:[-11.25,0,0]},
 {p:['arm_base','arm_shoulder','arm_yaw','arm_boom_a','arm_boom_b','arm_wrist','arm_hand_yaw','arm_hand'],h:10,por:[13.95,.32,-5.05]}];
function historia(){restaurar();
 const fecha=el('h2',{}),nom=el('p',{}),txt=el('p',{});let n=1,llegada=1,corre=false,espera=0;
 cabeza('Historia','','ILUSTRACIÓN con fechas de lanzamiento reales');
 function fijar(k){n=k;estado.etapa=k;llegada=ISS.quieto?1:0;const h=D.historia[k-1];fecha.textContent=h.f;nom.innerHTML='';nom.append(el('strong',{},h.n));txt.textContent=h.t;armar()}
 function armar(){const s=llegada*llegada*(3-2*llegada);
  lista.forEach(b=>{b.mover.identity();if(b.e===n&&s<1){const d=b.centro.clone().setX(b.centro.x*.6);if(d.length()<1)d.set(0,0,1);d.normalize().multiplyScalar(28*(1-s));b.mover.makeTranslation(d.x,d.y,d.z)}});
  mudanzas.forEach(m=>{const u=n<m.h?1:n===m.h?1-s:0;if(!u)return;const A=new M4().makeTranslation(m.por[0]*u,m.por[1]*u,m.por[2]*u);
   if(m.giro){const c=m.en;A.multiply(new M4().makeTranslation(...c)).multiply(new M4().makeRotationAxis(m.eje,m.giro*u*Math.PI/180)).multiply(new M4().makeTranslation(-c[0],-c[1],-c[2]))}
   m.p.forEach(id=>cuerpos[id].mover.premultiply(A))});ISS.colocar()}
 const c=control('Etapa',1,38,1,1,v=>`${v} de 38`,fijar);
 const b=el('button',{type:'button',onclick(){corre=!corre;if(corre&&n===38)c.poner(1);b.textContent=corre?'Pausar':'Reproducir';espera=0}},'Reproducir');
 const ir=d=>()=>{corre=false;b.textContent='Reproducir';c.poner(Math.min(38,Math.max(1,n+d)))};
 panel.append(fecha,nom,txt,c,el('div',{class:'grupo'},el('button',{type:'button',onclick:ir(-1)},'Anterior'),b,el('button',{type:'button',onclick:ir(1)},'Siguiente')));
 const f=dt=>{if(llegada<1){llegada=Math.min(1,llegada+dt/1.3);armar()}else if(corre){espera+=dt;if(espera>1.4){espera=0;if(n<38)c.poner(n+1);else{corre=false;b.textContent='Reproducir'}}}};
 ISS.cadaCuadro.push(f);limpiar=()=>ISS.cadaCuadro.splice(ISS.cadaCuadro.indexOf(f),1);
 volar(38,20,[0,8,3],120);fijar(1)}

function explorar(){restaurar();cabeza('Explorar','Tocá una pieza para ver su ficha u ocultarla.');
 const ley=el('p',{}),ver=m=>{estado.modo=m;ISS.pintar();ley.innerHTML=m==='esquema'?Object.entries(ISS.SEG).map(([n,c])=>`<span style="color:${c}">■</span> ${n}`).join('<br>'):''};
 let eje=null;const pos=control('Posición del corte',-55,55,0,.5,v=>nf(v,1)+' m',v=>{ISS.cortar(eje,v);ISS.pintar()});pos.hidden=true;
 const lim={x:55,y:45,z:15};
 panel.append(grupo([['realista','Realista'],['cad','CAD'],['esquema','Por países'],['rayosx','Rayos X']],'realista',ver),ley,
  control('Separar piezas',0,1,0,.01,v=>nf(v*100)+' %',v=>{estado.explosion=v;ISS.colocar()}),
  control('Opacidad',.1,1,1,.05,v=>nf(v*100)+' %',v=>{estado.opacidad=v;ISS.pintar()}),
  el('p',{},'Corte'),grupo([[null,'Ninguno'],['x','Longitudinal'],['y','Transversal'],['z','Horizontal']],null,v=>{eje=v;pos.hidden=!v;if(v){const i=pos.querySelector('input');i.min=-lim[v];i.max=lim[v]}pos.poner(0)}),pos,
  el('div',{class:'grupo'},el('button',{type:'button',onclick(){lista.forEach(b=>b.oculto=false);ISS.colocar()}},'Mostrar todo'),el('button',{type:'button',onclick(){volar(...TODA)}},'Ver entera')));
 volar(...TODA)}

// --- laboratorios
const labs={
 orbita(c){let h=420,giro=40;const svg=el('div'),t=el('div');
  c('Órbita','SIMULACIÓN CALCULADA · órbita circular ideal','v = √(GM/r)\nT = 2π√(r³/GM)\nF = GMm/r²');
  const dib=()=>{const o=F.orbita(h*1e3),R=62,r=R*o.r/6.371e6,a=giro*Math.PI/180,x=140+r*Math.cos(a),y=115-r*Math.sin(a),v=44*o.v/7660,g=34*o.a/8.65;
   const fl=(dx,dy,col,n)=>{const X=x+dx,Y=y+dy,l=Math.hypot(dx,dy),u=dx/l,w=dy/l;return`<path d="M${x} ${y}L${X} ${Y}M${X-6*u-3*w} ${Y-6*w+3*u}L${X} ${Y}L${X-6*u+3*w} ${Y-6*w-3*u}" stroke="${col}" stroke-width="2" fill="none"/><text x="${X+6*u-3}" y="${Y+10*w+4}" fill="${col}" font-size="12">${n}</text>`};
   svg.innerHTML=`<svg viewBox="0 0 280 230" role="img" aria-label="Órbita con los vectores posición, velocidad y aceleración"><circle cx="140" cy="115" r="${R}" fill="#143a66"/><circle cx="140" cy="115" r="${r}" fill="none" stroke="#5A6B72" stroke-dasharray="3 4"/><path d="M140 115L${x} ${y}" stroke="#A8B5BD"/><text x="${140+R*.5*Math.cos(a)+4}" y="${115-R*.5*Math.sin(a)-5}" fill="#C8D4DC" font-size="12">r</text>${fl(-v*Math.sin(a),-v*Math.cos(a),'#00E5FF','v')}${fl(-g*Math.cos(a),g*Math.sin(a),'#FFB300','a')}<circle cx="${x}" cy="${y}" r="4" fill="#fff"/></svg>`};
  const ver=()=>{const o=F.orbita(h*1e3);dib();t.replaceChildren(tabla([['Velocidad',nf(o.v/1e3,2)+' km/s'],['Período',nf(o.T/60,1)+' min'],['Vueltas por día',nf(o.vueltas,1)],
   ['Fuerza gravitatoria',nf(o.F/1e6,2)+' MN'],['Aceleración centrípeta',nf(o.a,2)+' m/s²',`${nf(o.g*100)} % de la gravedad en la superficie. Flotan porque la estación y la tripulación caen juntas, con la misma aceleración: nada las apoya.`],
   ['Energía cinética',nf(o.Ec/1e12,2)+' TJ'],['Energía potencial',nf(o.Ep/1e12,2)+' TJ'],['Energía mecánica',nf(o.Em/1e12,2)+' TJ','Es negativa: la estación está ligada a la Tierra.']]))};
  panel.append(svg,control('Altitud',200,2000,h,10,v=>nf(v)+' km',v=>{h=v;ver()}),t);ver();
  return dt=>{if(!ISS.quieto){giro=(giro+dt*24*5570/F.orbita(h*1e3).T)%360;dib()}}},
 energia(c){const s={orbita:0,desvio:0,consumo:84e3,eta:.07,irosa:6,beta:0},t=el('div');
  c('Energía solar','SIMULACIÓN CALCULADA · η y baterías son APROXIMACIÓN','P = η · I · A · cos θ');
  const ver=()=>{const o=F.solar(s),a=s.orbita*Math.PI/180;
   // La estación mantiene su piso hacia la Tierra: el Sol recorre el plano YZ y las SARJ lo siguen
   ISS.luzSolar(new V(0,Math.sin(a),Math.cos(a)),o.sol?4.2:.02);const g=((-s.orbita+s.desvio+540)%360+360)%360-180;
   ISS.girar('sarj_port',g);ISS.girar('sarj_starboard',-g);
   t.replaceChildren(tabla([['Paneles',o.sol?nf(o.P/1e3)+' kW':'0 kW (eclipse)','',!o.sol],['Baterías',nf(o.carga*100)+' %','',o.carga<.65],['Flujo',o.sol?(o.P>=s.consumo?'Paneles → módulos y baterías':'Paneles y baterías → módulos'):'Baterías → módulos'],
    ['Eclipse por vuelta',nf(o.eclipse/60,1)+' min'],['Originales + iROSA',o.sol?`${nf(o.viejos/1e3)} + ${nf(o.nuevos/1e3)} kW`:'—'],['Balance por vuelta',nf(o.balance/3.6e6)+' kWh','Si es negativo, las baterías no llegan a recargarse. η está ajustada a la potencia publicada, así que esa coincidencia no valida el modelo.',o.balance<0]]))};
  const g=v=>nf(v)+'°',mk=(n,k,...a)=>control(n,...a,v=>{s[k]=v;ver()});
  panel.append(mk('Posición en la órbita','orbita',0,360,0,1,g),mk('Ángulo de incidencia θ','desvio',0,90,0,1,g),mk('Consumo','consumo',4e4,14e4,84e3,1e3,v=>nf(v/1e3)+' kW'),t,
   mk('Eficiencia η','eta',.03,.2,.07,.005,v=>nf(v*100,1)+' %'),mk('Paneles iROSA','irosa',0,8,6,1,v=>nf(v)),mk('Ángulo beta','beta',0,75,0,1,g));ver();volar(60,16,[0,2,2],128)},
 calor(c){const s={calor:6e4,giro:0},t=el('div');c('Balance térmico','APROXIMACIÓN · un solo nodo en equilibrio','Q = ε · σ · A · T⁴');
  const ver=()=>{const o=F.termico(s);ISS.girar('trrj_port',s.giro);ISS.girar('trrj_starboard',-s.giro);
   t.replaceChildren(tabla([['Radiadores, calculado',nf(o.Tr)+' °C'],['Amoníaco, documentado','cerca de 3 °C','El modelo da menos porque toma todo el radiador a una sola temperatura.'],['Calor de la tripulación',nf(o.met/1e3,2)+' kW'],['Absorbido del Sol',nf(o.qs/1e3)+' kW'],['Absorbido de la Tierra',nf(o.qt/1e3)+' kW'],['Emitido al espacio',nf(o.sale/1e3)+' kW','En equilibrio, todo lo que entra sale.'],
    ['Placa negra al Sol, calculada',nf(o.placa)+' °C'],['Casco al Sol, documentado','unos 121 °C']]))};
  panel.append(control('Calor de los equipos',1e4,1e5,6e4,1e3,v=>nf(v/1e3)+' kW',v=>{s.calor=v;ver()}),control('Giro hacia el Sol',0,90,0,1,v=>nf(v)+'°',v=>{s.giro=v;ver()}),t);ver();volar(150,28,[0,10,5],62)},
 vida(c){const s={n:7,recupera:.98,sabatier:1},t=el('div');c('Soporte vital','ILUSTRACIÓN · cantidades calculadas por estequiometría','2 H₂O → 2 H₂ + O₂\nCO₂ + 4 H₂ → CH₄ + 2 H₂O');
  estado.opacidad=.09;ISS.pintar();['tranquility_interior','zvezda_interior','destiny_interior'].forEach(i=>{const m=cuerpos[i].mat;m.transparent=false;m.opacity=1;m.depthWrite=true});
  const ver=()=>{const o=F.vida(s);t.replaceChildren(tabla([['Oxígeno',nf(o.O2,1)+' kg/día'],['Agua para electrólisis',nf(o.agua,1)+' kg/día',`Pide unos ${nf(o.pot/1e3,1)} kW.`],['CO₂ exhalado',nf(o.CO2,1)+' kg/día'],['CO₂ aprovechado',nf(o.usado*100)+' %','La electrólisis da la mitad del hidrógeno que pide la reacción de Sabatier.'],['Metano al espacio',nf(o.ch4,1)+' kg/día'],['Agua a reponer',nf(o.repo,1)+' kg/día'],['Balance de masa',nf(o.balance,2)+' kg','Da cero: los átomos no se pierden.'],
    ['Calor corporal',nf(o.calor/1e3,2)+' kW'],['Sin filtro de CO₂',nf(o.limite)+' h al límite','De 3.000 a 5.000 ppm. Sin gravedad el aire caliente no sube: los ventiladores no pueden parar.']]))};
  panel.append(control('Tripulantes',1,13,7,1,v=>nf(v),v=>{s.n=v;ver()}),control('Agua recuperada',.8,.98,.98,.01,v=>nf(v*100)+' %',v=>{s.recupera=v;ver()}),control('Sabatier',0,1,1,.1,v=>nf(v*100)+' %',v=>{s.sabatier=v;ver()}),t);ver();volar(60,14,[2,12,0],62)},
 brazo(c){const t=el('div');c('Canadarm2','SIMULACIÓN CALCULADA · distancia a la estación: APROXIMACIÓN','T = T₁ · T₂ · T₃ · T₄ · T₅ · T₆ · T₇');
  const esfera=new THREE.Mesh(new THREE.SphereGeometry(ISS_BRAZO.max,40,24),new THREE.MeshBasicMaterial({color:'#38bdf8',wireframe:true,transparent:true,opacity:.07}));
  const ejes=new THREE.AxesHelper(3);ejes.matrixAutoUpdate=false;ISS.escena.add(esfera,ejes);
  const ver=()=>{const o=ISS_BRAZO.leer(),e=o.T.elements,f=i=>[0,4,8].map(k=>nf(e[k+i],2).padStart(6)).join('')+'  │'+nf(e[12+i],2).padStart(7);
   ejes.matrix.copy(o.T);esfera.position.copy(o.hombro);
   t.replaceChildren(el('pre',{class:'matriz','aria-label':'Matriz homogénea de la mano'},[0,1,2].map(f).join('\n')+'\n     0     0     0  │      1'),tabla([['Alcance',`${nf(o.alcance,1)} de ${nf(o.max,1)} m`],['Distancia a la estación',o.luz<.05?'Choca':nf(o.luz,1)+' m',`Lo más cercano: ${o.con}. Usa cajas simples y no detecta si el brazo se toca a sí mismo.`,o.luz<.6]]))};
  const N=['Hombro, giro','Hombro, guiñada','Hombro, cabeceo','Codo','Muñeca, cabeceo','Muñeca, guiñada','Muñeca, giro'],cs=ISS_BRAZO.ejes.map((j,i)=>control(N[i],-180,180,juntas[j].q,1,v=>nf(v)+'°',v=>{ISS.girar(j,v);ver()}));
  panel.append(t,...cs,el('div',{class:'grupo'},el('button',{type:'button',onclick(){cs.forEach((k,i)=>k.poner(juntas[ISS_BRAZO.ejes[i]].q))}},'Volver a la pose inicial')));ver();volar(-20,14,[-13,-3,12],40);
  return{fin(){ISS.escena.remove(esfera,ejes)}}}};
function laboratorio(n){return()=>{restaurar();const r=labs[n]((t,clase,f)=>{const s=grupo([['orbita','Órbita'],['energia','Energía'],['calor','Calor'],['vida','Vida'],['brazo','Brazo']],n,v=>abrir(laboratorio(v)));cabeza(t,'',clase);panel.append(s,el('pre',{},f))});
 if(typeof r==='function'){ISS.cadaCuadro.push(r);limpiar=()=>ISS.cadaCuadro.splice(ISS.cadaCuadro.indexOf(r),1);volar(...TODA)}else if(r)limpiar=r.fin}}

function abrir(f){limpiar();limpiar=()=>{};panel.replaceChildren();panel.classList.toggle('plegado',plegado);panel.scrollTop=0;f();ISS.medida()}
const secciones={recorrido:['Recorrido',recorrer(paradas,false)],interior:['Por dentro',recorrer(cuartos,true)],historia:['Historia',historia],explorar:['Explorar',explorar],laboratorio:['Laboratorios',laboratorio('orbita')]};
Object.entries(secciones).forEach(([k,[t,f]])=>modos.append(el('button',{type:'button','data-seccion':k,onclick(){[...modos.children].forEach(b=>b.setAttribute('aria-current',b===this));abrir(f)}},t)));
// iss-3d.html#historia, #interior, #laboratorio… abre directo en esa sección
const pedida=modos.querySelector(`[data-seccion="${CSS.escape(location.hash.slice(1))}"]`);(pedida||modos.firstChild).click();
document.getElementById('cargando').remove();ISS.iniciar();
})();
