// ============================================================
//  EL JUEGO: el valle (Escenario 1). Se abre con ?valle (el botón ▶ Jugar del menú).
//  Por ahora es explorar: el alien, los ciervos, los bichos y el ecosistema. La historia, la mochila, el cuaderno
//  y los diálogos se irán pasando al valle poco a poco (mientras, index.html no los arranca si existe window.__valle).
// ============================================================
const g = window.__game;
const VJ = await (await import('./valle-juego.js?v=' + Date.now())).preparar(g);
const M = VJ.montar();
VJ.herd();   /* la manada de la pradera */
document.body.classList.add('valle');
window.__valle = {
  vida: M.VIDA, vcam: M.VCAM,
  time: dt => dt,
  tick(dt, rdt) { VJ.tick(M, dt, rdt); }
};
