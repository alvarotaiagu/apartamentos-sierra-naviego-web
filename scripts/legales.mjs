/* Genera los *.src.html de las páginas legales y el 404 con una plantilla común (receta de Valles del Narcea).
   Uso: node scripts/legales.mjs  (después, node construir.mjs)
   Titular: el de su aviso legal de 2021 (ref/DATOS-SIERRA.md), marcado «por confirmar». Solo castellano; noindex. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/sierra.json'), 'utf8'));
const C = D.contacto, T = D.titular, LG = D.lugar;
const TEL = `<a href="tel:${C.telefono.tel}">${C.telefono.texto}</a>`;
const CORREO = `<a href="mailto:${C.correo}">${C.correo}</a>`;
const MARCADO = '<span class="hueco">(tomado de su aviso legal de 2021, por confirmar)</span>';

const TITULAR = `<dl>
  <dt>Titular</dt><dd>${T.nombre} ${MARCADO}</dd>
  <dt>NIF</dt><dd>${T.nif} ${MARCADO}</dd>
  <dt>Domicilio</dt><dd>${LG.calle}, ${LG.cp} ${LG.municipio} (${LG.provincia})</dd>
  <dt>Nombre comercial</dt><dd>${D.nombre}</dd>
  <dt>Teléfono</dt><dd>${TEL}</dd>
  <dt>Correo</dt><dd>${CORREO}</dd>
  <dt>Registro de turismo</dt><dd><span class="hueco">por confirmar</span></dd>
</dl>
<p class="aviso">PENDIENTE: el titular y el NIF son los que publica su aviso legal (actualizado el 07/06/2021); el número de registro de turismo no consta. Esta web es una propuesta que nadie ha encargado todavía: hay que confirmarlo todo con la casa antes de publicar.</p>`;

const paginas = {
  'aviso-legal': {
    titulo: 'Aviso legal',
    cuerpo: `
<p>En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), estos son los datos del titular de esta web:</p>
${TITULAR}
<h2>Uso de la web</h2>
<p>Esta web informa sobre ${D.nombre}, tres apartamentos rurales en Palacio de Naviego (Cangas del Narcea, Asturias). La disponibilidad, los precios y las condiciones de cada estancia los confirma la casa en su motor de reservas, por teléfono, por WhatsApp o por correo.</p>
<p>El calendario de «Ver fechas» es una <b>demostración</b> de cómo funcionaría un motor de reservas: los días ocupados y los precios son de ejemplo, no reserva nada, no envía nada y no pide datos personales. «Reservar de verdad» lleva a la ficha de cada apartamento en la web de la casa. Los botones de WhatsApp y de correo solo abren tu aplicación con un mensaje ya escrito; lo envías tú si quieres.</p>
<h2>Propiedad intelectual</h2>
<p>Las fotos son las que la casa publica en su web; las de dentro llevan un retoque de color común. El nombre de piedra de la portada no es una foto: cada laja está dibujada por ordenador con un material de pizarra generado, sobre la forma de las letras de la tipografía Anybody.</p>
<p class="aviso">PENDIENTE: confirmar con la casa el uso de sus fotos y pedirle las originales, a más tamaño.</p>
<p>Las carreteras, los pueblos y las rutas son de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL, <a href="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</a>), con el enrutador OSRM. La casa está situada sobre la cartografía del Catastro (Dirección General del Catastro). La física de la portada usa Matter.js (licencia MIT).</p>
<p>Las letras Anybody y Onest se usan con su licencia libre (SIL Open Font License) y van alojadas en esta misma web. Los iconos son de Phosphor (licencia MIT).</p>
<h2>Enlaces</h2>
<p>Los enlaces a la web de la casa, a Google Maps, a WhatsApp y al restaurante se abren en otra pestaña y llevan a servicios que no dependen de esta web.</p>`,
  },
  privacidad: {
    titulo: 'Política de privacidad',
    cuerpo: `
<h2>Quién es el responsable</h2>
${TITULAR}
<h2>Qué datos se tratan</h2>
<p>Esta web no tiene formularios, no pide datos personales y no los guarda. Si llamas, escribes por WhatsApp o por correo, o reservas en el motor de la web de la casa, los datos que des (nombre, teléfono, correo, fechas) se usan solo para contestarte y, si reservas, para gestionar la estancia.</p>
<h2>Por qué y durante cuánto tiempo</h2>
<p>Para atender tu consulta o tu reserva (base legal: tu petición y, si reservas, el contrato). Se guardan mientras dure la relación y lo que obligue la ley.</p>
<h2>Con quién se comparten</h2>
<p>Con nadie, salvo lo que obliga la ley (el registro de viajeros). Si escribes por WhatsApp, ese servicio es de Meta y tiene su propia política.</p>
<h2>Tus derechos</h2>
<p>Puedes pedir el acceso, la rectificación, la supresión, la oposición, la limitación o la portabilidad de tus datos escribiendo a ${CORREO} o llamando al ${TEL}. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es">aepd.es</a>).</p>
<h2>Lo que guarda esta web en tu navegador</h2>
<p>Una sola cosa: <code>sierra-cookies</code> en el almacenamiento local, para recordar que ya has visto el aviso de cookies. Más detalles en <a href="cookies.html">cookies</a>.</p>
<p class="aviso">PENDIENTE: revisar con la casa (y con quien lleve su protección de datos) antes de publicar.</p>`,
  },
  cookies: {
    titulo: 'Política de cookies',
    cuerpo: `
<p>Esta web no usa cookies propias de análisis ni de publicidad.</p>
<h2>Lo que se guarda en tu navegador</h2>
<ul>
  <li><b>sierra-cookies</b> (almacenamiento local): recuerda que has visto el aviso, para no enseñártelo en cada visita. Es técnica y no caduca sola; puedes borrarla desde tu navegador.</li>
</ul>
<h2>Servicios de terceros</h2>
<ul>
  <li><b>Google Maps</b>: el mapa de «Cómo llegar» solo se carga si pulsas «Ver el mapa». A partir de ese momento, Google puede poner sus cookies.</li>
  <li><b>La web de la casa, las rutas de Google Maps, WhatsApp y el restaurante</b>: los enlaces abren esos servicios en otra pestaña; hasta que los pulsas, no se carga nada suyo.</li>
</ul>
<h2>Las letras, el muro y el 3D</h2>
<p>Las letras, el muro de lajas de la portada (y su física), la hilada de distancias, el calendario y la escena en 3D se sirven desde esta misma web y se dibujan en tu navegador: no ponen cookies.</p>
<p>Puedes volver a ver el aviso desde «Preferencias de cookies», en el pie de la página.</p>
<p class="aviso">PENDIENTE: si la escena en 3D de «La vuelta por Villajur» pide datos a otro servicio, añadirlo aquí. Ver LUGAR.md.</p>`,
  },
  accesibilidad: {
    titulo: 'Declaración de accesibilidad',
    cuerpo: `
<p>El titular se compromete a que esta web sea accesible conforme a la norma UNE-EN 301 549 (nivel AA de las WCAG 2.1).</p>
<h2>Situación de cumplimiento</h2>
<p class="aviso">PENDIENTE: completar tras la revisión de accesibilidad previa a la publicación.</p>
<p>La web se ha construido para poder usarse entera con el teclado y con lector de pantalla: contrastes de al menos 4,5:1 en el texto, foco visible, textos alternativos en las fotos, el muro de la portada con dos botones («Empujar el muro» y «Recolocar»), la hilada de distancias con flechas, el calendario con flechas, y animaciones que se quitan si tu sistema pide reducir el movimiento (entonces el muro sale ya montado y quieto). El muro, la hilada y el 3D son un apoyo: la información está también en el texto y en tablas.</p>
<h2>Contenido de terceros</h2>
<p>El mapa de Google y el motor de reservas de la web de la casa no dependen de esta web: su accesibilidad es la de sus servicios.</p>
<h2>Contacto</h2>
<p>Si encuentras una barrera, llama al ${TEL} o escribe a ${CORREO}. Te daremos la información en un formato accesible.</p>`,
  },
};

const cabeza = (titulo) => `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} · Apartamentos Sierra</title>
<link rel="stylesheet" href="css/fuentes.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/legal.css">
<link rel="icon" href="marca/favicon.svg" type="image/svg+xml">
<link rel="icon" href="marca/favicon-32.png" sizes="32x32" type="image/png">
</head>`;
const MARCA = '<a class="legal-marca marca" href="./" aria-label="Apartamentos Sierra: a la portada"><!--marca--></a>';

for (const [nombre, p] of Object.entries(paginas)) {
  fs.writeFileSync(path.join(RAIZ, `${nombre}.src.html`), `${cabeza(p.titulo)}
<body>
<!--simbolos-->
<header class="legal-cab">
  <div class="env">
    ${MARCA}
    <a class="volver" href="./">Volver a la portada</a>
  </div>
</header>
<main class="legal">
  <div class="env">
    <h1>${p.titulo}</h1>
${p.cuerpo}
  </div>
</main>
<footer class="legal-pie">
  <div class="env">
    <a href="aviso-legal.html">Aviso legal</a>
    <a href="privacidad.html">Privacidad</a>
    <a href="cookies.html">Cookies</a>
    <a href="accesibilidad.html">Accesibilidad</a>
  </div>
</footer>
</body>
</html>
`);
  console.log(`${nombre}.src.html`);
}
// el 404: una laja suelta en el suelo y la vuelta a la portada
fs.writeFileSync(path.join(RAIZ, '404.src.html'), `${cabeza('Página no encontrada')}
<body class="no-hay">
<!--simbolos-->
  <main class="no">
    <svg class="no__lajas" viewBox="-1 0 46 40" aria-hidden="true" focusable="false"><use href="#laja-menu"/></svg>
    <h1>A este muro le falta una laja</h1>
    <p>La página que buscas no existe o ha cambiado de sitio. La casa sigue donde estaba: en Palacio de Naviego, en Cangas del Narcea.</p>
    <p class="no__acc"><a class="btn btn--marca" href="./#reservar">Ver fechas</a><a class="btn btn--linea" href="./">Volver a la portada</a></p>
  </main>
</body>
</html>
`);
console.log('404.src.html');
