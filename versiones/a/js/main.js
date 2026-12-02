/* ------------------------------------------------------------------
   Apartamentos Sierra · versión A «Mundo» · lo común de la página (receta de ../../js/main.js)
   - Monta los módulos con su respaldo: el mundo (la portada y el recorrido) al cargar; la lista de distancias, el
     simulador y el plano del pie al acercarse (900 px). Contrato: Sierra.<mod>.montar(el, { movimiento, densidad, webgl })
     → { destruir() }. Si un módulo falla, vuelve su respaldo.
   - Cabecera, menú móvil, visor de fotos (por nombre), «Ver fechas» de cada apartamento, mapa a petición, copiar las
     coordenadas, cookies, el foco con forma de marco de lámina y el mando de maqueta (bloque 11; no viaja al cliente).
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

  // el resize de la barra del móvil (mismo ancho, poca altura) no rehace NADA
  let anchoVista = innerWidth, altoVista = innerHeight;
  const esBarra = () => innerWidth === anchoVista && Math.abs(innerHeight - altoVista) < 160;

  /* ============ 1. ir a un sitio ============ */
  const cabAlto = () => parseFloat(getComputedStyle(raiz).getPropertyValue('--cabecera')) || 64;
  let viaje = 0, tocado = false;
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => { tocado = true; viaje++; setTimeout(() => { tocado = false; }, 50); }, { passive: true }));
  const irA = (sel) => {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return;
    // en el recorrido, a la ficha (no al hueco de encima, que es el viaje de la cámara)
    const destino = el.matches('.tramo--ficha') ? el.querySelector('.ficha') : el.matches('#apartamentos, #lugar') ? el.querySelector('.ficha') : el;
    const margen = cabAlto() + 16;
    const y = destino.getBoundingClientRect().top + scrollY - margen;
    const lejos = Math.abs(y - scrollY) > innerHeight * 6;
    scrollTo({ top: Math.max(0, y), behavior: quieto || sobria() || lejos ? 'auto' : 'smooth' });
    const marca = ++viaje;
    [quieto || sobria() || lejos ? 260 : 1100, quieto || sobria() || lejos ? 700 : 1900].forEach((ms) => setTimeout(() => {
      if (marca !== viaje || tocado) return;
      const dd = destino.getBoundingClientRect().top - margen;
      if (Math.abs(dd) > 6) scrollTo({ top: Math.max(0, scrollY + dd), behavior: 'auto' });
    }, ms));
  };

  /* ============ 2. cabecera: el enlace de la sección que se ve ============ */
  const enlaces = $$('.cab__nav a');
  const secciones = enlaces.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  let actual = null;
  function pintarCabecera() {
    const y = cabAlto() + altoVista * 0.3;
    let sec = null;
    for (const s of secciones) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) sec = s; }
    if (sec !== actual) {
      actual = sec;
      enlaces.forEach((a) => { if (sec && a.getAttribute('href') === '#' + sec.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    }
  }

  /* ============ 3. módulos ============ */
  const montados = new Map();
  const modulo = (el) => { const m = V[el.dataset.modulo]; return m && typeof m.montar === 'function' ? m : null; };
  const opciones = () => ({ movimiento: motion, densidad: sobria() ? 'sobria' : 'mundo', webgl: !raiz.classList.contains('sin-webgl') });
  function fallo(el, respaldo, er) {
    console.warn('Módulo ' + el.dataset.modulo + ': se queda el respaldo', er);
    if (el.innerHTML !== respaldo) el.innerHTML = respaldo;
    delete el.dataset.montado;
    el.classList.add('sin-modulo');
    raiz.classList.add('sin-' + el.dataset.modulo);
    if (el.dataset.modulo === 'mundo') raiz.classList.remove('con-mundo');   // sin mundo, las fichas van seguidas
  }
  function montarModulo(el) {
    if (montados.has(el)) return;
    const mod = modulo(el);
    if (!mod) { el.classList.add('sin-modulo'); raiz.classList.add('sin-' + el.dataset.modulo); return; }
    el.classList.remove('sin-modulo');
    raiz.classList.remove('sin-' + el.dataset.modulo);
    const respaldo = el.innerHTML;
    try {
      const inst = mod.montar(el, opciones());
      montados.set(el, { inst, respaldo });
      if (!el.dataset.montado) el.dataset.montado = '1';
      if (inst && inst.listo && typeof inst.listo.catch === 'function') inst.listo.catch((er) => { try { inst.destruir && inst.destruir(); } catch (e) { /* nada */ } fallo(el, respaldo, er); });
    } catch (er) {
      fallo(el, respaldo, er);
      montados.set(el, { inst: null, respaldo });
    }
  }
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
  const alCargar = $$('[data-modulo="mundo"]');
  alCargar.forEach(montarModulo);
  const resto = $$('[data-modulo]').filter((el) => !alCargar.includes(el));
  if ('IntersectionObserver' in window) {
    const ioMod = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { ioMod.unobserve(e.target); montarModulo(e.target); } }), { rootMargin: '900px 0px' });
    resto.forEach((el) => ioMod.observe(el));
  } else resto.forEach(montarModulo);

  // el plano del pie: la vuelta cerrada (el objeto se completa)
  const piePlano = $('[data-pie-plano]');
  let pieInst = null;
  if (piePlano && V.mundo && V.mundo.pie) {
    const ioPie = new IntersectionObserver((es) => { if (es[0].isIntersecting) { ioPie.disconnect(); pieInst = V.mundo.pie(piePlano); } }, { rootMargin: '600px 0px' });
    ioPie.observe(piePlano);
  }

  // los mandos del recorrido (saltar, 3D o plano) van fijos, solo mientras se está en el recorrido
  const rec = $('#recorrido');
  if (rec && 'IntersectionObserver' in window) new IntersectionObserver((es) => raiz.classList.toggle('fuera-recorrido', !es[0].isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(rec);

  /* ============ 4. menú ============ */
  const btnMenu = $('#menu-btn'), menu = $('#menu-movil');
  const cerrarMenu = () => { document.body.classList.remove('menu'); btnMenu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); };
  btnMenu.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu');
    btnMenu.setAttribute('aria-expanded', String(abierto));
    menu.setAttribute('aria-hidden', String(!abierto));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { cerrarMenu(); btnMenu.focus(); } });

  /* ============ 5. el visor de fotos: se abre por el NOMBRE de la foto ============ */
  const visor = $('#visor'), vImg = $('#visor-img'), vPie = $('#visor-pie'), vCuenta = $('#visor-cuenta');
  const SERIES = (() => { try { return JSON.parse($('#datos-visor').textContent); } catch (e) { return {}; } })();
  let serie = null, pos = 0, volverA = null;
  const NOMBRE = { casa: 'La casa', era: 'La Era', parreiro: 'El Parreiro', pradin: 'El Pradín' };
  function verFoto() {
    const f = serie.fotos[pos];
    vImg.src = `img/fotos/${f.n}-${f.anchos[f.anchos.length - 1]}.webp`;
    vImg.alt = f.alt; vImg.dataset.nombre = f.n;
    vImg.width = f.w; vImg.height = f.h;
    vImg.style.setProperty('--w', f.w + 'px');
    vPie.textContent = f.alt;
    vCuenta.textContent = `${NOMBRE[serie.apto] || ''} · ${pos + 1} de ${serie.fotos.length}`;
  }
  function abrirVisor(nombre, desde) {
    if (!visor || typeof visor.showModal !== 'function') return false;
    serie = null;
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

  /* ============ 6. enlaces internos y «Ver fechas» de cada apartamento ============ */
  const instDe = (sel) => { const el = $(sel); const m = el && montados.get(el); return m && m.inst; };
  V.reservar = function (apto) {
    const el = $('[data-modulo="reserva"]');
    if (el && !montados.has(el)) montarModulo(el);
    const r = instDe('[data-modulo="reserva"]');
    if (apto && r && r.apto) r.apto(apto);
    cerrarMenu();
    irA('#fechas');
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
    e.preventDefault();
    cerrarMenu();
    irA(destino);
    setTimeout(() => { const t = $(destino); const f = t.matches('.tramo--ficha, #apartamentos, #lugar') ? t.querySelector('.ficha') || t : t; if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }, quieto ? 50 : 1000);
  });

  /* ============ 7. cookies (y el mando se aparta mientras están) ============ */
  const ck = $('#cookies');
  const LLAVE = 'sierra-a-cookies';
  const leer = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) { /* sin almacenamiento */ } };
  let verMando = () => {};
  const cerrarCk = (v) => { guardar(v); ck.hidden = true; verMando(); };
  $('#ck-si').addEventListener('click', () => cerrarCk('si'));
  $('#ck-no').addEventListener('click', () => cerrarCk('no'));
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });
  if (!leer()) ck.hidden = false;

  /* ============ 8. mapa de Google solo al pedirlo (sin clave de API) y copiar las coordenadas ============ */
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

  /* ============ 9. el foco del teclado: un marco de lámina, con las cuatro esquinas marcadas ============ */
  const marcoF = $('#marco-foco');
  const borde = marcoF && $('.marco-foco__borde', marcoF), esquinas = marcoF && $('.marco-foco__esquinas', marcoF);
  if (marcoF) raiz.classList.add('foco-plano');
  let enfocado = null;
  function ponerMarco() {
    if (!marcoF) return;
    const el = enfocado;
    if (!el || !document.contains(el)) { marcoF.classList.remove('es-visible'); return; }
    const r = el.getBoundingClientRect();
    if (!r.width) { marcoF.classList.remove('es-visible'); return; }
    let fijo = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { fijo = true; break; }
    const m = 6, w = Math.round(r.width + 2 * m), h = Math.round(r.height + 2 * m), c = Math.min(12, w / 4, h / 3);
    marcoF.classList.toggle('es-fijo', fijo);
    marcoF.style.left = (r.left - m + (fijo ? 0 : scrollX)) + 'px';
    marcoF.style.top = (r.top - m + (fijo ? 0 : scrollY)) + 'px';
    marcoF.style.width = w + 'px'; marcoF.style.height = h + 'px';
    marcoF.setAttribute('viewBox', `0 0 ${w} ${h}`);
    borde.setAttribute('d', `M3 3H${w - 3}V${h - 3}H3Z`);
    esquinas.setAttribute('d', `M2 ${2 + c}V2H${2 + c}M${w - 2 - c} 2H${w - 2}V${2 + c}M${w - 2} ${h - 2 - c}V${h - 2}H${w - 2 - c}M${2 + c} ${h - 2}H2V${h - 2 - c}`);
    marcoF.classList.add('es-visible');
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
  if (visor) visor.addEventListener('focusin', () => { marcoF && marcoF.classList.remove('es-visible'); });

  /* ============ 10. con el scroll (un rAF por fotograma, pasivo) ============ */
  let pend = 0;
  function alScroll() { pend = 0; pintarCabecera(); if (enfocado && marcoF && marcoF.classList.contains('es-fijo')) ponerMarco(); }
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
      raiz.classList.toggle('con-mundo', !sobria());
      const u = new URL(location.href);
      if (b.dataset.densidad === 'sobria') u.searchParams.set('densidad', 'sobria'); else u.searchParams.delete('densidad');
      history.replaceState(null, '', u);
      pintarMando();
      if (antes === sobria()) return;
      remontarTodos();
      document.dispatchEvent(new CustomEvent('sierra:densidad', { detail: sobria() ? 'sobria' : 'mundo' }));
    }));
    pintarMando();
    verMando();
  }
  /* fin del MANDO DE MAQUETA */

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

  V.web = { motion, quieto, sobria, irA, montados, abrirVisor, pie: () => pieInst, get altoVista() { return altoVista; } };
  document.dispatchEvent(new CustomEvent('sierra:web'));
})();
