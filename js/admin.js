/* Panel de administración: indicadores operativos y gestión básica de accesos. */
(function (A) {
  const dinero = n => A.fmt(n || 0);
  const hora = t => new Date(t).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

  function personal(el) {
    const users = A.state.usuarios || A.USUARIOS;
    el.innerHTML = `<div class="admin-title"><div><h2>Personal y accesos</h2><p>Actualiza nombres, rol, PIN y estado de cada acceso.</p></div><button class="btn primary" id="nuevo">+ Nuevo usuario</button></div>
      <section class="admin-card"><div class="admin-table-wrap"><table><thead><tr><th>Usuario</th><th>Rol</th><th>Acceso</th><th></th></tr></thead><tbody>
      ${users.map(u => `<tr><td><b>${A.esc(u.nombre)}</b></td><td>${A.esc(u.detalle)}</td><td><span class="chip ${u.activo === false ? '' : 'ok'}">${u.activo === false ? 'Desactivado' : 'Activo'}</span></td><td><button class="btn small" data-editar="${A.esc(u.id)}">Editar</button></td></tr>`).join('')}
      </tbody></table></div><p class="muted admin-hint">El administrador es el único rol con acceso a este panel. Los PIN son de demostración.</p></section>`;
    el.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => editarUsuario(b.dataset.editar));
    el.querySelector('#nuevo').onclick = () => editarUsuario(null);
  }

  function editarUsuario(id) {
    const u = id ? A.state.usuarios.find(x => x.id === id) : null;
    const rolActual = u ? (u.rol || u.id) : 'mozo';
    const roles = A.USUARIOS.filter(x => x.id !== 'admin' || (u && u.admin));
    const m = A.modal(`<h3>${u?'Editar acceso':'Crear usuario'}</h3>
      <label>Nombre<input id="nombre" maxlength="40" value="${A.esc(u?u.nombre:'')}"></label>
      <label>Rol<select id="rol" ${u&&u.admin?'disabled':''}>${roles.map(r=>`<option value="${r.id}" ${r.id===rolActual?'selected':''}>${A.esc(r.nombre)}</option>`).join('')}</select></label>
      <label>PIN de demostración (4 dígitos)<input id="pin" inputmode="numeric" maxlength="4" value="${A.esc(u?u.pin:'')}"></label>
      ${u?`<label class="admin-check"><input id="activo" type="checkbox" ${u.activo === false ? '' : 'checked'}> Acceso activo</label>`:''}
      <div class="error" id="err"></div><div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn primary" id="guardar">Guardar</button></div>`);
    m.querySelector('#guardar').onclick = () => {
      const r = u ? A.api.guardarUsuario({ id, nombre: m.querySelector('#nombre').value, pin: m.querySelector('#pin').value, activo: m.querySelector('#activo').checked, rol: m.querySelector('#rol').value })
        : A.api.crearUsuario({ nombre: m.querySelector('#nombre').value, pin: m.querySelector('#pin').value, rol: m.querySelector('#rol').value });
      if (!r.ok) { m.querySelector('#err').textContent = r.error; return; }
      A.cerrarModal(); A.toast('Acceso actualizado');
    };
  }

  function render(el) {
    const s=A.state, ahora=Date.now(), periodo=A.ui.adminPeriodo||'dia', periodoNombre=({dia:'hoy',semana:'esta semana',mes:'este mes'})[periodo], inicio=new Date(hoy());
    if(periodo==='semana') inicio.setDate(inicio.getDate()-6); else if(periodo==='mes') inicio.setDate(1);
    const comps=s.comprobantes.filter(c=>c.t>=inicio.getTime());
    const ventas=comps.reduce((n,c)=>n+c.total,0), ocupadas=A.MESAS.filter(m=>s.mesas[m.id].estado!=='libre').length;
    const media=comps.length?ventas/comps.length:0, tiempos=s.items.filter(i=>i.tInicio&&i.tListo).map(i=>(i.tListo-i.tInicio)/60000);
    const tiempo=tiempos.length?tiempos.reduce((a,b)=>a+b,0)/tiempos.length:0, tiempoSeg=Math.round(tiempo*60), tiempoFmt=String(Math.floor(tiempoSeg/60)).padStart(2,'0')+':'+String(tiempoSeg%60).padStart(2,'0'), cola=s.comprobantes.filter(c=>c.estado==='pendiente').length;
    const pagos={}; comps.forEach(c=>pagos[c.metodo]=(pagos[c.metodo]||0)+c.total);
    const platos={}; comps.forEach(c=>c.lineas.forEach(l=>platos[l.nombre]=(platos[l.nombre]||0)+l.cant));
    const top=Object.entries(platos).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const porHora=Array.from({length:12},(_,n)=>{const h=new Date().getHours()-11+n;return {h:(h+24)%24,v:comps.filter(c=>new Date(c.t).getHours()===(h+24)%24).reduce((a,c)=>a+c.total,0)};});
    const max=Math.max(1,...porHora.map(x=>x.v)), alertas=[];
    if(cola) alertas.push(['▣',`${cola} comprobante(s) en cola`,'Pendientes de enviar cuando vuelva internet']);
    A.PREPARACIONES.filter(p=>s.prep[p.id]<p.par*.5).forEach(p=>alertas.push(['◉',`${p.nombre} bajo el mínimo`,`${s.prep[p.id]} ${p.unidad} · Producción`]));
    A.INSUMOS.filter(i=>s.stock[i.id]<i.minimo).forEach(i=>alertas.push(['◉',`${i.nombre} bajo el mínimo`,`${s.stock[i.id]} ${i.unidad} de ${i.minimo} · Producción`]));
    const demora=s.items.filter(i=>['pendiente','preparando'].includes(i.estado)&&(ahora-i.t)/1000>=A.ALERTA_AMARILLA_S);
    if(demora.length) alertas.push(['◷',`${demora.length} pedido(s) con demora`,'Revisa Cocina y Barra']);
    const auditoria=s.auditoria.slice(0,5), vista=A.ui.adminVista||'resumen';
    const resumen=`<div class="admin-metrics">
      <article class="admin-card metric"><span>Ventas ${periodoNombre}</span><b>${dinero(ventas)}</b><small>${comps.length} comprobantes</small></article><article class="admin-card metric"><span>Comprobantes</span><b>${comps.length}</b><small>${cola} en cola SUNAT</small></article><article class="admin-card metric"><span>Ticket promedio</span><b>${dinero(media)}</b><small>Por comprobante ${periodoNombre}</small></article><article class="admin-card metric"><span>Tiempo promedio cocina</span><b>${tiempoFmt}</b><small>Desde inicio hasta listo</small></article><article class="admin-card metric"><span>Mesas ocupadas</span><b>${ocupadas} de ${A.MESAS.length}</b><small>Ocupadas o por cobrar</small></article></div>
      <div class="admin-grid"><section class="admin-card chart-card"><h3>Ventas por hora</h3><div class="admin-bars">${porHora.map(x=>`<div class="admin-bar-col"><div class="admin-bar" title="${dinero(x.v)}" style="height:${Math.max(5,x.v/max*100)}%"></div><small>${x.h}:00</small></div>`).join('')}</div></section>
      <section class="admin-card"><h3>Por método de pago</h3>${Object.entries(pagos).map(([k,v])=>`<div class="admin-row"><span>${A.esc(k)}</span><b>${ventas?Math.round(v/ventas*100):0}%</b></div>`).join('')||'<p class="muted">Aún no hay ventas.</p>'}<div class="admin-total">${dinero(ventas)}</div></section>
      <section class="admin-card"><h3>Más vendidos ${periodoNombre}</h3>${top.map(([n,v])=>`<div class="admin-rank"><div><span>${A.esc(n)}</span><b>${v}</b></div><i style="width:${v/top[0][1]*100}%"></i></div>`).join('')||'<p class="muted">Aún no hay ventas.</p>'}</section></div>
      <div class="admin-grid admin-bottom"><section class="admin-card"><h3>Alertas <span class="chip warn">${alertas.length}</span></h3>${alertas.map(a=>`<div class="admin-alert"><span>${a[0]}</span><div><b>${A.esc(a[1])}</b><small>${A.esc(a[2])}</small></div></div>`).join('')||'<p class="muted">Sin alertas activas.</p>'}</section>
      <section class="admin-card"><h3>Auditoría reciente <button class="btn small ghost" data-vista="auditoria">Ver todo →</button></h3>${auditoria.map(a=>`<div class="admin-audit"><b>${A.esc(a.usuario||'Sistema')}</b><span>${A.esc(a.accion)} · ${A.esc(a.detalle)}</span><time>${hora(a.t)}</time></div>`).join('')||'<p class="muted">Sin actividad.</p>'}</section>
      <section class="admin-card"><h3>Personal <button class="btn small ghost" data-vista="personal">Gestionar →</button></h3>${(s.usuarios||[]).slice(0,5).map(u=>`<div class="admin-row"><span><b>${A.esc(u.nombre)}</b><small>${A.esc(u.detalle)}</small></span><span class="chip ${u.activo===false?'':'ok'}">${u.activo===false?'Fuera':'Activo'}</span></div>`).join('')}</section></div>`;
    let contenido=resumen;
    if(vista==='ventas') contenido=ventasVista(comps,periodoNombre);
    else if(vista==='caja') contenido=cajaVista(s);
    else if(vista==='personal') contenido='<div id="admin-sub"></div>';
    else if(vista==='auditoria') contenido=auditoriaVista(s.auditoria);
    else if(vista==='carta') contenido=cartaVista();
    else if(vista==='costos') contenido=costosVista(s);
    else if(vista==='rendimiento') contenido=rendimientoVista(s,top,tiempo);
    else if(vista==='configuracion') contenido=configVista();
    const nav=[['resumen','Resumen'],['ventas','Ventas y comprobantes'],['caja','Caja y arqueos'],['personal','Personal y accesos'],['carta','Carta y precios'],['auditoria','Auditoría'],['costos','Costos e inventario'],['rendimiento','Rendimiento'],['configuracion','Configuración']];
    const estaciones=[['salon','Salón'],['cocina','Cocina'],['barra','Barra'],['produccion','Producción'],['caja','Caja']];
    el.innerHTML=`<div class="admin-shell"><aside class="admin-sidebar"><div class="admin-side-brand"><span>🍴</span><b>Restaurante</b></div><details class="admin-operacion"><summary>Áreas de trabajo</summary>${estaciones.map(([key,label])=>`<button class="admin-nav" data-screen="${key}">${label}</button>`).join('')}</details><div class="admin-side-label">ADMINISTRACIÓN</div>${nav.map(([key,label])=>`<button class="admin-nav ${vista===key?'active':''}" data-vista="${key}">${label}</button>`).join('')}<div class="admin-side-foot"><span class="online-dot"></span> En línea <small>Turno ${s.caja.abierta?'abierto':'cerrado'}</small></div></aside>
      <main class="admin-main"><div class="admin-title"><div><h2>${nav.find(x=>x[0]===vista)[1]}</h2><p>${new Date().toLocaleDateString('es-PE',{weekday:'long',day:'numeric',month:'long'})} · ${s.caja.abierta?'Turno abierto':'Turno cerrado'}</p></div><div class="admin-actions">${vista==='resumen'?['dia','semana','mes'].map(p=>`<button class="btn ${periodo===p?'primary':''}" data-periodo="${p}">${({dia:'Hoy',semana:'Semana',mes:'Mes'})[p]}</button>`).join(''):''}<button class="btn" data-exportar>Exportar CSV</button>${vista!=='resumen'?'<button class="btn" data-vista="resumen">← Volver al resumen</button>':''}</div></div>${contenido}</main></div>`;
    el.querySelectorAll('[data-vista]').forEach(b=>b.onclick=()=>{ A.ui.adminVista=b.dataset.vista; render(el); });
    el.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{A.ui.tab=b.dataset.screen;A.refresh();});
    el.querySelectorAll('[data-periodo]').forEach(b=>b.onclick=()=>{A.ui.adminPeriodo=b.dataset.periodo;render(el);});
    el.querySelector('[data-exportar]').onclick=()=>exportar(comps);
    const sub=el.querySelector('#admin-sub'); if(sub) personal(sub);
    const filtrar = () => {
      const tipo = el.querySelector('#f-tipo')?.value || '', metodo = el.querySelector('#f-metodo')?.value || '';
      el.querySelectorAll('[data-comp]').forEach(row => { row.hidden = (tipo && row.dataset.tipo !== tipo) || (metodo && row.dataset.metodo !== metodo); });
    };
    el.querySelectorAll('#f-tipo,#f-metodo').forEach(x=>x.onchange=filtrar);
    el.querySelectorAll('[data-plato]').forEach(b=>b.onclick=()=>editarPlato(b.dataset.plato));
    const save=el.querySelector('#cfg-save'); if(save) save.onclick=()=>{const r=A.api.actualizarConfiguracion({igv:Number(el.querySelector('#cfg-igv').value)/100,umbral:el.querySelector('#cfg-umbral').value,amarilla:el.querySelector('#cfg-amarilla').value,roja:el.querySelector('#cfg-roja').value});if(!r.ok){el.querySelector('#cfg-error').textContent=r.error;return;}A.toast('Configuración guardada');};
  }

  function exportar(comps){const rows=[['Fecha','Comprobante','Tipo','Método','Total','Estado'],...comps.map(c=>[new Date(c.t).toLocaleString('es-PE'),`${c.serie}-${c.num}`,c.tipo,c.metodo,c.total.toFixed(2),c.estado])];const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='ventas-restaurante.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

  function ventasVista(comps,periodoNombre){ const tipos=[...new Set(comps.map(c=>c.tipo))], metodos=[...new Set(comps.map(c=>c.metodo))]; return `<section class="admin-card"><h3>Ventas y comprobantes ${periodoNombre}</h3><div class="admin-filters"><label>Tipo<select id="f-tipo"><option value="">Todos</option>${tipos.map(x=>`<option>${A.esc(x)}</option>`).join('')}</select></label><label>Método de pago<select id="f-metodo"><option value="">Todos</option>${metodos.map(x=>`<option>${A.esc(x)}</option>`).join('')}</select></label></div><div class="admin-table-wrap"><table><thead><tr><th>Hora</th><th>Número</th><th>Tipo</th><th>Método</th><th class="num">Total</th><th>Estado</th></tr></thead><tbody>${comps.map(c=>`<tr data-comp data-tipo="${A.esc(c.tipo)}" data-metodo="${A.esc(c.metodo)}"><td>${hora(c.t)}</td><td>${c.serie}-${c.num}</td><td>${A.esc(c.tipo)}</td><td>${A.esc(c.metodo)}</td><td class="num">${dinero(c.total)}</td><td>${A.esc(c.estado)}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">No hay comprobantes ${periodoNombre}.</td></tr>'}</tbody></table></div></section>`; }
  function cajaVista(s){ return `<section class="admin-card"><h3>Turno actual</h3><p>${s.caja.abierta?'Caja abierta':'Caja cerrada'} · Inicio ${hora(s.caja.inicio||Date.now())}</p><p>Fondo inicial: <b>${dinero(s.caja.inicial)}</b> · Efectivo esperado: <b>${dinero(A.api.efectivoEsperado())}</b></p><h3>Historial de turnos</h3><div class="admin-table-wrap"><table><thead><tr><th>Inicio</th><th>Cierre</th><th>Movimientos</th><th>Contado</th><th>Diferencia</th><th>Cerró</th></tr></thead><tbody>${(s.turnosCaja||[]).map(t=>`<tr><td>${new Date(t.inicio).toLocaleString('es-PE')}</td><td>${new Date(t.cierre.t).toLocaleString('es-PE')}</td><td>${t.movimientos.length}</td><td>${dinero(t.cierre.contado)}</td><td>${dinero(t.cierre.dif)}</td><td>${A.esc(t.cierre.usuario||'')}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">Aún no hay turnos cerrados.</td></tr>'}</tbody></table></div></section>`; }
  function auditoriaVista(items){ return `<section class="admin-card"><h3>Auditoría reciente</h3><div class="admin-table-wrap"><table><thead><tr><th>Hora</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>${items.map(a=>`<tr><td>${new Date(a.t).toLocaleString('es-PE')}</td><td>${A.esc(a.usuario||'Sistema')}</td><td>${A.esc(a.accion)}</td><td>${A.esc(a.detalle)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">Sin actividad registrada.</td></tr>'}</tbody></table></div></section>`; }
  function cartaVista(){return `<section class="admin-card"><h3>Carta y precios</h3><div class="admin-table-wrap"><table><thead><tr><th>Plato</th><th>Estación</th><th class="num">Precio</th><th>Disponibilidad</th><th></th></tr></thead><tbody>${A.MENU.map(p=>`<tr><td><b>${A.esc(p.nombre)}</b></td><td>${A.esc(p.estacion)}</td><td class="num">${dinero(p.precio)}</td><td><span class="chip ${p.disponible===false?'bad':'ok'}">${p.disponible===false?'Agotado':'Disponible'}</span></td><td><button class="btn small" data-plato="${A.esc(p.id)}">Editar</button></td></tr>`).join('')}</tbody></table></div></section>`;}
  function editarPlato(id){const p=A.plato(id),m=A.modal(`<h3>Editar ${A.esc(p.nombre)}</h3><label>Precio (S/)<input id="precio" type="number" min="0" step="0.5" value="${p.precio}"></label><label class="admin-check"><input id="disp" type="checkbox" ${p.disponible===false?'':'checked'}> Disponible para pedidos</label><div class="error" id="err"></div><div class="fila-botones"><button class="btn ghost" data-cerrar>Cancelar</button><button id="guardar" class="btn primary">Guardar cambios</button></div>`);m.querySelector('#guardar').onclick=()=>{const r=A.api.actualizarPlato(id,m.querySelector('#precio').value,m.querySelector('#disp').checked);if(!r.ok){m.querySelector('#err').textContent=r.error;return;}A.cerrarModal();A.toast('Carta actualizada');};}
  function costosVista(s){const platos=A.MENU.map(p=>{const receta=A.RECETAS[p.id]||[],costo=receta.reduce((n,r)=>{const i=A.insumo(r.insumo);return n+(i?i.costo*r.cant:0);},0);return {p,receta,costo};});return `<div class="admin-grid admin-cost-grid"><section class="admin-card"><h3>Costos y margen por plato</h3><div class="admin-table-wrap"><table><thead><tr><th>Plato</th><th class="num">Costo</th><th class="num">Precio sin IGV</th><th class="num">Margen</th></tr></thead><tbody>${platos.map(x=>`<tr><td>${A.esc(x.p.nombre)}</td>${x.receta.length?`<td class="num">${dinero(x.costo)}</td><td class="num">${dinero(A.desglose(x.p.precio).base)}</td><td class="num">${(x.costo?((A.desglose(x.p.precio).base-x.costo)/A.desglose(x.p.precio).base*100):100).toFixed(0)}%</td>`:'<td colspan="3" class="muted">Falta receta</td>'}</tr>`).join('')}</tbody></table></div></section><section class="admin-card"><h3>Insumos bajo mínimo</h3>${A.INSUMOS.filter(i=>s.stock[i.id]<i.minimo).map(i=>`<div class="admin-row"><span>${A.esc(i.nombre)}<small>${s.stock[i.id]} / mínimo ${i.minimo} ${A.esc(i.unidad)}</small></span><b class="chip bad">Reponer</b></div>`).join('')||'<p class="muted">No hay insumos bajo mínimo.</p>'}</section></div>`;}
  function rendimientoVista(s,top,tiempo){const estaciones=['cocina','barra'];return `<div class="admin-metrics"><article class="admin-card metric"><span>Tiempo promedio general</span><b>${tiempo.toFixed(1)} min</b></article>${estaciones.map(e=>{const rows=s.items.filter(i=>i.estacion===e&&i.tInicio&&i.tListo);const avg=rows.length?rows.reduce((a,i)=>a+(i.tListo-i.tInicio)/60000,0)/rows.length:0;return `<article class="admin-card metric"><span>Promedio ${e}</span><b>${avg.toFixed(1)} min</b><small>${rows.length} pedidos medidos</small></article>`;}).join('')}</div><section class="admin-card"><h3>Platos más vendidos</h3>${top.map(([n,v])=>`<div class="admin-row"><span>${A.esc(n)}</span><b>${v} vendidos</b></div>`).join('')||'<p class="muted">Se mostrarán al registrar ventas.</p>'}</section>`;}
  function configVista(){const c=A.state.configuracion;return `<section class="admin-card admin-config"><h3>Configuración del negocio</h3><p class="muted">Ajustes utilizados por las reglas de caja y las alertas operativas.</p><label>IGV (%)<input id="cfg-igv" type="number" min="0" max="100" step="0.1" value="${(c.igv*100).toFixed(1)}"></label><label>Tolerancia de descuadre (S/)<input id="cfg-umbral" type="number" min="0" step="0.5" value="${c.umbralDescuadre}"></label><label>Alerta amarilla después de (segundos)<input id="cfg-amarilla" type="number" min="0" value="${c.alertaAmarilla}"></label><label>Alerta roja después de (segundos)<input id="cfg-roja" type="number" min="0" value="${c.alertaRoja}"></label><div class="error" id="cfg-error"></div><button class="btn primary" id="cfg-save">Guardar configuración</button></section>`;}
  A.screens.admin={titulo:'Administración',render};
})(window.App);
