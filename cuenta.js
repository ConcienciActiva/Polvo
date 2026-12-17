// ============================================================
//  CUENTA en el menú principal
//   - Al entrar por primera vez: crear cuenta (apodo → código de recuperación), entrar con un código, o jugar sin cuenta
//   - "Mi cuenta": apodo, nivel, ver/copiar el código, cerrar sesión; el admin cambia el nivel de los demás
//   - Partida en la nube: se sube sola cada poco y al salir; en otro aparato se recupera la más nueva
//   - El botón Laboratorio solo aparece para el equipo
// ============================================================
const V = (document.getElementById('verv') || {}).textContent || '';
const N = await import('./nube.js?v=' + V);
const NIV = { jugador: '🎮 Jugador', equipo: '🛠 Equipo', admin: '👑 Admin' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const stop = f => e => { e.stopPropagation(); f(e); };

export function montar({ T, $, info, SAVE, go }) {
  const acc = $('tacc'), cta = $('tctab');
  const pinta = () => { const c = N.cuenta(); $('tlab').style.display = N.esEquipo(c) ? '' : 'none'; const v3 = $('tlab3'); if (v3) v3.style.display = c && c.nivel === 'admin' ? '' : 'none'; $('tcta').textContent = c && c.nick ? '👤 ' + c.nick : '👤 Entrar'; };
  const copiar = (t, b) => { try { navigator.clipboard.writeText(t); b.textContent = '✔ Copiado'; } catch (e) { b.textContent = 'Mantén pulsado el código para copiarlo'; } };

  /* ---- pantalla de entrada ---- */
  function puerta(v = 'inicio', msg = '') { T.classList.add('accs'); T.classList.remove('ctas');
    if (v === 'inicio') acc.innerHTML = `<p>Crea tu cuenta para guardar tu partida en la nube y seguir en cualquier aparato. Solo necesitas un apodo.</p>
      <button class="pri" id="ac1">✨ Crear cuenta</button><button id="ac2">🔑 Ya tengo un código</button><button id="ac3">Jugar sin cuenta</button>`;
    else if (v === 'crear') acc.innerHTML = `<p>Elige tu apodo (así te verá el equipo)</p><input class="tin" id="acn" maxlength="20" placeholder="Apodo" autocomplete="off">
      <div class="err" id="ace">${esc(msg)}</div><button class="pri" id="acok">Crear</button><button id="acb">← Volver</button>`;
    else if (v === 'entrar') acc.innerHTML = `<p>Escribe tu código de recuperación</p><input class="tin" id="acc" maxlength="16" placeholder="XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters">
      <div class="err" id="ace">${esc(msg)}</div><button class="pri" id="acok">Entrar</button><button id="acb">← Volver</button>`;
    else if (v === 'codigo') { const c = N.cuenta(); acc.innerHTML = `<p>¡Hola, <b>${esc(c.nick)}</b>! Este es tu <b>código de recuperación</b>:</p><div class="code">${esc(c.code)}</div>
      <p>Apúntalo o haz una captura. Con él entras en otro móvil o si borras la app. Nadie más lo tiene y no se puede recuperar si lo pierdes.</p>
      <button id="accp">📋 Copiar</button><button class="pri" id="acok">✔ Ya lo he guardado</button>`; }
    const b = id => acc.querySelector('#' + id);
    if (b('ac1')) b('ac1').onclick = stop(() => puerta('crear'));
    if (b('ac2')) b('ac2').onclick = stop(() => puerta('entrar'));
    if (b('ac3')) b('ac3').onclick = stop(() => { localStorage.setItem('polvo-sincuenta', '1'); cierra(); });
    if (b('acb')) b('acb').onclick = stop(() => puerta('inicio'));
    if (b('accp')) b('accp').onclick = stop(e => copiar(N.cuenta().code, e.currentTarget));
    const inp = b('acn') || b('acc'); if (inp) { inp.onclick = inp.onpointerdown = inp.onpointerup = e => e.stopPropagation(); inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') b('acok').click(); }; setTimeout(() => inp.focus(), 50); }
    if (v === 'codigo') b('acok').onclick = stop(() => cierra());
    else if (b('acok')) b('acok').onclick = stop(async e => { const btn = e.currentTarget; btn.disabled = true; b('ace').textContent = '…';
      try { if (v === 'crear') { await N.crear(b('acn').value); localStorage.removeItem('polvo-sincuenta'); pinta(); await subir(true); puerta('codigo'); }
        else { await N.entrar(b('acc').value); localStorage.removeItem('polvo-sincuenta'); pinta(); await bajar(); cierra(); } }
      catch (err) { btn.disabled = false; b('ace').textContent = '⚠ ' + (err.message === 'código de cuenta incorrecto' ? 'Ese código no existe' : err.message); } });
  }
  const cierra = () => { T.classList.remove('accs', 'ctas'); pinta(); };

  /* ---- mi cuenta ---- */
  async function panel(v = '') { T.classList.add('ctas'); T.classList.remove('accs'); const c = N.cuenta();
    if (!c) { puerta('inicio'); return; }
    cta.innerHTML = `<p><b style="font-size:18px">${esc(c.nick)}</b><br>${NIV[c.nivel] || c.nivel}</p>
      ${v === 'code' ? `<div class="code">${esc(c.code)}</div><button id="ctcp">📋 Copiar</button>` : `<button id="ctv">🔑 Ver mi código de recuperación</button>`}
      ${c.nivel === 'admin' ? `<button id="ctad">👑 Cuentas y niveles</button>` : ''}
      ${v === 'adm' ? `<div class="adm" id="ctl">Cargando…</div>` : ''}
      ${v === 'out' ? `<p>¿Seguro? Sin tu código no podrás volver a entrar en esta cuenta.</p><button class="warn" id="cto2">Sí, cerrar sesión</button>` : `<button id="cto">Cerrar sesión</button>`}
      <button id="ctb">← Volver</button>`;
    const b = id => cta.querySelector('#' + id);
    if (b('ctv')) b('ctv').onclick = stop(() => panel('code'));
    if (b('ctcp')) b('ctcp').onclick = stop(e => copiar(c.code, e.currentTarget));
    if (b('ctad')) b('ctad').onclick = stop(() => panel(v === 'adm' ? '' : 'adm'));
    if (b('cto')) b('cto').onclick = stop(() => panel('out'));
    if (b('cto2')) b('cto2').onclick = stop(() => { N.salir(); localStorage.removeItem('polvo-sincuenta'); cierra(); puerta('inicio'); });
    b('ctb').onclick = stop(() => cierra());
    if (v === 'adm') { try { const L = await N.cuentas(); const box = b('ctl'); if (!box) return;
        box.innerHTML = L.map(u => `<div><span>${esc(u.nick)}${u.id === c.id ? ' (tú)' : ''}</span><select data-id="${u.id}" ${u.id === c.id ? 'disabled' : ''}>${Object.keys(NIV).map(k => `<option value="${k}" ${u.nivel === k ? 'selected' : ''}>${NIV[k]}</option>`).join('')}</select></div>`).join('') || 'Sin cuentas';
        box.querySelectorAll('select').forEach(s => { s.onclick = s.onpointerdown = s.onpointerup = e => e.stopPropagation(); s.onchange = async () => { s.disabled = true; try { await N.cambiarNivel(s.dataset.id, s.value); } catch (e) { alert('No se pudo: ' + e.message); } s.disabled = false; }; }); }
      catch (e) { const box = b('ctl'); if (box) box.textContent = '⚠ ' + e.message; } }
  }
  $('tcta').onclick = stop(() => panel());

  /* ---- Laboratorio: primero se elige cómo se entra (solo o en un espacio compartido); luego escenarios o taller, los dos en ese modo ---- */
  let MODO = null; /* null = solo tú · {id,nombre} = espacio compartido */
  const ir = (q, msg) => { const TT = window.__TT; TT.ready = false; TT.load([msg], () => {}); setTimeout(() => location.href = '?' + q + (MODO ? '&esp=' + encodeURIComponent(MODO.id) : ''), 700); };
  const elegido = m => { MODO = m; T.classList.remove('ctas', 'accs'); T.classList.add('labs');
    $('tlabm').innerHTML = m ? `👥 Compartido: <b>${esc(m.nombre)}</b><br><small>lo que hagáis se ve en vivo, solo entre los del espacio</small>${m.invit ? `<br><small>Código de invitación: <b style="letter-spacing:1px;user-select:all;-webkit-user-select:all">${esc(m.invit)}</b></small><br><button id="tlabi" style="margin-top:6px">🔗 Mandar invitación</button>` : ''}` : `🏠 <b>Tu laboratorio</b><br><small>solo tuyo, nadie más lo ve</small>`;
    const bi = $('tlabi'); if (bi) bi.onclick = stop(async () => { const r = await N.mandarInvitacion(m); bi.textContent = r === 'copiado' ? '✔ Copiada: pégala en WhatsApp' : r === 'enviado' ? '✔ Enviada' : r === 'no' ? 'Mantén pulsado el código para copiarlo' : '🔗 Mandar invitación'; }); };
  async function labo(msg = '') { T.classList.add('ctas'); T.classList.remove('accs', 'labs'); const c = N.cuenta();
    if (!c) { puerta('inicio'); return; }
    const pon = E => { cta.innerHTML = `<p><b style="font-size:18px">¿Cómo entras al Laboratorio?</b></p>
      <button class="pri" id="tt0">🏠 Solo<br><small>tu laboratorio, nadie más lo ve</small></button>
      ${E === null ? '<p>Buscando tus espacios…</p>' : E.map(e => `<button data-esp="${esc(e.id)}">${e.ajeno ? '👑' : '👥'} ${esc(e.nombre)}<br><small>${e.ajeno ? `de ${esc(e.gente || 'nadie')} · entras como admin, sin código` : `compartido · ${e.n} ${e.n === 1 ? 'persona' : 'personas'} · en vivo`}</small></button>`).join('')}
      <p style="margin-top:6px">Unirte a un espacio con su código</p><input class="tin" id="ttj" maxlength="14" placeholder="Código de invitación" autocomplete="off" autocapitalize="characters"><button id="ttjb">Unirme</button>
      <input class="tin" id="ttn" maxlength="40" placeholder="Nombre de un espacio nuevo" autocomplete="off"><button id="ttnb">➕ Crear espacio compartido</button>
      <div class="err" id="tte">${esc(msg)}</div><button id="ttb">← Volver</button>`;
      const b = id => cta.querySelector('#' + id), err = t => b('tte').textContent = t;
      b('tt0').onclick = stop(() => elegido(null));
      cta.querySelectorAll('[data-esp]').forEach(x => x.onclick = stop(() => elegido(E.find(e => e.id === x.dataset.esp))));
      for (const id of ['ttj', 'ttn']) { const i = b(id); i.onclick = i.onpointerdown = i.onpointerup = e => e.stopPropagation(); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') b(id + 'b').click(); }; }
      b('ttjb').onclick = stop(async () => { if (!b('ttj').value.trim()) return err('Escribe el código'); err('…'); try { const e = await N.unirse(b('ttj').value); elegido(Object.assign({ invit: (b('ttj').value.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g) || []).join('-') }, e)); } catch (x) { err('⚠ ' + x.message); } });
      b('ttnb').onclick = stop(async () => { const n = b('ttn').value.trim(); if (!n) return err('Ponle un nombre'); err('…'); try { const e = await N.crearEspacio(n); elegido(e); } catch (x) { err('⚠ ' + x.message); } });
      b('ttb').onclick = stop(() => cierra()); };
    pon(c.espacios || null);
    try { const y = await N.yo(); if (T.classList.contains('ctas') && cta.querySelector('#tt0')) pon(y.espacios || []); } catch (e) { if (cta.querySelector('#tt0')) pon(c.espacios || []); } }
  $('tlab').onclick = stop(() => labo());
  $('tlab1').onclick = stop(() => ir('lab', MODO ? 'Entrando en el escenario compartido' : 'Abriendo el laboratorio'));
  if ($('tlab3')) $('tlab3').onclick = stop(() => { const TT = window.__TT; TT.ready = false; TT.load(['Entrando en el valle'], () => {}); setTimeout(() => location.href = '?lab&valle', 700); });   /* el valle: solo administradores */
  $('tlab2').onclick = stop(() => ir('taller', MODO ? 'Entrando en el taller compartido' : 'Abriendo tu taller'));
  $('tlabb').onclick = stop(() => labo());

  /* ---- partida en la nube ---- */
  let subida = localStorage.getItem('polvo-save-nube') || '';
  async function subir(forzar, keepalive) { if (!N.cuenta()) return; const s = localStorage.getItem(SAVE.k); if (!s || (!forzar && s === subida)) return;
    try { await N.guardarMio('partida', JSON.parse(s), keepalive); subida = s; localStorage.setItem('polvo-save-nube', s); } catch (e) {} }
  async function bajar() { if (!N.cuenta()) return; try { const r = await N.mio('partida'); const nube = r && r.data; if (!nube || !nube.when) return;
      const local = JSON.parse(localStorage.getItem(SAVE.k) || 'null'), reset = +localStorage.getItem('polvo-save-reset') || 0;
      if (SAVE.ready || nube.when <= reset || (local && local.when >= nube.when)) return;
      const s = JSON.stringify(nube); localStorage.setItem(SAVE.k, s); localStorage.setItem('polvo-save-nube', s); subida = s; info(); } catch (e) {} }
  setInterval(() => subir(false), 20000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') subir(false, true); });
  addEventListener('pagehide', () => subir(false, true));

  /* al abrir: si no hay cuenta ni se eligió jugar sin ella, se ofrece entrar; si la hay, se refresca y se trae la partida */
  /* cuenta guardada sin apodo (se quedaba en «👤 undefined» y no dejaba entrar): se intenta reparar con su código; si no se puede, se borra y se pide entrar otra vez */
  if (N.rota(N.cuenta())) { const r = N.cuenta(); if (r.code) N.yo().then(y => { if (!y || !y.nick) throw 0; pinta(); }).catch(() => { N.salir(); pinta(); puerta('entrar', 'Vuelve a escribir tu código'); }); else N.salir(); }
  pinta();
  const c = N.cuenta();
  if (go) { if (c) N.yo().then(pinta).catch(() => {}); }
  else if (!c && !localStorage.getItem('polvo-sincuenta')) puerta('inicio');
  else if (c) N.yo().then(() => { pinta(); return bajar(); }).catch(e => { if (e.status === 401) { pinta(); puerta('inicio'); } });
  window.__cuenta = { N, puerta, panel, labo, subir, bajar };
}
