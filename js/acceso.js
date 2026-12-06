/*
 * ACCESO: elegir usuario + PIN y saber qué pantallas puede ver cada rol.
 * Dueño: líder. Los usuarios y sus pantallas están en datos.js (A.USUARIOS).
 * OJO: esto es solo para la demo. La seguridad real (login, permisos) va en el servidor.
 */
(function (A) {
  const KEY = 'prototipo-restaurante-usuario';

  A.usuario = () => {
    let id = null;
    try { id = sessionStorage.getItem(KEY); } catch (e) { /* sin storage */ }
    return (A.state.usuarios || A.USUARIOS).find(u => u.id === (id || A.ui.usuarioId) && u.activo !== false) || null;
  };
  A.entrar = id => { A.ui.usuarioId = id; try { sessionStorage.setItem(KEY, id); } catch (e) { /* ignorar */ } };
  A.salir = () => { A.ui.usuarioId = null; try { sessionStorage.removeItem(KEY); } catch (e) { /* ignorar */ } };

  A.renderLogin = function (el) {
    let elegido = null, valor = '';
    const usuarios = (A.state.usuarios || A.USUARIOS).filter(u => u.activo !== false);
    const inicial = usuarios[0]; elegido = inicial ? inicial.id : null;
    el.innerHTML = `<div class="login-page"><aside class="login-hero"><div class="login-brand"><span>⚊</span><b>Restaurante</b></div>
      <div class="login-slogan"><h1>Cada plato,<br>a su tiempo.</h1><p>Salón, cocina, barra, producción y caja conectados en una sola pantalla.</p></div>
      <div class="login-pills"><span>⌁ Funciona sin internet</span><span>Prototipo · datos de ejemplo</span></div></aside>
      <section class="login-content"><h2>¿Quién va a usar el sistema?</h2><p class="login-subtitle">Elige tu rol e ingresa tu PIN.</p>
      <div class="roles">${usuarios.map(u => `<button class="rol ${u.id===elegido?'sel':''}" data-rol="${A.esc(u.id)}"><span class="rol-icon">${u.admin?'♙':u.tabs.includes('cocina')?'♧':u.tabs.includes('barra')?'♜':u.tabs.includes('produccion')?'⬡':u.tabs.includes('caja')?'▤':'♙'}</span><b>${A.esc(u.nombre)}</b><span>${A.esc(u.detalle)}</span></button>`).join('')}</div>
      <div id="pin-caja" class="pin-card" ${inicial?'':'hidden'}><div class="pin-head"><b>PIN de <span id="quien">${inicial?A.esc(inicial.nombre):''}</span></b><span id="pista">${inicial?'PIN de demostración: '+A.esc(inicial.pin):''}</span></div>
        <input id="login-pin" type="password" inputmode="numeric" autocomplete="off" aria-label="PIN" maxlength="4">
        <div class="pin-dots" aria-hidden="true">${[0,1,2,3].map(i=>`<i data-dot="${i}" class="${i<valor.length?'filled':''}"></i>`).join('')}</div>
        <div class="pin-keys">${['1','2','3','4','5','6','7','8','9','clear','0','back'].map(x=>`<button data-key="${x}" aria-label="${x==='back'?'Borrar último dígito':x==='clear'?'Limpiar':x}">${x==='clear'?'':x==='back'?'⌫':x}</button>`).join('')}</div>
        <div class="error" id="login-err" aria-live="polite"></div></div></section></div>`;
    const entrar = () => {
      const u = usuarios.find(x => x.id === elegido);
      if (!u || valor.length !== 4) return;
      if (valor !== u.pin) {
        el.querySelector('#login-err').textContent = 'PIN incorrecto. Inténtalo otra vez.';
        const caja=el.querySelector('#pin-caja'); caja.classList.remove('pin-error'); void caja.offsetWidth; caja.classList.add('pin-error');
        valor=''; actualizarPin(); return;
      }
      A.entrar(u.id); A.ui.tab = u.admin ? 'admin' : u.tabs[0]; A.refresh();
    };
    const actualizarPin = () => {
      el.querySelector('#login-pin').value = valor;
      el.querySelectorAll('[data-dot]').forEach((d,i)=>d.classList.toggle('filled',i<valor.length));
    };
    const tecla = k => {
      if (k==='clear') valor=''; else if(k==='back') valor=valor.slice(0,-1); else if(valor.length<4) valor+=k;
      el.querySelector('#login-err').textContent=''; actualizarPin(); if(valor.length===4) entrar();
    };
    el.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{tecla(b.dataset.key);const input=el.querySelector('#login-pin');if(input)input.focus();});
    el.querySelectorAll('[data-rol]').forEach(b => b.onclick = () => {
      elegido = b.dataset.rol;
      const u = usuarios.find(x => x.id === elegido);
      el.querySelectorAll('.rol').forEach(r => r.classList.toggle('sel', r === b));
      el.querySelector('#pin-caja').hidden = false;
      el.querySelector('#quien').textContent = u.nombre;
      el.querySelector('#pista').textContent = 'PIN de demostración: ' + u.pin;
      el.querySelector('#login-err').textContent = '';
      valor=''; actualizarPin(); el.querySelector('#login-pin').focus();
    });
    const inp=el.querySelector('#login-pin');
    inp.oninput=()=>{valor=inp.value.replace(/\D/g,'').slice(0,4); actualizarPin(); if(valor.length===4) entrar();};
    inp.onkeydown=e=>{if(e.key==='Enter') entrar(); else if(e.key==='Backspace') tecla('back');};
    inp.focus();
  };
})(window.App);
