// ============================================================
//  EL JUEGO: el valle (Escenario 1). Se abre con ?valle (▶ Jugar / ▶ Continuar del menú).
//  Por ahora es explorar: el alien, los ciervos, los bichos y el ecosistema. La historia, la mochila, el cuaderno
//  y los diálogos se irán pasando al valle poco a poco (mientras, index.html no los arranca si existe window.__valle).
//  La partida (sitio, cámara, hora) se guarda sola: valle-partida.js.
// ============================================================
const g = window.__game, v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now());   /* la versión y no la hora: así el navegador guarda los módulos entre partidas */
const VJ = await (await import('./valle-juego.js' + v)).preparar(g);
const { partida } = await import('./valle-partida.js' + v);
const M = VJ.montar();
const PT = partida({ g, VM: VJ.VM, M });
VJ.herd();     /* la manada de la pradera; antes de cargar, por si la partida sigue en la cueva o en el hoyo */
if (!PT.cargar()) g.cam.z = g.cam.tz = .75;   /* partida nueva: vista normal */   /* si hay partida, el alien sale donde lo dejaste; si no, en la loma */
document.body.classList.add('valle');
M.partida = PT;
window.__valle = {
  M, VM: VJ.VM, vida: M.VIDA, vcam: M.VCAM, cielo: M.CIELO, vista: M.VISTA, partida: PT, crear: M.CREAR,
  time: dt => dt,
  tick(dt, rdt) { VJ.tick(M, dt, rdt); PT.tick(dt); }
};
/* prepara todos los sombreadores ya (sin esperar a que cada cosa salga en pantalla): quita los tirones de los primeros segundos */
if (window.__warm) { window.__warm(); setTimeout(window.__warm, 5000); }
