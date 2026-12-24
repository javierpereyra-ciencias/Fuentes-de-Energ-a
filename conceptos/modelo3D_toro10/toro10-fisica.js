/* TORO-10 · Física del visor (sin dependencias; también corre en Node para las comprobaciones).
 *
 * Unidades: SI para carga, masa, velocidad, campo y tiempo; las posiciones dentro del toro van en
 * milímetros, con el eje Z hacia arriba y z = 0 en el plano medio (135 mm de altura en la pieza).
 * Todo es F = q v x B. No hay campo eléctrico, colisiones, turbulencia ni relatividad.
 */
(function (raiz) {
  'use strict';

  var E = 1.602176634e-19;     // carga elemental, C
  var U = 1.66053906660e-27;   // unidad de masa atómica, kg

  // Equilibrio ideal de Solov'ev con las medidas de la pieza
  var R0 = 64, K = 1.8, Q0 = 2;                 // mm, elongación, vueltas largas por vuelta corta en el eje
  var C = 1 / (2 * K * Q0 * R0 * R0);
  var R_PLASMA = 74, R_PARED = 84;              // borde exterior del plasma y de la cámara, mm

  function cruz(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function punto(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norma(a) { return Math.sqrt(punto(a, a)); }

  /* Campo en (x, y, z). modo: 'nada' | 'toroidal' | 'poloidal' | 'ambos' */
  function campo(x, y, z, B0, modo) {
    var R = Math.hypot(x, y) || 1e-9;
    var bt = 0, br = 0, bz = 0;
    if (modo === 'toroidal' || modo === 'ambos') bt = B0 * R0 / R;
    if (modo === 'poloidal' || modo === 'ambos') {
      br = -2 * C * R * z * B0;
      bz = C * (2 * z * z + K * K * (R * R - R0 * R0)) * B0;
    }
    var c = x / R, s = y / R;
    return [br * c - bt * s, br * s + bt * c, bz];
  }

  /* Superficie magnética: 0 en el eje del plasma, 1 en la pared de la cámara */
  function flujo(x, y, z, borde) {
    var R2 = x * x + y * y, b = borde || R_PARED;
    var ref = K * K / 4 * Math.pow(b * b - R0 * R0, 2);
    return (R2 * z * z + K * K / 4 * Math.pow(R2 - R0 * R0, 2)) / ref;
  }

  /* Un paso de Boris sin campo eléctrico. p = {x:[mm], v:[m/s]}, qm = q/m, dt en s. */
  function boris(p, qm, dt, B) {
    var h = qm * dt / 2;
    var t = [B[0] * h, B[1] * h, B[2] * h];
    var k = 2 / (1 + punto(t, t));
    var s = [t[0] * k, t[1] * k, t[2] * k];
    var v = p.v, a = cruz(v, t);
    var v1 = [v[0] + a[0], v[1] + a[1], v[2] + a[2]];
    var b = cruz(v1, s);
    v[0] += b[0]; v[1] += b[1]; v[2] += b[2];
    p.x[0] += v[0] * dt * 1000; p.x[1] += v[1] * dt * 1000; p.x[2] += v[2] * dt * 1000;
  }

  /* Campo uniforme B = B z: magnitudes y trayectoria exactas. angulo en radianes entre v y B. */
  function helice(q, m, v, B, angulo) {
    var perp = v * Math.sin(angulo), par = v * Math.cos(angulo);
    if (Math.abs(perp) < v * 1e-12) perp = 0;
    if (Math.abs(par) < v * 1e-12) par = 0;
    var recta = q === 0 || B === 0;
    var w = recta ? 0 : -q * B / m;             // el signo da el sentido de giro
    return {
      perp: perp, par: par, w: w,
      radio: recta ? Infinity : Math.abs(perp / w),
      periodo: recta ? Infinity : 2 * Math.PI / Math.abs(w),
      avance: recta ? Infinity : par * 2 * Math.PI / Math.abs(w),
      fuerza: Math.abs(q) * perp * B
    };
  }
  function enHelice(h, t) {                     // posición en m, con el giro centrado en el eje Z
    if (!h.w) return { x: [h.perp * t, 0, h.par * t], v: [h.perp, 0, h.par] };
    var a = h.w * t, r = h.perp / h.w;
    return {
      x: [r * Math.sin(a), -r * Math.cos(a), h.par * t],
      v: [h.perp * Math.cos(a), h.perp * Math.sin(a), h.par]
    };
  }
  function fuerza(q, v, B) { var f = cruz(v, B); return [q * f[0], q * f[1], q * f[2]]; }

  /* Línea de campo que pasa por (R, 0, 0). Devuelve puntos en mm (RK4, paso en mm). */
  function linea(R, modo, paso, maximo) {
    var p = [R, 0, 0], pts = [p.slice()];
    function dir(a) { var b = campo(a[0], a[1], a[2], 1, modo), n = norma(b) || 1; return [b[0] / n, b[1] / n, b[2] / n]; }
    function mas(a, d, h) { return [a[0] + d[0] * h, a[1] + d[1] * h, a[2] + d[2] * h]; }
    for (var i = 0; i < maximo; i++) {
      var k1 = dir(p), k2 = dir(mas(p, k1, paso / 2)), k3 = dir(mas(p, k2, paso / 2)), k4 = dir(mas(p, k3, paso));
      for (var j = 0; j < 3; j++) p[j] += paso * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6;
      pts.push(p.slice());
      if (modo !== 'ambos' && i > 8 && Math.hypot(p[0] - R, p[1], p[2]) < paso * 0.75) { pts.push([R, 0, 0]); break; }
    }
    return pts;
  }

  /* Vueltas largas (toroidales) por cada vuelta corta (poloidal) de la línea que pasa por R */
  function vueltas(R) {
    var pts = linea(R, 'ambos', 0.5, 12000), lar = 0, cor = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      var d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
      lar += d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
      var e = Math.atan2(b[2], Math.hypot(b[0], b[1]) - R0) - Math.atan2(a[2], Math.hypot(a[0], a[1]) - R0);
      cor += e - 2 * Math.PI * Math.round(e / (2 * Math.PI));
      if (Math.abs(cor) >= 2 * Math.PI) break;
    }
    return Math.abs(lar / cor);
  }

  /* Velocidad inicial con ángulo 'a' respecto de B en el punto x; fase = giro alrededor de B */
  function velocidadEnCampo(x, v, a, fase, B) {
    var n = norma(B), b = n ? [B[0] / n, B[1] / n, B[2] / n] : [0, 1, 0];
    var aux = Math.abs(b[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var e1 = cruz(b, aux), l = norma(e1); e1 = [e1[0] / l, e1[1] / l, e1[2] / l];
    var e2 = cruz(b, e1), p = v * Math.sin(a), c = v * Math.cos(a);
    return [0, 1, 2].map(function (i) { return c * b[i] + p * (Math.cos(fase) * e1[i] + Math.sin(fase) * e2[i]); });
  }

  var api = {
    E: E, U: U, R0: R0, K: K, Q0: Q0, R_PLASMA: R_PLASMA, R_PARED: R_PARED,
    cruz: cruz, punto: punto, norma: norma, campo: campo, flujo: flujo, boris: boris,
    helice: helice, enHelice: enHelice, fuerza: fuerza, linea: linea, vueltas: vueltas,
    velocidadEnCampo: velocidadEnCampo
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.TORO10 = api;
})(typeof window !== 'undefined' ? window : this);
