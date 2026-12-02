# Apartamentos Sierra · versión B · «La casa a esta hora»

Una de las versiones nuevas de la propuesta para Apartamentos Sierra (Palacio de Naviego, Cangas del Narcea; dueña:
Ángela). El encargo común está en `../../ref/VERSIONES-COMUN.md`; los datos, en `../../data/` (solo lectura). Una sola
página (`index.html`) y cuatro legales. `noindex, nofollow`. Solo castellano. Sin publicar ni commits.

## El concepto

Ángela dijo de la versión actual que le faltó «la foto, que seguramente es lo que engancha del lugar». Aquí **la casa
está en la primera pantalla, nítida, y el nombre va detrás de ella**: el cielo de la foto se recorta y queda
transparente, y entre ese cielo y la casa va «SIERRA» gigante, de modo que el monte y el tejado de losa le tapan la parte
de abajo. Profundidad real: cielo, nombre, casa.

Y **la luz es la de ahora en Naviego**. El cielo dibujado detrás, el color de la foto, de qué lado le entra la luz y, de
noche, las ventanas y los faroles encendidos salen del **sol real** de la casa (43,068783 N, −6,547027 O; fórmulas de la
NOAA, las mismas de `js/lugar.js` de la raíz) y del **perfil del monte visto desde la casa** (`horizonte.grados` de
`../../data/lugar-casa.json`, 360 valores del MDT del IGN). Así la web sabe no solo cuándo sale y se pone el sol, sino
**cuándo asoma por encima del monte para la casa**: el 2 de diciembre sale a las 8:40, pero no da en la casa hasta las
10:38, y se esconde detrás del monte a las 14:10, casi cuatro horas antes de ponerse. Una frase lo dice en la portada
(«Son las 17:40 en Naviego: el sol ya se escondió detrás del monte, a las 14:10, y se pone a las 17:54»).

La foto: **`at-sierra-exteriores-3.jpg`** (567×359, nitidez medida **1,23**), no la candidata del encargo (`home-3`,
nitidez 0,84). Mirándolas: `home-3` tiene un cielo blanco de día nublado con ramas desnudas delante (un recorte peor y
una luz plana que no casa con un cielo dibujado azul) y casi nada de cielo sobre el tejado. `at-sierra-exteriores-3` tiene
un **cielo azul limpio** (el 26 % de la foto) que se recorta bien por color, **el monte del valle detrás del tejado**, luz
de sol, y es **la misma fachada que la foto de noche** de su web: la puerta con sus dos faroles, la ventana alta del
hastial, la de la izquierda, la grande y la del ala blanca. Son las que se encienden de noche.

Movimiento con sentido: las seis letras **suben desde detrás del tejado** al cargar; al cambiar la hora, el cielo, la foto
y las ventanas pasan con una transición de 1,6 s; al bajar, **las capas se separan** (el cielo y el nombre se quedan
atrás de la casa). Nada de luz que barre con el puntero (es lo de Valles del Narcea, la vecina): aquí lo que cambia es la
hora del día sobre la casa.

Lectura de diseño (`design-taste-frontend`): web de alojamiento rural para quien decide y reserva; portada de cartel con
profundidad, HTML y CSS nativos, sin lienzo ni WebGL; diales 7 / 5 / 3.

### Sistema visual (territorio B: el color lo pone la hora)

- **Color.** `data-franja` en `<html>` (amanecer, día, atardecer, noche; la decide la altura del sol) cambia la paleta de
  TODA la página: de día, un blanco azulado de cielo (`#EEF3F7`); al amanecer, un malva muy pálido; al atardecer, un
  albaricoque pálido; de noche, azul noche (`#0D1322`) con el granate aclarado. La marca es el **granate `#6D2A13`** de su
  web (botones y cifras; WCAG 9,4 y APCA Lc 86 sobre el fondo de día; de noche, `#EFB49A`). El nombre de la portada es
  granate sobre el cielo claro y melocotón pálido (`#F0C5AE`) sobre el oscuro. `node scripts/paleta.mjs` comprueba las
  cuatro paletas y el texto de la portada sobre el cielo a **todas las alturas del sol, de −20° a 70°**: el peor caso da
  4,90 (texto principal) y 4,93 (secundario). Para eso el cielo tiene un **salto a propósito a 4,5° de altura**: entre el
  cielo oscuro del alba y el claro del día no hay ningún color intermedio sobre el que se lea bien ni el texto claro ni el
  oscuro (la transición CSS lo suaviza).
- **Letras** (autoalojadas en `fuentes/`, SIL OFL, `scripts/fuentes.py`): **Big Shoulders Display** 800-900, una display
  pesada y estrecha (las letras altas siguen leyéndose aunque el monte les tape la parte de abajo), para el rótulo y los
  titulares; **Rethink Sans** para el texto. El rótulo «SIERRA» de la portada se sirve como **trazado SVG** sacado de la
  letra (una letra por trazado: suben de una en una), con la línea de base exacta. Big Shoulders sale en 2 webs de la
  cartera y Rethink Sans en 1; ninguna es Anybody ni Onest. €, ñ, tildes, ¡ ¿ « » comprobados.
- **Composición**: capas con profundidad; el nombre detrás de la casa. Secciones con familias distintas (texto + cifras,
  ficha con índice fijo, lista-cronograma, cita gigante, calendario, dos columnas, pie de noche). Un solo canto: 3 px.
- **Iconos**: Phosphor «duotone» (MIT), el trazo y un relleno suave: iconos con detalle en las fichas.
- **Foco del teclado**: un recuadro con el **tejadillo del hastial** encima (main.js lo dibuja), en el granate.

## Las secciones

1. **Portada «La casa a esta hora»**: «Apartamentos rurales · Palacio de Naviego», su lema literal, «Ver fechas» y «Los
   tres apartamentos»; a la derecha (debajo en el móvil) **el mando de la hora**: la frase de lo que pasa allí, un
   deslizador del día (la cinta lleva los colores del cielo de cada hora y marca en dorado el tramo en que el sol da en la
   casa), cuatro botones (**Amanecer, Día, Atardecer, Noche**, calculados para ese día) y **Ahora**. También se cambia la
   hora **arrastrando el cielo de lado** con el ratón o el dedo (en vertical la página baja: `touch-action: pan-y`).
   Abajo, el nombre y la casa. Es lo que Ángela va a tocar.
2. **La casa**: la cita de Ángela, la casa de labranza, **«Hoy, el sol en la casa»** (real: «Hoy, 2 de diciembre, el sol
   da en la casa de 10:38 a 14:10; el resto del día lo tapa el monte…»), cuatro cifras grandes (3 apartamentos, +250 años,
   578 m de altitud del MDT, 18 min a Cangas por OSRM), la foto de noche de su web (1200 px, a su tamaño como mucho), lo
   que tiene la casa con icono y detalle, y la galería de fuera.
3. **Los tres apartamentos**: índice fijo que marca el que se ve (arriba en el móvil); cada ficha con **composición
   distinta**, el nombre en grande, de dónde viene, cuatro cifras con icono (m², plazas, cama, baño; El Pradín «por
   confirmar»), su rasgo, la galería (filas a la misma altura, sin marco; visor por **nombre de archivo**), «Ver fechas» y
   **«Reservar de verdad»**. Lo común, una vez, con icono.
4. **«Si sales ahora»** (`js/salir.js`, pieza propia): para cada sitio, **a qué hora llegas** saliendo de casa (minutos
   OSRM) y **cuánta luz te queda allí** (puesta de sol astronómica calculada para las coordenadas de cada sitio: «Puerto de
   Leitariegos: llegas a las 16:24; te quedan 1 h 28 min de sol: allí se pone a las 17:52»). La barra de cada viaje lleva
   los colores del cielo de esas horas. Sale a la hora de la portada y tiene su deslizador; cada fila abre la ruta en
   Google Maps desde la casa. Sin JS, la tabla. No es la regla de km (Camín), ni la rueda (Valles), ni la hilada (actual).
5. **Lo que dicen**: las citas literales con su firma, sin nota ni recuento.
6. **Ver fechas**: el simulador de `../../js/reserva.js` (copiado; marcado «Demostración…», días y precios de ejemplo,
   supuestos dichos), «Reservar de verdad» a la ficha de cada apartamento en su web, WhatsApp, correo con las fechas y
   teléfono. No llama a su MotoPress.
7. **Cómo llegar**: Oviedo, León por Villablino y A Fonsagrada (OSRM), coordenadas del Catastro con «Copiar», teléfono,
   WhatsApp, correo, Google Maps **solo al pulsar** y el cartel con nieve.

**Pie: el objeto se completa** (PLIEGO §5 bis): la misma casa recortada, a **la hora contraria** a la de la portada (de
día, de noche con las ventanas encendidas; de noche, a la mañana siguiente), con su frase real («Esta tarde el sol se
pone a las 17:54 y a las 18:24 ya es de noche en Naviego»). Dónde, reservas, restaurante (relación por confirmar),
créditos, legales, «Registro de turismo: por confirmar» y **«Esta es una de las versiones de la propuesta · Ver las
demás»** → `../`. Aviso de cookies (`sierra-b-cookies`).

Sin JS y con movimiento reducido: **la casa de día, quieta y completa** (con movimiento reducido el mando de la hora sigue
ahí y funciona, sin transiciones). El LCP es la foto de la casa (un `<img>`), nunca un lienzo: no hay lienzo.

§5 bis: fuera cortina, pila sticky, marquesina, cursor propio, botones magnéticos, letra a letra de texto, GSAP y Lenis.
Pieza propia: la luz real de la casa con el monte. Gesto táctil del hero: arrastrar el cielo mueve la hora. Menú: **dato
real en vivo** (la hora y el sol de Naviego) y **rótulo como trazado SVG**. `node ../../../plantillas-negocios-web/scripts/repeticion.mjs versiones/b`
(desde la raíz del proyecto): **«b usa: ninguna del kit… Repite 0 de las dominantes (tope 2)»**. El script admite la
ruta de la versión. Las letras que suben son trazados SVG, no un titular partido en letras.

## Cambiar una foto

Todas las fotos están en `img/fotos/` y sus datos en **`data/fotos.json`** (nombre, fichero de su web, anchos pedidos,
alt, apartamento, estancia; y lo que mide el script: fuente, ancho y alto reales, servidos, nitidez, ficheros). El HTML
sale de ahí: no hay rutas ni tamaños de foto escritos a mano.

1. Pon la foto nueva en **`entrada/<nombre>.jpg`** (o `.png`, `.webp`), con el nombre de `data/fotos.json`: por ejemplo
   `entrada/portada.jpg` para la de la portada o `entrada/era-cama.jpg` para la cama de La Era. Si existe, manda sobre la
   de su web. Si quieres más anchos (una foto grande), añádelos en `anchos` de esa entrada (nunca se amplía: lo que pase
   del real se queda en el real).
2. `python -I -X utf8 scripts/fotos.py` (o `scripts/fotos.py portada` para una sola).
3. **Si es la de la portada**: `python -I -X utf8 scripts/portada-capas.py --ver` y mira `ref/portada-ver.png` (arriba,
   el recorte sobre magenta con las ventanas y los faroles marcados y la línea donde cae el nombre; abajo, la casa de
   noche). Si el encuadre es el mismo, no hay que tocar nada. Si cambia, retoca los números de
   **`data/portada-capas.json`** (todo en coordenadas relativas, de 0 a 1): `cielo.zona` (dónde puede haber cielo),
   `ventanas` y `faroles`, `nombre.base` (dónde cae la línea de base de las letras), `encuadreEstrecho` (qué parte se ve
   en el móvil) y `camara.rumbo`. Después, `python -I -X utf8 scripts/marca.py` (la imagen og).
4. `node construir.mjs` y `node verificar.mjs`.

**El hueco elástico**: la portada lee el ancho real de la foto. Con **menos de 1920 px**, la casa va a su tamaño real como
mucho, sobre el cielo dibujado a pantalla completa, con los bordes fundidos (y en el móvil, a su tamaño y recortada de
lado). Con **1920 px o más**, pasa sola a **pantalla completa** (la foto cubre la portada, el nombre detrás del monte real
y el texto abajo sobre una sombra suave). Las dos están probadas: la grande con
`python -I -X utf8 scripts/portada-capas.py --prueba-grande && node construir.mjs --prueba-grande`, que amplía la foto
SOLO para la prueba y deja `ref/prueba-grande.html` (en `ref/`, que no va a git; lo abre el bloque 4 de `verificar.mjs`).

## Mando de maqueta (solo con `?revision`)

`index.html?revision` enseña abajo a la izquierda «Versión: **A esta hora** / **Sobria**» (se aparta mientras está el
aviso de cookies). Sin `?revision` no existe.

- **A esta hora** (la cargada): la hora tiñe toda la página; las letras suben al cargar.
- **Sobria**: la hora se queda en la portada (la página, siempre con la paleta de día; las letras, quietas) y **añade**
  «Los tres, de un vistazo» (tabla), **«El sol en la casa, mes a mes»** (el día 15 de cada mes: sale, cuándo da en la casa,
  horas de sol y se pone; calculado en `construir.mjs` con el mismo `js/sol.js`) y la tabla de distancias bajo la pieza.

### Receta de borrado (antes de enseñársela al cliente como web suya)

1. `construir.mjs`: borrar desde `<!-- MANDO DE MAQUETA` hasta `<!-- fin del MANDO DE MAQUETA -->`.
2. `js/arranque.js`: borrar desde `// MANDO DE MAQUETA` hasta `// fin del MANDO DE MAQUETA`.
3. `js/main.js`: borrar el bloque `/* ============ 11. MANDO DE MAQUETA` … `/* fin del MANDO DE MAQUETA */`.
4. `css/estilos.css`: borrar desde `/* ============ MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */`. (Las reglas
   `.densidad-sobria` quedan sin uso: se pueden borrar también.)
5. `node construir.mjs && node verificar.mjs` (el bloque 1 comprueba esta receta sobre copias en memoria).

## Cómo se rehace todo

```
python -I -X utf8 scripts/fuentes.py         # fuentes/, css/fuentes.css, fuentes/medidas.json (el trazado de «SIERRA»)
python -I -X utf8 scripts/fotos.py           # img/fotos/ y los datos medidos en data/fotos.json (nunca amplía)
python -I -X utf8 scripts/portada-capas.py   # img/portada/: la casa sin cielo y las luces de noche (+ --ver)
python -I -X utf8 scripts/marca.py           # marca/ (favicon propio: hastial, sol y monte), manifest.json, img/og.jpg
node scripts/iconos.mjs                      # partes/iconos.html (Phosphor duotone, MIT)
node scripts/paleta.mjs                      # contraste de las cuatro paletas y del cielo a todas las horas
node construir.mjs                           # index.html y las cuatro legales (+ versionar.mjs: ?v=<huella>)
node verificar.mjs                           # Playwright, puerto 8984, con el candado ../.candado-playwright
```

Ficheros: `js/ahora.js` (copia de la raíz: `?fecha=AAAA-MM-DD` y `?hora=HH:MM`), `js/sol.js` (el sol, la luna y el día
en Naviego, minuto a minuto), `js/arranque.js` (la luz: va **en línea en el `<head>`** con los dos anteriores, para que
la página pinte ya con la luz de su hora y no salte de día a noche al cargar), `js/hora.js` (el mando, la frase, el sol y
la luna en el cielo, el pie), `js/salir.js`, `js/reserva.js` (copia de la raíz), `js/main.js`. Datos de una sola
fuente: `../../data/sierra.json`, `distancias.json` y `lugar-casa.json`.

## Rendimiento y verificación

`node verificar.mjs` (2026-12-02, puerto 8984, una pasada final con el candado): **193 bien, 0 mal**, en doce bloques
(archivos y contrato, la portada a cinco tamaños, **la luz a cuatro horas** con `?fecha=2026-12-02&hora=08:53 / 12:20 /
17:40 / 22:30` a 1280 y a 390 px, con el contraste del texto medido contra el color real del cielo a su altura, **la
composición grande**, la casa y el visor, «Si sales ahora», el simulador, cookies y mapa, móvil, sin JS y legales, foco,
contraste de la página en las cuatro franjas, mando y rendimiento, y una prueba final con movimiento).

**LCP móvil** (412×915, escala 1, CPU ×4, 4G lenta 1,6 Mb/s y 150 ms, con movimiento): **1,81 s, y es la foto de la
casa** (`IMG.escena__casa`, `casa-567.webp`); CLS 0; tareas largas al cargar: 138, 59 y 79 ms. Cambiar la hora con la
CPU ×4: 63 ms hasta el siguiente fotograma. (Las luces de noche, que pesan 2 KB, no se enseñan hasta que llega la foto:
en una pasada anterior, de noche, el LCP era esa capa.) Sin lienzo ni WebGL: la
foto es un `<img>` con filtros CSS; el cielo, gradientes; las estrellas, fondos CSS; las ventanas, una capa de imagen de
2 KB con mezcla «screen». La hora en vivo se repinta cada 30 s; los colores del cielo pasan con `@property`.

## Qué mirar en Chrome

Nadie ha visto la versión pintada (sin capturas, por las reglas del PC). Servir la raíz del proyecto (por ejemplo
`python -m http.server 8984` dentro de `apartamentos-sierra-naviego-web/`) y abrir `http://localhost:8984/versiones/b/`:

1. **La portada a cuatro horas**: `?hora=08:53`, `?hora=12:20`, `?hora=17:40` y `?hora=22:30` (con `&fecha=2026-12-02`
   si quieres el mismo día). Que el nombre se lea detrás del tejado y el monte, que el recorte de las hojas de la derecha
   y de la antena no deje halo, que de noche la casa no quede ni negra ni azul de más y que las ventanas parezcan
   encendidas y no pegadas.
2. **El mando**: los cuatro botones, el deslizador y arrastrar el cielo de lado (ratón y dedo). Ver cómo se tiñe la página.
3. **Ancho de ventana**: a 1280 y a 1920 de ancho (la foto se queda en 567 px con los bordes fundidos: ¿se nota pequeña?)
   y en el móvil (a su tamaño, recortada de lado).
4. **Bajar**: las capas que se separan, «Hoy, el sol en la casa», las fichas, «Si sales ahora» moviendo la salida, el pie.
5. `?revision` → **Sobria** (la tabla del sol mes a mes) y el foco con Tab.
6. La composición grande: `ref/prueba-grande.html` (foto ampliada SOLO para probar la maqueta; se verá blanda).
