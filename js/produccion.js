/*
 * PANTALLA PRODUCCIÓN: indicadores, preparaciones base (tandas), inventario de insumos,
 * mermas, lista de compras y costo de cada plato.
 * Dueño: Colaborador B. Usa A.vb (iconos y animaciones) y las piezas de css/kds.css.
 */
(function (A) {
  const vb = A.vb, icono = vb.icono;
  const C_DONA = 2 * Math.PI * 44; // circunferencia de la dona (radio 44)
  function pct(v, max) { return Math.max(0, Math.min(100, Math.round(v / max * 100))); }
  const ESC = A.esc;

  // B2: costo de insumos / precio SIN IGV. Verde hasta 35 %, ámbar hasta 40 %, rojo más de 40 % (como el diseño del líder).
  const COSTO_BUENO = 35;
  const COSTO_ALTO = 40;

  // B6: motivos de merma
  const MOTIVOS = ['Se cayó', 'Se quemó', 'Venció o se malogró', 'Error de preparación', 'Otro'];

  // B2: costo y margen de un plato. Devuelve { falta } si no se puede calcular.
  function costoPlato(p) {
    const base = A.desglose(p.precio).base, receta = A.RECETAS[p.id];
    if (!receta) return { p, base, falta: 'Falta receta' };
    let costo = 0;
    for (const r of receta) { const i = A.insumo(r.insumo); if (!i) return { p, base, falta: 'Insumo no existe' }; costo += r.cant * i.costo; }
    return { p, base, costo, porc: costo / base * 100, margen: base - costo };
  }
  const tonoCosto = porc => porc <= COSTO_BUENO ? 'ok' : porc <= COSTO_ALTO ? 'warn' : 'bad';

  // B7: "Por tanda: Limón 1000 g · Pescado 400 g ..."
  function textoInsumosTanda(p) {
    if (!p.insumos || !p.insumos.length) return '';
    return '<details class="tanda-detalle"><summary>Insumos por tanda</summary><span class="muted">' + p.insumos.map(r => { const i = A.insumo(r.insumo); return i ? ESC(i.nombre) + ' ' + r.cant + ' ' + i.unidad : ''; }).filter(Boolean).join(' · ') + '</span></details>';
  }

  // B8: insumos bajo el mínimo (la MISMA condición que el chip "Bajo mínimo") y cuánto comprar
  function insumosBajoMinimo() {
    return A.INSUMOS.filter(i => A.state.stock[i.id] < i.minimo).map(i => {
      const comprar = Math.ceil(i.minimo * 2 - A.state.stock[i.id]);   // sugerido: mínimo × 2 − stock
      return { i, stock: A.state.stock[i.id], comprar, costo: comprar * i.costo };
    });
  }

  function modalCompras() {
    const lista = insumosBajoMinimo(), total = lista.reduce((a, x) => a + x.costo, 0);
    const filas = lista.map(x => `<tr><td>${ESC(x.i.nombre)}</td><td class="num">${Math.round(x.stock)} ${x.i.unidad}</td><td class="num">${x.i.minimo}</td>
      <td class="num"><b>${x.comprar} ${x.i.unidad}</b></td><td class="num">${A.fmt(x.costo)}</td></tr>`).join('');
    A.modal(`<h3>Lista de compras sugerida</h3>` + (lista.length
      ? `<div class="tabla-scroll tabla-modal"><table><tr><th>Insumo</th><th class="num">Stock</th><th class="num">Mínimo</th><th class="num">Comprar</th><th class="num">Costo aprox.</th></tr>${filas}
         <tr><td colspan="4"><b>Total aproximado</b></td><td class="num"><b>${A.fmt(total)}</b></td></tr></table></div>
         <p class="muted">Se sugiere comprar hasta llegar al doble del mínimo (mínimo × 2 − stock).</p>`
      : '<p class="muted">No hay insumos bajo el mínimo. Nada que comprar por ahora.</p>') +
      `<div class="fila-botones"><button class="btn primary" data-cerrar>Cerrar</button></div>`);
  }

  function modalMerma() {
    const opciones = A.INSUMOS.map(i => `<option value="${i.id}">${ESC(i.nombre)} (${Math.round(A.state.stock[i.id])} ${i.unidad})</option>`).join('');
    const m = A.modal(`<h3>Registrar merma</h3>
      <label>Insumo<select id="m-ins">${opciones}</select></label>
      <label>Cantidad perdida (<span id="m-uni"></span>)<input id="m-cant" type="number" min="1" step="any" inputmode="decimal"></label>
      <label>Motivo<select id="m-mot">${MOTIVOS.map(x => `<option>${x}</option>`).join('')}</select></label>
      <label>Detalle (obligatorio si el motivo es "Otro")<input id="m-det" maxlength="80"></label>
      <div class="error" id="err"></div>
      <div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="m-ok">Registrar merma</button></div>`);
    const $ = s => m.querySelector(s);
    const unidad = () => { $('#m-uni').textContent = A.insumo($('#m-ins').value).unidad; };
    $('#m-ins').onchange = unidad; unidad();
    $('#m-ok').onclick = () => {
      const mot = $('#m-mot').value, det = $('#m-det').value.trim();
      if (mot === 'Otro' && !det) { $('#err').textContent = 'Escribe el detalle del motivo'; return; }
      const r = A.api.registrarMerma($('#m-ins').value, $('#m-cant').value, det ? mot + ': ' + det : mot);
      if (!r.ok) { $('#err').textContent = r.error; return; }
      A.cerrarModal(); A.toast('Merma registrada');
    };
  }

  // Indicador (número que "cuenta" hasta su valor al cargar la pantalla)
  function kpi(clave, tono, etiqueta, icon, valor, dec, pre, suf) {
    const de = vb.desde('k-' + clave, valor), fmt = v => (pre || '') + v.toFixed(dec || 0) + (suf || '');
    return `<div class="kpi ${tono}"><span class="kpi-et">${etiqueta}</span>${icono(icon, 20)}
      <b class="kpi-val" data-cuenta="${valor}" data-de="${de}" data-dec="${dec || 0}" data-pre="${pre || ''}" data-suf="${suf || ''}">${fmt(de)}</b></div>`;
  }

  A.screens.produccion = {
    titulo: 'Producción',
    render(el) {
      const s = A.state;

      // --- Preparaciones base: donas ---
      const prepBajo = A.PREPARACIONES.filter(p => s.prep[p.id] < p.par * 0.5).length;
      const prep = A.PREPARACIONES.map(p => {
        const v = s.prep[p.id], frac = Math.max(0, Math.min(1, v / p.par)), bajo = v < p.par * 0.5;
        const tono = bajo ? 'aji' : frac < 0.75 ? 'ambar' : 'verde', de = vb.desde('d-' + p.id, frac);
        return `<article class="vb-card prep-card" data-id="${p.id}">
          <div class="dona t-${tono}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pista" cx="50" cy="50" r="44"/>
            <circle class="arco" cx="50" cy="50" r="44" stroke-dasharray="${C_DONA.toFixed(2)}" style="stroke-dashoffset:${(C_DONA * (1 - de)).toFixed(2)}" data-prop="strokeDashoffset" data-hasta="${(C_DONA * (1 - frac)).toFixed(2)}"/></svg>
            <div class="dona-txt"><b>${v}</b><small>de ${p.par}</small></div></div>
          <div class="prep-info"><h4>${ESC(p.nombre)}</h4>
            ${bajo ? '<span class="chip bad">Producir</span>' : '<span class="chip ok">OK</span>'}
            ${textoInsumosTanda(p)}
            <button class="btn small" data-tanda="${p.id}">${icono('mas', 14)} Tanda (${p.tanda})</button></div></article>`;
      }).join('');

      // --- Insumos: barras de nivel ---
      const bajoMin = insumosBajoMinimo().length, filtro = A.ui.insumoFiltro === 'bajo' ? 'bajo' : 'todos';
      const insumos = A.INSUMOS.filter(i => filtro === 'todos' || s.stock[i.id] < i.minimo);
      const ins = insumos.map(i => {
        const v = s.stock[i.id], bajo = v < i.minimo, medio = !bajo && v < i.minimo * 1.5;
        const antes = vb.desde('b-' + i.id, bajo ? 2 : 1); // 1 = estaba bien, 2 = ya estaba bajo, 0 = no se conocía
        const hasta = pct(v, Math.max(i.stock, v)), de = Math.round(vb.desde('n-' + i.id, hasta));
        return `<tr class="${bajo && antes === 1 ? 'parpadea' : ''}" title="Mínimo: ${i.minimo} ${i.unidad}"><td><b>${ESC(i.nombre)}</b></td>
          <td class="num">${Math.round(v)} ${i.unidad}${bajo ? `<small class="muted bloque">mín. ${i.minimo}</small>` : ''}</td>
          <td class="col-nivel"><div class="barra"><i class="${bajo ? 'tono-aji' : medio ? 'tono-ambar' : 'tono-verde'}" style="width:${de}%" data-prop="width" data-hasta="${hasta}%"></i></div></td>
          <td>${v < 0 ? '<span class="chip bad">Negativo</span>' : bajo ? '<span class="chip bad">Bajo</span>' : '<span class="chip ok">OK</span>'}</td>
          <td><button class="btn small icono-solo" data-ingreso="${i.id}" title="Registrar ingreso de ${ESC(i.nombre)}" aria-label="Registrar ingreso de ${ESC(i.nombre)}">${icono('mas', 14)}</button></td></tr>`;
      }).join('') || '<tr><td colspan="5" class="muted">Ningún insumo bajo el mínimo.</td></tr>';

      // --- Costo por plato ---
      const platos = A.MENU.map(costoPlato), conCosto = platos.filter(x => !x.falta);
      const costoMedio = conCosto.length ? conCosto.reduce((a, x) => a + x.porc, 0) / conCosto.length : 0;
      const costos = platos.map(x => x.falta
        ? `<tr><td><b>${ESC(x.p.nombre)}</b></td><td class="num">—</td><td class="num col-igv">${A.fmt(x.base)}</td><td class="num"><span class="chip warn">${x.falta}</span></td></tr>`
        : `<tr><td><b>${ESC(x.p.nombre)}</b><small class="muted bloque">Margen ${A.fmt(x.margen)}</small></td><td class="num">${A.fmt(x.costo)}</td><td class="num col-igv">${A.fmt(x.base)}</td>
           <td class="num"><span class="chip ${tonoCosto(x.porc)}">${x.porc.toFixed(1)} %</span></td></tr>`).join('');

      // --- Mermas de hoy y movimientos ---
      const hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
      const mermasHoy = (s.mermas || []).filter(m => m.t >= hoy0.getTime()).reduce((a, m) => a + m.costo, 0);
      const ETQ = { 'producción': ['ok', 'Producción'], 'ingreso inventario': ['', 'Ingreso'], 'merma': ['bad', 'Merma'] };
      const mov = s.auditoria.filter(a => ETQ[a.accion]).slice(0, 8)
        .map(a => `<li><time>${new Date(a.t).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</time><span class="chip ${ETQ[a.accion][0]}">${ETQ[a.accion][1]}</span><span>${ESC(a.detalle)}</span></li>`).join('');

      el.innerHTML = `<div class="vb">
        <header class="vb-cab"><div><h2>Producción e inventario</h2><p class="sub">Preparaciones base, insumos y costo por plato</p></div>
          <div class="vb-cab-acc"><button class="btn" id="compras">${icono('carrito', 17)} Lista de compras ${bajoMin ? `<span class="chip warn">${bajoMin}</span>` : ''}</button>
            <button class="btn primary" id="merma">${icono('mas', 17)} Registrar merma</button></div></header>

        <div class="vb-kpis arriba">
          ${kpi('prod', prepBajo ? 'ambar' : 'neutro', 'Por producir', 'caja', prepBajo)}
          ${kpi('bajo', bajoMin ? 'rojo' : 'verde', 'Insumos bajo mínimo', 'alerta', bajoMin)}
          ${kpi('costo', conCosto.length ? { ok: 'verde', warn: 'ambar', bad: 'rojo' }[tonoCosto(costoMedio)] : 'neutro', 'Costo medio de platos', 'tendencia', costoMedio, 1, '', ' %')}
          ${kpi('merma', 'neutro', 'Mermas de hoy', 'recibo', mermasHoy, 2, 'S/ ')}
        </div>

        <div class="prod-grid">
          <section><h3 class="sec-tit">Preparaciones base</h3><div class="prep-lista">${prep}</div>
            <p class="muted pequeno">Cada tanda descuenta los insumos que usa.</p></section>

          <section class="vb-card"><div class="sec-cab"><h3>Insumos</h3>
              <div class="mini-pills"><button class="pill${filtro === 'todos' ? ' activo' : ''}" data-insf="todos">Todos <span class="pill-n">${A.INSUMOS.length}</span></button>
                <button class="pill${filtro === 'bajo' ? ' activo' : ''}" data-insf="bajo">Bajo mínimo <span class="pill-n">${bajoMin}</span></button></div></div>
            <div class="tabla-scroll alta"><table><tr><th>Insumo</th><th class="num">Stock</th><th class="col-nivel">Nivel</th><th>Estado</th><th></th></tr>${ins}</table></div>
            <p class="muted pequeno">El stock baja al empezar un plato con receta, al registrar una tanda o una merma.</p></section>

          <section class="vb-card"><h3>Costo por plato</h3>
            <div class="tabla-scroll"><table><tr><th>Plato</th><th class="num">Costo</th><th class="num col-igv">Precio s/IGV</th><th class="num">%</th></tr>${costos}</table></div>
            <p class="muted pequeno">Se compara con el precio SIN IGV. Verde hasta ${COSTO_BUENO} % · ámbar hasta ${COSTO_ALTO} % · rojo más de ${COSTO_ALTO} %.</p></section>
        </div>

        <section class="vb-card movimientos"><h3>Últimos movimientos</h3>${mov ? `<ul>${mov}</ul>` : '<p class="muted">Aún no hay movimientos.</p>'}</section>
      </div>`;

      el.querySelectorAll('[data-tanda]').forEach(b => b.onclick = () => {
        const id = b.dataset.tanda, p = A.PREPARACIONES.find(x => x.id === id);
        const r = A.api.registrarTanda(id); // la pantalla se vuelve a dibujar sola
        if (r && r.faltantes && r.faltantes.length) A.toast('Tanda registrada, pero falta stock de: ' + r.faltantes.join(', '), true);
        else A.toast('Tanda registrada');
        const dona = document.querySelector('.prep-card[data-id="' + id + '"] .dona'); // "+20" flotante sobre la dona
        if (dona && !vb.reducido()) { const f = document.createElement('span'); f.className = 'flota'; f.textContent = '+' + p.tanda; dona.appendChild(f); setTimeout(() => f.remove(), 1100); }
      });
      el.querySelectorAll('[data-ingreso]').forEach(b => b.onclick = () => {
        const ins = A.insumo(b.dataset.ingreso), m = A.modal(`<h3>Ingreso de ${ESC(ins.nombre)}</h3>
          <label>Cantidad (${ins.unidad})<input id="cant" type="number" min="1" value="1000"></label>
          <div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="ok">Registrar</button></div>`);
        m.querySelector('#ok').onclick = () => { A.api.ingresarInsumo(ins.id, m.querySelector('#cant').value); A.cerrarModal(); };
      });
      el.querySelectorAll('[data-insf]').forEach(b => b.onclick = () => { A.ui.insumoFiltro = b.dataset.insf; A.refresh(); });
      el.querySelector('#merma').onclick = modalMerma;
      el.querySelector('#compras').onclick = modalCompras;
      vb.animar(el);
    }
  };
})(window.App);
