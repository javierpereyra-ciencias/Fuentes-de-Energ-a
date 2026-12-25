/* Convierte la malla exportada del modelo CAD (92 cuerpos) en un archivo de datos compacto para la web.
   Uso: node convertir_piezas.js built.json ../js/piezas.js
   Salida: window.JWSTPiezas (script clásico, funciona también con doble clic en el HTML). */
'use strict';
const fs = require('fs'), zlib = require('zlib');
const b = JSON.parse(fs.readFileSync(process.argv[2]));
const buf = s => new Uint8Array(Buffer.from(s, 'base64')).buffer, f32 = s => new Float32Array(buf(s)), u32 = s => new Uint32Array(buf(s));
/* Material de cada cara, según la operación que la generó en el CAD */
function mat(pieza, op) {
  const p = pieza.replace(/_(a|b|c)?\d$/, '').replace(/_(izq|der)$/, ''), t = re => re.test(op);
  switch (p) {
    case 'segmento': return t(/cara_optica/) ? 'oro' : 'berilio';
    case 'actuadores': return t(/cuerpo|motor/) ? 'actuador' : 'metal';
    case 'secundario': return t(/dorado/) ? 'oro' : t(/actuador/) ? 'actuador' : 'berilio';
    case 'terciario': return t(/cara_optica/) ? 'oro' : 'berilio';
    case 'direccion_fina': return t(/^espejo/) ? 'oro' : t(/actuador/) ? 'actuador' : 'metal';
    case 'plataforma': return t(/panel_|aletas/) ? 'radiador' : t(/tobera|rastreador/) ? 'negro' : t(/cuerpo/) ? 'manta' : 'metal';
    case 'solar': return t(/ranuras/) ? 'metal' : 'celda';
    case 'antena': return t(/^plato|subreflector|mga$/) ? 'blanco' : 'metal';
    case 'capa': return pieza <= 'capa_2' ? 'kaptonSi' : 'kapton';
    case 'pallet_delantero': case 'pallet_trasero': return t(/cubierta/) ? 'manta' : t(/cable/) ? 'kapton' : t(/polea|bisagra/) ? 'metal' : 'carbono';
    case 'aleta_momento': return t(/^aleta/) ? 'kapton' : 'metal';
    case 'poste': return t(/polea|tapon/) ? 'metal' : t(/cable/) ? 'kapton' : 'carbono';
    case 'botalon': return t(/refuerzo/) ? 'metal' : 'plateado';
    case 'torre_inferior': case 'torre_superior': return t(/^tubo|hueco/) ? 'plateado' : 'metal';
    case 'respaldo': case 'bsf': case 'ala': return t(/interfaz|pernos|nudillo|horquilla/) ? 'metal' : 'carbono';
    case 'faldon': return 'negro';
    case 'faldon_sup': case 'faldon_inf': return 'negro';
    case 'aos': return t(/tornillos/) ? 'metal' : 'negro';
    case 'soporte_secundario': case 'tirante_base': case 'tirante_punta': return t(/ojo|oreja|perno|eje/) ? 'metal' : 'plateado';
    case 'isim_bastidor': return 'carbono';
    case 'isim_radiadores': return 'radiador';
    case 'isim_electronica': return t(/persianas/) ? 'negro' : 'metal';
    case 'nircam': return t(/banco/) ? 'metal' : t(/entrada|detector/) ? 'negro' : 'instA';
    case 'nirspec': return t(/banco|patas/) ? 'metal' : t(/obturadores|plano/) ? 'negro' : 'instB';
    case 'miri': return t(/pata|cubierta/) ? 'metal' : t(/entrada|detectores/) ? 'negro' : 'instC';
    case 'fgs_niriss': case 'fgs': return t(/banco/) ? 'metal' : t(/detectores/) ? 'negro' : 'instD';
    case 'crio_compresor': return t(/bancada|apoyos/) ? 'metal' : 'crio';
    case 'crio_cabezal': case 'crio_linea_alta': case 'crio_linea_baja': return 'crio';
    case 'radiador_adir': return t(/panel/) ? 'radiador' : 'metal';
  }
  return 'metal';
}
const trozos = []; let pos = 0; const meter = a => { const u = Buffer.from(a.buffer, a.byteOffset, a.byteLength), p = pos; trozos.push(u); pos += u.length; const r = (4 - pos % 4) % 4; if (r) { trozos.push(Buffer.alloc(r)); pos += r; } return p; };
const formas = [], indice = {}, cuerpos = [], r5 = x => +x.toFixed(6);
for (const c of b.bodies) {
  const id = c.id.split('#').pop(), s = b.shapes[c.shape]; const clase = c.shape;
  if (indice[clase] === undefined) {
    const v = f32(s.positions), n = f32(s.normals), ix = u32(s.indices), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = [];
    // CAD (mm, Z arriba, -Y al cielo) -> web (m, y arriba, z al cielo)
    for (let i = 0; i < v.length; i += 3) { const p = [v[i] / 1000, v[i + 2] / 1000, -v[i + 1] / 1000]; P.push(p); p.forEach((x, a) => { lo[a] = Math.min(lo[a], x); hi[a] = Math.max(hi[a], x); }); }
    const G = {}; c.faces.forEach((f, i) => { const m = mat(id, (f.features || ['-']).join('+')), g = s.faces[i]; (G[m] = G[m] || []).push([g.first, g.count]); });
    const grupos = [], q = [], N = [], I = []; let nv = 0;
    for (const m in G) {                                  // un tramo de vértices e índices por material, con vértices iguales soldados
      const mapa = new Map(), i0 = I.length;
      for (const [f, k] of G[m]) for (let t = f * 3; t < (f + k) * 3; t++) {
        const j = ix[t], e = P[j].map((x, a) => Math.round((x - lo[a]) / ((hi[a] - lo[a]) || 1) * 65535)), no = [n[j * 3], n[j * 3 + 2], -n[j * 3 + 1]].map(x => Math.round(x * 127)), cl = e.join() + '|' + no.join();
        let w = mapa.get(cl); if (w === undefined) { w = nv++; mapa.set(cl, w); q.push(...e); N.push(...no); } I.push(w);
      }
      grupos.push([m, i0, I.length - i0]);
    }
    if (nv > 65535) throw Error(id + ': demasiados vértices');
    // separar por componente mejora mucho la compresión
    const Q = new Uint16Array(nv * 3), NN = new Int8Array(nv * 3); for (let a = 0; a < 3; a++) { let ant = 0; for (let i = 0; i < nv; i++) { Q[a * nv + i] = (q[i * 3 + a] - ant) & 65535; ant = q[i * 3 + a]; NN[a * nv + i] = N[i * 3 + a]; } }
    const II = new Uint16Array(I.length); { let ant = 0; I.forEach((x, i) => { II[i] = (x - ant) & 65535; ant = x; }); }
    indice[clase] = formas.length; formas.push({ v: nv, i: I.length, min: lo.map(r5), max: hi.map(r5), g: grupos, op: meter(Q), on: meter(NN), oi: meter(II) });
  }
  const m = c.matrix, C = (r, k) => m[k * 4 + r];          // columnas; cambio de base (x, z, -y)
  const R = [[C(0, 0), C(0, 2), -C(0, 1)], [C(2, 0), C(2, 2), -C(2, 1)], [-C(1, 0), -C(1, 2), C(1, 1)]], T = [C(0, 3) / 1000, C(2, 3) / 1000, -C(1, 3) / 1000];
  cuerpos.push({ id, f: indice[clase], m: [...R[0], T[0], ...R[1], T[1], ...R[2], T[2]].map(r5) });
}
const crudo = Buffer.concat(trozos), z = zlib.deflateRawSync(crudo, { level: 9 });
const tri = cuerpos.reduce((a, c) => a + formas[c.f].i / 3, 0);
fs.writeFileSync(process.argv[3], `/* ${cuerpos.length} piezas exportadas del modelo CAD. Generado por herramientas/convertir_piezas.js: no editar a mano.\n   Posiciones en metros, ejes x = V2, y = V3, z = V1. Los datos van comprimidos (deflate) en base64. */\nwindow.JWSTPiezas = ${JSON.stringify({ cuerpos, formas })};\nwindow.JWSTPiezas.datos = '${z.toString('base64')}';\n`);
console.log(cuerpos.length, 'piezas', formas.length, 'formas', tri, 'triángulos', (crudo.length / 1024) | 0, 'KB crudo', (fs.statSync(process.argv[3]).size / 1024) | 0, 'KB archivo');
