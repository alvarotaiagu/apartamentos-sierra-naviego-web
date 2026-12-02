# Apartamentos Sierra · versión C · «Cuaderno de Naviego»

Una de las versiones nuevas de la propuesta para **Apartamentos Sierra** (Palacio de Naviego, 10 · Cangas del Narcea;
dueña: Ángela). **No encargada, sin publicar, sin commits.** `noindex, nofollow` en todas las páginas. Solo castellano.
Encargo común: `../../ref/VERSIONES-COMUN.md`. Pendientes: [`PENDIENTES.md`](PENDIENTES.md).

## El concepto

**Un número de una revista de viajes dedicado a esta casa.** La portada es la cabecera del número: el nombre en
grande, su lema y la casa de frente, nítida, en la primera pantalla. Dentro, un artículo sobre la casa con su ficha,
**los tres apartamentos como tres capítulos que se pasan de lado** (I La Era, II El Parreiro, III El Pradín), la galería
por estancias, las cartas de los huéspedes como citas, el calendario, un sumario de excursiones y cómo llegar. El pie es
el colofón: la cabecera de la portada vuelve, cerrada.

**«Fotos grandes» con fotos de 567 a 800 px** (el reto): ninguna se amplía. Lo grande lo da la composición: retícula,
fotos a su tamaño real o menos que mandan por su sitio y el blanco que las rodea, parejas y trípticos con las alturas
igualadas, pies de foto, cifras grandes y capitular. La foto de portada (la casa de frente, `fachada`, 567 px) se pinta
a 567 px como mucho; debajo, dos más de la casa a la misma altura.

Lectura de diseño (`design-taste-frontend`): web de alojamiento rural para quien decide y reserva, con lenguaje de
revista de viajes y hotel de lujo; HTML, CSS y JS nativos. Diales 7 / 4 / 3 (variación, movimiento, densidad). Un solo
tema, claro (el oscuro es de la versión A). Un solo canto: 0 (recto, de imprenta). Nada de iconos de plantilla salvo
en las dos fichas de servicios (Phosphor «light», una sola familia), ni filetes de adorno: las líneas que hay separan
datos (el sumario, las tablas, el índice).

### La letra (autoalojada en `fuentes/`, SIL OFL; `scripts/fuentes.py`)

- **Ibarra Real Nova** (con remate; la única de las tres versiones que lo lleva): la romana de **Joaquín Ibarra**, el
  impresor de Zaragoza del siglo XVIII (la del Quijote de la Real Academia, 1780), revivida por Octavio Pardo y José
  María Ribagorda. Una letra española de la época en la que ya estaba en pie la casa. Titulares, entradillas, citas,
  numerales y cifras grandes; con su cursiva para lo que se cita.
- **Albert Sans**: el texto, los pies de foto, los datos y el calendario.
- Ninguna estaba en la cartera (2026-12-02). Las dos tienen €, ñ, tildes, ¡ ¿ y « » (lo comprueba el script).

### El color (`css/estilos.css`, `:root`; `node scripts/paleta.mjs`: 25 parejas, todas llegan, WCAG 2 y APCA)

| Uso | Color |
|---|---|
| Papel / bandas / la hoja de cada capítulo | `#F5F4F1` (neutro, no crema: croma OKLCH < 0,005) · `#ECEAE5` · `#FBFAF8` |
| Tinta / secundario | `#1E1F21` (grafito, como la pizarra) · `#55575B` |
| **Marca: el granate de su web** | **`#6D2A13`**: como texto sobre el papel, WCAG 9,59 y APCA Lc 87; como fondo de botón con `#F8F4F1`, WCAG 9,65 y Lc 91. Al pasar, `#561F0D` |
| Líneas | `#D9D6D0` (separa) · `#85827C` (bordes de campos y puntos del sumario, ≥ 3:1) |
| Lo oscuro (visor, cookies, mando) | `#1E1F21`, texto `#EEEDEA`, el granate aclarado `#E7B29D` para enlaces y foco |

Ningún texto se apaga con opacidad: se apaga con color (lo mide `verificar.mjs` en el navegador, bloque 11).

## Las secciones

1. **Portada** (la cabecera del número): «Palacio de Naviego, Cangas del Narcea (Asturias)», el h1 **«Apartamentos
   Sierra»** (Sierra en granate, enorme), su lema literal y «Ver fechas» / «Los tres apartamentos». A la derecha, la casa
   de frente a su tamaño (567 px) con su pie, y debajo la casa con el valle y la entrada, a la misma altura. En el móvil:
   el nombre, la casa a lo ancho, el lema y los botones; las otras dos se deslizan. **Hueco elástico**: ver abajo.
2. **La casa**: el artículo (capitular; las palabras de Ángela, literales: «He nacido en esta casa…») y la ficha **«La
   casa, en la mano»**: 3 apartamentos, 160 m² entre los tres (45, 45 y 70), 250 años y más; panera, jardín común, zona
   infantil, aparcamiento y lavadora común, con icono y detalle. Debajo, la panera y la puerta a la misma altura, y la
   casa de noche (la foto mayor, 1200 px) a su tamaño.
3. **Los tres apartamentos, en capítulos que se pasan de lado** (la pieza propia, ver abajo). Cada capítulo: numeral,
   nombre, de dónde viene el nombre (de su ficha), sus fotos, el tipo y su rasgo, **una frase de Ángela de su ficha**,
   cuatro cifras (m², plazas, cama y baño; El Pradín «3 como mucho (por confirmar)»), «Ver fechas» (al calendario con
   ese apartamento) y **«Reservar de verdad»** (su ficha en su web). **Tres composiciones**: La Era (pareja de fotos a la
   izquierda, texto a la derecha, cifras en fila); El Parreiro (cifras en columna a la izquierda, como una ficha técnica);
   El Pradín (título centrado y tríptico a todo lo ancho). Después, «En los tres» (cocina, calefacción, wifi, tele,
   ropero, toallas y aseo), con icono y detalle.
4. **La casa, estancia por estancia** (galería): índice fijo que marca la estancia que se ve (Dormitorios 8, Sala y
   cocina 9, Baños 3, La casa por fuera 12); filas sin marcos con las fotos a la misma altura; cada foto de dentro dice al
   pie de qué apartamento es; las blandas (nitidez < 0,6) solo en filas bajas, a menos de la mitad de su tamaño. El visor
   abre **por nombre de archivo** (también desde la portada y los capítulos) y tampoco amplía.
5. **Lo que escriben los huéspedes**: la de Pili y Sebas en grande, en granate; las otras cuatro en dos columnas. Sin
   nota ni recuento.
6. **Ver fechas**: el simulador de `../../js/reserva.js` (misma lógica, otro aspecto; el sello «Demostración» es
   tipográfico). Rotulado «Demostración: así funcionaría su motor de reservas; no envía nada», días y precios de ejemplo,
   supuestos dichos, «Reservar de verdad» a la ficha de cada uno, WhatsApp y correo con las fechas escritas, teléfono.
   Sin pedir datos. **No llama a su MotoPress.**
7. **Excursiones desde la puerta** (pieza propia de esta versión para las distancias): un **sumario de revista** con
   los minutos en coche delante (en granate), el sitio y los puntos hasta los kilómetros. Se filtra por **«Hasta 25 min /
   Hasta 1 hora / Todo»**, y cada sitio se abre con su tipo, sus carreteras y **la ruta en Google Maps desde la casa**
   (enlace; no se carga nada). Sin JS, una tabla. Datos: `../../data/distancias.json` (OSRM). No es una regla de km
   (Camín de Muniellos) ni la hilada de lajas de la actual.
8. **Cómo llegar**: desde Oviedo, León y Galicia (OSRM), coordenadas para el GPS del Catastro (con «Copiar»),
   teléfono, WhatsApp, correo y Google Maps solo al pulsar.

Pie (colofón): «Apartamentos Sierra» otra vez, el lema, dónde, reservas, Casa del Río («relación por confirmar»),
créditos, legales, «Registro de turismo: por confirmar» y **«Esta es una de las versiones de la propuesta. Ver las
demás»** → `../`. Aviso de cookies (llave propia: `sierra-c-cookies`). Cuatro legales propias (textos de
`../../scripts/legales.mjs` adaptados: letras, sin muro ni 3D, la llave de esta versión). Sin 404 propia.

### La pieza propia: el paso de página

- **Mecánica**: `scroll-snap` nativo en horizontal (no anclado al scroll vertical, no es pila sticky). Se pasa con el
  **dedo**, con la **rueda o el trackpad en horizontal** (o Mayús + rueda: una hoja por gesto; la inercia no pasa otra),
  con las **flechas del teclado** (también desde un enlace dentro del capítulo; Inicio y Fin con la pista enfocada), con
  los **botones ‹ ›** y con el **índice** (I La Era · II El Parreiro · III El Pradín), que marca la que se ve y lleva
  debajo un hilo granate que avanza. La rueda vertical **nunca** se toca. La siguiente hoja asoma un poco por la derecha.
- **El paso** (solo con movimiento; CSS ligado al desplazamiento, `animation-timeline: view(inline)`): la hoja que
  entra trae la sombra del pliegue en su borde, sus fotos y su numeral llegan algo después que el papel, y la que se va
  queda bajo un velo de papel. Es función pura de la posición: reversible, sin JS, y en reposo la hoja queda limpia.
  Donde no hay `animation-timeline` (Safari, Firefox), se pasa igual, sin efecto.
- **Inactividad (§5 bis, menú)**: tras 16 s quieto con los capítulos a la vista, la esquina de la hoja asoma, doblada,
  como para pasarla (dos veces como mucho). Sin `localStorage`.
- **Sin JS**: los tres capítulos, uno debajo de otro, sin barra. **Movimiento reducido**: todo quieto y completo (los
  capítulos se pasan igual, sin animación).

### El hueco elástico de la portada

`construir.mjs` lee el ancho real de la foto de portada (`"portada"` en `data/fotos.json`):

- **Menos de 1920 px** (hoy, 567): **composición de revista**, la foto a su tamaño real como mucho y dos más debajo.
- **1920 px o más**: pasa **sola** a pantalla completa: el nombre y el lema arriba, en dos columnas, y la foto a todo el
  ancho bajo la cabecera (nunca más ancha que su fichero).

Las dos están probadas: la grande, con un fichero de prueba de 2400 px que **no se publica** (`python -I -X utf8
scripts/fotos.py --prueba-grande` lo hace en `ref/prueba/`, que git ignora; `verificar.mjs`, bloque 3, construye
`ref/prueba-portada.html` y la mide).

### Movimiento

Poco y fino: entradas de texto (18 px y fundido) y de foto (se destapa de arriba abajo) al verlas, una vez; el paso de
página; el visor que se abre con un leve acercamiento; los botones que bajan 1 px al pulsar. Sin GSAP ni Lenis, sin
escuchar el scroll de la ventana (IntersectionObserver). Con movimiento reducido no hay nada de eso y todo está a la
vista desde el principio (`html.mov` lo pone el script del `<head>`).

### Nivel (§5 bis) y «no repetir» (§3 bis)

- **Fórmula rota**: sin cortina, sin pila sticky, sin marquesina, sin cursor propio, sin letra a letra, sin botones
  magnéticos. **Pieza propia**: el paso de página entre capítulos; y el sumario de excursiones.
- **Gesto táctil**: los capítulos se pasan con el dedo (scroll-snap nativo; probado con toques reales por CDP); en la
  portada, en el móvil, las dos fotos de debajo se deslizan. La portada no tiene instrumento: manda la foto (encargo).
- **El objeto se completa en el pie**: la cabecera del número vuelve en el colofón.
- **Foco con forma propia**: **las marcas de corte** de una página de imprenta, en granate, alrededor de lo enfocado
  (en lo oscuro, el granate aclarado; dentro del visor, un contorno claro).
- **Menú §5 bis**: inactividad (la esquina que asoma).
- `node scripts/repeticion.mjs ../apartamentos-sierra-naviego-web/versiones/c` (desde `plantillas-negocios-web`):
  repite 0 de las dominantes (abajo, en «Verificación»).

## Cambiar una foto

Todas las fotos están en **`img/fotos/`** y su único fichero de datos es **`data/fotos.json`** (nombre, fichero de
origen, ancho y alto reales, anchos servidos, `alt`, pie, apartamento, estancia y nitidez). Nada de rutas ni tamaños a
mano en el HTML ni en el CSS.

1. Deja el fichero nuevo en una carpeta (por ejemplo `ref/entrada/`, que git ignora).
2. En `data/fotos.json`, en la foto que cambias, pon su nombre de fichero en `"fuente"` (y, si hace falta, su `"alt"` y
   su `"pie"`). Para **cambiar la foto de portada**, cambia `"portada"` por el nombre de otra foto de la lista.
3. `python -I -X utf8 scripts/fotos.py --entrada ref/entrada` (busca primero ahí y luego en las fotos de su web;
   nunca amplía: los anchos servidos salen del fichero; los interiores llevan la gradación común; rehace `img/og.jpg`).
4. `node construir.mjs` (si la portada tiene 1920 px o más, pasa sola a pantalla completa).
5. `node verificar.mjs` (con el candado; bloques 2, 3 y 4 para las fotos).

Para añadir una foto nueva: añade su entrada en `data/fotos.json` (nombre, fuente, apartamento, estancia, alt y pie) y
ponla en la fila que quieras de `ESTANCIAS` en `construir.mjs` (y en `COMPO` si va en un capítulo).

## Mando de maqueta (solo con `?revision`)

`index.html?revision` enseña abajo a la izquierda «Versión: **Cuaderno** / **Sobria**» (se aparta mientras está el
aviso de cookies). Sin `?revision` no existe. `?revision&densidad=sobria` abre ya en la Sobria.

- **Cuaderno** (cargada): capitular, numerales grandes, el paso de página y la esquina que asoma; la cita grande de los
  huéspedes en granate.
- **Sobria**: sin capitular ni paso de página ni esquina, numerales pequeños; y **añade** dos tablas: «Los tres, de un
  vistazo» (tipo, superficie, plazas, camas y baño) y la de distancias bajo el sumario.

### Receta de borrado (antes de enseñársela al cliente como web suya)

1. `construir.mjs`: borrar desde `    // MANDO DE MAQUETA` hasta `    // fin del MANDO DE MAQUETA` (el script del head) y
   desde `<!-- MANDO DE MAQUETA` hasta `<!-- fin del MANDO DE MAQUETA -->` (el mando del pie).
2. `js/main.js`: borrar el bloque `/* ============ 12. MANDO DE MAQUETA` … `/* fin del MANDO DE MAQUETA */`.
3. `css/estilos.css`: borrar desde `/* MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */`.
4. `node construir.mjs && node verificar.mjs` (el bloque 1 comprueba esta receta sobre copias en memoria). Los
   `:not(.densidad-sobria)` que quedan en el CSS y `sobria()` en `main.js` ya no hacen nada; se pueden dejar.

## Cómo se rehace todo (desde `versiones/c/`)

```
python -I -X utf8 scripts/fuentes.py   # fuentes/ y css/fuentes.css (+ el TTF de Ibarra en ref/fuentes para og y favicon)
python -I -X utf8 scripts/fotos.py     # img/fotos/ (WebP y JPG, nunca amplía), data/fotos.json, img/og.jpg
python -I -X utf8 scripts/marca.py     # favicon (una S de Ibarra en papel sobre el granate), iconos y manifest.json
node scripts/iconos.mjs                # Phosphor «light» (MIT) → partes/iconos.html
node scripts/paleta.mjs                # contraste (sale con 1 si algo no llega)
node construir.mjs                     # ../../data/*.json + data/fotos.json → index.html y las cuatro legales; versionar.mjs
node verificar.mjs                     # Playwright, puerto 8985 (CON el candado de ../.candado-playwright)
```

Los datos se leen de la raíz en la construcción, sin copiarlos: `../../data/sierra.json` (apartamentos, simulador,
huéspedes, contacto, legales), `../../data/distancias.json` (OSRM) y `../../data/lugar-casa.json` (la casa en el
Catastro). Las frases de Ángela de cada capítulo son literales de las fichas de su web (`../../ref/origen/paginas/`);
están en `ANGELA`, en `construir.mjs`. `js/ahora.js` es copia del de la raíz (`?fecha=AAAA-MM-DD`, `?hora=HH:MM`).

## Verificación y rendimiento

`node verificar.mjs` (2026-12-02, puerto 8985, con el candado): **139 bien, 0 mal**, en 14 bloques: archivos, datos,
fotos y la receta del mando; la portada a cinco tamaños (la casa entera y nítida en la primera pantalla); el hueco
elástico con un fichero de 2400 px; **ninguna de las 45 fotos de la página se pinta más grande que el fichero que carga
ni que su original** en 1280×800, 1440×900 y 390×844, filas a la misma altura y las blandas a menos de la mitad; los
capítulos con botones, índice, flechas, Inicio/Fin, rueda horizontal, dedo (toques reales por CDP), rueda vertical que
baja la página sin tocarlos, la barra del móvil y sin JS; la galería (índice y las 32 fotos del visor por nombre); el
simulador; el sumario; cookies y mapa; el menú del móvil y los anchos; el foco, ningún texto apagado con opacidad y las
legales; el mando; el LCP; y una pasada con movimiento.

- **LCP en móvil** (412×915, escala 1, CPU ×4, 4G lenta, con movimiento): **1,97 s, y es la foto de portada**
  (`IMG.portada__img`, la casa de frente). CLS 0. Tareas largas al cargar: 56 y 83 ms. 299 KB al cargar.
- Sin lienzo ni WebGL: no hay bucle de dibujo que pausar ni calidad que bajar. Las fotos de abajo cargan perezosas.
- `node scripts/paleta.mjs`: 25 parejas, todas llegan (WCAG 2 y APCA).
- `repeticion.mjs` (2026-12-02): en las últimas diez webs no domina ninguna pieza; esta versión usa **serif
  editorial** (Ibarra Real Nova: el encargo pide letra con remate) y su fondo `#F5F4F1` no cuenta como crema →
  **repite 0 de las dominantes (tope 2)**.

**Nadie ha visto esta versión pintada**: las pruebas miden comportamiento, no aspecto.

## Qué mirar en Chrome

1. `index.html` a pantalla completa y en el móvil: la portada (¿se enamora uno de la casa en la primera pantalla?), el
   tamaño de «Sierra» frente a la foto, el lema.
2. Los capítulos: pasar con el trackpad de lado, con las flechas y con el dedo; que el paso de página (sombra, fotos que
   llegan después, velo) se sienta fino y no mareante. Recargar con Ctrl+F5.
3. La galería: el índice fijo, las filas, el visor.
4. `?revision` → Sobria; y el foco con Tab (las marcas de corte).
