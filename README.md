# Apartamentos Sierra · «Laja a laja»

Propuesta de web para **Apartamentos Sierra** (Palacio de Naviego, 10 · 33818 Cangas del Narcea, Asturias): una casa de
piedra de pizarra de más de 250 años, con tejado de losa y panera propia, en la que nació su dueña, Ángela. Tres
apartamentos: La Era, El Parreiro y El Pradín. **No la han encargado.** Una sola página (`index.html`) más legales y 404.
**En local, sin publicar y sin commits.** `noindex, nofollow` en todas las páginas. Solo castellano.

> **Publicada** en https://alvarotaiagu.github.io/apartamentos-sierra-naviego-web/ (2026-12-01). Ángela la vio y echó
> de menos la foto de la casa en la primera pantalla. Desde el 2026-12-02 hay **tres versiones más con la casa de
> protagonista** en [`versiones/`](versiones/) (portadita para elegir en `versiones/index.html`): **A «Mundo»**
> (`versiones/a/`, la foto que se funde en la maqueta 3D con cámara sobre raíl), **B «La casa a esta hora»**
> (`versiones/b/`, el nombre detrás del tejado y la luz de la hora real) y **C «Cuaderno de Naviego»**
> (`versiones/c/`, editorial, los apartamentos como capítulos). Cada una tiene su README, su `construir.mjs` y su
> `verificar.mjs`, y lee los datos de `data/` de esta raíz. A y B cargan ficheros de la raíz (`../../`): para verlas
> en local se sirve **esta carpeta**, no la de la versión. Esta web (la raíz) no se ha tocado.

Encargo: `ENCARGO.md`. Datos: `ref/DATOS-SIERRA.md` → `data/sierra.json` (lo que no está ahí, en `PENDIENTES.md`).
El 3D («La vuelta por Villajur») y `data/lugar-*.json` son del agente Lugar 3D: sus notas, en [`LUGAR.md`](LUGAR.md).

## El concepto

**La casa está hecha de lajas de pizarra apiladas a hueso. La portada es ese muro, con física de verdad.**

- **El nombre, de piedra** (`scripts/lajas.py`): «SIERRA» en la forma de Anybody (ancho 100, peso 900; la letra solo da
  la silueta) rellena con **hiladas de lajas** como un muro de piedra seca: las hiladas atraviesan todas las letras a la
  misma altura, de grueso irregular, y las juntas se **cruzan** con las de la hilada de abajo, como lo haría un cantero.
  Cada laja es un polígono **convexo** generado: el trapecio de su hueco (sus extremos siguen el contorno de la letra,
  también en las patas de la R y la A), con las esquinas desconchadas y los cantos algo combados. **175 lajas** en
  12 hiladas en escritorio (una línea) y **124** en 20 hiladas en el móvil (dos líneas, «SIE / RRA», para que el nombre
  sea grande también ahí). Entre lajas se ve la hondura oscura del muro (el contorno de las letras, en `#242322`).
- **El material de pizarra es procedural** (`scripts/comun_lajas.py` = `js/muro.js`, misma receta y mismas constantes):
  las láminas de la pizarra a lo largo de la laja (bandas de tono, algunas grietas oscuras), grano estirado, vetas de
  óxido en el 42 % de las lajas, el canto iluminado de arriba a la izquierda y la sombra abajo. Colores medidos con PIL
  en sus fachadas (`python -I -X utf8 scripts/lajas.py --medir`): la pizarra de la casa es un gris neutro algo cálido
  (mediana `#6D6A65` en `entorno-sierra`, `#707469` en `at-sierra-exteriores-10`, `#6A655F` en `home-3`), con lajas
  más azuladas (`#5B646A`) y otras más cálidas (`#786E63`); el óxido, de `#6F583C` a `#8A7153` (se usa `#7E6242`). El
  navegador pinta cada laja **a la resolución de la pantalla** (tope de DPR 2): nítido a cualquier tamaño, sin bajar
  imágenes. Python pinta con la misma receta la **imagen fija del muro asentado** (`img/muro/`, WebP con alfa y PNG de
  reserva): es el h1, el respaldo sin JS, sin lienzo o con movimiento reducido, y la del pie. Comprobado: los mismos
  píxeles salen iguales en los dos (±1 de redondeo).
- **Entrada** (`js/muro.js`): el muro se levanta **hilada a hilada de abajo arriba** (la línea de abajo primero en el
  móvil); cada laja cae desde media letra con gravedad y se asienta con un rebote y un pequeño balanceo. **2,09 s**
  medidos. Con movimiento reducido, sale ya montado y quieto (la imagen, sin lienzo).
- **Gesto** (ratón, dedo y teclado): el puntero **empuja**; un **toque golpea** en ese punto; arrastrar en horizontal
  empuja (`touch-action: pan-y`: en vertical, la página baja). Las lajas están quietas, trabadas, hasta que algo las
  toca; la que se suelta cae y, si a alguna de encima le queda menos de un cuarto de apoyo, se asienta hacia abajo (dos
  hiladas como mucho: el resto aguanta trabado). Si se deja de tocar **3 s**, el muro **se recoloca solo**: cada laja
  vuelve a su sitio con un muelle, en arco, **de abajo arriba**. Con teclado, «Empujar el muro» y «Recolocar» (visibles
  y discretos, abajo a la derecha). **Motor: Matter.js 0.20.0** en `vendor/` (MIT, versión fija, `ref/raw/matter-LICENSE.txt`),
  que se **carga al primer gesto** (no pesa en la carga). Elegido frente a uno propio porque el apilado y los choques
  entre polígonos son justo lo que hay que tener bien y Matter lo resuelve; el resto (entrada, recolocar y derrumbe) es
  animación propia, determinista.
- **Al bajar** (con movimiento y en «Cantería»): la portada se ancla **170 svh** y las letras se desmoronan. El montón
  se calcula **una vez por tamaño de pantalla**: cada laja, en el orden en que cae, baja hasta el suelo de la pantalla,
  se apoya en lo que ya hay y **resbala hacia lo más bajo** (hasta tres lajas de lado), y así se tiende como el
  **enlosado del patio** (180 px de alto en 1280×800; 143 en 390×844). El scroll interpola entre «muro» y «montón» con
  **retraso, arco y giro por laja** (las de arriba se desprenden antes; algunas dan una vuelta entera); es una función
  pura del scroll: **determinista y reversible** (medido: a medio camino, bajando y subiendo, cada laja en el mismo
  sitio). Mientras caen, **por el hueco de las letras se ve la casa** (la foto de noche, que se aclara al irse la piedra);
  luego el hueco se abre en una franja que crece hasta **enmarcar la casa** encima del enlosado, a su tamaño real como
  mucho (1122 px en 1280×800; nunca a pantalla completa en escritorio). Al subir, el muro se vuelve a levantar. La
  física en vivo, solo con el scroll arriba (si se baja con lajas sueltas, se recolocan deprisa antes).
- **La laja, único adorno de toda la web**: la hilada corta de los separadores, las tres lajas apiladas del botón del
  menú y de la marca, el **foco del teclado con el contorno de una laja** (esquinas rotas), el **cargador para el 3D**
  (tres lajas que se apilan: `<template id="lajas-cargador">`, CSS en `base.css`), el **sello «Demostración»** del
  simulador (una laja) y la propia **hilada de distancias**. Nada más decora.
- **El objeto se completa en el pie**: las lajas otra vez formando el nombre, ya asentado (la misma imagen del muro).

Lectura de diseño (`design-taste-frontend`): web de alojamiento rural para quien decide y reserva, con lenguaje de
material real (pizarra, castaño, cal), HTML y CSS nativos con un lienzo 2D; diales 7 / 7 / 3. Un solo tema, claro: la
**cal fría** de una pared encalada (`#EDEFEB`, algo verdosa; no crema). `#lugar` (el 3D) es oscura a propósito: la
pizarra de noche. Un solo canto en toda la web: 2 px (botones, cajas, campos); fotos a 0.

### Las letras (autoalojadas en `fuentes/`, SIL OFL; `scripts/fuentes.py`)

- **Anybody** (ancho y peso variables): con el ancho 100 y el peso 900 da la **forma** del muro; más ligera (760-850,
  ancho 105-118 %), los titulares y las cifras grandes. No se parece a la sans geométrica de su logo, que no se toca.
- **Onest**: el texto y las cifras pequeñas (números tabulares).
- Las dos tienen €, ñ, tildes, ¡ ¿ y « » (lo comprueba el script). Ninguna estaba en la cartera.

### Los colores (`css/base.css`; `node scripts/paleta.mjs`: todas las parejas llegan a su mínimo, WCAG 2 y APCA)

| Uso | Color |
|---|---|
| Marca: el granate tostado de su web | **`#6D2A13`**: como texto sobre la cal, WCAG 9,1 y APCA Lc 84; como fondo de botón con `#FAF7F4`, WCAG 9,9 y Lc 93 |
| Fondo / alterno / cajas | `#EDEFEB` la cal · `#E2E6E0` · `#F7F8F5` |
| Texto / secundario | pizarra `#161B1E` · `#4A5257` |
| Pizarra (segunda voz) | `#6D6A65` (y `#5B646A`, `#3B3937`), óxido `#7E6242` |
| Verde del prado (solo acento) | `#4D6A3A`: la raya de los días libres del calendario |
| `#lugar` (oscura) | fondo `#171A1C`, texto `#ECEEEA`, el granate aclarado `#E3A68D` para enlaces, foco y botón |

Ningún texto se apaga con opacidad: se apaga con color (lo mide `verificar.mjs` en el navegador).

## Las secciones

1. **Portada «Laja a laja»**: «Apartamentos rurales · Palacio de Naviego», el muro (h1 «Apartamentos Sierra»), la línea
   del suelo, su lema literal («Una casa de cuento, en el manto verde de Palacio de Naviego») y «Ver fechas» / «Los tres
   apartamentos». Abajo a la derecha, «Empujar el muro» y «Recolocar».
2. **La casa**: la foto de noche (la que deja ver el muro; en «Cantería» con movimiento ya la ha enseñado la portada y
   aquí no se repite), las palabras de Ángela (literal de su web), la casa de labranza que convirtió en turismo rural
   (sin convertir sus «13 años» en un año), la panera sobre sus pegollos, y lo de la casa con icono y detalle: panera,
   jardín común, zona infantil, aparcamiento y lavadora común. La puerta y el jardín, en pequeño.
3. **Los tres apartamentos**: índice fijo que marca el que se ve (en el móvil, una barra fija arriba) y una ficha para
   cada uno con **tres composiciones distintas**: el nombre en grande, **de dónde viene** (la era, el pajar, la finca de
   al lado), cuatro cifras grandes (m², plazas, cama, baño; las plazas de El Pradín, «por confirmar»), su rasgo (bañera
   de patas y velux / vigas de castaño y tres avellanos / habitación aparte y vistas al valle), la **galería** (dos filas
   de fotos sin marco a la misma altura por fila; en el móvil, cada fila se desliza) con **visor que abre por nombre**, y
   «Ver fechas» (al simulador, con ese apartamento) y **«Reservar de verdad»** (su ficha en su web). Lo común, **una
   vez**, con icono y detalle.
4. **La vuelta por Villajur** (`#lugar`, oscura): la cabecera con las cifras de `data/lugar-ruta.json` (1,6 km y 107 m
   de desnivel) y el hueco del 3D. Respaldo de la Web: los hitos de Lugar con lo andado. El texto atribuye «Camino Real»
   y «Paseo de Villajur» a su web (Lugar no los encontró en OSM ni en el IGN y no los pone sobre ningún tramo).
5. **Alrededor, laja a laja** (`js/alrededor.js`): **una hilada de lajas** donde cada laja es un sitio y su **largo, los
   minutos** en coche desde la casa (OSRM), con la misma pizarra del muro. Se recorre **arrastrando**, con la **rueda**
   (después de tocarla, para no robar el scroll) y con las **flechas** (Inicio y Fin). Filtros «30 min / 1 hora / Medio
   día / Todo». La ficha: minutos, km, carreteras y **la ruta en Google Maps** desde la casa. Sin JS, una tabla.
6. **Lo que dicen**: las citas literales de su web con su firma (Pili y Sebas en grande; las otras cuatro debajo). Sin
   nota ni recuento.
7. **Ver fechas** (`js/reserva.js`): simulador marcado «Demostración: así funcionaría su motor de reservas; no envía
   nada». Los tres apartamentos, dos meses, días ocupados de ejemplo, precios de ejemplo, personas (2, 2 y hasta 3 por
   confirmar), total desglosado, el sello de laja y los supuestos dichos en la página. **«Reservar de verdad»** a su
   motor (la ficha de cada apartamento en su web; **no se llama a su API**), **WhatsApp** y **correo** con las fechas ya
   escritas, y el teléfono. Sin pedir datos.
8. **Cómo llegar**: desde Oviedo (1 h 37), León por Villablino (2 h 13) y Galicia por A Fonsagrada (1 h 43), con OSRM;
   las **coordenadas para el GPS** (las del Catastro de Lugar, con botón de copiar; las de su web caen en la casa de al
   lado), teléfono, WhatsApp, correo, Google Maps **solo al pulsar** y el cartel de la casa con nieve.

Pie: el muro asentado, dónde, reservas, «Dónde comer: el restaurante de la familia en Cangas, Casa del Río (relación por
confirmar)», créditos, legales y «Registro de turismo: por confirmar». Legales (`scripts/legales.mjs`) con el titular de
su aviso legal de 2021 marcado «por confirmar». Aviso de cookies. 404 propia («A este muro le falta una laja»).

## Fotos (regla dura del encargo; `scripts/fotos.py`)

- Solo las de su web. **Ojo**: las de nombre con tilde o eñe (todo El Pradín, los baños, la bañera, el cartel) se
  habían bajado mal (eran la página de error); se volvieron a bajar en `ref/origen/wp-rec/`.
- Fuera: las familiares con niños, `foto-parreiro`, **`foto-pradín*`** (el DATOS las daba por interiores de El Pradín
  y son una foto familiar antigua con dos personas, la de su tía y su abuela), la captura, la de Fonrín y el banco de
  imágenes. Lo comprueba `verificar.mjs`.
- **Nunca ampliadas**: a su tamaño real o menos (la mayor, la de noche, 1200 px). Nitidez medida (la imprime el
  script); las blandas (0,45-0,54: `El-parreiro-4`, `Parreiro-5` no se usa, `El-pradín-apartamentos-S`, `La-Era-2/3`,
  `El-Parreiro-3`, `El-pradín-4`) van en huecos pequeños de la galería.
- Interiores: gradación suave y común (30 % hacia el gris medio, saturación ×0,9, sombras un punto arriba, tono algo
  frío como la pizarra), solo color. Cada una con su apartamento, comprobado mirándolas (cama de 180 bajo vigas y velux
  en La Era; cabecero de forja y 135 en El Parreiro; dos camas de 90 y pared de piedra en El Pradín).
- Lo de fuera (Leitariegos, Corias, Muniellos): sin foto (autoría sin comprobar en su web).

## Datos (cómo se rehacen)

```
python -I -X utf8 scripts/fuentes.py     # fuentes/ + css/fuentes.css (+ el TTF de Anybody para dar forma al muro)
python -I -X utf8 scripts/lajas.py       # el muro: data/lajas.json, data/adornos.json, img/muro/ (unos 40 s)
python -I -X utf8 scripts/fotos.py       # img/fotos/ (WebP y JPG, nunca amplía; interiores con la gradación) + img/og.jpg
python -I -X utf8 scripts/marca.py       # favicon (tres lajas sobre el granate), iconos, manifest y .nojekyll
node scripts/iconos.mjs                  # Phosphor «light» (MIT) → partes/iconos.html
node scripts/distancias-rutas.mjs        # sitios (OSM por id) y rutas OSRM desde la casa de Lugar → data/distancias.json
node scripts/legales.mjs                 # *.src.html de las legales y el 404
node scripts/paleta.mjs                  # contraste (sale con 1 si algo no llega)
node construir.mjs                       # partes + datos → *.html; versionar.mjs pone ?v=<huella>
node verificar.mjs                       # Playwright, puerto 8981 (o PUERTO=8991 si está ocupado)
```

- **La casa**: `data/lugar-casa.json` (Lugar 3D, Catastro Q20401000PH97B): origen de las rutas, punto del mapa y
  coordenadas del GPS. El provisional (`data/casa-provisional.json`, las coordenadas de su web) ya no se usa.
- **Distancias: solo OSRM**, desde la casa (2026-12-01). Sitios comprobados en OSM por id: ermita de la Magdalena
  (`node/13421427367`, «Capilla de la Magdalena», Trasmonte de Arriba), Cangas del Narcea, Monasterio de Corias, Casa
  del Parque Natural de las Fuentes del Narcea (Corias), Centro de recepción de Muniellos (Tablizas), Puerto de
  Leitariegos, Degaña, Villablino, Oviedo y el aeropuerto; para llegar, León y A Fonsagrada (`node/828410655`). Todos
  existen: no se quitó ninguno. La Magdalena sale a 35 min y 10,1 km en coche por carreteras locales (su web habla de
  «5 km» a pie desde el pueblo).

## Módulos y contrato

| Módulo | Agente | Hueco | Ficheros |
|---|---|---|---|
| `muro` | Web | `.portada__fija[data-modulo="muro"]` (respaldo: la imagen del muro asentado y el texto) | `js/muro.js`, `vendor/matter-0.20.0.min.js`, `<script id="datos-muro">` |
| `lugar` | Lugar 3D | `#lugar [data-modulo="lugar"]` (respaldo: los hitos) | `js/lugar.js`, `css/lugar.css`, `img/lugar/`, `data/lugar*.json` |
| `alrededor` | Web | `[data-modulo="alrededor"]` (respaldo: la tabla) | `js/alrededor.js`, `<script id="datos-alrededor">` |
| `reserva` | Web | `[data-modulo="reserva"]` (respaldo: sus fichas, teléfono, WhatsApp y correo) | `js/reserva.js`, `<script id="datos-reserva">` |

`Sierra.<mod>.montar(el, { movimiento, densidad, webgl })` → `{ destruir() }`. `main.js` monta el muro al cargar y el
resto al acercarse (900 px); si un módulo falla, vuelve su respaldo (y si es el muro, se quita el anclaje de la
portada). `js/ahora.js` va el primero: `Sierra.ahora()` con `?fecha=` y `?hora=`. Eventos: `sierra:resize` (resizes de
verdad, no la barra del móvil) y `sierra:densidad`. La Web no carga Three.js. Sin GSAP ni Lenis. `Sierra.pizarra`
(`pintarLaja`, `azar`) queda a mano para quien quiera la misma piedra. El cargador de lajas para el 3D:
`document.getElementById('lajas-cargador').content.cloneNode(true)`.

## Mando de densidades (solo con `?revision`)

`index.html?revision` enseña «Versión: **Cantería** / **Sobria**» abajo a la izquierda (se aparta mientras está el aviso
de cookies). Sin `?revision` no existe.

- **Cantería** (cargada): el derrumbe de la portada al bajar (anclada 170 svh) y las hiladas de los separadores.
- **Sobria**: la portada de una pantalla (el muro, el gesto y la entrada siguen; sin derrumbe), la casa de noche en su
  sección y sin hiladas de adorno; y **añade** dos tablas: «Los tres, de un vistazo» y la de distancias bajo la hilada.

### Receta de borrado (antes de enseñársela al cliente como web suya)

1. `partes/cabeza.html`: borrar desde `// MANDO DE MAQUETA` hasta `// fin del MANDO DE MAQUETA`.
2. `partes/pie.html`: borrar desde `<!-- MANDO DE MAQUETA` hasta `<!-- fin del MANDO DE MAQUETA -->`.
3. `js/main.js`: borrar el bloque `/* ============ 11. MANDO DE MAQUETA` … `/* fin del MANDO DE MAQUETA */`.
4. `css/estilos.css`: borrar desde `/* ============ MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */`.
5. `node construir.mjs && node verificar.mjs` (el bloque 1 comprueba esta receta sobre copias en memoria).

## Nivel (§5 bis) y «no repetir» (§3 bis)

- **Fórmula rota**: sin cortina, sin pila sticky, sin marquesina, sin cursor propio, sin letra a letra, sin botones
  magnéticos, sin GSAP ni Lenis. **Pieza propia**: el nombre hecho de lajas con física (ninguna web de la cartera lleva
  física), con su derrumbe al bajar que deja ver la casa; y la hilada de distancias, con la misma piedra.
- **Gesto táctil del hero**: el toque golpea y el arrastre horizontal empuja (probado con toques reales por CDP).
- **El objeto se completa en el pie**: el muro asentado.
- **Foco con forma propia**: el contorno de una laja, con las esquinas rotas, en el granate (en lo oscuro, el granate
  aclarado; lo lee de `--foco`).
- **Menú §5 bis: inactividad.** Tras 18 s quieto con la portada a la vista, una laja de arriba se asienta con un pequeño
  balanceo, como si crujiera. Sin `localStorage`.

`node ../plantillas-negocios-web/scripts/repeticion.mjs ../apartamentos-sierra-naviego-web` (2026-12-01): en las últimas
diez webs no domina ninguna pieza; «apartamentos-sierra-naviego-web usa: ninguna del kit (crema + acento chillón: fondo
#EDEFEB)» → **Repite 0 de las dominantes (tope 2)**. El fondo es la cal fría, no crema.

No se repite lo de las vecinas: nada de luz rasante (Valles del Narcea), ni regla de km ni 3D a Muniellos (Camín), ni
rueda-dial, horizonte-brújula o curvas de nivel.

## Rendimiento

Medido el 2026-12-01 en `verificar.mjs` (bloque 11: 412×915, escala 1, CPU ×4, 4G lenta 1,6 Mb/s y 150 ms, con
movimiento): **LCP 2,23 s, y es el lema** (`P.portada__lema`), **no el lienzo**; con movimiento reducido o sin JS, el LCP
es la imagen del muro. CLS 0. Tareas largas al cargar: una de 147 ms (arranque) y una tanda de 50-70 ms durante la
entrada: son los fotogramas en los que se **pintan las lajas** (cada una, la primera vez que aparece; el muro se levanta
de abajo arriba y el trabajo se reparte). «Empujar el muro» con la CPU ×4: 19 ms hasta el siguiente fotograma (carga
Matter.js la primera vez).
- **Lienzo 2D**: tope de DPR 2; lajas pintadas una vez por escala (sprites con su sombra difuminada, hecha una vez);
  solo se repinta cuando algo cambia (entrada, gesto, vuelta, scroll del derrumbe, el balanceo); la física solo corre
  con lajas despiertas (las quietas duermen; las del muro son estáticas hasta que algo las toca); pausa fuera de
  pantalla (IntersectionObserver) y con la pestaña oculta. **Calidad automática**: si la media de 40 fotogramas pasa de
  26 ms (sin contar los fotogramas en que se pintan lajas nuevas), baja la densidad de píxeles a 1,25 y, si sigue
  lento, quita las sombras. En la prueba estrangulada no hizo falta bajar.
- **No medido**: un móvil real de gama media (solo emulado), ni Safari/iOS (`ctx.filter` para la sombra difuminada no
  existe en Safari antiguos: sale una sombra dura, más tenue).

## Verificación

`node verificar.mjs` (2026-12-01, puerto 8981, una sola pasada final): **191 bien, 0 mal**. Doce bloques: archivos,
datos, fotos, el muro (número de lajas, convexas, alargadas, en hiladas, la misma receta en Python y JS), textos y
contrato y la receta del mando; la portada a cinco tamaños con movimiento reducido; el muro del lienzo sobre la imagen,
el tope de DPR, el enlosado y el marco de la casa; la casa, las tres composiciones, la galería y el visor por nombre (las
18 miniaturas); el hueco del 3D (sin pintar WebGL); la hilada de distancias (orden, largo proporcional, flechas,
filtros, arrastre, rueda solo después de tocarla); el simulador; cookies y mapa; móvil (menú, anchos, la barra del
navegador); sin JS, legales y 404; foco, contraste en el navegador, mando y rendimiento; y, con movimiento, la entrada
en 2,09 s, el ratón, el teclado, el derrumbe reversible, la vuelta, el dedo (CDP) y el pie.

## Qué mirar en Chrome

**Nadie ha visto la web pintada**: las pruebas miden comportamiento, no aspecto (sin capturas, por las reglas del PC). Lo
único mirado son las imágenes del muro hechas con Python (`img/muro/muro-ancho-1440.png`, `muro-alto-720.png`).

1. **La entrada**: que el muro se levante de abajo arriba con peso (no flotando) y que la hondura oscura de las letras
   no se vea antes de tiempo. Recargar con Ctrl+F5.
2. **El gesto**: pasar el ratón deprisa por las letras, hacer clic en una, y en el móvil tocar y arrastrar de lado. Que
   las lajas sueltas caigan creíbles y que al recolocarse (3 s) no parezcan teletransportadas. Probar «Empujar el muro».
3. **Bajar desde la portada**: las lajas cayendo, la casa de noche apareciendo por las letras y luego enmarcada, y el
   enlosado del pie. Ojo al montón: si se ve demasiado alto o demasiado «ordenado», se toca en `calcularMonton()`.
4. **La hilada de Alrededor** y su ficha; el calendario; el visor de fotos.
5. `?revision` → **Sobria**, y el foco con Tab.
