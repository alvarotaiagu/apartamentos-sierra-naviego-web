/* ------------------------------------------------------------------
   Apartamentos Sierra · «Laja a laja» · lo común de la página (receta de ../valles-del-narcea-bimeda-web/js/main.js)
   - Monta los módulos con su respaldo: el muro de la portada al cargar; el 3D (Sierra.lugar, de Lugar 3D), la hilada de
     distancias y el simulador al acercarse (IntersectionObserver, 900 px). Contrato:
     Sierra.<mod>.montar(el, { movimiento, densidad, webgl }) → { destruir() }. Si un módulo falla, vuelve su respaldo.
   - Cabecera, menú móvil (tres lajas y «Menú»), el índice de los apartamentos, el visor de fotos (por nombre), «Ver
     fechas» de cada apartamento, el mapa a petición, copiar las coordenadas, cookies, el foco con forma de laja y el
     mando de maqueta (bloque 11; no viaja al cliente).
   Sin GSAP ni Lenis: transiciones CSS y un rAF por fotograma de scroll.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = !quieto;
  const sobria = () => raiz.classList.contains('densidad-sobria');
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const V = (window.Sierra = window.Sierra || {});
  const anno = $('#anno');
  if (anno) anno.textContent = (V.ahora ? V.ahora() : new Date()).getFullYear();

  // el resize de la barra del móvil (mismo ancho, poca altura) no rehace NADA (checklist punto 10)
  let anchoVista = innerWidth, altoVista = innerHeight;
  const esBarra = () => innerWidth === anchoVista && Math.abs(innerHeight - altoVista) < 160;

  /* ============ 1. ir a un sitio ============ */
  const cabAlto = () => parseFloat(getComputedStyle(raiz).getPropertyValue('--cabecera')) || 68;
  let viaje = 0, tocado = false;
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => { tocado = true; viaje++; setTimeout(() => { tocado = false; }, 50); }, { passive: true }));
  const irA = (sel) => {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return;
    const margen = Math.max(cabAlto() + 8, parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    const esSeccion = el.matches('main > section');
    const y = el.getBoundingClientRect().top + scrollY - (esSeccion ? 0 : margen);
    scrollTo({ top: Math.max(0, y), behavior: quieto || sobria() ? 'auto' : 'smooth' });
    const marca = ++viaje, tope = esSeccion ? 0 : margen;
    [quieto || sobria() ? 260 : 1000, quieto || sobria() ? 700 : 1700].forEach((ms) => setTimeout(() => {
      if (marca !== viaje || tocado) return;
      const dd = el.getBoundingClientRect().top - tope;
      if (Math.abs(dd) > 6) scrollTo({ top: Math.max(0, scrollY + dd), behavior: 'auto' });
    }, ms));
  };

  /* ============ 2. cabecera: fondo al bajar y el enlace de la sección que se ve ============ */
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
  const esperando = new Set();
  const modulo = (el) => { const m = V[el.dataset.modulo]; return m && typeof m.montar === 'function' ? m : null; };
  const opciones = () => ({ movimiento: motion, densidad: sobria() ? 'sobria' : 'canteria', webgl: !raiz.classList.contains('sin-webgl') });
  function fallo(el, respaldo, er) {
    console.warn('Módulo ' + el.dataset.modulo + ': se queda el respaldo', er);
    if (el.innerHTML !== respaldo) el.innerHTML = respaldo;
    delete el.dataset.montado;
    el.classList.add('sin-modulo');
    raiz.classList.add('sin-' + el.dataset.modulo);
    if (el.dataset.modulo === 'muro') raiz.classList.remove('con-derrumbe', 'muro-entra', 'muro-vivo');
  }
  function montarModulo(el) {
    if (montados.has(el)) return;
    const mod = modulo(el);
    if (!mod) { esperando.add(el); if (document.readyState === 'complete') { el.classList.add('sin-modulo'); raiz.classList.add('sin-' + el.dataset.modulo); if (el.dataset.modulo === 'muro') raiz.classList.remove('con-derrumbe', 'muro-entra'); } return; }
    esperando.delete(el);
    el.classList.remove('sin-modulo');
    raiz.classList.remove('sin-' + el.dataset.modulo);
    const respaldo = el.innerHTML;
    try {
      const inst = mod.montar(el, opciones());
      montados.set(el, { inst, respaldo });
      if (!el.dataset.montado && el.dataset.modulo !== 'lugar') el.dataset.montado = '1';
      if (inst && inst.listo && typeof inst.listo.catch === 'function') inst.listo.catch((er) => { try { inst.destruir && inst.destruir(); } catch (e) { /* nada */ } fallo(el, respaldo, er); });
    } catch (er) {
      fallo(el, respaldo, er);
      montados.set(el, { inst: null, respaldo });
    }
  }
  const reintentar = () => { if (esperando.size) [...esperando].forEach(montarModulo); };
  addEventListener('load', () => { reintentar(); esperando.forEach((el) => { el.classList.add('sin-modulo'); raiz.classList.add('sin-' + el.dataset.modulo); if (el.dataset.modulo === 'muro') raiz.classList.remove('con-derrumbe', 'muro-entra'); }); });
  function remontarTodos() {
    [...montados].forEach(([el, { inst, respaldo }]) => {
      try { inst && inst.destruir && inst.destruir(); } catch (er) { console.warn(er); }
      el.innerHTML = respaldo;
      el.classList.remove('sin-modulo');
      delete el.dataset.montado;
      montados.delete(el);
      montarModulo(el);
    });
  }
  // con movimiento reducido el muro no se monta: se queda la imagen, quieta
  if (quieto) raiz.classList.remove('con-derrumbe', 'muro-entra');
  const alCargar = $$('[data-modulo="muro"]');
  alCargar.forEach(montarModulo);
  const resto = $$('[data-modulo]').filter((el) => !alCargar.includes(el));
  if ('IntersectionObserver' in window) {
    const ioMod = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { ioMod.unobserve(e.target); montarModulo(e.target); }
    }), { rootMargin: '900px 0px' });
    resto.forEach((el) => ioMod.observe(el));
  } else resto.forEach(montarModulo);
  const deModulo = (t) => !!t.closest('[data-modulo="lugar"][data-montado]');

  /* ============ 4. menú (tres lajas y «Menú») ============ */
  const btnMenu = $('#menu-btn'), menu = $('#menu-movil');
  const cerrarMenu = () => { document.body.classList.remove('menu'); btnMenu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); };
  btnMenu.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu');
    btnMenu.setAttribute('aria-expanded', String(abierto));
    menu.setAttribute('aria-hidden', String(!abierto));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { cerrarMenu(); btnMenu.focus(); } });

  /* ============ 5. el índice de los apartamentos marca el que se ve (contenido: también sin movimiento) ============ */
  const indice = $$('.aptos__indice a');
  const fichas = $$('.apto');
  const marcarApto = () => {
    if (!fichas.length) return;
    let id = fichas[0].id;
    for (const f of fichas) if (f.getBoundingClientRect().top <= innerHeight * 0.45) id = f.id;
    indice.forEach((a) => a.classList.toggle('es-actual', a.getAttribute('href') === '#' + id));
  };
  marcarApto();

  /* ============ 6. el visor de fotos: se abre por el NOMBRE de la foto (checklist punto 11) ============ */
  const visor = $('#visor'), vImg = $('#visor-img'), vPie = $('#visor-pie'), vCuenta = $('#visor-cuenta');
  const SERIES = (() => { try { return JSON.parse($('#datos-visor').textContent); } catch (e) { return {}; } })();
  let serie = null, pos = 0, volverA = null;
  const NOMBRE_APTO = { era: 'La Era', parreiro: 'El Parreiro', pradin: 'El Pradín' };
  function verFoto() {
    const f = serie.fotos[pos];
    vImg.src = `img/fotos/${f.n}-${f.anchos[f.anchos.length - 1]}.webp`;
    vImg.alt = f.alt; vImg.dataset.nombre = f.n;
    vImg.width = f.w; vImg.height = f.h;
    vPie.textContent = f.alt;
    vCuenta.textContent = `${NOMBRE_APTO[serie.apto] || ''} · ${pos + 1} de ${serie.fotos.length}`;
  }
  function abrirVisor(nombre, desde) {
    if (!visor || typeof visor.showModal !== 'function') return false;
    for (const [apto, fotos] of Object.entries(SERIES)) {
      const i = fotos.findIndex((f) => f.n === nombre);
      if (i >= 0) { serie = { apto, fotos }; pos = i; break; }
    }
    if (!serie) return false;
    volverA = desde;
    verFoto();
    visor.showModal();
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

  /* ============ 7. enlaces internos y «Ver fechas» de cada apartamento ============ */
  const instDe = (sel) => { const el = $(sel); const m = el && montados.get(el); return m && m.inst; };
  V.reservar = function (apto) {
    const el = $('[data-modulo="reserva"]');
    if (el && !montados.has(el)) montarModulo(el);
    const r = instDe('[data-modulo="reserva"]');
    if (apto && r && r.apto) r.apto(apto);
    cerrarMenu();
    irA('#reservar');
  };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || deModulo(e.target)) return;
    const v = e.target.closest('[data-visor]');
    if (v) { if (abrirVisor(v.dataset.visor, v)) e.preventDefault(); return; }
    const r = e.target.closest('[data-reservar]');
    if (r) { e.preventDefault(); V.reservar(r.getAttribute('data-reservar')); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const destino = a.getAttribute('href');
    if (destino.length < 2 || !$(destino)) return;
    e.preventDefault();
    cerrarMenu();
    irA(destino);
    setTimeout(() => { const t = $(destino); if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }, quieto ? 50 : 900);
  });

  /* ============ 8. cookies (y el mando se aparta mientras están) ============ */
  const ck = $('#cookies');
  const LLAVE = 'sierra-cookies';
  const leer = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) { /* sin almacenamiento */ } };
  let verMando = () => {};
  const cerrarCk = (v) => { guardar(v); ck.hidden = true; verMando(); };
  $('#ck-si').addEventListener('click', () => cerrarCk('si'));
  $('#ck-no').addEventListener('click', () => cerrarCk('no'));
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });
  if (!leer()) ck.hidden = false;

  /* ============ 9. mapa de Google solo al pedirlo (sin clave de API) y copiar las coordenadas ============ */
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
        const t = copiar.lastChild; const antes = t.textContent; t.textContent = 'Copiadas';
        setTimeout(() => { t.textContent = antes; }, 1800);
      }).catch(() => {});
    });
  }

  /* ============ 10. el foco del teclado: el contorno de una laja, con las esquinas desconchadas ============ */
  const marco = $('#foco-laja');
  const borde = marco && $('.foco-laja__borde', marco);
  if (marco) raiz.classList.add('foco-propio');
  let enfocado = null;
  function laja(wd, h, semilla) {
    // esquinas rotas como las de una laja: cortes de 3 a 7 px, siempre los mismos para el mismo elemento
    let s = semilla || 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const c = () => 3 + Math.round(r() * 4);
    const a = c(), b = c(), cc = c(), dd = c(), e = c(), f = c(), g = c(), hh = c();
    const mid = (1.2 + r()).toFixed(1);
    return `M${a} 1L${(wd * 0.55).toFixed(1)} ${1 - mid * 0.4}L${wd - b} 1L${wd - 1} ${cc}L${wd - 1} ${h - dd}L${wd - e} ${h - 1}L${(wd * 0.4).toFixed(1)} ${(h - 1 + mid * 0.4).toFixed(1)}L${f} ${h - 1}L1 ${h - g}L1 ${hh}Z`;
  }
  function ponerMarco() {
    if (!marco) return;
    const el = enfocado;
    if (!el || !document.contains(el)) { marco.classList.remove('es-visible'); return; }
    const r = el.getBoundingClientRect();
    if (!r.width) { marco.classList.remove('es-visible'); return; }
    let fijo = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { fijo = true; break; }
    const m = 5, wd = Math.round(r.width + 2 * m), h = Math.round(r.height + 2 * m);
    marco.classList.toggle('es-fijo', fijo);
    marco.style.left = (r.left - m + (fijo ? 0 : scrollX)) + 'px';
    marco.style.top = (r.top - m + (fijo ? 0 : scrollY)) + 'px';
    marco.style.width = wd + 'px'; marco.style.height = h + 'px';
    marco.setAttribute('viewBox', `0 0 ${wd} ${h}`);
    let semilla = 0; for (const ch of (el.id || el.textContent || el.className || 'x').slice(0, 24)) semilla = (semilla * 31 + ch.charCodeAt(0)) % 2147483647;
    borde.setAttribute('d', laja(wd, h, semilla + 1));
    marco.style.color = getComputedStyle(el).getPropertyValue('--foco').trim();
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
  // dentro del visor (un <dialog>, capa superior), el foco lo dibuja el propio navegador con el color de acento
  if (visor) visor.addEventListener('focusin', () => { marco && marco.classList.remove('es-visible'); });

  /* ============ 10 bis. con el scroll (un rAF por fotograma, pasivo) ============ */
  let pend = 0;
  function alScroll() {
    pend = 0;
    pintarCabecera(); reintentar(); marcarApto();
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
      raiz.classList.toggle('con-derrumbe', motion && !sobria() && !raiz.classList.contains('sin-muro'));
      const u = new URL(location.href);
      if (b.dataset.densidad === 'sobria') u.searchParams.set('densidad', 'sobria'); else u.searchParams.delete('densidad');
      history.replaceState(null, '', u);
      pintarMando();
      if (antes === sobria()) return;
      remontarTodos();
      document.dispatchEvent(new CustomEvent('sierra:densidad', { detail: sobria() ? 'sobria' : 'canteria' }));
    }));
    pintarMando();
    verMando();
  }
  /* fin del MANDO DE MAQUETA */

  /* ============ 11 bis. lo que desborda en horizontal se puede recorrer con el teclado (solo si desborda) ============ */
  function desbordes() {
    $$('.tabla-caja, .galeria__fila').forEach((c) => {
      const sobra = c.scrollWidth > c.clientWidth + 2;
      if (sobra) { c.tabIndex = 0; c.setAttribute('role', 'group'); if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', 'Fotos (se desplaza en horizontal)'); }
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
      alScroll();
      ponerMarco();
    }, 200);
  });

  addEventListener('pageshow', () => { if (!location.hash && scrollY > 0) scrollTo(0, 0); });

  V.web = { motion, quieto, sobria, irA, montados, abrirVisor, get altoVista() { return altoVista; } };
  document.dispatchEvent(new CustomEvent('sierra:web'));
})();
