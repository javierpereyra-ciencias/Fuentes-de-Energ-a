/* Recorrido: ocho paradas, con dos flechas. Cada una: título, texto y cámara [azimut, elevación, punto, ancho en metros, ojo]. */
(function(){
const V=ISS.V,DIA=new V(.62,-.30,.62);
const paradas=[
 {t:'Estación Espacial Internacional',d:'Mide 108,5 m de punta a punta y da una vuelta a la Tierra cada 93 minutos. Arrastrá para girar.',c:[32,18,[0,2,0],128]},
 {t:'Las alas solares',d:'Ocho alas convierten la luz del Sol en electricidad. Los paneles violetas, más nuevos, se agregaron encima desde 2021.',c:[60,38,[38,0,5],58]},
 {t:'Del día a la noche',d:'En cada vuelta la estación pasa hasta 36 minutos a la sombra de la Tierra. Ahí funciona con baterías.',c:[32,14,[0,2,0],128],noche:true},
 {t:'Radiadores',d:'Los paneles blancos expulsan el calor como luz infrarroja: en el vacío no hay aire que lo lleve.',c:[150,28,[0,10,5],62]},
 {t:'Los laboratorios',d:'Destiny, Columbus y Kibō rodean al módulo Harmony. Toda esa ciencia usa la electricidad de las alas.',c:[28,20,[2,-7,0],38]},
 {t:'Adentro de Destiny',d:'El laboratorio estadounidense. Sin arriba ni abajo, los equipos ocupan las cuatro paredes. Interior aproximado.',c:[0,3,[0,3.4,-.1],4.4],dentro:true},
 {t:'Zvezda, el módulo ruso',d:'Acá están los dormitorios y la mesa. Zarya, a su lado, fue la primera pieza lanzada, en 1998.',c:[118,14,[0,24,-3],46]},
 {t:'La Cupola',d:'Siete ventanas para mirar la Tierra, a unos 420 km de altura.',c:[0,50,[6.85,6.75,-3.7],1.6,[6.85,7.35,-2.5]],dentro:true},
];
const h=document.querySelector('#texto h1'),p=document.querySelector('#texto p');let n=0;
function ir(k){n=(k+paradas.length)%paradas.length;const x=paradas[n];h.textContent=x.t;p.textContent=x.d;
 ISS.dentro(!!x.dentro);ISS.luzSolar(x.noche?new V(.55,.50,-.52):DIA,x.noche?.5:undefined);if(x.noche)ISS.sobre(2.15);ISS.volar(...x.c)}
document.getElementById('atras').onclick=()=>ir(n-1);document.getElementById('sigue').onclick=()=>ir(n+1);
addEventListener('keydown',e=>{if(e.key==='ArrowRight')ir(n+1);if(e.key==='ArrowLeft')ir(n-1)});
ir(Math.max(0,(+location.hash.slice(1)||1)-1));document.getElementById('cargando').remove();ISS.iniciar();
})();
