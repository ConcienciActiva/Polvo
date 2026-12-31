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
  const cam = g.cam, P = g.P, ELC = Math.atan(1 / Math.SQRT2), ELMAX = 62 * Math.PI / 180;
  /* árboles altos: posición, altura de la copa (arriba y abajo) y radio, sacados de la caja de cada modelo y su tamaño */
  const TALL = [];
  /* la caja de cada modelo, leyendo las posiciones de golpe (computeBoundingBox va vértice a vértice y se notaba al entrar al valle) */
  const caja = gm => { if (gm.boundingBox) return gm.boundingBox; const pa = gm.attributes.position; if (!pa || pa.isInterleavedBufferAttribute || pa.itemSize !== 3) { gm.computeBoundingBox(); return gm.boundingBox; }
    const a = pa.array; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    gm.boundingBox = new g.THREE.Box3(new g.THREE.Vector3(x0, y0, z0), new g.THREE.Vector3(x1, y1, z1)); return gm.boundingBox; };
  let OTRO = null;   /* el lugar actual si no es el valle: sus plantas, sus piedras y su altura de cámara */
  function lugar(z, S2, C2) { OTRO = z; SPOTS = S2; COL = C2; arboles(); for (const c of COL) ROCK.push({ X: c.x, Z: c.y, top: g.hgt(c.x, c.y) + Math.min(60, c.r * .9), r: c.r }); if (FON !== (QUIERE || !!z)) fondo(QUIERE); brazo = 0; alza = 0; tA = 0; EL0 = base(); want = el = elZ = EL0; if (FON) cam.el = EL0; }
  function arboles() { TALL.length = ROCK.length = 0; for (const [key, list] of Object.entries(SPOTS)) for (const s of list) { if (!s.im) continue; const b = caja(s.im.geometry);
    const top = b.max.y * s.k; if (top < 2.6 * U) continue;   /* lo bajo (hierba, flores, piedras, marabú) no tapa */
    TALL.push({ key, palm: key === 'real' || key === 'cand', X: s.X, Z: s.Z, Y: s.Y, top: s.Y + top, low: s.Y + Math.max(0, b.min.y * s.k), r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * s.k * .8 }); } piedras(); }
  /* ¿cuánto tapa la línea de vista con esta elevación? 0 = nada */
  function occ(el, ax, az, ay) { const dx = Math.sin(cam.az), dz = Math.cos(cam.az), t = Math.tan(el); let o = 0;
    for (const q of TALL) { const vx = q.X - ax, vz = q.Z - az, a = vx * dx + vz * dz; if (a < 8 || a > (FON ? 170 / (cam.z || .75) / TF : q.top - q.Y > 4 * U ? 1400 : 900)) continue;   /* los altos se miran más lejos: en vista lejana también tapan (ESTUDIO-12 P1.3) */ const lat = Math.abs(vx * dz - vz * dx); if (lat > q.r + 14) continue;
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
  function piedras() { for (const key of ['roca', 'terron', 'quemado', 'roto']) for (const s of SPOTS[key] || []) { if (!s.im) continue; const b = s.im.geometry.boundingBox || (s.im.geometry.computeBoundingBox(), s.im.geometry.boundingBox);
    ROCK.push({ X: s.X, Z: s.Z, top: s.Y + b.max.y * s.k, r: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * s.k }); } }
  arboles();
  for (const c of COL) ROCK.push({ X: c.x, Z: c.y, top: g.hgt(c.x, c.y) + Math.min(60, c.r * .9), r: c.r });
  function solido(e, ax, az, ay) { const dx = Math.sin(cam.az), dz = Math.cos(cam.az), t = Math.tan(e);
    for (const q of ROCK) { const vx = q.X - ax, vz = q.Z - az, a = vx * dx + vz * dz; if (a < 4 || a > 500) continue; if (Math.abs(vx * dz - vz * dx) > q.r * .8) continue; if (q.top > ay + a * t) return 1; }
    for (let a = 20; a <= 700; a += 20) { const [x, y] = V.Mm(ax + dx * a, az + dz * a); if (V.hM(x, y) * U > ay + a * t) return 2; }
    return 0; }
  /* (ESTUDIO-14 2.1 prototipo) elevación mínima por zona íntima: dolina (42°) y boca de la cueva (40°), transición suave de ~1 s */
  const DOL = V._ && V._.DOL, sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function zoneEl(X, Z) { if (OTRO) return EL0; const [x, y] = V.Mm(X, Z); let e = EL0;
    if (DOL) { const q = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); e = Math.max(e, EL0 + (.733 - EL0) * (1 - sst(.85, 1.05, q))); }
    const rc = Math.hypot((x - 70) / 14, (y - 26) / 6); e = Math.max(e, EL0 + (.698 - EL0) * (1 - sst(.75, 1.15, rc)));
    return FON ? Math.min(e, EL0 + .13) : e; }
  /* ---------- cámara con fondo ---------- perspectiva suave y más baja: el alien en el tercio de abajo y el valle detrás.
     cuanto más lejos, más alta; de cerca baja casi a su altura. Si el relieve se mete en medio, se acerca (como un brazo con muelle) */
  const TF = Math.tan(19 * Math.PI / 180); let FON = false, brazo = 0, alza = 0, nA = 0, tA = 0;
  /* vista lejana: la cámara baja y mira más arriba, para que se vean las montañas enteras con su neblina */
  const lejos = z => { const t = Math.max(0, Math.min(1, (.68 - z) / .18)); return t * t * (3 - 2 * t); };
  const base = () => { if (!FON) return ELC; if (OTRO && OTRO.el) return OTRO.el - Math.min(.2, ((cam.z || .75) - .75) * .25); const z = cam.z || .75; return z < .75 ? .36 + (.75 - z) * .4 * (1 - lejos(z)) - .1 * lejos(z) : .36 - Math.min(.13, (z - .75) * .17); };
  function pon(pc, tx, hy, tz) { const z = cam.z || .75, d0 = 205 / z / TF, e0 = Math.max(.12, cam.el ?? base()), sx = Math.sin(cam.az), sz = Math.cos(cam.az), y0 = hy + 26, choca = e => { if (OTRO && OTRO.el) return 0; const c = Math.cos(e), s = Math.sin(e); for (let a = 45; a <= d0 + 30; a += 28) { const X = tx + sx * c * a, Z = tz + sz * c * a, y = y0 + s * a - 14, w = Math.min(48, a * .2); if (g.hgt(X, Z) > y || g.hgt(X + sz * w, Z - sx * w) > y || g.hgt(X - sz * w, Z + sx * w) > y) return a; } return 0; };
    /* si una loma tapa, primero sube un poco; solo si ni así se libra, se acerca */
    if (!brazo || (tA -= cam.dt || .016) < 0) { tA = .15; nA = 0; while (nA < .4 && choca(e0 + nA)) nA += .08; if (nA >= .4) nA = 0; } const n = nA; alza += (n - alza) * (brazo ? Math.min(1, (cam.dt || .016) * (n > alza ? 5 : 1.4)) : 1); const e = e0 + alza, ce = Math.cos(e), se = Math.sin(e), a0 = choca(e); let d = a0 ? Math.max(105, a0 - 45) : d0;
    brazo = brazo ? brazo + (d / d0 - brazo) * Math.min(1, (cam.dt || .016) * (d / d0 < brazo ? 7 : 1.6)) : d / d0; d = d0 * brazo;
    const cx = tx + sx * ce * d, cz = tz + sz * ce * d, cy = Math.max(y0 + se * d, g.hgt(cx, cz) + 22), sube = d * .145 * Math.max(.25, Math.min(1, (1.75 - z))) * Math.max(0, Math.min(1, (.9 - e) / .4)) * (OTRO && OTRO.el ? 1 : 1 + .5 * lejos(z));
    pc.position.set(cx, cy, cz); pc.lookAt(tx, hy + 8 + sube, tz); pc.updateProjectionMatrix(); pc.updateMatrixWorld(); pc.userData.d = d; pc.userData.ax = tx; pc.userData.az = tz; pc.userData.ay = y0; if (window.__plano) window.__plano(pc);   /* cámara de planos (valle-planos.js) */ }
  let QUIERE = true;   /* la cámara clásica es solo para el valle: en la cueva y en el hoyo no se vería nada */
  function fondo(si) { QUIERE = si; si = si || !!OTRO; FON = si; EL0 = base(); brazo = 0; want = el = elZ = EL0; cam.el = si ? EL0 : undefined; window.__fondo = si ? pon : null; }
  /* si te paras y desde este lado algo te tapa (una pared pegada a la cámara o un tronco delante), la cámara gira sola, despacio,
     hasta el lado despejado más cercano. Una vez por parada, y nunca justo después de que gires tú */
  function abierto(az) { const e = EL0, d0 = 205 / (cam.z || .75) / TF, sx = Math.sin(az), sz = Math.cos(az), c = Math.cos(e), t = Math.sin(e), y0 = g.hgt(P.x, P.y) + 26; let f = 1;
    for (let a = 45; a <= d0; a += 28) { const X = P.x + sx * c * a, Z = P.y + sz * c * a, y = y0 + t * a - 14, w = Math.min(48, a * .2); if (g.hgt(X, Z) > y || g.hgt(X + sz * w, Z - sx * w) > y || g.hgt(X - sz * w, Z + sx * w) > y) { f = a / d0; break; } }
    const a0 = cam.az; cam.az = az; const o = occ(e, P.x, P.y, y0); cam.az = a0; return f - Math.min(.6, o * .6); }
  let qx = 0, qz = 0, qT = 0, qTaz = null, mio = 0, gira = null, hecho = 0;
  function acomoda(dt) { const mov = Math.hypot(P.x - qx, P.y - qz) > dt * 12; qx = P.x; qz = P.y; const taz = cam.taz ?? cam.az;
    if (qTaz !== null && Math.abs(taz - qTaz) > 1e-4) { mio = 6; gira = null; hecho = 1; } mio -= dt;   /* si giras tú parado, se respeta hasta que vuelvas a andar */
    if (mov) { qT = 0; hecho = 0; gira = null; } else if ((qT += dt) > .9 && !hecho && mio <= 0) { hecho = 1; const v0 = abierto(cam.az); if (v0 < .62) { let b = null, bv = Math.max(.8, v0 + .25); for (let i = 1; i <= 12 && b === null; i++) for (const s of [1, -1]) { const v = abierto(cam.az + s * i * .262); if (v >= bv) { b = cam.az + s * i * .262; break; } } gira = b; } }
    if (gira !== null) { const d = gira - taz; if (Math.abs(d) < .01) gira = null; else cam.taz = taz + Math.sign(d) * Math.min(Math.abs(d), dt * Math.min(.75, .12 + Math.abs(d) * 1.2)); }
    qTaz = cam.taz ?? cam.az; }
  let EL0 = ELC, T = 0, want = EL0, el = EL0, elZ = EL0, clearT = 0;
  function tick(dt, on) {
    window.__silK = 0;   /* sin silueta verde en el valle (decisión de Conciencia, 2026-12-31): si algo tapa al alien, no se le ve */
    EL0 = base();
    if (!on) { if (cam.el !== undefined) { el += (EL0 - el) * Math.min(1, dt * 3); cam.el = Math.abs(el - EL0) < .002 && !FON ? undefined : el; } return; }
    if (FON) acomoda(dt);
    elZ += (zoneEl(P.x, P.y) - elZ) * Math.min(1, dt * 1.1);
    const girando = cam.taz != null && Math.abs(Math.atan2(Math.sin(cam.taz - cam.az), Math.cos(cam.taz - cam.az))) > .06;   /* (ESTUDIO-12 P2.5) mientras giras, la altura se queda quieta */
    if (!girando && (T -= dt) < 0) { T = .25; const ay = g.hgt(P.x, P.y) + 28;   /* el pecho del alien */
      let best = elZ; if (occ(elZ, P.x, P.y, ay) > .15) { best = ELMAX; for (let e = elZ + .09; e <= ELMAX; e += .09) if (occ(e, P.x, P.y, ay) <= .15) { best = e; break; } }
      if (FON && best > .56) best = elZ; if (best > .91) best = .91;   /* con fondo: solo sube si con un poco basta; si no, se queda baja y se ve el valle */   /* (ESTUDIO-14 2.2, ampliado) no pasa de 52°: las hojas, las paredes y las cimas ya se abren alrededor del alien (v183/v186), así que subir más solo vuelve el mundo cenital */   /* (ESTUDIO-14 2.2) si solo tapan árboles (sus hojas ya se abren), no pasa de 52°: el mundo no se vuelve cenital de golpe */
      if (best > want) { want = best; clearT = 0; } else if (best < want) { clearT += .25; if (clearT > 1.2) want = best; } }   /* sube enseguida; baja solo cuando lleva un rato despejado */
    el += (want - el) * Math.min(1, dt * (want > el ? 2.2 : .9)); cam.el = Math.abs(el - EL0) < .002 && !FON ? undefined : el; }
  return { tick, fondo, lugar, arboles, abierto, TALL, occ, velo, solido, zoneEl, get el() { return el; } };
}
