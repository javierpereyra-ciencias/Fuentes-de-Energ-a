/* ============================================================================
   Telescopio James Webb · Modelo articulado (three.js)
   ----------------------------------------------------------------------------
   1 unidad = 1 metro. Ejes: x = V2, y = V3 (arriba), z = V1 (hacia la estrella).
   El vértice del espejo primario es el origen y el Sol queda hacia -y.
   La geometría son las 92 piezas exportadas del modelo CAD (piezas.js). Aquí se
   cuelgan de sus bisagras y guías del CAD, y se deforman las membranas.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const RAD = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;

  /* Articulaciones: nombre -> [padre, pivote en metros]. Pivotes y recorridos salen del CAD. */
  const JUNTAS = {
    torre: [null, [0, 0, 0]],
    solar1: [null, [0, -6.270, -2.913]], solar2: ['solar1', [0, -5.869152, -4.014320]], solar3: ['solar2', [0, -5.426958, -5.100591]],
    solar4: ['solar3', [0, -5.067457, -6.216959]], solar5: ['solar4', [0, -4.625263, -7.303230]],
    antena: [null, [0, -6.360, -2.350]],
    proa: [null, [0, -5.060, 1.330]], popa: [null, [0, -5.060, -2.928]], aleta: ['popa', [0, -3.126522, -12.242562]],
    bd1: [null, [0, 0, 0]], bd2: ['bd1', [0, 0, 0]], bd3: ['bd2', [0, 0, 0]], bd4: ['bd3', [0, 0, 0]],
    bi1: [null, [0, 0, 0]], bi2: ['bi1', [0, 0, 0]], bi3: ['bi2', [0, 0, 0]], bi4: ['bi3', [0, 0, 0]],
    alaD: ['torre', [1.650, 0, -0.450]], alaI: ['torre', [-1.650, 0, -0.450]],
    smss: ['torre', [0, -2.790, 0.330]], tir1: ['torre', [0, 3.490, 0.410]], tir2: ['tir1', [0, 2.29199, 3.19985]],
    adir: ['torre', [0, 0.830, -2.770]]
  };
  const APICE = [0, 0.600, 7.380];                       // unión del brazo superior con el secundario
  const T_ALA_D = /_(b2|b3|c2)$/, T_ALA_I = /_(b5|b6|c5)$/;
  function juntaDe(id) {
    if (/^(plataforma|torre_inferior|crio_compresor|crio_linea_baja|capa_\d|botalon_..._0)$/.test(id)) return null;
    let m; if ((m = id.match(/^solar_(\d)$/))) return 'solar' + m[1];
    if ((m = id.match(/^botalon_(d|i).._(\d)$/))) return 'b' + m[1] + m[2]; if ((m = id.match(/^poste_(d|i)/))) return 'b' + m[1] + '4';
    if (id === 'antena') return 'antena'; if (id === 'pallet_delantero') return 'proa'; if (id === 'pallet_trasero') return 'popa'; if (id === 'aleta_momento') return 'aleta';
    if (/^(ala|faldon)_der$/.test(id) || (/^(seg|act)/.test(id) && T_ALA_D.test(id))) return 'alaD';
    if (/^(ala|faldon)_izq$/.test(id) || (/^(seg|act)/.test(id) && T_ALA_I.test(id))) return 'alaI';
    if (/^(soporte_)?secundario$/.test(id)) return 'smss'; if (id === 'tirante_base') return 'tir1'; if (id === 'tirante_punta') return 'tir2';
    if (id === 'radiador_adir') return 'adir'; return 'torre';
  }

  /** Descomprime piezas.js y devuelve las geometrías listas para three.js */
  async function abrirPiezas(THREE, Z) {
    const u = Uint8Array.from(atob(Z.datos), c => c.charCodeAt(0));
    const buf = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return Z.formas.map(f => {
      const q = new Uint16Array(buf, f.op, f.v * 3), n = new Int8Array(buf, f.on, f.v * 3), ii = new Uint16Array(buf, f.oi, f.i), P = new Float32Array(f.v * 3), N = new Float32Array(f.v * 3), I = new Uint16Array(f.i);
      for (let a = 0; a < 3; a++) { let x = 0; for (let i = 0; i < f.v; i++) { x = (x + q[a * f.v + i]) & 65535; P[i * 3 + a] = f.min[a] + x / 65535 * (f.max[a] - f.min[a]); N[i * 3 + a] = n[a * f.v + i] / 127; } }
      let x = 0; for (let i = 0; i < f.i; i++) { x = (x + ii[i]) & 65535; I[i] = x; }
      const pos = new THREE.BufferAttribute(P, 3), nor = new THREE.BufferAttribute(N, 3);
      return f.g.map(([mat, a, c]) => {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setIndex(new THREE.BufferAttribute(I.slice(a, a + c), 1));
        const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = a; i < a + c; i++) b.expandByPoint(v.fromBufferAttribute(pos, I[i])); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
        return { mat, g };
      });
    });
  }

  /** Arma el telescopio. `ficha(id, centro)` devuelve los textos y datos de cada pieza. */
  function construir(THREE, geos, Z, ficha) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), raizG = new THREE.Group(); raizG.name = 'James Webb';
    const J = {}, comps = {}, orden = [], mallas = [];
    for (const k in JUNTAS) {                            // cada junta: un pivote y, adentro, las coordenadas de la pose desplegada
      const [padre, p] = JUNTAS[k], g = new THREE.Group(), d = new THREE.Group(); g.position.set(...p); d.position.set(-p[0], -p[1], -p[2]); g.name = k; g.add(d); (padre ? J[padre].d : raizG).add(g); J[k] = { g, d };
    }
    for (const c of Z.cuerpos) {
      const j = juntaDe(c.id), M = new THREE.Matrix4().set(...c.m, 0, 0, 0, 1), fo = Z.formas[c.f];
      const cen = V((fo.min[0] + fo.max[0]) / 2, (fo.min[1] + fo.max[1]) / 2, (fo.min[2] + fo.max[2]) / 2).applyMatrix4(M);
      const E = new THREE.Group(), N = new THREE.Group(), H = new THREE.Group();     // E: explosión · N: gira sobre su centro · H: posición del CAD
      E.name = c.id; N.position.copy(cen); H.matrixAutoUpdate = false; H.matrix.copy(M).premultiply(new THREE.Matrix4().makeTranslation(-cen.x, -cen.y, -cen.z)); E.add(N); N.add(H); (j ? J[j].d : raizG).add(E);
      const q = { id: c.id, junta: j || 'fijo', E, N, centro: cen, radio: Math.hypot(...fo.max.map((x, i) => x - fo.min[i])) / 2, mallas: [] };
      for (const { mat, g } of geos[c.f]) { const m = new THREE.Mesh(g); m.name = c.id + ':' + mat; m.userData = { comp: c.id, mat, flex: /^capa_/.test(c.id) }; H.add(m); mallas.push(m); q.mallas.push(m); }
      comps[c.id] = Object.assign(q, ficha(c.id, cen)); orden.push(c.id);
    }

    /* ---------- membranas: parten de la forma del CAD y se recogen o aflojan ---------- */
    const capas = [1, 2, 3, 4, 5].map((n, i) => {
      const m = comps['capa_' + n].mallas[0], g = m.geometry = m.geometry.clone(), H = m.parent.matrix, cen = comps['capa_' + n].centro, p = g.attributes.position.array;
      const D = [H.elements[12] + cen.x, H.elements[13] + cen.y, H.elements[14] + cen.z];   // las capas sólo están trasladadas
      const base = Float32Array.from(p, (x, k) => x + D[k % 3]), n0 = g.attributes.normal.array.slice(), uv = new Float32Array(p.length / 3 * 2);
      for (let k = 0; k < uv.length / 2; k++) { uv[2 * k] = base[3 * k] / 4; uv[2 * k + 1] = base[3 * k + 2] / 4; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.frustumCulled = false;
      return { i, m, base, n0, D, est: '' };
    });
    // Altura de la capa 1 debajo de cada vértice: flojas, las cinco se apilan sobre ella sin cruzarse
    { const { base: B, m } = capas[0], I = m.geometry.index.array, C = 0.5, cel = new Map(), k2 = (a, b) => a * 4096 + b;
      for (let t = 0; t < I.length; t += 3) { const v = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], X = v.map(q => B[q]), Y = v.map(q => B[q + 2]), d = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(d) < 1e-9) continue; const u = { v, X, Y, d }; for (let a = Math.floor((Math.min(...X) + 20) / C); a <= (Math.max(...X) + 20) / C; a++) for (let b = Math.floor((Math.min(...Y) + 20) / C); b <= (Math.max(...Y) + 20) / C; b++) { const k = k2(a, b); cel.has(k) ? cel.get(k).push(u) : cel.set(k, [u]); } }
      for (const c of capas) { const y1 = c.y1 = new Float32Array(c.base.length / 3); for (let k = 0; k < y1.length; k++) { const x = c.base[3 * k], z = c.base[3 * k + 2]; let mj = -1e9, y = c.base[3 * k + 1] - c.i * 0.25; for (const { v, X, Y, d } of cel.get(k2(Math.floor((x + 20) / C), Math.floor((z + 20) / C))) || []) { const p = ((X[1] - x) * (Y[2] - z) - (X[2] - x) * (Y[1] - z)) / d, q = ((X[2] - x) * (Y[0] - z) - (X[0] - x) * (Y[2] - z)) / d, r = 1 - p - q, m0 = Math.min(p, q, r); if (m0 > mj) { mj = m0; if (m0 > -0.3) y = p * B[v[0] + 1] + q * B[v[1] + 1] + r * B[v[2] + 1]; } } y1[k] = y; } }
    }
    const XM = 7.081;
    function actualizarCapas(w, T) {
      for (const c of capas) {
        let bajo = 0; for (let j = 0; j < c.i; j++) bajo = Math.max(bajo, T[j] * j); const t = T[c.i], clave = [w.p, w.s, t, bajo].map(x => x.toFixed(4)).join(); if (clave === c.est) continue; c.est = clave;
        const g = c.m.geometry, a = g.attributes.position.array, b = c.base, fl = 1 - t;
        for (let k = 0; k < a.length; k += 3) {
          const x = b[k], y = b[k + 1], z = b[k + 2], f = x > 0 ? w.p : w.s, L = lerp(1.25, XM + 0.02, f), s = Math.min(1, Math.abs(x) / XM);
          a[k] = (Math.abs(x) > L ? Math.sign(x) * (L + 0.03 * Math.sin(z * 3.1 + c.i)) : x) - c.D[0];
          a[k + 1] = lerp(y, c.y1[k / 3] + (c.i ? (y - c.y1[k / 3]) / c.i * bajo : 0) + c.i * 0.03 - 0.10 * s * Math.sin(z * 1.3) - 0.05 * Math.sin(x * 2.3 + z * 0.7), fl) - c.D[1]; a[k + 2] = z - c.D[2];
        }
        if (fl || w.p < 1 || w.s < 1) g.computeVertexNormals(); else g.attributes.normal.array.set(c.n0);
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      }
    }
    const areaCapa = i => { const x = capas[i].m.geometry.index.array, b = capas[i].base; let s = 0; for (let k = 0; k < x.length; k += 3) { const p = x[k] * 3, q = x[k + 1] * 3, r = x[k + 2] * 3; s += Math.abs((b[q] - b[p]) * (b[r + 2] - b[p + 2]) - (b[r] - b[p]) * (b[q + 2] - b[p + 2])) / 2; } return s / 2; };   // ida y vuelta: la lámina tiene dos caras
    const medidasEscudo = () => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; capas[0].base.forEach((v, k) => { lo[k % 3] = Math.min(lo[k % 3], v); hi[k % 3] = Math.max(hi[k % 3], v); }); return { largo: hi[2] - lo[2], ancho: hi[0] - lo[0], area: areaCapa(0) }; };

    /* Paquetes de membrana plegada: no están en el CAD, donde las láminas van siempre extendidas. */
    const rollos = [['proa', [[0, -4.98, 1.75], [0, -5.75, 8.75]]], ['popa', [[0, -4.93, -3.35], [0, -3.25, -11.75]]]].map(([k, q]) => {
      const N = 11, a = V(...q[0]), d = V(...q[1]).sub(a), an = Math.atan2(-d.y, d.z), pos = [], nor = [], g = new THREE.Group();
      for (let i = 0; i < N; i++) { const h = 0.17 + 0.035 * Math.sin(i * 1.9), b = new THREE.BoxGeometry(2.0 - 0.12 * (i % 2), h, d.length() / N * 0.97).toNonIndexed().rotateX(an).translate(...a.clone().addScaledVector(d, (i + 0.5) / N).toArray()).translate(0, 0.1, 0); pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const m = new THREE.Mesh(ge); m.userData = { comp: 'capa_3', mat: 'kapton', rollo: true }; m.name = 'paquete_' + k; g.add(m); J[k].d.add(g); mallas.push(m); comps.capa_3.mallas.push(m); return g;
    });

    /* ---------- despliegue ---------- */
    const CLAVES = ['solar', 'antena', 'proa', 'popa', 'torre', 'aleta', 'cubiertas', 'mastilP', 'mastilS', 't1', 't2', 't3', 't4', 't5', 'smss', 'adir', 'alaP', 'alaS'];
    const desplegado = Object.fromEntries(CLAVES.map(k => [k, 1])), plegado = Object.fromEntries(CLAVES.map(k => [k, 0])), actual = Object.assign({}, desplegado);
    // brazo superior: dos barras de largo fijo; el codo sale de intersecar dos circunferencias
    const yz = p => [p[1], p[2]], B = yz(JUNTAS.tir1[1]), C0 = yz(JUNTAS.tir2[1]), A0 = yz(APICE), H0 = yz(JUNTAS.smss[1]);
    const di = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), an = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), l1 = di(B, C0), l2 = di(C0, A0), an1 = an(B, C0), an2 = an(C0, A0);
    function aplicar(e) {
      Object.assign(actual, e); e = actual;
      J.solar1.g.rotation.x = 70 * RAD * (1 - e.solar); for (let k = 2; k <= 5; k++) J['solar' + k].g.rotation.x = (k % 2 ? 180 : -180) * RAD * (1 - e.solar);
      J.antena.g.rotation.x = 40 * RAD * (1 - e.antena);
      J.proa.g.rotation.x = -95 * RAD * (1 - e.proa); J.popa.g.rotation.x = 78 * RAD * (1 - e.popa); J.aleta.g.rotation.x = 138 * RAD * (1 - e.aleta);
      J.torre.g.position.y = -1.22 * (1 - e.torre);
      for (let k = 1; k <= 4; k++) { J['bd' + k].g.position.x = -1.37 * (1 - e.mastilP); J['bi' + k].g.position.x = 1.37 * (1 - e.mastilS); }
      const w = { p: e.mastilP, s: e.mastilS }, lleno = Math.min(w.p, w.s), ver = e.cubiertas > 0.5 && Math.max(w.p, w.s) > 0.02;
      capas.forEach(c => { c.m.visible = ver; }); if (ver) actualizarCapas(w, [e.t1, e.t2, e.t3, e.t4, e.t5]);
      rollos.forEach(r => { r.visible = lleno < 0.5; r.position.y = -0.3 * lleno; });
      const g = 62 * RAD * (1 - e.smss), c = Math.cos(g), s = Math.sin(g), ry = A0[0] - H0[0], rz = A0[1] - H0[1]; J.smss.g.rotation.x = -g;
      const A = [H0[0] + ry * c + rz * s, H0[1] - ry * s + rz * c], D = Math.min(di(B, A), l1 + l2 - 1e-9), u = [(A[0] - B[0]) / D, (A[1] - B[1]) / D], x = (D * D + l1 * l1 - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const cod = [B[0] + u[0] * x - u[1] * h, B[1] + u[1] * x + u[0] * h];
      const r1 = an(B, cod) - an1, r2 = an(cod, A) - an2; J.tir1.g.rotation.x = r1; J.tir2.g.rotation.x = r2 - r1;
      J.adir.g.rotation.x = -15 * RAD * (1 - e.adir);
      J.alaD.g.rotation.y = 100 * RAD * (1 - e.alaP); J.alaI.g.rotation.y = -100 * RAD * (1 - e.alaS);
    }
    const explotar = f => { for (const id of orden) { const c = comps[id], e = c.ex; c.E.position.set(e[0] * f, e[1] * f, e[2] * f); } };
    /** Mueve un segmento: giros en radianes y avance en metros, ya exagerados. Los actuadores acompañan a medias. */
    const moverSegmento = (id, rx, ry, dz) => { for (const [q, k] of [[id, 1], [id.replace('segmento', 'actuadores'), 0.5]]) { const c = comps[q]; c.N.rotation.set(rx * k, ry * k, 0); c.N.position.set(c.centro.x, c.centro.y, c.centro.z + dz * k); } };
    aplicar(desplegado);

    /* ---------- interferencias: aristas contra triángulos entre conjuntos rígidos ---------- */
    const padreJ = k => k === 'fijo' ? '' : JUNTAS[k][0] || 'fijo', vecinos = (a, b) => padreJ(a) === b || padreJ(b) === a || (a === 'smss' && /^tir/.test(b));
    function interferencias() {
      raizG.updateMatrixWorld(true); const G = {}, inv = raizG.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = V(0, 0, 0);
      for (const m of mallas) { if (m.userData.flex || m.userData.rollo) continue; const k = comps[m.userData.comp].junta, L = (G[k] = G[k] || []); M.multiplyMatrices(inv, m.matrixWorld); const p = m.geometry.attributes.position, ix = m.geometry.index.array; for (let i = 0; i < ix.length; i++) { v.fromBufferAttribute(p, ix[i]).applyMatrix4(M); L.push(v.x, v.y, v.z); } }
      const n = Object.keys(G).sort(), H = 0.2, sal = [], caja = (a, i, f) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = i; k < f; k++) { const e = (k - i) % 3; b[e] = Math.min(b[e], a[k]); b[e + 3] = Math.max(b[e + 3], a[k]); } return b; }, cj = Object.fromEntries(n.map(k => [k, caja(G[k], 0, G[k].length)]));
      const cruza = (a, i, j, t, k) => {
        const ox = a[i], oy = a[i + 1], oz = a[i + 2], dx = a[j] - ox, dy = a[j + 1] - oy, dz = a[j + 2] - oz, e1x = t[k + 3] - t[k], e1y = t[k + 4] - t[k + 1], e1z = t[k + 5] - t[k + 2], e2x = t[k + 6] - t[k], e2y = t[k + 7] - t[k + 1], e2z = t[k + 8] - t[k + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) return false;
        const sx = ox - t[k], sy = oy - t[k + 1], sz = oz - t[k + 2], uu = (sx * px + sy * py + sz * pz) / det; if (uu < 0 || uu > 1) return false;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || uu + w > 1) return false; const s = (e2x * qx + e2y * qy + e2z * qz) / det; return s > 0 && s < 1;
      };
      for (let A = 0; A < n.length; A++) for (let K = A + 1; K < n.length; K++) {
        const ka = n[A], kb = n[K]; if (vecinos(ka, kb)) continue; const a = cj[ka], b = cj[kb], lo = [0, 1, 2].map(i => Math.max(a[i], b[i])), hi = [3, 4, 5].map(i => Math.min(a[i], b[i])); if (lo.some((x, i) => x > hi[i])) continue;
        const celdas = new Map(), ga = G[ka], gb = G[kb], rec = (q, f) => { const R = [0, 1, 2].map(i => [Math.floor(Math.max(q[i], lo[i]) / H), Math.floor(Math.min(q[i + 3], hi[i]) / H)]); for (let x = R[0][0]; x <= R[0][1]; x++) for (let y = R[1][0]; y <= R[1][1]; y++) for (let z = R[2][0]; z <= R[2][1]; z++) f((x + 200) * 1e6 + (y + 200) * 1e3 + z + 200); };
        for (let i = 0; i < gb.length; i += 9) rec(caja(gb, i, i + 9), c => { const l = celdas.get(c); l ? l.push(i) : celdas.set(c, [i]); }); let hay = null;
        for (let i = 0; i < ga.length && !hay; i += 9) rec(caja(ga, i, i + 9), c => { if (hay) return; const l = celdas.get(c); if (l) for (const k of l) for (const [p, q] of [[0, 3], [3, 6], [6, 0]]) if (cruza(ga, i + p, i + q, gb, k) || cruza(gb, k + p, k + q, ga, i)) { hay = [ga[i], ga[i + 1], ga[i + 2]]; return; } });
        if (hay) sal.push({ a: ka, b: kb, en: hay.map(x => +x.toFixed(2)) });
      }
      return sal;
    }
    return { raiz: raizG, J, comps, orden, mallas, CLAVES, desplegado, plegado, actual, aplicar, explotar, moverSegmento, interferencias, medidasEscudo, areaCapa, capas, Lbrazo: Math.hypot(1.53 - 0.33, 2.79 - 0.27, 7.38 - 0.33) };
  }
  raiz.JWSTModelo = { abrirPiezas, construir, JUNTAS };
})(typeof self !== 'undefined' ? self : this);
