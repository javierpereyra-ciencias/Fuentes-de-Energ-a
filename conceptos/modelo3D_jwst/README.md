# El telescopio James Webb, recorrido en 3D

Experiencia visual para estudiantes de secundaria: se recorre el telescopio, se sigue la luz por sus espejos, se ve trabajar el escudo térmico, el despliegue y la órbita. No hay nada que instalar: se abre con doble clic en `jwst-lab.html` o desde cualquier servidor web.

## Para integrarlo en otra página

- **Qué copiar:** toda esta carpeta salvo `python/` y `herramientas/`, que no se usan en pantalla. Las rutas son relativas.
- **Entrada:** `jwst-lab.html`. Directo al recorrido: `jwst-lab.html#recorrido`. A una parada: `#recorrido/7`.
- **Otras entradas:** `#explorar`, `#luz`, `#calor`, `#despliegue`, `#espacio`. A una pieza: `#explorar/nirspec`.
- **Botón "Volver":** el enlace `class="volver"` de `jwst-lab.html` apunta a `../energia-espacial.html`. El favicon usa `../../assets/favicon.svg`.
- **Dependencias externas:** three.js 0.170.0 (cdn.jsdelivr.net) y las tipografías Inter y Playfair Display (Google Fonts). Sin tipografías funciona igual.
- **Colores:** variables al comienzo de `jwst-lab.css` (`--acento`, `--acento2`, `--fondo`, `--tx`). Los materiales del telescopio están en `PBR`, en `js/escena.js`.
- **Textos y paradas:** `js/recorridos.js` (recorridos) y `js/textos.js` (piezas y etapas del despliegue).
- **Celulares y PC modestas:** baja solo la resolución y las sombras si la imagen va lenta. Se puede fijar con `?calidad=0`, `1` o `2`.
- Necesita un navegador de 2023 o posterior (WebGL 2 y `DecompressionStream`).

**Controles:** arrastrar o tocar para mirar libremente (la animación sigue), flechas para cambiar de parada, espacio para pausar, `1` a `6` para cambiar de experiencia. Con el modelo enfocado, las flechas giran y `+`/`−` acercan. Si el sistema pide menos movimiento, no hay vuelos de cámara y cada parada abre quieta.

## Archivos

| Archivo | Qué es |
|---|---|
| `js/piezas.js` | Las 92 piezas del modelo CAD, comprimidas (generado) |
| `js/modelo.js` | Arma las piezas, bisagras, despliegue, membranas y vista explosionada |
| `js/escena.js` | Luces, materiales, cámara, haz de luz y partículas |
| `js/recorridos.js` | Las paradas de cada recorrido |
| `js/mapa.js` | Sol, Tierra, L2 y órbita |
| `js/app.js`, `js/avanzado.js` | Interfaz y panel opcional "Datos y parámetros" |
| `js/fisica.js` | **Módulo matemático reutilizable**, sin dependencias. En Node: `require('./js/fisica.js')` |
| `herramientas/convertir_piezas.js` | Convierte la exportación del CAD en `js/piezas.js` |
| `python/` | Las mismas simulaciones escritas aparte en Python, para comprobar |

Son scripts clásicos y no módulos ES a propósito: los navegadores bloquean los `import` locales cuando la página se abre como archivo.

Para repetir la comprobación cruzada:

```bash
node python/exportar_js.js
```

```bash
python3 python/jwst_fisica.py
```

Python termina con error si alguna magnitud difiere más de 0,1 %. La mayor diferencia actual es 1,3 × 10⁻⁶.

## Qué está calculado y qué está ilustrado

| Etiqueta | Dónde |
|---|---|
| **Geometría verificada** | Segmentos, soportes, posiciones y curvatura de los espejos, tamaño del escudo |
| **Simulación calculada** | Haz de luz desde la entrada hasta el plano focal, imágenes de la estrella (difracción), temperatura de las capas, órbita de halo y desvío sin correcciones |
| **Aproximación** | Forma de la plataforma, torre, panel solar, antena y entrañas de los instrumentos; bisagras y ángulos del despliegue; movimientos exagerados |
| **Ilustración** | Color del haz (el infrarrojo no se ve), camino dentro de los instrumentos, espectro de ejemplo, tamaños de Sol, Tierra y Webb en el mapa, estrellas |

La geometría sale del modelo CAD de 92 cuerpos. Sólo dos formas son paramétricas: los paquetes del escudo plegado, que se ven antes de extenderlo. Las cinco membranas son las del CAD, deformadas durante el despliegue con una regla geométrica.

**Temperaturas del recorrido.** Se ajustan dos parámetros (absorción solar y escape lateral) para que las capas 1 y 5 den las temperaturas publicadas, 358 K y 40 K. Las tres del medio salen del cálculo. Sin ajustar, el modelo da 349 K y 58 K: así aparece en la tabla.

## Modelo contra telescopio real

| Magnitud | Modelo | Referencia | Diferencia |
|---|---|---|---|
| Segmentos / capas del escudo | 18 / 5 | 18 / 5 | 0 |
| Diámetro circunscripto | 6,603 m | 6,603 m (STPSF) | 0 % |
| Ancho útil de un segmento | 1,309 m | 1,32 m (NASA) | −0,8 % |
| Área colectora libre | 25,76 m² | 25,44 m² (medida) | +1,3 % |
| Brazos del secundario | 7,58 m | ≈ 7,6 m (NASA) | −0,2 % |
| Escudo | 20,98 × 14,16 m | 21,197 × 14,162 m (NASA) | −1,0 % / 0 % |
| Focal efectiva trazada | 132,8 m | 131,4 m | +1,1 % |
| Ancho de imagen (FWHM) en F200W | 0,067″ | 0,064″ simulado, 0,066″ medido (STScI) | +4,3 % / +1,2 % |
| Capa 1, sin ajustar | 349 K | 358 K (NASA) | −2,6 % |
| **Capa 5, sin ajustar** | **58 K** | **≈ 40 K (NASA)** | **+45 %: no lo reproduce** |
| Tierra – L2 | 1,508 M km | 1,5 M km | +0,5 % |
| Período | 180,0 días | ≈ 6 meses | −1,4 % |

## Métodos

**Óptica.** Intersección exacta de cada rayo con las cónicas del primario, secundario y terciario y el espejo plano de dirección fina; reflexión d′ = d − 2(d·n)n. Los cinco campos de los instrumentos llegan sin rayos perdidos. El plano de mejor foco se busca minimizando la mancha.

**Difracción.** Pupila con los vértices reales de los 18 segmentos y de los soportes, muestreada en 256², rellenada a 1024² y transformada con una FFT radix 2. Control: abertura circular de 6,5 m, FWHM 0,0642″ contra 1,029 λ/D = 0,0650″.

**Alineación.** Diferencia de camino = 2 × desplazamiento de la superficie. Control: un segmento con 250 nm de pistón da Strehl 0,90, igual que la fórmula analítica.

**Térmica.** Balance estacionario de cinco láminas grises con P = εσAT⁴, resuelto por Newton; cierra con error relativo de 10⁻¹⁴.

**Órbita.** Problema restringido circular de tres cuerpos en el marco rotante (μ = 3,040423 × 10⁻⁶, Tierra + Luna). Runge–Kutta 4 y corrección diferencial del cruce perpendicular de y = 0. Condiciones iniciales por defecto, adimensionales: x = 1,0079624954; z = 0,002; v_y = 0,0112841178; el resto cero. La constante de Jacobi deriva 1,3 × 10⁻¹⁵ por período. Son condiciones **calculadas para esta simulación**, no la efeméride del Webb.

**Despliegue.** 44 posiciones revisadas, arista contra triángulo, entre conjuntos rígidos: ninguna interferencia. Quedan fuera las membranas, sus paquetes y los pares unidos por bisagras. La antena plegada se guarda a 40° y no a 78° como en el CAD, porque rozaba el panel solar.

## Limitaciones

- La plataforma, el ISIM, la torre, los pallets, la antena y el panel solar tienen formas y dimensiones estimadas. El trazado de rayos termina en el plano focal: lo que se ve dentro de los instrumentos es ilustrativo.
- Plegado, el modelo es más voluminoso que el real: no sirve para estudiar cómo entraba en el cohete.
- Las bisagras y los ángulos del despliegue son una reconstrucción; el orden y las fechas son los del vuelo.
- La focal difiere 1,1 % porque la prescripción publicada está redondeada.
- Difracción monocromática, sin error de pulido, vibración ni efectos del detector.
- Térmica de una dimensión y con propiedades constantes. La emisividad del aluminio (0,04) y el escape lateral (50 %) son **valores didácticos sin fuente**.
- Órbita sin excentricidad, Luna separada ni presión de radiación. El Webb real sigue una cuasi-halo que no se cierra.

## Fuentes y cómo se consultaron

**Leídas directamente:**

- [STPSF, `constants.py`](https://raw.githubusercontent.com/spacetelescope/stpsf/develop/stpsf/constants.py) (STScI): vértices y centros de segmentos, contorno de los soportes, diámetros.
- [pysiaf 0.30.0](https://pypi.org/project/pysiaf/) (STScI): coordenadas V2/V3 de los instrumentos.

**Consultadas por extractos de un buscador**, porque la red del entorno de trabajo no permitía abrir las páginas. Conviene cotejar estas cifras con el original antes de citarlas:

- [arXiv:2301.01779](https://arxiv.org/pdf/2301.01779): radios, cónicas y posiciones de los espejos, focal, área medida.
- [NASA, espejos](https://science.nasa.gov/mission/webb/webbs-mirrors/): 1,32 m, secundario de 0,74 m, siete actuadores, masa.
- [Warden 2006](https://www.esmats.eu/amspapers/pastpapers/pdfs/2006/warden.pdf): carrera y paso de los actuadores.
- [NASA, escudo](https://science.nasa.gov/mission/webb/webbs-sunshield) y [recubrimientos](https://science.nasa.gov/mission/webb/sunshield-membrane-coatings/); [DuPont](https://www.dupont.com/blogs/nasa-webb-telescope-keeps-cool-with-ultra-thin-kapton.html): tamaño, espesores, temperaturas.
- [arXiv:1912.06213](https://arxiv.org/pdf/1912.06213) (Origins): α = 0,47 y ε = 0,72 de la capa 1.
- [NASA, crioenfriador](https://science.nasa.gov/mission/webb/cryocooler/): etapas de ≈ 18 K y ≈ 6 K.
- [STScI, telescopio](https://jwst-docs.stsci.edu/jwst-observatory-hardware/jwst-telescope), [PSF de NIRCam](https://jwst-docs.stsci.edu/jwst-near-infrared-camera/nircam-performance/nircam-point-spread-functions) y [órbita](https://jwst-docs.stsci.edu/jwst-observatory-characteristics/jwst-orbit).
- [STScI, puesta en marcha](https://www.stsci.edu/files/live/sites/www/files/home/jwst/science-planning/user-committees/jwst-users-committee/_documents/jstuc-0222-commissioning-update-friedman.pdf): cronología. La fecha del ala de estribor (8/1/2022) viene de una fuente secundaria.
- [Agencia Espacial Canadiense](https://www.asc-csa.gc.ca/eng/satellites/jwst/about.asp): potencia del panel (2 kW).

Hay cifras que circulan contradictorias (masa por segmento, potencia total que recibe el escudo). La primera se muestra con ambas versiones; la segunda no se usa.
