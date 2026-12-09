/*
 * APP: barra superior, pestañas, modal, avisos y reloj de los tickets.
 * Dueño: líder. Para agregar una pantalla nueva: crea js/mipantalla.js, regístrala con
 * A.screens.mipantalla = { titulo, render(el) } y agrega su <script> en index.html y su pestaña en TABS.
 */
(function (A) {
  const TABS = [['salon', 'Salón'], ['cocina', 'Cocina'], ['barra', 'Barra'], ['produccion', 'Producción'], ['caja', 'Caja'], ['admin', 'Administración']];
  A.ui.tab = 'salon';

  // ---------- Utilidades de interfaz (las usan todas las pantallas) ----------
  A.toast = (msg, mal) => {
    const d = document.createElement('div');
    d.className = 'toast' + (mal ? ' mal' : '');
    d.textContent = msg;
    document.getElementById('toasts').appendChild(d);
    setTimeout(() => d.remove(), 3200);
  };
  A.modal = html => {
    const m = document.getElementById('modal');
    m.innerHTML = '<div class="caja-modal">' + html + '</div>';
    m.hidden = false;
    m.querySelectorAll('[data-cerrar]').forEach(b => { b.onclick = A.cerrarModal; });
    return m;
  };
  A.cerrarModal = () => { const m = document.getElementById('modal'); m.hidden = true; m.innerHTML = ''; };
  // Pide el PIN de supervisor y llama a cb(pin). Si cb devuelve un texto, lo muestra como error.
  A.pedirPin = (titulo, cb) => {
    const m = A.modal(`<h3>${A.esc(titulo)}</h3><label>PIN de supervisor<input id="pin" type="password" inputmode="numeric" autocomplete="off"></label>
      <p class="muted">PIN de demostración: ${A.PIN_SUPERVISOR}</p><div class="error" id="pin-err"></div>
      <div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="pin-ok">Confirmar</button></div>`);
    const pin = m.querySelector('#pin'); pin.focus();
    const ir = () => { const e = cb(pin.value); if (e) m.querySelector('#pin-err').textContent = e; else A.cerrarModal(); };
    m.querySelector('#pin-ok').onclick = ir;
    pin.onkeydown = e => { if (e.key === 'Enter') ir(); };
  };

  // ---------- Dibujo ----------
  function badge(n) { return n ? `<span class="badge">${n}</span>` : ''; }
  function conteos() {
    const s = A.state, enCola = est => s.items.filter(i => i.estacion === est && (i.estado === 'pendiente' || i.estado === 'preparando')).length;
    return {
      salon: s.items.filter(i => i.estado === 'listo').length,
      cocina: enCola('cocina'), barra: enCola('barra'),
      produccion: A.PREPARACIONES.filter(p => s.prep[p.id] < p.par * 0.5).length,
      caja: A.MESAS.filter(m => s.mesas[m.id].estado === 'por_cobrar').length
    };
  }

  function render() {
    const u = A.usuario();
    if (!u) { A.renderLogin(document.getElementById('app')); return; }
    const s = A.state, c = conteos();
    const pend = s.comprobantes.filter(x => x.estado === 'pendiente').length;
    const tabs = TABS.filter(([k]) => k === 'admin' ? !!u.admin : u.tabs.includes(k));
    if (!tabs.some(([k]) => k === A.ui.tab)) A.ui.tab = u.admin ? 'admin' : u.tabs[0];
    document.getElementById('app').innerHTML = `
      <header class="topbar">
        <span class="brand">Restaurante · prototipo</span>
        <nav class="tabs">${tabs.map(([k, n]) => `<button class="tab ${A.ui.tab === k ? 'activo' : ''}" data-tab="${k}">${n}${badge(c[k])}</button>`).join('')}</nav>
        <div class="acciones">
          ${u.admin ? `<label class="switch" style="margin:0;color:inherit"><input type="checkbox" id="off" ${s.offline ? 'checked' : ''} style="width:auto"> Simular sin internet</label>
          <button class="btn small" id="demo">Cargar demo</button>
          <button class="btn small ghost" id="reset">Reiniciar</button>` : ''}
          <span class="usuario">${A.esc(u.nombre)}</span>
          <button class="btn small ghost" id="salir">Salir</button>
        </div>
      </header>
      ${s.offline ? `<div class="aviso-offline">Sin internet: se sigue vendiendo. ${pend} comprobante(s) en cola para enviar cuando vuelva la conexión.</div>` : ''}
      <div class="demo-nota">Datos de ejemplo y comprobantes SIMULADOS: no tienen validez ante SUNAT.</div>
      <main id="pantalla"></main>`;
    document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { A.ui.tab = b.dataset.tab; render(); tick(); }; });
    document.getElementById('salir').onclick = () => { A.salir(); A.ui.mesaSel = null; A.ui.borrador = []; render(); };
    if (u.admin) {
      document.getElementById('off').onchange = e => {
        const n = A.api.setOffline(e.target.checked);
        if (!e.target.checked && n) A.toast(n + ' comprobante(s) enviados a SUNAT (simulado)');
      };
      document.getElementById('demo').onclick = () => { A.api.cargarDatosDemoPanel(); A.toast('Datos de muestra agregados al panel; tus mesas y caja siguen intactas'); };
      document.getElementById('reset').onclick = () => { A.api.reiniciar(); A.ui.mesaSel = null; A.ui.borrador = []; A.toast('Prototipo reiniciado'); };
    }
    A.screens[A.ui.tab].render(document.getElementById('pantalla'));
    tick();
  }
  A.refresh = render;
  A.on(render);

  // Reloj: actualiza los cronómetros de los tickets sin redibujar toda la pantalla.
  function tick() {
    document.querySelectorAll('[data-since]').forEach(el => {
      const seg = Math.max(0, Math.floor((Date.now() - Number(el.dataset.since)) / 1000));
      el.textContent = String(Math.floor(seg / 60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0');
      const t = el.closest('.ticket');
      if (t && t.dataset.alerta === '1') {
        t.classList.toggle('alerta-roja', seg >= A.ALERTA_ROJA_S);
        t.classList.toggle('alerta-amarilla', seg >= A.ALERTA_AMARILLA_S && seg < A.ALERTA_ROJA_S);
      }
    });
  }
  setInterval(tick, 1000);

  document.getElementById('modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') A.cerrarModal(); });
  render();
})(window.App);
