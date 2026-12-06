/*
- PANTALLA SALÓN (mozo): mesas, tomar pedido, servir, anular, pedir cuenta.
- Dueño: Colaborador A. Solo cambia datos llamando a A.api.* (ver estado.js).
 */
(function (A) {
  // Estado
  A.ui.mesaSel = null;
  A.ui.borrador = []; // líneas del pedido que aún no se envía: {plato, cant, nota}
  A.ui.busqueda = ''; // filtro de texto para buscar platos y bebidas

  // Constantes
  const ESTADO_MESA = { libre: ['Libre', 'ok'], ocupada: ['Ocupada', 'warn'], por_cobrar: ['Por cobrar', 'bad'] };
  const ESTADO_ITEM = { pendiente: ['En cola', ''], preparando: ['Preparando', 'warn'], listo: ['Listo para servir', 'ok'], servido: ['Servido', ''] };

  // Tiempo
  function tiempoTranscurrido(cuenta) {
    if (!cuenta.length) return '';
    const marcas = cuenta.map(i => i.t).filter(t => typeof t === 'number');
    if (!marcas.length) return '';
    const min = Math.max(0, Math.floor((Date.now() - Math.min(...marcas)) / 60000));
    if (min < 60) return `${min} min`;
    const hrs = Math.floor(min / 60);
    const resto = min % 60;
    return resto ? `${hrs}h ${resto}m` : `${hrs}h`;
  }

  // Resumen
  function dibujarResumenMesas() {
    let libres = 0, ocupadas = 0, porCobrar = 0;
    A.MESAS.forEach(m => {
      const st = A.state.mesas[m.id].estado;
      if (st === 'libre') libres++;
      else if (st === 'ocupada') ocupadas++;
      else if (st === 'por_cobrar') porCobrar++;
    });
    return `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
      <span class="chip ok">Libres: ${libres}</span>
      <span class="chip warn">Ocupadas: ${ocupadas}</span>
      <span class="chip bad">Por cobrar: ${porCobrar}</span>
    </div>`;
  }

  // Mesas
  function dibujarMesas() {
    return dibujarResumenMesas() + ['Salón', 'Terraza'].map(z => `<h3>${z}</h3><div class="mesas">` + A.MESAS.filter(m => m.zona === z).map(m => {
      const st = A.state.mesas[m.id].estado, cuenta = A.cuentaMesa(m.id);
      const total = A.totalItems(cuenta), listos = cuenta.filter(i => i.estado === 'listo').length;
      const tiempo = st !== 'libre' ? tiempoTranscurrido(cuenta) : '';
      const [txt, cls] = ESTADO_MESA[st];
      return `<button type="button" class="mesa ${st} ${A.ui.mesaSel === m.id ? 'sel' : ''}" data-mesa="${m.id}">
        <span class="mesa-n">${m.id}</span><span class="mesa-sub">${m.sillas} sillas${tiempo ? ` · ${tiempo}` : ''}</span><span class="chip ${cls}">${txt}</span>
        ${total ? `<span class="mesa-total">${A.fmt(total)}</span>` : ''}
        ${listos ? `<span class="aviso">${listos} listo${listos > 1 ? 's' : ''} para servir</span>` : ''}</button>`;
    }).join('') + '</div>').join('');
  }

  // Eventos
  function enlazarPanel(p) {
    p.onclick = e => {
      const mesa = A.ui.mesaSel;
      if (!mesa) return;
      const cuenta = A.cuentaMesa(mesa);
      const listosMesa = cuenta.filter(i => i.estado === 'listo');

      if (e.target.closest('#limpiar-borrador')) {
        A.ui.borrador = [];
        A.refresh();
        return;
      }

      if (e.target.closest('#servir-todo')) {
        listosMesa.forEach(i => A.api.avanzar(i.id));
        A.toast('Platos listos servidos');
        return;
      }

      const btnAdd = e.target.closest('[data-add]');
      if (btnAdd) {
        const platoId = btnAdd.dataset.add;
        if (!A.plato(platoId)) return;
        const l = A.ui.borrador.find(x => x.plato === platoId && !x.nota);
        if (l) l.cant++;
        else A.ui.borrador.push({ plato: platoId, cant: 1, nota: '' });
        A.refresh();
        return;
      }

      const btnMas = e.target.closest('[data-mas]');
      if (btnMas) {
        const l = A.ui.borrador[+btnMas.dataset.mas];
        if (l) { l.cant++; A.refresh(); }
        return;
      }

      const btnMenos = e.target.closest('[data-menos]');
      if (btnMenos) {
        const idx = +btnMenos.dataset.menos;
        const l = A.ui.borrador[idx];
        if (l) {
          l.cant--;
          if (l.cant <= 0) A.ui.borrador.splice(idx, 1);
          A.refresh();
        }
        return;
      }

      if (e.target.closest('#enviar')) {
        const r = A.api.enviarPedido(mesa, A.ui.borrador);
        if (r.ok) {
          A.ui.borrador = [];
          A.ui.busqueda = '';
          A.toast('Pedido enviado a cocina y barra');
          A.refresh();
        } else {
          A.toast(r.error, true);
        }
        return;
      }

      const btnServir = e.target.closest('[data-servir]');
      if (btnServir) {
        A.api.avanzar(+btnServir.dataset.servir);
        return;
      }

      const btnAnular = e.target.closest('[data-anular]');
      if (btnAnular) {
        const id = +btnAnular.dataset.anular;
        const it = A.state.items.find(x => x.id === id);
        if (!it) return;
        if (it.estado === 'pendiente') {
          A.api.anular(id);
          A.toast('Ítem anulado');
          return;
        }
        A.pedirPin('Anular un plato ya en preparación', pin => {
          const r = A.api.anular(id, pin);
          return r.ok ? null : r.error;
        });
        return;
      }

      if (e.target.closest('#cuenta')) {
        const r = A.api.pedirCuenta(mesa);
        A.toast(r.ok ? 'Cuenta enviada a Caja' : r.error, !r.ok);
      }
    };

    p.oninput = e => {
      if (e.target.id === 'buscar-plato') {
        const inp = e.target;
        const pos = inp.selectionStart;
        A.ui.busqueda = inp.value;
        A.refresh();
        const nuevo = document.getElementById('buscar-plato');
        if (nuevo && typeof pos === 'number') {
          nuevo.focus();
          nuevo.setSelectionRange(pos, pos);
        }
        return;
      }
      const inpNota = e.target.closest('[data-nota]');
      if (inpNota) {
        const l = A.ui.borrador[+inpNota.dataset.nota];
        if (l) l.nota = inpNota.value;
      }
    };
  }

  // Panel
  function dibujarPanel(p) {
    const mesa = A.ui.mesaSel;
    if (!mesa) { p.innerHTML = '<h3>Pedido</h3><p class="muted">Elige una mesa para tomar el pedido.</p>'; return; }
    const infoMesa = A.MESAS.find(m => m.id === mesa);
    const [txtMesa, clsMesa] = ESTADO_MESA[A.state.mesas[mesa].estado];
    const q = A.ui.busqueda.trim().toLowerCase();
    const cuenta = A.cuentaMesa(mesa), total = A.totalItems(cuenta);
    const listosMesa = cuenta.filter(i => i.estado === 'listo');
    const sinServir = cuenta.filter(i => i.estado !== 'servido').length;
    const tiempo = A.state.mesas[mesa].estado !== 'libre' ? tiempoTranscurrido(cuenta) : '';

    // Menú
    const menu = [['cocina', 'Cocina'], ['barra', 'Barra']].map(([e, n]) => {
      const platos = A.MENU.filter(x => x.disponible !== false && x.estacion === e && (!q || x.nombre.toLowerCase().includes(q)));
      return `<h4>${n}</h4><div class="menu">` +
        (platos.length ? platos.map(x => `<button type="button" class="plato" data-add="${x.id}"><span>${A.esc(x.nombre)}</span><b>${A.fmt(x.precio)}</b></button>`).join('')
          : '<p class="muted" style="grid-column:1/-1;margin:4px 0">Sin resultados.</p>') + '</div>';
    }).join('');

    // Borrador
    const borrador = A.ui.borrador.map((l, i) => {
      const pl = A.plato(l.plato);
      if (!pl) return '';
      return `<li><span>${l.cant} × ${A.esc(pl.nombre)} <span class="muted" style="font-weight:400">(${A.fmt(pl.precio * l.cant)})</span></span>
        <input data-nota="${i}" placeholder="Nota (sin ají, alergia…)" value="${A.esc(l.nota)}">
        <button type="button" class="btn small ghost" data-menos="${i}">−</button><button type="button" class="btn small ghost" data-mas="${i}">+</button></li>`;
    }).join('');

    // Cuenta
    const enMesa = cuenta.map(i => {
      const [txt, cls] = ESTADO_ITEM[i.estado];
      return `<li><span>${i.cant} × ${A.esc(i.nombre)} <span class="chip ${cls}">${txt}</span></span>
        ${i.nota ? `<span class="nota">${A.esc(i.nota)}</span>` : ''}
        ${i.estado === 'listo' ? `<button type="button" class="btn small primary" data-servir="${i.id}">Servir</button>` : ''}
        <button type="button" class="btn small danger" data-anular="${i.id}">Anular</button></li>`;
    }).join('');

    // Vista
    p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <h3 style="margin:0">Mesa ${mesa}${infoMesa ? ` · <span class="muted" style="font-size:14px;font-weight:400">${infoMesa.zona}</span>` : ''}${tiempo ? ` · <span class="muted" style="font-size:13px;font-weight:400">${tiempo}</span>` : ''}</h3>
      <span class="chip ${clsMesa}">${txtMesa}</span></div>
      <input id="buscar-plato" type="search" placeholder="Buscar plato o bebida…" value="${A.esc(A.ui.busqueda)}" style="margin-top:8px">
      <h4>Nuevo pedido</h4>${menu}
      ${A.ui.borrador.length ? `<ul class="lineas">${borrador}</ul>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" class="btn ghost" id="limpiar-borrador">Limpiar</button>
          <button type="button" class="btn primary" id="enviar" style="flex:1">Enviar a cocina y barra</button>
        </div>` : ''}
      <h4>En la mesa</h4>
      ${listosMesa.length > 1 ? `<button type="button" class="btn small primary" id="servir-todo" style="width:100%;margin-bottom:8px">Servir todo lo listo (${listosMesa.length})</button>` : ''}
      ${cuenta.length ? `<ul class="lineas">${enMesa}</ul>` : '<p class="muted">Sin consumo todavía.</p>'}
      ${cuenta.length && sinServir > 0 ? `<p class="nota" style="margin-top:8px">Hay ${sinServir} ítem(s) aún sin servir; Caja pedirá que estén servidos al cobrar.</p>` : ''}
      <div class="fila-total"><span>Total</span><span>${A.fmt(total)}</span></div>
      <button type="button" class="btn" id="cuenta" style="width:100%;margin-top:10px" ${cuenta.length ? '' : 'disabled'}>Pedir cuenta (pasa a Caja)</button>`;

    enlazarPanel(p);
  }

  // Pantalla
  A.screens.salon = {
    titulo: 'Salón',
    render(el) {
      el.innerHTML = `<div class="split"><section>${dibujarMesas()}</section><aside class="card panel" id="panel"></aside></div>`;
      el.querySelectorAll('[data-mesa]').forEach(b => b.onclick = () => {
        const nueva = +b.dataset.mesa;
        if (A.ui.mesaSel !== nueva) { A.ui.mesaSel = nueva; A.ui.borrador = []; }
        A.refresh();
      });
      dibujarPanel(el.querySelector('#panel'));
    }
  };
})(window.App);
