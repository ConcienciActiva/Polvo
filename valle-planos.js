// ============================================================
//  PLANOS: cámara cinematográfica por tramos (dirigida, al estilo de los juegos de aventura con cámara fija)
//  Cada plano cubre un trozo del lugar: tiene su sitio, su encuadre y su luz. Al pasar de uno a otro la cámara se desliza;
//  fuera de los planos vuelve la cámara libre con un corte a negro muy breve.
//    zona(x, y)  → metros que el alien lleva dentro del plano (positivo = dentro). Se cambia con margen, para que no parpadee en el borde
//    pos, mira   → dónde está la cámara y a dónde mira [x, y, altura sobre el suelo], en metros del mapa
//    ancla       → sitio del alien para el que se compuso el plano;  anda: cuánto se mueve la cámara con él (0 = clavada, 1 = lo sigue)
//    sigue       → cuánto mira al alien (0 = encuadre fijo, 1 = siempre centrado)
//    riel        → en vez de pos: camino por el que la cámara va detrás, a `atras` metros
//    luz         → { base: penumbra de la roca, foco: fuerza de las luces pintadas, techo: cuánto se pierde arriba en lo oscuro, sol, dir, amb, niebla: [cerca, lejos] }
//  Los mandos: arriba es siempre «hacia el fondo» del plano; si el plano cambia mientras corres, sigues en la misma dirección hasta soltar.
//  Lo que queda fuera del plano no se dibuja: la cueva está partida en celdas y la cámara ve hasta donde llega la niebla.
// ============================================================
const U = 30, sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const tramo = (x, y, L) => { let d = 1e9, s = 0, l = 0; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], vx = L[i + 1][0] - a, vy = L[i + 1][1] - b, n = Math.hypot(vx, vy), t = Math.max(0, Math.min(1, ((x - a) * vx + (y - b) * vy) / (n * n))), q = Math.hypot(x - a - vx * t, y - b - vy * t); if (q < d) { d = q; s = l + t * n; } l += n; } return [d, s]; };
const enRiel = (L, s) => { if (s < 0) { const [a, b] = L[0], [c, d] = L[1], n = Math.hypot(c - a, d - b); return [a + (c - a) / n * s, b + (d - b) / n * s]; } for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], n = Math.hypot(c - a, d - b); if (s <= n || i === L.length - 2) { const t = Math.min(1, s / n); return [lerp(a, c, t), lerp(b, d, t)]; } s -= n; } };
const elip = (x, y, [a, b, rx, ry]) => (1.12 - Math.hypot((x - a) / rx, (y - b) / ry)) * Math.min(rx, ry);

const VES = [80, 93, 8, 6.5], COLU = [48, 80, 11, 9], GALE = [[84, 88.9], [76, 88.7], [71.5, 88.2], [64, 85], [56, 81], [52, 80.4]];
export const PLANOS = { cueva: [
  /* el alien entra a contraluz: la boca es la única claridad y él, una silueta pequeña que viene hacia ti */
  { id: 'umbral', zona: (x, y) => Math.min(y - 95.8, Math.max(elip(x, y, VES), Math.min(3 - Math.abs(x - 80), y - 95))), pos: [79.8, 89.6, 1.15], mira: [80, 104, 1.75], ancla: [80, 100], anda: .16, sigue: .45, fov: 40, luz: { base: .42, foco: 1.12, techo: .8, sol: 1.25, solC: [1, .9, .7], dir: [.06, .62, .9], amb: .62, niebla: [240, 1200] } },
  /* la sala se abre y la galería espera al fondo */
  { id: 'vestibulo', zona: (x, y) => Math.min(95.8 - y, elip(x, y, VES), x - 77), pos: [85.6, 89.2, 2.2], mira: [74, 90, .9], ancla: [80, 92], anda: .08, sigue: .75, fov: 48, luz: { base: .5, foco: 1.15, techo: .75, sol: .8, solC: [1, .92, .78], dir: [.5, .9, .4], amb: .75, niebla: [260, 1050] } },
  /* pasillo estrecho: la cámara va detrás, a ras, y las paredes se cierran */
  { id: 'galeria', zona: (x, y) => { const [d] = tramo(x, y, GALE); return Math.min(4.4 - d, 77 - x, x - 54.2); }, riel: GALE, atras: 6.2, alto: 1.5, delante: 4.5, sigue: .55, fov: 44, luz: { base: .38, foco: 1.25, techo: .9, sol: .62, solC: [.72, .86, 1], dir: [-.35, .95, .1], amb: .8, niebla: [150, 760] } },
  /* la Sala de las columnas: plano abierto, el alien pequeñito entre los gigantes */
  { id: 'columnas', zona: (x, y) => Math.min(elip(x, y, COLU), 54.6 - x, x - 46), pos: [59.2, 81.3, 2.5], mira: [45, 79.2, 1.7], ancla: [51, 80.5], anda: .06, sigue: .4, fov: 50, luz: { base: .3, foco: 1.75, techo: .85, sol: 1.35, solC: [1, .8, .54], dir: [-.75, .62, -.25], amb: .8, niebla: [300, 1080] } },
  /* al fondo de la sala: de lado, con las dos salidas a la vista */
  { id: 'fondo', zona: (x, y) => Math.min(elip(x, y, COLU), 46 - x), pos: [48.4, 78.4, 2.1], mira: [40, 80.5, 1.1], ancla: [43, 80], anda: .08, sigue: .62, fov: 54, luz: { base: .3, foco: 1.75, techo: .85, sol: 1.25, solC: [1, .82, .58], dir: [-.6, .65, -.45], amb: .8, niebla: [280, 1050] } },
  /* tomas de relevo (`de`): entran solas cuando una columna tapa al alien en la toma principal */
  { id: 'columnas-b', de: 'columnas', pos: [49.6, 80.4, 2.2], mira: [49.6, 76, 1], ancla: [49, 76], anda: .1, sigue: .85, fov: 56 },
  { id: 'columnas-c', de: 'columnas', pos: [38.4, 85.6, 2.3], mira: [48, 82, 1], ancla: [48, 82], anda: .06, sigue: .7, fov: 50 },
  { id: 'fondo-b', de: 'fondo', pos: [38, 86, 2.2], mira: [42, 78, 1], ancla: [42, 79], anda: .06, sigue: .75, fov: 54 },
  { id: 'fondo-c', de: 'fondo', pos: [42.4, 73.4, 2.2], mira: [44, 80, 1], ancla: [44, 80], anda: .06, sigue: .75, fov: 56 }
] };
for (const L of Object.values(PLANOS)) for (const q of L) if (q.de) q.luz = L.find(p => p.id === q.de).luz;
//    `de`: toma de relevo de otro plano (comparte su zona y su luz)

export function planos({ THREE, g, VM, M, YOU, hueco, piso }) {
  const P = g.P, cam = g.cam, W = VM.W, V3 = THREE.Vector3, lee = () => { try { return localStorage.getItem('polvo-planos') !== '0'; } catch (e) { return true; } };
  let on = false, quiere = lee(), pl = null, tr = 1, dur = 1, t = 0, cambio = 9, corteT = 0, corteF = null, sol = null, hemi = null, solo = [], ultLugar = '';
  const A = { p: new V3(), m: new V3(), f: 45 }, B = { p: new V3(), m: new V3(), f: 45 }, C = { p: new V3(), m: new V3(), f: 45 }, R = { p: new V3(), m: new V3() }, L0 = {}, L1 = {}, LZ = {};
  const suelo = (x, y) => piso(x, y) * U;
  const pon = (v, x, y, h) => { const [X, Z] = W(x, y); return v.set(X, suelo(x, y) + h * U, Z); };
  /* la cámara nunca se mete en la roca: si se acerca a menos de 70 cm de una pared, se aparta hacia el hueco */
  function libra(v) { for (let i = 0; i < 6; i++) { const [x, y] = VM.Mm(v.x, v.z), h = hueco(x, y); if (h < -.7) return; const e = .25, gx = hueco(x + e, y) - hueco(x - e, y), gy = hueco(x, y + e) - hueco(x, y - e), l = Math.hypot(gx, gy) || 1, d = Math.min(1.2, h + .72) * U; v.x -= gx / l * d; v.z -= gy / l * d; } }
  /* dónde tiene que estar la cámara ahora mismo en el plano q */
  const qa = new V3(); function calcula(q, o, x, y) { if (x === undefined) { [x, y] = VM.Mm(P.x, P.y); qa.set(P.x, (g.AL && g.AL.ry != null ? g.AL.ry : g.hgt(P.x, P.y)) + 27, P.y); } else pon(qa, x, y, .9);
    if (q.riel) { const [, s] = tramo(x, y, q.riel), c = enRiel(q.riel, s - q.atras), m = enRiel(q.riel, s + q.delante); pon(o.p, c[0], c[1], q.alto); pon(o.m, m[0], m[1], .8); }
    else { const dx = (x - q.ancla[0]) * q.anda, dy = (y - q.ancla[1]) * q.anda; pon(o.p, q.pos[0] + dx, q.pos[1] + dy, q.pos[2]); pon(o.m, q.mira[0] + dx, q.mira[1] + dy, q.mira[2]); }
    o.m.lerp(qa, q.sigue); /* respira un poco: nunca está muerta del todo */ o.p.y += Math.sin(t * .5) * .9; o.p.x += Math.sin(t * .37 + 1) * .7; libra(o.p); o.f = q.fov / Math.max(.86, Math.min(1.18, Math.pow((cam.z || .75) / .75, .5))); return o; }
  const luzDe = (q, o) => { const l = q.luz; o.base = l.base; o.foco = l.foco; o.techo = l.techo; o.sol = l.sol; o.amb = l.amb; o.n0 = l.niebla[0]; o.n1 = l.niebla[1]; const n = Math.hypot(...l.dir); o.dx = l.dir[0] / n; o.dy = l.dir[1] / n; o.dz = l.dir[2] / n; [o.r, o.g, o.b] = l.solC; return o; };

  /* negro breve y viñeta */
  const host = document.getElementById('game') || document.body, vi = document.createElement('div'), ne = document.createElement('div');
  vi.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .9s;background:radial-gradient(ellipse 78% 82% at 50% 52%,rgba(4,7,10,0) 52%,rgba(4,7,10,.34) 82%,rgba(4,7,10,.62) 100%)'; ne.style.cssText = 'position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;background:#05080a;transition:opacity .15s linear'; host.append(vi, ne);
  /* girar la cámara a mano no hace nada dentro de un plano: los botones se apagan */
  const giros = si => { for (const k of ['rl', 'rr']) { const b = document.getElementById(k); if (b) { b.style.opacity = si ? '' : .3; b.disabled = !si; } } };
  const corte = fn => { if (corteF) { corteF = fn; return; } corteF = fn; corteT = .17; ne.style.transition = 'opacity .15s linear'; ne.style.opacity = 1; };

  function entra(q) { on = true; pl = q; tr = 1; calcula(q, B); C.p.copy(B.p); C.m.copy(B.m); C.f = B.f; R.p.copy(B.p); R.m.copy(B.m); tapa = 0; Object.assign(LZ, luzDe(q, L1)); cambio = 0; vi.style.opacity = 1; giros(false); window.__sombraM = 460; window.__sombraNueva = 1; window.__planoRayo = rayo; for (const m of solo) m.visible = true; api.on = true; api.id = q.id; window.__plano = aplica; }
  function sale() { if (!on) return; on = false; pl = null; api.on = false; api.id = ''; vi.style.opacity = 0; giros(true); window.__plano = window.__planoRayo = window.__planoAz = null; window.__sombraM = 0; window.__sombraNueva = 1; if (sol) { if (sol[0].shadow.mapSize.x === 2048) mapa(...sol); sol = null; } for (const m of solo) m.visible = false; YOU.uCine.value.set(1, 1, 0); cam.taz = cam.az; if (pcam) { pcam.fov = 38; pcam.near = 24; pcam.far = 26000; pcam.updateProjectionMatrix(); } if (VM.ZONA && VM.ZONA.sol) dirSol(VM.ZONA.sol); }
  function pasa(q) { A.p.copy(C.p); A.m.copy(C.m); A.f = C.f; Object.assign(L0, LZ); luzDe(q, L1); pl = q; api.id = q.id; tr = 0; cambio = 0; tapa = 0; calcula(q, B); /* cuanto más gira, más despacio */ const a = Math.atan2(A.p.x - A.m.x, A.p.z - A.m.z), b = Math.atan2(B.p.x - B.m.x, B.p.z - B.m.z), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); dur = .8 + .3 * d; }
  /* ¿se ve al alien desde ahí? tres rayos por el hueco de la cueva; basta con ver dos tercios del cuerpo */
  const PADRE = (Q, q) => q.de ? Q.find(p => p.id === q.de) : q, VP = { p: new V3(), m: new V3(), f: 0 }; let vT = 0, tapa = 0;
  function ve(c, x, y) { const [a, b] = VM.Mm(c.x, c.z), L = Math.hypot(x - a, y - b) || 1, nx = -(y - b) / L * .32, ny = (x - a) / L * .32; let mal = 0; for (let s = -1; s < 2; s++) for (let d = .3; d < L - .35; d += .2) { const k = d / L; if (hueco(a + (x + nx * s - a) * k, b + (y + ny * s - b) * k) > 0) { if (++mal > 1) return false; break; } } return true; }
  const dirSol = d => { window.__solDir = d; window.__solNuevo = 1; }; const SD = [0, 1, 0];

  /* cada fotograma, antes de dibujar: qué plano toca, mandos, luz */
  let azLibre = .42, dentro = 0; function tick(dt, lugar) { t += dt; cambio += dt; if (lugar !== ultLugar) { ultLugar = lugar; if (on) { sale(); corteF = null; } if (lugar === 'valle' && dentro) cam.az = cam.taz = azLibre; cambio = 9; } if (lugar === 'valle' && !on) { azLibre = cam.taz ?? cam.az; dentro = 0; } else if (lugar !== 'valle') dentro = 1;   /* al volver al valle, la cámara está como la dejaste */
    if (corteF && (corteT -= dt) <= 0) { const f = corteF; corteF = null; f(); ne.style.transition = 'opacity .32s ease'; ne.style.opacity = 0; }
    const Q = PLANOS[lugar], libre = Q && quiere && !window.__vistaCam && !(M.VISTA && M.VISTA.modo && M.VISTA.modo !== 'normal') && !(M.CREAR && M.CREAR.on); let me = null;
    if (libre) { const [x, y] = VM.Mm(P.x, P.y); let bv = 0; for (const q of Q) { const v = (q.zona || PADRE(Q, q).zona)(x, y); if (q === pl && v > -.8) { me = q; bv = 99; break; } if (!q.de && v > bv) { bv = v; me = q; } }
      /* ¿una columna lo tapa? pasa a la toma hermana desde la que se le ve */
      if ((vT -= dt) < 0) { vT = .1; const malo = me && me === pl && tr >= 1 && !ve(calcula(pl, VP, x, y).p, x, y); tapa = malo ? tapa + .1 : 0; }
      if (tapa > .28 && me && me === pl && !corteF) { const pa = PADRE(Q, me), b = [pa, ...Q.filter(q => q.de === pa.id)].find(q => q !== pl && ve(calcula(q, VP, x, y).p, x, y)); tapa = 0; if (b) { cambio = 9; me = b; } } }
    if (!on) { if (me && !corteF && cambio > .7) { if (window.__vistaCam || tapado()) entra(me); else corte(() => entra(me)); cambio = 0; } return; }
    if (!libre) { sale(); return; } if (!me) { if (!corteF && cambio > .7) { corte(sale); cambio = 0; } } else if (me !== pl && !corteF && cambio > .45) pasa(me);
    if (!pl) return; calcula(pl, B); if (tr < 1) { tr = Math.min(1, tr + dt / dur); const k = tr * tr * tr * (tr * (tr * 6 - 15) + 10); C.p.lerpVectors(A.p, B.p, k); C.m.lerpVectors(A.m, B.m, k); C.m.lerp(qa, .7 * Math.sin(Math.PI * k)); /* mientras se desliza, no le quita el ojo */ libra(C.p); C.f = lerp(A.f, B.f, k); for (const n in L1) LZ[n] = lerp(L0[n], L1[n], k); }
    else { const k = 1 - Math.exp(-dt * 5); C.p.lerp(B.p, k); C.m.lerp(B.m, k); C.f += (B.f - C.f) * k; Object.assign(LZ, L1); }
    const kr = 1 - Math.exp(-dt * 14); R.p.lerp(C.p, kr); R.m.lerp(C.m, kr); const az = Math.atan2(C.p.x - C.m.x, C.p.z - C.m.z); cam.az = cam.taz = cam.az + Math.atan2(Math.sin(az - cam.az), Math.cos(az - cam.az)); window.__planoAz = Math.atan2(B.p.x - B.m.x, B.p.z - B.m.z); window.__planoId = pl.id;
    YOU.uCine.value.set(LZ.base, LZ.foco, LZ.techo); SD[0] = LZ.dx; SD[1] = LZ.dy; SD[2] = LZ.dz; if (tr < 1 || cambio < .1 || !SD.ya) { SD.ya = 1; dirSol(SD); } }
  function tapado() { const v = document.getElementById('velolugar'); return M.LUG && M.LUG.viaje || v && +getComputedStyle(v).opacity > .6; }
  /* la luz del alien y de lo que crece: después de la del lugar */
  function luz(h, s) { if (!on || !pl) return; if (h) h.intensity *= LZ.amb; if (s) { s.color.setRGB(LZ.r, LZ.g, LZ.b); s.intensity = LZ.sol; const m = s.shadow.mapSize.x; if (m > 2048 && !sol) { sol = [s, m]; mapa(s, 2048); } } }
  /* el plano abarca poco: con un mapa de sombras de la mitad se ven igual de finas y cuestan la cuarta parte */
  function mapa(s, m) { s.shadow.mapSize.set(m, m); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } window.__sombraNueva = 1; }
  /* coloca la cámara (lo llama valle-camara.js al final de la suya) */
  let pcam = null; function aplica(pc) { if (!on || !pl) return; pcam = pc; pc.position.copy(R.p); pc.near = 8; pc.far = LZ.n1 + 260; pc.fov = C.f; pc.lookAt(R.m); pc.updateProjectionMatrix(); pc.updateMatrixWorld(); pc.userData.d = C.p.distanceTo(C.m); pc.userData.ax = C.m.x; pc.userData.az = C.m.z; pc.userData.ay = C.m.y; }
  /* toque en la pantalla: el rayo se para en la pared que se ve, no pasa por encima a la sala de al lado */
  function rayo(o, d) { let ux = P.x, uz = P.y, algo = 0; for (let a = 10; a < 2600; a += 9) { const X = o.x + d.x * a, Z = o.z + d.z * a, Y = o.y + d.y * a, [x, y] = VM.Mm(X, Z), h = hueco(x, y); if (h > -.45) { if (algo) break; continue; } algo = 1; ux = X; uz = Z; if (Y < g.hgt(X, Z)) break; } return [ux, uz]; }
  /* delante de cada cámara no crecen estalagmitas ni rocas: el sitio de la cámara, su riel y la línea hasta el alien */
  const despejado = (lugar, x, y) => PLANOS[lugar].some(q => q.riel ? tramo(x, y, q.riel)[0] < 1.05 : Math.hypot(x - q.pos[0], y - q.pos[1]) < 2.2 || tramo(x, y, [q.pos, q.ancla])[0] < .95);
  const api = { despejado, on: false, id: '', tick, luz, fog(f) { f.near = LZ.n0; f.far = LZ.n1; }, solo: m => { m.visible = false; solo.push(m); return m; }, get activo() { return quiere; }, activa(v) { quiere = v; try { v ? localStorage.removeItem('polvo-planos') : localStorage.setItem('polvo-planos', '0'); } catch (e) {} }, PLANOS, C, calcula, luzDe, prueba: (q, x, y) => calcula(q, { p: new V3(), m: new V3(), f: 0 }, x, y) };
  return api;
}
