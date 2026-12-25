# JWST — 3D Engineering Lab

Laboratorio virtual del telescopio espacial James Webb para la escuela secundaria y los primeros años de la universidad. Se abre con doble clic en `jwst-lab.html` (necesita internet para three.js y las tipografías; no hay nada que instalar).

## Archivos

| Archivo | Qué es |
|---|---|
| `jwst-lab.html`, `jwst-lab.css`, `js/app.js` | Página e interfaz: siete laboratorios |
| `js/fisica.js` | **Módulo matemático reutilizable**, sin dependencias. En el navegador es `JWSTFisica`; en Node, `require('./js/fisica.js')` |
| `js/modelo.js` | Modelo paramétrico: `JWSTModelo.construir(THREE)`. Las medidas editables están en `P` |
| `python/jwst_fisica.py` | Las mismas simulaciones escritas aparte en Python (sólo numpy) |
| `python/exportar_js.js`, `python/resultados_js.json` | Resultados de JavaScript con los que se compara Python |

Son scripts clásicos y no módulos ES a propósito: los navegadores bloquean los `import` locales cuando la página se abre como archivo.

Para repetir la comprobación cruzada:

```bash
node python/exportar_js.js
```

```bash
python3 python/jwst_fisica.py
```

Python termina con error si alguna magnitud difiere más de 0,1 %. La mayor diferencia actual es 1,3 × 10⁻⁶.

## Qué significa cada etiqueta

- **GEOMETRÍA VERIFICADA**: medidas publicadas.
- **SIMULACIÓN CALCULADA**: resultado de resolver ecuaciones con hipótesis declaradas.
- **APROXIMACIÓN**: proporción estimada sobre fotos y diagramas, o pieza simplificada.
- **ILUSTRACIÓN**: recurso visual (estrellas, tamaños exagerados, colores).

En la ficha de cada pieza, un punto de color marca dato por dato si está verificado, aproximado o simplificado.

## Modelo contra telescopio real

| Magnitud | Modelo | Referencia | Diferencia |
|---|---|---|---|
| Segmentos / capas del escudo | 18 / 5 | 18 / 5 | 0 |
| Diámetro circunscripto | 6,603 m | 6,603 m (STPSF) | 0 % |
| Ancho útil de un segmento | 1,309 m | 1,32 m (NASA) | −0,8 % |
| Área colectora libre | 25,76 m² | 25,44 m² (medida) | +1,3 % |
| Brazos del secundario | 7,63 m | ≈ 7,6 m (NASA) | +0,4 % |
| Escudo | 21,197 × 14,162 m | igual (NASA) | 0 %: es dato de entrada |
| Focal efectiva trazada | 132,8 m | 131,4 m | +1,1 % |
| Ancho de imagen (FWHM) en F200W | 0,067″ | 0,064″ simulado, 0,066″ medido (STScI) | +4,3 % / +1,2 % |
| Capa 1 | 349 K | 358 K (NASA) | −2,6 % |
| **Capa 5** | **58 K** | **≈ 40 K (NASA)** | **+45 %: no lo reproduce** |
| Tierra – L2 | 1,508 M km | 1,5 M km | +0,5 % |
| Período | 180,0 días | ≈ 6 meses | −1,4 % |
| Amplitudes Y / Z | 760 / 388 mil km | límites: 832 / 520 mil km (STScI) | dentro del rango |

La página recalcula esta tabla cada vez que se abre la pestaña Validación. La capa 5 llega a 40 K sólo si se **ajusta** el escape lateral a 62,6 %; eso es calibrar, no predecir.

## Métodos

**Óptica.** Intersección exacta de cada rayo con las cónicas del primario, secundario y terciario y el espejo plano de dirección fina; reflexión d′ = d − 2(d·n)n. Los cinco campos de los instrumentos llegan sin rayos perdidos. El plano de mejor foco se busca minimizando la mancha.

**Difracción.** Pupila con los vértices reales de los 18 segmentos y de los soportes, muestreada en 256², rellenada a 1024² y transformada con una FFT radix 2. Control: abertura circular de 6,5 m, FWHM 0,0642″ contra 1,029 λ/D = 0,0650″.

**Alineación.** Diferencia de camino = 2 × desplazamiento de la superficie. Control: un segmento con 250 nm de pistón da Strehl 0,90, igual que la fórmula analítica.

**Térmica.** Balance estacionario de cinco láminas grises con P = εσAT⁴, resuelto por Newton; cierra con error relativo de 10⁻¹⁴.

**Órbita.** Problema restringido circular de tres cuerpos en el marco rotante (μ = 3,040423 × 10⁻⁶, Tierra + Luna). Runge–Kutta 4 y corrección diferencial del cruce perpendicular de y = 0. Condiciones iniciales por defecto, adimensionales: x = 1,0079624954; z = 0,002; v_y = 0,0112841178; el resto cero. La constante de Jacobi deriva 1,3 × 10⁻¹⁵ por período. Son condiciones **calculadas para esta simulación**, no la efeméride del Webb.

**Despliegue.** 57 posiciones revisadas, arista contra triángulo, entre conjuntos rígidos: ninguna interferencia. Quedan fuera membranas, cables, separadores, cañerías flexibles y los pares unidos por bisagras o encastres.

## Limitaciones

- La plataforma, el ISIM, la torre, los pallets, la antena y el panel solar tienen formas y dimensiones estimadas. Los instrumentos son volúmenes, sin óptica interna.
- Plegado, el modelo tiene unos 5,4 m de profundidad: es más voluminoso que el real y no sirve para estudiar cómo entraba en el cohete.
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
