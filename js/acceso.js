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
    return A.USUARIOS.find(u => u.id === (id || A.ui.usuarioId)) || null;
  };
  A.entrar = id => { A.ui.usuarioId = id; try { sessionStorage.setItem(KEY, id); } catch (e) { /* ignorar */ } };
  A.salir = () => { A.ui.usuarioId = null; try { sessionStorage.removeItem(KEY); } catch (e) { /* ignorar */ } };

  A.renderLogin = function (el) {
    let elegido = null;
    el.innerHTML = `<div class="login"><h1>Restaurante · prototipo</h1><p class="muted">¿Quién va a usar el sistema?</p>
      <div class="roles">${A.USUARIOS.map(u => `<button class="rol" data-rol="${u.id}"><b>${A.esc(u.nombre)}</b><span>${A.esc(u.detalle)}</span></button>`).join('')}</div>
      <div id="pin-caja" hidden><label>PIN de <span id="quien"></span><input id="login-pin" type="password" inputmode="numeric" autocomplete="off"></label>
        <p class="muted" id="pista"></p><div class="error" id="login-err"></div>
        <button class="btn primary" id="login-ok" style="width:100%">Entrar</button></div>
      <p class="sim">Los PIN son de demostración y se ven aquí a propósito.</p></div>`;
    const entrar = () => {
      const u = A.USUARIOS.find(x => x.id === elegido);
      if (el.querySelector('#login-pin').value !== u.pin) { el.querySelector('#login-err').textContent = 'PIN incorrecto'; return; }
      A.entrar(u.id); A.ui.tab = u.tabs[0]; A.refresh();
    };
    el.querySelectorAll('[data-rol]').forEach(b => b.onclick = () => {
      elegido = b.dataset.rol;
      const u = A.USUARIOS.find(x => x.id === elegido);
      el.querySelectorAll('.rol').forEach(r => r.classList.toggle('sel', r === b));
      el.querySelector('#pin-caja').hidden = false;
      el.querySelector('#quien').textContent = u.nombre;
      el.querySelector('#pista').textContent = 'PIN de demostración: ' + u.pin;
      el.querySelector('#login-err').textContent = '';
      const inp = el.querySelector('#login-pin'); inp.value = ''; inp.focus();
      inp.onkeydown = e => { if (e.key === 'Enter') entrar(); };
    });
    el.querySelector('#login-ok').onclick = () => { if (elegido) entrar(); };
  };
})(window.App);
