// ============================================================
//  NUBE — cuentas, partida en la nube y espacios compartidos en vivo
//  Servidor: Cloudflare Worker "polvo-nube" (carpeta polvo-nube, fuera de este repositorio).
//  La cuenta se recuerda en este navegador ('polvo-cuenta'): apodo, nivel y el código de recuperación.
//  Niveles: jugador (juega) · equipo (además laboratorio y taller) · admin (además cambia niveles).
// ============================================================
export const URL_NUBE = 'https://polvo-nube.iluminationlife.workers.dev';
const K = 'polvo-cuenta';
export const cuenta = () => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
/* cuenta guardada a medias (sin apodo): pasaba cuando una respuesta rara del navegador se tomaba por la del servidor */
export const rota = c => !!c && !c.nick;
export const setCuenta = c => { if (c) localStorage.setItem(K, JSON.stringify(c)); else localStorage.removeItem(K); };
export const esEquipo = c => !!c && (c.nivel === 'equipo' || c.nivel === 'admin');

async function req(path, opt = {}) {
  const c = cuenta(), code = opt.code || (c && c.code) || '';
  let r; try { r = await fetch(URL_NUBE + path, { method: opt.method || 'GET', body: opt.body === undefined ? undefined : JSON.stringify(opt.body), keepalive: !!opt.keepalive,
    headers: Object.assign({ 'Content-Type': 'application/json' }, code ? { 'X-Cuenta': code } : {}) }); }
  catch (e) { throw new Error('sin conexión'); }
  const j = await r.json().catch(() => null);
  /* una respuesta que no es del servidor (p. ej. una página guardada) no vale: así no se guarda una cuenta vacía */
  if (r.ok && (j === null || typeof j !== 'object')) throw new Error('sin conexión con el servidor');
  if (!r.ok) { const e = new Error((j && j.error) || 'error ' + r.status); e.status = r.status; throw e; }
  return j;
}
/* crear cuenta: devuelve el código de recuperación (solo se ve una vez aquí; luego en "Mi cuenta") */
export async function crear(nick) { const r = await req('/cuenta', { method: 'POST', body: { nick } }); const c = Object.assign({ code: r.code }, r.yo); setCuenta(c); return c; }
/* entrar con un código de recuperación */
export async function entrar(code) { code = code.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g)?.join('-') || ''; const yo = await req('/yo', { code }); if (!yo || !yo.nick) throw new Error('sin conexión con el servidor'); const c = Object.assign({ code }, yo); setCuenta(c); return c; }
/* refresca nivel y espacios; si el código ya no vale, cierra la sesión */
export async function yo() { const c = cuenta(); if (!c) return null; try { const y = await req('/yo'); const n = Object.assign({}, c, y); setCuenta(n); return n; } catch (e) { if (e.status === 401) setCuenta(null); throw e; } }
export const salir = () => setCuenta(null);

export const mio = tipo => req('/mio/' + tipo);
export const guardarMio = (tipo, data, keepalive) => req('/mio/' + tipo, { method: 'PUT', body: { data }, keepalive });

export const crearEspacio = nombre => req('/esp', { method: 'POST', body: { nombre } });
export const unirse = invit => req('/esp/unir', { method: 'POST', body: { invit } });
export const salirEspacio = id => req(`/esp/${id}/salir`, { method: 'POST' });
export const historial = id => req(`/esp/${id}/historial`);
export const version = (id, n) => req(`/esp/${id}/v/${n}`);
export const guardarVersion = (id, nota) => req(`/esp/${id}/version`, { method: 'POST', body: { nota } });

export const cuentas = () => req('/admin/cuentas');
/* notas para Claude */
export const notas = modelo => req('/notas' + (modelo ? '?modelo=' + encodeURIComponent(modelo) : ''));
export const crearNota = b => req('/notas', { method: 'POST', body: b });
export const imgNota = id => req(`/notas/${id}/img`);
export const cambiarNota = (id, b) => req(`/notas/${id}`, { method: 'PUT', body: b });
export const borrarNota = id => req(`/notas/${id}`, { method: 'DELETE' });
/* consumo de Claude (el semáforo del Taller) */
export const usoClaude = () => req('/notas/_uso');
export const cambiarNivel = (id, nivel) => req('/admin/nivel', { method: 'PUT', body: { id, nivel } });

/* canal en vivo de un espacio: on.doc(data) al entrar (todo); on.patch(parche, autor) cuando otro cambia algo; on.gente(lista); on.estado(texto) */
export function canal(esp, on) {
  let ws = null, vivo = true, intento = 0, pend = null, pingT = 0;
  const abrir = async () => { if (!vivo) return; on.estado && on.estado('conectando');
    try { const { t } = await req(`/esp/${esp}/ticket`, { method: 'POST' }); ws = new WebSocket(URL_NUBE.replace(/^http/, 'ws') + '/ws?t=' + t); }
    catch (e) { on.estado && on.estado(e.status === 403 ? 'fuera' : 'sin conexión'); if (e.status !== 403) setTimeout(abrir, Math.min(15000, 1500 * ++intento)); return; }
    ws.onopen = () => { intento = 0; on.estado && on.estado('en vivo'); if (pend) { ws.send(pend); pend = null; } clearInterval(pingT); pingT = setInterval(() => ws && ws.readyState === 1 && ws.send('{"t":"ping"}'), 25000); };
    ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'doc') on.doc && on.doc(m.data, m.autor, m.ts, m.rev); else if (m.t === 'patch') on.patch && on.patch(m.p, m.autor); else if (m.t === 'gente') on.gente && on.gente(m.gente); else if (m.t === 'ack') on.ack && on.ack(m.rev); else if (m.t === 'error') on.estado && on.estado('⚠ ' + m.error); };
    ws.onclose = () => { clearInterval(pingT); if (vivo) { on.estado && on.estado('reconectando'); setTimeout(abrir, Math.min(15000, 1500 * ++intento)); } }; };
  abrir();
  return { enviar(p) { const s = JSON.stringify({ t: 'patch', p }); if (ws && ws.readyState === 1) ws.send(s); else pend = s; },
    cerrar() { vivo = false; clearInterval(pingT); try { ws && ws.close(); } catch (e) {} } };
}

/* invitar: el mensaje con el código, para mandarlo (WhatsApp, etc.) o copiarlo */
export const textoInvitacion = e => `Únete a mi espacio «${e.nombre}» en Polvo de otro cielo.\nEntra en el juego → 🧪 Laboratorio → «Unirte con su código» y escribe: ${e.invit}\nhttps://concienciactiva.github.io/Polvo/`;
export async function mandarInvitacion(e) { const text = textoInvitacion(e);
  if (navigator.share) { try { await navigator.share({ text }); return 'enviado'; } catch (x) { if (x && x.name === 'AbortError') return 'cancelado'; } }
  return (await copiar(text)) ? 'copiado' : 'no'; }
export async function copiar(t) { try { await navigator.clipboard.writeText(t); return true; } catch (x) {}
  /* plan B para navegadores que no dejan usar el portapapeles moderno */
  try { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length);
    const ok = document.execCommand('copy'); a.remove(); return ok; } catch (x) { return false; } }

export function hace(ts) { const s = (Date.now() - ts) / 1000; if (s < 60) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return new Date(ts).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
