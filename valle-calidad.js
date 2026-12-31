// ============================================================
//  CALIDAD Y CÁMARA DEL VALLE: el botón ⚙ de la barra de abajo
//   · cámara: «con fondo» (perspectiva, se ve el valle a lo lejos) o «clásica» (la de siempre, desde arriba)
//   · calidad: automática (mide la velocidad y baja por pasos si va lento) o fija: alta, media, ligera, muy ligera
//  Quién lee window.__cal: valle-flora.js (detalle de cerca, sombras de plantas), valle-vida.js (hierba), valle-fauna.js (cuerpos vivos)
//  «Muy ligera» además construye el valle ligero (el del móvil) la próxima vez que se abre: index.html, window.__LIGERO
// ============================================================
export const NIVEL = [
  { n: 'Alta', pres: 420000, um: .42, sen: .68, som: 1, pasto: 1, vivos: 1, mapa: 4096, min: 1 },
  { n: 'Media', pres: 200000, um: .6, sen: .8, som: .75, pasto: .7, vivos: 1, mapa: 2048, min: 1 },
  { n: 'Ligera', pres: 0, um: 9, sen: .95, som: .5, pasto: .45, vivos: 0, mapa: 2048, min: .8 },
  { n: 'Muy ligera', pres: 0, um: 9, sen: 1.1, som: .34, pasto: .25, vivos: 0, mapa: 1024, min: .6 }];
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, pone = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };

export function calidad({ g, VCAM, VISTA }) {
  const RQ = window.__RQ, LOW = !!window.__LIGERO || matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  let sol = null; g.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow && !sol) sol = o; });
  const fijo = lee('polvo-calidad'), A = { auto: fijo == null || !NIVEL[+fijo], nv: 0, ini: 0, t: 0, s: 0, n: 0, espera: 6, bien: 0, probo: 0, fa0: 0, quieto: 0 };
  function aplica(nv) { A.nv = Math.max(0, Math.min(3, nv)); const q = NIVEL[A.nv]; window.__cal = { ...q, nv: A.nv }; const m = LOW ? Math.min(q.mapa, 2048) : q.mapa;
    if (sol && sol.shadow.mapSize.x !== m) { sol.shadow.mapSize.set(m, m); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } }
    window.__sombraNueva = 1; RQ.min = q.min; RQ.apply(); pinta(); }
  /* cada 3 s mira la media: si va por debajo de ~42 por segundo y la resolución ya no puede bajar más, baja un nivel */
  function mide(rdt) { if (!A.auto || A.quieto || rdt > .25 || document.hidden || window.__menuPause3d || window.__menuCam) { A.s = A.n = 0; return; }
    if ((A.espera -= rdt) > 0) return; A.s += rdt; if (++A.n < 12 || A.s < 3) return; const m = A.s / A.n; A.s = A.n = 0;
    if (m > 1 / 42 && (RQ.k <= .65 || g.renderer.getPixelRatio() <= Math.min(q().min, devicePixelRatio || 1) * 1.02)) { A.bien = 0; if (!A.fa0) A.fa0 = m;
      if (A.nv < 3) { aplica(A.nv + 1); A.espera = 3; pone('polvo-calidad-auto', A.nv); }
      else { A.quieto = 1; if (m > A.fa0 * .92 && !A.ini) { aplica(0); pone('polvo-calidad-auto', null); }   /* bajar no ha servido de nada: la pantalla o el ahorro de batería limitan los fotogramas; se vuelve a la buena */
        else pone('polvo-ligero-auto', '1'); } }
    else if (m < 1 / 56 && A.nv > 0 && !A.probo) { A.bien += 3; if (A.bien > 25) { A.probo = 1; A.fa0 = 0; aplica(A.nv - 1); A.espera = 3; pone('polvo-calidad-auto', A.nv || null); } } else A.bien = 0; }
  const q = () => NIVEL[A.nv];

  /* ---------- el panel ---------- */
  const st = document.createElement('style'); st.textContent = `#calp{position:absolute;left:1em;bottom:4.6em;z-index:44;display:none;flex-direction:column;gap:.5em;padding:.8em .9em;border-radius:16px;background:rgba(24,30,24,.86);color:#fff7ea;border:1.5px solid rgba(255,247,234,.24);box-shadow:0 4px 18px rgba(0,0,0,.3);font:600 .92em Fredoka,system-ui,sans-serif;max-width:calc(100vw - 2em);box-sizing:border-box}
#calp.on{display:flex}#calp div{display:flex;flex-wrap:wrap;gap:6px}#calp b{font-weight:600;opacity:.8}#calp small{font-weight:500;opacity:.8;max-width:26em;line-height:1.35}
#calp button{min-height:40px;padding:.35em .8em;font:inherit;color:#fff7ea;background:rgba(255,247,234,.1);border:1.5px solid rgba(255,247,234,.2);border-radius:12px;cursor:pointer}#calp button[aria-pressed=true]{background:rgba(143,247,212,.28);border-color:#8ff7d4}
@media(max-height:420px){#calp{bottom:3.9em;gap:.3em;padding:.5em .7em}#calp button{min-height:36px}#calp small{display:none}}`; document.head.append(st);
  const p = document.createElement('div'); p.id = 'calp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Cámara y calidad');
  p.innerHTML = `<b>Cámara</b><div>${[['1', '🏞 Con fondo'], ['0', '🔭 Clásica']].map(([k, n]) => `<button data-c="${k}">${n}</button>`).join('')}</div><b>Dentro de la cueva</b><div><button data-p="1">🎬 De cine</button><button data-p="0">🔭 Libre</button></div><b>Calidad</b><div>${[['a', 'Automática'], ...NIVEL.map((x, i) => [i, x.n])].map(([k, n]) => `<button data-q="${k}">${n}</button>`).join('')}</div><small></small>`;
  (document.getElementById('game') || document.body).append(p);
  const bar = document.getElementById('rotb'), b = document.createElement('button'); b.id = 'calb'; b.textContent = '⚙'; b.title = 'Cámara y calidad'; b.setAttribute('aria-label', 'Cámara y calidad'); if (bar) bar.insertBefore(b, document.getElementById('sndb') || null);
  const PLA = () => window.__valle && window.__valle.M && window.__valle.M.LUG && window.__valle.M.LUG.PLA;
  function pinta() { p.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', (lee('polvo-planos') !== '0') === (x.dataset.p === '1'))); p.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', !!window.__fondo === (x.dataset.c === '1'))); p.querySelectorAll('[data-q]').forEach(x => x.setAttribute('aria-pressed', A.auto ? x.dataset.q === 'a' : +x.dataset.q === A.nv && x.dataset.q !== 'a'));
    p.querySelector('small').textContent = (A.auto ? `Ahora va en ${NIVEL[A.nv].n.toLowerCase()}. ` : '') + (LOW && !A.auto && A.nv < 3 && lee('polvo-calidad') !== '3' && window.__LIGERO ? 'El valle completo se carga la próxima vez que lo abras.' : !LOW && A.nv === 3 ? 'La próxima vez que lo abras cargará más rápido.' : ''); }
  b.onclick = e => { e.stopPropagation(); const on = p.classList.toggle('on'); b.classList.toggle('on', on); pinta(); }; p.addEventListener('pointerdown', e => e.stopPropagation());
  p.onclick = e => { e.stopPropagation(); const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.p) { const L = PLA(); if (L) L.activa(x.dataset.p === '1'); else pone('polvo-planos', x.dataset.p === '1' ? null : '0'); }
    else if (x.dataset.c) { pone('polvo-camara', x.dataset.c === '1' ? null : 'clasica'); VCAM.fondo(x.dataset.c === '1'); window.__sombraNueva = 1; }
    else { pone('polvo-ligero-auto', null); pone('polvo-calidad-auto', null); A.auto = x.dataset.q === 'a'; pone('polvo-calidad', A.auto ? null : x.dataset.q); Object.assign(A, { s: 0, n: 0, espera: 3, bien: 0, probo: 0, fa0: 0, quieto: 0, ini: 0 }); aplica(A.auto ? 0 : +x.dataset.q); }
    pinta(); };
  document.addEventListener('pointerdown', e => { if (p.classList.contains('on') && !p.contains(e.target) && e.target !== b) { p.classList.remove('on'); b.classList.remove('on'); } });
  if (VCAM) VCAM.fondo(lee('polvo-camara') !== 'clasica');
  A.ini = A.auto ? +(lee('polvo-calidad-auto') || 0) : 0; aplica(A.auto ? A.ini : +fijo);
  return { mide, aplica, get nivel() { return A.nv; }, get auto() { return A.auto; }, A };
}
