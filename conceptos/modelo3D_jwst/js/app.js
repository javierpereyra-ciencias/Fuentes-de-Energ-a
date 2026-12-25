/* Interfaz: menú de experiencias, relato con sus mandos, exploración libre y accesibilidad. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const SELLO = { V: ['Geometría verificada', '#2dd4bf'], C: ['Simulación calculada', '#7dd3fc'], A: ['Aproximación', '#fbbf24'], I: ['Ilustración', '#c4a1ff'] };
  const MENU = [['recorrido', 'Recorrido guiado'], ['explorar', 'Explorar'], ['luz', 'Viaje de la luz'], ['calor', 'Escudo térmico'], ['despliegue', 'Despliegue'], ['espacio', 'En el espacio']];
  const ICO = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>', pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' };

  window.iniciarWebb = async function (THREE, OrbitControls, exportador) {
    const aviso = $('#aviso'), lienzo = $('#lienzo'); let S;
    try { S = await window.JWSTEscena.crear(THREE, OrbitControls, lienzo, { quieto, alLiberar: () => { mandos(); $('#pista').hidden = true; } }); }
    catch (e) { console.error(e); aviso.textContent = /WebGL|context/i.test(e.message) ? 'Este dispositivo no puede mostrar gráficos 3D (WebGL está desactivado).' : 'No se pudo preparar el modelo 3D. Probá con una versión más nueva del navegador.'; return; }
    const { M } = S, mapa = window.JWSTMapa.crear(S);

    /* ---------- piezas de la interfaz que usan las paradas ---------- */
    const vc = $('#visorC'), ui = {
      visor(t, p, prop) { const w = 300, h = Math.round(w * (prop || 1)); vc.width = w; vc.height = h; const x = vc.getContext('2d'); x.fillStyle = '#04050c'; x.fillRect(0, 0, w, h); $('#visorT').textContent = t; $('#visorP').textContent = p; $('#visor').hidden = false; return { x, w, h }; },
      escala(v) { $('#escala').hidden = !v; }
    };
    const { R, TERM, dibujarPSF } = window.JWSTRecorridos.crear(S, ui, mapa);
    const E = { exp: 'inicio', i: 0, s: 0, corre: !quieto, tick: null, cams: [], sel: null, vista: 'ensamblada', fin: false };
    const sello = k => { const e = $('#sello'); e.hidden = !k; if (k) { e.textContent = SELLO[k][0]; e.style.setProperty('--c', SELLO[k][1]); } };
    const movil = () => innerWidth < 600 || innerWidth <= innerHeight;

    /** Zona libre de textos, para que el telescopio quede centrado donde se ve */
    function margenes() {
      const m = { l: 0, r: 0, t: 40, b: 58 }, mo = movil(), rel = $('#relato'), av = !$('#avanzado').hidden;
      if (E.exp === 'inicio') { if (mo) m.b = innerHeight * 0.46; else m.l = innerWidth * 0.30; }
      else if (E.exp === 'explorar') { m.b = 120; if (E.sel) { if (mo) m.b = $('#ficha').offsetHeight + 70; else m.r = 330; } }
      else if (mo) { m.b = rel.offsetHeight + 40; if (!$('#visor').hidden) m.t = 60; } else { m.l = Math.min(500, innerWidth * 0.36); if (!$('#visor').hidden) m.r = Math.min(260, innerWidth * 0.2); }
      if (av && !mo) m.r = 410; S.margen = m; S.medir();
    }

    /* ---------- relato ---------- */
    const parada = () => R[E.exp] && R[E.exp].paradas[E.i];
    let fundiendo = 0;
    function irA(exp, i, op) {
      op = op || {}; const antes = E.exp, pAnt = parada(); if (exp === 'explorar') return explorar(); const p = R[exp].paradas[i], cambia = (p.mapa || '') !== ((pAnt && pAnt.mapa) || ''), corte = (cambia || (p.cam[0] && p.cam[0][2] < 0.1)) && !op.ya;
      E.exp = exp; E.i = i; const n = ++fundiendo; pintarRelato(); if (corte && !quieto) { E.tick = null; $('#fundido').classList.add('on'); setTimeout(() => { if (n !== fundiendo) return; entrar(p); $('#fundido').classList.remove('on'); }, 340); } else { $('#fundido').classList.remove('on'); entrar(p, antes === 'inicio'); }
      try { history.replaceState(null, '', '#' + exp + (i ? '/' + (i + 1) : '')); } catch (e) {}
    }
    function entrar(p) {
      $('#visor').hidden = true; ui.escala(false); S.base(); mapa.ver(p.mapa); E.sel = null; E.s = 0; E.fin = false; E.cams = Array.isArray(p.cam) ? p.cam.slice() : [[0, p.cam, 3.4]]; E.tick = p.entra(S, ui) || null; S.libre = false; margenes();
      if (quieto && !E.corre) { E.s = p.dur * 0.72; const c = E.cams.filter(q => q[0] <= 0.72).pop(); E.cams = []; S.ir(c[1], 0, true); S.tiempo = 3; S.flujos.forEach(f => f.tick(3)); } avanzar(0); mandos();
    }
    function avanzar(dt) {
      const p = parada(); if (!p || fundiendoAhora()) return; E.s += dt; let u = E.s / p.dur;
      if (u >= 1) { const l = R[E.exp].paradas; if (S.libre) { E.s = 0; u = 0; } else if (E.i < l.length - 1) return irA(E.exp, E.i + 1); else { E.s = p.dur; u = 1; if (!E.fin) { E.fin = true; mandos(); } } }
      while (E.cams.length && u >= E.cams[0][0]) { const c = E.cams.shift(); if (!S.libre) S.ir(c[1], c[2], c[2] < 0.1); } if (E.tick) E.tick(u, E.s); const b = $('#puntos').children[E.i]; if (b && b.firstChild) b.firstChild.style.width = u * 100 + '%';
    }
    const fundiendoAhora = () => $('#fundido').classList.contains('on');
    function pintarRelato() {
      const e = R[E.exp], p = parada(); document.body.dataset.exp = E.exp; $('#inicio').hidden = true; $('#explorar').hidden = $('#ficha').hidden = $('#piezas').hidden = true; $('#relato').hidden = false; menu(); sello(p.s);
      $('#rFecha').textContent = p.fecha || ''; $('#rTitulo').textContent = p.t; $('#rTexto').textContent = p.x;
      const c = $('#puntos'); if (c.dataset.e !== E.exp) { c.dataset.e = E.exp; c.innerHTML = e.paradas.map((q, k) => `<button aria-label="${k + 1}: ${q.t}" title="${q.t}"><i></i></button>`).join(''); [...c.children].forEach((b, k) => { b.onclick = () => irA(E.exp, k); }); }
      [...c.children].forEach((b, k) => { b.className = k < E.i ? 'hecho' : ''; b.setAttribute('aria-current', k === E.i); b.firstChild.style.width = 0; });
    }
    function mandos() {
      const p = parada(); if (!p) return; const l = R[E.exp].paradas, b = $('#bPlay'); b.innerHTML = E.corre && !E.fin ? ICO.pausa : ICO.play; b.setAttribute('aria-label', E.fin ? 'Ver de nuevo' : E.corre ? 'Pausar' : 'Reproducir'); $('#bAnt').disabled = E.i === 0; $('#bSig').disabled = E.i === l.length - 1;
      const sg = $('#bSigue'), ult = E.i === l.length - 1 && p.sigue; sg.hidden = !ult || S.libre; if (ult) { sg.textContent = 'Seguir: ' + MENU.find(q => q[0] === p.sigue)[1]; sg.onclick = () => { E.corre = !quieto; irA(p.sigue, 0); }; } const h = $('#bCamara').hidden; $('#bCamara').hidden = !S.libre; if (h !== !S.libre && movil()) margenes();
    }
    const alternar = () => { if (!parada()) return; if (E.fin) { E.fin = false; E.corre = true; return irA(E.exp, E.i); } E.corre = !E.corre; mandos(); }, saltar = d => { const l = R[E.exp] && R[E.exp].paradas; if (l && l[E.i + d]) irA(E.exp, E.i + d); };
    $('#bPlay').onclick = alternar; $('#bAnt').onclick = () => saltar(-1); $('#bSig').onclick = () => saltar(1);
    $('#bCamara').onclick = () => { const p = parada(), l = Array.isArray(p.cam) ? p.cam.filter(q => q[0] <= E.s / p.dur) : [[0, p.cam]], c = l[l.length - 1] || p.cam[0]; S.ir(c[1], 2); mandos(); };

    /* ---------- explorar ---------- */
    const VISTAS = [['ensamblada', 'Ensamblada'], ['explosionada', 'Explosionada'], ['transparente', 'Transparente'], ['corte', 'Corte']];
    $('#vistas').innerHTML = VISTAS.map(v => `<button data-v="${v[0]}">${v[1]}</button>`).join(''); [...$('#vistas').children].forEach(b => { b.onclick = () => vista(b.dataset.v); });
    function vista(v, sinCamara) {
      E.vista = v; [...$('#vistas').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); S.explota.meta = v === 'explosionada' ? 1 : 0; S.corte.meta = v === 'corte' ? -0.16 : 40; resaltar();
      if (!sinCamara) { const mo = movil(); S.ir({ ensamblada: { t: [0, -2.2, -0.6], r: 9, ra: 8.6, az: 32, el: 13, giro: 0.8 }, explosionada: { t: [0, -5.0, -1.0], r: 11.5, ra: mo ? 12.5 : 12, az: 58, el: 9, giro: 0.8 }, transparente: { t: [0, -1.6, -0.6], r: 7, ra: 7, az: 44, el: 9, giro: 0.8 }, corte: { t: [0, -1.4, 0.8], r: 5.8, ra: 6.8, az: 80, el: 7, giro: 0 } }[v], 2.6); }
    }
    function resaltar() { const t = E.vista === 'transparente'; for (const id of M.orden) S.poner(id, { rayos: (t || E.foco) && id !== E.sel ? 1 : 0, op: id === E.sel ? 1 : E.aisla ? 0 : (/^capa/.test(id) && (t || E.foco) ? 0.10 : 1) * (E.foco && !t ? 0.4 : 1), brillo: id === E.sel ? E.foco || t ? 0.25 : 0.6 : 0 }); }
    function explorar(id) {
      fundiendo++; $('#fundido').classList.remove('on'); E.exp = 'explorar'; document.body.dataset.exp = 'explorar'; E.tick = null; E.cams = []; $('#visor').hidden = true; ui.escala(false); S.base(); mapa.ver(null); $('#inicio').hidden = $('#relato').hidden = true; $('#explorar').hidden = false; menu(); E.sel = null; E.aisla = E.foco = false; ficha(); margenes(); vista('ensamblada'); if (id && M.comps[id]) elegir(id, true); try { history.replaceState(null, '', '#explorar'); } catch (e) {}
    }
    function elegir(id, cerca) { E.sel = id; E.aisla = false; E.foco = !!id && (!!cerca || (E.foco && E.vista !== 'transparente')); S.giro = 0; resaltar(); ficha(); margenes(); if (id && cerca) S.acercar(id); [...document.querySelectorAll('#piezas li button')].forEach(b => b.setAttribute('aria-current', b.dataset.id === id)); }
    function ficha() {
      const f = $('#ficha'), c = E.sel && M.comps[E.sel]; f.hidden = !c; $('#explorar').hidden = !!c && movil(); if (c) $('#pista').hidden = true; if (E.exp === 'explorar') sello(null); if (!c) return; const s = SELLO[c.tipo];
      f.innerHTML = `<button class="icono cerrar" aria-label="Cerrar">${ICO.x}</button><h2>${c.n}</h2><p>${c.f}</p>${c.d.length ? '<dl>' + c.d.map(q => `<div><dt>${q[0]}</dt><dd>${q[1]}</dd></div>`).join('') + '</dl>' : ''}<div class="acc"><button data-a="cerca">Acercarme</button><button data-a="sola">${E.aisla ? 'Ver todo' : 'Ver sola'}</button></div><p class="tipo" style="--c:${s[1]}">${s[0]}</p>`;
      f.querySelector('.cerrar').onclick = () => elegir(null); f.querySelector('[data-a=cerca]').onclick = () => { E.foco = true; resaltar(); S.acercar(E.sel); }; f.querySelector('[data-a=sola]').onclick = () => { E.aisla = !E.aisla; resaltar(); ficha(); if (E.aisla) S.acercar(E.sel); };
    }
    let ab = null; lienzo.addEventListener('pointerdown', e => { ab = [e.clientX, e.clientY]; }); lienzo.addEventListener('pointerup', e => { if (!ab || Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 7) return; if (E.exp === 'explorar') { const id = S.tocar(e.clientX, e.clientY); elegir(id === E.sel ? null : id); } });
    $('#bPiezas').onclick = () => { const p = $('#piezas'); if (!p.innerHTML) { const SUB = window.JWSTTextos.SUB; p.innerHTML = `<header><h2>Las ${M.orden.length} piezas</h2><button class="icono" aria-label="Cerrar la lista">${ICO.x}</button></header><input type="search" placeholder="Buscar una pieza" aria-label="Buscar una pieza">` + Object.keys(SUB).map(s => `<div><h3>${SUB[s]}</h3><ul>${M.orden.filter(i => M.comps[i].sub === s).sort((a, b) => M.comps[a].n.localeCompare(M.comps[b].n, 'es', { numeric: true })).map(i => `<li><button data-id="${i}">${M.comps[i].n}</button></li>`).join('')}</ul></div>`).join(''); p.querySelector('header button').onclick = cerrarLista; p.querySelectorAll('li button').forEach(b => { b.onclick = () => { elegir(b.dataset.id, true); if (movil()) cerrarLista(); }; }); const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); p.querySelector('input').oninput = e => { const q = n(e.target.value.trim()); p.querySelectorAll('li').forEach(l => { l.hidden = !n(l.textContent).includes(q); }); p.querySelectorAll('div').forEach(d => { d.hidden = !d.querySelector('li:not([hidden])'); }); }; } p.hidden = false; $('#bPiezas').setAttribute('aria-expanded', true); p.querySelector('input').focus({ preventScroll: true }); };
    const cerrarLista = () => { if ($('#piezas').hidden) return; $('#piezas').hidden = true; const b = $('#bPiezas'); b.setAttribute('aria-expanded', false); b.focus(); };

    /* ---------- menú, panel y teclado ---------- */
    $('#menu').innerHTML = MENU.map(m => `<button data-e="${m[0]}">${m[1]}</button>`).join(''); [...$('#menu').children].forEach(b => { b.onclick = () => { if (!quieto) E.corre = true; b.dataset.e === 'explorar' ? explorar() : irA(b.dataset.e, 0); }; });
    function menu() { [...$('#menu').children].forEach(b => { const s = b.dataset.e === E.exp; b.setAttribute('aria-current', s); if (s) { const m = $('#menu'); m.scrollTo({ left: b.offsetLeft - (m.clientWidth - b.clientWidth) / 2, behavior: quieto ? 'auto' : 'smooth' }); } }); }
    $('#bRecorrido').onclick = () => irA('recorrido', 0); $('#bExplorar').onclick = () => explorar();
    const bP = $('#bPantalla'); if (!document.fullscreenEnabled) bP.hidden = true; bP.onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
    const av = $('#avanzado'), bA = $('#bAvanzado'); let panel = null; const abrirAv = v => { av.hidden = !v; document.body.classList.toggle('con-panel', v); bA.setAttribute('aria-expanded', v); if (v) { if (!panel) panel = window.JWSTAvanzado.crear({ S, E, M, av, exportador, dibujarPSF, ICO, cerrar: () => abrirAv(false), irA, explorar }); panel.abrir(); av.focus({ preventScroll: true }); } else { panel.cierra(); bA.focus(); } margenes(); }; bA.onclick = () => abrirAv(av.hidden);
    addEventListener('keydown', e => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.key !== 'Escape') return; if (e.ctrlKey || e.metaKey || e.altKey) return; const enL = document.activeElement === lienzo;
      if (e.key === 'Escape') { if (!av.hidden) abrirAv(false); else if (!$('#piezas').hidden) cerrarLista(); else if (E.sel) elegir(null); return; } if (!av.hidden && av.contains(document.activeElement)) return;
      if (enL && /^Arrow|^[+\-=]$/.test(e.key)) { const c = S.ctl, p = S.cam.position.clone().sub(c.target), sp = new THREE.Spherical().setFromVector3(p), k = { ArrowLeft: [-0.09, 0], ArrowRight: [0.09, 0], ArrowUp: [0, -0.07], ArrowDown: [0, 0.07] }[e.key]; if (k) { sp.theta += k[0]; sp.phi = lim(sp.phi + k[1], 0.05, 3.09); } else sp.radius = lim(sp.radius * (e.key === '-' ? 1.1 : 0.9), c.minDistance, c.maxDistance); c.dispatchEvent({ type: 'start' }); S.cam.position.copy(c.target).add(p.setFromSpherical(sp)); c.update(); S.pedir(); e.preventDefault(); return; }
      if (e.key === 'ArrowRight') saltar(1); else if (e.key === 'ArrowLeft') saltar(-1); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { alternar(); e.preventDefault(); } else if (/^[1-6]$/.test(e.key)) $('#menu').children[+e.key - 1].click();
    });
    const desdeHash = () => { const [e, n] = location.hash.slice(1).split('/'); if (e === 'explorar') { explorar(n); return true; } if (R[e]) { irA(e, lim((+n || 1) - 1, 0, R[e].paradas.length - 1), { ya: true }); return true; } return false; };
    addEventListener('hashchange', desdeHash);

    /* ---------- etiquetas sobre el modelo ---------- */
    const capa = $('#etiquetas'), pool = [], v = new THREE.Vector3();
    function etiquetar() {
      const l = S.etiquetas, w = lienzo.clientWidth, h = lienzo.clientHeight, usados = [], zona = $('#relato').hidden ? null : $('#relato').getBoundingClientRect(), vi = $('#visor').hidden ? null : $('#visor').getBoundingClientRect();
      for (let i = 0; i < Math.max(l.length, pool.length); i++) {
        if (!pool[i]) { const d = document.createElement('div'); d.className = 'etq'; capa.append(d); pool.push(d); } const d = pool[i], q = l[i]; if (!q) { d.style.opacity = 0; d._t = ''; continue; } if (d._t !== q.txt) { d._t = q.txt; d.textContent = q.txt; d._w = d.offsetWidth; }
        v.copy(typeof q.p === 'function' ? q.p() : q.p).project(S.cam); const X = (v.x + 1) / 2 * w, Y = (1 - v.y) / 2 * h, izq = X + 30 + d._w > w - 8 || (vi && X + 30 + d._w > vi.left && Y < vi.bottom && Y > vi.top), x = izq ? X - 28 - d._w : X + 28, y = Y - 10, c = [x - 4, y - 2, x + d._w + 4, y + 22];
        const mal = v.z > 1 || x < 6 || x + d._w > w - 4 || y < 44 || y > h - 80 || (zona && c[0] < zona.right && c[3] > zona.top && c[2] > zona.left && c[1] < zona.bottom) || usados.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1]);
        d.style.opacity = mal ? 0 : 1; if (!mal) { usados.push(c); d.className = izq ? 'etq izq' : 'etq'; d.style.transform = `translate(${x}px,${y}px)`; }
      }
    }

    /* ---------- bucle y calidad automática ---------- */
    const pq = new URLSearchParams(location.search).get('calidad'); S.fija = pq !== null; S.calidad(S.fija ? lim(+pq, 0, 2) : movil() ? 1 : 2); let ant = performance.now(), lento = 0, n = 0;
    function cuadro(t) {
      requestAnimationFrame(cuadro); const real = (t - ant) / 1000, dt = Math.min(0.1, real); ant = t; if (document.hidden) return; const corre = E.corre && E.exp !== 'inicio' && E.exp !== 'explorar';
      if (corre) avanzar(dt); const hubo = S.cuadro(dt, corre || ((E.exp === 'inicio' || E.exp === 'explorar') && !quieto)); if (hubo) etiquetar();
      if (hubo && !S.fija && real < 0.6) { lento += real; if (++n === 45) { if (lento / n > 0.036 && S.nivel > 0) S.calidad(S.nivel - 1); lento = n = 0; } }
    }
    new ResizeObserver(() => margenes()).observe(lienzo); document.body.dataset.exp = 'inicio'; margenes(); aviso.textContent = ''; document.body.classList.remove('cargando');
    if (!desdeHash()) { menu(); S.ir({ t: [0, -1.8, -0.4], r: 8.6, ra: 8.8, az: 62, el: 15 }, 0, true); S.ir({ t: [0, -1.8, -0.4], r: 7.6, ra: 8.2, az: 30, el: 11, giro: 1.6 }, 9); }
    requestAnimationFrame(cuadro); window.__webb = { S, E, R, M, mapa, irA, explorar, vista, elegir, avanzar, abrirAv, margenes };
  };
})();
