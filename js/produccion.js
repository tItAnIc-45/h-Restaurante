/*
 * PANTALLA PRODUCCIÓN: preparaciones base (tandas) e inventario de insumos.
 * Dueño: Colaborador B.
 */
(function (A) {
  function pct(v, max) { return Math.max(0, Math.min(100, Math.round(v / max * 100))); }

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
      // Costo del lomo saltado según la receta (misma cuenta de la investigación)
      const costoLomo = A.RECETAS.lomo.reduce((a, r) => a + r.cant * A.insumo(r.insumo).costo, 0);
      const precioBase = A.desglose(A.plato('lomo').precio).base;
      const mov = s.auditoria.filter(a => ['producción', 'ingreso inventario'].includes(a.accion)).slice(0, 6)
        .map(a => `<li>${new Date(a.t).toLocaleTimeString('es-PE')} · ${A.esc(a.detalle)}</li>`).join('');

      el.innerHTML = `<h2>Producción e inventario</h2><div class="prod-grid">
        <div class="card"><h3 style="margin-top:0">Preparaciones base</h3>
          <table><tr><th>Preparación</th><th class="num">Stock</th><th></th><th>Estado</th><th></th></tr>${prep}</table></div>
        <div class="card"><h3 style="margin-top:0">Insumos</h3>
          <table><tr><th>Insumo</th><th class="num">Stock</th><th class="num">Mínimo</th><th>Estado</th><th></th></tr>${ins}</table>
          <p class="muted">El stock baja solo cuando cocina empieza un plato que tiene receta (hoy solo el lomo saltado).</p></div>
        <div class="card"><h3 style="margin-top:0">Costo del lomo saltado</h3>
          <p>Costo de insumos: <b>${A.fmt(costoLomo)}</b> · Precio sin IGV: <b>${A.fmt(precioBase)}</b> · Costo/precio: <b>${(costoLomo / precioBase * 100).toFixed(1)} %</b></p>
          <p class="muted">Se compara contra el precio SIN IGV, no contra el de la carta.</p></div>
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
