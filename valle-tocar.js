// ============================================================
//  TOCAR LAS PLANTAS (Conciencia, 2026-12-31): un solo botón que cambia según lo que haya delante (también clic o Espacio).
//    bambú      → golpea una caña y suena; cada toque sigue la melodía y, al parar, la mata contesta
//    flores     → se agacha, huele, sopla el polen y acuden mariposas (a veces estornuda)
//    bromelia   → mete el dedo en su charquita y bebe
//  La mano va al punto exacto (P.flw, index.html: «flor») y la planta se mueve sola con J.toca (valle-flora.js).
//  Nada pasa solo: todo lo pide quien juega, y al moverse se corta al instante.
// ============================================================
const NOTA = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3], FRASE = [0, 2, 4, 5, 4, 2, 3, 1, 2, 4, 7, 5, 4, 3, 2, 0];
const COSA = {
  bambu: { ic: '🎋', al: 'Tocar', cerca: 38, pie: s => 22 * s.k + 15, alto: 120, ancho: 24 },
  brom: { ic: '💧', al: 'Beber', cerca: 42, pie: s => 10 + 6 * s.k, alto: 12, ancho: 17 },
  mari: { ic: '🌼', al: 'Oler', cerca: 34, pie: s => 13 + 5 * s.k, alto: 46, ancho: 12 },
  flor: { ic: '🌼', al: 'Oler', cerca: 30, pie: s => 11 + 4 * s.k, alto: 20, ancho: 6 }
};
export function tocar({ THREE, g, VM, VIDA, GES, M }) {
  const P = g.P, AL = g.AL, J = VIDA.J, V = () => new THREE.Vector3(), R = (a, b) => a + Math.random() * (b - a), sua = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, az = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  let suelta = 0, SP = {}, cerca = null, pend = null, cur = null, T = 0, t = 0, ult = 0; const QA = { n: 0 };
  const cv = g.renderer.domElement, b = document.getElementById('actb'), raton = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------- gotas y polen: un solo dibujo · ondas en la charquita ---------- */
  const N = 64, im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), N), A = [], O = new THREE.Object3D(), cc = new THREE.Color(); im.frustumCulled = false; im.userData.keep = 1; im.visible = false; g.scene.add(im);
  for (let i = 0; i < N; i++) { A.push({ v: 0 }); im.setColorAt(i, cc.setHex(0xffffff)); } let ia = 0;
  const bolita = (x, y, z, vx, vy, vz, r, col, vida, polen) => { const i = ia++ % N; Object.assign(A[i], { v: 1, t: 0, x, y, z, vx, vy, vz, r, vida, polen, f: R(0, 6.3) }); im.setColorAt(i, cc.setHex(col)); im.instanceColor.needsUpdate = true; };
  const ON = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xeefaf8, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.userData.keep = 1; g.scene.add(m); return { m, t: 9, r: 1 }; }); let io = 0;
  const onda = (x, y, z, r) => { const q = ON[io++ % 4]; q.t = 0; q.r = r; q.m.position.set(x, y, z); };
  function pinta(dt) { let n = 0; for (let i = 0; i < N; i++) { const a = A[i]; if (a.v) { a.t += dt; n++; if (a.polen) { const e = Math.min(1, dt * 1.6); a.vx += (9 + Math.sin(a.t * 2 + a.f) * 7 - a.vx) * e; a.vz += (4 + Math.cos(a.t * 1.7 + a.f) * 7 - a.vz) * e; a.vy += (3 + Math.sin(a.t * 2.6 + a.f) * 4 - a.vy) * e; } else a.vy -= 190 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; if (a.t > a.vida) a.v = 0; }
      O.position.set(a.x || 0, a.y || 0, a.z || 0); O.scale.setScalar(a.v ? a.r * Math.min(1, a.t * 9) * Math.min(1, (a.vida - a.t) * 3) : 0); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }
    if (n || im.visible) im.instanceMatrix.needsUpdate = true; im.visible = n > 0;
    for (const q of ON) { q.t += dt; const u = q.t / .95; q.m.visible = u < 1; if (u < 1) { q.m.scale.setScalar(q.r * (.15 + .85 * Math.sqrt(u))); q.m.material.opacity = .8 * (1 - u) * (1 - u); } } }

  /* ---------- sonidos (con el botón de sonido del juego) ---------- */
  const cana = (f, v = 1, d = 0) => { g.tone(d, 1.3, f, f * .997, 'sine', .07 * v); g.tone(d, .5, f * 2.76, f * 2.74, 'sine', .018 * v); g.tone(d, .06, f * 1.5, f * .8, 'triangle', .05 * v); g.ruido(d, .05, 'bandpass', 1700, 2, .05 * v); };
  const gota = (v = 1) => { const f = R(850, 1150); g.tone(0, .09, f, f * 1.8, 'sine', .05 * v); g.tone(.05, .07, f * 1.3, f * 2.1, 'sine', .025 * v); };

  /* ---------- dónde está cada parte que se toca ---------- */
  const mundo = (s, x, y, z, e = 1) => { const k = s.k * e, c = Math.cos(s.ry), n = Math.sin(s.ry); return [s.X + (x * c + z * n) * k, s.Y + y * k, s.Z + (-x * n + z * c) * k]; };
  /* las cañas a mano, de izquierda a derecha según mira el alien. Mismas cuentas que PL.bambu */
  function canas(s) { const L = [], e = J.escala('bambu'), y = 30 / (s.k * e); for (let i = 0; i < 15; i++) { const a = i * 2.39996 + .3, k = az(i + 1), le = (.25 + .8 * i / 14) * (.8 + .4 * k), r = 3 + 15 * Math.sqrt(i / 15), q = .06 + le * .254, x = Math.cos(a) * (r + Math.tan(q) * y), z = Math.sin(a) * (r + Math.tan(q) * y), w = mundo(s, x, y, z, e), dx = w[0] - P.x, dz = w[2] - P.y; L.push({ w, b: [Math.cos(a) * r, Math.sin(a) * r], d: Math.hypot(dx, dz), l: Math.atan2(dx * Math.cos(P.yaw) + dz * Math.sin(P.yaw), -dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) }); }
    return L.sort((p, q) => p.d - q.d).slice(0, 5).sort((p, q) => q.l - p.l); }
  const boca = () => { const fx = -Math.sin(P.yaw), fz = Math.cos(P.yaw), v = AL.UB.localToWorld(V().set(0, 62, 13)); return [v.x + fx * 1.5, v.y, v.z + fz * 1.5]; };
  const mueve = (s, amp, c = null, dir = null) => J.toca(s.X, s.Z, dir ? dir[0] : s.X - P.x, dir ? dir[1] : s.Z - P.y, amp, c);
  const lado = w => { const dx = w[0] - P.x, dz = w[2] - P.y; AL.flSide = dx * Math.cos(P.yaw) + dz * Math.sin(P.yaw) > 0 ? 0 : 1; };   /* la mano de ese lado */
  const flw = w => { P.flw = [w[0], w[2], w[1]]; };

  /* ---------- lo que pasa al tocar ---------- */
  const HAZ = {
    bambu: { d: 1.7, flK: .12, ini(c) { c.C = canas(c.s); c.n = 0; c.L = []; c.de = null; c.q = 1; c.tn = 0; c.calla = 0; lado(c.C[2].w); flw(c.C[2].w); },
      otra(c) { c.q = Math.min(2, c.q + 1); },
      paso(c, dt) { const C = c.C;
        if (!c.a && c.q) { c.q--; const p = FRASE[c.n % FRASE.length]; c.n++; const j = Math.min(C.length - 1, Math.floor(p / 8 * C.length)); c.a = { p, j, t: 0, T: c.de == null ? .3 : .16 }; c.calla = 0; }
        if (c.a) { c.a.t += dt; const u = Math.min(1, c.a.t / c.a.T), e = sua(u), w1 = C[c.a.j].w, w0 = c.de == null ? w1 : C[c.de].w, at = Math.sin(u * Math.PI * .94 + .06) * (c.de == null ? 9 : 7), fx = Math.sin(P.yaw), fz = -Math.cos(P.yaw); flw([w0[0] + (w1[0] - w0[0]) * e + fx * at, w0[1] + (w1[1] - w0[1]) * e + at * .3, w0[2] + (w1[2] - w0[2]) * e + fz * at]);
          if (u >= 1) { const f = NOTA[c.a.p]; cana(f); mueve(c.s, .85, C[c.a.j].b); c.L.push(c.a.p); c.de = c.a.j; c.a = null; P.bv = (P.bv || 0) - 7; QA.n++; } }
        else if (c.de != null) { c.calla += dt; const w = C[c.de].w, r = Math.min(1, c.calla * 6) * 4; flw([w[0] + Math.sin(P.yaw) * r, w[1] + r * .2, w[2] - Math.cos(P.yaw) * r]); }
        if (c.calla < .55) c.act.t = Math.min(c.act.t, 1.1); },   /* la mano no se retira mientras siga la melodía */
      fin(c) { if (c.L.length < 3) return; const L = c.L.slice(-5), s = c.s, C = c.C; eco = { s, C, L, t: -.35, i: 0 }; } },
    flor: { d: 4.2, flK: 1, ini(c) { c.h = c.s.key === 'mari' ? mundo(c.s, -2, 46, 0) : mundo(c.s, Math.cos(0) * (2.2 + 2.2 * az(0)), 19, 0); P.flK = c.s.key === 'mari' ? .3 : 1; lado(c.h); flw(c.h); },
      en: [[.75, c => { g.ruido(0, .75, 'bandpass', 950, .8, .028); mueve(c.s, .3); }], [1.15, c => { atrae(c.h); }], [1.75, c => { g.ruido(0, .4, 'bandpass', 2100, .7, .03); mueve(c.s, .95); const fx = -Math.sin(P.yaw), fz = Math.cos(P.yaw); for (let i = 0; i < 16; i++) bolita(c.h[0] + R(-2, 2), c.h[1] + R(0, 3), c.h[2] + R(-2, 2), fx * R(14, 46) + R(-12, 12), R(6, 22), fz * R(14, 46) + R(-12, 12), R(.35, .75), i % 3 ? 0xffe27a : 0xfff6cf, R(2.2, 4.2), 1); if (GES) for (let i = 0; i < 3; i++) GES.suelta(c.h[0], c.h[1] + 2, c.h[2], [0xf6d25c, 0xf4efe2, 0xeec0d2][i], 1.7, fx * 26 + R(-10, 10), R(14, 26), fz * 26 + R(-10, 10)); }], [2.3, () => { for (const [d, f] of [[0, 660], [.09, 830], [.18, 990]]) g.tone(d, .22, f, f * 1.01, 'sine', .022); }]],
      fin(c, bien) { olidas++; if (bien && olidas % 4 === 3) P.act = { k: 'sneeze', t: 0, d: 1.7 }; } },
    brom: { d: 4.4, flK: 1, ini(c) { c.h = mundo(c.s, 0, 8.6, 0, J.escala('brom')); c.r = 5.4 * c.s.k * J.escala('brom'); lado(c.h); flw(c.h); P.flK = 1.15; },
      en: [[.95, c => { gota(); onda(c.h[0], c.h[1], c.h[2], c.r); mueve(c.s, .25); }], [1.75, c => { gota(.8); onda(c.h[0], c.h[1], c.h[2], c.r); for (let i = 0; i < 5; i++) bolita(c.h[0], c.h[1], c.h[2], R(-16, 16), R(24, 46), R(-16, 16), R(.4, .7), 0xbfe9f4, .55); }], [2.75, c => { g.tone(0, .15, 180, 330, 'sine', .07); g.tone(.17, .12, 160, 290, 'sine', .05); }],
        [3.1, c => { g.antennaKick(); P.bv = (P.bv || 0) + 12; for (const [d, f] of [[0, 587], [.1, 784]]) g.tone(d, .2, f, f * 1.01, 'sine', .025); const q = boca(); for (let i = 0; i < 4; i++) bolita(q[0], q[1] - 3, q[2], R(-8, 8), R(2, 10), R(-8, 8), R(.3, .55), 0xbfe9f4, .6); }]],
      paso(c) { const t = c.act.t, e = sua((t - 1.95) / .6) * (1 - sua((t - 3.2) / .5)); if (e > 0) { const q = boca(); flw([c.h[0] + (q[0] - c.h[0]) * e, c.h[1] + (q[1] - c.h[1]) * e, c.h[2] + (q[2] - c.h[2]) * e]); } else flw(t < 1.3 ? c.h : [c.h[0], c.h[1] - .8, c.h[2]]); P.flK = 1.15 - .95 * sua((t - 1.95) / .6); } }
  }; HAZ.mari = HAZ.flor; let olidas = 0, eco = null;
  /* la mata contesta: repite lo último que tocaste, más flojito, y suelta hojas */
  function contesta(dt) { if (!eco) return; eco.t += dt; if (eco.t < eco.i * .3) return; const p = eco.L[eco.i], C = eco.C; cana(NOTA[p], .45); mueve(eco.s, .45, C[Math.min(C.length - 1, Math.floor(p / 8 * C.length))].b); eco.i++;
    if (eco.i >= eco.L.length) { if (GES) GES.deCopa(eco.s, 6); mueve(eco.s, .5); if (!P.act && P.speed < 3) { g.antennaKick(); P.bv = (P.bv || 0) + 14; } eco = null; } }
  /* dos o tres mariposas vienen a la flor (valle-bichos.js) */
  const atrae = h => { const B = VIDA.BUGS; if (B && B.atrae && (!M.LUG || M.LUG.id === 'valle')) QA.mari = B.atrae(h[0], h[2], h[1] - g.hgt(h[0], h[2]) + 1.5); };

  /* ---------- ir y empezar ---------- */
  const libre = () => !P.clm && !P.fall && !P.slip && !P.carry && !P.sleep && !(M.CREAR && M.CREAR.on) && !(M.VISTA && M.VISTA.activa) && !(M.LUG && M.LUG.viaje) && !g.busy();
  const dist = s => Math.hypot(s.X - P.x, s.Z - P.y), vivo = s => s && !s.q;
  /* un sitio firme junto a la planta, lo más cerca posible de donde está el alien */
  function sitio(s) { if (s.key !== 'bambu' && Math.abs(s.Y - g.hgt(s.X, s.Z)) > 7) return null;   /* medio hundida en la roca */ const r = COSA[s.key].pie(s); let a0 = Math.atan2(P.y - s.Z, P.x - s.X);
    if (s.key === 'bambu') { const c = (window.__vistaCam || window.__fondoCam || g.camera).position, ac = Math.atan2(c.z - s.Z, c.x - s.X), d = Math.atan2(Math.sin(a0 - ac), Math.cos(a0 - ac)); if (Math.abs(d) > 1.45) a0 = ac + Math.sign(d) * 1.15; }   /* detrás de la mata no se le vería: se pone de este lado */
     for (let i = 0; i < 17; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .39, x = s.X + Math.cos(a) * r, z = s.Z + Math.sin(a) * r; if (VM.blocked(x, z) || Math.abs(g.hgt(x, z) - g.hgt(s.X, s.Z)) > 13) continue; const [cx, cz] = g.collide(x, z); if (Math.hypot(cx - x, cz - z) > 4) continue; return [cx, cz]; } return null; }
  function empieza(s) { pend = null; if (!libre() || !vivo(s)) return; const H = HAZ[s.key]; P.sit = 0; P.tx = P.x; P.ty = P.y; P.path = null; P.then = null; P.tyaw = P.yaw = Math.atan2(-(s.X - P.x), s.Z - P.y); P.look = null; P.glance = null; P.flK = H.flK; const act = { k: 'flor', t: 0, d: H.d }; P.act = act; P.idle = 0; P.actCd = Math.max(P.actCd || 0, 9); cur = { s, H, act, i: 0, yaw: P.yaw }; H.ini(cur); zoom(1); }
  /* la cámara se acerca un poco para ver el gesto y vuelve a donde estaba (si nadie la ha tocado) */
  let z0 = null, ZA = 1.6; function zoom(on) { const c = g.cam; if (on) { if (z0 == null) { const q = (window.__vistaCam || window.__fondoCam || g.camera).position, dx = q.x - P.x, dz = q.z - P.y; ZA = ['bosque', 'roto', 'yag', 'odre', 'real', 'cand', 'ceiba'].some(k => (SP[k] || []).some(s => { const x = s.X - P.x, z = s.Z - P.y; return !s.q && Math.hypot(x, z) < 210 && x * dx + z * dz > 0; })) ? 1.25 : 1.6; }   /* con árboles de por medio se acerca menos: si no, se mete entre las ramas */
     if (z0 == null && c.tz < ZA - .1) { z0 = c.tz; c.tz = ZA; } } else if (z0 != null) { if (Math.abs(c.tz - ZA) < .01) c.tz = z0; z0 = null; } }
  function pide(s, lejos) { if (!vivo(s) || !libre()) return false; if (cur && cur.s === s && P.act === cur.act) { if (cur.H.otra) cur.H.otra(cur); return true; }
    const q = sitio(s); if (!q) return false; const d = Math.hypot(q[0] - P.x, q[1] - P.y), cara = Math.atan2(-(s.X - q[0]), s.Z - q[1]); if (d < 2.5) { empieza(s); return true; }
    P.sit = 0; P.act = null; pend = { s, q, t: 0 }; if (!g.go(q[0], q[1], null, cara)) { pend = null; return false; } if (lejos) mueve(s, .3); return true; }

  /* ---------- con el ratón o el dedo ---------- */
  const q1 = V(), q2 = V();
  function planta(e) { const r = cv.getBoundingClientRect(), cam = window.__vistaCam || window.__fondoCam || g.camera, mx = e.clientX - r.left, my = e.clientY - r.top, tol = e.pointerType === 'touch' ? 9 : 3; let m = null, md = 1e9; cam.updateMatrixWorld();
    for (const k in COSA) for (const s of SP[k] || []) { if (s.q || s.no || dist(s) > 1100) continue; const c = COSA[k]; q1.set(s.X, s.Y + (k === 'flor' ? 8 : 2), s.Z); q2.set(s.X, s.Y + c.alto * s.k, s.Z); const D = cam.position.distanceTo(q1); q1.project(cam); if (q1.z > 1 || Math.abs(q1.x) > 1.1 || Math.abs(q1.y) > 1.3) continue; q2.project(cam);
        const ax = (q1.x + 1) / 2 * r.width, ay = (1 - q1.y) / 2 * r.height, bx = (q2.x + 1) / 2 * r.width, by = (1 - q2.y) / 2 * r.height, L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((mx - ax) * (bx - ax) + (my - ay) * (by - ay)) / L)), px = Math.sqrt(L) / (c.alto * s.k); if (Math.hypot(ax + (bx - ax) * u - mx, ay + (by - ay) * u - my) < c.ancho * s.k * Math.min(px * 1.2, 4) * .8 + tol && D < md) { md = D; m = s; } }
    if (!m) return null; const gr = g.groundAtH(e); if (gr && cam.isPerspectiveCamera) { const X = gr.x, Z = gr.z ?? gr.y; if (Number.isFinite(X + Z) && Math.hypot(X - cam.position.x, g.hgt(X, Z) - cam.position.y, Z - cam.position.z) < md - 90) return null; } return m; }
  const antes = window.__toque; window.__toque = e => { pend = null; if (antes && antes(e)) return true; if (!libre()) return false; const s = planta(e); return !!s && pide(s, true); };
  if (raton) { let ho = 0; cv.addEventListener('pointermove', e => { const n = performance.now(); if (e.buttons || n - ho < 90) return; ho = n; cv.style.cursor = libre() && planta(e) ? 'pointer' : ''; }); }
  /* Espacio y el botón. (La E gira la cámara: se deja tranquila) */
  addEventListener('keydown', e => { if (e.key !== ' ' || e.repeat || !cerca || !libre() || document.body.querySelector('#title') || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (pide(cerca)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  if (b) { b.addEventListener('click', () => { if (cerca) pide(cerca); }); b.addEventListener('keydown', e => e.key === ' ' && e.preventDefault()); }
  let ve = ''; function boton() { if (!b) return; const k = cerca && !document.body.querySelector('#title') ? cerca.key : ''; if (k === ve) return; ve = k; if (k) { const c = COSA[k]; b.querySelector('.ai').textContent = c.ic; b.querySelector('.al').textContent = c.al; b.setAttribute('aria-label', c.al); b.title = raton ? c.al + ' (Espacio)' : ''; b.classList.add('on'); } else { b.classList.remove('on'); b.blur(); } }

  function lugar(S) { SP = S; for (const s of S.brom || []) s.no = Math.abs(s.Y - (S === VIDA.SPOTS ? VM.h(s.X, s.Z) : s.Y)) > 7; cerca = pend = cur = eco = null; boton(); /* y cuando el alien se entretiene solo, que huela flores de verdad (index.html FLW) */ g.FLW.length = 0; for (const s of S.flor || []) { const w = mundo(s, 2.2 + 2.2 * az(0), 19, 0); g.FLW.push([w[0], w[2], w[1]]); } }
  function tick(dt) { t += dt; pinta(dt); contesta(dt);
    if (cur) { if (P.act !== cur.act) { const c = cur, bien = c.act.t >= c.act.d; cur = null; if (c.H.fin) c.H.fin(c, bien); if (!P.act) P.flK = null; }
      else { const c = cur, H = c.H; P.yaw = P.tyaw = c.yaw; P.look = null; P.glance = null; suelta = .9; if (H.paso) H.paso(c, dt); while (H.en && c.i < H.en.length && c.act.t >= H.en[c.i][0]) H.en[c.i++][1](c); } }
    if (!cur && z0 != null && !eco && (suelta -= dt) < 0) zoom(0);
    if (pend) { if ((P.sitK || 0) < .05) pend.t += dt;   /* primero se levanta */ const d = Math.hypot(pend.q[0] - P.x, pend.q[1] - P.y); const fin = P.path ? P.path.pts.at(-1) : [P.tx, P.ty], roto = P.act || Math.hypot(fin[0] - pend.q[0], fin[1] - pend.q[1]) > 12, quieto = pend.t > .5 && P.speed < 2 && !P.path;
      if (P.joy || P.act && /^(bag|tk|flor)/.test(P.act.k)) pend = null;
      else if (!P.act && (d < 3 && P.speed < 12 || quieto && dist(pend.s) < COSA[pend.s.key].cerca)) empieza(pend.s);
      else if (roto || quieto) { const p = pend; p.v = (p.v || 0) + 1; P.act = null; P.sit = 0;   /* se entretuvo solo (rascarse, mirar algo…): manda lo que pidió el jugador; si él toca otra cosa, lo borra __toque */
        if (p.v > 4 || !g.go(p.q[0], p.q[1], null, Math.atan2(-(p.s.X - p.q[0]), p.s.Z - p.q[1]))) pend = null; else p.t = 0; } }
    if ((T -= dt) < 0) { T = .12; let m = null, md = 1; if (libre()) { if (cur) m = cur.s; else for (const k in COSA) { const c = COSA[k], lim = c.cerca + (k === 'bambu' ? 12 : 0); for (const s of SP[k] || []) { if (s.q || s.no) continue; const dx = s.X - P.x, dz = s.Z - P.y; if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue; const q = Math.hypot(dx, dz) / (lim * (s === cerca ? 1.12 : 1)) * (k === 'flor' ? 1 : .8); if (q < md && Math.hypot(dx, dz) < lim * (s === cerca ? 1.12 : 1) && Math.abs(s.Y - g.hgt(P.x, P.y)) < 24) { md = q; m = s; } } } } cerca = m; boton(); } }
  lugar(VIDA.SPOTS);
  return { tick, lugar, pide, planta, QA, COSA, sitio, get cerca() { return cerca; }, get cur() { return cur; }, get pend() { return pend; }, get eco() { return eco; } };
}
