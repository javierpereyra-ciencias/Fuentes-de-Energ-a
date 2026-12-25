/* JWST — 3D Engineering Lab · Interfaz y escenas. Los cálculos viven en fisica.js y la geometría en modelo.js */
(function () {
'use strict';
const F = window.JWSTFisica, $ = (s, p) => (p || document).querySelector(s), $$ = (s, p) => [...(p || document).querySelectorAll(s)];
const nf = (x, d) => (Object.is(x, -0) ? 0 : x).toLocaleString('es-AR', { minimumFractionDigits: d === undefined ? 1 : d, maximumFractionDigits: d === undefined ? 1 : d });
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), mezcla = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ICO = {
  explorar: '<path d="M12 3 20 7.5v9L12 21l-8-4.500v-9z"/><path d="m4 7.500 8 4.500 8-4.500M12 12v9"/>',
  despliegue: '<path d="M3 17h18M12 17V8M12 8 5 4M12 8l7-4M7 17l-3 3M17 17l3 3"/>',
  optica: '<path d="M4 4c4 5 4 11 0 16M20 9v6M7 7l13 4M7 17l13-4"/>',
  alineacion: '<path d="m8 3 4 2.300v4.400L8 12 4 9.700V5.300zM16 7.500l4 2.300v4.400l-4 2.300-4-2.300M8 12l4 2.300v4.400L8 21l-4-2.300v-4.400z"/>',
  termica: '<path d="M4 8h16M4 12h16M4 16h16M12 2v3M12 19v3"/>',
  orbita: '<ellipse cx="13" cy="12" rx="8" ry="5" transform="rotate(-25 13 12)"/><circle cx="4" cy="12" r="1.600"/><path d="M13 12h.01"/>',
  validacion: '<path d="m5 12 5 5L20 6"/>'
};
const SELLO = { V: ['v', 'GEOMETRÍA VERIFICADA'], C: ['c', 'SIMULACIÓN CALCULADA'], A: ['a', 'APROXIMACIÓN'], I: ['i', 'ILUSTRACIÓN'] };
const TABS = [
  ['explorar', 'Explorar', 'V'], ['despliegue', 'Despliegue', 'A'], ['optica', 'Óptica', 'C'], ['alineacion', 'Alineación', 'C'],
  ['termica', 'Térmica', 'C'], ['orbita', 'Órbita', 'C'], ['validacion', 'Validación', 'C']
];

window.iniciarLab = function (THREE, extra) {
  const lienzo = $('#lienzo'), escenaEl = $('#escena'), panel = $('#panel'), flot = $('#flotante'), rot = $('#rotulo'), aviso = $('#aviso');
  let rend;
  try { rend = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { aviso.textContent = 'Este dispositivo no tiene WebGL disponible, así que no se puede mostrar el modelo 3D.'; return; }
  rend.setPixelRatio(Math.min(devicePixelRatio, 2)); rend.toneMapping = THREE.ACESFilmicToneMapping; rend.localClippingEnabled = true;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ================= ESCENA DEL TELESCOPIO ================= */
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 600), ctl = new extra.OrbitControls(cam, lienzo);
  ctl.enableDamping = !quieto; ctl.dampingFactor = 0.08; ctl.minDistance = 1.2; ctl.maxDistance = 90;
  let sucio = true; const pedir = () => { sucio = true; }; ctl.addEventListener('change', pedir);
  // Entorno de estudio propio: da reflejos al oro sin descargar una imagen HDR
  {
    const s = new THREE.Scene(), pan = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.05,.045,.06),vec3(.20,.24,.30),smoothstep(.2,.95,h));c+=vec3(1.25,1.12,.95)*pow(max(0.,dot(p,normalize(vec3(-.5,.12,.85)))),7.)+vec3(.22,.2,.18)*max(0.,p.z);c+=vec3(1.1,.95,.75)*pow(max(0.,-p.y),3.);gl_FragColor=vec4(c,1.);}' })));
    pan(0xfff1dc, 7, 16, 9, [16, 20, 24]); pan(0xdbe9ff, 4, 20, 6, [-26, 8, 14]); pan(0xffffff, 3, 8, 24, [8, 2, 34]); pan(0xbfd4ff, 3, 26, 5, [0, 22, -26]);
    const pm = new THREE.PMREMGenerator(rend); esc.environment = pm.fromScene(s, 0.02).texture; pm.dispose();
  }
  const sol = new THREE.DirectionalLight(0xfff2dd, 1.5); sol.position.set(7, 9, 16); esc.add(sol);
  const luzSol = new THREE.DirectionalLight(0xfff0d0, 1.7); luzSol.position.set(1, -20, 3); esc.add(luzSol);
  const contra = new THREE.DirectionalLight(0x9fc4ff, 1.1); contra.position.set(-10, 8, -14); esc.add(contra);
  // Fondos
  const estrellas = (n, R, t) => { const p = [], c = []; for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), b = 0.25 + 0.75 * Math.pow(Math.random(), 3), k = Math.random(); p.push(R * q * Math.cos(a), R * u, R * q * Math.sin(a)); c.push(b * (0.8 + 0.2 * k), b * 0.92, b * (1.05 - 0.25 * k)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size: t, sizeAttenuation: false, vertexColors: true })); o.frustumCulled = false; return o; };
  const cielo = estrellas(2600, 260, 1.5 * Math.min(devicePixelRatio, 2)); esc.add(cielo);
  const grilla = new THREE.GridHelper(40, 40, 0x37606e, 0x1b2f38); grilla.position.y = -7.2; grilla.visible = false; esc.add(grilla);

  const M = window.JWSTModelo.construir(THREE); esc.add(M.raiz);
  aviso.hidden = true;

  /* ----------------- materiales por modo ----------------- */
  const PBR = { oro: [0xffc04a, 1, 0.07], berilio: [0x9a9c98, 0.85, 0.42], actuador: [0x5a55b8, 0.55, 0.4], metal: [0xb9c1c8, 0.95, 0.32], carbono: [0x34383d, 0.25, 0.55], plateado: [0xe2e5e8, 1, 0.24], negro: [0x15171a, 0.15, 0.62], radiador: [0x2a5744, 0.35, 0.5], manta: [0xc9a35a, 0.9, 0.36], celda: [0x182a63, 0.5, 0.22], blanco: [0xd5dadd, 0.1, 0.45], crio: [0x45c8e0, 0.7, 0.3], kapton: [0xb4bac6, 0.95, 0.3], kaptonSi: [0xbfa3cf, 0.92, 0.3], instA: [0x9a6b2f, 0.45, 0.45], instB: [0x6f7f93, 0.5, 0.45], instC: [0x7d4f8d, 0.45, 0.45], instD: [0x3f7f7a, 0.45, 0.45] };
  const est = { modo: 'realista', ver: {}, op: {}, sel: null, corte: { on: false, eje: 'x', pos: 0, inv: false }, explota: 0, termico: null };
  M.orden.forEach(id => { est.ver[id] = true; est.op[id] = 1; });
  const plano = new THREE.Plane(V(-1, 0, 0), 0), cache = new Map();
  function material(id, k) {
    const s = est.sel === id, op = est.op[id] * (est.fantasma && !est.fantasma.has(id) ? 0.1 : 1), t = est.termico && est.termico[id];
    const clave = [est.modo, M.comps[id].sub, k, s, op.toFixed(2), t ? t.getHexString() : '', est.corte.on].join('|');
    if (cache.has(clave)) return cache.get(clave);
    const col = M.SUB[M.comps[id].sub][1], [c, me, ro] = PBR[k]; let m;
    if (t) m = new THREE.MeshStandardMaterial({ color: t, emissive: t, emissiveIntensity: 0.45, metalness: 0.1, roughness: 0.7 });
    else if (est.modo === 'realista') m = new THREE.MeshStandardMaterial({ color: c, metalness: me, roughness: ro, envMapIntensity: k === 'oro' ? 1.35 : 1 });
    else if (est.modo === 'cad') m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).lerp(new THREE.Color(0xc9d2d8), 0.62), metalness: 0.05, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    else if (est.modo === 'rayos') m = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(s ? 0xffb020 : 0x59c8ff) }, o: { value: op * (s ? 1.6 : 1) } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec3 n,v;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);v=normalize(-mvPosition.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform vec3 c;uniform float o;varying vec3 n,v;void main(){\n#include <clipping_planes_fragment>\nfloat f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c*(.045+f*.42)*o,1.);}' });
    else m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(0.34), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.side = THREE.DoubleSide;
    if (k === 'berilio' || k === 'actuador' || k === 'metal') { m.polygonOffset = true; m.polygonOffsetFactor = 3; m.polygonOffsetUnits = 4; }   // evita que costillas muy finas asomen a través del oro
    if (est.modo !== 'rayos' || t) { if (op < 0.995) { m.transparent = true; m.opacity = op; m.depthWrite = op > 0.6; } if (s) { if (m.emissive) { m.emissive.set(0x00b8d4); m.emissiveIntensity = 0.38; } else m.color.set(0x0089a0); } }
    m.clippingPlanes = est.corte.on ? [plano] : null; cache.set(clave, m); return m;
  }
  const lineas = {}; const matLinea = (tipo, col, op) => { const k = tipo + col + op.toFixed(2) + est.corte.on; return lineas[k] || (lineas[k] = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, clippingPlanes: est.corte.on ? [plano] : null })); };
  const mallas = []; M.raiz.traverse(o => { if (o.isMesh) mallas.push(o); });
  function pintar() {
    const lin = est.modo === 'cad' || est.modo === 'esquema';
    for (const id of M.orden) for (const g of M.comps[id].objs) g.visible = est.ver[id] && !g.userData.oculta;
    for (const m of mallas) {
      const { comp: id, mat, membrana } = m.userData; m.material = material(id, mat);
      if (lin && !m.userData.arista && !(mat === 'berilio' && id.startsWith('seg_'))) {
        const l = new THREE.LineSegments(membrana ? new THREE.BufferGeometry() : new THREE.EdgesGeometry(m.geometry, 28), null);
        if (membrana) { const n = 120, r = 16, ix = []; for (const q of [0, r]) for (let a = 0; a < n; a++) ix.push(q * n + a, q * n + (a + 1) % n); l.geometry.setAttribute('position', m.geometry.attributes.position); l.geometry.setIndex(ix); l.frustumCulled = false; }
        l.raycast = () => {}; m.add(l); m.userData.arista = l;
      }
      const a = m.userData.arista;
      if (a) { a.visible = lin && !est.termico; if (a.visible) a.material = matLinea(est.modo, est.modo === 'cad' ? 0x10181d : M.SUB[M.comps[id].sub][1], est.op[id] * (est.fantasma && !est.fantasma.has(id) ? 0.12 : 0.85)); }
    }
    pedir();
  }
  function fondo(f) {
    est.fondo = f; const tec = f === 'tecnico', cla = est.modo === 'cad' && tec;
    esc.background = new THREE.Color(cla ? 0x9fb0ba : tec ? 0x0d1b22 : 0x030508); cielo.visible = !tec; grilla.visible = tec; pedir();
  }
  function modo(m) { est.modo = m; if (m === 'cad' && est.tab === 'explorar') est.fondo = 'tecnico'; fondo(est.fondo || 'espacio'); pintar(); }
  function corte() { const c = est.corte, s = c.inv ? 1 : -1; plano.normal.set(c.eje === 'x' ? s : 0, c.eje === 'y' ? s : 0, c.eje === 'z' ? s : 0); plano.constant = -s * c.pos; pedir(); }

  /* ----------------- cámara y vistas ----------------- */
  const VISTAS = [
    ['General', [13, 7.5, 21], [0, -2.1, -0.4]], ['Frente', [0, 0.3, 27], [0, -1.6, 0]], ['Perfil', [31, -0.5, -0.6], [0, -1.6, -0.6]], ['Desde arriba', [0.01, 33, -0.6], [0, 0, -0.7]],
    ['Lado Sol', [11, -20, 13], [0, -4.6, -0.7]], ['Espejos', [3.2, 1.8, 11.5], [0, 0, 1.2]], ['Óptica posterior', [1.7, 1.3, 3.6], [0, 0.05, 0.3]], ['Instrumentos', [5.6, 1.6, -7.5], [0, -0.2, -1.6]], ['Actuadores', [2.2, 3.3, -3.6], [0.3, 1.2, -0.3]], ['Tensado', [12.5, -2.4, 6.5], [5.6, -4.7, -0.4]]
  ];
  let vuelo = null;
  function volar(p, t, ya) {
    const asp = cam.aspect, k = asp < 1.15 ? Math.min(2.3, 1.25 / asp) : 1, T = V(...t), Q = V(...p).sub(T).multiplyScalar(k).add(T);
    if (ya || quieto) { cam.position.copy(Q); ctl.target.copy(T); ctl.update(); vuelo = null; pedir(); return; }
    vuelo = { a: cam.position.clone(), b: Q, c: ctl.target.clone(), d: T, t: 0 };
  }
  ctl.addEventListener('start', () => { vuelo = null; });

  /* ----------------- selección ----------------- */
  const rayo = new THREE.Raycaster(), pt = new THREE.Vector2(); let ab = null;
  function tocar(e) {
    const r = lienzo.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rayo.setFromCamera(pt, cam);
    const vis = mallas.filter(m => { for (let q = m; q; q = q.parent) if (!q.visible) return false; return est.op[m.userData.comp] > 0.15; });
    const h = rayo.intersectObjects(vis, false).find(x => !est.corte.on || plano.distanceToPoint(x.point) > 0); return h ? h.object.userData.comp : null;
  }
  lienzo.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; });
  lienzo.addEventListener('pointerup', e => {
    if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 6 || est.tab === 'orbita') return; const id = tocar(e);
    if (est.tab === 'alineacion') { const c = id && M.comps[id]; if (c && c.seg !== undefined) { al.seg = c.seg; uiAlin(); } return; }
    if (est.tab === 'explorar') seleccionar(id);
  });
  function seleccionar(id) { est.sel = id; pintar(); rot.hidden = !id; if (id) rot.textContent = M.comps[id].n; if (est.tab === 'explorar') { uiFicha(); marcarArbol(); } }

  /* ================= UTILIDADES DE PANEL ================= */
  const ctlR = (id, n, min, max, paso, v, fmt) => `<label class="ctl"><span>${n}<output id="${id}O">${fmt(v)}</output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${paso}" value="${v}"></label>`;
  const enlazar = (id, fmt, f, fin) => { const i = $('#' + id); i.oninput = () => { $('#' + id + 'O').textContent = fmt(+i.value); f(+i.value); }; if (fin) i.onchange = () => fin(+i.value); return i; };
  const chk = (id, t, v) => `<label class="chk"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}>${t}</label>`;
  const lienzo2 = (id, w, h) => { const c = $('#' + id); c.width = w; c.height = h; return c.getContext('2d'); };
  function sellos(l) { $('#sellos').innerHTML = l.map(k => `<span class="sello ${SELLO[k][0]}">${SELLO[k][1]}</span>`).join(''); }
  // Mapa de color tipo "inferno" (perceptualmente ordenado)
  const PAL = [[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 255, 164]];
  const pal = t => { t = lim(t, 0, 1) * 7; const i = Math.min(6, t | 0), f = t - i; return PAL[i].map((c, k) => mezcla(c, PAL[i + 1][k], f)); };
  function pintarPSF(id, p, campo, refPico) {       // escala logarítmica, 4 décadas
    const n = 300, x = lienzo2(id, n, n), im = x.createImageData(n, n), c = p.m / 2, s = campo / n / p.escala, ref = refPico || p.pico;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = c + (i + 0.5 - n / 2) * s, v = c + (n / 2 - j - 0.5) * s; let I = 0;
      if (u >= 0 && v >= 0 && u < p.m - 1 && v < p.m - 1) { const a = u | 0, b = v | 0, f = u - a, g = v - b, k = b * p.m + a; I = (1 - g) * ((1 - f) * p.I[k] + f * p.I[k + 1]) + g * ((1 - f) * p.I[k + p.m] + f * p.I[k + p.m + 1]); }
      const q = pal(1 + Math.log10(Math.max(I / ref, 1e-9)) / 4), o = (j * n + i) * 4; im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0); escala(x, n, campo);
  }
  function escala(x, n, campo) { const c = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].filter(q => q < campo * 0.4).pop() || campo / 4, w = c / campo * n; x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, n - 14); x.lineTo(12 + w, n - 14); x.stroke(); x.font = '600 15px Inter,sans-serif'; x.fillText(nf(c, c < 0.1 ? 2 : c < 1 ? 1 : 0) + '″', 12, n - 21); }

  /* ================= 1. EXPLORAR ================= */
  const OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/></svg>';
  function uiExplorar() {
    const segs = M.orden.filter(i => i.startsWith('seg_'));
    panel.innerHTML = `<h2>Explorá el telescopio</h2><p class="chico">Tocá una pieza en el modelo o en la lista. Arrastrá para girar y usá la rueda o dos dedos para acercarte.</p>
    <div id="ficha"></div>
    <h3>Aspecto</h3><div class="fila" id="modos">${[['realista', 'Realista'], ['cad', 'CAD'], ['rayos', 'Rayos X'], ['esquema', 'Esquemático']].map(m => `<button class="b" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>
    <div class="fila" id="fondos"><button class="b" data-f="espacio">Fondo espacial</button><button class="b" data-f="tecnico">Fondo técnico</button></div>
    ${ctlR('exp', 'Vista explosionada', 0, 1, 0.01, est.explota, v => nf(v * 100, 0) + ' %')}
    <h3>Corte</h3>${chk('cor', 'Cortar el modelo', est.corte.on)}<div id="corUI" ${est.corte.on ? '' : 'hidden'}><div class="fila"><select id="eje" aria-label="Eje del corte"><option value="x">Izquierda–derecha (V2)</option><option value="y">Abajo–arriba (V3)</option><option value="z">Atrás–adelante (V1)</option></select><button class="b" id="inv">Invertir</button></div>${ctlR('cpo', 'Posición', -11, 10, 0.05, est.corte.pos, v => nf(v, 2) + ' m')}</div>
    <h3>Piezas</h3><div class="fila"><button class="b" id="todas">Mostrar todas</button><button class="b" id="sinEsc">Sin escudo</button></div>
    <div class="arbol">${Object.keys(M.SUB).map(s => { const l = M.orden.filter(i => M.comps[i].sub === s && !i.startsWith('seg_')); return `<details ${s === 'optica' ? 'open' : ''}><summary>${M.SUB[s][0]}</summary>${s === 'optica' ? `<details><summary>18 segmentos del primario</summary>${segs.map(filaComp).join('')}</details>` : ''}${l.map(filaComp).join('')}</details>`; }).join('')}</div>`;
    const marca = () => { $$('#modos button').forEach(b => b.classList.toggle('on', b.dataset.m === est.modo)); $$('#fondos button').forEach(b => b.classList.toggle('on', b.dataset.f === est.fondo)); };
    $$('#modos button').forEach(b => b.onclick = () => { modo(b.dataset.m); marca(); }); $$('#fondos button').forEach(b => b.onclick = () => { fondo(b.dataset.f); marca(); }); marca();
    enlazar('exp', v => nf(v * 100, 0) + ' %', v => { est.explota = v; M.explotar(v); if (v > 0.02 && !est.lejos) { est.lejos = true; volar([17, 9, 25], [0, -2, -0.6]); } if (v < 0.02) est.lejos = false; pedir(); });
    $('#cor').onchange = e => { est.corte.on = e.target.checked; $('#corUI').hidden = !est.corte.on; corte(); pintar(); };
    $('#eje').value = est.corte.eje; $('#eje').onchange = e => { est.corte.eje = e.target.value; corte(); }; $('#inv').onclick = () => { est.corte.inv = !est.corte.inv; corte(); };
    enlazar('cpo', v => nf(v, 2) + ' m', v => { est.corte.pos = v; corte(); });
    $('#todas').onclick = () => { M.orden.forEach(i => { est.ver[i] = true; est.op[i] = 1; }); pintar(); uiFicha(); marcarArbol(); };
    $('#sinEsc').onclick = () => { M.orden.forEach(i => { if (M.comps[i].sub === 'escudo') est.ver[i] = false; }); pintar(); marcarArbol(); };
    $$('.comp').forEach(f => { const id = f.dataset.id; $('.nom', f).onclick = () => seleccionar(est.sel === id ? null : id); $('.ojo', f).onclick = () => { est.ver[id] = !est.ver[id]; pintar(); marcarArbol(); uiFicha(); }; });
    uiFicha(); marcarArbol();
  }
  const filaComp = id => `<div class="comp" data-id="${id}"><button class="nom"><i class="m ${M.comps[id].tipo}"></i>${M.comps[id].n}</button><button class="ojo" aria-label="Mostrar u ocultar ${M.comps[id].n}">${OJO}</button></div>`;
  function marcarArbol() { $$('.comp').forEach(f => { f.classList.toggle('sel', f.dataset.id === est.sel); const o = $('.ojo', f); o.classList.toggle('no', !est.ver[f.dataset.id]); o.setAttribute('aria-pressed', est.ver[f.dataset.id]); }); }
  const LEY = '<div class="leyenda"><span><i class="m V"></i>Verificado con fuente</span><span><i class="m A"></i>Aproximado</span><span><i class="m S"></i>Simplificado</span></div>';
  function uiFicha() {
    const f = $('#ficha'); if (!f) return; const id = est.sel; sellos(id && M.comps[id].tipo !== 'V' ? ['A'] : id ? ['V'] : ['V', 'A']);
    if (!id) { f.innerHTML = LEY; return; } const c = M.comps[id];
    f.innerHTML = `<div class="ficha"><h3>${c.n}</h3><p>${c.f}</p><table class="datos">${c.d.map(d => `<tr><td><i class="m ${d[2]}"></i>${d[0]}</td><td>${d[1]}</td></tr>`).join('')}</table>
      ${ctlR('opa', 'Opacidad', 0.05, 1, 0.05, est.op[id], v => nf(v * 100, 0) + ' %')}<div class="fila"><button class="b" id="fAis">Aislar</button><button class="b" id="fOcu">${est.ver[id] ? 'Ocultar' : 'Mostrar'}</button><button class="b" id="fAce">Acercar</button></div></div>${LEY}`;
    enlazar('opa', v => nf(v * 100, 0) + ' %', v => { est.op[id] = v; pintar(); });
    $('#fAis').onclick = () => { M.orden.forEach(i => { est.ver[i] = i === id; }); pintar(); marcarArbol(); acercar(id); };
    $('#fOcu').onclick = () => { est.ver[id] = !est.ver[id]; pintar(); marcarArbol(); uiFicha(); }; $('#fAce').onclick = () => acercar(id);
  }
  function acercar(id) { const b = new THREE.Box3(); M.comps[id].objs.forEach(o => b.expandByObject(o)); if (b.isEmpty()) return; const c = b.getCenter(V()), r = Math.max(0.4, b.getSize(V()).length()), d = cam.position.clone().sub(ctl.target).normalize().multiplyScalar(r * 1.7); volar(c.clone().add(d).toArray(), c.toArray()); }
  function flotVistas() {
    let g = []; try { g = JSON.parse(localStorage.getItem('jwstVistas') || '[]'); } catch (e) {}
    flot.innerHTML = `<select id="vis" aria-label="Vistas técnicas guardadas"><option value="">Vistas guardadas</option>${VISTAS.map((v, i) => `<option value="${i}">${v[0]}</option>`).join('')}${g.map((v, i) => `<option value="m${i}">Mi vista ${i + 1}</option>`).join('')}</select><button id="gua">Guardar esta vista</button>`;
    $('#vis').onchange = e => { const v = e.target.value; if (v === '') return; if (v[0] === 'm') { const q = g[+v.slice(1)]; cam.position.set(...q[0]); ctl.target.set(...q[1]); ctl.update(); pedir(); } else volar(VISTAS[v][1], VISTAS[v][2]); };
    $('#gua').onclick = () => { g.push([cam.position.toArray(), ctl.target.toArray()]); try { localStorage.setItem('jwstVistas', JSON.stringify(g)); } catch (e) {} flotVistas(); $('#vis').value = 'm' + (g.length - 1); };
  }

  /* ================= 2. DESPLIEGUE ================= */
  const ETAPAS = [
    ['Lanzamiento', '25/12/2021', 'Plegado dentro del Ariane 5.', [], 'L+0'],
    ['Panel solar', '25/12/2021', 'Unos 30 minutos después del despegue se abre el ala de cinco paños: sin ella, la batería se agota.', ['solar'], 'L+30 min'],
    ['Antena', '26/12/2021', 'Se libera el plato de alta ganancia y se prueba su movimiento.', ['antena'], 'L+1'],
    ['Pallet de proa', '28/12/2021', 'Se abate la estructura delantera que lleva plegadas las membranas.', ['proa'], 'L+3'],
    ['Pallet de popa', '28/12/2021', 'Se abate la estructura trasera. El Webb deja de parecer un paquete.', ['popa'], 'L+3'],
    ['Torre', '29/12/2021', 'El telescopio sube ≈ 1,2 m y se separa de la plataforma caliente.', ['torre'], 'L+4'],
    ['Aleta de momento', '30/12/2021', 'Se abre la pequeña vela de popa que compensa la presión de la luz.', ['aleta'], 'L+5'],
    ['Cubiertas y mástiles', '31/12/2021', 'Se retiran las cubiertas. Los dos mástiles telescópicos estiran las membranas hacia los lados.', ['cubiertas', 'mastilP', 'mastilS'], 'L+6'],
    ['Tensado capas 1 a 3', '03/01/2022', 'Los cables tiran de las esquinas: primero la capa que mira al Sol.', ['t1', 't2', 't3'], 'L+9'],
    ['Tensado capas 4 y 5', '04/01/2022', 'Quedan cinco capas tirantes y separadas: ya hay lado caliente y lado frío.', ['t4', 't5'], 'L+10'],
    ['Espejo secundario', '05/01/2022', 'El trípode de ≈ 7,6 m gira hacia adelante, se endereza y traba.', ['smss'], 'L+11'],
    ['Radiador ADIR', '06/01/2022', 'Se abre el radiador trasero de los instrumentos.', ['adir'], 'L+12'],
    ['Ala de babor (+V2)', '07/01/2022', 'Giran los primeros tres segmentos.', ['alaP'], 'L+13'],
    ['Ala de estribor (−V2)', '08/01/2022', 'Giran los últimos tres: el espejo de 6,5 m está completo.', ['alaS'], 'L+14'],
    ['Configuración operativa', '', 'Terminó el despliegue. Siguen el enfriamiento, la alineación de los 18 segmentos y la llegada a la órbita de L2.', [], 'Final']
  ];
  const dep = { t: ETAPAS.length - 1, play: false, vel: 1 };
  function estadoEn(t) {
    const e = {}; ETAPAS.forEach((q, i) => { const k = lim(t - (i - 1), 0, 1), n = q[3].length; q[3].forEach((c, j) => { const a = j / n, u = n > 1 && c !== 'cubiertas' ? lim((k - a * 0.8) / (1 - 0.8 * (n - 1) / n), 0, 1) : c === 'cubiertas' ? lim(k * 6, 0, 1) : k; e[c] = suave(u); }); }); return e;
  }
  function ponerDespliegue(t) {
    dep.t = lim(t, 0, ETAPAS.length - 1); M.aplicar(estadoEn(dep.t)); for (const id of M.orden) for (const g of M.comps[id].objs) g.visible = est.ver[id] && !g.userData.oculta; pedir();
    const i = Math.min(ETAPAS.length - 1, Math.ceil(dep.t - 1e-6)), s = $('#dT'); if (!s) return; if (document.activeElement !== s || dep.play) s.value = dep.t;
    if (est.tab === 'despliegue') { rot.hidden = false; rot.textContent = `${ETAPAS[i][4]} · ${ETAPAS[i][0]}`; }
    if (dep.ult !== i) { dep.ult = i; $$('#pasos button').forEach((b, k) => { b.className = k === i ? 'ya' : k < i ? 'hecho' : ''; }); $('#dTx').innerHTML = `<b>${ETAPAS[i][0]}</b>${ETAPAS[i][1] ? ' · ' + ETAPAS[i][1] : ''}<br>${ETAPAS[i][2]}`; }
  }
  function uiDespliegue() {
    panel.innerHTML = `<h2>Despliegue en el espacio</h2><p class="chico">El orden y las fechas son los reales del vuelo. Los ángulos, bisagras y tiempos de cada movimiento son aproximados.</p>
    <div class="ficha"><p id="dTx" style="margin:0"></p></div>
    <label class="ctl"><span>Línea de tiempo</span><input type="range" id="dT" min="0" max="${ETAPAS.length - 1}" step="0.005" value="${dep.t}"></label>
    <ol class="pasos" id="pasos">${ETAPAS.map((e, i) => `<li><button data-i="${i}"><time>${e[4]}</time><span>${e[0]}</span></button></li>`).join('')}</ol>
    <h3>¿Chocan las piezas?</h3><p class="chico">Prueba 57 posiciones del recorrido buscando aristas de una pieza que atraviesen caras de otra. No incluye membranas, cables ni los pares unidos por bisagras o encastres.</p><button class="b" id="dCh">Comprobar interferencias</button><p id="dRes" aria-live="polite" style="margin-top:9px"></p>`;
    flot.innerHTML = '<button id="dA" aria-label="Etapa anterior">◀ Etapa</button><button id="dP" class="pri">Reproducir</button><button id="dS" aria-label="Etapa siguiente">Etapa ▶</button><select id="dV" aria-label="Velocidad"><option value="0.25">0,25×</option><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>';
    dep.ult = -1; const tx = () => { $('#dP') && ($('#dP').textContent = dep.play ? 'Pausar' : 'Reproducir'); }; dep.tx = tx;
    $('#dT').oninput = e => { dep.play = false; dep.meta = null; tx(); ponerDespliegue(+e.target.value); };
    $('#dP').onclick = () => { dep.play = !dep.play; dep.meta = null; if (dep.play && dep.t >= ETAPAS.length - 1.001) ponerDespliegue(0); tx(); };
    const ir = i => { i = lim(i, 0, ETAPAS.length - 1); if (i > dep.t && i - dep.t <= 1.001) { dep.meta = i; dep.play = true; } else { dep.play = false; ponerDespliegue(i); } tx(); };
    $('#dS').onclick = () => ir(Math.floor(dep.t + 1e-6) + 1); $('#dA').onclick = () => { dep.meta = null; ir(Math.ceil(dep.t - 1e-6) - 1); }; $('#dV').value = dep.vel; $('#dV').onchange = e => { dep.vel = +e.target.value; };
    $$('#pasos button').forEach(b => b.onclick = () => { dep.play = false; dep.meta = null; tx(); ponerDespliegue(+b.dataset.i); });
    $('#dCh').onclick = async e => { e.target.disabled = true; dep.play = false; tx(); const r = await barrido(k => { const x = $('#dRes'); if (x) x.textContent = 'Comprobando… ' + nf(k * 100, 0) + ' %'; }); if ($('#dRes')) { $('#dRes').innerHTML = r.length ? `<span class="ojoo">Se tocan ${r.length} pares:</span> ` + r.map(x => `${x.a} con ${x.b} (${x.etapas.join(', ')})`).join('; ') : '<span class="ok">Sin interferencias en las 57 posiciones.</span>'; $('#dCh').disabled = false; } };
    ponerDespliegue(dep.t);
  }
  async function barrido(av) {                       // también lo usa la verificación automática
    const antes = dep.t, N = (ETAPAS.length - 1) * 4, ac = {};
    for (let i = 0; i <= N; i++) { M.aplicar(estadoEn(i / 4)); for (const c of M.interferencias()) { const k = c.a + '|' + c.b, n = ETAPAS[Math.ceil(i / 4)][0]; ac[k] = ac[k] || { a: c.a, b: c.b, en: c.en, etapas: [] }; if (!ac[k].etapas.includes(n)) ac[k].etapas.push(n); } if (av) { av(i / N); await new Promise(r => setTimeout(r)); } }
    ponerDespliegue(antes); M.aplicar(estadoEn(antes)); return Object.values(ac);
  }

  /* ================= 3. ÓPTICA ================= */
  const op = { inst: 'NIRCam', dx: 0, dy: 0, l: 2, sop: true, circ: false, frente: 1, anim: false }, gRay = new THREE.Group(); esc.add(gRay); gRay.visible = false;
  const colorL = l => { const t = lim(Math.log(l / 0.6) / Math.log(28 / 0.6), 0, 1); return new THREE.Color().setHSL(0.72 * (1 - t), 0.95, 0.6); };
  let haz3 = null, haz = null, temp = {};
  const luego = (k, f, ms) => { clearTimeout(temp[k]); temp[k] = setTimeout(f, ms); };
  const matRay = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), matFr = new THREE.PointsMaterial({ size: 0.06, transparent: true, depthWrite: false });
  const rayL = new THREE.LineSegments(new THREE.BufferGeometry(), matRay), rayP = new THREE.Points(new THREE.BufferGeometry(), matFr); rayL.frustumCulled = rayP.frustumCulled = false; gRay.add(rayL, rayP);
  function trazarOptica() {
    const c = F.CAMPOS[op.inst], v2 = c.v2 + op.dx * 60, v3 = c.v3 + op.dy * 60; haz = F.trazarHaz(v2, v3, 0.16);
    haz3 = []; for (const s of F.PUPILA.segmentos) for (const [a, b] of [[0, 0], [0.38, 0.2], [-0.38, 0.2], [0, -0.42]]) { const x = s.c[0] + a, y = s.c[1] + b; if (F.enSoporte(x, y)) continue; const r = F.trazarRayo(x, y, v2, v3, haz.zFoco, 11); if (r.ok) { r.lon = [0]; for (let i = 1; i < r.pts.length; i++) r.lon.push(r.lon[i - 1] + Math.hypot(...r.pts[i].map((q, k) => q - r.pts[i - 1][k]))); haz3.push(r); } }
    const p = []; haz3.forEach(r => { for (let i = 1; i < r.pts.length; i++) p.push(...r.pts[i - 1], ...r.pts[i]); });
    rayL.geometry.dispose(); rayL.geometry = new THREE.BufferGeometry(); rayL.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    rayP.geometry.dispose(); rayP.geometry = new THREE.BufferGeometry(); rayP.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(haz3.length * 3), 3)); frente(op.frente);
  }
  function frente(f) {                               // puntos con igual camino óptico = frente de onda
    if (!haz3) return; const d = F.CAMPOS[op.inst], p = rayP.geometry.attributes.position; const u = haz3.map(r => { const o = r.pts[0], b = r.pts[1], e = r.lon[1]; const k = [(b[0] - o[0]) / e, (b[1] - o[1]) / e, (b[2] - o[2]) / e]; return o[0] * k[0] + o[1] * k[1] + o[2] * k[2]; }), u0 = Math.min(...u), tot = Math.max(...haz3.map((r, i) => r.lon[r.lon.length - 1] + u[i] - u0));
    haz3.forEach((r, i) => { const s = lim(f * tot - (u[i] - u0), 0, r.lon[r.lon.length - 1]); let k = 1; while (k < r.lon.length - 1 && r.lon[k] < s) k++; const t = (s - r.lon[k - 1]) / (r.lon[k] - r.lon[k - 1]); p.setXYZ(i, ...r.pts[k].map((q, j) => mezcla(r.pts[k - 1][j], q, t))); }); p.needsUpdate = true; void d; pedir();
  }
  function calcOptica() {
    trazarOptica(); const col = colorL(op.l); matRay.color = col; matFr.color = new THREE.Color(0xffffff);
    const th = F.resolucionAngular(op.l * 1e-6, 6.5), as = haz.rmsArcsec, b = F.CAMPOS[op.inst].banda, fuera = op.l < b[0] || op.l > b[1];
    $('#oNum').innerHTML = `<div><span>θ = 1,22 λ/D</span><b>${nf(th, 3)}″</b></div><div><span>Mancha geométrica (RMS)</span><b>${nf(as, 4)}″</b></div><div><span>Rayos que llegan</span><b>${haz.rayos.length} de ${haz.lanzados}</b></div><div><span>Error de onda del diseño</span><b>${nf(haz.wfe * 1e9, 0)} nm</b></div>`;
    $('#oAv').textContent = fuera ? `${op.inst} trabaja entre ${nf(b[0], 1)} y ${nf(b[1], 1)} µm: a esta longitud de onda no detectaría la luz.` : `Dentro de la banda de ${op.inst} (${nf(b[0], 1)} – ${nf(b[1], 1)} µm).`;
    // diagrama de impactos
    const n = 300, x = lienzo2('oSp', n, n), esA = F.OPTICA.focalEfectiva * F.ARCSEC, cam2 = Math.max(th * 2.6, haz.max / esA * 2.4); x.fillStyle = '#05080b'; x.fillRect(0, 0, n, n);
    x.strokeStyle = '#' + col.getHexString(); x.lineWidth = 2; x.beginPath(); x.arc(n / 2, n / 2, th / cam2 * n, 0, 7); x.stroke(); x.fillStyle = '#ffd45e'; haz.puntos.forEach(q => { x.fillRect(n / 2 + q.dx / esA / cam2 * n - 1, n / 2 - q.dy / esA / cam2 * n - 1, 2.4, 2.4); }); escala(x, n, cam2);
    luego('psf', calcPSF, 60); pedir();
  }
  function calcPSF() {
    if (est.tab !== 'optica') return; const o = { soportes: op.sop }; if (op.circ) o.circular = 6.5; const p = F.psf(op.l * 1e-6, o); pintarPSF('oPs', p, Math.min(F.resolucionAngular(op.l * 1e-6, 6.5) * 22, p.escala * 1000)); const w = F.fwhm(p);
    $('#oFw').innerHTML = `Difracción calculada (FFT 1024²). Ancho a media altura: <b>${nf(w, 3)}″</b>.`;
  }
  function uiOptica() {
    panel.innerHTML = `<h2>El camino de la luz</h2><p class="chico">Cada rayo se calcula cortando las superficies cónicas reales (prescripción publicada del telescopio) y reflejándose según d′ = d − 2(d·n)n.</p>
    <label class="ctl"><span>Instrumento que recibe la luz</span></label><div class="fila" id="oIn">${Object.keys(F.CAMPOS).map(k => `<button class="b" data-k="${k}">${k}</button>`).join('')}</div>
    ${ctlR('oX', 'Dirección de la estrella, horizontal', -2, 2, 0.05, op.dx, v => nf(v, 2) + '′')}${ctlR('oY', 'Dirección de la estrella, vertical', -2, 2, 0.05, op.dy, v => nf(v, 2) + '′')}
    ${ctlR('oL', 'Longitud de onda', 0, 1, 0.002, Math.log(op.l / 0.6) / Math.log(48), v => nf(0.6 * Math.pow(48, v), 2) + ' µm')}<p class="chico" id="oAv"></p>
    ${ctlR('oF', 'Avance del frente de onda', 0, 1, 0.002, op.frente, v => nf(v * 100, 0) + ' %')}
    <div class="cifras" id="oNum"></div><div class="formula">θ ≈ 1,22 · λ / D</div>
    <p class="chico">Vale para una abertura <b>circular</b> de D = 6,5 m. La abertura real, con 18 hexágonos y tres soportes, difracta de otra manera: compará.</p>
    <div class="par"><figure><canvas id="oSp"></canvas><figcaption>Óptica de rayos: impactos en el foco. El círculo es θ.</figcaption></figure><figure><canvas id="oPs"></canvas><figcaption id="oFw">Calculando…</figcaption></figure></div>
    ${chk('oS', 'Incluir los soportes del secundario', op.sop)}${chk('oC', 'Comparar con una abertura circular de 6,5 m', op.circ)}
    <h3>Los cinco pasos</h3><ul><li><b>Primario</b> (cóncavo): junta la luz y la hace converger.</li><li><b>Secundario</b> (convexo): alarga la focal y la manda al hueco central.</li><li><b>Terciario</b> (cóncavo): corrige aberración esférica, coma y astigmatismo. Por eso el sistema es un <b>anastigmático de tres espejos</b>.</li><li><b>Dirección fina</b> (plano): estabiliza la imagen.</li><li><b>Plano focal</b>: cada instrumento mira su propia porción de cielo, a unos 8′ del eje.</li></ul>
    <h3>¿De dónde salen las ocho puntas?</h3><p>Seis nacen de los bordes hexagonales, cada 60°. Dos más débiles, horizontales, las agrega el soporte vertical. Sacá los soportes y mirá cuáles se van.</p>
    <p class="chico">La imagen usa escala logarítmica de cuatro décadas, una sola longitud de onda y espejos perfectos. El dibujo de los rayos llega al foco del telescopio; la óptica interna de cada instrumento no está modelada.</p>`;
    const mk = () => $$('#oIn button').forEach(b => b.classList.toggle('on', b.dataset.k === op.inst)); mk(); $$('#oIn button').forEach(b => b.onclick = () => { op.inst = b.dataset.k; const q = F.CAMPOS[op.inst].banda; if (op.l < q[0] || op.l > q[1]) { op.l = op.inst === 'MIRI' ? 10 : 2; const v = Math.log(op.l / 0.6) / Math.log(48); $('#oL').value = v; $('#oLO').textContent = nf(op.l, 2) + ' µm'; } mk(); calcOptica(); });
    enlazar('oX', v => nf(v, 2) + '′', v => { op.dx = v; calcOptica(); }); enlazar('oY', v => nf(v, 2) + '′', v => { op.dy = v; calcOptica(); });
    enlazar('oL', v => nf(0.6 * Math.pow(48, v), 2) + ' µm', v => { op.l = 0.6 * Math.pow(48, v); calcOptica(); }); enlazar('oF', v => nf(v * 100, 0) + ' %', v => { op.anim = false; $('#oAn').textContent = 'Animar la luz'; op.frente = v; frente(v); });
    $('#oS').onchange = e => { op.sop = e.target.checked; calcPSF(); }; $('#oC').onchange = e => { op.circ = e.target.checked; calcPSF(); };
    flot.innerHTML = '<button id="oAn" class="pri">Animar la luz</button><button data-v="0">Conjunto</button><button data-v="1">Perfil</button><button data-v="2">Foco</button>'; $('#oAn').onclick = () => { op.anim = !op.anim; $('#oAn').textContent = op.anim ? 'Pausar la luz' : 'Animar la luz'; };
    const vs = [[[13, 4, 14], [0, 0, 3]], [[23, 0.4, 3.4], [0, 0, 3.4]], [[4.6, 1.5, 0.6], [0, 0, -0.3]]]; $$('#flotante [data-v]').forEach(b => b.onclick = () => volar(...vs[b.dataset.v])); calcOptica();
  }

  /* ================= 4. ALINEACIÓN ================= */
  const al = { seg: 0, a: F.alineacionNula(), l: 2, ex: true, an: null, etapa: -1 };
  let sem = 7; const azar = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647 * 2 - 1; };
  const desal = () => F.PUPILA.segmentos.map(() => ({ piston: azar() * 1.8e-6, tip: azar() * 1.9, tilt: azar() * 1.9 }));
  const PASOS = [
    ['Recién desplegado', 'Dieciocho telescopios sueltos: cada segmento forma su propia imagen de la estrella, en cualquier lado.', () => desal()],
    ['Identificar y ordenar', 'Se mueve de a un segmento para saber qué punto es de quién, y se acomodan los 18 en forma de hexágono.', () => F.PUPILA.segmentos.map((s, i) => ({ piston: al.a[i].piston, tip: s.c[1] * 0.72, tilt: s.c[0] * 0.72 }))],
    ['Apilar', 'Los 18 puntos se superponen. La óptica de rayos ya da "perfecto", pero la imagen sigue siendo ancha: los pistones no coinciden.', () => al.a.map(q => ({ piston: q.piston, tip: 0, tilt: 0 }))],
    ['Fase gruesa', 'Se corrigen los escalones entre segmentos hasta una fracción de micrómetro.', () => al.a.map(q => ({ piston: q.piston * 0.11, tip: 0, tilt: 0 }))],
    ['Fase fina', 'Los 18 actúan como un único espejo: la luz interfiere a favor y la imagen llega al límite de difracción.', () => F.alineacionNula()]
  ];
  function aplicarSeg() { F.PUPILA.segmentos.forEach((s, i) => { const g = M.comps['seg_' + s.n].objs[0], q = al.a[i], on = est.tab === 'alineacion' && al.ex, c = g.userData.centro; g.rotation.set(0, 0, 0); g.position.set(0, 0, 0); if (on) { const rx = q.tip * 0.075, ry = -q.tilt * 0.075, e = new THREE.Euler(rx, ry, 0), p = c.clone().applyEuler(e); g.rotation.copy(e); g.position.set(c.x - p.x, c.y - p.y, c.z - p.z + q.piston * 1.1e5); } const h = M.comps.actuadores.objs[i]; h.rotation.copy(g.rotation); h.position.copy(g.position); }); pedir(); }
  function calcAlin(rapido) {
    const L = al.l * 1e-6, p = F.psf(L, rapido ? { n: 128, m: 512, alineacion: al.a } : { n: 256, m: 1024, alineacion: al.a }); if (!$('#aPs')) return;
    const mx = Math.max(...al.a.map(q => Math.hypot(q.tip, q.tilt))) * 2, campo = Math.min(Math.max(1.1 * L / 2e-6, mx * 2.3 + 0.8), p.escala * p.m * 0.98); pintarPSF('aPs', p, campo);
    const n = 300, x = lienzo2('aGe', n, n); x.fillStyle = '#05080b'; x.fillRect(0, 0, n, n); al.a.forEach((q, i) => { x.beginPath(); x.arc(n / 2 + 2 * q.tilt / campo * n, n / 2 - 2 * q.tip / campo * n, i === al.seg ? 6 : 4, 0, 7); x.fillStyle = i === al.seg ? '#00E5FF' : '#ffd45e'; x.fill(); }); escala(x, n, campo);
    // mapa del frente de onda
    const w = lienzo2('aFr', n, n), im = w.createImageData(n, n), lado = 6.8; let m = 0; for (const q of al.a) m = Math.max(m, 2 * Math.abs(q.piston) + 2 * 0.76 * Math.hypot(q.tip, q.tilt) * F.ARCSEC); m = Math.max(m, 5e-8);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = (i + 0.5) / n * lado - lado / 2, Y = lado / 2 - (j + 0.5) / n * lado, s = F.segmentoEn(X, Y), o = (j * n + i) * 4; let c = [5, 8, 11]; if (s >= 0) { const v = lim(F.opdSegmento(al.a[s], F.PUPILA.segmentos[s], X, Y) / m, -1, 1); c = v < 0 ? [mezcla(235, 40, -v), mezcla(238, 110, -v), mezcla(240, 235, -v)] : [mezcla(235, 235, v), mezcla(238, 90, v), mezcla(240, 40, v)]; } im.data.set([...c, 255], o); }
    w.putImageData(im, 0, 0); const g = F.PUPILA.segmentos[al.seg].v; w.strokeStyle = '#00E5FF'; w.lineWidth = 3; w.beginPath(); g.forEach((q, k) => w[k ? 'lineTo' : 'moveTo']((q[0] + lado / 2) / lado * n, (lado / 2 - q[1]) / lado * n)); w.closePath(); w.stroke();
    $('#aNum').innerHTML = `<div><span>Error de onda (RMS)</span><b>${p.wfeRms < 1e-6 ? nf(p.wfeRms * 1e9, 0) + ' nm' : nf(p.wfeRms * 1e6, 2) + ' µm'}</b></div><div><span>Razón de Strehl</span><b>${nf(p.strehl, 3)}</b></div>`; $('#aEsc').textContent = `Frente de onda: azul adelantado, rojo atrasado, ± ${m < 1e-6 ? nf(m * 1e9, 0) + ' nm' : nf(m * 1e6, 1) + ' µm'}.`;
  }
  const fP = v => nf(v, 2) + ' µm', fT = v => nf(v, 2) + '″';
  function uiAlin() {
    const q = al.a[al.seg]; $('#aSe').value = al.seg; for (const [k, v, f] of [['aP', q.piston * 1e6, fP], ['aT', q.tip, fT], ['aI', q.tilt, fT]]) { $('#' + k).value = v; $('#' + k + 'O').textContent = f(v); }
    $$('#aPa button').forEach((b, i) => { b.className = i === al.etapa ? 'ya' : ''; }); $('#aTx').textContent = al.etapa >= 0 ? PASOS[al.etapa][1] : 'Elegí un segmento y movelo, o recorré la alineación real paso a paso.'; calcAlin();
  }
  function irPaso(k) { al.etapa = k; if (k === 0) sem = 7 + ((Math.random() * 1e6) | 0); const b = PASOS[k][2](), a = al.a; if (quieto) { al.a = b; aplicarSeg(); uiAlin(); return; } al.an = { a, b, t: 0 }; }
  function uiAlineacion() {
    panel.innerHTML = `<h2>Dieciocho espejos, uno solo</h2><p id="aTx"></p><ol class="pasos" id="aPa">${PASOS.map((p, i) => `<li><button data-i="${i}"><time>Paso ${i + 1}</time><span>${p[0]}</span></button></li>`).join('')}</ol>
    <div class="cifras" id="aNum"></div>
    <div class="par"><figure><canvas id="aGe"></canvas><figcaption>Óptica geométrica: a dónde apunta cada segmento.</figcaption></figure><figure><canvas id="aPs"></canvas><figcaption>Óptica ondulatoria: la imagen que se forma (FFT, escala logarítmica).</figcaption></figure></div>
    <figure style="max-width:230px"><canvas id="aFr"></canvas><figcaption id="aEsc"></figcaption></figure>
    <h3>Mover un segmento</h3><div class="fila"><select id="aSe" aria-label="Segmento">${F.PUPILA.segmentos.map((s, i) => `<option value="${i}">Segmento ${s.n}</option>`).join('')}</select><button class="b" id="aCe">Poner en cero</button></div>
    ${ctlR('aP', 'Pistón (adelante–atrás)', -2, 2, 0.01, 0, fP)}${ctlR('aT', 'Inclinación vertical', -2, 2, 0.01, 0, fT)}${ctlR('aI', 'Inclinación horizontal', -2, 2, 0.01, 0, fT)}
    ${ctlR('aL', 'Longitud de onda', 1, 5, 0.05, al.l, v => nf(v, 2) + ' µm')}${chk('aEx', 'Exagerar el movimiento en el modelo 3D', al.ex)}
    <p class="chico">En el 3D, los giros se ven unas 15.000 veces mayores y los pistones 110.000 veces: los reales serían invisibles.</p>
    <h3>Rayos u ondas</h3><p><b>Óptica geométrica:</b> la luz son rectas. Alcanza con que los 18 rayos caigan en el mismo punto. No sabe nada del pistón: un segmento 1 µm más atrás apunta igual de bien.</p><p><b>Óptica ondulatoria:</b> la luz llega como onda y las 18 contribuciones se suman con su fase. Un pistón de λ/4 alarga el camino λ/2 (ida y vuelta) y ese segmento resta en vez de sumar.</p><p class="chico">La razón de Strehl compara el pico de la imagen con el de un espejo perfecto. Se considera "limitado por difracción" a partir de 0,8.</p>
    <p class="chico">No incluye deformación propia de cada segmento, curvatura ni corrimientos laterales. Los valores iniciales son aleatorios y didácticos, no los medidos en vuelo.</p>`;
    $('#aSe').onchange = e => { al.seg = +e.target.value; uiAlin(); }; $('#aCe').onclick = () => { al.a[al.seg] = { piston: 0, tip: 0, tilt: 0 }; aplicarSeg(); uiAlin(); };
    const mov = (id, k, u, f) => enlazar(id, f, v => { al.etapa = -1; al.a[al.seg][k] = v * u; aplicarSeg(); luego('al', () => calcAlin(true), 20); }, () => { clearTimeout(temp.al); calcAlin(); }); mov('aP', 'piston', 1e-6, fP); mov('aT', 'tip', 1, fT); mov('aI', 'tilt', 1, fT);
    enlazar('aL', v => nf(v, 2) + ' µm', v => { al.l = v; luego('al', () => calcAlin(true), 20); }, () => { clearTimeout(temp.al); calcAlin(); }); $('#aEx').onchange = e => { al.ex = e.target.checked; aplicarSeg(); };
    $$('#aPa button').forEach(b => b.onclick = () => irPaso(+b.dataset.i)); flot.innerHTML = '<button id="aD">Desalinear</button><button id="aN" class="pri">Siguiente paso</button>'; $('#aD').onclick = () => irPaso(0); $('#aN').onclick = () => irPaso((al.etapa + 1) % PASOS.length); aplicarSeg(); uiAlin();
  }

  /* ================= 5. TÉRMICA ================= */
  const te = Object.assign({}, F.TERMICA, { potencia: 1334, Q: 65, Tc: 6, Th: 300 }); const colT = T => { const q = pal(0.12 + 0.88 * lim(Math.log(T / 25) / Math.log(400 / 25), 0, 1)); return new THREE.Color().setRGB(q[0] / 255, q[1] / 255, q[2] / 255, THREE.SRGBColorSpace); };
  function calcTermica() {
    const r = F.escudoTermico(te), t = {}, A = M.medidasEscudo().area; r.T.forEach((T, i) => { t['capa' + (i + 1)] = colT(T); });
    // piezas que el modelo NO calcula: se pintan con la temperatura documentada
    M.orden.forEach(id => { if (t[id]) return; const s = M.comps[id].sub; t[id] = id === 'miri' ? colT(7) : id === 'bus' ? colT(300) : ['panel', 'antena', 'crio', 'torre'].includes(id) || s === 'escudo' ? new THREE.Color(0x4a555c) : colT(45); }); est.termico = t; cache.clear(); pintar();
    $('#tTa').innerHTML = r.T.map((T, i) => `<tr><td><i class="m" style="background:#${colT(T).getHexString()}"></i>Capa ${i + 1}</td><td class="n"><b>${nf(T, 0)} K</b></td><td class="n">${nf(T - 273.15, 0)} °C</td><td class="n">${r.lateral[i] >= 0.1 ? nf(r.lateral[i], 1) : nf(r.lateral[i], 3)}</td></tr>`).join('');
    $('#tFl').innerHTML = `Llegan <b>${nf(r.incidente, 0)} W/m²</b>: se reflejan ${nf(r.reflejado, 0)} y se absorben ${nf(r.absorbido, 0)}. La capa 1 emite ${nf(r.frente, 0)} de vuelta al Sol y sólo ${nf(r.entre[0], 1)} pasan a la capa 2. Hacia el telescopio salen <b>${nf(r.fondo * 1000, 0)} mW/m²</b>. En los ${nf(A, 0)} m² dibujados: de ${nf(r.incidente * A / 1000, 0)} kW a ${nf(r.fondo * A, 1)} W.`;
    const W = 640, H = 330, y = i => 262 - i * 48, fl = v => lim(1.5 + 3.2 * Math.log10(1 + v * 10), 1.5, 14); let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Flujos de calor entre las cinco capas"><defs><marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="context-stroke"/></marker></defs><rect width="${W}" height="${H}" fill="#05080b"/>`;
    const fle = (a, b, c, d, w, k) => { s += `<path d="M${a} ${b}L${c} ${d}" stroke="${k}" stroke-width="${w}" marker-end="url(#fl)"/>`; };
    r.T.forEach((T, i) => { const c = '#' + colT(T).getHexString(), a = 14 * (i - 2); s += `<path d="M60 ${y(i) - a}Q300 ${y(i) + a * 0.5} 540 ${y(i) - a}" fill="none" stroke="${c}" stroke-width="7"/><text x="8" y="${y(i) - a + 8}" fill="#c8d4dc" font-size="24">${i + 1}</text>`; });
    fle(200, 326, 200, y(0) + 14, fl(r.incidente), '#ffd45e'); fle(262, y(0) + 14, 262, 326, fl(r.reflejado), '#ffeebb'); s += '<text x="278" y="318" fill="#a8b5bd" font-size="22">refleja</text>'; fle(376, y(0) + 14, 376, 326, fl(r.frente), '#ff7a3d');
    r.entre.forEach((q, i) => fle(300, y(i) - 9, 300, y(i + 1) + 12, fl(q), '#ff9d5c')); r.lateral.forEach((q, i) => { if (q > 1e-3) fle(546, y(i) - 14 * (i - 2) - 4, 546 + 40, y(i) - 14 * (i - 2) - 9, fl(q), '#9fc4ff'); }); fle(300, y(4) - 9, 300, y(4) - 40, fl(r.fondo), '#7dd3fc');
    $('#tSv').innerHTML = s + `<g fill="#a8b5bd" font-size="22"><text x="112" y="318">llega</text><text x="394" y="318">emite</text><text x="318" y="34">al telescopio</text><text x="528" y="322">al costado</text></g></svg>`;
    const c = F.carnot(te.Q / 1000, te.Tc, te.Th); $('#tCa').innerHTML = `Para sacar ${nf(te.Q, 0)} mW a ${nf(te.Tc, 1)} K y soltarlos a ${nf(te.Th, 0)} K, el mínimo teórico es <b>${nf(c, 1)} W</b>. El equipo real usa cientos de watts: a estas temperaturas las máquinas quedan lejos del ideal.`;
  }
  function uiTermica() {
    panel.innerHTML = `<h2>Del calor del Sol al frío del espacio</h2><p class="chico">Balance por metro cuadrado entre cinco láminas grises. Los colores del escudo son <b>calculados</b>; el telescopio y la plataforma usan temperaturas documentadas, y en gris va lo que no tiene dato.</p>
    <div class="formula">P = ε σ A T⁴</div><figure id="tSv"></figure><p id="tFl"></p>
    <h3>Calculado por el modelo</h3><table><thead><tr><th>Capa</th><th class="n">T</th><th class="n"></th><th class="n">Escapa al costado, W/m²</th></tr></thead><tbody id="tTa"></tbody></table>
    ${ctlR('tP', 'Potencia solar incidente', 200, 2600, 1, te.potencia, v => nf(v, 0) + ' W/m²')}${ctlR('tA', 'Absortancia solar de la capa 1 (α)', 0.05, 1, 0.01, te.alfa, v => nf(v, 2))}${ctlR('tE', 'Emisividad de la cara al Sol (ε)', 0.05, 1, 0.01, te.epsSol, v => nf(v, 2))}${ctlR('tL', 'Emisividad del aluminio (ε)', 0.01, 0.3, 0.005, te.epsAl, v => nf(v, 3))}${ctlR('tF', 'Calor que escapa por los costados', 0, 0.95, 0.005, te.fuga, v => nf(v * 100, 0) + ' %')}${ctlR('tG', 'Inclinación respecto del Sol', -5, 45, 1, te.angulo, v => nf(v, 0) + '°')}
    <div class="fila"><button class="b" id="tK">Ajustar costados para capa 5 = 40 K</button><button class="b" id="tR">Valores iniciales</button></div>
    <p class="chico">α = 0,47 y ε = 0,72 para la capa 1 provienen de un estudio de NASA (Origins). La emisividad del aluminio y la fracción que escapa son <b>valores didácticos</b>, no medidos. Llevá el escape a cero y mirá cuánto se calienta la capa 5: por eso las capas se abren como un abanico.</p>
    <h3>Documentado (no calculado acá)</h3><table class="datos"><tr><td>Lado caliente, NASA</td><td>hasta 358 K (85 °C)</td></tr><tr><td>Lado frío, NASA</td><td>≈ 40 K (−233 °C)</td></tr><tr><td>Capa 1, máximo de modelos térmicos</td><td>383 K (110 °C)</td></tr><tr><td>Capa 5, mínimo de modelos térmicos</td><td>36 K (−236 °C)</td></tr><tr><td>Telescopio</td><td>por debajo de 50 K</td></tr><tr><td>MIRI</td><td>por debajo de 7 K</td></tr></table>
    <h3>Dos formas de enfriar</h3><p><b>Pasiva:</b> sombra y radiadores mirando al espacio profundo. No gasta energía y alcanza para ≈ 40 K.</p><p><b>Activa, sólo para MIRI:</b> un compresor preenfría helio a ≈ 18 K y una expansión Joule–Thomson lo lleva a ≈ 6 K.</p>
    ${ctlR('tQ', 'Calor a extraer de MIRI', 5, 200, 1, te.Q, v => nf(v, 0) + ' mW')}${ctlR('tC', 'Temperatura fría', 4, 20, 0.1, te.Tc, v => nf(v, 1) + ' K')}<p id="tCa"></p>
    <p class="chico">Límites: láminas infinitas y uniformes, propiedades que no cambian con la temperatura (la emisividad real del aluminio baja al enfriarse), sin bordes ni cables.</p>`;
    const e = (id, k, f) => enlazar(id, f, v => { te[k] = v; luego('te', calcTermica, 15); }); e('tP', 'potencia', v => nf(v, 0) + ' W/m²'); e('tA', 'alfa', v => nf(v, 2)); e('tE', 'epsSol', v => nf(v, 2)); e('tL', 'epsAl', v => nf(v, 3)); e('tF', 'fuga', v => nf(v * 100, 0) + ' %'); e('tG', 'angulo', v => nf(v, 0) + '°'); e('tQ', 'Q', v => nf(v, 0) + ' mW'); e('tC', 'Tc', v => nf(v, 1) + ' K');
    $('#tK').onclick = () => { te.fuga = F.calibrarFuga(40, te); $('#tF').value = te.fuga; $('#tFO').textContent = nf(te.fuga * 100, 0) + ' %'; calcTermica(); }; $('#tR').onclick = () => { Object.assign(te, F.TERMICA, { potencia: 1334, Q: 65, Tc: 6 }); uiTermica(); };
    flot.innerHTML = '<button data-v="0">Lado frío</button><button data-v="1">Lado caliente</button><button data-v="2">Perfil</button>'; const vs = [[[14, 9, 20], [0, -2.3, -0.6]], [[11, -19, 14], [0, -4.6, -0.7]], [[24, -2.6, 9], [0, -3.4, -0.6]]]; $$('#flotante button').forEach(b => b.onclick = () => volar(...vs[b.dataset.v])); calcTermica();
  }

  /* ================= 6. ÓRBITA ================= */
  let orb = null; const kUA = F.UA / 1e8;           // 1 unidad de escena = 100.000 km
  function crearOrbita() {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x030508); s.environment = esc.environment; s.add(estrellas(2000, 400, 1.4 * Math.min(devicePixelRatio, 2)));
    const c = new THREE.PerspectiveCamera(40, 1, 0.1, 1200), k = new extra.OrbitControls(c, lienzo); k.enableDamping = !quieto; k.enabled = false; k.minDistance = 4; k.maxDistance = 150; k.addEventListener('change', pedir);
    const l = new THREE.DirectionalLight(0xfff2dd, 3); l.position.set(-50, 0, 0); s.add(l, new THREE.AmbientLight(0x8899aa, 0.5));
    const texto = (t, col, h) => { const q = document.createElement('canvas').getContext('2d'); q.canvas.width = 512; q.canvas.height = 96; q.font = '600 54px Inter,sans-serif'; q.fillStyle = col; q.textAlign = 'center'; q.fillText(t, 256, 64); const x = new THREE.CanvasTexture(q.canvas); x.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: x, depthTest: false, transparent: true })); o.scale.set(h * 5.33, h, 1); return o; };
    const xL = F.L2(), pos = q => V((q[0] - xL) * kUA, q[2] * kUA, -q[1] * kUA), tierra = V((1 - F.mu - xL) * kUA, 0, 0);
    const T = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 })); T.position.copy(tierra); s.add(T);
    const anillo = (r, col) => { const p = []; for (let i = 0; i <= 128; i++) p.push(V(r * Math.cos(i * Math.PI / 64), 0, r * Math.sin(i * Math.PI / 64))); return new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.55 })); };
    const lu = anillo(3.844, 0x8d9da7); lu.position.copy(tierra); s.add(lu); const eje = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-40, 0, 0), V(14, 0, 0)]), new THREE.LineDashedMaterial({ color: 0xf5b833, dashSize: 0.5, gapSize: 0.35 })); eje.computeLineDistances(); s.add(eje);
    const p2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xf5b833 })); s.add(p2);
    for (const [t, col, p] of [['L2', '#F5B833', V(0, -0.95, 0)], ['Tierra', '#7db4ff', tierra.clone().add(V(0, -1.2, 0))], ['Luna (órbita)', '#8d9da7', tierra.clone().add(V(0, 0.7, -4.6))], ['← al Sol', '#ffd98a', tierra.clone().add(V(-5.6, 0.9, 0))]]) { const o = texto(t, col, t.length > 14 ? 1.05 : 1.15); o.position.copy(p); s.add(o); }
    const tray = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x00e5ff })), libre = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff6e40 })); tray.frustumCulled = libre.frustumCulled = false; s.add(tray, libre);
    const nave = new THREE.Group(), mini = M.raiz.clone(true); mini.traverse(o => { if (o.isMesh) o.material = o.material; }); mini.scale.setScalar(0.085); mini.position.y = 0.3; nave.add(mini); s.add(nave);
    const fl = {}; for (const [n, col] of [['sol', 0xffd45e], ['centrifuga', 0xc58bff], ['tierra', 0x4aa8ff], ['coriolis', 0x3ddc97]]) { fl[n] = new THREE.ArrowHelper(V(1, 0, 0), V(), 1, col, 0.5, 0.28); s.add(fl[n]); }
    c.position.set(9, 10, 24); k.target.set(-3.5, 0, 0); orb = { s, c, k, pos, tray, libre, nave, mini, fl, xL, z0: 0.002, pitch: 0, t: 0, play: true, vec: true, km: 0, dias: 0 };
  }
  function calcOrbita() {
    const h = F.halo(orb.z0, [1.008, 0.012]); if (!h) return; const N = 1440, p = F.propagar(h.s0, h.periodo, N); orb.h = h; orb.p = p; orb.tray.geometry.dispose(); orb.tray.geometry = new THREE.BufferGeometry().setFromPoints(p.tray.map(orb.pos));
    const q = p.tray, km = F.UA / 1e3, r = q.map(s => Math.hypot(s[0] - orb.xL, s[1], s[2]) * km), ay = Math.max(...q.map(s => Math.abs(s[1]))) * km, az = Math.max(...q.map(s => Math.abs(s[2]))) * km, m = v => nf(v / 1000, 0) + ' mil km';
    $('#rNum').innerHTML = `<div><span>Período</span><b>${nf(h.periodo * F.TU / 86400, 1)} días</b></div><div><span>Tierra – L2</span><b>${nf((orb.xL - 1 + F.mu) * km / 1e6, 3)} M km</b></div><div><span>Distancia a L2</span><b>${nf(Math.min(...r) / 1000, 0)} a ${m(Math.max(...r))}</b></div><div><span>Amplitud Y / Z</span><b>${nf(ay / 1000, 0)} / ${m(az)}</b></div>`;
    $('#rMet').innerHTML = `<tr><td>Estado inicial (adimensional)</td><td>x = ${h.s0[0].toFixed(10)}<br>z = ${h.s0[2].toFixed(5)}<br>v<sub>y</sub> = ${h.s0[4].toFixed(10)}<br>y = v<sub>x</sub> = v<sub>z</sub> = 0</td></tr><tr><td>μ</td><td>${F.mu.toExponential(6)}</td></tr><tr><td>Corrección diferencial</td><td>${h.iteraciones} iteraciones, error final ${h.error.toExponential(1)}</td></tr><tr><td>Integrador</td><td>Runge–Kutta 4, ${N} pasos de ${nf(p.h * F.TU / 3600, 1)} h</td></tr><tr><td>Deriva de Jacobi</td><td>${p.deriva.toExponential(1)} (C = ${p.C0.toFixed(6)})</td></tr>`; soltar(); anual();
  }
  function soltar() {                                 // sin correcciones: un desvío inicial crece
    if (!orb.km) { orb.libre.geometry.setFromPoints([]); $('#rLi').textContent = ''; orb.libre.visible = false; return; } orb.libre.visible = true;
    let s = orb.h.s0.slice(); s[0] += orb.km * 1e3 / F.UA; const h = orb.h.periodo / 720, pts = [orb.pos(s)]; let sale = null, r = orb.h.s0.slice(); for (let i = 1; i < 720 * 3; i++) { s = F.rk4(s, h); r = F.rk4(r, h); const v = orb.pos(s); if (v.length() > 45) break; pts.push(v); if (!sale && Math.hypot(s[0] - r[0], s[1] - r[1], s[2] - r[2]) * F.UA / 1e3 > 1e5) sale = i * h * F.TU / 86400; }
    orb.libre.geometry.dispose(); orb.libre.geometry = new THREE.BufferGeometry().setFromPoints(pts); $('#rLi').innerHTML = sale ? `Con ${nf(orb.km, 0)} km de error inicial, se aparta 100.000 km de la órbita a los <b>${nf(sale, 0)} días</b>.` : 'No llega a apartarse 100.000 km en tres períodos.'; pedir();
  }
  function anual() {                                  // vista inercial: un año, distancia Tierra–Webb ×12
    const n = 300, x = lienzo2('rAn', n, n), R = 92, c = n / 2; x.fillStyle = '#05080b'; x.fillRect(0, 0, n, n); x.strokeStyle = '#4aa8ff'; x.lineWidth = 2; x.beginPath(); x.arc(c, c, R, 0, 7); x.stroke(); x.fillStyle = '#ffd45e'; x.beginPath(); x.arc(c, c, 8, 0, 7); x.fill(); x.strokeStyle = '#00E5FF'; x.beginPath(); const N = orb.p.tray.length - 1;
    for (let i = 0; i <= 720; i++) { const a = i / 720 * 2 * Math.PI, k = (a / orb.h.periodo % 1) * N, q = orb.p.tray[Math.floor(k)], dx = (q[0] - 1) * 24, dy = q[1] * 24, X = 1 + dx, Y = dy, u = X * Math.cos(a) - Y * Math.sin(a), v = X * Math.sin(a) + Y * Math.cos(a); x[i ? 'lineTo' : 'moveTo'](c + u * R, c - v * R); } x.stroke();
  }
  function moverNave() {
    if (!orb.p) return; const N = orb.p.tray.length - 1, s = orb.p.tray[Math.floor(orb.t * N) % N], p = orb.pos(s), o = orb.nave; o.position.copy(p);
    // el eje −V3 (cara caliente) mira al Sol, que está en −x; el cabeceo inclina el conjunto
    o.quaternion.setFromUnitVectors(V(0, 1, 0), V(1, 0, 0)); orb.mini.rotation.x = orb.pitch * Math.PI / 180;
    const f = F.fuerzas(s), dir = v => V(v[0], v[2], -v[1]), mm = v => Math.hypot(...v) * 1000, esc2 = { sol: 0.62, centrifuga: 0.62, tierra: 9, coriolis: 9 };
    for (const k in orb.fl) { const a = orb.fl[k], d = dir(f[k]), L = d.length() * 1000 * esc2[k]; a.visible = orb.vec && L > 0.02; if (a.visible) { a.position.copy(p); a.setDirection(d.normalize()); a.setLength(L, Math.min(0.5, L * 0.35), Math.min(0.28, L * 0.2)); } }
    const t = $('#rVe'); if (t) t.innerHTML = [['sol', 'Gravedad del Sol', 0xffd45e], ['centrifuga', 'Centrífuga (marco rotante)', 0xc58bff], ['tierra', 'Gravedad de Tierra + Luna', 0x4aa8ff], ['coriolis', 'Coriolis (marco rotante)', 0x3ddc97]].map(q => `<tr><td><i class="m" style="background:#${q[2].toString(16).padStart(6, '0')}"></i>${q[1]}</td><td class="n"><b>${nf(mm(f[q[0]]), 3)}</b></td></tr>`).join(''); const d = $('#rDi'); if (d) d.textContent = nf(orb.t * orb.h.periodo * F.TU / 86400, 0); pedir();
  }
  function uiOrbita() {
    if (!orb) { pintar(); crearOrbita(); } panel.innerHTML = `<h2>Bailar alrededor de L2</h2><p>El Webb no está quieto en L2: da vueltas alrededor de ese punto vacío, siempre con el escudo hacia el Sol.</p><div class="cifras" id="rNum"></div>
    ${ctlR('rZ', 'Tamaño de la órbita', 0.0008, 0.0026, 0.0001, orb.z0, v => 'z₀ = ' + nf(v * F.UA / 1e6, 0) + ' mil km')}${ctlR('rP', 'Cabeceo del telescopio', -5, 45, 1, orb.pitch, v => nf(v, 0) + '°')}
    <h3>Aceleraciones sobre el telescopio</h3><p class="chico">En mm/s², día <span id="rDi">0</span>. Las flechas de Tierra y Coriolis están ampliadas 15 veces respecto de las otras dos.</p><table><tbody id="rVe"></tbody></table>${chk('rV', 'Mostrar los vectores', orb.vec)}
    <h3>¿Por qué no se queda en L2?</h3><ul><li><b>Es inestable.</b> L2 es como el asiento de una silla de montar: un desvío se multiplica por 2,7 cada <b>${nf(F.tiempoInestabilidad() / 86400, 0)} días</b> (calculado). Hay que corregir con los propulsores en cualquier caso.</li><li><b>Sol todo el tiempo.</b> En L2 exacto la Tierra taparía parte del Sol. Una órbita amplia evita las sombras y el panel nunca se apaga.</li><li><b>Es más barato llegar.</b> Una órbita grande cuesta menos combustible que frenar justo en el punto.</li></ul>
    ${ctlR('rK', 'Soltarlo sin correcciones, con un error de', 0, 1000, 10, orb.km, v => v ? nf(v, 0) + ' km' : 'no')}<p id="rLi"></p>
    <h3>Un año visto desde afuera</h3><figure style="max-width:240px"><canvas id="rAn"></canvas><figcaption>Sol, órbita terrestre (azul) y Webb (cian). Distancia Tierra–Webb ampliada 24 veces: ilustración.</figcaption></figure>
    <h3>Método</h3><p class="chico">Problema restringido circular de tres cuerpos: Sol y Tierra+Luna en círculo, telescopio sin masa. La simulación gira junto con la Tierra. Una corrección diferencial busca el estado que cruza el plano y = 0 en ángulo recto; por simetría, esa órbita se cierra.</p><table class="datos" id="rMet"></table>
    <p class="chico"><b>Real, según NASA y STScI:</b> distancia a L2 entre 250 y 832 mil km, hasta 520 mil km fuera de la eclíptica, ≈ 6 meses de período. El Webb sigue una <i>cuasi</i>-halo que no se cierra. Acá no se incluyen la excentricidad terrestre, la Luna por separado ni la presión de la luz. El telescopio y la Tierra están dibujados mucho más grandes que su escala.</p>`;
    enlazar('rZ', v => 'z₀ = ' + nf(v * F.UA / 1e6, 0) + ' mil km', v => { orb.z0 = v; luego('or', () => { calcOrbita(); moverNave(); }, 30); }); enlazar('rP', v => nf(v, 0) + '°', v => { orb.pitch = v; moverNave(); }); enlazar('rK', v => v ? nf(v, 0) + ' km' : 'no', v => { orb.km = v; luego('so', soltar, 40); }); $('#rV').onchange = e => { orb.vec = e.target.checked; moverNave(); };
    flot.innerHTML = `<button id="rG" class="pri">${orb.play ? 'Pausar' : 'Reproducir'}</button><button data-v="0">Conjunto</button><button data-v="1">Desde el norte</button><button data-v="2">Desde la Tierra</button><button data-v="3">Telescopio</button>`; $('#rG').onclick = e => { orb.play = !orb.play; e.target.textContent = orb.play ? 'Pausar' : 'Reproducir'; };
    const vs = [[[9, 10, 24], [-3.5, 0, 0]], [[-3.5, 34, 0.01], [-3.5, 0, 0]], [[-24, 3, 0.5], [0, 0, 0]]], fov = () => (orb.c.aspect < 1.1 ? 1.35 / orb.c.aspect : 1); const pon = (p, t) => { const T = V(...t); orb.c.position.copy(V(...p).sub(T).multiplyScalar(fov()).add(T)); orb.k.target.copy(T); orb.k.update(); pedir(); };
    $$('#flotante [data-v]').forEach(b => b.onclick = () => { if (b.dataset.v === '3') { orb.play = false; $('#rG').textContent = 'Reproducir'; const p = orb.nave.position; pon([p.x - 2, p.y + 2.4, p.z + 4.5], p.toArray()); } else pon(...vs[b.dataset.v]); }); if (!orb.lista) { orb.lista = true; medir(); pon(...vs[0]); } calcOrbita(); moverNave();
  }

  /* ================= 7. VALIDACIÓN ================= */
  function medidas() {
    const e = M.medidasEscudo(), vs = F.PUPILA.segmentos.flatMap(s => s.v), D = 2 * Math.max(...vs.map(v => Math.hypot(...v))), s0 = F.PUPILA.segmentos[0].v, ancho = s0[2][1] - s0[0][1], p = F.psf(1.99e-6), h = F.halo(0.002, [1.008, 0.012]), T = F.escudoTermico({}).T, est0 = M.actual, cl = F.fwhm(p);
    const q = F.propagar(h.s0, h.periodo, 1440).tray, km = F.UA / 1e3; const b = [];
    const f = (n, v, r, u, d, tol, tipo, nota) => b.push({ n, v, r, u, d, dif: r ? (v - r) / r * 100 : null, ok: r ? Math.abs(v / r - 1) * 100 <= tol : true, tipo, nota });
    f('Segmentos del primario', M.orden.filter(i => i.startsWith('seg_')).length, 18, '', 0, 0, 'V'); f('Capas del escudo', M.orden.filter(i => /^capa\d$/.test(i)).length, 5, '', 0, 0, 'V');
    f('Diámetro circunscripto del primario', D, 6.603464, 'm', 3, 0.5, 'V', 'STPSF; NASA redondea a 6,5 m'); f('Ancho de un segmento', ancho, 1.32, 'm', 3, 1.5, 'V', 'borde óptico útil'); f('Área colectora libre', p.area, 25.44, 'm²', 2, 2, 'C', 'medida en vuelo');
    f('Largo de los brazos del secundario', M.Lbrazo, 7.6, 'm', 2, 3, 'A'); f('Largo del escudo', e.largo, 21.197, 'm', 2, 1, 'A'); f('Ancho del escudo', e.ancho, 14.162, 'm', 2, 1, 'A');
    f('Focal efectiva trazada', F.focalEfectivaTrazada(), 131.4, 'm', 1, 2, 'C', 'con la prescripción redondeada'); f('Ancho de la imagen en F200W', cl, 0.064, '″', 3, 6, 'C', 'STScI: 0,064″ simulado y 0,066″ medido');
    f('Capa 1 del escudo', T[0], 358, 'K', 0, 8, 'C', 'NASA, lado caliente'); f('Capa 5 del escudo', T[4], 40, 'K', 0, 10, 'C', 'parámetros didácticos sin ajustar');
    f('Distancia Tierra – L2', (F.L2() - 1 + F.mu) * km / 1e6, 1.5, 'M km', 3, 2, 'C'); f('Período de la órbita', h.periodo * F.TU / 86400, 182.6, 'días', 0, 5, 'C', '"unos 6 meses"'); f('Amplitud Y', Math.max(...q.map(s => Math.abs(s[1]))) * km / 1000, null, 'mil km', 0, 0, 'C', 'límite de vuelo: 832'); f('Amplitud Z', Math.max(...q.map(s => Math.abs(s[2]))) * km / 1000, null, 'mil km', 0, 0, 'C', 'límite de vuelo: 520');
    void est0; return b;
  }
  function uiValidacion() {
    const m = medidas(); panel.innerHTML = `<h2>¿Qué tan bien imita al real?</h2><p class="chico">La tabla se calcula ahora mismo, midiendo este modelo y corriendo las simulaciones con sus valores iniciales.</p>
    <table><thead><tr><th>Magnitud</th><th class="n">Modelo</th><th class="n">Real</th><th class="n">Dif.</th></tr></thead><tbody>${m.map(q => `<tr><td>${q.n}${q.nota ? `<br><span class="chico">${q.nota}</span>` : ''}</td><td class="n"><b>${nf(q.v, q.d)}</b> ${q.u}</td><td class="n">${q.r ? nf(q.r, q.d) : '—'}</td><td class="n ${q.ok ? 'ok' : 'ojoo'}">${q.dif === null ? '' : Math.abs(q.dif) < 0.05 ? '0,0 %' : (q.dif > 0 ? '+' : '') + nf(q.dif, 1) + ' %'}</td></tr>`).join('')}</tbody></table>
    <p>En amarillo, lo que el modelo <b>no</b> reproduce bien: ${m.filter(q => !q.ok).map(q => q.n.toLowerCase()).join(', ') || 'nada fuera de tolerancia'}. ${m.some(q => !q.ok && /Capa 5/.test(q.n)) ? 'Con emisividad constante la capa 5 queda demasiado caliente: el aluminio real emite menos cuanto más frío está y el escape lateral no es igual en todos los huecos.' : ''}</p>
    <h3>Las cuatro etiquetas</h3><table class="datos"><tr><td><span class="sello v">GEOMETRÍA VERIFICADA</span></td><td>Medidas publicadas: espejos, soportes, prescripción óptica, tamaño del escudo.</td></tr><tr><td><span class="sello c">SIMULACIÓN CALCULADA</span></td><td>Sale de resolver ecuaciones, con las hipótesis a la vista.</td></tr><tr><td><span class="sello a">APROXIMACIÓN</span></td><td>Proporción estimada sobre fotos y diagramas, o pieza simplificada.</td></tr><tr><td><span class="sello i">ILUSTRACIÓN</span></td><td>Recurso visual: colores, estrellas, tamaños exagerados.</td></tr></table>
    <h3>Limitaciones</h3><ul><li>Plataforma, ISIM, torre, pallets y panel solar tienen dimensiones estimadas: no hay planos públicos completos.</li><li>Los instrumentos son volúmenes; no se traza su óptica interna.</li><li>Las bisagras y el movimiento del despliegue son una reconstrucción que respeta el orden real.</li><li>Las membranas se deforman con una regla geométrica, no con mecánica de telas.</li><li>La difracción es monocromática y sin errores de pulido.</li><li>El modelo térmico es de una dimensión y el orbital, de tres cuerpos circular.</li></ul>
    <h3>Llevarte el modelo</h3><div class="fila"><button class="b" data-x="glb">GLB (Blender, Godot)</button><button class="b" data-x="stl">STL</button><button class="b" data-x="json">Parámetros JSON</button></div><p id="xEs" class="chico" aria-live="polite">Exporta la posición actual del despliegue. En Godot 4, arrastrá el GLB a la carpeta del proyecto. El STL está en milímetros.</p>
    <p><a href="python/jwst_fisica.py" download>Simulaciones en Python</a> · <a href="js/fisica.js" download>Simulaciones en JavaScript</a> · <a href="README.md">Documentación científica</a></p>
    <h3>Para la clase</h3><ul><li><b>El caso de la mancha doble.</b> Desalineá un solo segmento, pasá la imagen a tus compañeros y que descubran, como peritos, cuál fue y hacia dónde se movió.</li><li><b>¿Y si el espejo fuera de 2,4 m?</b> Calculá θ para el Hubble a 2 µm y comparalo con el Webb.</li><li><b>Python:</b> modificá <code>fuga</code> en <code>escudo()</code> y graficá T de la capa 5 en función del escape lateral.</li></ul>
    <h3>Fuentes</h3><ul class="chico"><li><a href="https://github.com/spacetelescope/stpsf">STPSF</a> (STScI): vértices de los 18 segmentos y de los soportes.</li><li><a href="https://github.com/spacetelescope/pysiaf">pysiaf</a> (STScI): posición de los instrumentos en el campo.</li><li><a href="https://arxiv.org/abs/2301.01779">McElwain y otros, <i>Optical Telescope Element</i></a>: prescripción óptica, focal, área y actuadores.</li><li><a href="https://science.nasa.gov/mission/webb/webbs-sunshield/">NASA, escudo térmico</a> y <a href="https://science.nasa.gov/mission/webb/webbs-mirrors/">espejos</a>.</li><li><a href="https://jwst-docs.stsci.edu/jwst-observatory-characteristics/jwst-orbit">STScI, órbita</a>.</li><li><a href="https://science.nasa.gov/mission/webb/cryocooler/">NASA, crioenfriador de MIRI</a>.</li><li><a href="https://www.stsci.edu/files/live/sites/www/files/home/jwst/science-planning/user-committees/jwst-users-committee/_documents/jstuc-0222-commissioning-update-friedman.pdf">STScI, cronología del despliegue y la puesta en marcha</a>.</li></ul><p class="chico">El detalle de qué cifra salió de cada fuente está en la documentación.</p>`;
    $$('[data-x]').forEach(b => b.onclick = () => exportar(b.dataset.x)); flotVistas();
  }
  const bajar = (d, n, t) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([d], { type: t })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  async function exportarDatos(t) {
    if (t === 'json') return JSON.stringify({ unidades: 'm', ejes: 'x=V2, y=V3, z=V1', parametros: M.P, optica: F.OPTICA, campos: F.CAMPOS, pupila: F.PUPILA, despliegue: M.actual, validacion: medidas().map(q => ({ magnitud: q.n, modelo: q.v, real: q.r, unidad: q.u })), piezas: M.orden.map(i => ({ id: i, nombre: M.comps[i].n, funcion: M.comps[i].f, datos: M.comps[i].d })) }, null, 1);
    const Ex = await extra.exportador(t), g = M.raiz.clone(true), sin = []; g.traverse(o => { if (o.isLineSegments || o.isLine || !o.visible) sin.push(o); }); sin.forEach(o => o.removeFromParent());
    g.traverse(o => { if (o.isMesh) { const [c, me, ro] = PBR[o.userData.mat]; o.material = new THREE.MeshStandardMaterial({ color: c, metalness: me, roughness: ro, side: 2, name: o.userData.mat }); } o.userData = {}; });
    if (t === 'stl') { g.scale.setScalar(1000); g.rotation.x = Math.PI / 2; g.updateMatrixWorld(true); return new Ex().parse(g, { binary: true }); }
    const mt = {}; g.traverse(o => { if (o.isMesh) o.material = mt[o.material.name] || (mt[o.material.name] = o.material); }); return new Ex().parseAsync(g, { binary: true });
  }
  async function exportar(t) { const e = $('#xEs'); e.textContent = 'Preparando el archivo…'; try { const d = await exportarDatos(t); bajar(d, 'jwst-lab.' + t, t === 'json' ? 'application/json' : 'application/octet-stream'); e.textContent = 'Listo: jwst-lab.' + t; } catch (x) { console.error(x); e.textContent = 'No se pudo exportar: ' + x.message; } }

  /* ================= NAVEGACIÓN ================= */
  const FANT = new Set(['secundario', 'terciario', 'fsm', 'smss', ...M.orden.filter(i => i.startsWith('seg_'))]);
  const UI = { explorar: uiExplorar, despliegue: uiDespliegue, optica: uiOptica, alineacion: uiAlineacion, termica: uiTermica, orbita: uiOrbita, validacion: uiValidacion };
  const CAM = { explorar: 0, validacion: 0 };
  function abrir(t, ya) {
    if (!UI[t]) t = 'explorar'; if (est.tab === t) return; est.tab = t; dep.play = false; op.anim = false; al.an = null; est.sel = null; rot.hidden = true; flot.innerHTML = '';
    $$('#pestanas button').forEach(b => { const s = b.dataset.t === t; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; if (s && !ya) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    sellos({ explorar: ['V', 'A'], despliegue: ['A'], optica: ['C'], alineacion: ['C'], termica: ['C', 'A'], orbita: ['C', 'I'], validacion: ['C'] }[t]);
    est.termico = null; est.fantasma = t === 'optica' ? FANT : null; gRay.visible = t === 'optica'; cache.clear();
    if (t !== 'explorar') { est.explota = 0; M.explotar(0); est.corte.on = false; if (est.modo !== 'realista') est.modo = 'realista'; M.orden.forEach(i => { est.ver[i] = true; est.op[i] = 1; }); est.fondo = 'espacio'; }
    if (t !== 'despliegue' && dep.t < ETAPAS.length - 1) { dep.t = ETAPAS.length - 1; M.aplicar(M.desplegado); }
    ctl.enabled = t !== 'orbita'; if (orb) orb.k.enabled = t === 'orbita'; fondo(est.fondo || 'espacio'); UI[t](); if (t === 'orbita') { orb.k.enabled = true; } if (t !== 'alineacion') aplicarSeg(); if (t === 'explorar') M.explotar(est.explota); if (t !== 'termica') pintar(); if (t === 'explorar') flotVistas(); panel.scrollTop = 0;
    const v = { despliegue: [[16, 6, 21], [0, -2.6, -0.5]], optica: [[13, 4, 14], [0, 0, 3]], alineacion: [[2.2, 1.4, 14], [0, 0, 0]], termica: [[14, 9, 20], [0, -2.3, -0.6]] }[t] || [VISTAS[0][1], VISTAS[0][2]]; if (t !== 'orbita') volar(v[0], v[1], ya); try { history.replaceState(null, '', '#' + t); } catch (e) {} medir();
  }
  $('#pestanas').innerHTML = TABS.map(t => `<button role="tab" aria-controls="panel" data-t="${t[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[t[0]]}</svg>${t[1]}</button>`).join('');
  $$('#pestanas button').forEach((b, i, l) => { b.onclick = () => abrir(b.dataset.t); b.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = l[(i + d + l.length) % l.length]; n.focus(); abrir(n.dataset.t); } }; });
  addEventListener('hashchange', () => abrir(location.hash.slice(1)));

  function medir() { const w = escenaEl.clientWidth, h = escenaEl.clientHeight; if (!w || !h) return; rend.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (orb) { orb.c.aspect = w / h; orb.c.updateProjectionMatrix(); } pedir(); }
  new ResizeObserver(medir).observe(escenaEl); medir();
  let ant = performance.now();
  function cuadro(t) {
    requestAnimationFrame(cuadro); const d = Math.min(0.05, (t - ant) / 1000); ant = t;
    if (vuelo) { vuelo.t = Math.min(1, vuelo.t + d / 0.9); const u = suave(vuelo.t); cam.position.lerpVectors(vuelo.a, vuelo.b, u); ctl.target.lerpVectors(vuelo.c, vuelo.d, u); if (vuelo.t >= 1) vuelo = null; pedir(); }
    if (est.tab === 'despliegue' && dep.play) { let n = dep.t + d * dep.vel * 0.45; const f = dep.meta || ETAPAS.length - 1; if (n >= f) { n = f; dep.play = false; dep.meta = null; dep.tx(); } ponerDespliegue(n); }
    if (est.tab === 'optica' && op.anim) { op.frente = (op.frente + d * 0.16) % 1; $('#oF').value = op.frente; $('#oFO').textContent = nf(op.frente * 100, 0) + ' %'; frente(op.frente); }
    if (al.an) { const q = al.an; q.t = Math.min(1, q.t + d / 1.6); const u = suave(q.t); al.a = q.a.map((x, i) => ({ piston: mezcla(x.piston, q.b[i].piston, u), tip: mezcla(x.tip, q.b[i].tip, u), tilt: mezcla(x.tilt, q.b[i].tilt, u) })); aplicarSeg(); if (q.t >= 1) { al.an = null; uiAlin(); } else calcAlin(true); }
    if (est.tab === 'orbita' && orb) { orb.k.update(); if (orb.play && orb.p) { orb.t = (orb.t + d * 0.045) % 1; moverNave(); } } else ctl.update();
    if (sucio) { sucio = false; if (est.tab === 'orbita' && orb) rend.render(orb.s, orb.c); else { const n = lim(cam.position.distanceTo(ctl.target) / 14, 0.06, 1.2); if (Math.abs(n - cam.near) > n * 0.1) { cam.near = n; cam.updateProjectionMatrix(); } rend.render(esc, cam); } }
  }
  fondo('espacio'); abrir(location.hash.slice(1) || 'explorar', true); requestAnimationFrame(cuadro);
  window.__lab = { M, F, est, abrir, barrido, medidas, exportarDatos, ponerDespliegue, estadoEn, ETAPAS, volar, seleccionar, modo, irPaso, rend, get orb() { return orb; } };
};
})();
