/*
 * PANTALLA PRODUCCIÓN: preparaciones base (tandas), inventario de insumos y costo de cada plato.
 * Dueño: Colaborador B.
 */
(function (A) {
  function pct(v, max) { return Math.max(0, Math.min(100, Math.round(v / max * 100))); }

  // B2: costo de insumos / precio SIN IGV. Umbrales a confirmar con el equipo (L3).
  const COSTO_BUENO = 30;  // hasta 30 %  -> Bueno
  const COSTO_ALTO = 40;   // hasta 40 %  -> Revisar; más de 40 % -> Alto

  function filaCosto(p) {
    const base = A.desglose(p.precio).base, receta = A.RECETAS[p.id];
    const cab = `<tr><td>${A.esc(p.nombre)}</td>`;
    if (!receta) return cab + `<td class="num">—</td><td class="num">${A.fmt(base)}</td><td class="num">—</td><td class="num">—</td><td><span class="chip warn">Falta receta</span></td></tr>`;
    let costo = 0, desconocido = false;
    receta.forEach(r => { const i = A.insumo(r.insumo); if (i) costo += r.cant * i.costo; else desconocido = true; });
    if (desconocido) return cab + `<td class="num">—</td><td class="num">${A.fmt(base)}</td><td class="num">—</td><td class="num">—</td><td><span class="chip bad">Insumo no existe</span></td></tr>`;
    const porc = costo / base * 100;
    const chip = porc <= COSTO_BUENO ? '<span class="chip ok">Bueno</span>' : porc <= COSTO_ALTO ? '<span class="chip warn">Revisar</span>' : '<span class="chip bad">Alto</span>';
    return cab + `<td class="num">${A.fmt(costo)}</td><td class="num">${A.fmt(base)}</td><td class="num">${porc.toFixed(1)} %</td><td class="num">${A.fmt(base - costo)}</td><td>${chip}</td></tr>`;
  }

  A.screens.produccion = {
    titulo: 'Producción',
    render(el) {
      const s = A.state;
      const prep = A.PREPARACIONES.map(p => {
        const v = s.prep[p.id], bajo = v < p.par * 0.5;
        return `<tr><td>${p.nombre}</td><td class="num">${v} / ${p.par}</td>
          <td><div class="barra-stock ${bajo ? 'bajo' : ''}"><i style="width:${pct(v, p.par)}%"></i></div></td>
          <td>${bajo ? '<span class="chip bad">Producir</span>' : '<span class="chip ok">OK</span>'}</td>
          <td><button class="btn small" data-tanda="${p.id}">+ Tanda (${p.tanda})</button></td></tr>`;
      }).join('');
      const ins = A.INSUMOS.map(i => {
        const v = s.stock[i.id], bajo = v < i.minimo;
        return `<tr><td>${i.nombre}</td><td class="num">${Math.round(v)} ${i.unidad}</td><td class="num">${i.minimo}</td>
          <td>${v < 0 ? '<span class="chip bad">Negativo</span>' : bajo ? '<span class="chip warn">Bajo mínimo</span>' : '<span class="chip ok">OK</span>'}</td>
          <td><button class="btn small" data-ingreso="${i.id}">+ Ingreso</button></td></tr>`;
      }).join('');
      const costos = A.MENU.map(filaCosto).join('');
      const mov = s.auditoria.filter(a => ['producción', 'ingreso inventario'].includes(a.accion)).slice(0, 6)
        .map(a => `<li>${new Date(a.t).toLocaleTimeString('es-PE')} · ${A.esc(a.detalle)}</li>`).join('');

      el.innerHTML = `<h2>Producción e inventario</h2><div class="prod-grid">
        <div class="card"><h3 style="margin-top:0">Preparaciones base</h3>
          <table><tr><th>Preparación</th><th class="num">Stock</th><th></th><th>Estado</th><th></th></tr>${prep}</table></div>
        <div class="card"><h3 style="margin-top:0">Insumos</h3>
          <table><tr><th>Insumo</th><th class="num">Stock</th><th class="num">Mínimo</th><th>Estado</th><th></th></tr>${ins}</table>
          <p class="muted">El stock baja solo cuando cocina empieza un plato que tiene receta.</p></div>
        <div class="card card-ancha"><h3 style="margin-top:0">Costo y margen por plato</h3>
          <div class="tabla-scroll"><table><tr><th>Plato</th><th class="num">Costo insumos</th><th class="num">Precio sin IGV</th><th class="num">Costo / precio</th><th class="num">Margen</th><th>Estado</th></tr>${costos}</table></div>
          <p class="muted">Se compara contra el precio SIN IGV, no contra el de la carta. Bueno: hasta ${COSTO_BUENO} %. Revisar: hasta ${COSTO_ALTO} %. Alto: más de ${COSTO_ALTO} %.</p></div>
        <div class="card"><h3 style="margin-top:0">Últimos movimientos</h3>${mov ? `<ul class="lineas">${mov}</ul>` : '<p class="muted">Aún no hay movimientos.</p>'}</div>
      </div>`;

      el.querySelectorAll('[data-tanda]').forEach(b => b.onclick = () => { A.api.registrarTanda(b.dataset.tanda); A.toast('Tanda registrada'); });
      el.querySelectorAll('[data-ingreso]').forEach(b => b.onclick = () => {
        const ins = A.insumo(b.dataset.ingreso), m = A.modal(`<h3>Ingreso de ${A.esc(ins.nombre)}</h3>
          <label>Cantidad (${ins.unidad})<input id="cant" type="number" min="1" value="1000"></label>
          <div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="ok">Registrar</button></div>`);
        m.querySelector('#ok').onclick = () => { A.api.ingresarInsumo(ins.id, m.querySelector('#cant').value); A.cerrarModal(); };
      });
    }
  };
})(window.App);
