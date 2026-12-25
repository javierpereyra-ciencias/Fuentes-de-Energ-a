/* El Webb en el espacio: Sol, Tierra, Luna, L2 y la órbita de halo calculada en fisica.js.
   1 unidad = 100.000 km. Telescopio, Tierra y Sol se dibujan mucho más grandes de lo que son. */
(function (raiz) {
  'use strict';
  raiz.JWSTMapa = { crear(S) {
    const { THREE, V, F, M } = S, G = new THREE.Group(); G.visible = false; S.esc.add(G);
    const marco = new THREE.Group(), anual = new THREE.Group(); G.add(marco, anual); const k = F.UA / 1e8, xL = F.L2(), pos = q => V((q[0] - xL) * k, q[2] * k, -q[1] * k), tierraX = (1 - F.mu - xL) * k;
    /* ---- Tierra: océanos, continentes y nubes con ruido (ilustración) ---- */
    const matT = new THREE.ShaderMaterial({ uniforms: { sol: { value: V(-1, 0, 0) }, giro: { value: 0 } }, vertexShader: 'varying vec3 n,p,v;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 n,p,v;uniform vec3 sol;uniform float giro;
float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
float r(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float b(vec3 q){return r(q)*.5+r(q*2.1)*.27+r(q*4.3)*.14+r(q*8.7)*.09;}
void main(){vec3 q=normalize(p);float c=cos(giro),s=sin(giro);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z);float t=smoothstep(.50,.55,b(q*1.9+3.)),nu=smoothstep(.50,.72,b(q*3.4+vec3(9.,2.,5.)));
vec3 a=mix(vec3(.015,.08,.26),mix(vec3(.10,.22,.07),vec3(.42,.33,.18),smoothstep(.3,.7,r(q*5.))),t);a=mix(a,vec3(.9),max(nu*.85,smoothstep(.86,.95,abs(q.y))));
float l=dot(normalize(n),sol),d=smoothstep(-.12,.9,l),f=pow(1.-max(0.,dot(normalize(n),normalize(v))),2.6);gl_FragColor=vec4(a*(d*1.7+.012)+vec3(.18,.45,1.)*f*(.12+d*1.5),1.);
#include <colorspace_fragment>
}` });
    const tierra = r => new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), matT), luna = r => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color: 0x8f8d88, roughness: 1, metalness: 0, envMapIntensity: 0.25 }));
    const linea = (p, col, o, guion) => { const g = new THREE.BufferGeometry().setFromPoints(p), l = new THREE.Line(g, guion ? new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: o, dashSize: guion, gapSize: guion * 0.8 }) : new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: o })); if (guion) l.computeLineDistances(); l.frustumCulled = false; return l; };
    const circ = (r, n) => [...Array((n || 160) + 1)].map((_, i) => V(r * Math.cos(i / (n || 160) * 2 * Math.PI), 0, r * Math.sin(i / (n || 160) * 2 * Math.PI)));
    /* ---- telescopio en miniatura, con las mismas geometrías ---- */
    function mini(esc) {
      const g = new THREE.Group(), i = new THREE.Group(), mats = {}; M.raiz.updateMatrixWorld(true);
      for (const id of M.orden) if (/^(segmento|capa|plataforma|soporte|tirante|solar|pallet|torre|isim_rad|aos|poste|botalon)/.test(id)) for (const m of M.comps[id].mallas) { if (m.userData.rollo) continue; const [c, me, ro] = S.PBR[m.userData.mat], q = new THREE.Mesh(m.geometry, mats[m.userData.mat] || (mats[m.userData.mat] = new THREE.MeshStandardMaterial({ color: c, metalness: me, roughness: ro, side: 2, envMap: m.material.envMap }))); q.matrixAutoUpdate = false; q.matrix.copy(m.matrixWorld); i.add(q); }
      i.position.y = 3; g.add(i); g.scale.setScalar(esc); g.userData.cuerpo = i; return g;
    }
    /* ---- marco que gira con la Tierra ---- */
    const T = tierra(1.15), Lu = luna(0.32), solM = S.astro(0xffd27a, 0xff9a3c, 7); T.position.x = tierraX; solM.position.x = -47; marco.add(T, Lu, solM); const oL = linea(circ(3.844), 0x9fb0ba, 0.35); oL.position.x = tierraX; marco.add(oL);
    marco.add(linea([V(-47, 0, 0), V(9, 0, 0)], 0xf5b833, 0.5, 0.5)); const l2 = S.halo(0xf5b833, 1.5, 1.4); marco.add(l2);
    const h = F.halo(0.002, [1.008, 0.012]), P = F.propagar(h.s0, h.periodo, 720), tr = P.tray.map(pos); const orb = linea(tr, 0x00e5ff, 0.75), est = linea(tr.slice(0, 61), 0x9df6ff, 1), nave = mini(0.14); marco.add(orb, est, nave);
    // sin correcciones: el mismo estado con 500 km de error
    let s = h.s0.slice(); s[0] += 5e5 / F.UA; const lib = [pos(s)], hh = h.periodo / 720; for (let i = 0; i < 900; i++) { s = F.rk4(s, hh); const p = pos(s); if (p.length() > 26) break; lib.push(p); } const libre = linea(lib, 0xff6e40, 0.9), punto = S.halo(0xff6e40, 1.6, 1.5); marco.add(libre, punto);
    /* ---- vista desde afuera: un año ---- */
    const R = 14, solA = S.astro(0xffd27a, 0xff9a3c, 5), TA = tierra(0.7), mA = mini(0.14), giraA = new THREE.Group(), l2A = S.halo(0xf5b833, 1.1, 1.3); anual.add(solA, linea(circ(R), 0x4aa8ff, 0.5), linea(circ(R + 3), 0x00e5ff, 0.28, 0.4), giraA); TA.position.x = R; mA.position.x = l2A.position.x = R + 3; mA.quaternion.setFromUnitVectors(V(0, 1, 0), V(1, 0, 0)); giraA.add(TA, mA, l2A, linea([V(0, 0, 0), V(R + 3, 0, 0)], 0xf5b833, 0.6, 0.45));
    const eje = V(0, 1, 0), haciaX = new THREE.Quaternion().setFromUnitVectors(eje, V(1, 0, 0)), nTr = tr.length - 1;
    const A = {
      G, T, l2, nave, libre, punto, periodo: h.periodo * F.TU / 86400, dias: lib.length * hh * F.TU / 86400, matT, tierra, luna, tierraX, R,
      ver(m) { G.visible = !!m; M.raiz.visible = !m; S.solG.visible = !m; marco.visible = m === 'marco'; anual.visible = m === 'anual'; S.luzSol.position.set(...(m ? [-20, 2, 3] : [0.6, -20, 2])); S.sombra = true; libre.visible = punto.visible = false; if (!m) return; matT.uniforms.sol.value.set(-1, 0.05, 0.1).normalize(); A.tick(0, 0); },
      /** f: fracción de la órbita recorrida; t: segundos para los giros decorativos */
      tick(f, t) {
        matT.uniforms.giro.value = t * 0.12; const a = t * 0.16; Lu.position.set(tierraX + 3.844 * Math.cos(a), 0, -3.844 * Math.sin(a));
        const q = (f % 1) * nTr, i = Math.floor(q), p = tr[i].clone().lerp(tr[(i + 1) % nTr], q - i); nave.position.copy(p); nave.quaternion.copy(haciaX); nave.userData.cuerpo.rotation.x = 0.35 * Math.sin(t * 0.25);
        const cola = []; for (let j = 0; j <= 60; j++) cola.push(tr[(Math.floor(i - j) % nTr + nTr) % nTr]); est.geometry.setFromPoints(cola);
      },
      ano(f) { giraA.rotation.y = f * 2 * Math.PI; const a = -giraA.rotation.y; void a; matT.uniforms.sol.value.set(-Math.cos(f * 2 * Math.PI), 0, Math.sin(f * 2 * Math.PI)); S.luzSol.position.set(0, 14, 6); },
      deriva(u) { const n = Math.max(2, Math.floor(u * lib.length)); libre.visible = punto.visible = true; libre.geometry.setDrawRange(0, n); punto.position.copy(lib[Math.min(n, lib.length) - 1]); }
    };
    return A;
  } };
})(typeof self !== 'undefined' ? self : this);
