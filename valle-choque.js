// ============================================================
//  CHOQUES COMPARTIDOS: una sola forma de preguntar "¿hay algo sólido aquí?"
//  La usan el alien y los ciervos (a través de g.OBJ, como siempre) y TODOS los bichos (por aquí).
//  Cada cosa sólida es un círculo {x, y, r} en el suelo (x,y = X,Z del mundo). Una rejilla de casillas de 180 u
//  hace que cada pregunta mire solo lo de alrededor; se rehace sola si la lista cambia (objetos del Laboratorio).
// ============================================================
export function choques(lista, CS = 180) {
  let grid = new Map(), n = -1, maxR = 0;
  const key = (i, j) => i * 4096 + j;
  function rebuild() { grid = new Map(); maxR = 0; n = lista.length;
    for (const o of lista) { maxR = Math.max(maxR, o.r); const i0 = Math.floor((o.x - o.r) / CS), i1 = Math.floor((o.x + o.r) / CS), j0 = Math.floor((o.y - o.r) / CS), j1 = Math.floor((o.y + o.r) / CS);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(o); } } }
  const cell = (X, Z) => { if (lista.length !== n) rebuild(); return grid.get(key(Math.floor(X / CS), Math.floor(Z / CS))); };
  /* el primer círculo que pisa el punto (con margen pad), o null */
  function hit(X, Z, pad = 0, skip = null) { const c = cell(X, Z); if (!c) return null;
    for (const o of c) if (o !== skip && Math.hypot(X - o.x, Z - o.y) < o.r + pad) return o; return null; }
  /* saca el punto fuera de lo que pisa (empuja por la normal; dos pasadas por si hay dos cosas juntas) */
  function out(X, Z, pad = 0) { for (let k = 0; k < 2; k++) { const o = hit(X, Z, pad); if (!o) break; const dx = X - o.x, dz = Z - o.y, d = Math.hypot(dx, dz) || 1, R = o.r + pad + .5; X = o.x + dx / d * R; Z = o.y + dz / d * R; } return [X, Z]; }
  /* ¿se puede ir en línea recta de A a B sin cruzar nada? (salta los primeros `from` u: el bicho puede salir pegado a su tronco) */
  function linea(ax, az, bx, bz, pad = 0, from = 0) { const d = Math.hypot(bx - ax, bz - az); if (d < 1) return true;
    for (let s = Math.max(from, 6); s <= d; s += 10) { const t = s / d; if (hit(ax + (bx - ax) * t, az + (bz - az) * t, pad)) return false; } return true; }
  return { hit, out, linea, get n() { return lista.length; } };
}
