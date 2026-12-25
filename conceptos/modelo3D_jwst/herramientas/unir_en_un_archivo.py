"""Arma una copia de la experiencia en un solo .html que funciona sin internet.
Uso: python3 unir_en_un_archivo.py CARPETA_DE_THREE SALIDA.html [FUENTES.css]
CARPETA_DE_THREE: el paquete npm three@0.170.0 descomprimido. FUENTES.css: opcional, con las tipografías en base64."""
import base64, pathlib, re, sys

base, three, salida = pathlib.Path(__file__).resolve().parent.parent, pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
datos = lambda p: 'data:text/javascript;base64,' + base64.b64encode(p.read_bytes()).decode()
h = (base / 'jwst-lab.html').read_text(encoding='utf-8')
fuentes = pathlib.Path(sys.argv[3]).read_text() if len(sys.argv) > 3 else ''
h = re.sub(r'<link (?:rel="preconnect"|href="https://fonts)[^>]*>\n', '', h)
h = re.sub(r'<link rel="icon"[^>]*>\n|<meta property="og:image"[^>]*>\n', '', h)
h = re.sub(r'  <a class="volver".*?</a>', '  <span style="margin-right:auto"></span>', h)
css = fuentes + (base / 'jwst-lab.css').read_text(encoding='utf-8')
h = h.replace('<link rel="stylesheet" href="jwst-lab.css">', '<style>' + css + '</style>')
h = re.sub(r'<script src="(js/[^"]+)"></script>', lambda m: '<script>' + (base / m[1]).read_text(encoding='utf-8').replace('</script', '<\\/script') + '</script>', h)
jsm = three / 'examples/jsm'
h = h.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', datos(three / 'build/three.module.min.js'))
h = h.replace('"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"', ',\n  '.join(f'"three/addons/{q}": "{datos(jsm / q)}"' for q in ('controls/OrbitControls.js', 'exporters/GLTFExporter.js', 'exporters/STLExporter.js')))
restos = re.findall(r'(?:src|href)="(?!#|data:|https://(?:github|arxiv|science|jwst))[^"]+"', re.sub(r'<script>.*?</script>', '', h, flags=re.S))
assert not restos, restos
salida.parent.mkdir(parents=True, exist_ok=True); salida.write_text(h, encoding='utf-8'); print(salida, salida.stat().st_size // 1024, 'KB')
