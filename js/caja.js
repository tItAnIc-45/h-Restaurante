/*
 * PANTALLA CAJA: cobro (boleta/factura), comprobantes, cola sin internet y arqueo ciego.
 * Dueño: Colaborador A. Reglas de cobro y cierre viven en estado.js (A.api.cobrar / cerrarCaja).
 */
(function (A) {
  const METODOS = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', yape: 'Yape', plin: 'Plin' };

  function modalCobro(mesa) {
    const cuenta = A.cuentaMesa(mesa), total = A.totalItems(cuenta), d = A.desglose(total);
    const filas = cuenta.map(i => `<tr><td>${i.cant} × ${A.esc(i.nombre)}</td><td class="num">${A.fmt(i.precio * i.cant)}</td></tr>`).join('');
    const m = A.modal(`<h3>Cobrar mesa ${mesa}</h3><table>${filas}</table>
      <div class="tipo-row" style="margin-top:12px"><label><input type="radio" name="tipo" value="boleta" checked> Boleta</label><label><input type="radio" name="tipo" value="factura"> Factura</label></div>
      <label id="l-doc">DNI (opcional en boleta menor a S/ 700)<input id="doc" inputmode="numeric" maxlength="11"></label>
      <label>Nombre o razón social<input id="nom" placeholder="Clientes varios"></label>
      <label>Método de pago<select id="met">${Object.entries(METODOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label>Propina voluntaria (S/)<input id="prop" type="number" min="0" step="0.5" value="0"></label>
      <label id="l-rec">Efectivo recibido (S/)<input id="rec" type="number" min="0" step="0.5" value="${Math.ceil(total / 10) * 10}"></label>
      <div class="totales"><div><span>Base imponible</span><span>${A.fmt(d.base)}</span></div><div><span>IGV (18 %)</span><span>${A.fmt(d.igv)}</span></div>
        <div><span>Total consumo</span><span>${A.fmt(total)}</span></div><div><span>Propina</span><span id="t-prop"></span></div>
        <div class="grande"><span>A cobrar</span><span id="t-cobrar"></span></div><div id="fila-vuelto"><span>Vuelto</span><span id="t-vuelto"></span></div></div>
      <div class="error" id="err"></div>
      <p class="sim">Comprobante SIMULADO: no tiene validez ante SUNAT.</p>
      <div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="emitir">Emitir comprobante</button></div>`);
    const $ = s => m.querySelector(s);
    const leer = () => ({ tipo: m.querySelector('[name=tipo]:checked').value, doc: $('#doc').value, nombre: $('#nom').value, metodo: $('#met').value, propina: $('#prop').value, recibido: $('#rec').value });
    const calc = () => {
      const x = leer(), prop = Math.max(0, Number(x.propina) || 0), cobrar = total + prop, ef = x.metodo === 'efectivo';
      $('#t-prop').textContent = A.fmt(prop); $('#t-cobrar').textContent = A.fmt(cobrar);
      $('#l-rec').style.display = ef ? '' : 'none'; $('#fila-vuelto').style.display = ef ? '' : 'none';
      $('#t-vuelto').textContent = A.fmt(Math.max(0, (Number(x.recibido) || 0) - cobrar));
      $('#l-doc').firstChild.textContent = x.tipo === 'factura' ? 'RUC (11 dígitos)' : 'DNI (opcional en boleta menor a S/ 700)';
    };
    m.querySelectorAll('input,select').forEach(e => { e.oninput = calc; e.onchange = calc; });
    calc();
    $('#emitir').onclick = () => {
      const r = A.api.cobrar(mesa, leer());
      if (!r.ok) { $('#err').textContent = r.error; return; }
      A.cerrarModal();
      A.toast(`${r.comp.serie}-${r.comp.num} emitida` + (r.comp.estado === 'pendiente' ? ' (en cola, sin internet)' : ''));
    };
  }

  function modalCierre() {
    const m = A.modal(`<h3>Cerrar caja (arqueo ciego)</h3>
      <p class="muted">Cuenta el efectivo del cajón y escribe el total. El sistema no te muestra cuánto debería haber hasta que confirmes.</p>
      <label>Efectivo contado (S/)<input id="contado" type="number" min="0" step="0.1"></label>
      <div id="extra" hidden><label>PIN de supervisor<input id="pin" type="password"></label><label>Motivo del descuadre<input id="motivo"></label></div>
      <div class="error" id="err"></div>
      <div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="ok">Cerrar caja</button></div>`);
    m.querySelector('#ok').onclick = () => {
      const c = m.querySelector('#contado').value;
      if (c === '') { m.querySelector('#err').textContent = 'Escribe el efectivo contado'; return; }
      const r = A.api.cerrarCaja(Number(c), m.querySelector('#pin').value, m.querySelector('#motivo').value);
      if (!r.ok) { m.querySelector('#err').textContent = r.error; m.querySelector('#extra').hidden = !/descuadre/.test(r.error); return; }
      A.cerrarModal();
    };
  }

  A.screens.caja = {
    titulo: 'Caja',
    render(el) {
      const s = A.state, c = s.caja;
      const porMetodo = {}; c.movimientos.forEach(x => { porMetodo[x.metodo] = (porMetodo[x.metodo] || 0) + x.monto; });
      const totalDia = c.movimientos.reduce((a, x) => a + x.monto, 0);
      const mesas = A.MESAS.filter(m => s.mesas[m.id].estado !== 'libre').sort((a, b) => (s.mesas[b.id].estado === 'por_cobrar') - (s.mesas[a.id].estado === 'por_cobrar'));
      const filas = mesas.map(m => {
        const t = A.totalItems(A.cuentaMesa(m.id)), pc = s.mesas[m.id].estado === 'por_cobrar';
        return `<div class="cobro-fila"><span><b>Mesa ${m.id}</b> <span class="chip ${pc ? 'bad' : 'warn'}">${pc ? 'Pidió la cuenta' : 'Ocupada'}</span></span>
          <span>${A.fmt(t)} <button class="btn small primary" data-cobrar="${m.id}" ${c.abierta ? '' : 'disabled'}>Cobrar</button></span></div>`;
      }).join('') || '<p class="muted">No hay mesas con consumo.</p>';
      const comps = s.comprobantes.slice(0, 8).map(x => `<tr><td>${x.serie}-${x.num}</td><td>${x.tipo}</td><td class="num">${A.fmt(x.total)}</td>
        <td>${x.estado === 'emitido' ? '<span class="chip ok">Enviado</span>' : '<span class="chip warn">En cola</span>'}</td></tr>`).join('');
      const cierre = c.cierre;
      el.innerHTML = `<h2>Caja</h2><div class="caja-grid"><div>
        <div class="card"><h3 style="margin-top:0">Mesas para cobrar</h3>${c.abierta ? '' : '<p class="error">La caja está cerrada.</p>'}${filas}</div>
        <div class="card"><h3 style="margin-top:0">Turno</h3>
          <div class="resumen"><div>Fondo inicial<b>${A.fmt(c.inicial)}</b></div><div>Vendido<b>${A.fmt(totalDia)}</b></div>
          ${Object.entries(porMetodo).map(([k, v]) => `<div>${METODOS[k]}<b>${A.fmt(v)}</b></div>`).join('')}</div>
          ${c.abierta ? '<button class="btn" id="cerrar" style="margin-top:12px">Cerrar caja…</button>'
            : `<p style="margin-top:12px">Caja cerrada. Contado ${A.fmt(cierre.contado)}, esperado ${A.fmt(cierre.esperado)}, diferencia <b>${A.fmt(cierre.dif)}</b>${cierre.motivo ? ' (' + A.esc(cierre.motivo) + ')' : ''}.</p>
               <button class="btn" id="abrir">Abrir nuevo turno</button>`}</div></div>
        <div class="card"><h3 style="margin-top:0">Comprobantes</h3>
          ${comps ? `<table><tr><th>Número</th><th>Tipo</th><th class="num">Total</th><th>SUNAT</th></tr>${comps}</table>` : '<p class="muted">Aún no se emitió ninguno.</p>'}
          <h4>Auditoría</h4><ul class="lineas">${s.auditoria.slice(0, 6).map(a => `<li><span style="font-weight:400">${new Date(a.t).toLocaleTimeString('es-PE')} · <b>${A.esc(a.accion)}</b> · ${A.esc(a.detalle)}</span></li>`).join('')}</ul></div></div>`;
      el.querySelectorAll('[data-cobrar]').forEach(b => b.onclick = () => modalCobro(+b.dataset.cobrar));
      const cer = el.querySelector('#cerrar'); if (cer) cer.onclick = modalCierre;
      const abr = el.querySelector('#abrir'); if (abr) abr.onclick = () => A.api.abrirCaja(100);
    }
  };
})(window.App);
