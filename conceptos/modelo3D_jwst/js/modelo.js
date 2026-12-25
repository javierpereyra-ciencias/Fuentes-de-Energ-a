/* ============================================================================
   JWST — 3D Engineering Lab · Modelo paramétrico (three.js)
   ----------------------------------------------------------------------------
   1 unidad = 1 metro. Ejes: x = V2, y = V3, z = V1 (hacia el cielo).
   El vértice del espejo primario es el origen.
   La óptica y los 18 segmentos salen de fisica.js (datos oficiales). Lo demás
   está dimensionado en P: cada valor dice de dónde viene.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const F = raiz.JWSTFisica;

  /* V = verificado con fuente · A = aproximado sobre diagramas · S = simplificado */
  const P = {
    escudoLargo: 21.197, escudoAncho: 14.162,       // V: NASA
    escudoProa: 9.9,                                 // A: reparto proa/popa según el diagrama lateral
    capaChica: 0.93,                                 // A: tamaño de la capa 5 respecto de la 1
    yCentro1: -4.80, yCentro5: -4.45,                // A
    yProa: [-5.55, -4.25], yPopa: [-4.10, -2.95], yMedio: [-5.30, -4.05], // A: abanico de las 5 capas
    busTecho: -4.92, busAlto: 1.38, busAncho: 2.9, busProa: 0.6, busPopa: -2.3, // A
    torreRecorrido: 1.2,                             // V: ~1,2 m (Sky at Night / NASA)
    palletProa: { y: -5.15, z: 2.05 }, palletPopa: { y: -5.15, z: -2.75 },       // A
    solarPanel: 1.15,                                // A: largo de cada uno de los 5 paños
    alaBisagra: { x: 1.72, z: -0.25 }, alaPliegue: 100, // A
    baseInf: [1.65, -2.86, 0.25], baseSup: [0, 3.36, 0.3], // A: la dirección de los soportes es V (STPSF)
    antena: 0.6                                      // V: plato de 60 cm
  };

  const TIPOS = {
    V: { t: 'GEOMETRÍA VERIFICADA', c: 'v' }, A: { t: 'APROXIMACIÓN', c: 'a' }, S: { t: 'APROXIMACIÓN', c: 'a' }
  };
  /* Subsistemas y su color en el modo esquemático */
  const SUB = {
    optica: ['Óptica', 0xf5b833], estructura: ['Estructura', 0x8fa3b0], escudo: ['Escudo térmico', 0xc58bff],
    ciencia: ['Instrumentos (ISIM)', 0x3ddc97], servicio: ['Plataforma de servicio', 0x4aa8ff], crio: ['Criogenia', 0x00e5ff]
  };

  function construir(THREE) {
    const V3 = THREE.Vector3, V = (x, y, z) => new V3(x, y, z);
    const UP = V(0, 1, 0);

    /* ---------- fábrica de geometría ------------------------------------- */
    const mover = (g, p, r) => {
      const m = new THREE.Matrix4().compose(p || V(0, 0, 0), new THREE.Quaternion().setFromEuler(r || new THREE.Euler()), V(1, 1, 1));
      return g.applyMatrix4(m);
    };
    const caja = (w, h, d, x, y, z, r) => mover(new THREE.BoxGeometry(w, h, d), V(x, y, z), r && new THREE.Euler(...r));
    const barra = (a, b, r, lados, r2) => {
      const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
      const g = new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, L, lados || 8);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
      return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    };
    const perfil = (a, b, w, h) => {                 // viga de sección rectangular
      const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
      const g = new THREE.BoxGeometry(w, L, h);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
      return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    };
    const disco = (r, e, x, y, z, n) => mover(new THREE.CylinderGeometry(r, r, e, n || 24), V(x, y, z), new THREE.Euler(Math.PI / 2, 0, 0));
    const unir = lista => {
      let n = 0; const G = lista.map(g => { const q = g.index ? g.toNonIndexed() : g; if (!q.attributes.normal) q.computeVertexNormals(); n += q.attributes.position.count; return q; });
      const p = new Float32Array(n * 3), m = new Float32Array(n * 3); let o = 0;
      for (const g of G) { p.set(g.attributes.position.array, o); m.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
      const r = new THREE.BufferGeometry();
      r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(m, 3));
      return r;
    };

    /* ---------- registro de componentes ---------------------------------- */
    const raizG = new THREE.Group(); raizG.name = 'JWST';
    const comps = {}, orden = [];
    function pieza(id, datos) { comps[id] = Object.assign({ id, objs: [] }, datos); orden.push(id); return id; }
    /** Agrega al componente `id`, dentro de `padre`, una malla por material. */
    function agregar(id, padre, mats, rigido) {
      const c = comps[id], g = new THREE.Group(); g.name = id; g.userData.comp = id; g.userData.base = V(0, 0, 0);
      for (const k in mats) {
        const m = new THREE.Mesh(unir([].concat(mats[k]))); m.userData = { comp: id, mat: k, rigido: rigido || null }; m.name = id + ':' + k; g.add(m);
      }
      padre.add(g); c.objs.push(g); return g;
    }
    const grupo = (padre, x, y, z, nombre) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); g.name = nombre || ''; padre.add(g); return g; };

    /* ---------- jerarquía cinemática ------------------------------------- */
    const gBus = grupo(raizG, 0, 0, 0, 'plataforma');
    const gTorre = grupo(raizG, 0, 0, 0, 'telescopio');             // sube con la torre
    const ab = P.alaBisagra;
    const gAlaP = grupo(gTorre, ab.x, 0, ab.z, 'ala_babor'), gAlaS = grupo(gTorre, -ab.x, 0, ab.z, 'ala_estribor');
    const enAlaP = grupo(gAlaP, -ab.x, 0, -ab.z), enAlaS = grupo(gAlaS, ab.x, 0, -ab.z);
    const gProa = grupo(raizG, 0, P.palletProa.y, P.palletProa.z, 'pallet_proa');
    const gPopa = grupo(raizG, 0, P.palletPopa.y, P.palletPopa.z, 'pallet_popa');

    /* ====================== ESPEJO PRIMARIO ============================== */
    const Rp = F.OPTICA.primario.R, kp = F.OPTICA.primario.k;
    const sag = (x, y) => { const r = x * x + y * y; return r / Rp / (1 + Math.sqrt(1 - (1 + kp) * r / Rp / Rp)); };
    // Cara óptica: malla triangular fina apoyada sobre la cónica real.
    function caraSegmento(v, dz) {
      const cx = v.reduce((a, p) => a + p[0], 0) / 6, cy = v.reduce((a, p) => a + p[1], 0) / 6, N = 7, pos = [];
      const pt = (a, b, i, j) => { const u = i / N, w = j / N, x = cx + (a[0] - cx) * u + (b[0] - cx) * w, y = cy + (a[1] - cy) * u + (b[1] - cy) * w; return [x, y, sag(x, y) + dz].map(q => Math.round(q * 1e4) / 1e4); };   // a 0,1 mm: vértices compartidos idénticos
      for (let q = 0; q < 6; q++) {
        let a = v[q], b = v[(q + 1) % 6];
        if ((a[0] - cx) * (b[1] - cy) - (a[1] - cy) * (b[0] - cx) < 0) [a, b] = [b, a];
        for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
          pos.push(...pt(a, b, i, j), ...pt(a, b, i + 1, j), ...pt(a, b, i, j + 1));
          if (i + j < N - 1) pos.push(...pt(a, b, i + 1, j), ...pt(a, b, i + 1, j + 1), ...pt(a, b, i, j + 1));
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const n = new Float32Array(pos.length);          // normal exacta de la cónica (reflejos sin facetas)
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i], y = pos[i + 1], z = pos[i + 2] - dz, w = V(-x / Rp, -y / Rp, 1 - (1 + kp) * z / Rp).normalize();
        n[i] = w.x; n[i + 1] = w.y; n[i + 2] = w.z;
      }
      g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;
    }
    // Costado y costillas triangulares del sustrato de berilio.
    function sustrato(v) {
      const pos = [], E = 0.055; const cx = v.reduce((a, p) => a + p[0], 0) / 6, cy = v.reduce((a, p) => a + p[1], 0) / 6;
      let w = v; if (F.areaPoligono && (v[0][0] - cx) * (v[1][1] - cy) - (v[0][1] - cy) * (v[1][0] - cx) < 0) w = v.slice().reverse();
      for (let q = 0; q < 6; q++) {
        const a = w[q], b = w[(q + 1) % 6], za = sag(...a), zb = sag(...b);
        pos.push(a[0], a[1], za - E, b[0], b[1], zb - E, b[0], b[1], zb, a[0], a[1], za - E, b[0], b[1], zb, a[0], a[1], za);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const L = [g], z0 = sag(cx, cy);
      for (let d = 0; d < 3; d++) {
        const an = d * Math.PI / 3 + Math.atan2(w[1][1] - w[0][1], w[1][0] - w[0][0]), ux = Math.cos(an), uy = Math.sin(an), nx = -uy, ny = ux;
        for (let k = -2; k <= 2; k++) {
          const o = k * 0.22, ts = [];
          for (let q = 0; q < 6; q++) {                // recorte de la recta contra el hexágono
            const a = w[q], b = w[(q + 1) % 6], da = (a[0] - cx) * nx + (a[1] - cy) * ny - o, db = (b[0] - cx) * nx + (b[1] - cy) * ny - o;
            if (da * db < 0) { const t = da / (da - db); ts.push((a[0] + t * (b[0] - a[0]) - cx) * ux + (a[1] + t * (b[1] - a[1]) - cy) * uy); }
          }
          if (ts.length < 2) continue;
          const t1 = Math.min(...ts), t2 = Math.max(...ts), A = [cx + nx * o + ux * t1, cy + ny * o + uy * t1], B = [cx + nx * o + ux * t2, cy + ny * o + uy * t2];
          const c = mover(new THREE.BoxGeometry(t2 - t1, 0.006, 0.04), V((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, z0 - 0.034), new THREE.Euler(0, 0, an)), P3 = c.attributes.position;
          for (let i = 0; i < P3.count; i++) P3.setZ(i, P3.getZ(i) + ((P3.getX(i) - cx) * cx + (P3.getY(i) - cy) * cy) / Rp);   // sigue el plano tangente del segmento
          L.push(c);
        }
      }
      return L;
    }
    const alaDe = c => (c[0] > 2 ? enAlaP : c[0] < -2 ? enAlaS : gTorre);
    pieza('actuadores', { n: 'Actuadores de los segmentos', sub: 'optica', tipo: 'S', ex: [0, 0, -1.1],
      f: 'Seis actuadores en hexápodo dan los 6 grados de libertad de cada segmento; un séptimo, central, corrige su radio de curvatura.',
      d: [['Cantidad', '7 × 18 = 126 en el primario', 'V'], ['Paso fino', '7,7 nm', 'V'], ['Carrera total', '≈ 20 mm', 'V'], ['Forma', 'hexápodo de tres bípodes; cuerpos simplificados', 'S']] });
    F.PUPILA.segmentos.forEach((s, i) => {
      const [cx, cy] = s.c, r = Math.hypot(cx, cy), padre = alaDe(s.c), rig = padre === enAlaP ? 'alaP' : padre === enAlaS ? 'alaS' : 'ote';
      const id = 'seg_' + s.n;
      pieza(id, { n: 'Segmento ' + s.n, sub: 'optica', tipo: 'V', seg: i, ex: [cx * 0.55, cy * 0.55, 1.6],
        f: 'Uno de los 18 hexágonos del espejo primario cóncavo. ' + { A: 'Prescripción A: los seis más cercanos al centro.', B: 'Prescripción B: los seis de las puntas.', C: 'Prescripción C: los seis intermedios del borde.' }[s.n[0]] + (rig !== 'ote' ? ' Va montado en un ala plegable.' : ''),
        d: [['Ancho entre caras', '1,32 m', 'V'], ['Área', F.areaPoligono(s.v).toFixed(3).replace('.', ',') + ' m² (calculada de sus vértices)', 'V'], ['Material', 'berilio con baño de oro', 'V'], ['Centro V2, V3', cx.toFixed(3).replace('.', ',') + ' ; ' + cy.toFixed(3).replace('.', ',') + ' m', 'V'], ['Masa', '≈ 20 kg el espejo; ≈ 40 kg con su montaje (NASA y ESA dan cifras distintas)', 'V'], ['Costillas traseras', 'patrón triangular ilustrativo', 'S']] });
      const g = agregar(id, padre, { oro: caraSegmento(s.v, 0), berilio: sustrato(s.v) }, rig);
      g.userData.centro = V(cx, cy, sag(cx, cy));
      // hexápodo: tres bípodes entre el sustrato y el bastidor + actuador central de curvatura
      const z = sag(cx, cy) - 0.055, A = [], T = [];
      const fi = r > 0 ? Math.atan2(cy, cx) : 0;
      for (let k = 0; k < 3; k++) {
        const a = fi + k * 2 * Math.PI / 3, p = [cx + 0.38 * Math.cos(a), cy + 0.38 * Math.sin(a), z - 0.02];
        T.push(disco(0.07, 0.02, p[0], p[1], z - 0.012, 12));
        for (const q of [-1, 1]) {
          const b = a + q * 0.62, e = [cx + 0.3 * Math.cos(b), cy + 0.3 * Math.sin(b), z - 0.2];
          const m = p.map((c, j) => c + (e[j] - c) * 0.35);
          T.push(barra(p, m, 0.01, 6)); A.push(barra(m, e, 0.026, 10), barra(e, [e[0], e[1], e[2] - 0.015], 0.034, 10));
        }
        T.push(barra([cx, cy, z - 0.05], p, 0.008, 6));
        T.push(perfil([cx + 0.33 * Math.cos(a), cy + 0.33 * Math.sin(a), z - 0.215], [cx + 0.33 * Math.cos(a + 2.094), cy + 0.33 * Math.sin(a + 2.094), z - 0.215], 0.03, 0.02));
      }
      A.push(barra([cx, cy, z - 0.14], [cx, cy, z - 0.02], 0.032, 12));
      agregar('actuadores', padre, { actuador: A, metal: T }, rig);
    });

    /* ====================== ESTRUCTURA POSTERIOR ========================= */
    pieza('backplane', { n: 'Estructura posterior del primario', sub: 'estructura', tipo: 'A', ex: [0, 0, -2.3],
      f: 'Bastidor de material compuesto que sostiene los 18 segmentos sin deformarse en frío. La parte central queda fija y dos alas rotan con tres segmentos cada una.',
      d: [['Partes', 'centro + 2 alas plegables', 'V'], ['Segmentos por ala', '3', 'V'], ['Reticulado', 'trazado aproximado sobre diagramas', 'A'], ['Eje de las alas', 'x = ±1,72 m (estimado)', 'A']] });
    const zT = -0.27, zB = -0.72;                      // planos del reticulado
    function cercha(nodos, aristas, r, zs) {           // dos planos + montantes + diagonales
      const L = [];
      aristas.forEach(([a, b], i) => {
        const p = nodos[a], q = nodos[b];
        L.push(perfil([p[0], p[1], zs[0]], [q[0], q[1], zs[0]], r, r), perfil([p[0], p[1], zs[1]], [q[0], q[1], zs[1]], r, r));
        L.push(barra([p[0], p[1], zs[i % 2]], [q[0], q[1], zs[1 - i % 2]], r * 0.3, 6));
      });
      nodos.forEach(p => L.push(perfil([p[0], p[1], zs[0]], [p[0], p[1], zs[1]], r, r)));
      return L;
    }
    {
      const N = [[-1.45, 2.4], [0, 2.9], [1.45, 2.4], [-1.5, 1.0], [-0.62, 1.15], [0.62, 1.15], [1.5, 1.0], [-1.5, -1.0], [-0.62, -1.15], [0.62, -1.15], [1.5, -1.0], [-1.45, -2.4], [0, -2.9], [1.45, -2.4], [-0.7, 0], [0.7, 0], [-1.5, 0], [1.5, 0]];
      const A = [[0, 1], [1, 2], [0, 3], [2, 6], [0, 4], [1, 4], [1, 5], [2, 5], [3, 4], [4, 5], [5, 6], [3, 16], [16, 7], [6, 17], [17, 10], [4, 14], [14, 8], [5, 15], [15, 9], [14, 16], [15, 17], [7, 8], [8, 9], [9, 10], [7, 11], [8, 11], [8, 12], [9, 12], [9, 13], [10, 13], [11, 12], [12, 13], [3, 14], [6, 15], [7, 14], [10, 15]];
      const pern = N.map(p => disco(0.045, 0.02, p[0], p[1], zB - 0.03, 10));
      agregar('backplane', gTorre, { carbono: cercha(N, A, 0.055, [zT - 0.06, zB]), metal: pern }, 'ote');
      for (const s of [1, -1]) {
        const W = [[1.9 * s, 1.9], [2.65 * s, 1.35], [2.65 * s, 0], [2.65 * s, -1.35], [1.9 * s, -1.9], [1.9 * s, 0.7], [1.9 * s, -0.7]];
        const E = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 4], [5, 1], [5, 2], [6, 2], [6, 3]];
        const bis = [], pad = s > 0 ? enAlaP : enAlaS;
        for (const y of [-1.75, -0.6, 0.6, 1.75]) { bis.push(barra([ab.x * s, y - 0.12, ab.z - 0.05], [ab.x * s, y + 0.12, ab.z - 0.05], 0.045, 12), perfil([ab.x * s, y, ab.z - 0.05], [1.9 * s, y, -0.34], 0.06, 0.05)); }
        agregar('backplane', pad, { carbono: cercha(W, E, 0.05, [-0.24, -0.5]), metal: bis }, s > 0 ? 'alaP' : 'alaS');
      }
    }

    /* ====================== SECUNDARIO Y SU TRÍPODE ====================== */
    const O = F.OPTICA, Zs = O.secundario.z;
    pieza('smss', { n: 'Soporte desplegable del secundario', sub: 'estructura', tipo: 'A', ex: [0, 0, 1.2],
      f: 'Trípode de tubos de compuesto que adelanta el espejo secundario. En el lanzamiento viaja plegado contra el primario; dos bisagras inferiores giran y el brazo superior se endereza y traba.',
      d: [['Largo de cada brazo', '≈ 7,6 m (NASA: casi 25 pies)', 'V'], ['Dirección de los brazos', 'arriba, 240° y 300°: vértices de STPSF', 'V'], ['Bisagra intermedia', 'posición estimada del diagrama', 'A'], ['Precisión al trabar', '≈ 1,5 mm', 'V']] });
    pieza('secundario', { n: 'Espejo secundario convexo', sub: 'optica', tipo: 'V', ex: [0, 0, 2.2],
      f: 'Recibe el cono de luz del primario y lo reenvía al centro. Es convexo: alarga la focal sin alargar el telescopio.',
      d: [['Diámetro', '0,74 m', 'V'], ['Radio de curvatura', '1.778,9 mm', 'V'], ['Constante cónica', '−1,6598 (hiperboloide)', 'V'], ['Distancia al primario', '7,169 m', 'V'], ['Actuadores', '6 (hexápodo propio)', 'V']] });
    const bi = P.baseInf, bs = P.baseSup, vert = V(0, 0, Zs + 0.16);
    const gSec = grupo(gTorre, 0, bi[1], bi[2], 'tripode_inferior');        // gira sobre la línea de bases inferiores
    const enSec = grupo(gSec, 0, -bi[1], -bi[2]);
    {
      const t = [], m = [], h = [];
      for (const s of [1, -1]) {
        const a = [bi[0] * s, bi[1], bi[2]], b = [0.24 * s, -0.36, vert.z];
        t.push(barra(a, b, 0.05, 14));
        const q = a.map((c, i) => c + (b[i] - c) * 0.5);
        h.push(barra(q.map((c, i) => c - (b[i] - a[i]) * 0.012), q.map((c, i) => c + (b[i] - a[i]) * 0.012), 0.075, 14));
        m.push(barra([a[0] - 0.09, a[1], a[2]], [a[0] + 0.09, a[1], a[2]], 0.055, 14));
      }
      // anillo que sostiene el secundario
      const an = new THREE.TorusGeometry(0.42, 0.035, 10, 40).translate(0, 0, vert.z);
      m.push(an, disco(0.40, 0.05, 0, 0, vert.z + 0.08, 36));
      agregar('smss', enSec, { plateado: t, metal: m, negro: h }, 'smssInf');
      const Rs = O.secundario.R, ks = O.secundario.k, pts = [];
      const zs = r => Zs + r * r / Rs / (1 + Math.sqrt(1 - (1 + ks) * r * r / Rs / Rs));
      const g = new THREE.BufferGeometry(), pos = [], nor = [];
      const nr = 14, na = 56, q = (i, j) => { const r = 0.37 * i / nr, a = 2 * Math.PI * j / na; return [r * Math.cos(a), r * Math.sin(a), zs(r)]; };
      const nn = p => { const w = V(p[0] / Rs, p[1] / Rs, -(1 - (1 + ks) * (p[2] - Zs) / Rs)).normalize(); return [w.x, w.y, w.z]; };
      for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) {
        const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1);
        for (const p of [a, c, b, a, d, c]) { pos.push(...p); nor.push(...nn(p)); }
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const ac = [];
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = a + (k % 2 ? 0.3 : -0.3); ac.push(barra([0.26 * Math.cos(a), 0.26 * Math.sin(a), zs(0.26) + 0.03], [0.34 * Math.cos(b), 0.34 * Math.sin(b), vert.z + 0.05], 0.014, 8)); }
      agregar('secundario', enSec, { oro: g, berilio: disco(0.365, 0.035, 0, 0, zs(0.37) + 0.02, 48), actuador: ac }, 'smssInf');
    }
    // brazo superior en dos tramos: se resuelve con triángulo (dos barras rígidas)
    const apice0 = V(0, 0.40, vert.z), base = V(...bs), Ltot = apice0.distanceTo(base);
    // La posición de la bisagra se elige para que, plegada, quede 1,6 m por delante (libra la nariz del AOS) del primario.
    let L2s = Ltot / 2, L1s = L2s;                                    // L1: bisagra→ápice; L2: base→bisagra
    { const r = Math.hypot(apice0.y - bi[1], vert.z - bi[2]), ap = V(0, bi[1] + Math.sqrt(r * r - 1), bi[2] + 1), d = ap.sub(base), D = d.length(), uy = d.y / D, uz = d.z / D; let a = 0, b = D - 1e-6;
      for (let i = 0; i < 50; i++) { const K = (a + b) / 2, l2 = (Ltot - K) / 2, l1 = Ltot - l2, x = (D * D + l2 * l2 - l1 * l1) / (2 * D), h = Math.sqrt(Math.max(0, l2 * l2 - x * x)); if (base.z + uz * x + Math.abs(uy) * h > 1.6) a = K; else b = K; L2s = l2; L1s = l1; } }
    const gS2 = grupo(gTorre, 0, bs[1], bs[2], 'brazo_sup_base'), gS1 = grupo(gTorre, 0, 0, 0, 'brazo_sup_apice');
    agregar('smss', gS2, { plateado: barra([0, 0, 0], [0, 0, L2s - 0.06], 0.05, 14), metal: barra([-0.09, 0, 0], [0.09, 0, 0], 0.055, 14) }, 'smssSup');
    agregar('smss', gS1, { plateado: barra([0, 0, 0.06], [0, 0, L1s], 0.05, 14), negro: [caja(0.15, 0.14, 0.2, 0, 0, 0)] }, 'smssSup');

    /* ====================== ÓPTICA DE POPA (AOS) ========================= */
    pieza('terciario', { n: 'Espejo terciario', sub: 'optica', tipo: 'V', ex: [0, 0, -1.7],
      f: 'Cóncavo y fijo, dentro del subsistema de óptica posterior. Es el tercer espejo del anastigmático: corrige a la vez aberración esférica, coma y astigmatismo.',
      d: [['Tamaño', '0,73 × 0,52 m', 'V'], ['Radio de curvatura', '3.016,2 mm', 'V'], ['Constante cónica', '−0,6595 (elipsoide)', 'V'], ['Posición V1', '−796,3 mm', 'V'], ['Recorte', 'fuera de eje; centro V3 ≈ +0,2 m según el trazado', 'A']] });
    pieza('fsm', { n: 'Espejo de dirección fina (FSM)', sub: 'optica', tipo: 'V', ex: [0, 0, 0.9],
      f: 'Espejo plano que se inclina muchas veces por segundo para que la imagen no tiemble. Está donde se forma la imagen de la pupila.',
      d: [['Forma', 'plano', 'V'], ['Posición V1', '+1.047,5 mm', 'V'], ['Diámetro dibujado', '0,17 m: el mínimo que contiene el haz trazado', 'A'], ['Función', 'estabiliza la puntería guiado por el FGS', 'V']] });
    pieza('aos', { n: 'Subsistema de óptica posterior (AOS)', sub: 'estructura', tipo: 'A', ex: [0, 0, 0.45],
      f: 'Carcasa oscura que asoma por el hueco central del primario. Sostiene el terciario y el FSM y tapa la luz parásita.',
      d: [['Ubicación', 'hueco central del primario', 'V'], ['Forma exterior', 'tomada de fotografías de NASA', 'A']] });
    {
      const R = O.terciario.R, k = O.terciario.k, z0 = O.terciario.z, N = 20, M = 14, pos = [], nor = [];
      const q = (i, j) => { const x = -0.365 + 0.73 * i / N, y = 0.2 - 0.26 + 0.52 * j / M, r = x * x + y * y; return [x, y, z0 + r / R / (1 + Math.sqrt(1 - (1 + k) * r / R / R))]; };
      const nn = p => { const w = V(-p[0] / R, -p[1] / R, 1).normalize(); return [w.x, w.y, w.z]; };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); for (const p of [a, b, c, a, c, d]) { pos.push(...p); nor.push(...nn(p)); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      agregar('terciario', gTorre, { oro: g, berilio: caja(0.75, 0.54, 0.035, 0, 0.2, z0 - 0.022) }, 'aos');
      agregar('fsm', gTorre, { oro: disco(0.085, 0.004, 0, 0, O.fsm.z + 0.002, 40), metal: [disco(0.09, 0.03, 0, 0, O.fsm.z + 0.022, 40), disco(0.05, 0.05, 0, 0, O.fsm.z + 0.06, 20)] }, 'aos');
      // Nariz: tronco piramidal abierto arriba (ventana de entrada de la luz, V3 > 0,1)
      const L = [], a = [0.42, -0.42, 0.52, -0.05], b = [0.24, -0.17, 0.34, 1.14];
      const es = ([w, y0, y1, z]) => [[-w, y0, z], [w, y0, z], [w, y1, z], [-w, y1, z]];
      const A = es(a), B = es(b), quad = (p, q2, r, s) => { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q2, ...r, ...p, ...r, ...s], 3)); g2.computeVertexNormals(); return g2; };
      for (let i = 0; i < 4; i++) L.push(quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]));
      L.push(caja(0.48, 0.255, 0.015, 0, -0.04, 1.145));                         // tapa que porta el FSM
      for (let i = 0; i < 4; i++) L.push(barra(A[i], B[i], 0.012, 6));
      const ho = new THREE.Shape(); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; ho[i ? 'lineTo' : 'moveTo'](0.735 * Math.cos(t), 0.735 * Math.sin(t)); }
      const hu = new THREE.Path(); [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.52], [-0.42, 0.52]].forEach((p, i) => hu[i ? 'lineTo' : 'moveTo'](...p)); ho.holes.push(hu);
      L.push(new THREE.ExtrudeGeometry(ho, { depth: 0.02, bevelEnabled: false }).translate(0, 0, -0.07));
      const T = []; for (const s of [1, -1]) for (const y of [-0.12, 0.5]) T.push(barra([0.4 * s, y, -0.8], [0.4 * s, y, -0.07], 0.018, 8));
      T.push(caja(0.86, 0.03, 0.06, 0, 0.5, -0.8), caja(0.86, 0.03, 0.06, 0, -0.12, -0.8));
      agregar('aos', gTorre, { negro: L, metal: T }, 'aos');
    }

    /* ====================== ISIM E INSTRUMENTOS ========================== */
    pieza('isim', { n: 'Módulo de instrumentos (ISIM)', sub: 'ciencia', tipo: 'A', ex: [0, 0, -4.2],
      f: 'Jaula de compuesto detrás del primario que aloja los cuatro instrumentos, más sus radiadores, que tiran el calor al espacio profundo.',
      d: [['Instrumentos', '4: NIRCam, NIRSpec, MIRI y FGS/NIRISS', 'V'], ['Temperatura', '≈ 40 K por enfriamiento pasivo', 'V'], ['Radiador ADIR', 'se despliega a popa', 'V'], ['Dimensiones', 'estimadas del diagrama lateral', 'A']] });
    const I0 = { x: 0.98, y0: -1.45, y1: 0.95, z0: -1.02, z1: -2.42 };
    {
      const n = []; for (const x of [-I0.x, I0.x]) for (const y of [I0.y0, I0.y1]) for (const z of [I0.z0, I0.z1]) n.push([x, y, z]);
      const L = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (n[i].filter((c, k) => c !== n[j][k]).length === 1) L.push(perfil(n[i], n[j], 0.05, 0.05));
      for (const x of [-I0.x, I0.x]) { L.push(barra([x, I0.y0, I0.z0], [x, I0.y1, I0.z1], 0.02, 8), barra([x, I0.y1, I0.z0], [x, I0.y0, I0.z1], 0.02, 8)); }
      for (const s of [1, -1]) for (const y of [-1.2, 0.9]) L.push(barra([0.9 * s, y, I0.z0], [1.3 * s, y * 0.9, zB], 0.03, 8));   // montajes cinemáticos
      // radiadores fijos: paneles a ambos lados, aletas finas
      const R = []; for (const s of [1, -1]) R.push(caja(0.03, 1.6, 1.15, 1.06 * s, -0.1, -1.72)); R.push(caja(1.9, 0.03, 1.2, 0, 1.03, -1.75, [0.18, 0, 0]));
      const Rb = []; for (const s of [1, -1]) for (let k = 0; k < 7; k++) Rb.push(caja(0.012, 1.55, 0.012, 1.08 * s, -0.1, -1.2 - k * 0.17));
      agregar('isim', gTorre, { carbono: L, radiador: R, metal: Rb }, 'isim');
    }
    const gAdir = grupo(gTorre, 0, 1.0, -2.50, 'ADIR');
    agregar('isim', gAdir, { radiador: [caja(1.7, 1.5, 0.03, 0, -0.77, -0.02)], metal: [barra([-0.8, 0, 0], [0.8, 0, 0], 0.025, 10), ...[-0.7, 0, 0.7].map(x => caja(0.03, 1.45, 0.02, x, -0.77, -0.04))] }, 'adir');
    const inst = (id, n, f, d, mats, ex) => { pieza(id, { n, sub: 'ciencia', tipo: 'S', ex, f, d }); agregar(id, gTorre, mats, id); };
    const campo = k => { const c = F.CAMPOS[k]; return [`Campo en el cielo (V2, V3)`, `${c.v2.toFixed(1).replace('.', ',')}″ ; ${c.v3.toFixed(1).replace('.', ',')}″`, 'V']; };
    const caj = ['Forma interna', 'volumen esquemático; no reproduce los planos', 'S'];
    inst('nircam', 'NIRCam', 'Cámara del infrarrojo cercano: imágenes profundas y, además, el sensor con el que se alinean los 18 segmentos.',
      [['Longitudes de onda', '0,6 – 5,0 µm', 'V'], campo('NIRCam'), ['Módulos', 'A y B, gemelos', 'V'], caj],
      { metal: [caja(1.05, 0.04, 1.05, 0, 0.0, -1.75)], instA: [caja(0.46, 0.42, 0.86, 0.26, 0.24, -1.75), caja(0.46, 0.42, 0.86, -0.26, 0.24, -1.75)], negro: [disco(0.09, 0.1, 0.26, 0.24, -1.3), disco(0.09, 0.1, -0.26, 0.24, -1.3), barra([0.26, 0.45, -1.9], [0.26, 0.56, -1.9], 0.12, 20), barra([-0.26, 0.45, -1.9], [-0.26, 0.56, -1.9], 0.12, 20)] }, [0, 2.4, -4.2]);
    inst('nirspec', 'NIRSpec', 'Espectrógrafo del infrarrojo cercano: separa la luz de muchos objetos a la vez mediante microobturadores. Aporte de ESA.',
      [['Longitudes de onda', '0,6 – 5,3 µm', 'V'], campo('NIRSpec'), ['Resolución espectral', '≈ 100, 1.000 o 2.700', 'V'], caj],
      { instB: [caja(0.46, 0.7, 1.05, 0.68, -0.52, -1.75)], metal: [caja(0.05, 0.86, 1.15, 0.42, -0.5, -1.75), caja(0.5, 0.03, 1.1, 0.68, -0.9, -1.75)], negro: [disco(0.1, 0.12, 0.66, -0.4, -1.18), disco(0.08, 0.12, 0.72, -0.68, -1.18)] }, [2.6, -0.4, -4.2]);
    inst('miri', 'MIRI', 'Cámara y espectrógrafo del infrarrojo medio. Ve lo más frío y por eso necesita estar por debajo de 7 K, con refrigeración activa.',
      [['Longitudes de onda', '4,9 – 28,8 µm', 'V'], campo('MIRI'), ['Temperatura', '< 7 K (activa)', 'V'], caj],
      { instC: [caja(0.44, 0.62, 0.8, -0.7, -0.42, -1.8)], metal: [barra([-0.5, -0.75, -1.45], [-0.62, -0.62, -1.5], 0.02, 8), barra([-0.88, -0.75, -1.45], [-0.8, -0.62, -1.5], 0.02, 8), barra([-0.7, -0.95, -2.1], [-0.7, -0.7, -2.1], 0.02, 8), caja(0.5, 0.03, 0.9, -0.7, -0.96, -1.8)], negro: [disco(0.11, 0.14, -0.7, -0.4, -1.35)] }, [-2.6, -0.4, -4.2]);
    inst('fgs', 'FGS / NIRISS', 'Dos instrumentos en una caja: el FGS guía la puntería mirando una estrella y NIRISS toma imágenes y espectros sin rendija. Aporte de Canadá.',
      [['Longitudes de onda', '0,8 – 5,0 µm (FGS); 0,6 – 5,0 µm (NIRISS)', 'V'], campo('FGS'), ['NIRISS (V2, V3)', '−290,1″ ; −697,5″', 'V'], caj],
      { instD: [caja(0.8, 0.36, 0.95, 0, -1.18, -1.75)], metal: [caja(0.9, 0.03, 1.05, 0, -1.38, -1.75)], negro: [disco(0.07, 0.1, 0.2, -1.12, -1.24), disco(0.07, 0.1, -0.2, -1.12, -1.24)] }, [0, -2.2, -4.2]);

    /* ====================== TORRE Y PLATAFORMA =========================== */
    pieza('torre', { n: 'Torre desplegable (DTA)', sub: 'estructura', tipo: 'A', ex: [0, -0.7, -0.6],
      f: 'Mástil telescópico que separa el telescopio frío de la plataforma caliente y hace lugar para que se abran las capas del escudo.',
      d: [['Recorrido', '≈ 1,2 m', 'V'], ['Sección', 'estimada', 'A']] });
    const zTo = -1.15;                                  // eje de la torre
    agregar('torre', gTorre, { plateado: barra([0, -4.86, zTo], [0, -2.75, zTo], 0.2, 24), carbono: [[1.2, -2.3, -0.6], [-1.2, -2.3, -0.6], [0.8, -1.5, -2.2], [-0.8, -1.5, -2.2]].map(p => barra([0, -2.85, zTo], p, 0.045, 10)), metal: [barra([0, -2.95, zTo], [0, -2.72, zTo], 0.27, 24)] }, 'torre');
    agregar('torre', gBus, { metal: barra([0, -5.9, zTo], [0, -4.72, zTo], 0.26, 24) }, 'bus');
    pieza('bus', { n: 'Plataforma de servicio (bus)', sub: 'servicio', tipo: 'A', ex: [0, -2.2, 0],
      f: 'La parte caliente: energía, computadora, comunicaciones, ruedas de reacción y propulsores. Siempre del lado del Sol.',
      d: [['Temperatura', '≈ 300 K (ambiente)', 'V'], ['Dimensiones', 'estimadas del diagrama lateral', 'A'], ['Detalles exteriores', 'radiadores, rastreadores y toberas ilustrativos', 'S']] });
    {
      const y = P.busTecho - P.busAlto / 2, z = (P.busProa + P.busPopa) / 2, D = P.busProa - P.busPopa, W = P.busAncho, H = P.busAlto;
      const sh = new THREE.Shape(), c = 0.45; [[-W / 2 + c, -D / 2], [W / 2 - c, -D / 2], [W / 2, -D / 2 + c], [W / 2, D / 2 - c], [W / 2 - c, D / 2], [-W / 2 + c, D / 2], [-W / 2, D / 2 - c], [-W / 2, -D / 2 + c]].forEach((p, i) => sh[i ? 'lineTo' : 'moveTo'](p[0], -p[1]));
      const cu = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - H / 2, z);
      const pan = [], det = [], per = [], tob = [];
      for (const s of [1, -1]) { for (let k = 0; k < 3; k++) pan.push(caja(0.03, 1.05, 0.56, (W / 2 + 0.02) * s, y, z - 0.62 + k * 0.62)); for (let k = 0; k < 9; k++) det.push(caja(0.03, 0.012, 1.9, (W / 2 + 0.05) * s, y - 0.44 + k * 0.11, z)); }
      for (const s of [1, -1]) for (const q of [1, -1]) { tob.push(barra([1.12 * s, y - H / 2, z + 1.12 * q], [1.2 * s, y - H / 2 - 0.14, z + 1.2 * q], 0.03, 12, 0.055)); per.push(barra([1.05 * s, y - H / 2 + 0.05, z + 1.05 * q], [1.05 * s, y - H / 2 - 0.03, z + 1.05 * q], 0.09, 14)); }
      for (const x of [-0.35, 0, 0.35]) { det.push(barra([x, y - H / 2, 0.15], [x, y - H / 2 - 0.2, 0.3], 0.07, 16, 0.1)); }      // rastreadores de estrellas
      for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI; per.push(barra([1.15 * Math.cos(a), P.busTecho - 0.005, z + 1.15 * Math.sin(a)], [1.15 * Math.cos(a), P.busTecho + 0.018, z + 1.15 * Math.sin(a)], 0.022, 6)); }
      agregar('bus', gBus, { manta: cu, radiador: pan, metal: det.concat(per), negro: tob }, 'bus');
    }
    pieza('panel', { n: 'Panel solar', sub: 'servicio', tipo: 'A', ex: [0, -2.8, -1.6],
      f: 'Un ala de cinco paños que se abre media hora después del despegue: es lo primero que se despliega, porque la batería dura poco.',
      d: [['Paños', '5', 'V'], ['Potencia', '≈ 2 kW', 'V'], ['Tamaño y ubicación', 'estimados', 'A']] });
    const gPan = [], lp = P.solarPanel;
    { let pad = grupo(raizG, 0, -6.28, -2.36, 'panel_0');
      for (let k = 0; k < 5; k++) {
        const g = k ? grupo(pad, 0, 0, -lp, 'panel_' + k) : pad; gPan.push(g);
        const cel = [], mar = [caja(1.9, 0.03, lp - 0.03, 0, 0, -lp / 2)];
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) cel.push(caja(0.295, 0.006, 0.255, -0.775 + i * 0.31, -0.018, -0.16 - j * 0.275));
        mar.push(barra([-0.9, 0, 0], [0.9, 0, 0], 0.018, 8));
        agregar('panel', g, { celda: cel, metal: mar }, 'solar'); pad = g;
      } }
    pieza('antena', { n: 'Antena de alta ganancia', sub: 'servicio', tipo: 'A', ex: [0, -3.4, 0.6],
      f: 'Plato móvil que apunta a la Tierra y envía los datos dos veces por día.',
      d: [['Diámetro', '0,6 m', 'V'], ['Datos', '≥ 28,6 GB por contacto', 'V'], ['Brazo', 'geometría estimada', 'A']] });
    const gAnt = grupo(raizG, 0.75, -6.64, -2.0, 'antena');
    agregar('antena', gBus, { metal: barra([0.75, -6.3, -2.0], [0.75, -6.64, -2.0], 0.035, 12) }, 'busInt');
    { const p = []; for (let i = 0; i <= 12; i++) { const r = 0.3 * i / 12; p.push(new THREE.Vector2(r, -r * r / (4 * 0.24))); }
      const plato = new THREE.LatheGeometry(p, 40).translate(0, -0.36, 0);
      agregar('antena', gAnt, { blanco: plato, metal: [barra([0, 0, 0], [0, -0.36, 0], 0.03, 12), barra([-0.09, 0, 0], [0.09, 0, 0], 0.045, 14), barra([0, -0.36, 0], [0, -0.58, 0], 0.012, 8), barra([0, -0.56, 0], [0, -0.62, 0], 0.045, 14)] }, 'antena'); }

    /* ====================== CRIOGENIA DE MIRI ============================ */
    pieza('crio', { n: 'Refrigeración criogénica de MIRI', sub: 'crio', tipo: 'S', ex: [-2.2, -1.2, 0],
      f: 'Un compresor de tubo pulsante preenfría helio en la plataforma; el gas sube por la torre y una etapa Joule–Thomson lo expande junto a MIRI. Es el único instrumento con frío activo.',
      d: [['Preenfriador', 'tubo pulsante de 3 etapas, ≈ 18 K', 'V'], ['Etapa final', 'Joule–Thomson, ≈ 6 K', 'V'], ['Calor extraído', '≈ 65 mW a 6 K', 'V'], ['Trazado de cañerías', 'ilustrativo', 'S']] });
    agregar('crio', gBus, { crio: [barra([-0.95, -5.75, -1.0], [-0.35, -5.75, -1.0], 0.12, 20), barra([-0.95, -5.4, -1.35], [-0.45, -5.4, -1.35], 0.09, 20), barra([-0.65, -5.63, -1.0], [-0.65, -5.05, -1.0], 0.05, 16), barra([-0.52, -5.63, -1.0], [-0.52, -5.2, -1.0], 0.035, 16), barra([-0.78, -5.63, -1.0], [-0.78, -5.3, -1.0], 0.03, 16)], metal: [caja(0.8, 0.05, 0.7, -0.65, -5.92, -1.1)] }, 'busInt');
    { const cv = new THREE.CatmullRomCurve3([[-0.3, -4.86, -1.2], [-0.3, -3.4, -1.25], [-0.45, -2.6, -1.35], [-0.8, -1.75, -1.6], [-0.86, -1.1, -1.72], [-0.8, -0.74, -1.8]].map(p => V(...p)));
      const cv2 = new THREE.CatmullRomCurve3(cv.points.map(p => p.clone().add(V(-0.06, 0, -0.03))));
      agregar('crio', gTorre, { crio: [new THREE.TubeGeometry(cv, 60, 0.014, 8), new THREE.TubeGeometry(cv2, 60, 0.014, 8), barra([-0.86, -0.82, -1.8], [-0.7, -0.82, -1.8], 0.05, 16)] }, 'flex'); }

    /* ====================== ESCUDO TÉRMICO =============================== */
    const zProa = P.escudoProa, zPopa = P.escudoProa - P.escudoLargo, xMed = P.escudoAncho / 2, zMed = -0.7;
    const lerp = (a, b, t) => a + (b - a) * t;
    // Seis esquinas: 2 en proa, 2 en popa, 2 en las puntas de los mástiles laterales.
    const esquinas = [[1.5, zProa, 'p'], [xMed, zMed, 'm'], [1.35, zPopa, 'a'], [-1.35, zPopa, 'a'], [-xMed, zMed, 'm'], [-1.5, zProa, 'p']];
    const yEsq = (t, f) => { const q = { p: P.yProa, m: P.yMedio, a: P.yPopa }[t]; return lerp(q[0], q[1], f); };
    const NA = 120, NR = 16, cont = [];
    esquinas.forEach((e, i) => {                       // borde: lados en catenaria (tensados hacia adentro)
      const s = esquinas[(i + 1) % 6], largo = Math.hypot(s[0] - e[0], s[1] - e[1]);
      for (let k = 0; k < NA / 6; k++) {
        const t = k / (NA / 6), c = 4 * t * (1 - t) * largo * 0.055; let nx = -(s[1] - e[1]) / largo, nz = (s[0] - e[0]) / largo;
        const x = lerp(e[0], s[0], t), z = lerp(e[1], s[1], t); if (nx * x + nz * (z + 0.7) > 0) { nx = -nx; nz = -nz; }
        cont.push({ x: x + nx * c, z: z + nz * c, a: e[2], b: s[2], t });
      }
    });
    const areaCapa = i => { const e = lerp(1, P.capaChica, i / 4); let a = 0; cont.forEach((p, k) => { const q = cont[(k + 1) % NA]; a += p.x * q.z - q.x * p.z; }); return Math.abs(a) / 2 * e * e; };
    const nomCapa = ['sol', 'media', 'media', 'media', 'fría'];
    const capas = [];
    for (let i = 0; i < 5; i++) {
      pieza('capa' + (i + 1), { n: 'Capa ' + (i + 1) + (i === 0 ? ' (lado Sol)' : i === 4 ? ' (lado telescopio)' : ''), sub: 'escudo', tipo: 'A', capa: i, ex: [0, -1.9 + i * 0.62, 0],
        f: i === 0 ? 'La más caliente. Con la 2, lleva silicio dopado en la cara al Sol: refleja y, sobre todo, emite muy bien el calor.' : i === 4 ? 'La más chica y la más fría: es lo único del escudo que el telescopio ve.' : 'Membrana intermedia. El calor que pasa entre capas se escapa por los costados porque el hueco se abre hacia afuera.',
        d: [['Espesor', i ? '0,025 mm' : '0,050 mm', 'V'], ['Material', 'Kapton E', 'V'], ['Recubrimiento', (i < 2 ? 'silicio dopado (≈ 50 nm) al Sol + ' : '') + 'aluminio (≈ 100 nm)', 'V'], ['Extensión del escudo', '21,197 × 14,162 m', 'V'], ['Área dibujada', areaCapa(i).toFixed(0) + ' m²', 'A'], ['Curvatura y separación', 'catenarias aproximadas', 'A']] });
      const g = new THREE.BufferGeometry(), idx = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NA * (NR + 1) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NA * (NR + 1) * 3), 3));
      for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const b = (a + 1) % NA, p = r * NA + a, q = r * NA + b; idx.push(p, p + NA, q, q, p + NA, q + NA); }
      g.setIndex(idx);
      const h = new THREE.Group(); h.name = 'capa' + (i + 1); h.userData = { comp: 'capa' + (i + 1), base: V(0, 0, 0) };
      const m = new THREE.Mesh(g); m.userData = { comp: 'capa' + (i + 1), mat: i < 2 ? 'kaptonSi' : 'kapton', membrana: true }; m.name = 'capa' + (i + 1) + ':membrana'; h.add(m); raizG.add(h);
      comps['capa' + (i + 1)].objs.push(h); capas.push({ g, m, h });
    }
    /** Altura y posición de un punto de la capa i (r de 0 a 1, a = índice de borde). */
    function puntoCapa(i, r, a, w, ten) {
      const p = cont[a], f = i / 4, e = lerp(1, P.capaChica, f);
      let x = p.x * e * r, z = (p.z + 0.7) * e * r - 0.7;
      const lim = lerp(1.25, xMed, x > 0 ? w.p : w.s); if (Math.abs(x) > lim) x = Math.sign(x) * (lim + 0.02 * Math.sin(a * 2.1 + i));
      const sep = lerp(0.12, 1, ten), yb = lerp(yEsq(p.a, 0), yEsq(p.b, 0), p.t), yt = lerp(yEsq(p.a, f), yEsq(p.b, f), p.t);
      const borde = lerp(yb, yt, sep), centro = lerp(lerp(P.yCentro1, P.yCentro5, f * 0.35), lerp(P.yCentro1, P.yCentro5, f), ten);
      let y = lerp(centro, borde, Math.pow(r, 1.25));
      const flojo = 1 - ten;                           // sin tensar: arrugas y comba
      y += flojo * (0.055 * Math.sin(a * 0.9 + i * 2 + r * 9) * r - 0.10 * Math.sin(Math.PI * r)) + 0.009 * Math.sin(a * 1.7 + i) * Math.sin(Math.PI * r);
      return [x, y, z];
    }
    function actualizarCapas(w, tens) {
      capas.forEach((c, i) => {
        const p = c.g.attributes.position.array; let k = 0;
        for (let r = 0; r <= NR; r++) for (let a = 0; a < NA; a++) { const q = puntoCapa(i, 0.055 + 0.945 * r / NR, a, w, tens[i]); p[k++] = q[0]; p[k++] = q[1]; p[k++] = q[2]; }
        c.g.attributes.position.needsUpdate = true; c.g.computeVertexNormals(); c.g.computeBoundingSphere(); c.g.computeBoundingBox();
      });
    }
    pieza('tensado', { n: 'Sistema de despliegue y tensado', sub: 'escudo', tipo: 'A', ex: [0, -2.6, 0],
      f: 'Dos pallets que se abaten, dos mástiles telescópicos laterales y cables que tiran de las seis esquinas de cada capa hasta dejarlas tirantes y separadas.',
      d: [['Pallets (UPS)', '2: proa y popa', 'V'], ['Mástiles laterales', '2 telescópicos, uno por lado', 'V'], ['Puntos de tensado dibujados', '6 por capa = 30 cables', 'A'], ['Largos y secciones', 'estimados', 'A']] });
    pieza('aleta', { n: 'Aleta de momento', sub: 'escudo', tipo: 'A', ex: [0, -1.2, -1.6],
      f: 'Pequeña vela en la popa. Equilibra la presión de la luz solar sobre el escudo y ahorra combustible.',
      d: [['Ubicación', 'extremo de popa del escudo', 'V'], ['Tamaño', 'estimado', 'A']] });
    // pallets: reticulado + bandeja; z local crece hacia la punta
    const pallet = (pad, L, w0, w1, sg, rig) => {
      const a = [], m = [], s = sg, N = 7;
      for (const q of [1, -1]) a.push(perfil([w0 * q, 0, 0], [w1 * q, 0, L * s], 0.07, 0.09), perfil([w0 * q, -0.16, 0.15 * s], [w1 * q, -0.16, L * s], 0.05, 0.05));
      for (let k = 0; k <= N; k++) { const t = k / N, w = lerp(w0, w1, t), z = L * t * s; a.push(perfil([-w, 0, z], [w, 0, z], 0.05, 0.05)); if (k < N) { const w2 = lerp(w0, w1, (k + 1) / N), z2 = L * (k + 1) / N * s; a.push(barra([k % 2 ? w : -w, 0, z], [k % 2 ? -w2 : w2, 0, z2], 0.018, 6)); for (const q of [1, -1]) a.push(barra([w * q, 0, z], [w2 * q, -0.16, z2], 0.014, 6)); } }
      m.push(barra([-w0 - 0.05, 0, 0], [w0 + 0.05, 0, 0], 0.06, 14)); for (const q of [1, -1]) m.push(caja(0.12, 0.16, 0.16, w1 * q, 0, L * s));
      agregar('tensado', pad, { carbono: a, metal: m }, rig);
    };
    const Lpr = Math.hypot(zProa - 0.25 - P.palletProa.z, 0.75), Lpo = Math.hypot(-zPopa - 0.25 + P.palletPopa.z, 0.7);
    pallet(gProa, Lpr, 1.05, 1.45, 1, 'proa'); pallet(gPopa, Lpo, 1.05, 1.3, -1, 'popa');
    // soportes fijos entre la plataforma y las bisagras
    agregar('tensado', gBus, { metal: [1, -1].flatMap(s => [perfil([0.95 * s, -5.3, 0.55], [0.95 * s, P.palletProa.y - 0.02, P.palletProa.z - 0.09], 0.09, 0.09), barra([0.95 * s, -6.0, 0.5], [0.95 * s, P.palletProa.y - 0.06, P.palletProa.z - 0.12], 0.03, 8), perfil([1.0 * s, -5.12, -2.25], [1.0 * s, P.palletPopa.y, P.palletPopa.z + 0.09], 0.08, 0.08)]) }, 'herrajes');
    // paquete de membranas plegadas y cubiertas protectoras
    const rollo = (pad, L, s, rig) => { const h = grupo(pad, 0, 0, 0, 'rollo'), l = []; for (let k = 0; k < 9; k++) l.push(caja(1.8 - (k % 2) * 0.1, 0.12 + 0.03 * Math.sin(k * 1.7), L / 9 * 0.98, 0, 0.115, s * (0.35 + (k + 0.45) * (L - 0.55) / 9))); agregar('tensado', h, { kapton: l }, rig); return h; };
    const roPr = rollo(gProa, Lpr, 1, 'proa'), roPo = rollo(gPopa, Lpo, -1, 'popa');
    // barras separadoras en las cuatro esquinas de proa/popa (se levantan al tensar)
    const sepa = []; for (const [pad, L, w, s] of [[gProa, Lpr, 1.45, 1], [gPopa, Lpo, 1.3, -1]]) for (const q of [1, -1]) { const g = grupo(pad, w * q, 0.05, L * s, 'separador'); agregar('tensado', g, { carbono: barra([0, 0, 0], [0, 1.5, 0], 0.035, 10), metal: [0, 1, 2, 3, 4].map(k => barra([-0.05, 0.12 + k * 0.33, 0], [0.05, 0.12 + k * 0.33, 0], 0.045, 10)) }, 'flex'); sepa.push([g, s]); }
    // mástiles laterales telescópicos (5 tramos)
    const mast = {}; for (const [k, s] of [['p', 1], ['s', -1]]) {
      const y0 = -5.42, x0 = 1.5, Lt = (xMed - 0.12 - x0) / 5, tr = [];
      agregar('tensado', gBus, { metal: barra([1.3 * s, y0, zMed], [(x0 + 0.05) * s, y0, zMed], 0.12, 18) }, 'herrajes');
      for (let j = 0; j < 5; j++) { const g = grupo(raizG, 0, 0, 0, 'mastil_' + k + j); agregar('tensado', g, { plateado: barra([x0 * s, y0, zMed], [(x0 + Lt) * s, y0, zMed], 0.095 - j * 0.013, 16), metal: barra([(x0 + Lt - 0.05) * s, y0, zMed], [(x0 + Lt) * s, y0, zMed], 0.105 - j * 0.013, 16) }, 'mastil'); tr.push(g); }
      const pu = grupo(raizG, 0, 0, 0, 'punta_' + k); agregar('tensado', pu, { carbono: barra([(x0 + Lt) * s, y0, zMed], [(x0 + Lt) * s, -3.98, zMed], 0.035, 10) }, 'flex');
      mast[k] = { tr, pu, s, Lt };
    }
    const cablesG = new THREE.BufferGeometry(); cablesG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30 * 6), 3));
    const cables = new THREE.LineSegments(cablesG, new THREE.LineBasicMaterial({ color: 0xd8dee3 })); cables.userData = { comp: 'tensado' }; cables.frustumCulled = false;
    { const g = new THREE.Group(); g.userData = { comp: 'tensado', base: V(0, 0, 0) }; g.add(cables); raizG.add(g); comps.tensado.objs.push(g); }
    // aleta de momento, bisagra en la punta del pallet de popa
    const gAle = grupo(gPopa, 0, -0.22, -Lpo - 0.06, 'aleta');
    agregar('aleta', gAle, { kapton: caja(2.2, 0.02, 1.35, 0, 0, -0.72), metal: [barra([-1.1, 0, 0], [1.1, 0, 0], 0.02, 8), barra([-1.1, 0, -1.4], [1.1, 0, -1.4], 0.018, 8), barra([-1.1, 0, 0], [-1.1, 0, -1.4], 0.018, 8), barra([1.1, 0, 0], [1.1, 0, -1.4], 0.018, 8)] }, 'aleta');

    /* ====================== CINEMÁTICA DEL DESPLIEGUE ==================== */
    const CLAVES = ['solar', 'antena', 'proa', 'popa', 'torre', 'aleta', 'cubiertas', 'mastilP', 'mastilS', 't1', 't2', 't3', 't4', 't5', 'smss', 'adir', 'alaP', 'alaS'];
    const desplegado = Object.fromEntries(CLAVES.map(k => [k, 1])), plegado = Object.fromEntries(CLAVES.map(k => [k, 0]));
    const RAD = Math.PI / 180;
    const angPr = Math.asin(0.75 / Lpr), angPo = Math.asin(0.7 / Lpo);
    // Ángulo que lleva el trípode inferior a casi la vertical, 1 m por delante de sus bases.
    const apR = Math.hypot(apice0.y - bi[1], vert.z - bi[2]), a0 = Math.atan2(vert.z - bi[2], apice0.y - bi[1]);
    const a1 = Math.asin(1 / apR), giroSec = a1 - a0;
    const actual = Object.assign({}, desplegado);
    function aplicar(e) {
      Object.assign(actual, e); e = actual;
      gPan.forEach((g, k) => { g.rotation.x = (k ? (k % 2 ? -174 : 174) : 90) * (1 - e.solar) * RAD - (k ? 0 : 4 * RAD * e.solar); });
      gAnt.rotation.x = -(1 - e.antena) * 82 * RAD;
      gProa.rotation.x = lerp(-90 * RAD, angPr, e.proa); gPopa.rotation.x = lerp(90 * RAD, angPo, e.popa);
      gTorre.position.y = -P.torreRecorrido * (1 - e.torre);
      gAle.rotation.x = lerp(-172 * RAD, 12 * RAD, e.aleta);
      const w = { p: e.mastilP, s: e.mastilS }, T = [e.t1, e.t2, e.t3, e.t4, e.t5];
      const ver = e.cubiertas > 0.5 && e.proa > 0.99 && e.popa > 0.99;
      capas.forEach(c => { c.h.userData.oculta = !ver; }); actualizarCapas(w, T);
      const lleno = Math.min(w.p, w.s); roPr.visible = roPo.visible = lleno < 0.5; roPr.scale.y = roPo.scale.y = Math.max(0.05, 1 - 1.8 * lleno);
      for (const k of ['p', 's']) { const m = mast[k], f = w[k]; m.tr.forEach((g, j) => { g.position.x = m.s * m.Lt * (lerp(0, j, f) - 0.95 * (1 - f)); }); m.pu.position.x = m.s * m.Lt * lerp(-0.95, 4, f); m.pu.visible = f > 0.02; }
      const tm = Math.max(...T); sepa.forEach(([g, s]) => { g.rotation.x = -s * (1 - tm) * 88 * RAD; });
      // cables: esquina de cada capa → su separador
      raizG.updateMatrixWorld(true); const inv = raizG.matrixWorld.clone().invert(), cp = cablesG.attributes.position.array; let c = 0;
      const anc = [sepa[0][0], mast.p.pu, sepa[2][0], sepa[3][0], mast.s.pu, sepa[1][0]], v = V(0, 0, 0);
      for (let i = 0; i < 5; i++) for (let q = 0; q < 6; q++) {
        const a = puntoCapa(i, 1, q * NA / 6, w, T[i]), md = q === 1 || q === 4;
        if (md) { const m = mast[q === 1 ? 'p' : 's']; v.set(m.s * (1.5 + m.Lt) + m.pu.position.x, lerp(-5.3, -4.0, i / 4), zMed); }
        else { v.set(0, 0.12 + i * 0.33, 0); anc[q].localToWorld(v).applyMatrix4(inv); }
        cp[c++] = a[0]; cp[c++] = a[1]; cp[c++] = a[2]; cp[c++] = v.x; cp[c++] = v.y; cp[c++] = v.z;
      }
      cablesG.attributes.position.needsUpdate = true; cables.userData.oculta = !(ver && tm > 0.05); cables.visible = !cables.userData.oculta;
      // trípode: el ápice sigue un arco y el brazo superior se resuelve como triángulo
      gSec.rotation.x = giroSec * (1 - e.smss);
      const an = a0 + giroSec * (1 - e.smss), ap = V(0, bi[1] + apR * Math.cos(an), bi[2] + apR * Math.sin(an));
      const d = ap.clone().sub(base), D = Math.min(d.length(), L1s + L2s - 1e-6), u = d.clone().normalize();
      const x = (D * D + L2s * L2s - L1s * L1s) / (2 * D), hh = Math.sqrt(Math.max(0, L2s * L2s - x * x));
      let n = V(0, -u.z, u.y); if (n.z < 0) n.negate();
      const cod = base.clone().addScaledVector(u, x).addScaledVector(n, hh);
      const mira = (g, o, h) => { g.position.copy(o); g.quaternion.setFromUnitVectors(V(0, 0, 1), h.clone().sub(o).normalize()); };
      mira(gS2, base, cod); mira(gS1, cod, ap);
      gAdir.rotation.x = e.adir * 38 * RAD;
      gAlaP.rotation.y = P.alaPliegue * (1 - e.alaP) * RAD; gAlaS.rotation.y = -P.alaPliegue * (1 - e.alaS) * RAD;
      raizG.updateMatrixWorld(true);
    }

    /* ====================== VISTA EXPLOSIONADA =========================== */
    function explotar(f) { for (const id of orden) { const c = comps[id], e = c.ex || [0, 0, 0]; c.objs.forEach(o => o.position.set(o.userData.base.x + e[0] * f, o.userData.base.y + e[1] * f, o.userData.base.z + e[2] * f)); } }

    aplicar(desplegado);

    /* ---- Interferencias: arista contra triángulo entre grupos rígidos ---- */
    // Pares que se tocan a propósito (bisagras, montajes, piezas encajadas).
    const CONTACTO = new Set(['ote|smssInf', 'ote|smssSup', 'smssInf|smssSup', 'aos|ote', 'isim|ote', 'ote|torre', 'bus|torre', 'isim|torre', 'adir|isim', 'aleta|popa', 'bus|solar', 'antena|bus', 'antena|busInt', 'bus|busInt', 'busInt|torre', 'bus|herrajes', 'herrajes|proa', 'herrajes|popa', 'herrajes|mastil', 'bus|mastil', 'alaP|ote', 'alaS|ote', 'isim|nircam', 'isim|nirspec', 'isim|miri', 'fgs|isim', 'aos|isim']);
    function interferencias() {
      raizG.updateMatrixWorld(true);
      const G = {}, inv = raizG.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = V(0, 0, 0);
      raizG.traverse(o => {
        if (!o.isMesh || !o.userData.rigido || o.userData.rigido === 'flex') return;
        for (let q = o; q && q !== raizG; q = q.parent) if (q.name === 'rollo' && !q.visible) return;
        M.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, L = (G[o.userData.rigido] = G[o.userData.rigido] || []);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); L.push(v.x, v.y, v.z); }
      });
      const n = Object.keys(G).sort(), caja3 = {}, H = 0.25, sal = [];
      const cj = (a, i) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = i; k < i + 9; k++) { const e = (k - i) % 3; b[e] = Math.min(b[e], a[k]); b[e + 3] = Math.max(b[e + 3], a[k]); } return b; };
      n.forEach(k => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], a = G[k]; for (let i = 0; i < a.length; i++) { const e = i % 3; b[e] = Math.min(b[e], a[i]); b[e + 3] = Math.max(b[e + 3], a[i]); } caja3[k] = b; });
      const cruza = (a, i, j, t, k) => {                 // Möller–Trumbore sobre el segmento
        const ox = a[i], oy = a[i + 1], oz = a[i + 2], dx = a[j] - ox, dy = a[j + 1] - oy, dz = a[j + 2] - oz;
        const e1x = t[k + 3] - t[k], e1y = t[k + 4] - t[k + 1], e1z = t[k + 5] - t[k + 2], e2x = t[k + 6] - t[k], e2y = t[k + 7] - t[k + 1], e2z = t[k + 8] - t[k + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) return false;
        const sx = ox - t[k], sy = oy - t[k + 1], sz = oz - t[k + 2], uu = (sx * px + sy * py + sz * pz) / det; if (uu < 0 || uu > 1) return false;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || uu + w > 1) return false;
        const s = (e2x * qx + e2y * qy + e2z * qz) / det; return s > 0 && s < 1;
      };
      for (let A = 0; A < n.length; A++) for (let B = A + 1; B < n.length; B++) {
        const ka = n[A], kb = n[B]; if (CONTACTO.has(ka + '|' + kb)) continue;
        const a = caja3[ka], b = caja3[kb], lo = [0, 1, 2].map(i => Math.max(a[i], b[i])), hi = [3, 4, 5].map(i => Math.min(a[i], b[i])); if (lo.some((x, i) => x > hi[i])) continue;
        const celdas = new Map(), ga = G[ka], gb = G[kb], rango = (q, i) => [Math.floor(Math.max(q[i], lo[i]) / H), Math.floor(Math.min(q[i + 3], hi[i]) / H)];
        const rec = (q, f) => { const X = rango(q, 0), Y = rango(q, 1), Z = rango(q, 2); for (let x = X[0]; x <= X[1]; x++) for (let y = Y[0]; y <= Y[1]; y++) for (let z = Z[0]; z <= Z[1]; z++) f((x + 200) * 1e6 + (y + 200) * 1e3 + z + 200); };
        for (let i = 0; i < gb.length; i += 9) rec(cj(gb, i), c => { const l = celdas.get(c); l ? l.push(i) : celdas.set(c, [i]); });
        let hay = null;
        for (let i = 0; i < ga.length && !hay; i += 9) rec(cj(ga, i), c => { if (hay) return; const l = celdas.get(c); if (l) for (const k of l) { for (const [p, q] of [[0, 3], [3, 6], [6, 0]]) if (cruza(ga, i + p, i + q, gb, k) || cruza(gb, k + p, k + q, ga, i)) { hay = [ga[i], ga[i + 1], ga[i + 2]]; return; } } });
        if (hay) sal.push({ a: ka, b: kb, en: hay.map(x => +x.toFixed(2)) });
      }
      return sal;
    }
    /** Envolvente de lo rígido, en metros. */
    function envolvente() {
      const b = new THREE.Box3(), m = new THREE.Box3(); raizG.updateMatrixWorld(true);
      raizG.traverse(o => { if (o.isMesh && o.userData.rigido && o.visible) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); m.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(m); } });
      return b;
    }
    const medidasEscudo = () => { const b = new THREE.Box3().setFromBufferAttribute(capas[0].g.attributes.position); return { largo: b.max.z - b.min.z, ancho: b.max.x - b.min.x, area: areaCapa(0) }; };

    return { raiz: raizG, comps, orden, SUB, TIPOS, P, CLAVES, desplegado, plegado, actual, aplicar, explotar, interferencias, envolvente, medidasEscudo, areaCapa, capas, Lbrazo: Ltot, unir };
  }
  raiz.JWSTModelo = { construir, P, SUB };
})(typeof self !== 'undefined' ? self : this);
