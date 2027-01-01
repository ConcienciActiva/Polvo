// ============================================================
//  PELEA: lo que el alien sabe hacer para defenderse. Sirve en cualquier escenario (la arena de pruebas, la cueva…)
//    esquivar (voltereta) · chispa de la antena · destello / onda · escudo · telequinesis (coger y lanzar) · aguante
//  Reglas: nada de sangre; todo ataque avisa antes; las criaturas se cansan, no mueren.
//  Uso:  const PE = pelea({ THREE, g, ENE });   // ENE = lista viva de criaturas
//        PE.pulsa('esquivar') · PE.suelta('escudo') · PE.tick(dt) después de move()
//  Criatura: { x, z, y (centro del cuerpo), r, hp, max, vivo, golpe(daño, dx, dz, de), aturde(s) }
//  Proyectil: { m, p, v, g (gravedad), r, de:'alien'|criatura, dmg, coge }
//  Medidas en unidades (30 = 1 m). El alien mide ~42.
// ============================================================
export const NUM = {
  vida: 3, vidaCada: 8, energia: 100, recarga: 16, recargaEspera: .7,
  esquivar: { d: .46, dist: 74, inv: [.04, .36], cd: .28 },
  chispa: { cuesta: 7, d: .34, sale: .13, v: 330, alcance: 300, dmg: 1 },
  destello: { cuesta: 20, d: .5, sale: .16, radio: 88, aturde: 1.7 },
  onda: { cuesta: 42, carga: .75, radio: 128, dmg: 2, aturde: 1.1 },
  escudo: { porSeg: 9, porGolpe: 14, perfecto: .24 },
  fijar: { alcance: 420, suelta: 520 },   /* hasta dónde se puede fijar a una criatura y cuándo se pierde por lejos */
  auto: { cada: .85, alcance: 240, dmg: .5 }, combate: { cerca: 330, sale: 2.5 },   /* chispa automática (no gasta energía) y cuándo se está en combate */
  tele: { cuesta: 10, alcance: 150, v: 340, dmg: 3 },
  invGolpe: 1.2
};
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), giro = a => Math.atan2(Math.sin(a), Math.cos(a));

export function pelea({ THREE, g, ENE = [], avisa = () => {} }) {
  const P = g.P, V3 = THREE.Vector3, LUZ = 0x8ff7d4, HUELLAS = [];
  const G = new THREE.Group(); G.userData.keep = true; G.name = 'pelea'; g.scene.add(G);
  const S = { vida: NUM.vida, en: NUM.energia, inv: 0, infinita: false, auto: true, autoT: 0, comb: 0, dir: null, act: null, buf: null, bufT: 0, cd: 0, esc: 0, escT: 9, tk: null, obj: null, fijo: null, fT: 9, sinDano: 0, espera: 0, alto: 0, tiembla: 0, ko: 0,
    cuenta: { dados: 0, recibidos: 0, esquivados: 0, parados: 0, perfectos: 0, ko: 0 } };
  /* pose que lee index.html (poseAlien) y velocidad máxima mientras actúa */
  const cb = P.cb = { h: [{ x: 8, y: 40, z: 10, k: 0 }, { x: -8, y: 40, z: 10, k: 0 }], ln: 0, tw: 0, dip: 0, rx: 0, px: 0, up: 0, cap: 1 };
  const T = { h: [{ x: 8, y: 40, z: 10, k: 0 }, { x: -8, y: 40, z: 10, k: 0 }], ln: 0, tw: 0, dip: 0, cap: 1 };
  const manos = (R, L, k = 1) => { for (const [i, q] of [[0, R], [1, L]]) if (q) Object.assign(T.h[i], { x: q[0], y: q[1], z: q[2], k }); };

  /* ---------- dibujo: brillos, aros y chispitas en grupos fijos (no se crea nada al pelear) ---------- */
  const bas = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
  const aroG = new THREE.RingGeometry(.86, 1, 56).rotateX(-Math.PI / 2), bolG = new THREE.IcosahedronGeometry(1, 2), AROS = [], PUN = []; let ai = 0, pi = 0;
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(aroG, bas(LUZ, { side: THREE.DoubleSide })); m.visible = false; G.add(m); AROS.push({ m, t: 9, d: 1 }); }
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(bolG, bas(LUZ, { blending: THREE.NormalBlending })); m.visible = false; G.add(m); PUN.push({ m, v: new V3(), t: 9, d: 1, r: 1 }); }
  const aro = (x, y, z, r0, r1, d, c = LUZ, o = .9) => { const q = AROS[ai++ % AROS.length]; q.m.position.set(x, y, z); q.r0 = r0; q.r1 = r1; q.t = 0; q.d = d; q.o = o; q.m.material.color.setHex(c); q.m.visible = true; };
  const chispas = (x, y, z, n, c = LUZ, f = 60, r = 1.1) => { for (let i = 0; i < n; i++) { const q = PUN[pi++ % PUN.length], a = Math.random() * 6.283, e = Math.random() * 1.6 - .5; q.m.position.set(x, y, z); q.v.set(Math.cos(a) * Math.cos(e), Math.sin(e) + .3, Math.sin(a) * Math.cos(e)).multiplyScalar(f * (.5 + Math.random() * .7)); q.t = 0; q.d = .28 + Math.random() * .3; q.r = r * (.6 + Math.random() * .8); q.m.material.color.setHex(c); q.m.visible = true; } };
  /* resplandor suave (mancha que se difumina), no una bola */
  const luzT = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n + .5) / n * 2 - 1, y = (Math.floor(i / n) + .5) / n * 2 - 1, r = Math.min(1, Math.hypot(x, y)), k = Math.pow(1 - r, 2.2) + (r < .16 ? .5 : 0); d.set([255, 255, 255, Math.min(255, k * 255)], i * 4); } const T = new THREE.DataTexture(d, n, n); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; return T; })();
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: luzT, color: 0x9dffdc, transparent: true, depthWrite: false, opacity: 0 })); G.add(brillo);
  const burb = new THREE.Mesh(g.SHD.shell.geometry, g.SHD.shell.material.clone()); burb.visible = false; G.add(burb);
  const mira = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40).rotateX(-Math.PI / 2), bas(0xffe9a8, { blending: THREE.NormalBlending })); mira.visible = false; G.add(mira);
  const punta = new V3(), kn = () => g.AL.knob.getWorldPosition(punta);

  /* ---------- proyectiles ---------- */
  const PRO = [], bola = () => new THREE.Mesh(bolG, new THREE.MeshBasicMaterial({ color: 0xd8fff0 })), piedraG = new THREE.DodecahedronGeometry(5, 0), piedraM = new THREE.MeshToonMaterial({ color: 0x9a9186, gradientMap: g.GM });
  const piedra = () => { const m = new THREE.Mesh(piedraG, piedraM); m.castShadow = true; m.scale.set(1.1, .9, 1); return m; };
  function dispara(o) { o.t = 0; o.vida = o.vida ?? 4; o.m.position.copy(o.p); G.add(o.m); PRO.push(o); return o; }
  function quita(o) { const i = PRO.indexOf(o); if (i >= 0) PRO.splice(i, 1); G.remove(o.m); if (S.tk && S.tk.o === o) S.tk = null; }
  /* tiro en parábola: de A a B en `s` segundos */
  function parabola(a, b, s, G0 = 420) { return new V3((b.x - a.x) / s, (b.y - a.y) / s + G0 * s / 2, (b.z - a.z) / s); }

  /* ---------- a quién apunta: solo al que se ha fijado a mano (clic o tecla). Sin nadie fijado, los ataques salen al frente ---------- */
  const vale = (e, alc) => e && e.vivo && !e.oculto && Math.hypot(e.x - P.x, e.z - P.y) <= alc;
  function objetivo(alc = 280) { return vale(S.fijo, alc) ? S.fijo : null; }
  function fija(e) { if (!e || !e.vivo) return; if (S.fijo !== e) { S.fijo = S.obj = e; S.fT = 0; S.autoT = Math.max(S.autoT, .12); const y = g.hgt(e.x, e.z) + 2; aro(e.x, y, e.z, e.r + 34, e.r + 7, .26, 0xffe28a); chispas(e.x, e.y + (e.alto || e.r), e.z, 6, 0xffe28a, 45); g.tone(0, .08, 740, 740, 'triangle', .05); g.tone(.07, .12, 1110, 1110, 'triangle', .05); } }
  function sueltaFijo(aviso) { if (!S.fijo) return; S.fijo = S.obj = null; if (aviso) g.tone(0, .12, 620, 400, 'triangle', .04); }
  /* tecla: fija al más cercano; si ya era ese, lo suelta */
  function fijaCerca() { let b = null, bd = NUM.fijar.alcance; for (const e of ENE) { const d = Math.hypot(e.x - P.x, e.z - P.y); if (vale(e, bd)) { bd = d; b = e; } } if (b && b !== S.fijo) return fija(b); if (S.fijo) return sueltaFijo(1); avisa('nadie'); g.tone(0, .12, 300, 240, 'triangle', .04); }
  /* ¿hay una peña en medio? */
  function aTiro(e) { const dx = e.x - P.x, dz = e.z - P.y, l2 = dx * dx + dz * dz || 1; for (const c of g.OBJ) { if (!c.r || !(c.alto > 24)) continue; const u = cl(((c.x - P.x) * dx + (c.y - P.y) * dz) / l2, 0, 1); if (Math.hypot(P.x + dx * u - c.x, P.y + dz * u - c.y) < c.r) return false; } return true; }
  /* esquivar hacia un punto del suelo (doble clic o doble toque) */
  function esquivaA(p) { if (p) { const dx = p[0] - P.x, dz = p[1] - P.y, l = Math.hypot(dx, dz); S.dir = l > 4 ? { dx: dx / l, dz: dz / l, a: p } : null; } else S.dir = null; pulsa('esquivar'); }
  const mirarA = (e, dt, r = 16) => { if (!e) return; const a = Math.atan2(-(e.x - P.x), e.z - P.y); P.yaw += giro(a - P.yaw) * Math.min(1, dt * r); P.tyaw = P.yaw; };
  const gasta = n => { if (S.infinita) return true; if (S.en < n) { avisa('sin'); g.tone(0, .12, 240, 170, 'triangle', .05); return false; } S.en -= n; S.espera = NUM.recargaEspera; return true; };
  const libre = () => !S.act && !P.fall && !P.clm && !S.ko;

  /* ---------- órdenes: si llegan un poco antes de tiempo se guardan 0,18 s ---------- */
  function pulsa(k) {
    if (S.ko || P.fall || P.clm) return;
    if (S.act && S.act.auto) S.act = null;   /* la chispa automática nunca estorba a lo que se pide */
    if (k === 'escudo') { S.quiere = 1; return; }
    /* la voltereta corta lo que esté haciendo, menos otra voltereta */
    if (k === 'esquivar') { if (S.cd > 0 || (S.act && S.act.k === 'esquivar')) { S.buf = k; S.bufT = .18; return; } return empieza(k); }
    if (S.act) { S.buf = k; S.bufT = .18; if (k === 'destello') S.carga = 1; return; }
    empieza(k);
  }
  function suelta(k) { if (k === 'escudo') S.quiere = 0; if (k === 'destello') S.carga = 0; }
  function empieza(k) {
    if (k === 'esquivar') { let dx = -Math.sin(P.yaw), dz = Math.cos(P.yaw); const fin = P.joy ? null : S.dir ? S.dir.a : P.path ? P.path.pts[P.path.pts.length - 1] : Math.hypot(P.tx - P.x, P.ty - P.y) > 20 ? [P.tx, P.ty] : null; if (S.dir) { dx = S.dir.dx; dz = S.dir.dz; S.dir = null; } else if (P.joy && P.joy.v) { dx = P.joy.dx; dz = P.joy.dy; } else if (Math.hypot(P.tx - P.x, P.ty - P.y) > 8 && P.speed > 8) { const l = Math.hypot(P.tx - P.x, P.ty - P.y); dx = (P.tx - P.x) / l; dz = (P.ty - P.y) / l; }
      if (S.tk) sueltaTk(); S.act = { k, t: 0, dx, dz, yaw: Math.atan2(-dx, dz), y0: P.yaw, s: 0, vio: new Set(), fin }; P.path = null; g.ruido(0, .22, 'bandpass', 900, .8, .07); g.tone(0, .2, 300, 520, 'sine', .04); g.puff(P.x, g.hgt(P.x, P.y), P.y, 4, .9); return; }
    if (k === 'chispa') { if (S.tk) return lanzaTk(); if (!gasta(NUM.chispa.cuesta)) return; S.lado = S.lado ? 0 : 1; S.act = { k, t: 0, e: objetivo(NUM.chispa.alcance), l: S.lado }; return; }
    if (k === 'destello') { if (S.tk) sueltaTk(); if (S.en < NUM.destello.cuesta && !S.infinita) { gasta(1e9); return; } S.carga = 1; S.act = { k, t: 0 }; g.tone(0, .5, 260, 620, 'sine', .035); return; }
    if (k === 'tele') { if (S.tk) return lanzaTk(); return cogeTk(); }
  }

  /* ---------- telequinesis: coge lo suelto más cercano, o una piedra que venga por el aire ---------- */
  function cogeTk() { let b = null, bd = NUM.tele.alcance; for (const o of PRO) { if (!o.coge || o.de === 'alien') continue; const dx = o.p.x - P.x, dz = o.p.z - P.y, d = Math.hypot(dx, dz); if (d > NUM.tele.alcance) continue; const q = d * (o.quieta ? 1 : .55); if (q < bd) { bd = q; b = o; } }
    if (!b) { avisa('nada'); g.tone(0, .14, 420, 300, 'sine', .04); g.antennaKick(); return; } if (!gasta(NUM.tele.cuesta)) return;
    if (!b.quieta) { S.cuenta.perfectos++; avisa('atrapada'); } if (b.marca) { b.marca.quita(); b.marca = null; } b.de = 'mano'; b.quieta = 0; b.v.set(0, 0, 0); S.tk = { o: b, t: 0 }; g.SFX().tk && g.SFX().tk(); g.antennaKick(); }
  function sueltaTk() { const o = S.tk && S.tk.o; S.tk = null; if (!o) return; o.de = null; o.g = 420; o.v.set(0, 0, 0); o.vida = 30; }
  function lanzaTk() { S.act = { k: 'lanza', t: 0, e: objetivo(340) }; }

  /* ---------- le han dado ---------- */
  function golpe(dmg, x, z, de, pro) {
    if (S.ko || P.fall) return 'nada';
    const A = S.act, D = NUM.esquivar; if (A && A.k === 'esquivar' && A.t > D.inv[0] && A.t < D.inv[1]) { if (!A.vio.has(pro || de)) { A.vio.add(pro || de); S.cuenta.esquivados++; avisa('esquive'); S.alto = Math.max(S.alto, .05); aro(P.x, g.hgt(P.x, P.y) + 2, P.y, 8, 40, .35, 0xffffff, .6); } return 'esquiva'; }
    if (S.inv > 0) return 'nada'; let dx = P.x - x, dz = P.y - z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y = g.hgt(P.x, P.y) + 20;
    if (S.esc > .5) { const per = S.escT < NUM.escudo.perfecto; if (!S.infinita) S.en = Math.max(0, S.en - (per ? 0 : NUM.escudo.porGolpe)); S.espera = NUM.recargaEspera; S.onda = 1; S.cuenta[per ? 'perfectos' : 'parados']++; S.alto = per ? .1 : .04; S.tiembla = per ? .5 : .25;
      chispas(P.x - dx * 16, y, P.y - dz * 16, per ? 16 : 8, per ? 0xfff2b0 : LUZ, 80); aro(P.x, y - 18, P.y, 14, per ? 70 : 40, .4, per ? 0xffe28a : LUZ); g.tone(0, per ? .4 : .2, per ? 880 : 420, per ? 1760 : 620, 'triangle', .07); if (per) g.tone(.06, .4, 1320, 2100, 'sine', .04); avisa(per ? 'perfecto' : 'parado');
      if (!per) { S.emp = { dx, dz, v: 60, t: .16 }; if (S.en <= 0 && !S.infinita) { S.quiere = 0; S.esc = 0; } } return per ? 'perfecto' : 'para'; }
    S.cuenta.recibidos++; S.sinDano = 0; if (S.tk) sueltaTk(); S.act = { k: 'dolor', t: 0, dx, dz }; S.emp = { dx, dz, v: 150, t: .24 }; S.inv = NUM.invGolpe; S.alto = .09; S.tiembla = .8; P.stl = Math.max(P.stl || 0, .9); g.antennaKick(); g.SFX().oof(); chispas(P.x, y, P.y, 10, 0xffd9a0, 70);
    if (!S.infinita) S.vida -= dmg; avisa('dano');
    if (S.vida <= 0) { S.vida = 0; S.ko = .01; S.act = null; S.cuenta.ko++; P.fallForce = 1; avisa('ko'); }
    return 'da'; }

  /* ---------- da a las criaturas ---------- */
  function da(e, dmg, dx, dz, de) { if (!e.vivo) return; const r = e.golpe(dmg, dx, dz, de); if (r === false) return; S.cuenta.dados++; if (de !== 'auto') { S.alto = Math.max(S.alto, dmg > 1 ? .075 : .035); S.tiembla = Math.max(S.tiembla, dmg > 1 ? .5 : .18); } chispas(e.x, e.y, e.z, dmg > 1 ? 16 : 8, dmg > 1 ? 0xfff2b0 : LUZ, dmg > 1 ? 110 : 70); g.tone(0, .1, 520, 240, 'triangle', .06); g.ruido(0, .08, 'lowpass', 900, 1, .08); }

  /* ---------- cada fotograma ---------- */
  let t = 0;
  function tick(dt) { t += dt; const gy = g.hgt(P.x, P.y), A = S.act; if (S.cd > 0) S.cd -= dt; if (S.inv > 0) S.inv -= dt; if (S.bufT > 0) { S.bufT -= dt; if (S.bufT <= 0) S.buf = null; }
    for (const q of [T.h[0], T.h[1]]) q.k = 0; T.ln = T.tw = T.dip = 0; T.cap = 1; let rap = 16; cb.rx = cb.px = cb.up = 0;
    /* energía y vida */
    if (S.espera > 0) S.espera -= dt; else if (S.esc < .1) S.en = Math.min(NUM.energia, S.en + NUM.recarga * dt); if (S.infinita) S.en = NUM.energia;
    S.sinDano += dt; if (!S.ko && S.vida < NUM.vida && S.sinDano > NUM.vidaCada) { S.vida++; S.sinDano = 0; avisa('vida'); g.tone(0, .3, 520, 880, 'sine', .05); }
    /* sin aguante: se sienta mareado, se levanta y vuelve entero; nadie le ataca mientras */
    if (S.ko) { S.ko += dt; S.quiere = 0; if (S.ko > 2.4 && !P.fall) { S.ko = 0; S.vida = NUM.vida; S.en = NUM.energia; S.inv = 2.2; S.sinDano = 0; avisa('vuelve'); } }
    if (S.emp) { const E = S.emp, k = E.v * Math.min(dt, E.t) * (.4 + E.t * 4); mueve(E.dx * k, E.dz * k); E.t -= dt; if (E.t <= 0) S.emp = null; }
    if (S.fijo && (!S.fijo.vivo || S.fijo.fuera || !ENE.includes(S.fijo) || Math.hypot(S.fijo.x - P.x, S.fijo.z - P.y) > NUM.fijar.suelta)) sueltaFijo(); S.fT += dt; const e0 = objetivo(300); S.obj = S.fijo;
    /* modo combate: mientras haya una criatura cerca (también si va bajo tierra) y un poco después */
    if (ENE.some(e => e.vivo && Math.hypot(e.x - P.x, e.z - P.y) < NUM.combate.cerca)) S.comb = NUM.combate.sale; else if (S.comb > 0) S.comb -= dt; P.combate = S.comb > 0;
    /* chispa automática: solo al que está fijado y a tiro, si no está haciendo otra cosa */
    if (S.autoT > 0) S.autoT -= dt; else if (S.auto && P.combate && e0 && libre() && !S.buf && !S.tk && !S.quiere && S.esc < .05 && Math.hypot(e0.x - P.x, e0.z - P.y) < NUM.auto.alcance && aTiro(e0)) { S.autoT = NUM.auto.cada; S.lado = S.lado ? 0 : 1; S.act = { k: 'chispa', t: 0, e: e0, l: S.lado, auto: 1 }; }

    /* escudo: sube en 0,1 s; el primer cuarto de segundo es la parada perfecta */
    const qe = S.quiere && !P.fall && !S.ko && !P.clm && (!A || A.k === 'escudo') && !S.tk && (S.en > 1 || S.infinita); if (qe && S.esc < .02) { S.escT = 0; g.tone(0, .22, 440, 780, 'sine', .045); } S.esc = cl(S.esc + (qe ? dt / .09 : -dt / .14), 0, 1); S.escT += dt;
    if (S.esc > .05) { if (qe && !S.infinita) { S.en = Math.max(0, S.en - NUM.escudo.porSeg * dt); S.espera = NUM.recargaEspera; if (S.en <= 0) S.quiere = 0; } manos([10, 60, 21], [-10, 60, 21], S.esc); T.dip = 3.2 * S.esc; T.ln = .1 * S.esc; T.cap = .3; rap = 26; }
    burb.visible = S.esc > .02; if (burb.visible) { S.onda = Math.max(0, (S.onda || 0) - dt * 3); const k = ss(S.esc) * (1 + .05 * Math.sin(t * 9) + .1 * S.onda); burb.position.set(P.x, gy + 21, P.y); burb.scale.set(21 * k, 26 * k, 21 * k); const U = burb.material.uniforms; U.uO.value = (.62 + .5 * S.onda) * S.esc; U.uB.value = -1.2 + ((t * .8) % 1) * 2.6; U.uC.value.setHex(S.escT < NUM.escudo.perfecto ? 0xffe9a0 : LUZ); }

    let gl = S.esc * .5;
    if (A) { A.t += dt; const a = A.t;
      if (A.k === 'esquivar') { const D = NUM.esquivar, u = Math.min(1, a / D.d), s = 1 - Math.pow(1 - u, 1.7), st = (s - A.s) * D.dist; A.s = s; mueve(A.dx * st, A.dz * st); P.yaw = A.y0 + giro(A.yaw - A.y0) * Math.min(1, a / .07); P.tyaw = P.yaw; T.cap = 0;
        /* voltereta: se encoge, gira sobre su centro y sale de pie */
        const en = ss(u / .16) * (1 - ss((u - .8) / .2)); T.dip = 15 * en; T.ln = .75 * en; manos([7, 24, 15], [-7, 24, 15], en); cb.rx = Math.PI * 2 * ss((u - .02) / .9); if (cb.rx > 6.28) cb.rx = 0; cb.px = 17; cb.up = 8.5 * Math.sin(Math.PI * u); rap = 40; P.stl = 0;
        if (a - (A.p || 0) > .05) { A.p = a; chispas(P.x, gy + 14, P.y, 2, LUZ, 14, 1.4); }
        if (a >= D.d) { S.act = null; S.cd = D.cd; g.puff(P.x, gy, P.y, 3, .7); P.speed = (P.joy && P.joy.v) || A.fin ? 70 : 20; P.tx = P.x; P.ty = P.y; if (A.fin && Math.hypot(A.fin[0] - P.x, A.fin[1] - P.y) > 14) g.go(A.fin[0], A.fin[1]); /* sigue hacia donde iba */ } }
      else if (A.k === 'chispa') { const C = NUM.chispa; let rel = 0; const cor = P.speed > 22 && A.e; if (cor) { /* corriendo no se para ni se gira: vuelve el tronco y señala hacia el objetivo */ const x = A.e.x - P.x, z = A.e.z - P.y, c = Math.cos(P.yaw), s = Math.sin(P.yaw); rel = Math.atan2(x * c + z * s, z * c - x * s); if (a < .05) A.l = rel < 0 ? 0 : 1; P.glance = { a: Math.atan2(-x, z), t: .4 }; } else { mirarA(A.e, dt, 24); T.cap = .45; } const R = A.l ? 0 : 1, sg = R ? -1 : 1; const pre = ss(a / C.sale), post = ss((a - C.sale) / .06), fin = 1 - ss((a - C.d + .1) / .1);
        const m = [sg * lerp(13, 6, post), lerp(62, 55, post), lerp(-2, 31, post)], o = [-sg * 13, 42, -4]; R ? manos(o, m, fin) : manos(m, o, fin); T.ln = (-.1 * pre + .3 * post) * fin; T.tw = -sg * (-.3 * pre + .62 * post) * fin; if (cor) { const tw = cl(rel, -.75, .75), q = cl(rel - tw, -1.3, 1.3); m[0] = lerp(m[0], sg * 5 + 28 * Math.sin(q), post); m[2] = lerp(m[2], 29 * Math.cos(q), post); R ? manos(null, m, fin) : manos(m, null, fin); T.h[R ? 0 : 1].k = 0; T.tw = tw * pre * fin; T.ln *= .5; } rap = 34; gl = pre * fin;
        if (!A.f && a >= C.sale) { A.f = 1; g.antennaKick(); kn(); const p = punta.clone(), v = new V3(-Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (A.e && A.e.vivo) v.set(A.e.x - p.x, A.e.y - p.y, A.e.z - p.z).normalize(); else v.y = -.05; const m = bola(); m.scale.set(1.8, 1.8, 1.8); dispara({ m, p, v: v.multiplyScalar(C.v), g: 0, r: 3, de: 'alien', auto: A.auto, dmg: A.auto ? NUM.auto.dmg : C.dmg, vida: C.alcance / C.v, luz: 1, e: A.e }); chispas(p.x, p.y, p.z, 5, LUZ, 40, .8); g.tone(0, .13, 1250, 520, 'triangle', .06); g.tone(0, .08, 2200, 900, 'sine', .03); }
        if (a >= C.d) S.act = null; }
      else if (A.k === 'destello') { const D = NUM.destello, O = NUM.onda; T.cap = .35;
        if (!A.f) { /* cargando: si se suelta pronto es un destello; si se mantiene, una onda */ const c = ss(a / O.carga); A.c = a / O.carga; T.dip = 3 + 7 * c; T.ln = .16 + .14 * c; const tq = Math.sin(t * 40) * .5 * c; manos([4 + tq, 46, 17], [-4 + tq, 46, 17], ss(a / .1)); gl = .5 + c; if (A.c >= 1 && !A.ll) { A.ll = 1; g.tone(0, .2, 900, 1400, 'sine', .05); aro(P.x, gy + 1, P.y, 34, 12, .25, 0xfff2b0); } if (A.c > .3 && Math.random() < dt * 30) { kn(); chispas(punta.x, punta.y, punta.z, 1, LUZ, 20, .7); }
          if (a >= D.sale && (!S.carga || (S.en < O.cuesta && !S.infinita && a > .3))) { const on = A.c >= 1 && (S.infinita || S.en >= O.cuesta); gasta(on ? O.cuesta : D.cuesta); A.f = a; A.on = on; estalla(on); } }
        else { const b = a - A.f, ab = ss(b / .07), fin = 1 - ss((b - (A.on ? .42 : .24)) / .14); manos([lerp(4, 27, ab), lerp(46, 66, ab), lerp(17, 5, ab)], [lerp(-4, -27, ab), lerp(46, 66, ab), lerp(17, 5, ab)], fin); T.ln = lerp(.2, -.2, ab) * fin; T.dip = A.on ? 5 * fin * (1 - ab * .6) : 0; rap = 40; gl = fin * 1.6; if (b > (A.on ? .56 : .38)) S.act = null; } }
      else if (A.k === 'lanza') { const pre = ss(a / .13), post = ss((a - .13) / .07), fin = 1 - ss((a - .3) / .12); mirarA(A.e, dt, 24); T.cap = .3; manos([lerp(15, 6, post), lerp(74, 52, post), lerp(-6, 31, post)], [lerp(-14, -12, post), lerp(56, 40, post), lerp(18, -4, post)], fin); T.ln = (-.2 * pre + .5 * post) * fin; T.tw = (.4 * pre - .75 * post) * fin; rap = 34; gl = 1;
        if (!A.f && a >= .15) { A.f = 1; const o = S.tk && S.tk.o; S.tk = null; if (o) { const f = new V3(-Math.sin(P.yaw), 0, Math.cos(P.yaw)), to = A.e && A.e.vivo ? new V3(A.e.x, A.e.y, A.e.z) : o.p.clone().addScaledVector(f, 220).setY(gy + 6), d = o.p.distanceTo(to), s = Math.max(.12, d / NUM.tele.v); o.de = 'alien'; o.g = 420; o.v.copy(parabola(o.p, to, s)); o.dmg = NUM.tele.dmg; o.vida = 6; o.r = 6; o.e = A.e; g.antennaKick(); g.ruido(0, .2, 'bandpass', 700, .8, .1); g.tone(0, .2, 330, 660, 'triangle', .05); aro(o.p.x, o.p.y, o.p.z, 5, 22, .25); } }
        if (a > .42) S.act = null; }
      else if (A.k === 'dolor') { const k = ss(a / .05) * (1 - ss((a - .22) / .2)); T.ln = -.42 * k; T.dip = 4 * k; manos([22, 58, 12], [-22, 60, 10], k); T.cap = 0; rap = 40; if (a > .4) S.act = null; } }
    /* lo que lleva por el aire */
    if (S.tk) { const K = S.tk, o = K.o; K.t += dt; const f = P.yaw, h = new V3(P.x - Math.sin(f) * 9 + Math.cos(f) * 11, gy + 58 + 2 * Math.sin(t * 2.6), P.y + Math.cos(f) * 9 + Math.sin(f) * 11); o.p.lerp(h, 1 - Math.exp(-dt * (6 + K.t * 14))); o.m.rotation.x += dt * 1.4; o.m.rotation.y += dt * 1.9; if (!A || A.k !== 'lanza') { manos([23, 64, 17], null, ss(K.t / .18)); T.cap = Math.min(T.cap, .8); } gl = Math.max(gl, .8); if (Math.random() < dt * 14) chispas(o.p.x, o.p.y - 3, o.p.z, 1, LUZ, 12, .7); if (!S.infinita) { S.en -= 3 * dt; S.espera = .3; if (S.en <= 0) { S.en = 0; sueltaTk(); } } }
    if (!S.act && S.buf && S.bufT > 0 && libre() && !(S.buf === 'esquivar' && S.cd > 0)) { const k = S.buf; S.buf = null; const c = S.carga; empieza(k); if (k === 'destello') S.carga = c; }

    /* la pose sigue a la que toca, con más o menos prisa */
    const q = 1 - Math.exp(-dt * rap); for (let i = 0; i < 2; i++) { const a = cb.h[i], b = T.h[i]; if (b.k > 0 && a.k < .03) { a.x = b.x; a.y = b.y; a.z = b.z; } if (b.k > 0) { a.x += (b.x - a.x) * q; a.y += (b.y - a.y) * q; a.z += (b.z - a.z) * q; } a.k += (b.k - a.k) * q; if (a.k < .002) a.k = 0; }
    cb.ln += (T.ln - cb.ln) * q; cb.tw += (T.tw - cb.tw) * q; cb.dip += (T.dip - cb.dip) * q; cb.cap = S.ko ? 0 : T.cap;
    /* brillo de la antena, objetivo, parpadeo tras un golpe */
    S.gl = (S.gl || 0) + (gl - (S.gl || 0)) * Math.min(1, dt * 20); brillo.visible = S.gl > .03; if (brillo.visible) { kn(); brillo.position.copy(punta); brillo.scale.setScalar(10 + 15 * S.gl + 1.5 * Math.sin(t * 30)); brillo.material.opacity = Math.min(1, .95 * S.gl); }
    mira.visible = !!(S.obj && S.obj.vivo && !S.obj.oculto && !S.ko); if (mira.visible) { const e = S.obj; mira.position.set(e.x, g.hgt(e.x, e.z) + 1.4, e.z); mira.scale.setScalar(e.r + 7 + Math.sin(t * 5) + 16 * Math.exp(-S.fT * 9) * Math.cos(S.fT * 22)); mira.material.opacity = .95; }
    g.AL.root.visible = !(S.inv > 0 && !S.ko && S.act?.k !== 'dolor' && Math.sin(t * 38) > .35 && S.inv < NUM.invGolpe - .1);
    proyectiles(dt);
    for (const q of AROS) { if (!q.m.visible) continue; q.t += dt; const u = q.t / q.d; if (u >= 1) { q.m.visible = false; continue; } q.m.scale.setScalar(lerp(q.r0, q.r1, 1 - Math.pow(1 - u, 2.4))); q.m.material.opacity = q.o * (1 - u) * (1 - u * .3); }
    for (const q of PUN) { if (!q.m.visible) continue; q.t += dt; const u = q.t / q.d; if (u >= 1) { q.m.visible = false; continue; } q.m.position.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.exp(-dt * 4)); q.v.y -= 60 * dt; q.m.scale.setScalar(q.r * (1 - u * .8)); q.m.material.opacity = 1 - u * u; }
    if (S.tiembla > 0) { S.tiembla = Math.max(0, S.tiembla - dt * 3.2); const k = S.tiembla * S.tiembla * 5; g.cam.x += (Math.random() - .5) * k; g.cam.y += (Math.random() - .5) * k; } }

  function mueve(dx, dz) { if (P.clm) return; const [x, y] = g.collide(P.x + dx, P.y + dz), h = g.hgt(P.x, P.y); if (Math.abs(g.hgt(x, y) - h) > 9 || (window.__walkBlocked && window.__walkBlocked(x, y))) return; P.x = x; P.y = y; P.tx = x; P.ty = y; P.path = null; }
  function estalla(on) { const gy = g.hgt(P.x, P.y), D = on ? NUM.onda : NUM.destello; kn(); aro(P.x, gy + 2, P.y, 8, D.radio, on ? .55 : .32, on ? 0xfff2b0 : LUZ, 1); if (on) { aro(P.x, gy + 2, P.y, 4, D.radio * .75, .7); S.tiembla = .9; S.alto = .06; g.puff(P.x, gy, P.y, 10, 1.6); g.ruido(0, .5, 'lowpass', 420, .8, .2); g.tone(0, .5, 180, 60, 'sine', .14); } chispas(punta.x, punta.y, punta.z, on ? 26 : 14, on ? 0xfff2b0 : 0xd8fff0, on ? 150 : 110, 1.3); g.antennaKick(); g.tone(0, .3, 700, 1900, 'sine', .06); g.ruido(0, .25, 'highpass', 3000, .7, .05);
    for (const e of ENE) { if (!e.vivo || (e.oculto && !on)) continue; const dx = e.x - P.x, dz = e.z - P.y, d = Math.hypot(dx, dz) || 1; if (d > D.radio + e.r) continue; if (on) da(e, D.dmg, dx / d, dz / d, 'onda'); if (e.vivo && e.aturde) e.aturde(D.aturde, on ? 'onda' : 'destello'); }
    for (const o of [...PRO]) if (o.de !== 'alien' && o.de !== 'mano' && !o.quieta && Math.hypot(o.p.x - P.x, o.p.z - P.y) < D.radio) { o.v.set((o.p.x - P.x), 60, (o.p.z - P.y)).normalize().multiplyScalar(170); o.g = 420; o.de = null; if (o.marca) { o.marca.quita(); o.marca = null; } } }

  function proyectiles(dt) { const ay = g.hgt(P.x, P.y);
    for (const o of [...PRO]) { if (o.de === 'mano') { o.m.position.copy(o.p); continue; } if (o.quieta) continue; o.t += dt; o.vida -= dt; o.v.y -= (o.g || 0) * dt; if (o.luz && o.e && o.e.vivo && !o.e.oculto) { /* la chispa busca un poco a su objetivo */ const l = o.v.length(), d = new V3(o.e.x, o.e.y, o.e.z).sub(o.p).normalize(); o.v.normalize().lerp(d, Math.min(1, dt * 7)).normalize().multiplyScalar(l); } o.p.addScaledVector(o.v, dt); o.m.position.copy(o.p); if (!o.luz) { o.m.rotation.x += dt * 7; o.m.rotation.z += dt * 5; } else if (Math.random() < dt * 50) chispas(o.p.x, o.p.y, o.p.z, 1, LUZ, 6, .8);
      if (o.vida <= 0) { quita(o); continue; }
      let fuera = false; for (const c of g.OBJ) if (c.r && c.alto !== 0 && o.p.y < g.hgt(c.x, c.y) + (c.alto || 26) && Math.hypot(o.p.x - c.x, o.p.z - c.y) < c.r + o.r * .5) { fuera = true; break; }
      if (o.de === 'alien') { for (const e of ENE) { if (!e.vivo || e.oculto) continue; if (Math.hypot(e.x - o.p.x, e.z - o.p.z) < e.r + o.r && Math.abs(e.y - o.p.y) < (e.alto || e.r) + o.r) { const l = Math.hypot(o.v.x, o.v.z) || 1; da(e, o.dmg, o.v.x / l, o.v.z / l, o.auto ? 'auto' : o.luz ? 'chispa' : 'piedra'); fuera = true; break; } } }
      else if (o.dmg) { const d = Math.hypot(o.p.x - P.x, o.p.z - P.y); if (d < 9 + o.r && o.p.y > ay - 4 && o.p.y < ay + 44 + o.r) { const r = golpe(o.dmg, o.p.x - o.v.x, o.p.z - o.v.z, o.de, o); if (r === 'perfecto') { /* parada perfecta: vuelve a quien la tiró */ const e = o.de && o.de.vivo ? o.de : objetivo(400); if (o.marca) { o.marca.quita(); o.marca = null; } if (e) { const to = new V3(e.x, e.y, e.z), s = Math.max(.15, o.p.distanceTo(to) / 360); o.v.copy(parabola(o.p, to, s, o.g || 0)); o.de = 'alien'; o.dmg = 3; o.vida = 4; continue; } fuera = true; } else if (r === 'para' || r === 'da') { if (o.coge) { o.g = 420; o.v.multiplyScalar(-.25); o.v.y = 60; o.dmg = 0; o.de = null; if (o.marca) { o.marca.quita(); o.marca = null; } } else fuera = true; } } }
      if (fuera) { chispas(o.p.x, o.p.y, o.p.z, o.luz ? 7 : 4, o.luz ? LUZ : 0xd8c9a2, 50); if (o.coge && o.vida > .5) { o.g = 420; o.v.set(-o.v.x * .2, 40, -o.v.z * .2); o.dmg = 0; o.de = null; o.p.addScaledVector(o.v, .03); if (o.marca) { o.marca.quita(); o.marca = null; } } else quita(o); continue; }
      const sy = g.hgt(o.p.x, o.p.z) + (o.luz ? 1 : 4); if (o.p.y < sy) { if (o.luz) { chispas(o.p.x, sy, o.p.z, 5, LUZ, 40); quita(o); continue; } o.p.y = sy; if (o.marca) { o.marca.quita(); o.marca = null; } if (o.v.y < -70) { g.puff(o.p.x, sy - 3, o.p.z, 5, 1); g.ruido(0, .12, 'lowpass', 500, 1, .1); o.v.y *= -.28; o.v.x *= .35; o.v.z *= .35; o.dmg = 0; o.de = null; } else { o.v.set(0, 0, 0); o.quieta = 1; o.dmg = 0; o.de = null; o.vida = 1e9; HUELLAS.push(o); while (HUELLAS.length > 16) { const h = HUELLAS.shift(); if (h.quieta && !h.fija) quita(h); } } o.m.position.copy(o.p); } } }
  /* piedra suelta en el suelo, para la telequinesis */
  const suelta1 = (x, z) => { const o = dispara({ m: piedra(), p: new V3(x, g.hgt(x, z) + 4, z), v: new V3(), g: 420, r: 5, de: null, dmg: 0, coge: 1, vida: 1e9 }); o.quieta = 1; o.fija = 1; o.m.rotation.set(x, z, x * z); return o; };
  /* círculo en el suelo que avisa de dónde cae algo */
  function marca(x, z, r, s, c = 0xff8a5c) { const m = new THREE.Mesh(aroG, bas(c, { side: THREE.DoubleSide, blending: THREE.NormalBlending })), f = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), bas(c, { blending: THREE.NormalBlending })), y = g.hgt(x, z) + 1.3; m.position.set(x, y, z); f.position.set(x, y - .2, z); G.add(m, f); const o = { t: 0, tick(dt) { o.t += dt; const u = Math.min(1, o.t / s); m.scale.setScalar(r); m.material.opacity = .9; f.scale.setScalar(Math.max(.01, r * u)); f.material.opacity = .18 + .22 * u; }, quita() { if (o.no) return; o.no = 1; G.remove(m, f); m.material.dispose(); f.geometry.dispose(); f.material.dispose(); const i = MAR.indexOf(o); if (i >= 0) MAR.splice(i, 1); } }; MAR.push(o); return o; }
  const MAR = [], tick0 = tick;
  return { S, NUM, G, PRO, ENE, pulsa, suelta, esquivaA, golpe, aro, chispas, dispara, quita, piedra, parabola, suelta1, marca, objetivo, fija, fijaCerca, sueltaFijo,
    tick(dt) { tick0(dt); for (const m of [...MAR]) m.tick(dt); },
    /* golpe seco: el tiempo casi se para unas centésimas al dar o al recibir */
    tiempo(dt, rdt) { if (S.alto > 0) { S.alto -= rdt; return dt * .06; } return dt; },
    limpia() { for (const o of [...PRO]) quita(o); for (const m of [...MAR]) m.quita(); HUELLAS.length = 0; S.tk = null; S.obj = S.fijo = null; },
    entero() { Object.assign(S, { vida: NUM.vida, en: NUM.energia, inv: 0, act: null, ko: 0, sinDano: 0 }); } };
}
