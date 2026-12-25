/* ============================================================================
   JWST — 3D Engineering Lab · Núcleo matemático (sin dependencias)
   ----------------------------------------------------------------------------
   Archivo único reutilizable: en el navegador queda en window.JWSTFisica y en
   Node se usa con require('./fisica.js').
   Ejes del observatorio: V1 = hacia el cielo, V2 = lateral, V3 = "arriba".
   Unidades SI salvo que el nombre diga otra cosa.
   La versión equivalente en Python está en ../python/jwst_fisica.py
   ========================================================================== */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.JWSTFisica = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ARCSEC = Math.PI / 648000;

  /* ---------- DATOS CON FUENTE ------------------------------------------- */
  // Vértices de los 18 segmentos y soportes, en metros: paquete STPSF del STScI
  // (stpsf/constants.py; plano Ball Aerospace 2220169 Rev B e ICD C327693).
  const PUPILA = {
   "segmentos":[{"n":"A1","v":[[-0.38101,0.667604],[-0.758826,1.321999],[-0.38101,1.976407],[0.38101,1.976407],[0.758826,1.321999],[0.38101,0.667604]],"c":[0.0,1.3235]},
    {"n":"A2","v":[[0.387657,0.663766],[0.765472,1.318162],[1.521114,1.318168],[1.902124,0.658239],[1.524298,0.003837],[0.768667,0.003838]],"c":[1.146185,0.66175]},
    {"n":"A3","v":[[0.768667,-0.003838],[1.524298,-0.003837],[1.902124,-0.658239],[1.521114,-1.318168],[0.765472,-1.318162],[0.387657,-0.663766]],"c":[1.146185,-0.66175]},
    {"n":"A4","v":[[0.38101,-0.667604],[0.758826,-1.321999],[0.38101,-1.976407],[-0.38101,-1.976407],[-0.758826,-1.321999],[-0.38101,-0.667604]],"c":[0.0,-1.3235]},
    {"n":"A5","v":[[-0.387657,-0.663766],[-0.765472,-1.318162],[-1.521114,-1.318168],[-1.902124,-0.658239],[-1.524298,-0.003837],[-0.768667,-0.003838]],"c":[-1.146185,-0.66175]},
    {"n":"A6","v":[[-0.768667,0.003838],[-1.524298,0.003837],[-1.902124,0.658239],[-1.521114,1.318168],[-0.765472,1.318162],[-0.387657,0.663766]],"c":[-1.146185,0.66175]},
    {"n":"B1","v":[[0.38101,3.279674],[0.758826,2.631791],[0.38101,1.98402],[-0.38101,1.98402],[-0.758826,2.631791],[-0.38101,3.279674]],"c":[0.0,2.634719]},
    {"n":"B2","v":[[3.030786,1.309873],[2.658611,0.658733],[1.908717,0.662046],[1.527707,1.321974],[1.899785,1.973058],[2.649776,1.969801]],"c":[2.281734,1.31736]},
    {"n":"B3","v":[[2.649776,-1.969801],[1.899785,-1.973058],[1.527707,-1.321974],[1.908717,-0.662046],[2.658611,-0.658733],[3.030786,-1.309873]],"c":[2.281734,-1.317359]},
    {"n":"B4","v":[[-0.38101,-3.279674],[-0.758826,-2.631791],[-0.38101,-1.98402],[0.38101,-1.98402],[0.758826,-2.631791],[0.38101,-3.279674]],"c":[0.0,-2.634719]},
    {"n":"B5","v":[[-3.030786,-1.309873],[-2.658611,-0.658733],[-1.908717,-0.662046],[-1.527707,-1.321974],[-1.899785,-1.973058],[-2.649776,-1.969801]],"c":[-2.281734,-1.31736]},
    {"n":"B6","v":[[-2.649776,1.969801],[-1.899785,1.973058],[-1.527707,1.321974],[-1.908717,0.662046],[-2.658611,0.658733],[-3.030786,1.309873]],"c":[-2.281734,1.31736]},
    {"n":"C1","v":[[0.765201,2.627516],[1.517956,2.629178],[1.892896,1.976441],[1.521076,1.325812],[0.765454,1.325807],[0.387649,1.980196]],"c":[1.142963,1.97967]},
    {"n":"C2","v":[[2.658096,0.651074],[3.035913,1e-06],[2.658096,-0.651076],[1.908725,-0.654384],[1.53091,1e-06],[1.908725,0.654384]],"c":[2.285926,0.0]},
    {"n":"C3","v":[[1.892895,-1.976442],[1.517957,-2.629177],[0.7652,-2.627517],[0.387649,-1.980196],[0.765456,-1.325806],[1.521076,-1.325812]],"c":[1.142963,-1.97967]},
    {"n":"C4","v":[[-0.765201,-2.627516],[-1.517956,-2.629178],[-1.892896,-1.976441],[-1.521076,-1.325812],[-0.765454,-1.325807],[-0.387649,-1.980196]],"c":[-1.142963,-1.97967]},
    {"n":"C5","v":[[-2.658096,-0.651074],[-3.035913,-1e-06],[-2.658096,0.651076],[-1.908725,0.654384],[-1.53091,-1e-06],[-1.908725,-0.654384]],"c":[-2.285926,0.0]},
    {"n":"C6","v":[[-1.892895,1.976442],[-1.517957,2.629177],[-0.7652,2.627517],[-0.387649,1.980196],[-0.765456,1.325806],[-1.521076,1.325812]],"c":[-1.142963,1.97967]}],
   "soportes":[{"n":"strut1","v":[[-0.053014,-0.030607],[1.596986,-2.888491],[1.703014,-2.827276],[0.053014,0.030607]]},
    {"n":"strut2","v":[[-0.053014,0.030607],[-1.703014,-2.827276],[-1.596986,-2.888491],[0.053014,-0.030607]]},
    {"n":"strut3","v":[[0.059435,-0.0],[0.059435,3.3],[-0.059435,3.3],[-0.059435,0.0]]},
    {"n":"strut3_bumps","v":[[0.059435,0.666],[0.059435,2.14627],[0.082595,2.14627],[0.082595,2.3645],[0.059435,2.3645],[0.059435,2.48335],[0.069795,2.48335],[0.069795,2.54445],[0.059435,2.54445],[0.059435,3.279674],[-0.059435,3.279674],[-0.059435,2.54445],[-0.069795,2.54445],[-0.069795,2.48335],[-0.059435,2.48335],[-0.059435,2.3645],[-0.082595,2.3645],[-0.082595,2.14627],[-0.059435,2.14627],[-0.059435,0.666]]}]};

  // Prescripción óptica: Tabla 2 de arXiv:2301.01779 (metros).
  const OPTICA = {
    primario:   { R: 15.8797, k: -0.9967, z: 0 },
    secundario: { R: 1.7789,  k: -1.6598, z: 7.169, radio: 0.37 },
    terciario:  { R: 3.0162,  k: -0.6595, z: -0.7963 },
    fsm:        { z: 1.04748 },
    focalEfectiva: 131.4,      // m, valor de referencia (misma tabla)
    areaMedida: 25.44,         // m², medida en vuelo (misma publicación)
    diametroNominal: 6.5       // m, cifra de divulgación de NASA
  };

  // Posición de cada instrumento en el cielo (segundos de arco), de los archivos
  // SIAF oficiales PRDOPSSOC-M-026 distribuidos con el paquete pysiaf del STScI.
  const CAMPOS = {
    NIRCam:  { v2:   -0.327629, v3: -492.965889, abertura: 'NRCALL_FULL',  banda: [0.6, 5.0] },
    NIRSpec: { v2:  378.771240, v3: -428.156219, abertura: 'NRS_FULL_MSA', banda: [0.6, 5.3] },
    MIRI:    { v2: -453.559116, v3: -373.814447, abertura: 'MIRIM_FULL',   banda: [4.9, 28.8] },
    NIRISS:  { v2: -290.100000, v3: -697.500000, abertura: 'NIS_CEN',      banda: [0.6, 5.0] },
    FGS:     { v2:  207.190000, v3: -697.500000, abertura: 'FGS1_FULL',    banda: [0.8, 5.0] }
  };

  /* ---------- 1. ÓPTICA GEOMÉTRICA: trazado exacto de rayos --------------- */
  // Superficie cónica de vértice z0: c(x²+y²+(1+k)ζ²) − 2ζ = 0, con ζ = z − z0.
  function cortarConica(o, d, s) {
    const c = 1 / s.R, q = 1 + s.k, zeta = o[2] - s.z;
    const A = c * (d[0] * d[0] + d[1] * d[1] + q * d[2] * d[2]);
    const B = 2 * (c * (o[0] * d[0] + o[1] * d[1] + q * zeta * d[2]) - d[2]);
    const C = c * (o[0] * o[0] + o[1] * o[1] + q * zeta * zeta) - 2 * zeta;
    let t;
    if (Math.abs(A) < 1e-14) t = -C / B;
    else {
      const disc = B * B - 4 * A * C;
      if (disc < 0) return null;
      const w = -0.5 * (B + Math.sign(B || 1) * Math.sqrt(disc));
      const t1 = w / A, t2 = C / w;               // forma numéricamente estable
      const z1 = Math.abs(o[2] + t1 * d[2] - s.z), z2 = Math.abs(o[2] + t2 * d[2] - s.z);
      t = z1 < z2 ? t1 : t2;                      // la hoja que pasa por el vértice
    }
    const p = [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]];
    const n = [c * p[0], c * p[1], c * q * (p[2] - s.z) - 1];
    const m = Math.hypot(n[0], n[1], n[2]);
    return { p, n: [n[0] / m, n[1] / m, n[2] / m], t };
  }
  function reflejar(d, n) {                       // d' = d − 2(d·n)n
    const e = 2 * (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]);
    return [d[0] - e * n[0], d[1] - e * n[1], d[2] - e * n[2]];
  }
  function cortarPlano(o, d, z) {
    const t = (z - o[2]) / d[2];
    return { p: [o[0] + t * d[0], o[1] + t * d[1], z], t };
  }
  const direccionCampo = (v2, v3) => {            // dirección de llegada de la luz
    const a = -Math.tan(v2 * ARCSEC), b = -Math.tan(v3 * ARCSEC), m = Math.hypot(a, b, 1);
    return [a / m, b / m, -1 / m];
  };

  /** Traza un rayo que llega al punto (x,y) del primario desde el campo (v2,v3)". */
  function trazarRayo(x, y, v2, v3, zFoco, zInicio) {
    const d0 = direccionCampo(v2, v3), O = OPTICA;
    const zi = zInicio === undefined ? 9.5 : zInicio;
    const sag = (x * x + y * y) / (2 * O.primario.R), t0 = (zi - sag) / -d0[2];
    const o = [x - d0[0] * t0, y - d0[1] * t0, zi];
    // Camino inicial medido desde un frente de onda plano común.
    let L = o[0] * d0[0] + o[1] * d0[1] + o[2] * d0[2];
    const pts = [o];
    let p = o, d = d0;
    for (const s of [O.primario, O.secundario, O.terciario]) {
      const h = cortarConica(p, d, s);
      if (!h) return { ok: false, pts };
      L += h.t; p = h.p; d = reflejar(d, h.n); pts.push(p);
      if (s === O.secundario && Math.hypot(p[0], p[1]) > O.secundario.radio) return { ok: false, pts, perdido: 'secundario' };
    }
    const f = cortarPlano(p, d, O.fsm.z);
    L += f.t; p = f.p; d = [d[0], d[1], -d[2]]; pts.push(p);
    const g = cortarPlano(p, d, zFoco === undefined ? -2 : zFoco);
    pts.push(g.p);
    return { ok: true, pts, d, pFSM: p, L };
  }

  const dentro = (x, y, v) => {
    let r = false;
    for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
      if ((v[i][1] > y) !== (v[j][1] > y) &&
          x < (v[j][0] - v[i][0]) * (y - v[i][1]) / (v[j][1] - v[i][1]) + v[i][0]) r = !r;
    }
    return r;
  };
  const segmentoEn = (x, y) => PUPILA.segmentos.findIndex(s => dentro(x, y, s.v));
  const enSoporte = (x, y) => PUPILA.soportes.some(s => dentro(x, y, s.v));

  /** Haz completo: foco óptimo, diagrama de impactos y error de frente de onda. */
  function trazarHaz(v2, v3, paso) {
    const h = paso || 0.22, rayos = [];
    let lanzados = 0, perdidos = 0;
    for (let x = -3.3; x <= 3.3001; x += h) for (let y = -3.3; y <= 3.3001; y += h) {
      const seg = segmentoEn(x, y);
      if (seg < 0 || enSoporte(x, y)) continue;
      lanzados++;
      const r = trazarRayo(x, y, v2, v3);
      if (r.ok) rayos.push(Object.assign(r, { seg, x, y })); else perdidos++;
    }
    const n = rayos.length;
    // Foco de mínimo radio cuadrático medio: solución analítica (posición lineal en z).
    let sx = 0, sy = 0, ax = 0, ay = 0;
    const lin = rayos.map(r => {
      const mx = r.d[0] / r.d[2], my = r.d[1] / r.d[2];
      return { mx, my, x0: r.pFSM[0] - mx * r.pFSM[2], y0: r.pFSM[1] - my * r.pFSM[2] };
    });
    for (const l of lin) { sx += l.x0; sy += l.y0; ax += l.mx; ay += l.my; }
    sx /= n; sy /= n; ax /= n; ay /= n;
    let num = 0, den = 0;
    for (const l of lin) {
      num += (l.x0 - sx) * (l.mx - ax) + (l.y0 - sy) * (l.my - ay);
      den += (l.mx - ax) ** 2 + (l.my - ay) ** 2;
    }
    const zFoco = -num / den, cx = sx + ax * zFoco, cy = sy + ay * zFoco;
    let rms = 0, max = 0;
    const puntos = lin.map((l, i) => {
      const dx = l.x0 + l.mx * zFoco - cx, dy = l.y0 + l.my * zFoco - cy, r2 = dx * dx + dy * dy;
      rms += r2; max = Math.max(max, r2);
      return { dx, dy, seg: rayos[i].seg };
    });
    rms = Math.sqrt(rms / n);
    // OPD: camino óptico hasta el punto de máximo acercamiento al centro de imagen.
    const P = [cx, cy, zFoco];
    const L = rayos.map(r => r.L + (P[0] - r.pFSM[0]) * r.d[0] + (P[1] - r.pFSM[1]) * r.d[1] + (P[2] - r.pFSM[2]) * r.d[2]);
    const Lm = L.reduce((a, b) => a + b, 0) / n;
    const wfe = Math.sqrt(L.reduce((a, b) => a + (b - Lm) ** 2, 0) / n);
    return { rayos, puntos, zFoco, centro: [cx, cy], rms, max: Math.sqrt(max), wfe, lanzados, perdidos,
             rmsArcsec: rms / OPTICA.focalEfectiva / ARCSEC };
  }
  /** Focal efectiva medida con el propio trazado (escala de placa en el eje). */
  function focalEfectivaTrazada() {
    const a = 1, f = v => trazarHaz(0, v, 0.4);
    const h0 = f(0), z = h0.zFoco;
    const y = v => {                               // altura del centroide en el foco del eje
      const h = f(v); let s = 0;
      h.rayos.forEach(r => { s += r.pFSM[1] + r.d[1] / r.d[2] * (z - r.pFSM[2]); });
      return s / h.rayos.length;
    };
    return Math.abs(y(a) - y(-a)) / (2 * a * ARCSEC);
  }
  const resolucionAngular = (lambda, D) => 1.22 * lambda / D / ARCSEC;   // segundos de arco

  /* ---------- 2. ÓPTICA ONDULATORIA: pupila y difracción por FFT ---------- */
  function areaPoligono(v) {
    let a = 0;
    for (let i = 0, j = v.length - 1; i < v.length; j = i++) a += v[j][0] * v[i][1] - v[i][0] * v[j][1];
    return Math.abs(a) / 2;
  }
  const cachePupila = {};
  /** Rasteriza la pupila (n×n) con supermuestreo; devuelve transmisión e índice de segmento. */
  function pupila(n, opciones) {
    const o = Object.assign({ soportes: true, lado: 6.7, sub: 4, circular: 0 }, opciones);
    const clave = [n, o.soportes, o.lado, o.sub, o.circular].join();
    if (cachePupila[clave]) return cachePupila[clave];
    const amp = new Float64Array(n * n), seg = new Int8Array(n * n).fill(-1), dx = o.lado / n;
    let area = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let c = 0; const cx = (i + 0.5) * dx - o.lado / 2, cy = (j + 0.5) * dx - o.lado / 2;
      let s = -1;
      if (!o.circular) {
        s = PUPILA.segmentos.findIndex(g => (g.c[0] - cx) ** 2 + (g.c[1] - cy) ** 2 < 0.64 && dentro(cx, cy, g.v));
        if (s < 0) {                              // píxel de borde o junta: el segmento más cercano
          let b = 0.85; PUPILA.segmentos.forEach((g, q) => { const e = Math.hypot(g.c[0] - cx, g.c[1] - cy); if (e < b) { b = e; s = q; } });
        }
      }
      for (let a = 0; a < o.sub; a++) for (let b = 0; b < o.sub; b++) {
        const x = cx + ((a + 0.5) / o.sub - 0.5) * dx, y = cy + ((b + 0.5) / o.sub - 0.5) * dx;
        const abierto = o.circular ? Math.hypot(x, y) <= o.circular / 2
          : (s >= 0 && PUPILA.segmentos.some((g) => (g.c[0] - x) ** 2 + (g.c[1] - y) ** 2 < 0.6 && dentro(x, y, g.v)) && !(o.soportes && enSoporte(x, y)));
        if (abierto) c++;
      }
      const k = j * n + i;
      amp[k] = c / (o.sub * o.sub); if (amp[k] > 0) seg[k] = s;
      area += amp[k] * dx * dx;
    }
    return (cachePupila[clave] = { n, dx, lado: o.lado, amp, seg, area });
  }

  // FFT radix-2 en el lugar (Cooley–Tukey).
  function fft(re, im, n, cosT, senT) {
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let L = 2; L <= n; L <<= 1) {
      const h = L >> 1, p = n / L;
      for (let i = 0; i < n; i += L) for (let j = 0, k = 0; j < h; j++, k += p) {
        const a = i + j, b = a + h, c = cosT[k], s = senT[k];
        const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
  function fft2(re, im, m, filasUtiles) {
    const c = new Float64Array(m / 2), s = new Float64Array(m / 2);
    for (let i = 0; i < m / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / m); s[i] = -Math.sin(2 * Math.PI * i / m); }
    for (let j = 0; j < (filasUtiles || m); j++) fft(re.subarray(j * m, j * m + m), im.subarray(j * m, j * m + m), m, c, s);
    const a = new Float64Array(m), b = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) { a[j] = re[j * m + i]; b[j] = im[j * m + i]; }
      fft(a, b, m, c, s);
      for (let j = 0; j < m; j++) { re[j * m + i] = a[j]; im[j * m + i] = b[j]; }
    }
  }

  /** Error de frente de onda (m) en (x,y) para un segmento desalineado.
      piston en metros de superficie; tip/tilt en segundos de arco de giro del espejo.
      El factor 2 es el de toda reflexión: mover el espejo δ alarga el camino 2δ. */
  function opdSegmento(a, g, x, y) {
    return 2 * (a.piston + a.tip * ARCSEC * (y - g.c[1]) + a.tilt * ARCSEC * (x - g.c[0]));
  }
  const alineacionNula = () => PUPILA.segmentos.map(() => ({ piston: 0, tip: 0, tilt: 0 }));

  /** PSF monocromática por difracción de Fraunhofer: |FFT{A·e^{i2πOPD/λ}}|². */
  function psf(lambda, opciones) {
    const o = Object.assign({ n: 256, m: 1024, soportes: true, circular: 0, alineacion: null }, opciones);
    const P = pupila(o.n, { soportes: o.soportes, circular: o.circular }), m = o.m;
    const re = new Float64Array(m * m), im = new Float64Array(m * m);
    let suma = 0, w = 0, w2 = 0;
    for (let j = 0; j < o.n; j++) for (let i = 0; i < o.n; i++) {
      const k = j * o.n + i, A = P.amp[k]; if (!A) continue;
      let opd = 0;
      if (o.alineacion && P.seg[k] >= 0) {
        const x = (i + 0.5) * P.dx - P.lado / 2, y = (j + 0.5) * P.dx - P.lado / 2;
        opd = opdSegmento(o.alineacion[P.seg[k]], PUPILA.segmentos[P.seg[k]], x, y);
      }
      const f = 2 * Math.PI * opd / lambda, sg = (i + j) & 1 ? -1 : 1;   // (−1)^{i+j}: centra el espectro
      re[j * m + i] = A * Math.cos(f) * sg; im[j * m + i] = A * Math.sin(f) * sg;
      suma += A; w += A * opd; w2 += A * opd * opd;
    }
    fft2(re, im, m, o.n);
    const I = new Float64Array(m * m), pico0 = suma * suma; let pico = 0, kp = 0;
    for (let k = 0; k < I.length; k++) { I[k] = (re[k] * re[k] + im[k] * im[k]) / pico0; if (I[k] > pico) { pico = I[k]; kp = k; } }
    const media = w / suma;
    return { I, m, escala: lambda / (m * P.dx) / ARCSEC, pico, centro: [kp % m, (kp / m) | 0],
             strehl: pico, wfeRms: Math.sqrt(Math.max(0, w2 / suma - media * media)), area: P.area };
  }
  /** Ancho a media altura (") promediado sobre 72 direcciones. */
  function fwhm(p) {
    const { I, m, centro: [cx, cy] } = p, bi = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (a, b) => I[((b + m) % m) * m + ((a + m) % m)];
      return (1 - u) * (1 - v) * g(i, j) + u * (1 - v) * g(i + 1, j) + (1 - u) * v * g(i, j + 1) + u * v * g(i + 1, j + 1);
    };
    let s = 0;
    for (let q = 0; q < 72; q++) {
      const a = q * Math.PI / 36; let r = 0;
      while (r < m / 2 && bi(cx + r * Math.cos(a), cy + r * Math.sin(a)) > p.pico / 2) r += 0.02;
      s += r;
    }
    return 2 * s / 72 * p.escala;
  }

  /* ---------- 3. TERMODINÁMICA: cinco capas grises ------------------------ */
  const SIGMA = 5.670374419e-8;                   // W m⁻² K⁻⁴ (CODATA)
  const TERMICA = { irradiancia1UA: 1361, distanciaUA: 1.01, alfa: 0.47, epsSol: 0.72, epsAl: 0.04, fuga: 0.5, angulo: 0, parasito: 0 };
  /** Balance estacionario por m². La incógnita u=σT⁴ hace LINEAL el sistema (5×5).
      fuga = fracción de lo emitido en cada hueco que escapa por los costados (cuña en V). */
  function escudoTermico(op) {
    const p = Object.assign({}, TERMICA, op), N = 5;
    const S = p.potencia !== undefined ? p.potencia : p.irradiancia1UA / (p.distanciaUA * p.distanciaUA);
    const incidente = S * Math.cos(p.angulo * Math.PI / 180), absorbido = p.alfa * incidente;
    const G = (1 - p.fuga) / (2 / p.epsAl - 1), e = p.epsAl * p.fuga;
    const M = Array.from({ length: N }, () => new Array(N + 1).fill(0));
    for (let i = 0; i < N; i++) {
      if (i > 0) { M[i][i] += G; M[i][i - 1] -= G; }
      if (i < N - 1) { M[i][i] += G + e; M[i][i + 1] -= G; }    // cara superior
      if (i > 0) M[i][i] += e;                                    // cara inferior
    }
    M[0][0] += p.epsSol; M[0][N] = absorbido;
    M[N - 1][N - 1] += p.epsAl; M[N - 1][N] += p.parasito;
    for (let c = 0; c < N; c++) for (let r = c + 1; r < N; r++) {
      const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= N; k++) M[r][k] -= f * M[c][k];
    }
    const u = new Array(N);
    for (let r = N - 1; r >= 0; r--) { let s = M[r][N]; for (let k = r + 1; k < N; k++) s -= M[r][k] * u[k]; u[r] = s / M[r][r]; }
    const T = u.map(v => Math.pow(v / SIGMA, 0.25));
    const entre = []; for (let i = 0; i < N - 1; i++) entre.push(G * (u[i] - u[i + 1]));
    const lateral = u.map((v, i) => (i < N - 1 ? e * v : 0) + (i > 0 ? e * v : 0));
    const frente = p.epsSol * u[0], fondo = p.epsAl * u[N - 1];
    const balance = absorbido + p.parasito - frente - fondo - lateral.reduce((a, b) => a + b, 0);
    return { T, S, incidente, reflejado: incidente - absorbido, absorbido, frente, entre, lateral, fondo, balance, G };
  }
  /** Ajusta la fuga lateral para que la capa 5 llegue a una temperatura objetivo. */
  function calibrarFuga(T5, op) {
    let a = 0, b = 0.999;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (escudoTermico(Object.assign({}, op, { fuga: m })).T[4] > T5) a = m; else b = m; }
    return (a + b) / 2;
  }
  /** Trabajo mínimo (Carnot) para bombear Q desde Tc hasta Th. */
  const carnot = (Q, Tc, Th) => Q * (Th / Tc - 1);

  /* ---------- 4. ÓRBITA: problema restringido circular de tres cuerpos ---- */
  const GM = { sol: 1.32712440018e20, tierra: 3.986004418e14, luna: 4.9028e12 };  // m³ s⁻²
  const UA = 1.495978707e11;
  const mu = (GM.tierra + GM.luna) / (GM.sol + GM.tierra + GM.luna);
  const TU = Math.sqrt(UA ** 3 / (GM.sol + GM.tierra + GM.luna));                 // s
  function derivadas(s) {
    const [x, y, z, vx, vy, vz] = s, a = x + mu, b = x - 1 + mu;
    const r1 = Math.hypot(a, y, z), r2 = Math.hypot(b, y, z), A = (1 - mu) / r1 ** 3, B = mu / r2 ** 3;
    return [vx, vy, vz, 2 * vy + x - A * a - B * b, -2 * vx + y - (A + B) * y, -(A + B) * z];
  }
  function rk4(s, h) {
    const m = (a, b, c) => a.map((v, i) => v + c * b[i]);
    const k1 = derivadas(s), k2 = derivadas(m(s, k1, h / 2)), k3 = derivadas(m(s, k2, h / 2)), k4 = derivadas(m(s, k3, h));
    return s.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  const jacobi = s => {
    const r1 = Math.hypot(s[0] + mu, s[1], s[2]), r2 = Math.hypot(s[0] - 1 + mu, s[1], s[2]);
    return s[0] ** 2 + s[1] ** 2 + 2 * (1 - mu) / r1 + 2 * mu / r2 - s[3] ** 2 - s[4] ** 2 - s[5] ** 2;
  };
  /** L2 por Newton sobre el eje Sol–Tierra. */
  function L2() {
    let x = 1 - mu + Math.cbrt(mu / 3);
    const f = q => q - (1 - mu) / (q + mu) ** 2 - mu / (q - 1 + mu) ** 2;
    for (let i = 0; i < 50; i++) { const h = 1e-7; x -= f(x) * 2 * h / (f(x + h) - f(x - h)); }
    return x;
  }
  // Integra hasta el siguiente cruce del plano y=0 y lo afina con pasos de Newton.
  function hastaCruce(s0, h) {
    let s = s0.slice(), t = 0;
    for (let i = 0; i < 20000; i++) {
      const n = rk4(s, h);
      if (i > 5 && s[1] * n[1] <= 0) {
        for (let q = 0; q < 8; q++) { const dt = -s[1] / s[4]; s = rk4(s, dt); t += dt; }
        return { s, t };
      }
      s = n; t += h;
    }
    return null;
  }
  /** Corrección diferencial: busca x0 y vy0 (z0 fijo) que crucen y=0 perpendicularmente. */
  function halo(z0, semilla) {
    let x0 = semilla[0], vy0 = semilla[1], it = 0, err = 1, c;
    const H = 0.002;
    for (; it < 40; it++) {
      const g = (a, b) => { const r = hastaCruce([a, 0, z0, 0, b, 0], H); return r && [r.s[3], r.s[5], r.t]; };
      c = g(x0, vy0); if (!c) return null;
      err = Math.hypot(c[0], c[1]); if (err < 1e-12) break;
      const e = 1e-7, a = g(x0 + e, vy0), a2 = g(x0 - e, vy0), b = g(x0, vy0 + e), b2 = g(x0, vy0 - e);
      if (!a || !a2 || !b || !b2) return null;
      const J = [(a[0] - a2[0]) / (2 * e), (b[0] - b2[0]) / (2 * e), (a[1] - a2[1]) / (2 * e), (b[1] - b2[1]) / (2 * e)];
      const D = J[0] * J[3] - J[1] * J[2];
      let dx = -(c[0] * J[3] - c[1] * J[1]) / D, dv = -(J[0] * c[1] - J[2] * c[0]) / D;
      const lim = 5e-4, k = Math.min(1, lim / Math.max(Math.abs(dx), Math.abs(dv)));
      x0 += k * dx; vy0 += k * dv;
    }
    return { s0: [x0, 0, z0, 0, vy0, 0], periodo: 2 * c[2], error: err, iteraciones: it };
  }
  function propagar(s0, T, pasos) {
    const h = T / pasos, tray = [s0.slice()]; let s = s0.slice(); const C0 = jacobi(s0); let deriva = 0;
    for (let i = 0; i < pasos; i++) { s = rk4(s, h); tray.push(s); deriva = Math.max(deriva, Math.abs(jacobi(s) - C0)); }
    return { tray, C0, deriva, h };
  }
  /** Aceleraciones (m/s²) en el sistema rotante, para dibujar los vectores. */
  function fuerzas(s) {
    const u = UA / TU / TU, a = s[0] + mu, b = s[0] - 1 + mu, r1 = Math.hypot(a, s[1], s[2]), r2 = Math.hypot(b, s[1], s[2]);
    const e = (k, v) => v.map(q => q * k * u);
    return { sol: e(-(1 - mu) / r1 ** 3, [a, s[1], s[2]]), tierra: e(-mu / r2 ** 3, [b, s[1], s[2]]),
             centrifuga: e(1, [s[0], s[1], 0]), coriolis: e(1, [2 * s[4], -2 * s[3], 0]) };
  }
  /** Tiempo (s) en que un desvío se multiplica por e, linealizando en L2. */
  function tiempoInestabilidad() {
    const x = L2(), c2 = (1 - mu) / (x + mu) ** 3 + mu / (x - 1 + mu) ** 3;
    const l = Math.sqrt((c2 - 2 + Math.sqrt(9 * c2 * c2 - 8 * c2)) / 2);
    return TU / l;
  }

  return { ARCSEC, PUPILA, OPTICA, CAMPOS, SIGMA, TERMICA, GM, UA, TU, mu,
    trazarRayo, trazarHaz, focalEfectivaTrazada, resolucionAngular, segmentoEn, enSoporte, dentro, areaPoligono,
    pupila, fft2, psf, fwhm, opdSegmento, alineacionNula,
    escudoTermico, calibrarFuga, carnot,
    derivadas, rk4, jacobi, L2, halo, hastaCruce, propagar, fuerzas, tiempoInestabilidad };
});
