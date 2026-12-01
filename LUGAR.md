# Lugar 3D · «La vuelta por Villajur»

La casa (`data/lugar-casa.json`), la vuelta a pie (`data/lugar-ruta.json`) y el módulo `lugar` de la sección `#lugar`
(agente Lugar 3D, 2026-12-01). Ficheros: `js/lugar.js`, `css/lugar.css`, `data/lugar-casa.json`, `data/lugar-ruta.json`,
`data/lugar-escena.json`, `img/lugar/` (46 ficheros, ~5 MB), `vendor/three-0.160.0.module.min.js` (Three.js r160, MIT,
copia propia), `scripts/lugar-*` y `ref/raw/lugar-*`. **`ref/raw/lugar-cache/` es la caché de descargas (~110 MB): no
debe ir al repo** (`.gitignore` con `ref/raw/lugar-cache/` antes del commit).

Sale del utillaje de Valles del Narcea (Bimeda, la vecina), Camín de Muniellos y La Portiella: mismo motor de relieve,
ortofoto, sombra del relieve, cielo y plan B. **Lo propio**: la cámara **camina a ras de suelo** (no vuela; nada de subir
el valle a Leitariegos, que es de Valles del Narcea), los **árboles sacados de las copas de la ortofoto** (con el color de
la estación de hoy: hoy, 1-dic, ramaje pardo), la casa de piedra con su **panera sobre pegollos**, las paradas que se
giran a mirar el molino y la iglesia, el plan B sobre la ortofoto y las **lajas que se apilan** como cargador.

**Nadie ha visto el 3D pintado.** No se prueba con Playwright pintando WebGL (reglas del PC): lo tiene que mirar Álvaro
en su Chrome (ver «Qué mirar»). Lo comprobado, en «Pruebas».

## La casa (`data/lugar-casa.json`) · Web la usa para OSRM y el mapa

| Dato | Valor | De dónde sale |
|---|---|---|
| Punto | **43,068783, −6,547027** | centro de la planta del edificio en el Catastro (INSPIRE `BU:Building`) |
| Cota | **578 m** | MDT05 del IGN en el centro |
| Catastro | **Q20401000PH97B** | `Consulta_DNPLOC` «LG PALACIU 10» (33818): residencial, 688 m² (vivienda 303 m² en planta baja, almacén 304 m² en semisótano y 81 m² en la primera), año 1920 |
| Su web | 43,068502, −6,546838 | **caen en «Palaciu 12», la casa de al lado, a 35 m** del centro de la suya (Catastro `Consulta_RCCOOR_Distancia`) |

- **El pueblo, en el Catastro, se llama PALACIU** (no hay vía «Palacio de Naviego»). Palaciu 10 cuadra con su dirección
  del aviso legal (Palacio de Naviego 10, 33818).
- **Planta** (342 m², en L): un bloque de 19 × 13 m con la cumbrera NE–SO (part5, 3 plantas, y casi todo part2, 2 plantas)
  y un ala de 11 × 5 m hacia el sureste (el resto de part2), más una franja adosada de 3 m al suroeste (part1, 3 y 4).
  El Catastro registra una sola parcela urbana del tamaño del edificio: **el jardín, el patio y la panera quedan fuera**.
- **Ortofoto PNOA** (z19, lámina en `ref/raw/lugar-casa-orto.png`): tejados de pizarra que cuadran con la planta (con
  el desplazamiento habitual de unos metros de los tejados en la foto), **el aparcamiento al suroeste** (con coches), **un
  césped cercado al sureste** con algo redondo y blanco (¿la zona infantil?) y **una construcción de tejado a cuatro
  aguas al este, fuera de la parcela: se toma por la panera** (a ojo, 16,4 m al este y 1,9 m al sur del centro).
- El Ríu Naviegu (OSM `way/217555365`) pasa a 126 m al ENE; el nodo «Palaciu de Naviegu» de OSM, a 27 m.
- `horizonte.grados`: 360 valores (ángulo del monte visto desde la casa, MDT05/MDT25 con curvatura y refracción). Mínimo
  5,6° hacia el norte (valle abajo), máximo 29,5° al OSO; al sureste, ~15–18°. El 3D y la frase del cielo dicen si el
  sol está detrás del monte para la casa.

## La vuelta (`data/lugar-ruta.json`) · si Web cita cifras, estas

Su web (página Entorno, literal): «la ruta circular, que va desde los apartamentos hacia el Camino Real, cogiendo el Paseo
de Villajur. Por el camino te vas a encontrar con una iglesia parroquial […] En ese mismo recorrido hay un centro de
alevinaje […] el molino de maquila de Villajur […] Desde allí, se atraviesa el monte para regresar».

| Dato | Valor |
|---|---|
| Largo | **1.590 m** (1,6 km), de la puerta a la puerta |
| Subida / bajada | **107 m / 95 m** (`desnivel_m` = 107, la subida) |
| Cotas | **552 m** (el puente de Villajur) – **631 m** (lo alto del monte) |
| Tiempo | **unos 30 min a pie**: estimado con la función de Tobler (≈ 5 km/h en llano), no medido |

| m | hito | fuente |
|---|---|---|
| 0 | **Apartamentos Sierra** (la salida, en la calle de Palacio a 17 m de la casa) | Catastro |
| 152 | Molino Dionisiu (a 31 m del camino) | IGN, Nomenclátor (BTN25) |
| 188 | Puente sobre el Naviego | OSM `way/83053795` (bridge) |
| 668 | Villajur | OSM `Viḷḷaxur` (hamlet); IGN `Vil.laxur` |
| 686 | **Molino de Villajur** (antiguo molino de maquila; hoy centro de alevinaje, según su web) | OSM `way/1448079465` (`man_made=watermill`); IGN «Molino Vichaxur», a 32 m |
| 752 | Puente de Villajur | OSM `way/83053785` (bridge) |
| 942 | **Iglesia de San Vicente de Naviego** («la iglesia parroquial» de su web) | OSM `node/13286251983` y su edificio; el Catastro `Q20802900PH97B` |
| 956 | Riegla de Naviegu (a 101 m) | OSM; IGN |
| 1.026 | Reguero de Vallelmonte (el camino lo cruza por un puente) | IGN (BTN25); «Regueiro de Aḷḷemonte» en OSM |
| 1.244 | **Por el monte** (entra en el bosque) | IGN, red de transporte |
| 1.590 | **Apartamentos Sierra** (llegada: el camino del monte acaba en su aparcamiento, a 33 m) | IGN |

**Cómo se armó** (`scripts/lugar-ruta.py`):

- **«Camino Real» y «Paseo de Villajur» no están en OpenStreetMap ni en el Nomenclátor del IGN** en esta zona. **No se
  rotula ningún tramo con esos nombres.** (OSM tiene un paraje `Camín Real` a 2,7 km al sur, cerca de Trasmonte: no es
  de esta vuelta.)
- **OSM no tiene ningún camino que vuelva de Riegla a Palacio por la orilla oeste** (solo uno de 10 km por el monte de
  arriba). **La red de transporte del IGN** (Información Geográfica de Referencia · Redes de Transporte, WFS INSPIRE
  `tn-ro:RoadLink`, CC BY 4.0) **sí**: un camino por los prados y otro que **atraviesa el monte** (el bosque al oeste de
  Palacio) y **acaba en el aparcamiento de la casa**. Con ese se cierra la vuelta, como dice su web.
- El trazado es el **camino más corto por la red del IGN** que pasa, en este orden, por: la salida → el puente de Palacio
  → el Molino de Villajur → el puente de Villajur → la iglesia → la llegada por el monte. Penaliza repetir lo andado.
- **Cada tramo lleva su fuente** (`tramos`): `osm+ign` (también en OSM, a menos de 8 m) del m 0 al 1.242 y algún trozo más;
  `ign` (solo en el IGN) en el monte: 1.244–1.354 y 1.394–1.560.
- **Orden**: su web nombra la iglesia antes que el molino, pero dice que «desde allí» (el molino) se atraviesa el monte
  para volver. Se ha seguido eso: **ida por la orilla este (Villajur y el molino), vuelta por la iglesia y el monte**.
- **Lo que no se dibuja**: entre la salida (calle, al noreste de la casa) y la llegada (aparcamiento, al suroeste) está la
  propia casa; no se inventa un camino que los una.
- Cotas: MDT05 cada 2 m, suavizado ±10 m. La ruta, adelgazada (Douglas-Peucker a 0,6 m) con un punto cada 8 m como mucho.

## Qué hace el 3D

Un paseo que avanza con el scroll (escenario `position: sticky` dentro de una pista de 700 vh, 560 en el móvil; sin GSAP
ni secuestro del scroll; botón **«Saltar la vuelta»**, lo primero que encuentra el teclado, y «Ver el plano»).

| Scroll | Cámara |
|---|---|
| 0 – 7,5 % | **La casa**: desde el césped del sureste, a la altura de los ojos, mirando el ala de piedra y la panera; luego sube por encima de la calle y baja a la salida del camino |
| 7,5 – 93,5 % | **Camina**: 7 m detrás del paso, a 2,3 m sobre el suelo, mirando 22 m por delante (camino suavizado). Se para y se gira en el puente de Palacio, el **molino**, la **iglesia** y la entrada del monte. Nunca dentro de una casa (los rectángulos del Catastro, la casa y la panera la apartan) |
| 93,5 – 100 % | **La llegada**: se levanta sobre el aparcamiento (~26 m) y mira la casa, la panera y el valle hacia Villajur |

- **El marcador**: los **metros andados** en grande, «andados de 1,59 km · 561 m de altura», el hito (con su detalle) y
  «Siguiente: …, a 66 m». Abajo a la izquierda, **el plano pequeño** de la vuelta (norte arriba, el río en azul, lo
  andado en el color del trazo, cada hito un botón que lleva a él).
- **Rótulos**: los hitos que quedan a menos de 320 m por delante (5 a la vez; 3 en el móvil), el río Naviego, los
  pueblos de OSM y las cumbres del Nomenclátor del IGN (si el relieve no las tapa), la casa al principio y al final.
- **Relieve** a escala real: MDT05 remuestreado a 2 m en la caja de 1,5 × 1,5 km de la vuelta (4 m en el móvil y en
  `?ligera`), a 20 m en el valle (7,5 × 7,5 km; 40 m en el móvil) y MDT25 a 250 m en un anillo de 39,5 km. Malla en
  teselas de 100 m: **2 m a menos de 75 m del camino**, 4 m hasta 220, 10 m el resto (4/10/20 en el móvil); el valle en
  teselas de 500 m (20/50/100 m; 50/100/250 en el móvil).
- **Ortofoto PNOA**: el valle a ~3,7 m/px; la caja de la vuelta a 1 m/px y, según avanza la cámara, los **17 bloques de
  250 m** junto al camino a 0,24 m/px (0,49 en el móvil). En la ortofoto de cerca se han borrado los tejados (las casas
  van en 3D).
- **Árboles**: 13.113 (los que quedan a menos de 450 m del camino; 2.491 a menos de 120 m). Salen de la ortofoto: copas
  = verde, oscuro o con textura; un árbol cada ~5 m en el bosque y en los máximos de las copas sueltas. **Radio de la
  copa medido; altura aproximada** (≈ 2,4 × radio + 3 m, de 5 a 19 m). Color: el de su copa en la foto de verano, teñido
  según la fecha (hoja nueva, verde, ocre, ramaje pardo de noviembre a marzo; las copas muy oscuras, perennes, cambian
  poco). En el escritorio, los cercanos con más caras y tronco; los lejanos, más simples. En el móvil, solo los de menos
  de 140 m.
- **Casas**: 193 partes de edificio del Catastro con su altura (2,75 m por planta) y el color del tejado de la ortofoto;
  muros de piedra genéricos (no son de foto). La iglesia, más alta y de piedra clara; el molino (OSM, no está en el
  Catastro), bajo.
- **El camino**: una cinta de 1,8 m sobre la malla; lo andado en el color del trazo, lo que queda en claro; una marca
  redonda donde va el paso. **El río y el arroyo**: cintas de agua de OSM (5,2 y 1,8 m).
- **El cielo de ahora** (`Sierra.ahora()`, con `?fecha=` y `?hora=`): sol (NOAA) y luna (SunCalc) con su fase, color del
  cielo y de la luz, estrellas, **sombra del relieve** calculada en el navegador (300 × 300 celdas de 25 m; 150 en el
  móvil), mapa de sombras de casas y árboles alrededor de la cámara (±70 m, se rehace cada 12 m de paseo) y, de noche,
  las ventanas de la casa encendidas y los dos faroles de la puerta con halo dibujado.
- **La estación de hoy**: tinte del prado (la ortofoto es de verano) y color de los árboles; nieve dibujada en las
  cumbres por encima de unos 1.450 m en diciembre (aproximada). Lo dice el plan B.

### La casa en 3D · a ojo desde sus fotos

- **El bloque grande** (19 × 13 m): planta baja de piedra y arriba **revoco blanco con carpinterías de castaño** (la
  casa blanca de `Panera-de-Casa-Sierra.jpg`, `at-sierra-exteriores-17.jpg` y `home-x.jpg`), dos plantas sobre el suelo
  de arriba y el semisótano que asoma por el lado de abajo; tejado de losa a dos aguas con la cumbrera NE–SO (la
  ortofoto), alero sobre vigas de castaño, chimenea de piedra. Ventanas repartidas a ojo.
- **El ala del sureste** (11 × 5 m): **la casa de lajas de pizarra** del logo y de `home-3.jpg`, `at-sierra-exteriores-1.jpg`
  y la foto de noche: una planta y bajo cubierta, **alero ancho sobre vigas de castaño** que asoman, en el hastial del
  césped **la puerta de dos hojas con sus dos faroles**, una ventana y **el ventanuco del desván**; en el lado largo, otra
  puerta y dos ventanas, con el caminito de lajas delante.
- **La franja adosada** al suroeste: piedra, más baja.
- **La panera** (`Panera-de-Casa-Sierra.jpg`, `panera-apartamentos-sierra.jpg`, `home-2.jpg`): **seis pegollos de piedra
  con su muela**, la caja de tablas de castaño, **el corredor con balaústres** alrededor, el tejado de losa a cuatro aguas
  y la escalera de piedra; sobre el patio enlosado. **Su sitio y su tamaño son a ojo** (la construcción de tejado a cuatro
  aguas de la ortofoto).
- **Qué parte es de piedra y cuál de revoco, el número y el sitio de las ventanas y la escalera de la panera son
  suposiciones** razonadas con las fotos: decir qué no se parece, con una captura.

### Plan B (en el mismo hueco)

**La vuelta sobre la ortofoto** (norte arriba, 626 × 706 m, imagen del IGN con el color algo apagado): el río y el arroyo
en azul, el camino en claro (lo recorrido en el color del trazo), **los hitos numerados** (la casa, un rombo), el norte y
una escala de 100 m. Al lado: **«Recorre la vuelta»** (deslizador con teclado; «686 m de 1,59 km · 554 m de altura · en
Molino de Villajur»), **el perfil** (cotas exageradas) y **la lista de hitos** (botones). Encima, cuatro cifras (1,6 km ·
30 min · 107 m de subida · 552–631 m). Debajo, el cielo de ahora y la estación.

| Caso | Qué se ve |
|---|---|
| Escritorio con WebGL2 | la pista del 3D desde el principio; mientras carga, **las lajas que se apilan**; se enseña el 3D cuando han llegado el relieve, las ortofotos y la primera sombra (o a los 9 s) |
| Móvil (≤ 820 px o puntero grueso) o ahorro de datos | plan B + botón **«Ver la vuelta en 3D»** (Three.js y las imágenes del 3D no se piden hasta pulsar) |
| `?ligera` | el 3D con la calidad del móvil (relieve a 4/40 m, ortofotos pequeñas, árboles a menos de 140 m, sin antialias) |
| `prefers-reduced-motion`, `movimiento: false`, densidad `'sobria'` (también por `sierra:densidad`), sin WebGL2, `?sin-webgl` | plan B, sin botón |
| `navigator.webdriver` (Playwright) | plan B siempre; `?lugar=3d` lo fuerza (solo para pruebas, nunca con WebGL de verdad) |
| Calidad automática | si los fotogramas pasan de 30 ms: DPR 1; si sigue, sin mapa de sombras y DPR 0,8; si sigue, el 40 % de los árboles lejanos |
| Si falla la carga o se pierde el contexto | vuelve solo al plan B |

## Para Web

1. **Cargar**: `css/lugar.css` en el `<head>` y `js/lugar.js` con `defer`, después de `js/ahora.js` (ya está así en
   `index.src.html`). **Three.js no lo cargas tú**: `lugar.js` lo pide con `import()` a
   `vendor/three-0.160.0.module.min.js` solo cuando hace falta. Sin import map, sin CDN.
2. **Montar**: `Sierra.lugar.montar(el, { movimiento, densidad, webgl })` → `{ destruir(), estado(), ver3d(), verPlano(),
   irA(m) }`. `irA(m)` lleva el paseo (o el cursor del plano) a esos metros. Escucha `sierra:densidad` (`'sobria'` →
   plan B sin botón) y `sierra:resize`.
3. **Al montar, el plan B sustituye a tu respaldo** dentro del mismo div (y lo repone al destruir). Para `verificar.mjs`,
   sin pintar WebGL: `[data-modulo="lugar"][data-montado="1"]`, `[data-modo="plano"]` (con `navigator.webdriver` siempre
   es el plan B), `.lv__plano-svg`, `.lv__p-hito` (10) y `.lv__lista li` (10).
4. **Clases**: la raíz es `.lv` y todo lo mío lleva `lv__` (tú usas `lugar__cab`, `lugar__cifras` y `lugar__respaldo`:
   no se pisan).
5. **A sangre**: el módulo ocupa todo el ancho; el plan B y las fuentes se alinean con tu titular (`max-width: var(--ancho)`,
   `padding-inline: var(--gutter)`).
6. **Sticky**: `top: var(--cabecera)`. Ningún antepasado de `[data-modulo="lugar"]` puede llevar `overflow` (salvo
   `overflow-x: clip` en `html`/`body`) ni `transform`/`filter`.
7. **Variables que lee** (las de `#lugar`): `--fondo`, `--superficie`, `--texto`, `--texto-suave`, `--linea`, `--marca`,
   `--foco`, `--gutter`, `--ancho`, `--cabecera`, `--radio-btn`, `--letra-titular`, `--letra-texto`, `--letra-cifras`.
   **El granate `#6D2A13` no se lee sobre la pizarra**: para trazos, botones y el camino andado uso `--lugar-trazo`
   (respaldo `#d98a64`, terracota clara; texto sobre él `#1b1d20`) y `--lugar-trazo-texto` (`#e9a582`). Si quieres otro
   tono derivado de la marca, defínelos en `#lugar`. Dentro del escenario 3D los colores son fijos (texto claro con velos).
8. **Cifras para tus textos**: 1,6 km (1.590 m), 107 m de subida (`desnivel_m`), unos 30 min a pie (estimado), de 552 a
   631 m. **Tu cabecera dice «al Camino Real que une las aldeas por el Paseo de Villajur»**: es como lo cuenta su web,
   pero esos nombres no están en ningún mapa; mejor «como lo cuenta su web» o sin ellos.

## Qué mirar (Álvaro, en su Chrome)

Servidor en la carpeta de la web (`python -m http.server 8982`) y abrir
**`http://localhost:8982/scripts/lugar-prueba.html?fps`** (solo el módulo) o la página de Web.

1. **Que se pinte** y la consola sin `Shader Error`. Con `?fps`, si la calidad baja sola a 1, 2 o 3, va justo.
2. **La casa** (el primer 7 % del scroll): desde el césped, el ala de piedra con la puerta y sus faroles, el bloque blanco
   detrás y **la panera** a la derecha. **Es a ojo**: decir qué no se parece (sitio de la panera, qué es piedra y qué
   blanco, ventanas), con una captura.
3. **El paseo**: que la cámara no maree, no atraviese casas ni la panera, que el suelo (ortofoto a 0,24 m/px) no se vea
   borroso de cerca y que **los árboles** parezcan un bosque y no bolas. Si sobran o tapan el camino, decirlo.
4. **Las paradas**: el molino de Villajur y la iglesia de Riegla, con su rótulo, la cámara girada hacia ellos.
5. **La luz y la estación**: `?fecha=2026-12-21&hora=16:30` (sol bajo, el valle en sombra), `?hora=13:00`, `?hora=22:30`
   (estrellas, luna, ventanas y faroles); `?fecha=2026-07-15` (verano, árboles verdes), `?fecha=2026-10-20` (otoño, ocres)
   y hoy (ramaje pardo). Si el color de los árboles queda falso, se cambia en `estacionDe()` (`hojas`).
6. **Móvil real**: el plan B, el botón «Ver la vuelta en 3D», que el scroll no se trabe y que los botones no tapen el
   marcador. `?ligera` en escritorio da la calidad del móvil.
7. Si va a menos de 5 fps: Chrome sin aceleración por hardware (`chrome://settings/system`).

## Trampas (y lo que no era como se suponía)

- **Las coordenadas de su web no son las de la casa**: caen en Palaciu 12, el vecino, a 35 m.
- **«Palacio de Naviego» no existe en el callejero del Catastro**: es `LG PALACIU`.
- **El molino de Villajur no está en el Catastro** (la parte más cercana, a 39 m): su planta es la de OSM.
- **OSM no cierra la vuelta**; la red de transporte del IGN sí (el WFS `servicios.idee.es/wfs-inspire/transportes`,
  `tn-ro:RoadLink`, con `bbox` en orden lat,lon y `urn:ogc:def:crs:EPSG::4258`). Sus tramos no tienen nombre ni tipo en
  el mismo objeto (van en otros objetos INSPIRE): por eso no se dice si es pista o senda.
- **El camino del IGN pasa a ~4 m de la panera** (en la ortofoto, la calle está unos metros más al este): la cámara tiene
  una caja alrededor de la panera y de cada casa que la aparta.
- **La caja del MDT05** (`CAJA` en `lugar-comun.py`) se agrandó a mitad de trabajo: los `mdt*.tif` se guardan por nombre,
  no por caja (ahora `mdt5c-*` y `mdt25c-*`).
- **Overpass**, intermitente (502 y tiempos agotados; respondió `maps.mail.ru` u `overpass-api.de` al tercer intento): la
  vuelta usa la API principal (`/api/0.6/map`, dos peticiones).
- **Copas en la ortofoto**: las sombras largas de los árboles sobre el prado también salen verdes y oscuras: algún árbol
  de más al noroeste de los árboles sueltos.
- `Viḷḷaxur`, `Peneḷḷada`… llevan «ḷ» (U+1E37): en los rótulos se usa el `name:es` de OSM si lo hay y, si no, el nombre
  de su web (Villajur).

## Pruebas (`node scripts/lugar-prueba.mjs`; una sola prueba de Playwright a la vez, sin pintar WebGL)

**78 bien, 0 mal** (2026-12-01). Un solo Chromium con `--disable-3d-apis --disable-webgl --disable-gpu`, 1280×800 y
390×844, escala 1; `reducedMotion: 'reduce'` salvo en el paseo. `--sin-navegador` hace solo las partes 1 y 2.

1. **Funciones puras** (Node, `vm`): el sol del 21-jun a mediodía (70,37°), la frase del cielo con el horizonte de la
   casa («a las 09:10 el sol está a 4°, todavía detrás del monte»), la estación y el color de los árboles por fecha, la
   interpolación, `hitoEn`, la sombra del relieve con un muro de prueba y el cargador de lajas.
2. **Datos**: los contratos de `lugar-casa.json` y `lugar-ruta.json`; la casa es Palaciu 10 y su web cae en Palaciu 12
   a 35 m; la vuelta suma 1.587 m (1.590 declarados), sale a 17 m y vuelve a 33 m de la casa, sin huecos de más de 8,1 m;
   los hitos en su orden y ninguno llamado «Camino Real» ni «Paseo de Villajur»; alturas, ortofotos y paseo; pesos: 3D
   escritorio 4,5 MB (los bloques se piden según avanza), móvil/`?ligera` 2,5 MB, plan B 0,8 MB.
3. **Plan B** (sin WebGL): monta sin pedir Three.js; la ortofoto, el camino, el río y los 10 hitos numerados; cifras;
   el deslizador («685 m de 1,59 km · 554 m de altura · en Molino de Villajur»); la lista; el cielo y la estación de
   `?fecha=2026-12-01&hora=10:30`; créditos; sin texto apagado con opacidad; sin scroll horizontal; `destruir()`.
4. **Escena 3D con un renderizador falso que no pinta** (Three.js de verdad, `?lugar=3d`): sin NaN; ~1,0 M triángulos y
   94 mallas en escritorio (0,30 M en el móvil y en `?ligera`); 571 piezas de la casa, 15 ventanas con luz y 2 faroles,
   194 casas, 13.113 árboles; la cámara empieza en el césped a 1,6 m del suelo; andando va **de 1,4 a 5,8 m sobre la
   malla y nunca dentro de una casa** (los 501 fotogramas clave); lo andado y el hito en el m 165, 400, 687, 943, 1.100 y
   1.400; las paradas rotulan el molino y la iglesia; al final, «De vuelta en casa»; los árboles cambian de color con la
   fecha; de noche se encienden las ventanas; «Saltar la vuelta» con teclado; fuera de pantalla no pinta; «Ver el
   plano»; móvil con botón (no pide Three.js ni el relieve antes de pulsar) y relieve a 4/40 m; `?ligera`.
5. **Three.js contra un contexto WebGL de pega** (sin GPU): recorre la escena sin avisos; 17 programas, 31 shaders; el
   texto final de los shaders (sombra del relieve en las dos luces direccionales, estación en el suelo, árboles
   instanciados) queda en `ref/raw/lugar-cache/shaders/` **sin compilar**: un error de GLSL solo se vería en un
   navegador con GPU.

## Pendiente

- Que Álvaro lo vea pintado (nadie lo ha visto).
- La panera y el reparto piedra/revoco de la casa son a ojo: corregir con sus capturas en `js/lugar.js` («LA CASA»).
- Preguntar a Ángela por dónde va de verdad la vuelta (si coincide con el trazado del IGN, y si «el Camino Real» y «el
  Paseo de Villajur» son la orilla este del Naviego).
- Los 30 min son estimados (Tobler): «unos 30 min».
- `.gitignore` con `ref/raw/lugar-cache/` antes del commit (caché de ~110 MB).

## Fuentes y licencias

- **Relieve** MDT05/MDT25 y **ortofoto** PNOA: © Instituto Geográfico Nacional, **CC BY 4.0** (`servicios.idee.es`,
  `www.ign.es/wmts/pnoa-ma`).
- **Caminos**: Información Geográfica de Referencia · Redes de Transporte (IGN/CNIG), **CC BY 4.0**; © colaboradores de
  **OpenStreetMap, ODbL**.
- **Nombres**: OpenStreetMap (ODbL) y Nomenclátor Geográfico Básico de España (IGN, CC BY 4.0, `api-features.ign.es`).
- **Edificios y la casa**: © Dirección General del Catastro (Sede Electrónica, uso libre con cita).
- **Three.js** r160: MIT.
- Las fotos de la casa (su web) solo se han mirado para modelar a ojo: no viajan al 3D.
