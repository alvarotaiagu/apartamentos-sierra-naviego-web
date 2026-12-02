# Apartamentos Sierra · versión A «Mundo»

Una de las versiones nuevas para Ángela (encargo común: `../../ref/VERSIONES-COMUN.md`). Se publica en
`…/apartamentos-sierra-naviego-web/versiones/a/`. Una sola página (`index.html`) y cuatro legales; sin 404 propia (Pages usa
la de la raíz). `noindex, nofollow` en todas. Solo castellano, tuteo. **En local, sin commit.**

## El concepto

**La foto de la casa, y alrededor, la maqueta de Naviego.** La primera pantalla es la foto de la casa, nítida y a su
tamaño real como mucho, sobre el cielo que hace ahora en Palacio de Naviego. Al bajar, la foto se funde en la maqueta 3D
del valle: la cámara de la maqueta empieza **en el mismo punto de vista que la foto** y su imagen va **encajada en el
hueco de la foto** (el centro óptico en el centro de la foto y el campo de visión de la foto en su alto: `setViewOffset`),
así que la foto se apaga y queda lo mismo hecho maqueta. Luego la cámara va **sobre raíl**, llevada por el scroll, y se
para en cada ficha:

| Parada | Ficha (HTML, anclada al tramo) | Lo que mira la cámara |
|---|---|---|
| 0 · la foto | Portada: «Apartamentos Sierra», el lema, «Ver fechas» | el punto de vista de la foto (de día, desde el césped; de noche, desde la panera) |
| 1 · casa | Una casa de pizarra con más de 250 años (Ángela, lo que tiene la casa, 3 fotos) | la casa entera desde el sureste, con la panera |
| 2 · era | **La Era** | el hastial de la puerta, desde el césped |
| 3 · parreiro | **El Parreiro** | el patio enlosado y la panera |
| 4 · pradin | **El Pradín** | desde detrás de la casa, hacia el valle del Naviego |
| 5 · tejado | Lo mismo en los tres | los tres bajo el mismo tejado de losa, desde arriba |
| 6 · molino | El molino de Villajur (686 m por la vuelta) | el molino, junto al río |
| 7 · iglesia | La iglesia de San Vicente (942 m) | la iglesia, en Riegla |
| 8 · vuelta | La vuelta, entera (1,6 km, unos 30 min, 107 m de subida, 552 a 631 m, los hitos) | la vuelta desde lo alto, mirando valle abajo (al norte) |

- **Las tres paradas de los apartamentos son tres vistas de la casa**: los datos no dicen qué parte del edificio es cada
  apartamento y no se inventa. La ficha de La Era lo avisa y el rótulo de abajo dice «Vista: …». En `PENDIENTES.md`.
- La cámara se queda en Naviego: nada de subir el valle a Leitariegos (es de Valles del Narcea).
- Entre paradas lejanas, el viaje se eleva en arco (`arco` en `data/mundo-paradas.json`) y nunca baja del suelo.
- «Camino Real» y «Paseo de Villajur» no rotulan nada: la ficha de la vuelta dice que no figuran en ningún mapa.
- **De día o de noche**, con el sol real de Naviego (o el de `?fecha=` y `?hora=`): por debajo de −4° la portada es la
  **foto de noche** (1200 px, la casa iluminada desde arriba) y la maqueta empieza en **su** punto de vista; de día,
  `home-3` (567 px, desde el césped). El script del `<head>` decide antes de pintar y precarga la foto elegida; el 3D usa
  la misma regla con el sol de la NOAA (difieren 0,01°, lo comprueba `verificar.mjs`).

Lectura de diseño (`design-taste-frontend`): web de alojamiento rural para quien decide y reserva, con un lenguaje de
plano técnico de noche (maqueta, cotas, rótulos de lámina), HTML y CSS nativos con Three.js solo para la maqueta; diales
7 / 7 / 4. Sin GSAP ni Lenis.

### Sistema visual (territorio A: oscuro, sans técnica)

- **Fondo**: la pizarra de noche `#0E1518` (y `#131B1E`, fichas `#192125`, `#222B30`); texto de cal fría `#E9ECE8`,
  secundario `#B7BFC2`. **Un solo tema, oscuro.** La cabecera es sólida: sobre el cielo de día el texto no se leería.
- **El granate** de su web `#6D2A13` sobre la pizarra da WCAG 1,75: no se lee. Para texto, botones, trazos y foco, el
  **derivado claro con el mismo matiz en OKLCH** (L 0,82 · C 0,08 · h 38,6) **`#F2B39E`**: WCAG 10,3 y APCA Lc 69 sobre
  la pizarra; botón con texto `#131B1E`: WCAG 9,7, Lc 69. El granate de verdad, solo en superficies (el aviso de
  «Demostración» y su sello, con texto `#F4EDE9`: WCAG 9,1, Lc 87). `node scripts/paleta.mjs`: todas las parejas llegan.
- **Letras** (autoalojadas, SIL OFL, `scripts/fuentes.py`): **Spline Sans** (grotesca técnica sin remate) y **Spline
  Sans Mono** para cifras, cotas, coordenadas y rótulos. Con € ñ tildes ¡ ¿ « » comprobados. Ninguna estaba en la
  cartera; ni Anybody ni Onest.
- **Iconos**: Phosphor «duotone» (con su capa de relleno en el granate aclarado: el detalle de las fichas) y «regular»
  para flechas y cerrar. `scripts/iconos.mjs`.
- **Esquinas**: 0 en todo (un plano). Fotos sin marco.
- **Foco del teclado** (§5 bis): un marco de lámina con las cuatro esquinas marcadas, en `#F2B39E` (`main.js`, bloque 9).

## Secciones

1. **El recorrido** (`#recorrido`): el escenario fijo (`.mundo`, sticky) y las 9 fichas de arriba. Con
   `html.con-mundo` (JS y no «Sobria») las fichas llevan un hueco de 78 svh encima para ver la maqueta moverse.
2. **A cuánto queda cada sitio** (`#alrededor`, pieza propia de esta versión): **el rodeo de la montaña**. Cada sitio
   (OSRM desde la casa) con sus minutos en coche y, dibujado de 0 a 110 km, un aro donde acaba la línea recta y un punto
   donde acaba la carretera; «×4,5» cuando el rodeo pasa de 2,5 veces (la Magdalena: 2,2 km en recta y 35 min en coche).
   Filtros «Media hora / Una hora / Todo»; cada fila es un botón y abre su ficha con la ruta en Google Maps (un enlace;
   no se carga nada de Google). Sin JS, la lista y una tabla.
3. **Lo que le escriben a Ángela**: las citas literales con su firma. Sin nota ni recuento.
4. **Ver fechas** (`js/reserva.js`, copia de la raíz con su marcado): «Demostración: así funcionaría su motor de
   reservas; no envía nada», días y precios de ejemplo, supuestos dichos, «Reservar de verdad» a la ficha de cada
   apartamento en su web, WhatsApp y correo con las fechas escritas, teléfono. No llama a su MotoPress.
5. **Cómo llegar**: Oviedo, León y Galicia (OSRM), las coordenadas del Catastro para el GPS (con «Copiar»), teléfono,
   WhatsApp, correo y Google Maps solo al pulsar.
6. **Pie: de vuelta en casa** (el objeto se completa, §5 bis): la vuelta entera, ya andada, sobre la ortofoto, con la
   casa. Luego dónde, reservas, el restaurante (relación por confirmar), créditos, legales, «Registro de turismo: por
   confirmar» y «Esta es una de las versiones de la propuesta · Ver las demás» → `../`.

Aviso de cookies (llave propia `sierra-a-cookies`, que dicen las legales). Visor de fotos que abre por **nombre**.

## La maqueta (js/mundo.js)

- **Reutiliza sin duplicar** lo de Lugar 3D de la raíz, por ruta relativa y en ejecución: `../../img/lugar/` (relieve
  MDT05/MDT25 y ortofoto PNOA del IGN, CC BY 4.0), `../../data/lugar-escena.json` (casas del Catastro, árboles, la casa y
  su panera, el río, la vuelta) y `../../vendor/three-0.160.0.module.min.js`. El motor (`crear3d` de `../../js/lugar.js`)
  está copiado y adaptado: cámara sobre raíl con `setViewOffset`, rótulos por tramo, lo andado de la vuelta según la
  parada, sin el «paso» y con **la luz de cielo de noche ×2,6** (r160 la divide entre π: Apartantiguo salía invisible de
  noche). Colores en sRGB (`'#hex'`); sin transmission, RectAreaLight ni bloom (halos dibujados).
- **Lo nuevo de esta versión** va en `data/`: `mundo-paradas.json` (`scripts/mundo-rail.py`: los dos puntos de vista de
  las fotos, las 8 paradas, el encuadre del plan B y la lámina en metros) y `fotos.json`.
- **La foto es el LCP, nunca el lienzo.** Three.js, la escena (576 KB) y el relieve no se piden hasta después de `load`
  y en un rato libre (escritorio), o al pulsar «Ver la maqueta en 3D» (móvil).
- **El cielo de ahora** (sol de la NOAA, luna de SunCalc, `?fecha=` y `?hora=`): el degradado detrás de la foto, la frase
  de la esquina («A las 23:30: es de noche en Palacio de Naviego»), la luz, la sombra del relieve, las estrellas y, de
  noche, las ventanas y los faroles. Dato en vivo del menú §5 bis.
- **Plan B en el mismo hueco** (sin WebGL2, movimiento reducido, `navigator.webdriver`, carga fallida, contexto perdido,
  y en el móvil hasta pulsar): la lámina de la vuelta sobre la ortofoto (en `<canvas>`, nunca `<img>`) con el río, el
  camino, las casas del Catastro, la casa, la panera y **un cono por cada vista de la casa** (desde dónde mira la cámara),
  encuadrada en las mismas paradas; cerca de la casa, los 4 bloques de 0,24 m/px. Con movimiento reducido salta de
  parada en parada sin animar.
- **Móvil (decisión)**: plan B con el botón **«Ver la maqueta en 3D»**, como el actual. Al pulsar, el 3D con la calidad
  ligera (relieve a 4 m, ortofotos pequeñas, árboles a menos de 140 m: 2.854 en vez de 13.113). Por qué: son 2,5 MB más
  Three.js y una escena de 0,3 M triángulos; en un móvil de gama media, con la batería y los datos de quien lo mira, no
  debe arrancar sola. El plan B ya hace el recorrido entero.
- **Calidad automática** (si los fotogramas pasan de 30 ms: DPR 1 → sin sombras y DPR 0,8 → menos árboles lejanos),
  `?ligera` (la del móvil en escritorio), `?fps` (contador), **pausa** fuera del recorrido y con la pestaña oculta.
  `?mundo=3d` fuerza el 3D en un navegador automatizado (solo pruebas); `?sin-webgl`, el plan B.
- **Saltar el recorrido**: botón fijo abajo a la izquierda, lo primero que encuentra el teclado en el recorrido; lleva a
  «A cuánto queda cada sitio». Junto a él, «Ver la maqueta en 3D» / «Ver el plano».

## Fotos y «Cambiar una foto»

Todas en `img/fotos/` y **un solo fichero de datos**, `data/fotos.json` (nombre, ficheros, ancho y alto reales, anchos
servidos, `alt`, apartamento, estancia, nitidez y fuente). El HTML sale de ahí (`construir.mjs`): ninguna ruta ni tamaño de
foto está escrito a mano (lo comprueba `verificar.mjs`). Nunca se amplía: cada ancho servido ≤ el del fichero. Interiores
con la gradación común de la raíz (solo color). Portada medida: `home-3` 567×378, nitidez 0,84; la de noche 1200×552, 0,82.

**Hueco elástico de la portada**: la composición sale del ancho REAL de la foto (`comp()` en `construir.mjs`):

| Foto | Composición |
|---|---|
| menos de 1920 px, 3:2 (`home-3`) | «lado»: el texto a la izquierda, la foto a la derecha a su tamaño como mucho, el cielo y la maqueta alrededor |
| menos de 1920 px, apaisada (la de noche) | «apilada»: la foto arriba, el texto debajo |
| 1920 px o más | «completa»: a pantalla completa, el titular con su velo (probada con `ref/portada-grande/`, bloque 6) |

**Para cambiar una foto** (por ejemplo, cuando Ángela mande los originales o Álvaro retoque la de portada):

1. Copiar el fichero nuevo, **con el mismo nombre** que tiene en su web (`home-3.jpg`, `La-Era-principal.png`…), a una
   carpeta, por ejemplo `versiones/a/ref/originales/` (ref/ no se publica).
   Para una foto nueva o con otro nombre: añadir o cambiar su línea en `FOTOS` de `scripts/fotos.py` (fichero, anchos que
   se quieren, apartamento, estancia, si es interior y su `alt`).
2. `python -I -X utf8 scripts/fotos.py --entrada ref/originales` (desde `versiones/a/`). Si la foto mide 1920 px o más, se
   sirve también a 1920 y 2560 (si los tiene).
3. `node construir.mjs` → la portada pasa sola a pantalla completa si la foto de portada llega a 1920 px.
4. **Si cambia el punto de vista de la foto de portada**, cambiar su cámara en `FOTOS` de `scripts/mundo-rail.py`
   (`pos`, `mira`, `fov`) y relanzarlo, para que la maqueta siga casando con la foto.
5. `node verificar.mjs`. Recargar con Ctrl+F5.

## Mando de maqueta (solo con `?revision`)

`index.html?revision` enseña abajo a la izquierda «Versión: **Mundo** / **Sobria**» (se aparta mientras está el aviso de
cookies). Sin `?revision` no existe.

- **Mundo** (cargada): el escenario fijo con la maqueta o el plan B, el fundido de la foto y el viaje entre fichas.
- **Sobria**: la portada es una pantalla quieta (la foto y el cielo de ahora) y las fichas van seguidas, sin maqueta ni
  viaje; el dibujo del rodeo se cambia por la **tabla** de distancias y **añade** «Los tres, de un vistazo» (la tabla
  comparativa de los tres apartamentos).

**Receta de borrado** (antes de enseñársela al cliente como web suya), comprobada por `verificar.mjs` (bloque 1):

1. `partes/cabeza.html`: borrar desde `// MANDO DE MAQUETA` hasta `// fin del MANDO DE MAQUETA`.
2. `partes/pie.html`: borrar desde `<!-- MANDO DE MAQUETA` hasta `<!-- fin del MANDO DE MAQUETA -->`.
3. `js/main.js`: borrar desde `/* ============ 11. MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */`.
4. `css/web.css`: borrar desde `/* ============ MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */`.
5. `node construir.mjs && node verificar.mjs`.

## Cómo se rehace todo (desde `versiones/a/`)

```
python -I -X utf8 scripts/fuentes.py          # fuentes/ + css/fuentes.css (Spline Sans y Spline Sans Mono)
node scripts/iconos.mjs                       # Phosphor duotone y regular → partes/iconos.html
python -I -X utf8 scripts/fotos.py            # img/fotos/ + data/fotos.json + img/og.jpg + favicon (--entrada, --prueba-portada)
python -I -X utf8 scripts/mundo-rail.py       # data/mundo-paradas.json: el raíl, el encuadre y la lámina (comprueba suelo y casas)
node scripts/paleta.mjs                       # contraste WCAG 2 y APCA (sale con 1 si algo no llega)
node construir.mjs [--prueba-portada]         # index.html y las legales (+ ref/portada-grande/); versionar.mjs pone ?v=<huella>
node verificar.mjs                            # Playwright con candado, puerto 8983
```

Lee de la raíz, solo lectura: `data/sierra.json`, `data/distancias.json`, `data/lugar-casa.json`, `data/lugar-ruta.json`,
`data/lugar-escena.json`, `img/lugar/`, `vendor/three-0.160.0.module.min.js`, `ref/origen/` (fotos) y el texto de las
legales (`*.src.html`, con lo propio de esta versión cambiado en `construir.mjs`). `js/ahora.js` es copia de la raíz.

## Nivel (§5 bis) y «no repetir» (§3 bis)

- **Fórmula rota**: sin cortina, sin pila sticky, sin marquesina, sin cursor propio, sin letra a letra, sin botones
  magnéticos, sin GSAP ni Lenis. **Pieza propia**: la foto que se funde en la maqueta, encajada en su hueco, y el raíl con
  las fichas ancladas; y el rodeo de la montaña en las distancias.
- **Gesto táctil del hero**: no lleva uno propio; la pieza es el scroll (que funciona igual con el dedo). Dicho aquí.
- **El objeto se completa en el pie**: la vuelta entera, andada, de vuelta en casa.
- **Foco con forma propia**: el marco de lámina.
- **Menú: dato real en vivo**: el sol, la luna y la foto de día o de noche según la hora real de Naviego.
- `node ../plantillas-negocios-web/scripts/repeticion.mjs ../apartamentos-sierra-naviego-web/versiones/a` (2026-12-02):
  en las últimas diez webs no domina ninguna pieza; «a usa: ninguna del kit (fondo #0E1518)» → **Repite 0 de las
  dominantes (tope 2)**. El script admite la ruta de la versión (la rotula «a»).
- Vecinas: nada de luz rasante, vuelo a Leitariegos, regla de km, 3D a Muniellos ni curvas de nivel.

## Rendimiento

Medido el 2026-12-02 en `verificar.mjs` (bloque 7: 412×915, escala 1, CPU ×4, 4G lenta 1,6 Mb/s y 150 ms, con
movimiento): **LCP de día 2,11 s y de noche 1,96 s, y en los dos es la foto de portada** (`IMG casa-dia-567.webp`,
`casa-noche-640.webp`), nunca un lienzo; **CLS 0**; tareas largas al cargar: dos o tres de 51 a 64 ms. En el móvil no se pide
nada del 3D hasta pulsar el botón.

- **3D**: ~1,0 M triángulos en escritorio (0,3 M ligero); DPR ≤ 1,5 (1,25 móvil); pinta solo cuando algo cambia; pausa
  fuera del recorrido (comprobado) y con la pestaña oculta; calidad automática; sombras solo alrededor de lo mirado.
- **No medido**: los fps en una tarjeta de verdad (nadie ha visto la maqueta pintada), un móvil real, Safari/iOS.

## Verificación

`node verificar.mjs` (2026-12-02, puerto 8983, una pasada final): **119 bien, 0 mal**. Siete bloques: archivos,
datos, fotos, textos, raíl (funciones puras en `vm`) y la receta del mando; la portada y el recorrido en escritorio sin
WebGL (las 9 paradas, el fundido, el plan B, el visor por nombre de las 21 miniaturas, saltar con teclado, el pie, de día
y de noche); móvil (la barra del navegador, menú, distancias, simulador), cookies, mapa, sin JS y «Sobria»; foco,
contraste medido en el navegador y legales; **el 3D con Three.js de verdad y un renderizador falso que no pinta** (el
encaje con la foto: el punto mirado cae a menos de 3 px del centro de la foto; las paradas, el suelo, los rótulos, lo
andado, pausa, contexto perdido, carga fallida, el móvil con botón); la portada a pantalla completa con una foto de
1920 px; y el LCP.

## Qué mirar en Chrome

**Nadie ha visto esta versión pintada.** Las pruebas miden comportamiento, no aspecto. Servir la raíz del proyecto (no la
carpeta `a`: la página lee `../../`), por ejemplo `python -m http.server 8983` desde `apartamentos-sierra-naviego-web/`, y
abrir `http://localhost:8983/versiones/a/`. Ver la lista en `PENDIENTES.md`.
