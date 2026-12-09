/*
 * KDS = pantalla de tickets que comparten COCINA y BARRA.   Dueño: Colaborador B.
 * A.renderKDS(el, 'cocina' | 'barra') dibuja las 3 columnas, el resumen y los avisos.
 *
 * B3: franja roja "ALERGIA" arriba del ticket.
 * B4: filtro por subestación (fría / caliente / parrilla) con plato.subestacion de A.MENU.
 * B5: aviso sonoro al llegar un ticket nuevo y cuando uno pasa a rojo.
 * E1: tema oscuro (css/kds.css), anillo de tiempo, resumen agrupado y columnas en pestañas en celular.
 *
 * Este archivo también define A.vb: pequeñas ayudas visuales que usa produccion.js (iconos, animaciones).
 */
(function (A) {
  const COLUMNAS = [
    { estado: 'pendiente', titulo: 'Nuevos', corto: 'Nuevos', boton: 'Empezar', clase: 'primary' },
    { estado: 'preparando', titulo: 'En preparación', corto: 'En prep.', boton: 'Marcar listo', clase: 'listo' },
    { estado: 'listo', titulo: 'Listos · esperan al mozo', corto: 'Listos', boton: null }
  ];
  // Qué muestra cada estación. Para activar el resumen o los indicadores en Cocina: panel/kpis = true.
  const CONFIG = {
    cocina: { titulo: 'Cocina', panel: false, kpis: false, unidad: 'Platos' },
    barra: { titulo: 'Barra', panel: true, kpis: true, unidad: 'Tragos' }
  };
  const SUBESTACIONES = { fria: 'Fría', caliente: 'Caliente', parrilla: 'Parrilla' };
  const ACTIVO = ['pendiente', 'preparando', 'listo'];
  const C_ANILLO = 2 * Math.PI * 21; // circunferencia del anillo de tiempo (radio 21)

  // Estado solo visual (no se guarda en localStorage).
  A.ui.kdsFiltro = A.ui.kdsFiltro || {};   // { cocina: 'fria', barra: 'todas' }
  A.ui.kdsVistos = A.ui.kdsVistos || {};   // tickets nuevos ya vistos, por estación
  A.ui.kdsCol = A.ui.kdsCol || {};         // columna visible en celular, por estación
  if (A.ui.sonido === undefined) A.ui.sonido = true;

  // =====================================================================
  // A.vb: ayudas visuales compartidas (iconos, animaciones de carga)
  // =====================================================================
  const reducido = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONOS = {
    caja: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    alerta: '<path d="M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    tendencia: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    recibo: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
    carrito: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 11.5a2 2 0 0 0 2 1.5h7.6a2 2 0 0 0 2-1.5L21 7H6"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    sonido: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12"/>',
    mudo: '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>'
  };
  const icono = (n, px) => `<svg class="ico" width="${px || 18}" height="${px || 18}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n] || ''}</svg>`;
  const mmss = seg => { seg = Math.max(0, Math.round(seg)); return String(Math.floor(seg / 60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0'); };

  // Para animar solo lo que cambió: se recuerda el último valor dibujado de cada barra, dona o número.
  // Al hacer clic en una pestaña se olvida todo, y así la pantalla "carga" con animación.
  const prev = {};
  document.addEventListener('click', e => { if (e.target.closest('[data-tab]')) Object.keys(prev).forEach(k => delete prev[k]); }, true);
  const desde = (clave, hasta) => { const d = clave in prev ? prev[clave] : 0; prev[clave] = hasta; return d; };

  // Los elementos con data-prop y data-hasta arrancan en su valor anterior y se mueven al nuevo (transición CSS).
  function animar(root) {
    const els = root.querySelectorAll('[data-hasta]');
    const ir = () => els.forEach(e => { e.style[e.dataset.prop] = e.dataset.hasta; });
    if (reducido()) ir(); else requestAnimationFrame(() => requestAnimationFrame(ir));
    root.querySelectorAll('[data-cuenta]').forEach(e => {
      const a = +e.dataset.de, b = +e.dataset.cuenta, dec = +e.dataset.dec || 0, pre = e.dataset.pre || '', suf = e.dataset.suf || '';
      const txt = v => pre + v.toFixed(dec) + suf;
      if (a === b || reducido()) { e.textContent = txt(b); return; }
      const t0 = performance.now();
      (function paso(t) {
        const k = Math.min(1, (t - t0) / 800);
        e.textContent = txt(a + (b - a) * (1 - Math.pow(1 - k, 3)));
        if (k < 1 && e.isConnected) requestAnimationFrame(paso);
      })(t0);
    });
  }
  A.vb = { icono, mmss, desde, animar, reducido };

  // Cuando se muestra una de estas pantallas se activa el tema oscuro (body.tema-b) y al irse se quita.
  new MutationObserver(() => document.body.classList.toggle('tema-b', !!document.querySelector('.vb')))
    .observe(document.getElementById('app'), { childList: true });

  // =====================================================================
  // B5: sonido
  // =====================================================================
  // Los navegadores no dejan sonar nada hasta que la persona hace un clic: por eso
  // se "despierta" el audio con cualquier clic o toque (el acceso por PIN ya es un clic).
  let ctx = null;
  function audio() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
    return ctx;
  }
  ['click', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, audio, { passive: true }));

  const SONIDO_NUEVO = [[880, 0.15], [1175, 0.22]];          // dos notas agudas
  const SONIDO_ROJO = [[440, 0.2], [440, 0.2], [440, 0.3]];   // tres notas graves

  function pitido(notas) {
    const c = audio();
    if (!A.ui.sonido || !c || c.state !== 'running') return;
    let t = c.currentTime;
    notas.forEach(([freq, dur]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + dur + 0.02);
      t += dur + 0.05;
    });
  }

  // =====================================================================
  // B4: filtro por subestación  ·  B3: alergia
  // =====================================================================
  // B3: alergia = el campo i.alergia (lo envía el Salón, tarea A3) o, mientras tanto, la palabra "alerg" en la nota.
  const tieneAlergia = i => !!i.alergia || /alerg/i.test(i.nota || '');
  const subDe = i => (A.plato(i.plato) || {}).subestacion || '';
  const clave = i => i.id + '-' + i.t;   // id solo no basta: al reiniciar la demo los id vuelven a 1

  function subestacionesDe(estacion) {
    const subs = [];
    A.MENU.forEach(p => { if (p.estacion === estacion && p.subestacion && !subs.includes(p.subestacion)) subs.push(p.subestacion); });
    const orden = Object.keys(SUBESTACIONES);
    return subs.sort((a, b) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99)); // Fría, Caliente, Parrilla
  }
  function filtroActual(estacion) {
    const f = A.ui.kdsFiltro[estacion] || 'todas';
    return f === 'todas' || subestacionesDe(estacion).includes(f) ? f : 'todas';
  }
  const pasaFiltro = (estacion, i) => { const f = filtroActual(estacion); return f === 'todas' || subDe(i) === f; };

  // B5: aviso de ticket nuevo. Devuelve las claves de los tickets nuevos (para la animación de entrada).
  function avisarNuevos(estacion, todos) {
    const pendientes = todos.filter(i => i.estado === 'pendiente');
    const vistos = A.ui.kdsVistos[estacion];
    const nuevosTodos = new Set();
    if (vistos) { // la primera vez solo se anota lo que ya estaba, sin sonar
      pendientes.forEach(i => { if (!vistos.has(clave(i))) nuevosTodos.add(clave(i)); });
      const nuevos = pendientes.filter(i => nuevosTodos.has(clave(i)) && pasaFiltro(estacion, i));
      if (nuevos.length) {
        pitido(SONIDO_NUEVO);
        A.toast('Nuevo ticket: ' + nuevos.map(i => 'Mesa ' + i.mesa + ' · ' + i.cant + ' × ' + i.nombre).slice(0, 2).join(' / ') +
          (nuevos.length > 2 ? ' y ' + (nuevos.length - 2) + ' más' : ''));
      }
    }
    A.ui.kdsVistos[estacion] = new Set(pendientes.map(clave));
    return nuevosTodos;
  }

  // =====================================================================
  // E1: piezas de la pantalla
  // =====================================================================
  function promedioPrep(todos) {
    const v = todos.filter(i => (i.estado === 'listo' || i.estado === 'servido') && i.tListo && i.tListo >= i.t).map(i => (i.tListo - i.t) / 1000);
    return v.length ? mmss(v.reduce((a, b) => a + b, 0) / v.length) : '—';
  }

  // Anillo de tiempo: se llena hasta el tiempo de alerta roja. Su color lo da la clase alerta-* del ticket.
  function anillo(desdeMs) {
    const frac = Math.min(1, (Date.now() - desdeMs) / 1000 / A.ALERTA_ROJA_S);
    return `<div class="anillo" data-desde="${desdeMs}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="pista" cx="24" cy="24" r="21"/>
      <circle class="arco" cx="24" cy="24" r="21" stroke-dasharray="${C_ANILLO.toFixed(2)}" style="stroke-dashoffset:${(C_ANILLO * (1 - frac)).toFixed(2)}"/></svg>
      <span class="ticket-tiempo" data-since="${desdeMs}"></span></div>`;
  }
  function actualizarAnillos() {
    document.querySelectorAll('.anillo').forEach(a => {
      const frac = Math.min(1, (Date.now() - Number(a.dataset.desde)) / 1000 / A.ALERTA_ROJA_S);
      a.querySelector('.arco').style.strokeDashoffset = (C_ANILLO * (1 - frac)).toFixed(2);
    });
  }
  setInterval(actualizarAnillos, 1000);

  function ticketHTML(i, col, subs, entra) {
    const alergia = tieneAlergia(i), sub = subDe(i);
    const desdeMs = col.estado === 'listo' ? (i.tListo || i.t) : i.t;
    return `<article class="ticket${alergia ? ' con-alergia' : ''}${entra ? ' entra' : ''}" data-id="${i.id}" data-alerta="${col.estado === 'listo' ? 0 : 1}">
      ${alergia ? `<div class="alergia-banda">${icono('alerta', 16)} ALERGIA${i.nota ? ': ' + A.esc(i.nota) : ''}</div>` : ''}
      <div class="ticket-cab"><span class="ticket-mesa">Mesa ${i.mesa}</span>${anillo(desdeMs)}</div>
      <div class="ticket-plato"><span class="cant">${i.cant}×</span> <span>${A.esc(i.nombre)}</span>${sub && subs.length ? ` <span class="chip sub">${SUBESTACIONES[sub] || A.esc(sub)}</span>` : ''}</div>
      ${!alergia && i.nota ? `<div class="ticket-nota">${icono('alerta', 14)} ${A.esc(i.nota)}</div>` : ''}
      ${col.boton ? `<button class="btn ${col.clase}" data-avanzar="${i.id}">${col.boton}</button>` : ''}
    </article>`;
  }

  // Resumen lateral: mismos platos de varias mesas = una sola tarea.
  function panelHTML(estacion, todos) {
    const grupos = {};
    todos.filter(i => i.estado === 'pendiente').forEach(i => { grupos[i.nombre] = (grupos[i.nombre] || 0) + i.cant; });
    const filas = Object.entries(grupos).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const max = filas.length ? filas[0][1] : 1, tonos = ['ambar', 'aji', 'verde', 'violeta'];
    const barras = filas.length ? filas.map(([nombre, n], k) => {
      const hasta = Math.round(n / max * 100), de = Math.round(desde('g-' + estacion + nombre, hasta));
      return `<li><span>${A.esc(nombre)}</span><div class="barra"><i class="tono-${tonos[k % tonos.length]}" style="width:${de}%" data-prop="width" data-hasta="${hasta}%"></i></div><b>${n}</b></li>`;
    }).join('') : '<li class="vacio-txt">Nada pendiente por preparar.</li>';

    const usados = new Set();
    A.MENU.filter(p => p.estacion === estacion).forEach(p => (A.RECETAS[p.id] || []).forEach(r => usados.add(r.insumo)));
    const bajos = A.INSUMOS.filter(i => usados.has(i.id) && A.state.stock[i.id] < i.minimo);
    const stock = bajos.length ? bajos.slice(0, 3).map(i => `<div class="stock-fila"><b>${A.esc(i.nombre)}</b><span class="chip bad">Reponer</span></div>`).join('') +
        (bajos.length > 3 ? `<p class="muted pequeno">y ${bajos.length - 3} más (ver Producción)</p>` : '')
      : '<div class="stock-fila"><b>Todo en orden</b><span class="chip ok">OK</span></div>';
    return `<aside class="vb-card panel-agrupado"><h3>Por preparar (agrupado)</h3><p class="muted pequeno">Mismos ${A.esc(CONFIG[estacion].unidad.toLowerCase())} de varias mesas, una sola tarea</p>
      <ul class="barras">${barras}</ul><div class="stock-bajo"><span class="muted pequeno">Stock bajo</span>${stock}</div></aside>`;
  }

  function kpisHTML(estacion, todos) {
    const u = CONFIG[estacion].unidad, vivos = todos.filter(i => i.estado !== 'anulado');
    const servidos = todos.filter(i => i.estado === 'servido').reduce((a, i) => a + i.cant, 0);
    const pend = todos.filter(i => i.estado === 'pendiente' || i.estado === 'preparando').reduce((a, i) => a + i.cant, 0);
    const cuenta = {}; vivos.forEach(i => { cuenta[i.nombre] = (cuenta[i.nombre] || 0) + i.cant; });
    const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
    const k = (et, val) => `<div class="kpi"><span class="kpi-et">${et}</span><b class="kpi-val">${val}</b></div>`;
    return `<div class="vb-kpis">${k(u + ' servidos hoy', servidos)}${k('Tiempo promedio', promedioPrep(todos))}${k('Más pedido', top ? A.esc(top[0]) : '—')}${k('Pendientes', pend)}</div>`;
  }

  // =====================================================================
  // Pantalla
  // =====================================================================
  A.renderKDS = function (el, estacion) {
    const cfg = CONFIG[estacion], todos = A.state.items.filter(i => i.estacion === estacion);
    const nuevosKeys = avisarNuevos(estacion, todos);

    const subs = subestacionesDe(estacion), filtro = filtroActual(estacion);
    const items = todos.filter(i => pasaFiltro(estacion, i)).sort((a, b) => a.t - b.t);
    const cuenta = sub => todos.filter(i => ACTIVO.includes(i.estado) && (sub === 'todas' || subDe(i) === sub)).length;
    const activos = cuenta('todas'), colMovil = A.ui.kdsCol[estacion] || 'pendiente';

    const pills = subs.length ? ['todas'].concat(subs).map(k =>
      `<button class="pill${filtro === k ? ' activo' : ''}" data-filtro="${k}">${k === 'todas' ? 'Todas' : SUBESTACIONES[k] || k} <span class="pill-n">${cuenta(k)}</span></button>`).join('') : '';
    const sonido = `<button class="pill" id="sonido">${icono(A.ui.sonido ? 'sonido' : 'mudo', 16)} Sonido ${A.ui.sonido ? 'activado' : 'apagado'}</button>`;

    const columnas = COLUMNAS.map(col => {
      const lista = items.filter(i => i.estado === col.estado);
      return `<section class="kds-col${colMovil === col.estado ? ' activa' : ''}" data-estado="${col.estado}">
        <h3>${col.titulo} <span class="pill-n">${lista.length}</span></h3>` +
        (lista.length ? lista.map(i => ticketHTML(i, col, subs, col.estado === 'pendiente' && nuevosKeys.has(clave(i)))).join('') : '<div class="vacio">Sin tickets</div>') + '</section>';
    }).join('');
    const segmentos = COLUMNAS.map(col => `<button class="${colMovil === col.estado ? 'activa' : ''}" data-col="${col.estado}">${col.corto} <span class="pill-n">${items.filter(i => i.estado === col.estado).length}</span></button>`).join('');

    el.innerHTML = `<div class="vb">
      <header class="vb-cab"><div><h2>${cfg.titulo}</h2><p class="sub">${activos} ${activos === 1 ? 'ticket activo' : 'tickets activos'} · tiempo promedio ${promedioPrep(todos)}</p></div>
        <div class="vb-cab-acc">${pills}${sonido}</div></header>
      <nav class="kds-seg" aria-label="Columnas">${segmentos}</nav>
      <div class="kds${cfg.panel ? ' con-panel' : ''}">${columnas}${cfg.panel ? panelHTML(estacion, todos) : ''}</div>
      ${cfg.kpis ? kpisHTML(estacion, todos) : ''}</div>`;

    el.querySelectorAll('[data-avanzar]').forEach(b => b.onclick = () => {
      const id = +b.dataset.avanzar, antes = el.querySelector('.ticket[data-id="' + id + '"]').getBoundingClientRect();
      const r = A.api.avanzar(id); // la pantalla se vuelve a dibujar sola
      if (r.faltantes && r.faltantes.length) A.toast('Stock insuficiente de: ' + r.faltantes.join(', '), true);
      // El ticket "vuela" de su sitio anterior a la columna siguiente (350 ms).
      const nuevo = document.querySelector('.ticket[data-id="' + id + '"]');
      if (nuevo && nuevo.offsetParent && nuevo.animate && !reducido()) {
        const d = nuevo.getBoundingClientRect(), dx = antes.left - d.left, dy = antes.top - d.top;
        if (dx || dy) nuevo.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    });
    el.querySelectorAll('[data-filtro]').forEach(b => b.onclick = () => { A.ui.kdsFiltro[estacion] = b.dataset.filtro; A.refresh(); });
    el.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { A.ui.kdsCol[estacion] = b.dataset.col; A.refresh(); });
    el.querySelector('#sonido').onclick = () => {
      A.ui.sonido = !A.ui.sonido;
      if (A.ui.sonido) pitido([[880, 0.12]]); // prueba corta al activarlo
      A.refresh();
    };
    animar(el);
  };

  // ---------- B5: aviso cuando un ticket pasa a rojo ----------
  // Se revisa cada segundo. Un ticket se avisa UNA sola vez (por eso el Set).
  const avisadosRojo = new Set();
  setInterval(() => {
    const est = A.ui.tab;
    if ((est !== 'cocina' && est !== 'barra') || !A.usuario()) return;
    const ahora = Date.now(), rojos = [];
    A.state.items.forEach(i => {
      if (i.estacion !== est || (i.estado !== 'pendiente' && i.estado !== 'preparando')) return;
      if ((ahora - i.t) / 1000 < A.ALERTA_ROJA_S || avisadosRojo.has(clave(i))) return;
      avisadosRojo.add(clave(i));
      if (pasaFiltro(est, i)) rojos.push(i);
    });
    if (!rojos.length) return;
    pitido(SONIDO_ROJO);
    A.toast('Demora (rojo): ' + rojos.map(i => 'Mesa ' + i.mesa + ' · ' + i.nombre).slice(0, 3).join(' / ') +
      (rojos.length > 3 ? ' y ' + (rojos.length - 3) + ' más' : ''), true);
  }, 1000);
})(window.App);
