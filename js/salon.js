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
  const ESTADO_ITEM = { pendiente: ['En cola', ''], preparando: ['Preparando', 'warn'], listo: ['Listo', 'ok'], servido: ['Servido', ''] };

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
    return `<div class="resumen-bar">
      <span class="chip ok"><span class="dot"></span>Libres: ${libres}</span>
      <span class="chip warn"><span class="dot"></span>Ocupadas: ${ocupadas}</span>
      <span class="chip bad"><span class="dot"></span>Por cobrar: ${porCobrar}</span>
    </div>`;
  }

  // Mesas
  function dibujarMesas() {
    return dibujarResumenMesas() + ['Salón', 'Terraza'].map(z => `<h3 class="zona-titulo">${z}</h3><div class="mesas">` + A.MESAS.filter(m => m.zona === z).map(m => {
      const st = A.state.mesas[m.id].estado, cuenta = A.cuentaMesa(m.id);
      const total = A.totalItems(cuenta), listos = cuenta.filter(i => i.estado === 'listo').length;
      const tiempo = st !== 'libre' ? tiempoTranscurrido(cuenta) : '';
      const [txt, cls] = ESTADO_MESA[st];
      return `<button type="button" class="mesa ${st} ${A.ui.mesaSel === m.id ? 'sel' : ''}" data-mesa="${m.id}">
        <div>
          <div class="mesa-top">
            <span class="mesa-n">${m.id}</span>
            <span class="chip ${cls}">${txt}</span>
          </div>
          <div class="mesa-sub">${m.sillas} sillas${tiempo ? ` · ${tiempo}` : ''}</div>
        </div>
        <div class="mesa-foot">
          ${total ? `<span class="mesa-total">${A.fmt(total)}</span>` : ''}
          ${listos ? `<span class="aviso">${listos} listo${listos > 1 ? 's' : ''} para servir</span>` : ''}
        </div>
      </button>`;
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
    if (!mesa) {
      p.innerHTML = `<div class="panel-empty">
        <h3 style="margin:0 0 6px">Sin mesa seleccionada</h3>
        <p class="muted" style="margin:0">Toca una mesa del salón o terraza para tomar pedido o revisar su cuenta.</p>
      </div>`;
      return;
    }

    const infoMesa = A.MESAS.find(m => m.id === mesa);
    const [txtMesa, clsMesa] = ESTADO_MESA[A.state.mesas[mesa].estado];
    const q = A.ui.busqueda.trim().toLowerCase();
    const cuenta = A.cuentaMesa(mesa), total = A.totalItems(cuenta);
    const listosMesa = cuenta.filter(i => i.estado === 'listo');
    const sinServir = cuenta.filter(i => i.estado !== 'servido').length;
    const tiempo = A.state.mesas[mesa].estado !== 'libre' ? tiempoTranscurrido(cuenta) : '';

    const cantEnBorrador = {};
    A.ui.borrador.forEach(l => {
      cantEnBorrador[l.plato] = (cantEnBorrador[l.plato] || 0) + l.cant;
    });

    // Menú
    const menu = [['cocina', 'Cocina'], ['barra', 'Barra']].map(([e, n]) => {
      const platos = A.MENU.filter(x => x.disponible !== false && x.estacion === e && (!q || x.nombre.toLowerCase().includes(q)));
      return `<h4 class="sec-titulo">${n}</h4><div class="menu">` +
        (platos.length ? platos.map(x => {
          const badge = cantEnBorrador[x.id] ? `<span class="plato-badge">${cantEnBorrador[x.id]}</span>` : '';
          return `<button type="button" class="plato" data-add="${x.id}">
            <div class="plato-head"><span>${A.esc(x.nombre)}</span>${badge}</div>
            <b>${A.fmt(x.precio)}</b>
          </button>`;
        }).join('')
          : '<p class="muted" style="grid-column:1/-1;margin:4px 0;font-size:13px">Sin resultados.</p>') + '</div>';
    }).join('');

    // Borrador
    let subtotalBorrador = 0;
    const borrador = A.ui.borrador.map((l, i) => {
      const pl = A.plato(l.plato);
      if (!pl) return '';
      const sub = pl.precio * l.cant;
      subtotalBorrador += sub;
      return `<li>
        <div class="linea-info">
          <span>${l.cant} × ${A.esc(pl.nombre)}</span>
          <span class="muted" style="font-weight:600">${A.fmt(sub)}</span>
        </div>
        <input data-nota="${i}" placeholder="Nota (sin ají, alergia…)" value="${A.esc(l.nota)}">
        <div class="qty-group">
          <button type="button" class="btn small ghost" data-menos="${i}">−</button>
          <button type="button" class="btn small ghost" data-mas="${i}">+</button>
        </div>
      </li>`;
    }).join('');

    // Cuenta
    const enMesa = cuenta.map(i => {
      const [txt, cls] = ESTADO_ITEM[i.estado];
      return `<li>
        <div class="linea-info">
          <span>${i.cant} × ${A.esc(i.nombre)}</span>
          <span class="chip ${cls}">${txt}</span>
        </div>
        ${i.nota ? `<span class="nota">Nota: ${A.esc(i.nota)}</span>` : ''}
        <div style="display:flex;gap:6px;margin-left:auto">
          ${i.estado === 'listo' ? `<button type="button" class="btn small primary" data-servir="${i.id}">Servir</button>` : ''}
          <button type="button" class="btn small danger" data-anular="${i.id}">Anular</button>
        </div>
      </li>`;
    }).join('');

    // Vista
    p.innerHTML = `<div class="panel-header">
        <div>
          <h3>Mesa ${mesa}</h3>
          <div class="panel-meta">${infoMesa ? `${infoMesa.zona} · ${infoMesa.sillas} sillas` : ''}${tiempo ? ` · ${tiempo}` : ''}</div>
        </div>
        <span class="chip ${clsMesa}">${txtMesa}</span>
      </div>
      <input id="buscar-plato" class="search-box" type="search" placeholder="Buscar plato o bebida…" value="${A.esc(A.ui.busqueda)}">
      ${menu}
      ${A.ui.borrador.length ? `<div class="borrador-box">
        <h4 class="sec-titulo">Por enviar (${A.ui.borrador.reduce((s, x) => s + x.cant, 0)})</h4>
        <ul class="lineas">${borrador}</ul>
        <div class="fila-subtotal"><span>Subtotal nuevo</span><span>${A.fmt(subtotalBorrador)}</span></div>
        <div class="acciones-row">
          <button type="button" class="btn ghost" id="limpiar-borrador">Limpiar</button>
          <button type="button" class="btn primary" id="enviar" style="flex:1">Enviar pedido</button>
        </div>
      </div>` : ''}
      <h4 class="sec-titulo" style="margin-top:18px">Consumo en mesa</h4>
      ${listosMesa.length > 1 ? `<button type="button" class="btn small primary" id="servir-todo" style="width:100%;margin-bottom:8px">Servir todo lo listo (${listosMesa.length})</button>` : ''}
      ${cuenta.length ? `<ul class="lineas">${enMesa}</ul>` : '<p class="muted" style="font-size:13px">Sin consumo registrado todavía.</p>'}
      ${cuenta.length && sinServir > 0 ? `<div class="alerta-caja">Hay ${sinServir} ítem(s) aún sin servir; Caja pedirá que estén servidos al cobrar.</div>` : ''}
      <div class="fila-total"><span>Total cuenta</span><span>${A.fmt(total)}</span></div>
      <button type="button" class="btn" id="cuenta" style="width:100%;margin-top:12px" ${cuenta.length ? '' : 'disabled'}>Pedir cuenta (pasa a Caja)</button>`;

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
