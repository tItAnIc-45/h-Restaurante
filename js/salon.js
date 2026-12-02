/*
 * PANTALLA SALÓN (mozo): mesas, tomar pedido, servir, anular, pedir cuenta.
 * Dueño: Colaborador A. Solo cambia datos llamando a A.api.* (ver estado.js).
 */
(function (A) {
  A.ui.mesaSel = null;
  A.ui.borrador = []; // líneas del pedido que aún no se envía: {plato, cant, nota}

  const ESTADO_MESA = { libre: ['Libre', 'ok'], ocupada: ['Ocupada', 'warn'], por_cobrar: ['Por cobrar', 'bad'] };
  const ESTADO_ITEM = { pendiente: ['En cola', ''], preparando: ['Preparando', 'warn'], listo: ['Listo para servir', 'ok'], servido: ['Servido', ''] };

  function dibujarMesas() {
    return ['Salón', 'Terraza'].map(z => `<h3>${z}</h3><div class="mesas">` + A.MESAS.filter(m => m.zona === z).map(m => {
      const st = A.state.mesas[m.id].estado, cuenta = A.cuentaMesa(m.id);
      const total = A.totalItems(cuenta), listos = cuenta.filter(i => i.estado === 'listo').length;
      const [txt, cls] = ESTADO_MESA[st];
      return `<button class="mesa ${st} ${A.ui.mesaSel === m.id ? 'sel' : ''}" data-mesa="${m.id}">
        <span class="mesa-n">${m.id}</span><span class="mesa-sub">${m.sillas} sillas</span><span class="chip ${cls}">${txt}</span>
        ${total ? `<span class="mesa-total">${A.fmt(total)}</span>` : ''}
        ${listos ? `<span class="aviso">${listos} listo${listos > 1 ? 's' : ''} para servir</span>` : ''}</button>`;
    }).join('') + '</div>').join('');
  }

  function dibujarPanel(p) {
    const mesa = A.ui.mesaSel;
    if (!mesa) { p.innerHTML = '<h3>Pedido</h3><p class="muted">Elige una mesa para tomar el pedido.</p>'; return; }
    const cuenta = A.cuentaMesa(mesa), total = A.totalItems(cuenta);
    const menu = [['cocina', 'Cocina'], ['barra', 'Barra']].map(([e, n]) => `<h4>${n}</h4><div class="menu">` +
      A.MENU.filter(x => x.estacion === e).map(x => `<button class="plato" data-add="${x.id}"><span>${x.nombre}</span><b>${A.fmt(x.precio)}</b></button>`).join('') + '</div>').join('');
    const borrador = A.ui.borrador.map((l, i) => `<li><span>${l.cant} × ${A.esc(A.plato(l.plato).nombre)}</span>
      <input data-nota="${i}" placeholder="Nota (sin ají, alergia…)" value="${A.esc(l.nota)}">
      <button class="btn small ghost" data-menos="${i}">−</button><button class="btn small ghost" data-mas="${i}">+</button></li>`).join('');
    const enMesa = cuenta.map(i => {
      const [txt, cls] = ESTADO_ITEM[i.estado];
      return `<li><span>${i.cant} × ${A.esc(i.nombre)} <span class="chip ${cls}">${txt}</span></span>
        ${i.nota ? `<span class="nota">${A.esc(i.nota)}</span>` : ''}
        ${i.estado === 'listo' ? `<button class="btn small primary" data-servir="${i.id}">Servir</button>` : ''}
        <button class="btn small danger" data-anular="${i.id}">Anular</button></li>`;
    }).join('');
    p.innerHTML = `<h3 style="margin-top:0">Mesa ${mesa}</h3>
      <h4>Nuevo pedido</h4>${menu}
      ${A.ui.borrador.length ? `<ul class="lineas">${borrador}</ul><button class="btn primary" id="enviar" style="width:100%;margin-top:10px">Enviar a cocina y barra</button>` : ''}
      <h4>En la mesa</h4>${cuenta.length ? `<ul class="lineas">${enMesa}</ul>` : '<p class="muted">Sin consumo todavía.</p>'}
      <div class="fila-total"><span>Total</span><span>${A.fmt(total)}</span></div>
      <button class="btn" id="cuenta" style="width:100%;margin-top:10px" ${cuenta.length ? '' : 'disabled'}>Pedir cuenta (pasa a Caja)</button>`;

    p.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      const l = A.ui.borrador.find(x => x.plato === b.dataset.add && !x.nota);
      if (l) l.cant++; else A.ui.borrador.push({ plato: b.dataset.add, cant: 1, nota: '' });
      A.refresh();
    });
    p.querySelectorAll('[data-mas]').forEach(b => b.onclick = () => { A.ui.borrador[+b.dataset.mas].cant++; A.refresh(); });
    p.querySelectorAll('[data-menos]').forEach(b => b.onclick = () => {
      const l = A.ui.borrador[+b.dataset.menos]; l.cant--;
      if (l.cant <= 0) A.ui.borrador.splice(+b.dataset.menos, 1);
      A.refresh();
    });
    p.querySelectorAll('[data-nota]').forEach(i => i.oninput = () => { A.ui.borrador[+i.dataset.nota].nota = i.value; });
    const enviar = p.querySelector('#enviar');
    if (enviar) enviar.onclick = () => {
      const r = A.api.enviarPedido(mesa, A.ui.borrador);
      if (r.ok) { A.ui.borrador = []; A.toast('Pedido enviado a cocina y barra'); A.refresh(); } else A.toast(r.error, true);
    };
    p.querySelectorAll('[data-servir]').forEach(b => b.onclick = () => A.api.avanzar(+b.dataset.servir));
    p.querySelectorAll('[data-anular]').forEach(b => b.onclick = () => {
      const id = +b.dataset.anular, it = A.state.items.find(x => x.id === id);
      if (it.estado === 'pendiente') { A.api.anular(id); A.toast('Ítem anulado'); return; }
      A.pedirPin('Anular un plato ya en preparación', pin => { const r = A.api.anular(id, pin); return r.ok ? null : r.error; });
    });
    p.querySelector('#cuenta').onclick = () => { const r = A.api.pedirCuenta(mesa); A.toast(r.ok ? 'Cuenta enviada a Caja' : r.error, !r.ok); };
  }

  A.screens.salon = {
    titulo: 'Salón',
    render(el) {
      el.innerHTML = `<div class="split"><section>${dibujarMesas()}</section><aside class="card panel" id="panel"></aside></div>`;
      el.querySelectorAll('[data-mesa]').forEach(b => b.onclick = () => { A.ui.mesaSel = +b.dataset.mesa; A.ui.borrador = []; A.refresh(); });
      dibujarPanel(el.querySelector('#panel'));
    }
  };
})(window.App);
