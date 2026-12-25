// node python/exportar_js.js  → escribe resultados_js.json para cotejar con Python
const F = require('../js/fisica.js'), fs = require('fs'), path = require('path');
const r = {}, kUA = F.UA / 1e3, l = 1.99e-6;
r.segmentos = F.PUPILA.segmentos.length;
r.area_segmentos_m2 = F.PUPILA.segmentos.reduce((a, s) => a + F.areaPoligono(s.v), 0);
r.focal_efectiva_m = F.focalEfectivaTrazada();
const h = F.trazarHaz(F.CAMPOS.NIRCam.v2, F.CAMPOS.NIRCam.v3);
r.nircam_z_foco_m = h.zFoco; r.nircam_rms_um = h.rms * 1e6; r.nircam_wfe_nm = h.wfe * 1e9;
const p = F.psf(l); r.area_libre_m2 = p.area; r.fwhm_f200w_arcsec = F.fwhm(p);
r.fwhm_circular_arcsec = F.fwhm(F.psf(l, { circular: 6.5 }));
let a = F.alineacionNula(); a[0].piston = 250e-9; r.strehl_A1_piston_250nm = F.psf(l, { alineacion: a }).strehl;
a = F.alineacionNula(); a[7].tip = 0.1; r.strehl_B2_tip_0p1as = F.psf(l, { alineacion: a }).strehl;
F.escudoTermico({}).T.forEach((T, i) => { r[`T_capa${i + 1}_K`] = T; });
r.L2_km = (F.L2() - 1 + F.mu) * kUA;
const o = F.halo(0.002, [1.008, 0.012]), q = F.propagar(o.s0, o.periodo, 4000);
r.halo_x0 = o.s0[0]; r.halo_vy0 = o.s0[4]; r.halo_periodo_dias = o.periodo * F.TU / 86400;
r.halo_Ay_km = Math.max(...q.tray.map(s => Math.abs(s[1]))) * kUA;
r.halo_Az_km = Math.max(...q.tray.map(s => Math.abs(s[2]))) * kUA;
fs.writeFileSync(path.join(__dirname, 'resultados_js.json'), JSON.stringify(r, null, 1) + '\n');
