/* ------------------------------------------------------------------
   Apartamentos Sierra · versión B «La casa a esta hora» · lo común de la página (receta de ../../js/main.js)
   - Monta los módulos con su respaldo al acercarse (900 px): «Si sales ahora» (Sierra.salir) y el simulador
     (Sierra.reserva). Contrato: Sierra.<mod>.montar(el, { movimiento, densidad }) → { destruir() }.
   - Cabecera, menú móvil, capas de la portada que se separan al bajar, índice de los apartamentos, visor de fotos (por
     NOMBRE), «Ver fechas» de cada apartamento, mapa a petición, copiar las coordenadas, cookies, foco con forma de
     hastial y el MANDO DE MAQUETA (bloque 11; no viaja al cliente).
   La hora y la luz: js/arranque.js (en línea) y js/hora.js. Sin GSAP ni Lenis.
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  const raiz = document.documentElement;
  const quieto = raiz.classList.contains('quieto');
  const motion = !quieto;
  const sobria = () => raiz.classList.contains('densidad-sobria');
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const V = (window.Sierra = window.Sierra || {});
  const anno = $('#anno');
  if (anno) anno.textContent = (V.ahora ? V.ahora() : new Date()).getFullYear();
  // el resize de la barra del móvil (mismo ancho, poca altura) no rehace NADA
  let anchoVista = innerWidth, altoVista = innerHeight;
  const esBarra = () => innerWidth === anchoVista && Math.abs(innerHeight - altoVista) < 160;

  /* ============ 1. ir a un sitio ============ */
  const cabAlto = () => ($('#cab') ? $('#cab').offsetHeight : 64);
  const irA = (sel) => {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return;
    const esSeccion = el.matches('main > section');
    const y = el.getBoundingClientRect().top + scrollY - (esSeccion ? 0 : cabAlto() + 12);
    scrollTo({ top: Math.max(0, y), behavior: quieto ? 'auto' : 'smooth' });
  };

  /* ============ 2. cabecera: fondo al bajar y la sección que se ve ============ */
  const cab = $('#cab');
  const enlaces = $$('.cab__nav a');
  const secciones = enlaces.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  let actual = null;
  function pintarCabecera() {
    cab.classList.toggle('sc', scrollY > 24);
    const y = cabAlto() + altoVista * 0.25;
    let sec = null;
    for (const s of secciones) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) sec = s; }
    if (sec !== actual) {
      actual = sec;
      enlaces.forEach((a) => { if (sec && a.getAttribute('href') === '#' + sec.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    }
  }

  /* ============ 3. módulos ============ */
  const montados = new Map();
  const opciones = () => ({ movimiento: motion, densidad: sobria() ? 'sobria' : 'hora' });
  function montarModulo(el) {
    if (montados.has(el)) return;
    const mod = V[el.dataset.modulo];
    const respaldo = el.innerHTML;
    if (!mod || typeof mod.montar !== 'function') { el.classList.add('sin-modulo'); return; }
    try {
      const inst = mod.montar(el, opciones());
      montados.set(el, { inst, respaldo });
      el.dataset.montado = '1';
    } catch (er) {
      console.warn('Módulo ' + el.dataset.modulo + ': se queda el respaldo', er);
      el.innerHTML = respaldo; el.classList.add('sin-modulo');
      montados.set(el, { inst: null, respaldo });
    }
  }
  function remontarTodos() {
    [...montados].forEach(([el, { inst, respaldo }]) => {
      try { inst && inst.destruir && inst.destruir(); } catch (er) { console.warn(er); }
      el.innerHTML = respaldo; delete el.dataset.montado; el.classList.remove('sin-modulo');
      montados.delete(el); montarModulo(el);
    });
  }
  const mods = $$('[data-modulo]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); montarModulo(e.target); } }), { rootMargin: '900px 0px' });
    mods.forEach((el) => io.observe(el));
  } else mods.forEach(montarModulo);

  /* ============ 4. menú ============ */
  const btnMenu = $('#menu-btn'), menu = $('#menu-movil');
  const cerrarMenu = () => { document.body.classList.remove('menu'); btnMenu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); };
  btnMenu.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu');
    btnMenu.setAttribute('aria-expanded', String(abierto));
    menu.setAttribute('aria-hidden', String(!abierto));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { cerrarMenu(); btnMenu.focus(); } });

  /* ============ 5. la portada: capas que se separan al bajar (el nombre se queda atrás, el cielo más) ============ */
  const portada = $('#portada');
  function capas() {
    if (!portada || quieto) return;
    const y = Math.min(scrollY, portada.offsetHeight);
    portada.style.setProperty('--desliza', y.toFixed(1));
  }

  /* ============ 6. el índice de los apartamentos marca el que se ve ============ */
  const indice = $$('.aptos__indice a');
  const fichas = $$('.apto');
  const marcarApto = () => {
    if (!fichas.length) return;
    let id = fichas[0].id;
    for (const f of fichas) if (f.getBoundingClientRect().top <= innerHeight * 0.45) id = f.id;
    indice.forEach((a) => a.classList.toggle('es-actual', a.getAttribute('href') === '#' + id));
  };
  marcarApto();

  /* ============ 7. el visor de fotos: se abre por el NOMBRE de la foto ============ */
  const visor = $('#visor'), vImg = $('#visor-img'), vPie = $('#visor-pie'), vCuenta = $('#visor-cuenta');
  const SERIES = (() => { try { return JSON.parse($('#datos-visor').textContent); } catch (e) { return {}; } })();
  const NOMBRE = { casa: 'La casa', era: 'La Era', parreiro: 'El Parreiro', pradin: 'El Pradín' };
  let serie = null, pos = 0, volverA = null;
  function verFoto() {
    const f = serie.fotos[pos];
    vImg.src = `img/fotos/${f.n}-${f.anchos[f.anchos.length - 1]}.webp`;
    vImg.alt = f.alt; vImg.dataset.nombre = f.n;
    vImg.width = f.w; vImg.height = f.h;
    vPie.textContent = f.alt;
    vCuenta.textContent = `${NOMBRE[serie.grupo] || ''} · ${pos + 1} de ${serie.fotos.length}`;
  }
  function abrirVisor(nombre, desde) {
    if (!visor || typeof visor.showModal !== 'function') return false;
    serie = null;
    for (const [grupo, fotos] of Object.entries(SERIES)) {
      const i = fotos.findIndex((f) => f.n === nombre);
      if (i >= 0) { serie = { grupo, fotos }; pos = i; break; }
    }
    if (!serie) return false;
    volverA = desde; verFoto(); visor.showModal();
    return true;
  }
  if (visor) {
    visor.addEventListener('click', (e) => {
      const p = e.target.closest('[data-visor-paso]');
      if (p) { pos = (pos + +p.dataset.visorPaso + serie.fotos.length) % serie.fotos.length; verFoto(); return; }
      if (e.target.closest('[data-visor-cerrar]') || e.target === visor) visor.close();
    });
    visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pos = (pos + (e.key === 'ArrowRight' ? 1 : -1) + serie.fotos.length) % serie.fotos.length; verFoto(); } });
    visor.addEventListener('close', () => { serie = null; if (volverA) volverA.focus({ preventScroll: true }); });
  }

  /* ============ 8. enlaces internos y «Ver fechas» de cada apartamento ============ */
  V.reservar = function (apto) {
    const el = $('[data-modulo="reserva"]');
    if (el && !montados.has(el)) montarModulo(el);
    const m = el && montados.get(el);
    if (apto && m && m.inst && m.inst.apto) m.inst.apto(apto);
    cerrarMenu(); irA('#reservar');
  };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const v = e.target.closest('[data-visor]');
    if (v) { if (abrirVisor(v.dataset.visor, v)) e.preventDefault(); return; }
    const r = e.target.closest('[data-reservar]');
    if (r) { e.preventDefault(); V.reservar(r.getAttribute('data-reservar')); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const destino = a.getAttribute('href');
    if (destino.length < 2 || !$(destino)) return;
    e.preventDefault(); cerrarMenu(); irA(destino);
    setTimeout(() => { const t = $(destino); if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }, quieto ? 50 : 800);
  });

  /* ============ 9. cookies (y el mando se aparta mientras están) ============ */
  const ck = $('#cookies');
  const LLAVE = 'sierra-b-cookies';
  const leer = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) { /* sin almacenamiento */ } };
  let verMando = () => {};
  const cerrarCk = (v) => { guardar(v); ck.hidden = true; verMando(); };
  $('#ck-si').addEventListener('click', () => cerrarCk('si'));
  $('#ck-no').addEventListener('click', () => cerrarCk('no'));
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });
  if (!leer()) ck.hidden = false;

  /* ============ 10. mapa de Google solo al pedirlo (sin clave de API) y copiar las coordenadas ============ */
  const mapaBtn = $('#mapa-btn');
  if (mapaBtn) mapaBtn.addEventListener('click', () => {
    const marco = document.createElement('iframe');
    marco.src = 'https://www.google.com/maps?q=' + encodeURIComponent($('#mapa').dataset.q) + '&z=15&output=embed';
    marco.loading = 'lazy';
    marco.title = 'Mapa con Palacio de Naviego y los apartamentos';
    marco.referrerPolicy = 'no-referrer-when-downgrade';
    $('#mapa').appendChild(marco);
    mapaBtn.remove();
  });
  const copiar = $('#gps-copiar');
  if (copiar && navigator.clipboard) {
    copiar.hidden = false;
    copiar.addEventListener('click', () => {
      navigator.clipboard.writeText(copiar.dataset.copiar).then(() => {
        const t = copiar.querySelector('span'); const antes = t.textContent; t.textContent = 'Copiadas';
        setTimeout(() => { t.textContent = antes; }, 1800);
      }).catch(() => {});
    });
  }

  /* ============ 10 bis. el foco del teclado: un recuadro con el tejadillo del hastial encima ============ */
  const marco = $('#foco-hastial');
  const borde = marco && $('.foco-hastial__borde', marco);
  if (marco) raiz.classList.add('foco-propio');
  let enfocado = null;
  function ponerMarco() {
    if (!marco) return;
    const el = enfocado;
    if (!el || !document.contains(el)) { marco.classList.remove('es-visible'); return; }
    const r = el.getBoundingClientRect();
    if (!r.width) { marco.classList.remove('es-visible'); return; }
    let fijo = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { fijo = true; break; }
    const m = 4, pico = 7, wd = Math.round(r.width + 2 * m), h = Math.round(r.height + 2 * m + pico);
    const cx = wd / 2, ala = Math.min(14, wd / 4);
    marco.classList.toggle('es-fijo', fijo);
    marco.style.left = (r.left - m + (fijo ? 0 : scrollX)) + 'px';
    marco.style.top = (r.top - m - pico + (fijo ? 0 : scrollY)) + 'px';
    marco.style.width = wd + 'px'; marco.style.height = h + 'px';
    marco.setAttribute('viewBox', `0 0 ${wd} ${h}`);
    borde.setAttribute('d', `M1 ${pico + 1}L${cx - ala} ${pico + 1}L${cx} 1.5L${cx + ala} ${pico + 1}L${wd - 1} ${pico + 1}L${wd - 1} ${h - 1}L1 ${h - 1}Z`);
    marco.classList.add('es-visible');
  }
  let tFoco = 0;
  const mirarFoco = () => {
    clearTimeout(tFoco);
    tFoco = setTimeout(() => {
      const el = document.activeElement;
      let visible = false;
      try { visible = !!el && el !== document.body && el.matches(':focus-visible'); } catch (er) { /* navegador viejo */ }
      enfocado = visible ? el : null;
      ponerMarco();
    }, 0);
  };
  document.addEventListener('focusin', mirarFoco);
  document.addEventListener('focusout', mirarFoco);
  if (visor) visor.addEventListener('focusin', () => { marco && marco.classList.remove('es-visible'); });

  /* ============ 10 ter. con el scroll (un rAF por fotograma, pasivo) ============ */
  let pend = 0;
  function alScroll() {
    pend = 0;
    pintarCabecera(); marcarApto(); capas();
    if (enfocado && marco && marco.classList.contains('es-fijo')) ponerMarco();
  }
  addEventListener('scroll', () => { if (!pend) pend = requestAnimationFrame(alScroll); }, { passive: true });
  pintarCabecera();

  /* ============ 11. MANDO DE MAQUETA (no viaja al cliente) ============ */
  const mando = $('#mando');
  if (mando && raiz.classList.contains('revision')) {
    verMando = () => { mando.hidden = !ck.hidden; };
    const botones = $$('button[data-densidad]', mando);
    const pintarMando = () => botones.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.densidad === 'sobria') === sobria())));
    botones.forEach((b) => b.addEventListener('click', () => {
      const antes = sobria();
      raiz.classList.toggle('densidad-sobria', b.dataset.densidad === 'sobria');
      const u = new URL(location.href);
      if (b.dataset.densidad === 'sobria') u.searchParams.set('densidad', 'sobria'); else u.searchParams.delete('densidad');
      history.replaceState(null, '', u);
      pintarMando();
      if (antes === sobria()) return;
      remontarTodos();
      document.dispatchEvent(new CustomEvent('sierra:densidad', { detail: sobria() ? 'sobria' : 'hora' }));
    }));
    pintarMando();
    verMando();
  }
  /* fin del MANDO DE MAQUETA */

  /* ============ 11 bis. lo que desborda en horizontal se recorre con el teclado (solo si desborda) ============ */
  function desbordes() {
    $$('.tabla-caja, .galeria__fila').forEach((c) => {
      const sobra = c.scrollWidth > c.clientWidth + 2;
      if (sobra) { c.tabIndex = 0; c.setAttribute('role', 'group'); if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', 'Se desplaza en horizontal'); }
      else if (c.tabIndex === 0) c.removeAttribute('tabindex');
    });
  }
  desbordes();
  addEventListener('load', desbordes);
  document.addEventListener('sierra:resize', desbordes);

  /* ============ 12. resize de verdad (no el de la barra del móvil) ============ */
  let tRes = 0;
  addEventListener('resize', () => {
    if (esBarra()) return;
    clearTimeout(tRes);
    tRes = setTimeout(() => {
      anchoVista = innerWidth; altoVista = innerHeight;
      document.dispatchEvent(new CustomEvent('sierra:resize'));
      alScroll(); ponerMarco();
    }, 200);
  });
  addEventListener('pageshow', () => { if (!location.hash && scrollY > 0) scrollTo(0, 0); });
  V.web = { motion, quieto, sobria, irA, montados, abrirVisor, get altoVista() { return altoVista; } };
  document.dispatchEvent(new CustomEvent('sierra:web'));
})();
