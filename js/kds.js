/*
 * KDS = pantalla de tickets que comparten COCINA y BARRA.
 * Dueño: Colaborador B. A.renderKDS(el, 'cocina' | 'barra') dibuja las 3 columnas.
 */
(function (A) {
  const COLUMNAS = [
    { estado: 'pendiente', titulo: 'Nuevos', boton: 'Empezar' },
    { estado: 'preparando', titulo: 'En preparación', boton: 'Marcar listo' },
    { estado: 'listo', titulo: 'Listos (esperan al mozo)', boton: null }
  ];

  A.renderKDS = function (el, estacion) {
    const items = A.state.items.filter(i => i.estacion === estacion).sort((a, b) => a.t - b.t);
    el.innerHTML = `<h2>${estacion === 'cocina' ? 'Cocina' : 'Barra'}</h2>
      <div class="leyenda"><span><i style="background:var(--ambar)"></i>Amarillo desde ${A.ALERTA_AMARILLA_S} s (demo)</span><span><i style="background:var(--aji)"></i>Rojo desde ${A.ALERTA_ROJA_S} s (demo)</span></div>
      <div class="kds">` + COLUMNAS.map(col => {
        const lista = items.filter(i => i.estado === col.estado);
        return `<section class="kds-col"><h3>${col.titulo} <span class="chip">${lista.length}</span></h3>` +
          (lista.length ? lista.map(i => `<article class="ticket" data-alerta="${col.estado === 'listo' ? 0 : 1}">
            <div class="ticket-cab"><span class="ticket-mesa">Mesa ${i.mesa}</span><span class="ticket-tiempo" data-since="${col.estado === 'listo' ? (i.tListo || i.t) : i.t}"></span></div>
            <div class="ticket-plato">${i.cant} × ${A.esc(i.nombre)}</div>
            ${i.nota ? `<div class="nota">⚠ ${A.esc(i.nota)}</div>` : ''}
            ${col.boton ? `<button class="btn primary" data-avanzar="${i.id}">${col.boton}</button>` : ''}
          </article>`).join('') : '<div class="vacio">Sin tickets</div>') + '</section>';
      }).join('') + '</div>';

    el.querySelectorAll('[data-avanzar]').forEach(b => b.onclick = () => {
      const r = A.api.avanzar(+b.dataset.avanzar);
      if (r.faltantes && r.faltantes.length) A.toast('Stock insuficiente de: ' + r.faltantes.join(', '), true);
    });
  };
})(window.App);
