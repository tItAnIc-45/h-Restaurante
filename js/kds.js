/*
 * KDS = pantalla de tickets que comparten COCINA y BARRA.
 * Dueño: Colaborador B. A.renderKDS(el, 'cocina' | 'barra') dibuja las 3 columnas.
 *
 * B4: filtro por subestación (fría / caliente / parrilla). Se lee de plato.subestacion en A.MENU (datos.js).
 * B5: aviso sonoro cuando llega un ticket nuevo y aviso cuando uno pasa a rojo.
 */
(function (A) {
  const COLUMNAS = [
    { estado: 'pendiente', titulo: 'Nuevos', boton: 'Empezar' },
    { estado: 'preparando', titulo: 'En preparación', boton: 'Marcar listo' },
    { estado: 'listo', titulo: 'Listos (esperan al mozo)', boton: null }
  ];
  const SUBESTACIONES = { fria: 'Fría', caliente: 'Caliente', parrilla: 'Parrilla' };
  const ACTIVO = ['pendiente', 'preparando', 'listo'];

  // Estado solo visual (no se guarda en localStorage).
  A.ui.kdsFiltro = A.ui.kdsFiltro || {};   // { cocina: 'fria', barra: 'todas' }
  A.ui.kdsVistos = A.ui.kdsVistos || {};   // tickets nuevos ya vistos, por estación
  if (A.ui.sonido === undefined) A.ui.sonido = true;

  // ---------- B5: sonido ----------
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

  // ---------- B4: filtro por subestación ----------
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

  // ---------- B5: aviso de ticket nuevo ----------
  function avisarNuevos(estacion, todos) {
    const pendientes = todos.filter(i => i.estado === 'pendiente');
    const vistos = A.ui.kdsVistos[estacion];
    if (vistos) { // la primera vez solo se anota lo que ya estaba, sin sonar
      const nuevos = pendientes.filter(i => !vistos.has(clave(i)) && pasaFiltro(estacion, i));
      if (nuevos.length) {
        pitido(SONIDO_NUEVO);
        A.toast('Nuevo ticket: ' + nuevos.map(i => 'Mesa ' + i.mesa + ' · ' + i.cant + ' × ' + i.nombre).slice(0, 2).join(' / ') +
          (nuevos.length > 2 ? ' y ' + (nuevos.length - 2) + ' más' : ''));
      }
    }
    A.ui.kdsVistos[estacion] = new Set(pendientes.map(clave));
  }

  A.renderKDS = function (el, estacion) {
    const todos = A.state.items.filter(i => i.estacion === estacion);
    avisarNuevos(estacion, todos);

    const subs = subestacionesDe(estacion), filtro = filtroActual(estacion);
    const items = todos.filter(i => pasaFiltro(estacion, i)).sort((a, b) => a.t - b.t);
    const cuenta = sub => todos.filter(i => ACTIVO.includes(i.estado) && (sub === 'todas' || subDe(i) === sub)).length;
    const botonesFiltro = subs.length
      ? `<div class="filtros">` + ['todas'].concat(subs).map(k =>
          `<button class="btn filtro ${filtro === k ? 'activo' : ''}" data-filtro="${k}">${k === 'todas' ? 'Todas' : SUBESTACIONES[k] || k} <span class="chip">${cuenta(k)}</span></button>`).join('') + '</div>'
      : '';

    el.innerHTML = `<h2>${estacion === 'cocina' ? 'Cocina' : 'Barra'}</h2>
      ${botonesFiltro}
      <div class="leyenda"><span><i style="background:var(--ambar)"></i>Amarillo desde ${A.ALERTA_AMARILLA_S} s (demo)</span><span><i style="background:var(--aji)"></i>Rojo desde ${A.ALERTA_ROJA_S} s (demo)</span>
        <button class="btn small ghost" id="sonido">${A.ui.sonido ? '🔔 Sonido: activado' : '🔕 Sonido: apagado'}</button></div>
      <div class="kds">` + COLUMNAS.map(col => {
        const lista = items.filter(i => i.estado === col.estado);
        return `<section class="kds-col"><h3>${col.titulo} <span class="chip">${lista.length}</span></h3>` +
          (lista.length ? lista.map(i => `<article class="ticket" data-alerta="${col.estado === 'listo' ? 0 : 1}">
            <div class="ticket-cab"><span class="ticket-mesa">Mesa ${i.mesa}</span><span class="ticket-tiempo" data-since="${col.estado === 'listo' ? (i.tListo || i.t) : i.t}"></span></div>
            <div class="ticket-plato">${i.cant} × ${A.esc(i.nombre)}${subDe(i) && subs.length ? ` <span class="chip sub">${SUBESTACIONES[subDe(i)] || A.esc(subDe(i))}</span>` : ''}</div>
            ${i.nota ? `<div class="nota">⚠ ${A.esc(i.nota)}</div>` : ''}
            ${col.boton ? `<button class="btn primary" data-avanzar="${i.id}">${col.boton}</button>` : ''}
          </article>`).join('') : '<div class="vacio">Sin tickets</div>') + '</section>';
      }).join('') + '</div>';

    el.querySelectorAll('[data-avanzar]').forEach(b => b.onclick = () => {
      const r = A.api.avanzar(+b.dataset.avanzar);
      if (r.faltantes && r.faltantes.length) A.toast('Stock insuficiente de: ' + r.faltantes.join(', '), true);
    });
    el.querySelectorAll('[data-filtro]').forEach(b => b.onclick = () => { A.ui.kdsFiltro[estacion] = b.dataset.filtro; A.refresh(); });
    el.querySelector('#sonido').onclick = () => {
      A.ui.sonido = !A.ui.sonido;
      if (A.ui.sonido) pitido([[880, 0.12]]); // prueba corta al activarlo
      A.refresh();
    };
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
