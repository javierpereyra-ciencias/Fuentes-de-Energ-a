/* Fichas de las 92 piezas. n: nombre · f: explicación · d: datos · tipo: V medidas publicadas, A forma aproximada
   sub: sistema al que pertenece · ex: hacia dónde se mueve (en metros) en la vista explosionada */
(function (raiz) {
  'use strict';
  const SUB = { optica: 'Espejos', ciencia: 'Instrumentos científicos', estructura: 'Estructura', escudo: 'Escudo térmico', crio: 'Refrigeración de MIRI', servicio: 'Plataforma de servicio' };
  const lado = id => /_der/.test(id) ? 'derecho' : 'izquierdo', sg = id => /_der/.test(id) ? 1 : -1;
  const FIJAS = {
    plataforma: { n: 'Plataforma de servicio', sub: 'servicio', tipo: 'A', ex: [0, -6.4, 0], f: 'La sala de máquinas del Webb: computadora, baterías, comunicaciones, ruedas para girar y propulsores. Trabaja a temperatura ambiente, siempre del lado del Sol.', d: [['Temperatura', '≈ 300 K (27 °C)']] },
    torre_inferior: { n: 'Torre desplegable, tramo fijo', sub: 'estructura', tipo: 'A', ex: [0, -5.6, 0], f: 'Base del mástil que separa la parte caliente de la fría. El tramo móvil sale desde adentro de este.', d: [['Recorrido', '≈ 1,2 m']] },
    torre_superior: { n: 'Torre desplegable, tramo móvil', sub: 'estructura', tipo: 'A', ex: [0, -0.9, 0], f: 'Sube al telescopio más de un metro. Así deja lugar para que se abran las cinco capas del escudo y el calor no trepe por la estructura.', d: [['Recorrido', '≈ 1,2 m']] },
    antena: { n: 'Antena de alta ganancia', sub: 'servicio', tipo: 'A', ex: [0, -7.4, 0.4], f: 'Un plato móvil que apunta a la Tierra. Por acá viajan todas las imágenes del Webb, y por acá recibe sus órdenes.', d: [['Diámetro', '0,6 m'], ['Datos', 'más de 28 GB por contacto']] },
    pallet_delantero: { n: 'Pallet delantero del escudo', sub: 'escudo', tipo: 'A', ex: [0, -5.3, 0.6], f: 'Bandeja que llevó plegada la mitad delantera del escudo. Se bajó tres días después del lanzamiento.', d: [['Despliegue', '28/12/2021']] },
    pallet_trasero: { n: 'Pallet trasero del escudo', sub: 'escudo', tipo: 'A', ex: [0, -5.3, -0.6], f: 'Bandeja que llevó plegada la mitad trasera del escudo. En su extremo va la aleta que equilibra al telescopio.', d: [['Despliegue', '28/12/2021']] },
    aleta_momento: { n: 'Aleta de equilibrio', sub: 'escudo', tipo: 'A', ex: [0, -5.3, -2], f: 'La luz del Sol empuja, muy suavemente, al escudo. Esta pequeña vela compensa ese empujón para que el Webb no se vaya girando.', d: [['Despliegue', '30/12/2021']] },
    respaldo: { n: 'Respaldo del espejo, parte central', sub: 'estructura', tipo: 'A', ex: [0, 0, -0.9], f: 'El esqueleto que sostiene doce de los dieciocho segmentos. Es de fibra de carbono y casi no cambia de forma cuando se enfría.', d: [['Material', 'compuesto de fibra de carbono']] },
    bsf: { n: 'Estructura posterior', sub: 'estructura', tipo: 'A', ex: [0, 0, -2.4], f: 'Une el espejo, los instrumentos y la torre. Es la columna vertebral del telescopio.', d: [] },
    aos: { n: 'Módulo óptico central', sub: 'optica', tipo: 'A', ex: [0, 0, 2.2], f: 'La nariz negra que asoma por el centro del espejo. Adentro están el tercer espejo y el de dirección fina; su color oscuro frena la luz que no interesa.', d: [] },
    terciario: { n: 'Espejo terciario', sub: 'optica', tipo: 'V', ex: [0, 0, 0.9], f: 'Tercer rebote de la luz. Corrige las deformaciones de los dos primeros espejos, para que la imagen salga nítida también lejos del centro.', d: [['Tamaño', '0,73 × 0,52 m'], ['Forma', 'cóncavo']] },
    direccion_fina: { n: 'Espejo de dirección fina', sub: 'optica', tipo: 'V', ex: [0, 0, 4], f: 'Un espejo plano que se inclina apenas, muchas veces por segundo, para que la imagen no tiemble. Es el estabilizador de imagen del Webb.', d: [['Forma', 'plano'], ['Movimiento', 'inclinaciones diminutas y constantes']] },
    secundario: { n: 'Espejo secundario', sub: 'optica', tipo: 'V', ex: [0, 0, 3.2], f: 'Recibe la luz que junta el espejo grande y la devuelve hacia el centro. Es convexo, como el dorso de una cuchara.', d: [['Diámetro', '0,74 m'], ['Distancia al primario', '7,2 m']] },
    soporte_secundario: { n: 'Soporte del secundario', sub: 'estructura', tipo: 'V', ex: [0, 0, 1.9], f: 'Dos de las tres patas que sostienen el espejo secundario a siete metros de distancia. Viajaron plegadas.', d: [['Largo de cada pata', '≈ 7,6 m']] },
    tirante_base: { n: 'Pata superior, tramo de la base', sub: 'estructura', tipo: 'A', ex: [0, 0.6, 1.5], f: 'La tercera pata del secundario se dobla por la mitad, como un brazo. Este es el tramo unido al espejo grande.', d: [] },
    tirante_punta: { n: 'Pata superior, tramo de la punta', sub: 'estructura', tipo: 'A', ex: [0, 0.6, 1.9], f: 'El antebrazo de la pata superior. Cuando se endereza y traba, el secundario queda en su lugar con precisión de milímetros.', d: [] },
    faldon_sup: { n: 'Faldón negro superior', sub: 'estructura', tipo: 'A', ex: [0, 1.6, 0.5], f: 'Marco negro que rodea al espejo. Tapa la luz que vendría de costado o desde atrás.', d: [] },
    faldon_inf: { n: 'Faldón negro inferior', sub: 'estructura', tipo: 'A', ex: [0, -0.9, 0.5], f: 'Marco negro que rodea al espejo. Tapa la luz que vendría de costado o desde atrás.', d: [] },
    isim_bastidor: { n: 'Jaula de los instrumentos', sub: 'estructura', tipo: 'A', ex: [0, 0, -4.4], f: 'Sostiene los cuatro instrumentos detrás del espejo y los mantiene exactamente alineados a 40 grados sobre el cero absoluto.', d: [] },
    isim_radiadores: { n: 'Radiadores de los instrumentos', sub: 'estructura', tipo: 'A', ex: [0, 3.4, -4.4], f: 'Paneles que miran al espacio profundo y le entregan el calor de los instrumentos. Enfrían sin gastar energía.', d: [['Temperatura', '≈ 40 K (−233 °C)']] },
    isim_electronica: { n: 'Electrónica de los instrumentos', sub: 'ciencia', tipo: 'A', ex: [0, -1.5, -4.8], f: 'Necesita estar tibia para funcionar, a pocos centímetros de los detectores helados. Por eso va en una caja aislada que manda su calor hacia afuera.', d: [] },
    radiador_adir: { n: 'Radiador trasero desplegable', sub: 'estructura', tipo: 'A', ex: [0, 0, -8.4], f: 'El último radiador de los instrumentos. Se abrió doce días después del lanzamiento.', d: [['Despliegue', '06/01/2022']] },
    nircam: { n: 'NIRCam, la cámara principal', sub: 'ciencia', tipo: 'A', ex: [0, 0.5, -6.4], f: 'Toma la mayoría de las fotos famosas del Webb en infrarrojo cercano. También se usa para alinear los dieciocho segmentos.', d: [['Luz que ve', '0,6 a 5 µm'], ['Módulos', 'dos, gemelos']] },
    nirspec: { n: 'NIRSpec, el espectrógrafo', sub: 'ciencia', tipo: 'A', ex: [1.7, 0.5, -6.4], f: 'Separa la luz en sus colores infrarrojos. Con miles de ventanitas que se abren y cierran puede estudiar muchas galaxias a la vez. Lo aportó Europa.', d: [['Luz que ve', '0,6 a 5,3 µm']] },
    miri: { n: 'MIRI, el instrumento más frío', sub: 'ciencia', tipo: 'A', ex: [-1.7, 0.5, -6.4], f: 'Ve el infrarrojo medio: polvo tibio, planetas y estrellas en formación. Para no encandilarse con su propio calor necesita estar por debajo de los 7 K.', d: [['Luz que ve', '4,9 a 28,8 µm'], ['Temperatura', 'menos de 7 K (−266 °C)']] },
    fgs_niriss: { n: 'FGS y NIRISS', sub: 'ciencia', tipo: 'A', ex: [0, -1.4, -6.4], f: 'Dos instrumentos en uno, aportados por Canadá. FGS sigue una estrella guía para que el telescopio no se mueva; NIRISS estudia atmósferas de planetas lejanos.', d: [['Luz que ve', '0,6 a 5 µm']] },
    crio_compresor: { n: 'Compresor del refrigerador', sub: 'crio', tipo: 'A', ex: [-2.6, -6.4, 0], f: 'La "heladera" de MIRI. Comprime y enfría helio del lado caliente, lejos de los instrumentos, para que su calor y su vibración no molesten.', d: [['Primera etapa', '≈ 18 K (−255 °C)']] },
    crio_cabezal: { n: 'Cabezal frío de MIRI', sub: 'crio', tipo: 'A', ex: [-2.8, -1.4, -5], f: 'Acá el helio se expande de golpe y se enfría, como el gas de un aerosol. Es el punto más frío del telescopio.', d: [['Temperatura', '≈ 6 K (−267 °C)']] },
    crio_linea_alta: { n: 'Cañería de helio, tramo frío', sub: 'crio', tipo: 'A', ex: [-2.6, -1.8, -2], f: 'Lleva el helio frío hasta MIRI por detrás del espejo. El recorrido dibujado es ilustrativo.', d: [] },
    crio_linea_baja: { n: 'Cañería de helio, tramo tibio', sub: 'crio', tipo: 'A', ex: [-2.2, -5.4, 0], f: 'Sale del compresor y sube por la torre, atravesando el escudo térmico. El recorrido dibujado es ilustrativo.', d: [] }
  };
  const CAPA = ['La más caliente: recibe el Sol de lleno. Refleja casi la mitad de esa energía e irradia el resto otra vez hacia afuera.', 'Recibe apenas el calor que se escapa de la primera. Junto con ella lleva una cubierta de silicio que le da el tono violáceo.', 'La del medio. El calor atrapado entre capas rebota hasta salir por los costados abiertos.', 'Ya está a oscuras y muy fría. Entre capa y capa hay vacío, que no conduce el calor.', 'La más fría: es la única que el telescopio "ve". Detrás de ella hay temperatura de espacio profundo.'];

  function ficha(id, c) {
    if (FIJAS[id]) return Object.assign({ id }, FIJAS[id]);
    let m;
    if ((m = id.match(/^(segmento|actuadores)_(\w\d)$/))) {
      const S = raiz.JWSTFisica.PUPILA.segmentos; let k = 0, d = 1e9; S.forEach((s, i) => { const q = Math.hypot(s.c[0] - c.x, s.c[1] - c.y); if (q < d) { d = q; k = i; } });
      const s = S[k], ala = Math.abs(s.c[0]) > 2, x = s.c[0], y = s.c[1];
      if (m[1] === 'segmento') return { n: 'Espejo primario, segmento ' + s.n, sub: 'optica', tipo: 'V', seg: k, ex: [x * 0.55, y * 0.55, 2.4], f: 'Uno de los dieciocho hexágonos que trabajan como un solo espejo gigante. Es de berilio, muy liviano, con una capa finísima de oro que refleja el infrarrojo.' + (ala ? ' Viajó plegado hacia atrás, en un ala.' : ''), d: [['Ancho', '1,32 m'], ['Masa del espejo', '≈ 20 kg'], ['Lugar', ala ? 'ala plegable' : 'sector central']] };
      return { n: 'Actuadores del segmento ' + s.n, sub: 'optica', tipo: 'A', seg: k, ex: [x * 0.5, y * 0.5, 0.9], f: 'Siete motores diminutos detrás del espejo: seis lo mueven y lo inclinan, y el séptimo ajusta su curvatura. Avanzan de a millonésimas de milímetro.', d: [['Paso más fino', '≈ 8 nanómetros'], ['Total en el primario', '126 motores']] };
    }
    if ((m = id.match(/^capa_(\d)$/))) { const i = +m[1] - 1; return { n: 'Escudo térmico, capa ' + m[1], sub: 'escudo', tipo: 'V', capa: i, ex: [0, -4.9 + 0.75 * i, 0], f: CAPA[i], d: [['Espesor', i ? '0,025 mm' : '0,05 mm'], ['Material', 'Kapton con aluminio'], ['Tamaño del escudo', '21 × 14 m']] }; }
    if ((m = id.match(/^solar_(\d)$/))) return { n: 'Panel solar, paño ' + m[1] + ' de 5', sub: 'servicio', tipo: 'A', ex: [0, -6.6, -1.2], f: 'Parte del ala que convierte luz en electricidad. Fue lo primero que se abrió, media hora después del despegue: sin ella, las baterías duraban pocas horas.', d: [['Potencia total', '≈ 2 kW, como una pava eléctrica']] };
    if ((m = id.match(/^botalon_..._(\d)$/))) return { n: 'Mástil ' + lado(id) + ', tramo ' + (+m[1] + 1) + ' de 5', sub: 'escudo', tipo: 'A', ex: [sg(id) * (0.8 + 0.5 * m[1]), -5.6, 0], f: 'Tubo telescópico, como el de una caña de pescar. Al estirarse llevó las cinco láminas del escudo hacia el costado.', d: [['Despliegue', '31/12/2021']] };
    if (/^poste_/.test(id)) return { n: 'Poste tensor ' + lado(id), sub: 'escudo', tipo: 'A', ex: [sg(id) * 3.4, -5.4, 0], f: 'En la punta de cada mástil, sus poleas y cables tiran de las cinco láminas para dejarlas tirantes y separadas.', d: [['Tensado', '3 y 4/1/2022']] };
    if (/^ala_/.test(id)) return { n: 'Ala ' + (sg(id) > 0 ? 'derecha' : 'izquierda') + ' del espejo', sub: 'estructura', tipo: 'A', ex: [sg(id) * 1.1, 0, -0.9], f: 'Sostiene tres segmentos. Viajó doblada hacia atrás, porque el espejo entero no entraba en el cohete.', d: [['Despliegue', sg(id) > 0 ? '07/01/2022' : '08/01/2022']] };
    if (/^faldon_/.test(id)) return { n: 'Faldón negro ' + lado(id), sub: 'estructura', tipo: 'A', ex: [sg(id) * 1.9, 0, 0.5], f: 'Marco negro que rodea al espejo. Tapa la luz que vendría de costado o desde atrás.', d: [] };
    return { n: id, sub: 'estructura', tipo: 'A', ex: [0, 0, 0], f: '', d: [] };
  }

  /* Etapas del despliegue: nombre, fecha, texto, juntas que se mueven, día de vuelo, encuadre [centro, radio, azimut, elevación] */
  const ETAPAS = [
    ['Plegado en el cohete', '25 de diciembre de 2021', 'El Webb es más grande que el cohete que lo llevó. Viajó doblado como un origami, y tuvo que abrirse solo, sin nadie cerca para ayudarlo.', [], 'Día 0', [[0, -1.4, 0.6], 7.2, 38, 10]],
    ['Se abre el panel solar', '25 de diciembre de 2021', 'Media hora después del despegue: sin luz solar, las baterías se agotarían en pocas horas.', ['solar'], '30 minutos', [[0, -4.6, -3.6], 6.6, 128, 4]],
    ['Sale la antena', '26 de diciembre de 2021', 'El plato se libera y apunta a la Tierra. Desde ahora el telescopio puede contar cómo está.', ['antena'], 'Día 1', [[0, -6.3, -2.4], 2.4, 140, -14]],
    ['Baja el pallet delantero', '28 de diciembre de 2021', 'Una bandeja lleva plegada, adentro, la mitad delantera del escudo térmico.', ['proa'], 'Día 3', [[0, -2.6, 2.6], 9, 52, 12]],
    ['Baja el pallet trasero', '28 de diciembre de 2021', 'La otra mitad del escudo. El Webb deja de parecer un paquete.', ['popa'], 'Día 3', [[0, -2.8, -2.4], 11, 118, 12]],
    ['Sube la torre', '29 de diciembre de 2021', 'El telescopio se eleva más de un metro y se aleja de la parte caliente. Así deja lugar para el escudo.', ['torre'], 'Día 4', [[0, -2.8, -0.8], 6.4, 78, 4]],
    ['Se abre la aleta', '30 de diciembre de 2021', 'Una pequeña vela en la punta compensa el empujón de la luz del Sol.', ['aleta'], 'Día 5', [[0, -3, -11.6], 4.2, 118, 16]],
    ['Se estiran los mástiles', '31 de diciembre de 2021', 'Dos tubos telescópicos llevan hacia los costados cinco láminas más finas que un cabello.', ['cubiertas', 'mastilP', 'mastilS'], 'Día 6', [[0, -4.2, -1], 11.5, 36, 26]],
    ['Se tensan las capas 1, 2 y 3', '3 de enero de 2022', 'Motores y cables tiran de las puntas. Primero, las capas que miran al Sol.', ['t1', 't2', 't3'], 'Día 9', [[0, -4.2, -1], 10.5, 72, 5]],
    ['Se tensan las capas 4 y 5', '4 de enero de 2022', 'Quedan cinco láminas tirantes y separadas. Ya existen un lado caliente y un lado frío.', ['t4', 't5'], 'Día 10', [[0, -3.8, -1], 10.5, 64, 9]],
    ['Se despliega el secundario', '5 de enero de 2022', 'Tres patas de más de siete metros llevan el espejo secundario a su lugar, con precisión de milímetros.', ['smss'], 'Día 11', [[0, 0.6, 3.4], 6.8, 68, 10]],
    ['Se abre el radiador trasero', '6 de enero de 2022', 'Los instrumentos ya pueden entregar su calor al espacio profundo.', ['adir'], 'Día 12', [[0, 0, -2.2], 3.6, 138, 12]],
    ['Gira el ala derecha', '7 de enero de 2022', 'Tres segmentos dorados giran hasta su sitio.', ['alaP'], 'Día 13', [[0.6, 0, 0], 4.6, 36, 10]],
    ['Gira el ala izquierda', '8 de enero de 2022', 'Los últimos tres. El espejo de seis metros y medio está completo.', ['alaS'], 'Día 14', [[-0.4, 0, 0], 4.6, -30, 10]],
    ['Listo para observar', 'enero de 2022', 'Dos semanas, cientos de pasos y todo salió bien. Ahora falta enfriarse, alinear los espejos y llegar a su órbita.', [], 'Final', [[0, -2.2, -0.8], 11.5, 34, 16]]
  ];
  raiz.JWSTTextos = { SUB, ficha, ETAPAS };
})(typeof self !== 'undefined' ? self : this);
