/* Escenario 3D: luces, materiales, director de cámara, haces de luz y partículas.
   No sabe nada de la interfaz; recorridos.js decide qué se cuenta y app.js maneja los controles. */
(function (raiz) {
  'use strict';
  const F = raiz.JWSTFisica, RAD = Math.PI / 180, lim = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, suave = t => t * t * t * (t * (t * 6 - 15) + 10);
  const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  /* Temperatura (K) -> color: azul frío, violeta, naranja, amarillo. Escala logarítmica de 6 a 400 K. */
  const RAMPA = [[6, 0x0a1f6b], [40, 0x1f6fe0], [90, 0x6a5be0], [150, 0xb0419a], [230, 0xe0533c], [350, 0xff9a2e], [400, 0xffd36b]];
  function colorT(THREE, T) { let i = 0; while (i < RAMPA.length - 2 && T > RAMPA[i + 1][0]) i++; const [a, ca] = RAMPA[i], [b, cb] = RAMPA[i + 1]; return new THREE.Color(ca).lerp(new THREE.Color(cb), lim(Math.log(T / a) / Math.log(b / a), 0, 1)); }

  async function crear(THREE, OrbitControls, lienzo, op) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), quieto = op.quieto;
    const rend = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.05; rend.localClippingEnabled = true; rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.shadowMap.autoUpdate = false;
    const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 1200), ctl = new OrbitControls(cam, lienzo);
    ctl.enableDamping = !quieto; ctl.dampingFactor = 0.07; ctl.minDistance = 0.8; ctl.maxDistance = 120; ctl.rotateSpeed = 0.7; ctl.zoomSpeed = 0.8;

    /* ---------- cielo y reflejos ---------- */
    function cieloEstrellado() {                          // Vía Láctea tenue: ruido fractal en coma flotante y tramado, para que no aparezcan bandas
      const w = 1024, h = 512, c = document.createElement('canvas'), x = c.getContext('2d'), r = azar(11), tab = Float32Array.from({ length: 4096 }, () => r()), im = x.createImageData(w, h); c.width = w; c.height = h;
      const val = (u, v, per) => { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), t = (p, q) => tab[(((p % per) + per) % per * 57 + q * 131) & 4095]; return (t(i, j) * (1 - a) + t(i + 1, j) * a) * (1 - b) + (t(i, j + 1) * (1 - a) + t(i + 1, j + 1) * a) * b; };
      const fbm = (u, v, n) => { let s = 0, a = 0.5; for (let o = 0; o < 5; o++) { s += a * val(u * n, v * n / 2, n); n *= 2; a *= 0.5; } return s; };
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h, d = (v - 0.5 - 0.2 * Math.sin(u * 6.2832 + 0.8)) / 0.13, n = fbm(u, v, 8), polvo = Math.max(0, 1 - 2.4 * Math.max(0, fbm(u + 0.37, v, 12) - 0.46) * 3), B = Math.exp(-d * d) * (0.25 + 1.3 * n * n) * (Math.abs(d) < 0.8 ? 0.35 + 0.65 * polvo : 0.6 + 0.4 * polvo), k = fbm(u + 0.6, v, 6), o = (j * w + i) * 4, q = [4 + 44 * B * (0.7 + 0.8 * k), 5 + 42 * B * (0.85 + 0.25 * k), 9 + 62 * B * (1.25 - 0.5 * k)]; for (let m = 0; m < 3; m++) im.data[o + m] = Math.floor(q[m] + r()); im.data[o + 3] = 255; }
      x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    const cielo = cieloEstrellado();
    const estrellas = (n, R, t, s) => { const r = azar(s), p = [], c = []; for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), b = 0.25 + 0.75 * Math.pow(r(), 3), k = r(); p.push(R * q * Math.cos(a), R * u, R * q * Math.sin(a)); c.push(b * (0.8 + 0.2 * k), b * 0.92, b * (1.05 - 0.25 * k)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ size: t * Math.min(devicePixelRatio, 2), sizeAttenuation: false, vertexColors: true, depthWrite: false })); o.frustumCulled = false; return o; };
    const S0 = {}; esc.background = cielo; const pts = new THREE.Group(); pts.add(estrellas(1500, 700, 1.1, 3), estrellas(160, 690, 2.1, 5)); esc.add(pts);
    {
      const s = new THREE.Scene(), pan = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
      s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.030,.026,.040),vec3(.12,.15,.21),smoothstep(.2,.95,h));c+=vec3(1.15,1.0,.80)*pow(max(0.,dot(p,normalize(vec3(-.5,.12,.85)))),7.)+vec3(.20,.18,.16)*max(0.,p.z);c+=vec3(.95,.72,.45)*pow(max(0.,-p.y),4.);gl_FragColor=vec4(c,1.);}' })));
      pan(0xfff1dc, 7, 16, 9, [16, 20, 24]); pan(0xdbe9ff, 3.5, 20, 5, [-26, 8, 14]); pan(0xffffff, 2.6, 7, 24, [8, 2, 34]); pan(0xbfd4ff, 2.2, 26, 4, [0, 22, -26]);
      const pm = new THREE.PMREMGenerator(rend); esc.environment = pm.fromScene(s, 0.02).texture;
      // El oro refleja un entorno propio, más claro y sin zonas negras: así brilla desde cualquier ángulo de cámara
      s.children[0].material = new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float a=atan(p.x,p.z),h=p.y;float o=.5+.5*sin(a*3.+h*2.6+.6);vec3 c=mix(vec3(.52,.50,.50),vec3(1.0,.97,.93),smoothstep(-.7,.8,h));c*=.40+1.3*o*o;c+=vec3(1.5,1.4,1.2)*pow(max(0.,dot(p,normalize(vec3(-.5,.25,.8)))),9.);gl_FragColor=vec4(c,1.);}' }); S0.oro = pm.fromScene(s, 0.03).texture; pm.dispose();
    }
    const clave = new THREE.DirectionalLight(0xfff4e4, 1.9); clave.position.set(11, 17, 15); clave.castShadow = true; { const c = clave.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.near = 4; c.far = 55; clave.shadow.mapSize.set(2048, 2048); clave.shadow.bias = -0.0006; clave.shadow.normalBias = 0.03; clave.target.position.set(0, -3, -1); } esc.add(clave, clave.target);
    const luzSol = new THREE.DirectionalLight(0xffe2b0, 3.2); luzSol.position.set(0.6, -20, 2); esc.add(luzSol);
    const contra = new THREE.DirectionalLight(0x86b4ff, 1.0); contra.position.set(-12, 7, -14); esc.add(contra);

    const brillo = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.85)'); g.addColorStop(0.3, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    const halo = (col, t, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, color: new THREE.Color(col).multiplyScalar(k || 1), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(t); return s; };
    const astro = (col, col2, t) => { const g = new THREE.Group(); g.add(halo(col2, t * 5, 0.55), halo(col, t * 2, 1.2), halo(0xffffff, t, 2)); return g; };
    const estrella = astro(0xbfd8ff, 0x5c8dff, 5); estrella.position.set(0, 0, 118); estrella.visible = false; esc.add(estrella);
    const solG = astro(0xffd27a, 0xff9a3c, 26); solG.position.set(4, -260, 30); esc.add(solG);

    /* ---------- modelo y materiales ---------- */
    const Z = raiz.JWSTPiezas, geos = await raiz.JWSTModelo.abrirPiezas(THREE, Z), M = raiz.JWSTModelo.construir(THREE, geos, Z, raiz.JWSTTextos.ficha); esc.add(M.raiz);
    const PBR = { oro: [0xffb433, 1, 0.09, 1.2], berilio: [0x8d9092, 0.8, 0.45], actuador: [0x5f63a8, 0.55, 0.4], metal: [0xaab2b9, 0.9, 0.36], carbono: [0x2c3035, 0.25, 0.55], plateado: [0xd9dde0, 1, 0.26], negro: [0x131518, 0.1, 0.66], radiador: [0x26332f, 0.3, 0.55], manta: [0xc08a3e, 0.92, 0.34], celda: [0x16245c, 0.55, 0.22], blanco: [0xd5dadd, 0.1, 0.45], crio: [0x4cbfd8, 0.7, 0.32], kapton: [0xaab0bc, 0.94, 0.33, 0.8], kaptonSi: [0xb693c9, 0.93, 0.3, 0.9], instA: [0xb07a2c, 0.5, 0.42], instB: [0x5f86b5, 0.5, 0.42], instC: [0xa3539c, 0.5, 0.42], instD: [0x3f8f7a, 0.5, 0.42] };
    const arrugas = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), r = azar(29); c.width = c.height = 512; x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { const X = r() * 512, Y = r() * 512, L = 40 + r() * 200, a = (r() < 0.7 ? 0 : 1.57) + (r() - 0.5) * 0.9; x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)'; x.lineWidth = 1 + r() * 5; for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { x.beginPath(); x.moveTo(X + ox, Y + oy); x.lineTo(X + ox + L * Math.cos(a), Y + oy + L * Math.sin(a)); x.stroke(); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
    const plano = new THREE.Plane(V(-1, 0, 0), 40), planos = [plano];
    const act = {}, meta = {};
    for (const id of M.orden) {
      const u = { uRayos: { value: 0 }, uCalorK: { value: 0 }, uCalor: { value: new THREE.Color() }, uBrillo: { value: 0 } }; act[id] = { op: 1, rayos: 0, calor: 0, brillo: 0, u, mats: [] }; meta[id] = { op: 1, rayos: 0, calor: 0, brillo: 0, T: 0 };
      for (const m of M.comps[id].mallas) {
        const k = m.userData.mat, [c, me, ro, env] = PBR[k], mt = new THREE.MeshStandardMaterial({ color: c, metalness: me, roughness: ro, envMapIntensity: env || 1, side: k === 'oro' ? THREE.FrontSide : THREE.DoubleSide, clippingPlanes: planos });
        if (k === 'oro') { mt.side = THREE.DoubleSide; mt.envMap = S0.oro; } if (m.userData.flex) { mt.bumpMap = arrugas; mt.bumpScale = 1.6; }
        if (/^segmento/.test(id) && k === 'berilio') { mt.polygonOffset = true; mt.polygonOffsetFactor = 2; mt.polygonOffsetUnits = 3; }
        mt.customProgramCacheKey = () => 'jwst'; mt.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRayos,uCalorK,uBrillo;uniform vec3 uCalor;').replace('#include <opaque_fragment>', `float fr=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.7);
outgoingLight=mix(outgoingLight,uCalor*(.42+.5*min(1.,dot(outgoingLight,vec3(.5)))+fr*.35),uCalorK);
outgoingLight+=vec3(0.,.62,.80)*uBrillo*(.09+fr*.6);
outgoingLight=mix(outgoingLight,mix(vec3(.10,.42,.62),vec3(1.,.62,.15),min(1.,uBrillo))*(.10+fr*1.35),uRayos);
diffuseColor.a=mix(diffuseColor.a,(.035+fr*.5)*(1.+uBrillo*1.4)*opacity,uRayos);
#include <opaque_fragment>`); };
        mt.name = k; m.material = mt; m.castShadow = !m.userData.flex; m.receiveShadow = true; act[id].mats.push(mt);
      }
    }
    const S = { THREE, V, rend, esc, cam, ctl, M, F, act, meta, quieto, plano, estrella, solG, luzSol, clave, PBR, halo, astro, cielo, estrellas, brillo, tiempo: 0, etiquetas: [], flujos: [], animando: false };
    const lista = q => q instanceof RegExp ? M.orden.filter(i => q.test(i)) : typeof q === 'string' ? [q] : q;
    S.poner = (q, o) => { for (const id of lista(q)) { Object.assign(meta[id], o); if (o.T) act[id].u.uCalor.value.copy(o.color || colorT(THREE, o.T)); } S.despierta = 1.5; };
    S.colorT = T => colorT(THREE, T);
    S.explota = { v: 0, meta: 0 }; S.corte = { v: 40, meta: 40 };
    S.pose = e => { M.aplicar(e); S.sombra = true; S.pedir(); };
    /** Deja el telescopio en su estado normal; cada parada parte de acá. */
    S.base = () => { if (M.CLAVES.some(k => M.actual[k] !== 1)) M.aplicar(M.desplegado); M.explotar(S.explota.v); M.raiz.rotation.x = 0; S.poner(M.orden, { op: 1, rayos: 0, calor: 0, brillo: 0 }); S.explota.meta = 0; S.corte.meta = 40; S.haz(null); S.flujos.forEach(f => f.quitar()); S.flujos = []; S.etiquetas = []; estrella.visible = false; S.segmentos(null); for (const id of ['direccion_fina', 'antena']) M.comps[id].N.rotation.set(0, 0, 0); S.extra.clear(); solG.visible = true; S.sombra = true; };
    S.extra = new THREE.Group(); esc.add(S.extra);
    /** Desalineación visible de los 18 segmentos: lista de {tip, tilt, piston} en radianes y metros de dibujo */
    S.segmentos = a => { const l = M.orden.filter(i => /^segmento/.test(i)); l.forEach(id => { const q = a ? a[M.comps[id].seg] : null; M.moverSegmento(id, q ? q.tip : 0, q ? q.tilt : 0, q ? q.piston : 0); }); };

    /* ---------- cámara ---------- */
    S.margen = { l: 0, r: 0, t: 0, b: 0 }; S.libre = false; const dir = { t: V(0, -2, 0), d: 40, az: 30, el: 15 }; let vuelo = null;
    const encuadre = (r, ra) => { const h = lienzo.clientHeight || 1, w = lienzo.clientWidth || 1, k = Math.tan(cam.fov * RAD / 2), m = S.margen, tv = k * (h - m.t - m.b) / h, th = k * (w - m.l - m.r) / h; return Math.max(r / tv, (ra || r) / th) * 0.98; };
    const colocar = () => { const c = Math.cos(dir.el * RAD); cam.position.set(dir.t.x + dir.d * c * Math.sin(dir.az * RAD), dir.t.y + dir.d * Math.sin(dir.el * RAD), dir.t.z + dir.d * c * Math.cos(dir.az * RAD)); ctl.target.copy(dir.t); cam.lookAt(dir.t); };
    const leer = () => { const p = cam.position.clone().sub(ctl.target); dir.t.copy(ctl.target); dir.d = p.length(); dir.el = Math.asin(lim(p.y / dir.d, -1, 1)) / RAD; dir.az = Math.atan2(p.x, p.z) / RAD; };
    /** Vuelo suave hacia un encuadre {t: centro, r: radio visible, az, el, giro: grados por segundo} */
    S.ir = (e, dur, ya) => {
      leer(); S.enc = e; S.libre = false; const b = { t: V(...e.t), d: encuadre(e.r, e.ra), az: e.az, el: e.el }; let da = ((b.az - dir.az) % 360 + 540) % 360 - 180; if (e.vuelta) da += e.vuelta; b.az = dir.az + da; S.giro = e.giro || 0;
      if (ya || quieto) { Object.assign(dir, b); vuelo = null; colocar(); S.pedir(); return; } vuelo = { a: { t: dir.t.clone(), d: dir.d, az: dir.az, el: dir.el }, b, u: 0, dur: dur || 3.2 };
    };
    ctl.addEventListener('start', () => { if (vuelo) vuelo = null; S.giro = 0; if (!S.libre) { S.libre = true; op.alLiberar && op.alLiberar(); } S.pedir(); });
    let sucio = true; S.pedir = () => { sucio = true; }; ctl.addEventListener('change', S.pedir);
    S.acercar = id => { const c = M.comps[id], b = new THREE.Box3(); M.raiz.updateMatrixWorld(true); c.mallas.filter(m => m.visible && !m.userData.rollo).forEach(m => b.expandByObject(m)); const p = b.getCenter(V()), r = Math.max(0.35, b.getSize(V()).length() / 2); leer(); S.ir({ t: p.toArray(), r: r * 1.25, az: dir.az, el: lim(dir.el, -50, 50) }, 1.6); S.libre = true; };

    /* ---------- haz de luz trazado con la prescripción óptica ---------- */
    const gHaz = new THREE.Group(); esc.add(gHaz); const uHaz = { uCab: { value: 1e3 }, uT: { value: 0 }, uAlfa: { value: 1 }, uCol: { value: new THREE.Color(0xffd98a) }, uMix: { value: 0 }, uFin: { value: 1e3 }, uM1: { value: 0 }, uDes: { value: -1e4 } };
    const VS = 'attribute float s,den;attribute vec3 col;varying float vs,vd;varying vec3 vc;void main(){vs=s;vd=den;vc=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const matHaz = fs => new THREE.ShaderMaterial({ uniforms: uHaz, vertexShader: VS, fragmentShader: 'varying float vs,vd;varying vec3 vc;uniform float uCab,uT,uAlfa,uMix,uFin,uM1,uDes;uniform vec3 uCol;void main(){if(vs>uCab||vs>uFin||vs<uDes)discard;float en=vs<uM1?mix(.42,.27,smoothstep(uM1-40.,uM1-14.,vs)):1.;vec3 c=mix(uCol,vc,uMix);' + fs + '}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mVol = matHaz('float o=.5+.5*sin(vs*4.2-uT*6.);float h=exp(-(uCab-vs)*1.6);gl_FragColor=vec4(c*(vd*.032*(.75+.4*o*o)+h*.10)*en*uAlfa,1.);'), mLin = matHaz('float p=fract(vs*.16-uT*.42);float h=exp(-(uCab-vs)*2.2);gl_FragColor=vec4(c*(.13+.8*pow(p,9.)+h)*mix(en,1.,.45)*uAlfa*min(1.,.34*vd),1.);');
    const caminoInterno = {                               // dentro de los instrumentos: recorrido ilustrativo entre las piezas del CAD
      NIRCam: [[0.125, -0.335, -1.36], [0.15, -0.36, -1.70], [0.17, -0.52, -2.16], [0.30, -0.88, -1.75], [0.33, -0.93, -2.12]],
      NIRSpec: [[0.58, -0.42, -1.14], [0.59, -0.46, -1.78], [0.60, 0.04, -2.05], [0.58, -0.79, -1.50]],
      MIRI: [[-0.50, -0.41, -1.28], [-0.62, -0.55, -1.40], [-0.65, -0.72, -1.62], [-0.52, -0.62, -1.70]],
      FGS: [[0.21, -1.20, -1.42], [0.21, -1.32, -1.58], [0.06, -1.33, -2.05], [0.05, -1.42, -1.33]]
    };
    const cacheHaz = {}; S.largo = {};
    function armarHaz(inst, dx, dy) {
      const cl = [inst, dx, dy].join(); if (cacheHaz[cl]) return cacheHaz[cl]; const c = F.CAMPOS[inst], v2 = c.v2 + dx * 60, v3 = c.v3 + dy * 60, zf = F.trazarHaz(v2, v3, 0.5).zFoco, Z0 = 11, LEJ = 104;
      const rayo = (x, y) => { const r = F.trazarRayo(x, y, v2, v3, zf, Z0); if (!r.ok) return null; const p = r.pts.map(q => V(...q)), d = p[1].clone().sub(p[0]).normalize(); p[0].addScaledVector(d, -LEJ); const f = p.pop(), u = p[4]; const e = u.clone().lerp(f, (u.z + 1.0) / (u.z - f.z)); p.push(e); const s = [p[0].dot(d)]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1])); return { p, s }; };
      const tono = i => new THREE.Color().setHSL((i * 0.382) % 1, 0.75, 0.6), gv = { p: [], s: [], d: [], c: [], ix: [] }, gl = { p: [], s: [], d: [], c: [] }; let fin = 0, s0 = 1e9, marcas = null;
      F.PUPILA.segmentos.forEach((sg, i) => {
        const col = tono(i), esq = sg.v.map(q => rayo(sg.c[0] + (q[0] - sg.c[0]) * 0.97, sg.c[1] + (q[1] - sg.c[1]) * 0.97)); if (esq.every(Boolean)) {
          const n = esq[0].p.length, cen = [...Array(n)].map((_, k) => esq.reduce((a, e) => a.add(e.p[k]), V(0, 0, 0)).multiplyScalar(1 / 6)), an = cen.map((q, k) => Math.max(0.004, esq.reduce((a, e) => a + e.p[k].distanceTo(q), 0) / 6)), b0 = gv.p.length / 3;
          esq.forEach(e => e.p.forEach((q, k) => { gv.p.push(q.x, q.y, q.z); gv.s.push(e.s[k]); gv.d.push(Math.min(5, Math.sqrt(an[0] / an[k]))); gv.c.push(col.r, col.g, col.b); }));
          for (let e = 0; e < 6; e++) for (let k = 0; k < n - 1; k++) { const a = b0 + e * n + k, b = b0 + ((e + 1) % 6) * n + k; gv.ix.push(a, b, a + 1, b, b + 1, a + 1); }
        }
        for (const [a, b] of [[0, 0], [0.36, 0.2], [-0.36, 0.2], [0, -0.42]]) { const x = sg.c[0] + a, y = sg.c[1] + b; if (F.enSoporte(x, y)) continue; const r = rayo(x, y); if (!r) continue; fin = Math.max(fin, r.s[r.s.length - 1]); s0 = Math.min(s0, r.s[0]); if (!marcas) marcas = r.s.slice(); for (let k = 1; k < r.p.length; k++) for (const j of [k - 1, k]) { gl.p.push(r.p[j].x, r.p[j].y, r.p[j].z); gl.s.push(r.s[j]); gl.d.push(j > 1 ? 1.6 : 1); gl.c.push(col.r, col.g, col.b); } }
      });
      const E = rayo(1.3, 0.5), ult = E.p[E.p.length - 1], ci = caminoInterno[inst === 'NIRISS' ? 'FGS' : inst]; let ls = fin; const q = [ult, ...ci.map(a => V(...a))], S1 = [fin]; for (let k = 1; k < q.length; k++) S1.push(ls += q[k].distanceTo(q[k - 1]));
      const hilo = (a, b, sa, sb, c, d) => { gl.p.push(...a.toArray(), ...b.toArray()); gl.s.push(sa, sb); gl.d.push(d, d); gl.c.push(c.r, c.g, c.b, c.r, c.g, c.b); };
      const calido = new THREE.Color(0xffd98a); for (let k = 1; k < q.length; k++) for (const o of [[0, 0], [0.008, 0.008], [-0.008, 0.008], [0.008, -0.008], [-0.008, -0.008]]) { const w = V(o[0], o[1], 0); hilo(q[k - 1].clone().add(w), q[k].clone().add(w), S1[k - 1], S1[k], calido, 2.2); }
      for (let k = 1; k < q.length; k++) { const d = q[k].clone().sub(q[k - 1]).normalize(), a = V(0, 1, 0).cross(d).normalize().multiplyScalar(0.012), b = d.clone().cross(a), e = gv.p.length / 3; [a, b, a.clone().negate(), b.clone().negate()].forEach(w => [k - 1, k].forEach(j => { const z = q[j].clone().add(w); gv.p.push(z.x, z.y, z.z); gv.s.push(S1[j]); gv.d.push(13); gv.c.push(calido.r, calido.g, calido.b); })); for (let i = 0; i < 4; i++) { const m = e + 2 * i, n = e + 2 * ((i + 1) % 4); gv.ix.push(m, n, m + 1, n, n + 1, m + 1); } }
      if (inst === 'NIRSpec') { const a = q[q.length - 1], z = V(0.60, -0.71, -2.05), cm = V(0.59, 0.08, -1.44); for (let i = 0; i <= 14; i++) { const t = i / 14 - 0.5, c = new THREE.Color().setHSL(0.72 - 0.72 * i / 14, 1, 0.55), b = cm.clone().add(V(0, 0, t * 0.26)), d = z.clone().add(V(0, t * 0.24, 0)); hilo(a, b, ls, ls + 1, c, 9); hilo(b, d, ls + 1, ls + 2.1, c, 9); } ls += 2.1; }
      const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(gv.p, 3)); g1.setAttribute('s', new THREE.Float32BufferAttribute(gv.s, 1)); g1.setAttribute('den', new THREE.Float32BufferAttribute(gv.d, 1)); g1.setAttribute('col', new THREE.Float32BufferAttribute(gv.c, 3)); g1.setIndex(gv.ix);
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(gl.p, 3)); g2.setAttribute('s', new THREE.Float32BufferAttribute(gl.s, 1)); g2.setAttribute('den', new THREE.Float32BufferAttribute(gl.d, 1)); g2.setAttribute('col', new THREE.Float32BufferAttribute(gl.c, 3));
      const o = new THREE.Group(), v = new THREE.Mesh(g1, mVol), l = new THREE.LineSegments(g2, mLin); v.frustumCulled = l.frustumCulled = false; v.renderOrder = 5; l.renderOrder = 6; v.name = 'vol'; o.add(v, l);
      if (dx || dy) return { o, marcas: [...marcas, ls], s0, foco: fin, fin: ls };
      return (cacheHaz[cl] = { o, marcas: [...marcas, ls], s0, foco: fin, fin: ls });
    }
    /** Muestra el haz hacia un instrumento. Devuelve las marcas de camino: salida, primario, secundario, terciario, dirección fina, entrada, detector. */
    S.haz = (inst, o) => { gHaz.clear(); S.hazAct = null; if (!inst) return null; o = o || {}; const h = armarHaz(inst, o.dx || 0, o.dy || 0); gHaz.add(h.o); h.o.children[0].visible = o.volumen !== false; uHaz.uAlfa.value = o.alfa || 1; uHaz.uMix.value = o.colores || 0; uHaz.uCab.value = o.cab === undefined ? 1e3 : o.cab; uHaz.uFin.value = 1e3; uHaz.uM1.value = h.marcas[1]; uHaz.uDes.value = o.desde === undefined ? -1e4 : h.marcas[2] + o.desde; uHaz.uCol.value.set(o.color || 0xffd98a); S.hazAct = h; S.pedir(); return h; };
    S.frente = s => { uHaz.uCab.value = s; }; S.mezclaColor = k => { uHaz.uMix.value = k; }; S.alfaHaz = k => { uHaz.uAlfa.value = k; };

    /* ---------- partículas que recorren caminos ---------- */
    class Flujo {
      /** caminos: [{p: [Vector3…], v: m/s, c: color, f: fase 0..1, r: repetición en metros de aire extra}] */
      constructor(caminos, o) {
        o = o || {}; this.c = caminos.map(q => { const s = [0]; for (let i = 1; i < q.p.length; i++) s.push(s[i - 1] + q.p[i].distanceTo(q.p[i - 1])); return { p: q.p, s, L: s[s.length - 1], v: q.v, f: q.f === undefined ? Math.random() : q.f, aire: q.r || 0 }; }); this.cola = o.cola || 0.5; const n = caminos.length;
        this.gp = new THREE.BufferGeometry(); this.gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.gl = new THREE.BufferGeometry(); this.gl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
        const cp = [], cl = []; caminos.forEach(q => { const c = new THREE.Color(q.c); cp.push(c.r, c.g, c.b); cl.push(0, 0, 0, c.r, c.g, c.b); }); this.gp.setAttribute('color', new THREE.Float32BufferAttribute(cp, 3)); this.gl.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
        const m = { vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }; this.o = new THREE.Group(); this.mp = new THREE.PointsMaterial(Object.assign({ size: o.tam || 0.16, map: brillo }, m)); this.ml = new THREE.LineBasicMaterial(m); this.pp = new THREE.Points(this.gp, this.mp); this.ll = new THREE.LineSegments(this.gl, this.ml); this.pp.frustumCulled = this.ll.frustumCulled = false; this.o.add(this.pp, this.ll); (o.padre || esc).add(this.o); this.alfa = 1; this.tick(0);
      }
      punto(q, d, v) { d = lim(d, 0, q.L); let k = 1; while (k < q.s.length - 1 && q.s[k] < d) k++; return v.lerpVectors(q.p[k - 1], q.p[k], (d - q.s[k - 1]) / (q.s[k] - q.s[k - 1] || 1)); }
      tick(t) { const a = this.gp.attributes.position.array, b = this.gl.attributes.position.array, v = Flujo.v || (Flujo.v = V(0, 0, 0)); this.c.forEach((q, i) => { const T = q.L + q.aire, d = (q.f * T + q.v * t) % T, fuera = d > q.L; this.punto(q, d, v); if (fuera) v.set(0, 1e4, 0); v.toArray(a, i * 3); v.toArray(b, i * 6 + 3); if (!fuera) this.punto(q, d - this.cola, v); v.toArray(b, i * 6); }); this.gp.attributes.position.needsUpdate = this.gl.attributes.position.needsUpdate = true; this.mp.opacity = this.ml.opacity = this.alfa; }
      quitar() { this.o.removeFromParent(); this.gp.dispose(); this.gl.dispose(); this.mp.dispose(); this.ml.dispose(); }
    }
    S.flujo = (c, o) => { const f = new Flujo(c, o); S.flujos.push(f); return f; }; S.azar = azar;
    /** Altura de una capa del escudo en (x, z), sobre la malla del CAD */
    const rc = new THREE.Raycaster(); S.altura = (i, x, z) => { const c = M.capas[i]; if (c.est && !/^1.0000,1.0000,1.0000,/.test(c.est)) M.aplicar(M.desplegado); M.raiz.updateMatrixWorld(true); rc.set(V(x, 5, z), V(0, -1, 0)); const g = c.m.geometry; if (!g.boundingBox || c.caja !== 1) { g.computeBoundingBox(); g.computeBoundingSphere(); c.caja = 1; } const m = new THREE.Mesh(g, S.matAux || (S.matAux = new THREE.MeshBasicMaterial({ side: 2 }))); m.matrixWorld.copy(c.m.matrixWorld); const h = []; m.raycast(rc, h); return h.length ? h[0].point.y : null; };

    /* ---------- selección ---------- */
    const pt = new THREE.Vector2(); S.tocar = (px, py) => { const r = lienzo.getBoundingClientRect(); pt.set((px - r.left) / r.width * 2 - 1, -(py - r.top) / r.height * 2 + 1); rc.setFromCamera(pt, cam); const l = M.mallas.filter(m => { if (meta[m.userData.comp].op < 0.2) return false; for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; }), h = rc.intersectObjects(l, false).find(x => plano.distanceToPoint(x.point) > 0); return h ? h.object.userData.comp : null; };

    /* ---------- calidad ---------- */
    S.nivel = 2; S.calidad = n => { S.nivel = n; rend.setPixelRatio(n === 2 ? Math.min(devicePixelRatio, 2) : n === 1 ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 0.85)); const s = n > 0; if (clave.castShadow !== s) { clave.castShadow = s; M.mallas.forEach(m => { m.material.needsUpdate = true; }); } if (n === 1 && clave.shadow.map) { clave.shadow.map.dispose(); clave.shadow.map = null; clave.shadow.mapSize.set(1024, 1024); } S.sombra = true; S.medir(); };
    S.medir = () => { const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return; rend.setSize(w, h, false); cam.aspect = w / h; const m = S.margen; cam.setViewOffset(w, h, (m.r - m.l) / 2, (m.b - m.t) / 2, w, h); cam.updateProjectionMatrix(); if (S.enc && !S.libre) { const e = S.enc, d = encuadre(e.r, e.ra); if (vuelo) vuelo.b.d = d; else { leer(); dir.d = d; colocar(); } } S.alMedir && S.alMedir(w, h); S.pedir(); };

    /* ---------- cuadro ---------- */
    S.sombra = true; S.despierta = 1;
    S.cuadro = (dt, corre) => {
      let mov = sucio; sucio = false; const k = quieto ? 1 : 1 - Math.exp(-dt * 4.2);
      if (S.despierta > 0) {
        S.despierta -= dt; mov = true;
        for (const id of M.orden) { const a = act[id], b = meta[id]; let dif = 0; for (const q of ['op', 'rayos', 'calor', 'brillo']) { const d = b[q] - a[q]; if (Math.abs(d) < 0.004) a[q] = b[q]; else { a[q] += d * k; dif = 1; } } a.u.uRayos.value = a.rayos; a.u.uCalorK.value = a.calor; a.u.uBrillo.value = a.brillo; if (dif) S.despierta = Math.max(S.despierta, 0.2); const tr = a.op < 0.995 || a.rayos > 0.01; for (const m of a.mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a.op; m.depthWrite = a.rayos < 0.5 && a.op > 0.55; m.blending = a.rayos > 0.5 ? THREE.AdditiveBlending : THREE.NormalBlending; } M.comps[id].E.visible = a.op > 0.02; }
      }
      const ex = S.explota; if (ex.v !== ex.meta) { ex.v = Math.abs(ex.meta - ex.v) < 0.002 || quieto ? ex.meta : ex.v + (ex.meta - ex.v) * (1 - Math.exp(-dt * 2.6)); M.explotar(ex.v); mov = S.sombra = true; }
      const co = S.corte; if (co.v !== co.meta) { const c0 = co.v > 9 && co.meta < 9 ? 8 : co.v; co.v = Math.abs(co.meta - c0) < 0.004 || quieto || (co.meta > 9 && c0 > 7.6) ? co.meta : c0 + (Math.min(co.meta, 8) - c0) * (1 - Math.exp(-dt * 2.4)); plano.constant = co.v; mov = true; }
      if (vuelo) { vuelo.u = Math.min(1, vuelo.u + dt / vuelo.dur); const u = suave(vuelo.u), { a, b } = vuelo; dir.t.lerpVectors(a.t, b.t, u); dir.d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), u)); dir.az = lerp(a.az, b.az, u); dir.el = lerp(a.el, b.el, u); colocar(); mov = true; if (vuelo.u >= 1) vuelo = null; }
      else if (!S.libre && S.giro && corre && !quieto) { leer(); dir.az += S.giro * dt; colocar(); mov = true; }
      else if (ctl.enabled) ctl.update();
      if (corre || S.animando) { S.tiempo += dt; uHaz.uT.value = S.tiempo; S.flujos.forEach(f => f.tick(S.tiempo)); if (S.hazAct || S.flujos.length) mov = true; }
      if (!mov && !sucio) return false; const n = lim(cam.position.distanceTo(ctl.target) * 0.03, 0.03, 1); if (Math.abs(n - cam.near) > n * 0.1) { cam.near = n; cam.updateProjectionMatrix(); }
      if (S.sombra && S.nivel > 0) { rend.shadowMap.needsUpdate = true; } S.sombra = false; pts.position.copy(cam.position); rend.render(esc, cam); return true;
    };
    S.volando = () => !!vuelo; colocar(); return S;
  }
  raiz.JWSTEscena = { crear, colorT, azar };
})(typeof self !== 'undefined' ? self : this);
