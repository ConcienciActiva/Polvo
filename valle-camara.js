// ============================================================
//  CÁMARA DEL VALLE: que el alien se vea siempre
//  La cámara del juego mira desde arriba en diagonal (elevación base ~35°). Cuando algo alto queda entre el alien
//  y la cámara (un árbol, la pared de un mogote), la cámara sube poco a poco (hasta 62°) hasta que la línea de vista
//  queda libre; cuando el sitio se despeja, vuelve despacio a la de siempre.
//  No gira sola: si aún así algo lo tapa, se ve la SILUETA del alien (index.html, render) y eres tú quien gira.
//  Cálculo barato: no lanza rayos contra mallas; mira la altura y el ancho de cada árbol plantado (de su caja)
//  y el relieve del terreno a lo largo de la línea de vista, 4 veces por segundo.
// ============================================================
export function camara({ g, V, SPOTS, COL = [], U = 30 }) {
  const cam = g.cam, P = g.P, EL0 = Math.atan(1 / Math.SQRT2), ELMAX = 62 * Math.PI / 180;
  /* árboles altos: posición, altura de la copa (arriba y abajo) y radio, sacados de la caja de cada modelo y su tamaño */
  const TALL = [];
  /* la caja de cada modelo, leyendo las posiciones de golpe (computeBoundingBox va vértice a vértice y se notaba al entrar al valle) */
  const caja = gm => { if (gm.boundingBox) return gm.boundingBox; const pa = gm.attributes.position; if (!pa || pa.isInterleavedBufferAttribute || pa.itemSize !== 3) { gm.computeBoundingBox(); return gm.boundingBox; }
    const a = pa.array; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    gm.boundingBox = new g.THREE.Box3(new g.THREE.Vector3(x0, y0, z0), new g.THREE.Vector3(x1, y1, z1)); return gm.boundingBox; };
  for (const [key, list] of Object.entries(SPOTS)) for (const s of list) { if (!s.im) continue; const b = caja(s.im.geometry);
    const top = b.max.y * s.k; if (top < 2.6 * U) continue;   /* lo bajo (hierba, flores, piedras, marabú) no tapa */
    TALL.push({ key, palm: key === 'real' || key === 'cand', X: s.X, Z: s.Z, Y: s.Y, top: s.Y + top, low: s.Y + Math.max(0, b.min.y * s.k), r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * s.k * .8 }); }
  /* ¿cuánto tapa la línea de vista con esta elevación? 0 = nada */
  function occ(el, ax, az, ay) { const dx = Math.sin(cam.az), dz = Math.cos(cam.az), t = Math.tan(el); let o = 0;
    for (const q of TALL) { const vx = q.X - ax, vz = q.Z - az, a = vx * dx + vz * dz; if (a < 8 || a > (q.top - q.Y > 4 * U ? 1400 : 900)) continue;   /* los altos se miran más lejos: en vista lejana también tapan (ESTUDIO-12 P1.3) */ const lat = Math.abs(vx * dz - vz * dx); if (lat > q.r + 14) continue;
      const h = ay + a * t, tr = q.r * .16 + 10;   /* el tronco tapa a cualquier altura; la copa solo hasta la cabeza +70 (más arriba sus hojas se abren solas) */
      if (h > q.low - 10 && ((lat < tr && h < q.top * .7 + q.Y * .3) || (!q.palm && h < Math.min(q.top, ay + 70)))) o += 1 - lat / (q.r + 14); }   /* de la palma solo cuenta el tronco: su copa se queda delante y no hace subir la cámara */
    occT = 0; for (let a = 30; a <= 700; a += 30) { const X = ax + dx * a, Z = az + dz * a, [x, y] = V.Mm(X, Z); if (V.hM(x, y) * U > ay + a * t + 6) { o += 2; occT = 1; break; } }
    return o; }
  let occT = 0;
  /* para Observar: ¿se ve al alien desde ese giro y esa altura? Cuenta troncos, copas enteras (ya no se abren) y relieve */
  function velo(e, giro, ax, az, ay) { const a0 = cam.az; cam.az = giro; let o = occ(e, ax, az, ay); cam.az = a0; const dx = Math.sin(giro), dz = Math.cos(giro), t = Math.tan(e);
    for (const q of TALL) { const vx = q.X - ax, vz = q.Z - az, lat = Math.abs(vx * dz - vz * dx), a = vx * dx + vz * dz; if (lat > q.r) continue; const w = Math.sqrt(q.r * q.r - lat * lat), y0 = q.Y + (q.top - q.Y) * .52; if (a + w < 0 || a - w > 1400) continue; const h0 = ay + Math.max(0, a - w) * t, h1 = ay + (a + w) * t; if (h1 > y0 && h0 < q.top) o += .6; }
    return o; }
  /* lo SÓLIDO (relieve, rocas, troncos tumbados, la nave): si el alien queda detrás de eso, NO se pinta su silueta —
     te puedes perder un poco, como detrás de una piedra de verdad. La silueta queda solo para la vegetación (árboles, palmas, hierba). */
  const ROCK = [];
  for (const key of ['roca', 'terron', 'quemado', 'roto']) for (const s of SPOTS[key] || []) { if (!s.im) continue; const b = s.im.geometry.boundingBox || (s.im.geometry.computeBoundingBox(), s.im.geometry.boundingBox);
    ROCK.push({ X: s.X, Z: s.Z, top: s.Y + b.max.y * s.k, r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * s.k }); }
  for (const c of COL) ROCK.push({ X: c.x, Z: c.y, top: g.hgt(c.x, c.y) + Math.min(60, c.r * .9), r: c.r });
  function solido(e, ax, az, ay) { const dx = Math.sin(cam.az), dz = Math.cos(cam.az), t = Math.tan(e);
    for (const q of ROCK) { const vx = q.X - ax, vz = q.Z - az, a = vx * dx + vz * dz; if (a < 4 || a > 500) continue; if (Math.abs(vx * dz - vz * dx) > q.r * .8) continue; if (q.top > ay + a * t) return 1; }
    for (let a = 20; a <= 700; a += 20) { const [x, y] = V.Mm(ax + dx * a, az + dz * a); if (V.hM(x, y) * U > ay + a * t) return 2; }
    return 0; }
  /* (ESTUDIO-14 2.1 prototipo) elevación mínima por zona íntima: dolina (42°) y boca de la cueva (40°), transición suave de ~1 s */
  const DOL = V._ && V._.DOL, sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function zoneEl(X, Z) { const [x, y] = V.Mm(X, Z); let e = EL0;
    if (DOL) { const q = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); e = Math.max(e, EL0 + (.733 - EL0) * (1 - sst(.85, 1.05, q))); }
    const rc = Math.hypot((x - 70) / 14, (y - 26) / 6); e = Math.max(e, EL0 + (.698 - EL0) * (1 - sst(.75, 1.15, rc)));
    return e; }
  let T = 0, want = EL0, el = EL0, elZ = EL0, clearT = 0;
  function tick(dt, on) {
    window.__silK = 0;   /* sin silueta verde en el valle (decisión de Conciencia, 2026-12-31): si algo tapa al alien, no se le ve */
    if (!on) { if (cam.el !== undefined) { el += (EL0 - el) * Math.min(1, dt * 3); cam.el = Math.abs(el - EL0) < .002 ? undefined : el; } return; }
    elZ += (zoneEl(P.x, P.y) - elZ) * Math.min(1, dt * 1.1);
    const girando = cam.taz != null && Math.abs(Math.atan2(Math.sin(cam.taz - cam.az), Math.cos(cam.taz - cam.az))) > .06;   /* (ESTUDIO-12 P2.5) mientras giras, la altura se queda quieta */
    if (!girando && (T -= dt) < 0) { T = .25; const ay = g.hgt(P.x, P.y) + 28;   /* el pecho del alien */
      let best = elZ; if (occ(elZ, P.x, P.y, ay) > .15) { best = ELMAX; for (let e = elZ + .09; e <= ELMAX; e += .09) if (occ(e, P.x, P.y, ay) <= .15) { best = e; break; } }
      if (best > .91) best = .91;   /* (ESTUDIO-14 2.2, ampliado) no pasa de 52°: las hojas, las paredes y las cimas ya se abren alrededor del alien (v183/v186), así que subir más solo vuelve el mundo cenital */   /* (ESTUDIO-14 2.2) si solo tapan árboles (sus hojas ya se abren), no pasa de 52°: el mundo no se vuelve cenital de golpe */
      if (best > want) { want = best; clearT = 0; } else if (best < want) { clearT += .25; if (clearT > 1.2) want = best; } }   /* sube enseguida; baja solo cuando lleva un rato despejado */
    el += (want - el) * Math.min(1, dt * (want > el ? 2.2 : .9)); cam.el = Math.abs(el - EL0) < .002 ? undefined : el; }
  return { tick, TALL, occ, velo, solido, zoneEl, get el() { return el; } };
}
