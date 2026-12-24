// Comprobaciones físicas del TORO-10. Uso: node tools/probar-toro10.mjs
import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('../conceptos/modelo3D_toro10/toro10-fisica.js');

let fallas = 0;
const ver = (nombre, ok, detalle) => { console.log(`${ok ? 'OK   ' : 'FALLA'} ${nombre} · ${detalle}`); if (!ok) fallas++; };

const q = F.E, m = F.U, B0 = 1, v = 1e6;

// 1. Boris en campo uniforme: radio y rapidez
{
  const h = F.helice(q, m, v, B0, Math.PI / 2), dt = h.periodo / 60, B = [0, 0, B0];
  const p = { x: [0, 0, 0], v: [v, 0, 0] };
  let a = Infinity, b = -Infinity;
  for (let i = 0; i < 6000; i++) { F.boris(p, q / m, dt, B); a = Math.min(a, p.x[1]); b = Math.max(b, p.x[1]); }
  const r = (b - a) / 2 / 1000;
  ver('radio de Larmor (error < 1 %)', Math.abs(r / h.radio - 1) < 0.01, `medido ${(r * 1000).toFixed(3)} mm, teórico ${(h.radio * 1000).toFixed(3)} mm`);
  ver('rapidez en campo uniforme, 100 giros', Math.abs(F.norma(p.v) / v - 1) < 1e-6, `error ${Math.abs(F.norma(p.v) / v - 1).toExponential(1)}`);
}
// 2. Rapidez dentro del toro, 100 giros
{
  const T = F.helice(q, m, v, 1, 1).periodo, x = [70, 0, 0];
  const p = { x, v: F.velocidadEnCampo(x, 3e5, 1, 0, F.campo(...x, 2, 'ambos')) };
  for (let i = 0; i < 12000; i++) F.boris(p, q / m, T / 120, F.campo(...p.x, 2, 'ambos'));
  const e = Math.abs(F.norma(p.v) / 3e5 - 1);
  ver('rapidez dentro del toro, 100 giros', e < 1e-6, `error ${e.toExponential(1)}`);
}
// 3. F perpendicular a v y a B
{
  let peor = 0;
  for (let i = 0; i < 500; i++) {
    const s = F.enHelice(F.helice(q * (i % 2 ? 1 : -1), m, v, B0, 0.1 + i / 170), i * 1e-9);
    const f = F.fuerza(q, s.v, [0, 0, B0]), n = F.norma(f) || 1;
    peor = Math.max(peor, Math.abs(F.punto(f, s.v)) / (n * v), Math.abs(F.punto(f, [0, 0, B0])) / n);
  }
  ver('F · v = 0 y F · B = 0', peor < 1e-12, `peor caso relativo ${peor.toExponential(1)}`);
}
// 4. Sentido de giro: positiva horaria con B hacia el observador; negativa al revés; q = 0 recta
{
  const giro = (c) => { const h = F.helice(c, m, v, B0, Math.PI / 2), a = F.enHelice(h, 0).x, b = F.enHelice(h, 1e-9).x; return F.cruz(a, b)[2]; };
  ver('sentido de giro', giro(q) < 0 && giro(-q) > 0, 'positiva horaria, negativa antihoraria');
  const s = F.enHelice(F.helice(0, m, v, B0, Math.PI / 2), 1e-6).x;
  ver('sin carga sigue recta', s[1] === 0 && Math.abs(s[0] - 1) < 1e-12, `x = ${s[0]} m`);
}
// 5. Campo: divergencia nula y vueltas en el eje
{
  let peor = 0; const h = 1e-3;
  for (const [x, y, z] of [[70, 5, 8], [-50, 30, -12], [10, -60, 20]]) {
    const d = (i) => { const a = [x, y, z], b = [x, y, z]; a[i] += h; b[i] -= h; return (F.campo(...a, 1, 'ambos')[i] - F.campo(...b, 1, 'ambos')[i]) / (2 * h); };
    peor = Math.max(peor, Math.abs(d(0) + d(1) + d(2)));
  }
  ver('div B = 0', peor < 1e-8, `peor ${peor.toExponential(1)} T/mm`);
  ver('vueltas en el eje = 2', Math.abs(F.vueltas(64.5) - 2) < 0.03, F.vueltas(64.5).toFixed(3));
}
// 6. Confinamiento: el orden esperado sin campo < solo toroidal < ambos
{
  const queda = {};
  for (const modo of ['nada', 'toroidal', 'ambos']) {
    let n = 0; const N = 60, dt = 2 * Math.PI * m / (q * 2 * 1.7) / 45;
    for (let i = 0; i < N; i++) {
      const s = Math.sqrt((i + .5) / N) * .55, a = i * 2.399963;
      const R = Math.sqrt(F.R0 ** 2 + s * Math.cos(a) * (F.R_PARED ** 2 - F.R0 ** 2)), f = i * 1.7;
      const z = s * Math.sin(a) * F.K / 2 * (F.R_PARED ** 2 - F.R0 ** 2) / R;
      const x = [R * Math.cos(f), R * Math.sin(f), z], c = i % 2 ? 1 : -1;
      const p = { x, v: F.velocidadEnCampo(x, 3e5, Math.acos(1 - 2 * ((i * .618) % 1)), i, F.campo(...x, 2, 'toroidal')) };
      let ok = true;
      for (let t = 0; t < 12e-6 && ok; t += dt) { F.boris(p, c * q / m, dt, F.campo(...p.x, 2, modo)); ok = F.flujo(...p.x) < 1; }
      if (ok) n++;
    }
    queda[modo] = n;
  }
  ver('confinamiento a 12 µs', queda.nada === 0 && queda.toroidal < 20 && queda.ambos > 50, JSON.stringify(queda) + ' de 60');
}
process.exit(fallas ? 1 : 0);
