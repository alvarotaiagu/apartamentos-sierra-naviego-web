/* ------------------------------------------------------------------
   Apartamentos Sierra · versión C «Cuaderno de Naviego» · lo común de la página
   - Los tres capítulos que se pasan de lado (pieza propia): scroll-snap nativo + flechas del teclado, botones, índice
     que marca el que se ve, dedo, rueda o trackpad en horizontal. Sin JS, uno debajo de otro. El «paso de página» es
     CSS (animaciones ligadas al desplazamiento horizontal: css/estilos.css, «paso de página»).
   - Cabecera y sumario (menú), índice de la galería, visor de fotos (por NOMBRE), el simulador al acercarse, el sumario
     de excursiones, el mapa a petición, copiar las coordenadas, cookies, el foco con marcas de corte, las entradas de
     foto y texto, la esquina que asoma (inactividad) y el mando de maqueta (bloque 12; no viaja al cliente).
   Sin GSAP ni Lenis. Sin escuchar el scroll de la ventana: IntersectionObserver.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sobria = () => raiz.classList.contains('densidad-sobria');
  const suave = () => (!quieto && !sobria() ? 'smooth' : 'auto');
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const V = (window.Sierra = window.Sierra || {});
  const anno = $('#anno');
  if (anno) anno.textContent = (V.ahora ? V.ahora() : new Date()).getFullYear();
  const hayIO = 'IntersectionObserver' in window;

  // el resize de la barra del móvil (mismo ancho, poca altura) no rehace NADA
  let anchoVista = innerWidth, altoVista = innerHeight;
  const esBarra = () => innerWidth === anchoVista && Math.abs(innerHeight - altoVista) < 160;
  const cabAlto = () => ($('#cab') ? $('#cab').getBoundingClientRect().height : 64);

  /* ============ 1. ir a un sitio ============ */
  const irA = (el) => {
    if (typeof el === 'string') el = $(el);
    if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY - (el.matches('main > section') ? 0 : cabAlto() + 12);
    scrollTo({ top: Math.max(0, y), behavior: suave() });
  };

  /* ============ 2. cabecera: fondo al bajar y el enlace de la sección que se ve ============ */
  const cab = $('#cab');
  if (hayIO && cab) {
    const centinela = document.createElement('span');
    centinela.className = 'centinela';
    document.body.prepend(centinela);
    new IntersectionObserver(([e]) => cab.classList.toggle('sc', !e.isIntersecting)).observe(centinela);
    const enlaces = $$('.cab__nav a');
    const ioNav = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      enlaces.forEach((a) => { if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    }), { rootMargin: '-30% 0px -65% 0px' });
    $$('main > section').forEach((s) => ioNav.observe(s));
  }

  /* ============ 3. sumario (el menú del móvil) ============ */
  const btnMenu = $('#menu-btn'), menu = $('#menu-movil');
  const cerrarMenu = () => { if (!menu) return; menu.hidden = true; document.body.classList.remove('menu'); btnMenu.setAttribute('aria-expanded', 'false'); };
  if (btnMenu && menu) {
    btnMenu.addEventListener('click', () => {
      const abrir = menu.hidden;
      menu.hidden = !abrir;
      document.body.classList.toggle('menu', abrir);
      btnMenu.setAttribute('aria-expanded', String(abrir));
      if (abrir) { const a = $('a', menu); if (a) a.focus(); }
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { cerrarMenu(); btnMenu.focus(); } });
  }

  /* ============ 4. los tres capítulos, de lado ============ */
  const caps = $('[data-capitulos]');
  let capitulos = null;
  if (caps) {
    const pista = $('.capitulos__pista', caps), hojas = $$('.capitulo', pista), barra = $('.capitulos__barra', caps);
    const ant = $('[data-paso="-1"]', caps), sig = $('[data-paso="1"]', caps), botones = $$('[data-ir]', caps);
    raiz.classList.add('caps-hz');
    barra.hidden = false;
    pista.tabIndex = 0;
    pista.setAttribute('role', 'region');
    let actual = 0;
    const marcar = (i) => {
      actual = i;
      botones.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      ant.disabled = i === 0; sig.disabled = i === hojas.length - 1;
      hojas.forEach((h, k) => h.classList.toggle('es-actual', k === i));
      caps.dataset.actual = String(i);
    };
    const destino = (i) => hojas[i].offsetLeft - hojas[0].offsetLeft; // el sitio de cada hoja (el margen de la pista lo pone la primera)
    const cercana = () => { let k = 0; hojas.forEach((h, j) => { if (Math.abs(pista.scrollLeft - destino(j)) < Math.abs(pista.scrollLeft - destino(k))) k = j; }); return k; };
    const ir = (i, como, sinSubir) => {
      i = Math.max(0, Math.min(hojas.length - 1, i));
      pista.scrollTo({ left: destino(i), behavior: como || suave() });
      marcar(i);
      if (sinSubir) return;
      // si se ha bajado dentro de un capítulo largo (móvil), se vuelve arriba de la barra para ver el siguiente desde el principio
      const t = barra.getBoundingClientRect().top;
      if (t < cabAlto() - 2) scrollTo({ top: scrollY + t - cabAlto(), behavior: suave() });
    };
    if (hayIO) {
      // el índice sigue a la hoja que se ve; se decide por la posición de la pista (no por el aviso, que puede llegar tarde)
      const io = new IntersectionObserver(() => marcar(cercana()), { root: pista, threshold: 0.6 });
      hojas.forEach((h) => io.observe(h));
    }
    marcar(0);
    caps.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ir]');
      if (b) { ir(+b.dataset.ir); return; }
      const p = e.target.closest('[data-paso]');
      if (p && !p.disabled) ir(actual + +p.dataset.paso);
    });
    caps.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, select, textarea')) return;
      const k = { ArrowLeft: actual - 1, ArrowRight: actual + 1, Home: 0, End: hojas.length - 1 }[e.key];
      if (k === undefined) return;
      if ((e.key === 'Home' || e.key === 'End') && e.target !== pista) return;
      e.preventDefault();
      const dentro = e.target.closest('.capitulo');
      ir(k);
      if (dentro) pista.focus({ preventScroll: true });
    });
    // la rueda o el trackpad EN HORIZONTAL (o Mayús + rueda) pasan una hoja por gesto; la rueda vertical no se toca nunca
    // (con scroll-snap obligatorio, un golpe de rueda corto volvía a la misma hoja: así cada gesto pasa una, entera)
    let acumulado = 0, tGesto = 0, girado = false;
    pista.addEventListener('wheel', (e) => {
      const dx = e.deltaX || (e.shiftKey ? e.deltaY : 0), dy = e.shiftKey ? 0 : e.deltaY;
      if (Math.abs(dx) <= Math.abs(dy) || !dx) return;
      e.preventDefault();
      clearTimeout(tGesto);
      tGesto = setTimeout(() => { acumulado = 0; girado = false; }, 200); // el gesto acaba con 200 ms sin rueda (la inercia no pasa otra)
      if (girado) return;
      acumulado += dx * (e.deltaMode === 1 ? 32 : 1);
      if (Math.abs(acumulado) > 36) { girado = true; const paso = Math.sign(acumulado); if (hojas[actual + paso]) ir(actual + paso); }
    }, { passive: false });
    // al soltar, cada hoja acaba en su sitio: el scroll-snap del CSS ya lo hace; esto lo asegura si un gesto se queda a medias
    let tocando = false, tAsentar = 0;
    const asentar = () => {
      if (tocando) return;
      const k = cercana();
      if (Math.abs(pista.scrollLeft - destino(k)) > 2) ir(k, undefined, true); else marcar(k);
    };
    pista.addEventListener('scrollend', asentar);
    // por si el navegador no avisa del final (scrollend) o el dedo suelta a medias: 160 ms sin moverse y sin dedo
    pista.addEventListener('scroll', () => { clearTimeout(tAsentar); tAsentar = setTimeout(asentar, 160); }, { passive: true });
    pista.addEventListener('touchstart', () => { tocando = true; }, { passive: true });
    pista.addEventListener('touchend', () => { tocando = false; clearTimeout(tAsentar); tAsentar = setTimeout(asentar, 160); }, { passive: true });
    pista.addEventListener('touchcancel', () => { tocando = false; }, { passive: true });
    // tras un giro o un cambio de ancho de verdad, cada capítulo vuelve a su sitio
    document.addEventListener('sierra:resize', () => ir(actual, 'auto'));
    capitulos = { ir, get actual() { return actual; }, hojas, pista };
  }

  /* ============ 5. la galería: el índice marca la estancia que se ve ============ */
  const estLinks = $$('[data-est]');
  if (hayIO && estLinks.length) {
    const ioEst = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      estLinks.forEach((a) => { if (a.dataset.est === e.target.dataset.estancia) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }), { rootMargin: '-35% 0px -60% 0px' });
    $$('.estancia').forEach((s) => ioEst.observe(s));
  }

  /* ============ 6. el visor: se abre por el NOMBRE de la foto ============ */
  const visor = $('#visor'), vImg = $('#visor-img'), vPie = $('#visor-pie'), vCuenta = $('#visor-cuenta');
  const SERIE = (() => { try { return JSON.parse($('#datos-visor').textContent); } catch (e) { return []; } })();
  let pos = -1, volverA = null;
  function verFoto() {
    const f = SERIE[pos];
    vImg.removeAttribute('src');
    vImg.width = f.w; vImg.height = f.h;
    vImg.style.setProperty('--w', f.w + 'px');
    vImg.src = f.src; vImg.alt = f.alt; vImg.dataset.nombre = f.n;
    vPie.textContent = (f.apto ? f.apto + '. ' : '') + f.pie;
    vCuenta.textContent = `${pos + 1} de ${SERIE.length}`;
  }
  function abrirVisor(nombre, desde) {
    if (!visor || typeof visor.showModal !== 'function') return false;
    const i = SERIE.findIndex((f) => f.n === nombre);
    if (i < 0) return false;
    pos = i; volverA = desde;
    verFoto();
    visor.showModal();
    return true;
  }
  const pasoVisor = (d) => { pos = (pos + d + SERIE.length) % SERIE.length; verFoto(); };
  if (visor) {
    visor.addEventListener('click', (e) => {
      const p = e.target.closest('[data-visor-paso]');
      if (p) { pasoVisor(+p.dataset.visorPaso); return; }
      if (e.target.closest('[data-visor-cerrar]') || e.target === visor) visor.close();
    });
    visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pasoVisor(e.key === 'ArrowRight' ? 1 : -1); } });
    visor.addEventListener('close', () => { if (volverA) volverA.focus({ preventScroll: true }); });
  }

  /* ============ 7. el simulador (al acercarse) y «Ver fechas» de cada apartamento ============ */
  const simEl = $('[data-modulo="reserva"]');
  let sim = null;
  const montarSim = () => {
    if (sim || !simEl || !V.reserva) return sim;
    const respaldo = simEl.innerHTML;
    try { sim = V.reserva.montar(simEl, { movimiento: !quieto, densidad: sobria() ? 'sobria' : 'cuaderno' }); }
    catch (er) { console.warn('Simulador: se queda el respaldo', er); simEl.innerHTML = respaldo; simEl.classList.add('sin-modulo'); }
    return sim;
  };
  if (simEl) {
    if (hayIO) { const ioSim = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ioSim.disconnect(); montarSim(); } }, { rootMargin: '900px 0px' }); ioSim.observe(simEl); }
    else montarSim();
  }
  V.reservar = (apto) => { const r = montarSim(); if (apto && r && r.apto) r.apto(apto); cerrarMenu(); irA('#reservar'); };

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const v = e.target.closest('[data-visor]');
    if (v) { if (abrirVisor(v.dataset.visor, v)) e.preventDefault(); return; }
    const r = e.target.closest('[data-reservar]');
    if (r) { e.preventDefault(); V.reservar(r.getAttribute('data-reservar')); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2 || !$(id)) return;
    e.preventDefault();
    cerrarMenu();
    const t = $(id);
    irA(t);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
    history.replaceState(null, '', id);
  });

  /* ============ 8. excursiones: cuánto quieres conducir ============ */
  const sum = $('[data-sumario]');
  if (sum) {
    const filtros = $('.sumario__filtros', sum), lista = $('.sumario__lista', sum), items = $$('li', lista);
    filtros.hidden = false; lista.hidden = false;
    sum.classList.add('es-vivo');
    filtros.addEventListener('click', (e) => {
      const b = e.target.closest('[data-max]');
      if (!b) return;
      const max = +b.dataset.max;
      $$('[data-max]', filtros).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      items.forEach((li) => { li.hidden = +li.dataset.min > max; });
    });
  }

  /* ============ 9. cookies ============ */
  const ck = $('#cookies');
  const LLAVE = 'sierra-c-cookies';
  const leerCk = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardarCk = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) { /* sin almacenamiento */ } };
  let verMando = () => {};
  if (ck) {
    const cerrarCk = (v) => { guardarCk(v); ck.hidden = true; verMando(); };
    $('#ck-si').addEventListener('click', () => cerrarCk('si'));
    $('#ck-no').addEventListener('click', () => cerrarCk('no'));
    $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });
    if (!leerCk()) ck.hidden = false;
  }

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
        const t = $('span', copiar); const antes = t.textContent; t.textContent = 'Copiadas';
        setTimeout(() => { t.textContent = antes; }, 1800);
      }).catch(() => {});
    });
  }

  /* ============ 11. el foco del teclado: las marcas de corte de una página ============ */
  const marcas = $('#foco-marcas');
  let enfocado = null;
  if (marcas) raiz.classList.add('foco-propio');
  function ponerMarcas() {
    if (!marcas) return;
    const el = enfocado;
    if (!el || !document.contains(el)) { marcas.classList.remove('es-visible'); return; }
    const r = el.getBoundingClientRect();
    if (!r.width) { marcas.classList.remove('es-visible'); return; }
    let fijo = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { fijo = true; break; }
    const m = 5;
    marcas.classList.toggle('es-fijo', fijo);
    marcas.style.left = (r.left - m + (fijo ? 0 : scrollX)) + 'px';
    marcas.style.top = (r.top - m + (fijo ? 0 : scrollY)) + 'px';
    marcas.style.width = (r.width + 2 * m) + 'px';
    marcas.style.height = (r.height + 2 * m) + 'px';
    marcas.style.color = getComputedStyle(el).getPropertyValue('--foco').trim() || '';
    marcas.classList.add('es-visible');
  }
  let tFoco = 0;
  const mirarFoco = () => {
    clearTimeout(tFoco);
    tFoco = setTimeout(() => {
      const el = document.activeElement;
      let visible = false;
      try { visible = !!el && el !== document.body && el.matches(':focus-visible') && !el.closest('dialog'); } catch (er) { /* navegador viejo */ }
      enfocado = visible ? el : null;
      ponerMarcas();
    }, 0);
  };
  document.addEventListener('focusin', mirarFoco);
  document.addEventListener('focusout', mirarFoco);
  // dentro de la pista de capítulos el foco se mueve de lado: se recoloca al acabar el desplazamiento
  if (capitulos) capitulos.pista.addEventListener('scrollend', () => { if (enfocado) ponerMarcas(); });

  /* ============ 12. MANDO DE MAQUETA (no viaja al cliente) ============ */
  const mando = $('#mando');
  if (mando && raiz.classList.contains('revision')) {
    verMando = () => { mando.hidden = !ck.hidden; };
    const botones = $$('button[data-densidad]', mando);
    const pintarMando = () => botones.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.densidad === 'sobria') === sobria())));
    botones.forEach((b) => b.addEventListener('click', () => {
      raiz.classList.toggle('densidad-sobria', b.dataset.densidad === 'sobria');
      const u = new URL(location.href);
      if (b.dataset.densidad === 'sobria') u.searchParams.set('densidad', 'sobria'); else u.searchParams.delete('densidad');
      history.replaceState(null, '', u);
      pintarMando();
    }));
    pintarMando();
    verMando();
  }
  /* fin del MANDO DE MAQUETA */

  /* ============ 13. entradas de foto y de texto (solo con movimiento; sin él, todo quieto y completo) ============ */
  if (raiz.classList.contains('mov')) {
    const apar = $$('.aparece');
    if (hayIO) {
      const ioA = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); ioA.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      apar.forEach((el) => ioA.observe(el));
    } else apar.forEach((el) => el.classList.add('visto'));
    raiz.classList.add('mov-listo');
  }

  /* ============ 14. inactividad: la esquina de la página asoma (§5 bis, menú) ============ */
  if (caps && capitulos && hayIO && !quieto) {
    let aLaVista = false, veces = 0, tQuieto = 0;
    new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; rearmar(); }, { threshold: 0.45 }).observe(caps);
    function rearmar() {
      clearTimeout(tQuieto);
      if (!aLaVista || veces >= 2) return;
      tQuieto = setTimeout(() => {
        if (sobria() || capitulos.actual >= capitulos.hojas.length - 1) return;
        const h = capitulos.hojas[capitulos.actual];
        h.classList.add('asoma'); veces++;
        setTimeout(() => h.classList.remove('asoma'), 2200);
        rearmar();
      }, 16000);
    }
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, rearmar, { passive: true }));
    V.asomar = () => { const h = capitulos.hojas[capitulos.actual]; h.classList.add('asoma'); setTimeout(() => h.classList.remove('asoma'), 2200); };
  }

  /* ============ 15. lo que desborda en horizontal se puede recorrer con el teclado (solo si desborda) ============ */
  function desbordes() {
    $$('.tabla-caja, .fila--desliza').forEach((c) => {
      const sobra = c.scrollWidth > c.clientWidth + 2;
      if (sobra) { c.tabIndex = 0; c.setAttribute('role', 'group'); if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', 'Fotos: se desplazan de lado'); }
      else if (c.tabIndex === 0) c.removeAttribute('tabindex');
    });
  }
  desbordes();
  addEventListener('load', desbordes);
  document.addEventListener('sierra:resize', desbordes);

  /* ============ 16. resize de verdad (no el de la barra del móvil) ============ */
  let tRes = 0;
  addEventListener('resize', () => {
    if (esBarra()) return;
    clearTimeout(tRes);
    tRes = setTimeout(() => {
      anchoVista = innerWidth; altoVista = innerHeight;
      document.dispatchEvent(new CustomEvent('sierra:resize'));
      ponerMarcas();
    }, 200);
  });
  addEventListener('pageshow', () => { if (!location.hash && scrollY > 0) scrollTo(0, 0); });

  V.web = { quieto, sobria, irA, abrirVisor, capitulos, montarSim, get sim() { return sim; } };
  document.dispatchEvent(new CustomEvent('sierra:web'));
})();
