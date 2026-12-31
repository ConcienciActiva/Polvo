// ============================================================
//  VISTAS DEL VALLE: un botón 👁 en la barra de abajo que pasa por tres vistas
//   · normal     — la cámara de siempre (valle-camara.js sube sola si los árboles tapan al alien)
//   · observar   — con el alien quieto: la cámara baja (18°), se acerca un poco y gira despacio alrededor. En cuanto el alien
//                  echa a andar, vuelve sola a la normal (como el modo foto tranquilo de A Short Hike / Alba)
//   · 1ª persona — los ojos del alien: cámara en perspectiva a la altura de su cabeza; se mira arrastrando en la mitad derecha
//                  de la pantalla (la izquierda sigue siendo el joystick) o con el ratón; se anda con el joystick o las flechas
//  index.html: render() usa window.__vistaCam si existe (y entonces no pinta la silueta del alien).
// ============================================================
export function vista({ THREE, g, VM, VCAM }) {
  const P = g.P, cam = g.cam, U = 30;
  const pc = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 2, 26000);
  let elMin = .31, BB = null, modo = 'normal', yaw = 0, pitch = -.08, orb = 0, orbPause = 0, el0 = null, tz0 = null, elO = .31, oT = 0, orbS = 1;
  /* mismos 5 balcones que valle-juego.js (BALC: [bx, by, r, lx, ly] en metros): en Observar el ángulo inicial encuadra la vista */
  /* (ESTUDIO-13) [bx, by, r, lx, ly, elevación, zoom, adelanto de la mira en m]: plano abierto y bajo, el alien en el tercio de abajo y el resto de la pantalla para el paisaje */
  const BALC = [[26.5, 47.5, 4, 85, 62, .28, .58, 14], [36.5, 73.5, 4, 58, 70, .34, .45, 9], [57.5, 99.5, 4, 57, 105, .34, .68, 8], [66, 39, 4, 70, 25, .26, .58, 12], [134.5, 51.5, 4.6, 102, 72, .28, .52, 22]];
  function balcAz() { BB = null; for (const B of BALC) { const [bx, by, r, lx, ly] = B, [X, Z] = VM.W(bx, by);
      if (Math.hypot(X - P.x, Z - P.y) < (r + 1.5) * U) { const [LX, LZ] = VM.W(lx, ly); BB = B; return Math.atan2(P.x - LX, P.y - LZ); } } return null; }
  /* botón */
  const bar = document.getElementById('rotb'), b = document.createElement('button');
  b.id = 'vistab'; b.setAttribute('aria-label', 'Cambiar vista'); b.title = 'Vista: normal · observar · primera persona'; b.textContent = '👁';
  if (bar) bar.insertBefore(b, document.getElementById('bagb') || null);
  const aviso = document.createElement('div'); aviso.id = 'avisov'; aviso.style.cssText = 'position:absolute;left:50%;top:.85em;z-index:42;transform:translateX(-50%);padding:.45em 1.05em;border-radius:999px;background:rgba(24,30,24,.78);color:#fff7ea;border:1.5px solid rgba(255,247,234,.24);box-shadow:0 2px 10px rgba(0,0,0,.25);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font:600 .95em Fredoka,system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .4s;white-space:nowrap;max-width:86%;overflow:hidden;text-overflow:ellipsis';
  (document.getElementById('game') || document.body).appendChild(aviso); let avT = 0;
  const decir = t => { aviso.textContent = t; aviso.style.opacity = 1; avT = 2.2; };
  const facing = () => Math.atan2(-Math.sin(P.yaw), Math.cos(P.yaw));   /* rumbo del alien como ángulo de (dx, dz) */
  function poner(m) {
    if (modo === 'primera') { window.__vistaCam = null; g.AL.root.visible = true; }
    if (modo === 'observar' && el0 !== null) { cam.el = el0 === 'u' ? undefined : el0; cam.tz = tz0; window.__camLead = null; BB = null; }
    modo = m; el0 = null;
    if (m === 'observar') { el0 = cam.el === undefined ? 'u' : cam.el; tz0 = cam.tz; orb = 0; orbPause = 0; elO = .31; elMin = .31;
      let ba = balcAz(); if (ba !== null && VCAM) {   /* el ángulo más cercano al de la vista en el que nada (el propio árbol del balcón, una pared) se ponga entre la cámara y el alien */
        const ay = g.hgt(P.x, P.y) + 28, az0 = cam.az, el = .5; let best = ba;
        for (const o of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1, 1.3, -1.3, 1.6, -1.6, 2, -2]) { cam.az = ba + o; const dx = Math.sin(cam.az), dz = Math.cos(cam.az), tronco = VCAM.TALL.some(q => { if (q.palm) return false; const vx = q.X - P.x, vz = q.Z - P.y, a = vx * dx + vz * dz; const h = ay + Math.max(0, a) * Math.tan(.62); return a > -20 && a < 900 && h < q.top * .55 + q.Y * .45 && Math.abs(vx * dz - vz * dx) < q.r * .15 + 12; });   /* troncos gruesos (la ceiba con sus raíces de tabla) */
          if (!tronco && (!BB || VCAM.solido(BB[5], P.x, P.y, ay) !== 2)) {   /* las copas y las paredes ya se abren alrededor del alien; un tronco grueso pegado, no */ best = ba + o; break; } }
        cam.az = best; let eb = BB[5]; while (eb < 1 && VCAM.solido(eb, P.x, P.y, ay) === 2) eb += .05;   /* si el relieve de detrás (la cumbre del mogote) corta la línea, sube lo justo */
        cam.az = az0; ba = best; elO = elMin = eb;
        const [LX, LZ] = VM.W(BB[3], BB[4]), dl = Math.hypot(LX - P.x, LZ - P.y) || 1; const fk = Math.min(BB[7], 9) * U * Math.max(.3, 1 - (eb - BB[5]) * 2); window.__camLead = [(LX - P.x) / dl * fk, (LZ - P.y) / dl * fk]; }   /* si tuvo que subir, adelanta menos */   /* la mira se adelanta hacia la vista: el alien abajo, el valle arriba */
      if (ba !== null) { let d = ba - cam.az; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.taz = cam.az + d; orbPause = 2.5; }
      else { cam.taz = cam.az; orbS = 1; if (VCAM) {   /* bajo un árbol: el giro y la altura más despejados, para no quedarse mirando hojas */
        const ay = g.hgt(P.x, P.y) + 28; let mej = 1e9, bz = cam.az, be = .31; for (let i = 0; i < 24; i++) for (const e of [.31, .22, .45, .62, .85]) { const o = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .262, c = VCAM.velo(e, cam.az + o, P.x, P.y, ay) + Math.abs(o) * .05 + Math.abs(e - .31) * .2; if (c < mej) { mej = c; bz = cam.az + o; be = e; } }
        cam.taz = bz; elO = elMin = be; } }
      decir('👁 Observar — arrastra para girar, anda para salir'); }
    if (m === 'primera') { yaw = facing(); pitch = -.08; window.__vistaCam = pc; g.AL.root.visible = false; decir('👀 Primera persona — arrastra a la derecha para mirar'); }
    if (m === 'normal') decir('Vista normal');
    b.classList.toggle('on', m !== 'normal'); }
  b.addEventListener('click', e => { e.stopPropagation(); poner(modo === 'normal' ? 'observar' : modo === 'observar' ? 'primera' : 'normal'); });
  /* mirar en primera persona (mitad derecha o ratón) y girar en observar (1 dedo o ratón; pausa la órbita 3 s tras soltar) */
  let drag = null; const cv = g.renderer.domElement;
  cv.addEventListener('pointerdown', e => {
    if (modo === 'primera' && (e.clientX > innerWidth * .5 || e.pointerType === 'mouse')) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 'p' };
    else if (modo === 'observar') { e.stopImmediatePropagation(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 'o' }; orbPause = 3; } }, true);
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.m === 'p') { yaw -= dx * .005; pitch = Math.max(-1.1, Math.min(.9, pitch - dy * .004)); }
    else if (drag.m === 'o' && modo === 'observar') { cam.taz = (cam.taz ?? cam.az) - dx * .006; elO = Math.max(.22, Math.min(1.05, elO + dy * .003)); orbPause = 3; } });
  const endDrag = e => { if (drag && e.pointerId === drag.id) { if (drag.m === 'o') orbPause = 3; drag = null; } };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  addEventListener('resize', () => { pc.aspect = innerWidth / innerHeight; pc.updateProjectionMatrix(); });
  addEventListener('keydown', e => { if (e.key === 'v' || e.key === 'V') b.click(); });
  /* tres alturas de cámara con los botones − y + (la rueda y el pellizco siguen siendo continuos entre la primera y la última):
     lejana = lo más lejos que deja el valle (ver por dónde ir) · normal = explorar · cercana = investigar de cerca */
  const PARADAS = [['Vista lejana', () => (window.__zoomLim || [.45])[0]], ['Vista normal', () => .75], ['Vista cercana — investigar', () => 1.35]];
  function parada(dir) { const z = cam.tz; let i;
    if (dir > 0) { i = PARADAS.findIndex(p => p[1]() > z * 1.04); if (i < 0) i = PARADAS.length - 1; }
    else { i = -1; PARADAS.forEach((p, k) => { if (p[1]() < z / 1.04) i = k; }); if (i < 0) i = 0; }
    cam.tz = PARADAS[i][1](); decir(PARADAS[i][0]); }
  for (const [id, dir] of [['zi', 1], ['zo', -1]]) { const el = document.getElementById(id); if (el) el.addEventListener('click', e => { if (modo !== 'normal') return; e.stopImmediatePropagation(); parada(dir); }, true); }
  const _oj = Number(new URLSearchParams(location.search).get('ojos'));
  let headY = _oj > 10 && _oj < 120 ? _oj : 36;   /* ojos a la altura real del alien: pequeño entre las plantas (decisión de Conciencia) */
  function tick(dt) {
    if (avT > 0 && (avT -= dt) <= 0) aviso.style.opacity = 0;
    if (modo === 'observar') {
      if (P.speed > 8 || P.joy) { poner('normal'); return; }
      orb += dt; const k = Math.min(1, orb / 1.6), s = k * k * (3 - 2 * k);
      /* baja hasta ~18°, pero solo lo que dejen los árboles: busca la elevación más baja sin nada delante (sensor de valle-camara.js) */
      if (VCAM && !BB && !drag && orbPause <= 0 && (oT -= dt) < 0) { oT = .5; const ay = g.hgt(P.x, P.y) + 28; let e = elMin; while (e < 1.05 && VCAM.velo(e, cam.az, P.x, P.y, ay) > .15) e += .06;
        if (e < 1.05) elO += (e - elO) * .5; if (VCAM.velo(Math.min(e, elO), cam.az + orbS * .16, P.x, P.y, ay) > .5 && VCAM.velo(elO, cam.az - orbS * .16, P.x, P.y, ay) < .5) orbS = -orbS; }   /* si por ese lado viene una copa, da la vuelta */
      cam.el = (el0 === 'u' ? Math.atan(1 / Math.SQRT2) : el0) * (1 - s) + elO * s;
      cam.tz = tz0 + ((BB ? BB[6] : Math.min(1.65, tz0 * 1.3)) - tz0) * s;   /* en un balcón el plano se abre */
      if (orbPause > 0) orbPause -= dt;
      else if (!drag) cam.taz = (cam.taz ?? cam.az) + dt * .07 * orbS;
      cam.az += ((cam.taz ?? cam.az) - cam.az) * Math.min(1, dt * (drag ? 12 : 4));
      return; }
    if (modo !== 'primera') return;
    /* andando, la vista se va alineando sola con el rumbo; quieto, manda lo que mires */
    if (P.speed > 12 && !drag) { let d = facing() - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 1.6); }
    const dx = Math.sin(yaw), dz = Math.cos(yaw), gy = g.hgt(P.x, P.y), bob = Math.sin((P.ph || 0) * 2) * Math.min(1, P.speed / 60) * 1.6;
    pc.position.set(P.x + dx * 6, gy + headY + bob, P.y + dz * 6);
    pc.lookAt(pc.position.x + dx * Math.cos(pitch) * 100, pc.position.y + Math.sin(pitch) * 100, pc.position.z + dz * Math.cos(pitch) * 100);
    /* el joystick y las flechas empujan hacia donde se mira */
    cam.az = cam.taz = Math.atan2(-dx, -dz); }
  return { tick, poner, parada, decir, get modo() { return modo; }, get activa() { return modo !== 'normal'; } };
}
