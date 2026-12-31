// ============================================================
//  PARTIDA DEL VALLE: dónde está el alien, hacia dónde mira, la cámara y la hora del día
//  (el ecosistema guarda lo suyo aparte, en valle-eco.js). Se guarda cada 10 s y al salir de la página.
//  Clave: polvo-valle:<escenario>. Si algo no cuadra (versión, números raros, sitio bloqueado) se ignora o se corrige.
// ============================================================
export const KEY = 'polvo-valle:valle-1';
export function leer() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!d || d.v !== 1 || ![d.x, d.y, d.yaw, d.az, d.z, d.h, d.play].every(Number.isFinite)) return null; return d; } catch (e) { return null; } }
export function borrar() { try { localStorage.removeItem(KEY); for (const k of Object.keys(localStorage)) if (k.startsWith('valleEco:valle-1:')) localStorage.removeItem(k); } catch (e) {} }

export function partida({ g, VM, M }) {
  const P = g.P, cam = g.cam, DAY = M.VIDA && M.VIDA.DAY;
  let play = 0, T = 10;
  function cargar() { const d = leer(); if (!d) return false;
    if (d.lugar && M.LUG) M.LUG.directo(d.lugar);   /* te quedaste dentro de la cueva o en el hoyo */
    let x = d.x, y = d.y; if (VM.blocked(x, y)) [x, y] = VM.fix(x, y);
    P.x = P.tx = x; P.y = P.ty = y; P.path = null; P.yaw = P.tyaw = P.hyaw = d.yaw; cam.x = x; cam.y = y;
    cam.az = cam.taz = d.az; cam.z = cam.tz = d.z;
    if (DAY) { DAY.h = ((d.h % 24) + 24) % 24; if (M.VIDA.BUGS && M.VIDA.BUGS.syncHour) M.VIDA.BUGS.syncHour(); }
    play = d.play; return true; }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, lugar: M.LUG && M.LUG.id !== 'valle' ? M.LUG.id : undefined, x: +P.x.toFixed(1), y: +P.y.toFixed(1), yaw: +(P.yaw || 0).toFixed(3), az: +cam.taz.toFixed(3), z: +cam.tz.toFixed(3),
      h: DAY ? +DAY.h.toFixed(3) : 9, play: Math.round(play), when: Date.now() })); if (M.VIDA && M.VIDA.ECO) M.VIDA.ECO.save(); } catch (e) {} }
  function tick(dt) { play += dt; if ((T -= dt) < 0) { T = 10; guardar(); } }
  addEventListener('pagehide', guardar); document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); });
  return { cargar, guardar, tick, get play() { return play; } };
}
