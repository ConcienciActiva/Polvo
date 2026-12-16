// ============================================================
//  CÁMARA DEL VALLE: que el alien se vea siempre
//  La cámara del juego mira desde arriba en diagonal (elevación base ~35°). Cuando algo alto queda entre el alien
//  y la cámara (un árbol, la pared de un mogote), la cámara sube poco a poco (hasta 62°) hasta que la línea de vista
//  queda libre; cuando el sitio se despeja, vuelve despacio a la de siempre.
//  No gira sola: si aún así algo lo tapa, se ve la SILUETA del alien (index.html, render) y eres tú quien gira.
//  Cálculo barato: no lanza rayos contra mallas; mira la altura y el ancho de cada árbol plantado (de su caja)
//  y el relieve del terreno a lo largo de la línea de vista, 4 veces por segundo.
// ============================================================
export function camara({ g, V, SPOTS, U = 30 }) {
  const cam = g.cam, P = g.P, EL0 = Math.atan(1 / Math.SQRT2), ELMAX = 62 * Math.PI / 180;
  /* árboles altos: posición, altura de la copa (arriba y abajo) y radio, sacados de la caja de cada modelo y su tamaño */
  const TALL = [];
  for (const [key, list] of Object.entries(SPOTS)) for (const s of list) { if (!s.im) continue; const gm = s.im.geometry; if (!gm.boundingBox) gm.computeBoundingBox(); const b = gm.boundingBox;
    const top = b.max.y * s.k; if (top < 2.6 * U) continue;   /* lo bajo (hierba, flores, piedras, marabú) no tapa */
    TALL.push({ key, X: s.X, Z: s.Z, Y: s.Y, top: s.Y + top, low: s.Y + Math.max(0, b.min.y * s.k), r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * s.k * .8 }); }
  /* ¿cuánto tapa la línea de vista con esta elevación? 0 = nada */
  function occ(el, ax, az, ay) { const dx = Math.sin(cam.az), dz = Math.cos(cam.az), t = Math.tan(el); let o = 0;
    for (const q of TALL) { const vx = q.X - ax, vz = q.Z - az, a = vx * dx + vz * dz; if (a < 8 || a > 900) continue; const lat = Math.abs(vx * dz - vz * dx); if (lat > q.r + 14) continue;
      const h = ay + a * t, tr = q.r * .16 + 10;   /* el tronco tapa a cualquier altura; la copa solo hasta la cabeza +70 (más arriba sus hojas se abren solas) */
      if (h > q.low - 10 && ((lat < tr && h < q.top * .7 + q.Y * .3) || h < Math.min(q.top, ay + 70))) o += 1 - lat / (q.r + 14); }
    for (let a = 30; a <= 700; a += 30) { const X = ax + dx * a, Z = az + dz * a, [x, y] = V.Mm(X, Z); if (V.hM(x, y) * U > ay + a * t + 6) { o += 2; break; } }
    return o; }
  let T = 0, want = EL0, el = EL0, clearT = 0;
  function tick(dt, on) {
    if (!on) { if (cam.el !== undefined) { el += (EL0 - el) * Math.min(1, dt * 3); cam.el = Math.abs(el - EL0) < .002 ? undefined : el; } return; }
    if ((T -= dt) < 0) { T = .25; const ay = g.hgt(P.x, P.y) + 28;   /* el pecho del alien */
      let best = EL0; if (occ(EL0, P.x, P.y, ay) > .15) { best = ELMAX; for (let e = EL0 + .09; e <= ELMAX; e += .09) if (occ(e, P.x, P.y, ay) <= .15) { best = e; break; } }
      if (best > want) { want = best; clearT = 0; } else if (best < want) { clearT += .25; if (clearT > 1.2) want = best; } }   /* sube enseguida; baja solo cuando lleva un rato despejado */
    el += (want - el) * Math.min(1, dt * (want > el ? 2.2 : .9)); cam.el = Math.abs(el - EL0) < .002 ? undefined : el; }
  return { tick, TALL, occ, get el() { return el; } };
}
