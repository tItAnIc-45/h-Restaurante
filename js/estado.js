/*
 * ESTADO COMPARTIDO Y REGLAS DE NEGOCIO (A.api)
 * Dueño: líder. Todas las pantallas leen A.state y cambian cosas SOLO llamando a A.api.*
 * Así, cuando haya backend real, solo se reemplaza este archivo por llamadas al servidor.
 * El estado se guarda en localStorage: si abres dos pestañas del navegador, se sincronizan.
 */
(function (A) {
  const KEY = 'prototipo-restaurante-v1';
  const oyentes = [];

  A.on = fn => oyentes.push(fn);
  A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.fmt = n => 'S/ ' + Number(n).toFixed(2);
  A.plato = id => A.MENU.find(p => p.id === id);
  A.insumo = id => A.INSUMOS.find(i => i.id === id);
  const r2 = n => Math.round(n * 100) / 100;

  function inicial() {
    const mesas = {}; A.MESAS.forEach(m => { mesas[m.id] = { estado: 'libre' }; });
    const stock = {}; A.INSUMOS.forEach(i => { stock[i.id] = i.stock; });
    const prep = {}; A.PREPARACIONES.forEach(p => { prep[p.id] = p.stock; });
    return {
      mesas, items: [], comprobantes: [], offline: false,
      sig: { item: 1, comp: 1 },
      caja: { abierta: true, inicial: 100, movimientos: [], cierre: null, inicio: Date.now() },
      turnosCaja: [], stock, prep, auditoria: [], panelDemo: null,
      mermas: [], // B6: { t, insumo, cant, costo, motivo }
      usuarios: A.USUARIOS.map(u => ({ ...u, activo: true })),
      menu: A.MENU.map(p => ({ ...p })),
      configuracion: { igv: A.IGV, umbralDescuadre: A.UMBRAL_DESCUADRE, alertaAmarilla: A.ALERTA_AMARILLA_S, alertaRoja: A.ALERTA_ROJA_S }
    };
  }

  function cargar() {
    try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) { /* sin storage */ }
    return inicial();
  }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(A.state)); } catch (e) { /* ignorar */ } }

  function prepararEstado() {
    // Compatibilidad con datos guardados por versiones anteriores del prototipo.
    A.state.turnosCaja = A.state.turnosCaja || [];
    A.state.caja.inicio = A.state.caja.inicio || Date.now();
    A.state.usuarios = A.state.usuarios || A.USUARIOS.map(u => ({ ...u, activo: true }));
    A.state.menu = A.state.menu || A.MENU.map(p => ({ ...p }));
    A.state.menu.forEach(saved => { const p=A.MENU.find(x=>x.id===saved.id); if(p) Object.assign(p,saved); });
    A.state.configuracion = A.state.configuracion || { igv:A.IGV, umbralDescuadre:A.UMBRAL_DESCUADRE, alertaAmarilla:A.ALERTA_AMARILLA_S, alertaRoja:A.ALERTA_ROJA_S };
    A.IGV=A.state.configuracion.igv; A.UMBRAL_DESCUADRE=A.state.configuracion.umbralDescuadre;
    A.ALERTA_AMARILLA_S=A.state.configuracion.alertaAmarilla; A.ALERTA_ROJA_S=A.state.configuracion.alertaRoja;
  }
  A.state = cargar();
  prepararEstado();
  A.emit = () => { guardar(); oyentes.forEach(f => f()); };
  window.addEventListener('storage', e => {
    if (e.key === KEY && e.newValue) { A.state = JSON.parse(e.newValue); prepararEstado(); oyentes.forEach(f => f()); }
  });

  // ---------- Utilidades de cuenta ----------
  A.cuentaMesa = id => A.state.items.filter(i => i.mesa === id && !i.pagado && i.estado !== 'anulado');
  A.totalItems = items => items.reduce((a, i) => a + i.precio * i.cant, 0);
  // Los precios YA incluyen IGV. base = total / 1.18
  A.desglose = total => { const base = r2(total / (1 + A.IGV)); return { base, igv: r2(total - base), total: r2(total) }; };
  A.audit = (accion, detalle) => {
    const usuario = A.usuario ? A.usuario() : null;
    A.state.auditoria.unshift({ t: Date.now(), accion, detalle, usuario: usuario ? usuario.nombre : 'Sistema' });
    A.state.auditoria.length = Math.min(A.state.auditoria.length, 60);
  };

  const ok = (extra) => Object.assign({ ok: true }, extra);
  const err = (error) => ({ ok: false, error });

  A.api = {
    // ----- SALÓN -----
    enviarPedido(mesa, lineas) {
      if (!lineas.length) return err('El pedido está vacío');
      const s = A.state;
      lineas.forEach(l => {
        const p = A.plato(l.plato);
        s.items.push({ id: s.sig.item++, mesa, plato: p.id, nombre: p.nombre, cant: l.cant, precio: p.precio,
          estacion: p.estacion, nota: l.nota || '', alergia: !!l.alergia /* B3: lo pone el Salón (tarea A3) */,
          estado: 'pendiente', t: Date.now(), pagado: false });
      });
      s.mesas[mesa].estado = 'ocupada';
      A.audit('pedido', 'Mesa ' + mesa + ': ' + lineas.length + ' línea(s)');
      A.emit();
      return ok();
    },
    // pendiente -> preparando -> listo -> servido
    avanzar(id) {
      const it = A.state.items.find(i => i.id === id);
      if (!it) return err('Ítem no existe');
      let faltantes = [];
      if (it.estado === 'pendiente') {
        it.estado = 'preparando'; it.tInicio = Date.now();
        // DECISIÓN DE DISEÑO (a validar en equipo): el stock se descuenta al empezar a preparar.
        (A.RECETAS[it.plato] || []).forEach(r => {
          A.state.stock[r.insumo] -= r.cant * it.cant;
          if (A.state.stock[r.insumo] < 0) faltantes.push(A.insumo(r.insumo).nombre);
        });
      } else if (it.estado === 'preparando') { it.estado = 'listo'; it.tListo = Date.now(); }
      else if (it.estado === 'listo') { it.estado = 'servido'; }
      A.emit();
      return ok({ faltantes });
    },
    // Anular: gratis si aún está en cola; si ya se está preparando exige PIN de supervisor.
    anular(id, pin) {
      const it = A.state.items.find(i => i.id === id);
      if (!it) return err('Ítem no existe');
      if (it.estado !== 'pendiente' && pin !== A.PIN_SUPERVISOR) return err('PIN de supervisor incorrecto');
      it.estado = 'anulado';
      A.audit('anulación', it.cant + ' × ' + it.nombre + ' (mesa ' + it.mesa + ')');
      A.emit();
      return ok();
    },
    pedirCuenta(mesa) {
      if (!A.cuentaMesa(mesa).length) return err('La mesa no tiene consumo');
      A.state.mesas[mesa].estado = 'por_cobrar';
      A.emit();
      return ok();
    },

    // ----- CAJA -----
    cobrar(mesa, d) {
      const s = A.state;
      if (!s.caja.abierta) return err('La caja está cerrada');
      const cuenta = A.cuentaMesa(mesa);
      if (!cuenta.length) return err('Nada que cobrar');
      if (cuenta.some(i => i.estado !== 'servido')) return err('Aún hay platos sin servir en esta mesa');
      const total = A.totalItems(cuenta);
      const propina = Math.max(0, Number(d.propina) || 0);
      const doc = (d.doc || '').trim();
      if (d.tipo === 'factura') {
        if (!/^\d{11}$/.test(doc)) return err('La factura necesita un RUC de 11 dígitos');
        if (!d.nombre.trim()) return err('La factura necesita razón social');
      } else {
        // Regla a VERIFICAR con SUNAT (tarea A): boletas desde S/ 700 piden DNI.
        if (total >= 700 && !/^\d{8}$/.test(doc)) return err('Boleta desde S/ 700 requiere DNI (8 dígitos)');
        if (doc && !/^\d{8}$/.test(doc)) return err('El DNI debe tener 8 dígitos');
      }
      if (d.metodo === 'efectivo' && Number(d.recibido) < total + propina) return err('El efectivo recibido no alcanza');

      const serie = d.tipo === 'factura' ? 'F001' : 'B001';
      const num = s.comprobantes.filter(c => c.serie === serie).length + 1;
      const comp = Object.assign({
        id: s.sig.comp++, tipo: d.tipo, serie, num: String(num).padStart(6, '0'), mesa, doc, nombre: d.nombre || 'Clientes varios',
        metodo: d.metodo, propina, t: Date.now(),
        lineas: cuenta.map(i => ({ cant: i.cant, nombre: i.nombre, precio: i.precio })),
        // Sin internet el comprobante se emite igual y queda en COLA para enviarse a SUNAT/OSE.
        estado: s.offline ? 'pendiente' : 'emitido'
      }, A.desglose(total));
      s.comprobantes.unshift(comp);
      cuenta.forEach(i => { i.pagado = true; });
      s.mesas[mesa].estado = 'libre';
      s.caja.movimientos.push({ metodo: d.metodo, monto: r2(total + propina), t: Date.now(), comp: comp.id });
      A.audit('cobro', comp.serie + '-' + comp.num + ' ' + A.fmt(total));
      A.emit();
      return ok({ comp });
    },
    setOffline(v) {
      A.state.offline = v;
      let enviados = 0;
      if (!v) A.state.comprobantes.forEach(c => { if (c.estado === 'pendiente') { c.estado = 'emitido'; enviados++; } });
      A.audit('conexión', v ? 'Sin internet' : 'Internet restablecido, enviados ' + enviados);
      A.emit();
      return enviados;
    },
    efectivoEsperado() {
      const c = A.state.caja;
      return r2(c.inicial + c.movimientos.filter(m => m.metodo === 'efectivo').reduce((a, m) => a + m.monto, 0));
    },
    // Arqueo CIEGO: el cajero cuenta primero; el sistema compara después.
    cerrarCaja(contado, pin, motivo) {
      const esperado = A.api.efectivoEsperado();
      const dif = r2(contado - esperado);
      if (Math.abs(dif) > A.UMBRAL_DESCUADRE) {
        if (pin !== A.PIN_SUPERVISOR) return err('El descuadre supera S/ ' + A.UMBRAL_DESCUADRE + ': requiere PIN de supervisor');
        if (!motivo || !motivo.trim()) return err('Indica el motivo del descuadre');
      }
      A.state.caja.abierta = false;
      const usuario = A.usuario ? A.usuario() : null;
      A.state.caja.cierre = { contado: r2(contado), esperado, dif, motivo: motivo || '', t: Date.now(), usuario: usuario ? usuario.nombre : 'Sistema' };
      A.state.turnosCaja.unshift({ ...A.state.caja, movimientos: [...A.state.caja.movimientos], cierre: { ...A.state.caja.cierre } });
      A.audit('cierre de caja', 'Diferencia ' + A.fmt(dif));
      A.emit();
      return ok({ dif, esperado });
    },
    abrirCaja(inicial) {
      A.state.caja = { abierta: true, inicial: Number(inicial) || 0, movimientos: [], cierre: null, inicio: Date.now() };
      A.audit('apertura de caja', A.fmt(inicial));
      A.emit();
    },

    guardarUsuario(datos) {
      const u = A.state.usuarios.find(x => x.id === datos.id);
      if (!u) return err('Usuario no encontrado');
      const nombre = String(datos.nombre || '').trim();
      const pin = String(datos.pin || '').trim();
      if (!nombre) return err('Escribe el nombre');
      if (!/^\d{4}$/.test(pin)) return err('El PIN debe tener 4 dígitos');
      if (A.state.usuarios.some(x => x.id !== u.id && x.pin === pin)) return err('Ese PIN ya está en uso');
      const rol = A.USUARIOS.find(x => x.id === datos.rol);
      if (!rol) return err('Elige un rol válido');
      if (u.admin && rol.id !== 'admin') return err('El rol administrador está reservado');
      if (u.admin && !datos.activo) return err('El administrador principal debe permanecer activo');
      u.nombre = nombre; u.pin = pin; u.activo = !!datos.activo;
      u.rol = rol.id; u.detalle = rol.detalle; u.tabs = [...rol.tabs]; u.admin = !!rol.admin;
      A.audit('acceso actualizado', u.nombre + (u.activo ? ' activado' : ' desactivado'));
      A.emit(); return ok();
    },
    crearUsuario(datos) {
      const nombre = String(datos.nombre || '').trim(), pin = String(datos.pin || '').trim();
      const rol = A.USUARIOS.find(x => x.id === datos.rol && x.id !== 'admin');
      if (!nombre) return err('Escribe el nombre');
      if (!/^\d{4}$/.test(pin)) return err('El PIN debe tener 4 dígitos');
      if (!rol) return err('Elige un rol válido');
      if (A.state.usuarios.some(x => x.pin === pin)) return err('Ese PIN ya está en uso');
      const id = 'u' + Date.now().toString(36);
      A.state.usuarios.push({ id, nombre, pin, rol: rol.id, detalle: rol.detalle, tabs: [...rol.tabs], activo: true });
      A.audit('acceso creado', nombre + ' · ' + rol.nombre);
      A.emit(); return ok();
    },
    actualizarPlato(id, precio, disponible) {
      const p=A.MENU.find(x=>x.id===id), valor=Number(precio);
      if(!p) return err('Plato no encontrado');
      if(!Number.isFinite(valor)||valor<0) return err('El precio debe ser cero o mayor');
      p.precio=Math.round(valor*100)/100; p.disponible=!!disponible;
      A.state.menu=A.MENU.map(x=>({...x}));
      A.audit('carta actualizada',p.nombre+' · '+A.fmt(p.precio)+(p.disponible?' · disponible':' · agotado'));
      A.emit(); return ok();
    },
    actualizarConfiguracion(datos) {
      const igv=Number(datos.igv), umbral=Number(datos.umbral), amarilla=Number(datos.amarilla), roja=Number(datos.roja);
      if(!Number.isFinite(igv)||igv<0||igv>1) return err('IGV debe estar entre 0 y 1');
      if(![umbral,amarilla,roja].every(x=>Number.isFinite(x)&&x>=0)) return err('Los límites deben ser cero o mayores');
      if(roja<=amarilla) return err('La alerta roja debe ser mayor que la amarilla');
      A.state.configuracion={igv,umbralDescuadre:umbral,alertaAmarilla:amarilla,alertaRoja:roja};
      A.IGV=igv; A.UMBRAL_DESCUADRE=umbral; A.ALERTA_AMARILLA_S=amarilla; A.ALERTA_ROJA_S=roja;
      A.audit('configuración actualizada','IGV '+(igv*100)+' % · Umbral '+A.fmt(umbral)); A.emit(); return ok();
    },
    cargarDatosDemoPanel() {
      if (A.state.panelDemo) return ok({ existente:true });
      const ahora=Date.now(), pagos=[...Array(20)].map(()=>['efectivo',32.2]).concat([...Array(8)].map(()=>['tarjeta',31]),[...Array(6)].map(()=>['yape',32]),[['yape',31],['plin',42],['plin',42],['plin',41]]);
      const nombres=['Lomo saltado','Pisco sour','Ceviche clásico','Ají de gallina','Chicha morada (jarra)'], comprobantes=[];
      pagos.forEach(([metodo,total],n)=>{
        const tipo=n===25?'factura':'boleta', serie=tipo==='factura'?'F001':'B001', t=new Date(), h=t.getHours(), rango=Math.min(11,h);
        t.setHours(Math.max(0,h-rango+Math.floor(n*(rango+1)/38)),Math.min((n*7)%60,t.getMinutes()),0,0);
        comprobantes.push({id:'demo-'+(n+1),tipo,serie,num:String(n+1).padStart(6,'0'),mesa:n%12+1,metodo,propina:0,t:t.getTime(),lineas:[{nombre:nombres[n%5],cant:1,precio:total}],estado:n>=36?'pendiente':'emitido',demo:true,...A.desglose(total)});
      });
      A.state.panelDemo={comprobantes,tiempos:Array(8).fill(380000),auditoria:[
        {t:ahora-2*60000,usuario:'Mozo',accion:'anulación',detalle:'1 × Ají de gallina · Mesa 8',demo:true},
        {t:ahora-12*60000,usuario:'Cajero',accion:'descuento',detalle:'10 % con PIN de supervisor',demo:true},
        {t:ahora-25*60000,usuario:'Cajero',accion:'cierre de caja',detalle:'Diferencia S/ 0.00',demo:true},
        {t:ahora-42*60000,usuario:'Jefe de producción',accion:'ingreso de inventario',detalle:'2000 g de lomo fino',demo:true}
      ],turnosCaja:[{demo:true,inicio:ahora-8*3600000,inicial:100,movimientos:[{metodo:'efectivo',monto:644}],cierre:{contado:744,esperado:744,dif:0,t:ahora-60000,usuario:'Cajero'}}]};
      A.emit(); return ok();
    },

    // ----- PRODUCCIÓN -----
    // B7 (a revisar por el líder): la tanda descuenta los insumos de p.insumos (inventario.js).
    // Igual que en avanzar(): si falta stock no se bloquea, se avisa en 'faltantes'.
    registrarTanda(id) {
      const p = A.PREPARACIONES.find(x => x.id === id);
      const faltantes = [];
      (p.insumos || []).forEach(r => {
        A.state.stock[r.insumo] -= r.cant;
        if (A.state.stock[r.insumo] < 0 && !faltantes.includes(A.insumo(r.insumo).nombre)) faltantes.push(A.insumo(r.insumo).nombre);
      });
      A.state.prep[id] += p.tanda;
      A.audit('producción', '+' + p.tanda + ' ' + p.nombre);
      A.emit();
      return ok({ faltantes });
    },
    // Compra/ingreso de insumo (movimiento de inventario simple)
    ingresarInsumo(id, cantidad) {
      A.state.stock[id] += Number(cantidad) || 0;
      A.audit('ingreso inventario', '+' + cantidad + ' ' + A.insumo(id).nombre);
      A.emit();
    },
    // B6 (a revisar por el líder): desperdicio con motivo obligatorio; descuenta stock y queda en la auditoría.
    registrarMerma(insumoId, cantidad, motivo) {
      const ins = A.insumo(insumoId), cant = Number(cantidad);
      if (!ins) return err('El insumo no existe');
      if (!(cant > 0)) return err('La cantidad debe ser mayor que 0');
      if (!motivo || !String(motivo).trim()) return err('Indica el motivo de la merma');
      if (cant > A.state.stock[insumoId]) return err('La merma supera el stock disponible (' + Math.max(0, Math.round(A.state.stock[insumoId])) + ' ' + ins.unidad + ')');
      A.state.stock[insumoId] -= cant;
      (A.state.mermas = A.state.mermas || []).unshift({ t: Date.now(), insumo: insumoId, cant, costo: cant * ins.costo, motivo: String(motivo).trim() });
      A.state.mermas.length = Math.min(A.state.mermas.length, 200);
      A.audit('merma', '−' + cant + ' ' + ins.unidad + ' de ' + ins.nombre + ' (' + String(motivo).trim() + ')');
      A.emit();
      return ok();
    },

    // ----- DEMO -----
    reiniciar() { A.state = inicial(); A.emit(); },
    cargarDemo() {
      A.state = inicial();
      const s = A.state, ahora = Date.now();
      const poner = (mesa, plato, cant, estado, hace, nota) => {
        const p = A.plato(plato);
        s.items.push({ id: s.sig.item++, mesa, plato, nombre: p.nombre, cant, precio: p.precio, estacion: p.estacion,
          nota: nota || '', estado, t: ahora - hace * 1000,
          tInicio: estado === 'preparando' || estado === 'listo' || estado === 'servido' ? ahora - hace * 1000 : undefined,
          tListo: estado === 'listo' || estado === 'servido' ? ahora - hace * 1000 + 380000 : undefined, pagado: false });
        s.mesas[mesa].estado = 'ocupada';
      };
      poner(2, 'lomo', 2, 'servido', 600); poner(2, 'pisco', 2, 'servido', 600);
      poner(5, 'ceviche', 1, 'preparando', 50, 'sin ají'); poner(5, 'arroz', 2, 'pendiente', 20);
      poner(5, 'chicha', 1, 'listo', 100);
      poner(8, 'aji', 3, 'pendiente', 360, 'una porción sin arroz'); poner(8, 'cerveza', 3, 'pendiente', 95);
      s.stock.aceite=900;
      const pagosDemo=[...Array(20)].map(()=>['efectivo',32.2]).concat([...Array(8)].map(()=>['tarjeta',31]),[...Array(6)].map(()=>['yape',32]),[['yape',31],['plin',42],['plin',42],['plin',41]]);
      const nombresDemo=['Lomo saltado','Pisco sour','Ceviche clásico','Ají de gallina','Chicha morada (jarra)'];
      pagosDemo.forEach(([metodo,total],n)=>{
        const tipo=n===25?'factura':'boleta', serie=tipo==='factura'?'F001':'B001';
        const num=String(tipo==='factura'?1:n+1).padStart(6,'0');
        const t=new Date(), ahoraHora=t.getHours(), rango=Math.min(11,ahoraHora), minutoActual=t.getMinutes();
        t.setHours(Math.max(0,ahoraHora-rango+Math.floor(n*(rango+1)/38)),Math.min((n*7)%60,minutoActual),0,0);
        const comp={id:s.sig.comp++,tipo,serie,num,mesa:n%12+1,doc:'',nombre:'Clientes varios',metodo,propina:0,t:t.getTime(),lineas:[{nombre:nombresDemo[n%5],cant:1,precio:total}],estado:n===37?'pendiente':'emitido',...A.desglose(total)};
        s.comprobantes.push(comp); s.caja.movimientos.push({metodo,monto:total,t:comp.t,comp:comp.id});
      });
      s.turnosCaja.push({abierta:false,inicio:ahora-8*3600000,inicial:100,movimientos:[{metodo:'efectivo',monto:644,t:ahora-8*3600000}],cierre:{contado:744,esperado:744,dif:0,motivo:'',t:ahora-60000,usuario:'Cajero'}});
      s.auditoria.push(
        {t:ahora-2*60000,usuario:'Mozo',accion:'anulación',detalle:'1 × Ají de gallina (mesa 8)'},
        {t:ahora-12*60000,usuario:'Cajero',accion:'descuento',detalle:'10 % con PIN de supervisor'},
        {t:ahora-25*60000,usuario:'Cajero',accion:'cierre de caja',detalle:'Diferencia S/ 0.00'},
        {t:ahora-42*60000,usuario:'Jefe de producción',accion:'ingreso inventario',detalle:'2000 g de lomo fino'}
      );
      A.audit('demo', 'Datos de ejemplo cargados');
      A.emit();
    }
  };
})(window.App);
