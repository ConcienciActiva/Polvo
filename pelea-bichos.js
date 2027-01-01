// ============================================================
//  ENEMIGOS, segunda tanda (pelea.js). Cada uno pide una respuesta distinta:
//    cangrejo  duro por delante; embiste recto → esquivar para que choque con una peña (queda boca arriba) o darle por detrás
//    sapo      salta a donde vas a estar y al caer levanta un anillo de tierra → rodar A TRAVÉS del anillo
//    jarro     planta clavada en el sitio; cerrada no le entra nada → devolverle las semillas (parada perfecta) o darle mientras está abierta
//    cocuyos   una nube: la chispa casi no le hace nada → destello (caen al suelo) y entonces sí
//  Estados comunes: ronda → avisa → pica → (cansado | mareado) → ronda. «avisa» siempre se ve, se oye y se pinta en el suelo.
//  Se cansan y se van; no mueren. El delante de cada criatura es +z: (sin yaw, cos yaw).
// ============================================================
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), giro = a => Math.atan2(Math.sin(a), Math.cos(a)), az = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

export function bichos({ THREE, g, PE, cfg, ENE, util: { base, M, tm, mareo, tinta, viste, luce } }) {
  const P = g.P, V3 = THREE.Vector3, esf = new THREE.SphereGeometry(1, 20, 14), CAR = 0xff8a5c;
  const gira = (o, a, v, dt) => { o.yaw += cl(giro(a - o.yaw), -v * dt, v * dt); };
  const hacia = (o, ade = 0) => { const x = P.x - Math.sin(P.yaw) * P.speed * ade - o.x, z = P.y + Math.cos(P.yaw) * P.speed * ade - o.z; return Math.atan2(x, z); };
  /* ¿con qué choca? (peñas y otras criaturas quietas; nunca consigo mismo) */
  const choque = (o, x, z, r) => { for (const c of g.OBJ) if (c.r && c !== o.sol && Math.hypot(c.x - x, c.y - z) < c.r + r) return c; return null; };
  /* andar sin meterse en las cosas, sin salirse y sin amontonarse */
  function anda(o, vx, vz, dt, r) { let x = o.x + vx * dt, z = o.z + vz * dt; for (const c of g.OBJ) { if (!c.r || c === o.sol) continue; const dx = x - c.x, dz = z - c.y, d = Math.hypot(dx, dz) || 1, m = c.r + r; if (d < m) { x = c.x + dx / d * m; z = c.y + dz / d * m; } }
    for (const e of ENE) { if (e === o || !e.vivo) continue; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1, m = r + e.r + 12; if (d < m) { const k = Math.min(1, dt * 3) * (m - d); x += dx / d * k; z += dz / d * k; } }
    const d = Math.hypot(x, z), R = (cfg.radio || 1e9) - r; if (d > R) { x *= R / d; z *= R / d; } o.x = x; o.z = z; }
  /* camino pintado en el suelo para las embestidas */
  function carril(ancho) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: CAR, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; PE.G.add(m); return { pinta(x, z, a, L, k, t) { m.visible = k > 0; m.scale.set(ancho, 1, Math.max(.1, L * k)); m.position.set(x + Math.sin(a) * L * k / 2, g.hgt(x, z) + 1.6, z + Math.cos(a) * L * k / 2); m.rotation.y = a; m.material.opacity = .3 + .16 * Math.sin(t * 24); }, fuera() { m.visible = false; }, quita() { PE.G.remove(m); m.geometry.dispose(); m.material.dispose(); } }; }
  /* cada uno se va a su manera, entero y sin prisa */
  const adios = o => { if (!o.ad) { o.ad = 1; o.hu = Math.atan2(o.x - P.x, o.z - P.y); PE.chispas(o.x, o.y, o.z, 16, 0xffe28a, 85); g.tone(0, .3, 520, 1040, 'triangle', .05); } };
  const cae = o => { o.hp = 0; o.vivo = false; o.st = 'vase'; o.t = 0; o.yaw = o.yaw || 0; if (o.sol) o.sol.r = 0; if (o.mk) { o.mk.quita(); o.mk = null; } if (o.car) o.car.fuera(); };
  const rebota = (o, dx, dz, de, txt) => { PE.chispas(o.x - dx * o.r, o.y + 2, o.z - dz * o.r, 5, 0xe9e2d2, 60, .8); g.tone(0, .07, 1500, 1250, 'square', de === 'auto' ? .008 : .018); if (de !== 'auto' && cfg.dice && (o.av = (o.av || 0) + 1) < 4) cfg.dice(txt); return false; };

  /* ============ CANGREJO ============ */
  function cangrejo(x, z) {
    const { m, B, deja } = viste('cangrejo');
    const ma = mareo(m); ma.position.y = 32; const car = carril(30), L = 265, V = 285;
    const o = base({ k: 'cangrejo', n: 'Cangrejo', solido: 1, m, x, z, y: 14, r: 17, alto: 13, hp: 6, max: 6, vivo: true, st: 'ronda', t: 0, sig: az(1.4, 2.6), sen: Math.random() < .5 ? 1 : -1, yaw: Math.atan2(P.x - x, P.y - z), pa: 0, car, al: () => { car.quita(); deja(); },
      golpe(d, dx, dz, de) { const fr = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw) < -.1, bl = o.st === 'mareado'; if (fr && !bl && de !== 'onda' && de !== 'piedra') return rebota(o, dx, dz, de, 'Por delante rebota');
        o.hp -= bl ? d * 1.5 : d; o.luzT = 1; o.sac = 1; if (o.hp <= 0) return cae(o); if (!bl && (de === 'piedra' || de === 'onda')) vuelca(de === 'piedra' ? 2.6 : 2.2); },
      aturde(s, de) { if (o.vivo && de !== 'onda' && ['ronda', 'avisa', 'frena'].includes(o.st)) { o.st = 'frena'; o.t = .1 - s * .7; car.fuera(); } },
      tick(dt) { o.t += dt; const gy = g.hgt(o.x, o.z);
        /* se va corriendo de lado y se entierra */
        if (o.st === 'vase') { adios(o); const u = ss((o.t - 1.1) / .55); ma.visible = false; o.yaw += giro(o.hu + Math.PI / 2 - o.yaw) * Math.min(1, dt * 8); if (u <= 0) anda(o, Math.sin(o.hu) * 130, Math.cos(o.hu) * 130, dt, 16); else if (Math.random() < dt * 40) g.puff(o.x + az(-14, 14), gy, o.z + az(-14, 14), 1, 1); B.pon(dt, o, { agacha: 7 * u, lev: .2, abre: .1, sac: u > 0 ? .6 : 0 }); m.position.set(o.x, gy - 24 * u, o.z); m.rotation.y = o.yaw; if (u >= 1) { g.puff(o.x, gy, o.z, 8, 1.3); o.quita(); } return; }
        const d = Math.hypot(P.x - o.x, P.y - o.z) || 1, a = hacia(o); let lev = 0, abre = .2, agacha = 0, tum = 0, paso = 0;
        if (o.st === 'ronda') { gira(o, a, 1.15, dt); const rad = cl((d - 125) * .6, -30, 42), la = 36 * o.sen, s = Math.sin(a), c = Math.cos(a), px = o.x, pz = o.z; anda(o, s * rad + c * la, c * rad - s * la, dt, 18); paso = Math.hypot(o.x - px, o.z - pz) / Math.max(dt, 1e-3); if (o.t > 2.4 && Math.random() < dt * .25) o.sen *= -1;
          if (!cfg.quietos && !PE.S.ko && o.t > o.sig && d < 240 && Math.abs(giro(a - o.yaw)) < .45 && !cfg.turno(o)) { o.st = 'avisa'; o.t = 0; o.cl = 0; } }
        else if (o.st === 'avisa') { lev = ss(o.t / .22); agacha = 2.5 * ss((o.t - .5) / .3); abre = .3 + .5 * Math.abs(Math.sin(o.t * 13)); if (o.t < .58) gira(o, hacia(o, .5), 5, dt); for (const q of [.08, .32, .56]) if (o.cl < q && o.t >= q) { o.cl = q; g.tone(0, .05, 1900, 1500, 'square', .03); g.ruido(0, .05, 'highpass', 2600, 1, .07); } car.pinta(o.x, o.z, o.yaw, L, ss(o.t / .3), o.t); if (o.t > .92) { o.st = 'pica'; o.t = 0; o.rec = 0; o.dio = 0; car.fuera(); g.ruido(0, .6, 'lowpass', 420, .8, .17); } }
        else if (o.st === 'pica') { lev = .35; abre = .1; agacha = 2; paso = 230; const n = 3, h = Math.min(dt, .05) * V / n, sx = Math.sin(o.yaw), sz = Math.cos(o.yaw); for (let i = 0; i < n && o.st === 'pica'; i++) { const X = o.x + sx * h, Z = o.z + sz * h, c = choque(o, X, Z, 14); if (c) { PE.S.tiembla = Math.max(PE.S.tiembla, .7); g.puff(X + sx * 12, g.hgt(X, Z), Z + sz * 12, 12, 1.6); g.ruido(0, .3, 'lowpass', 300, .8, .24); vuelca(3.4); if (cfg.dice) cfg.dice('¡Boca arriba!', 'atrapada'); break; } if (Math.hypot(X, Z) > (cfg.radio || 1e9) - 18) { o.st = 'frena'; o.t = 0; break; } o.x = X; o.z = Z; o.rec += h; if (!o.dio && Math.hypot(P.x - X, P.y - Z) < 24) { const r = PE.golpe(1, X - sx * 20, Z - sz * 20, o); if (r !== 'nada') o.dio = 1; if (r === 'perfecto') vuelca(3); else if (r === 'para') { o.st = 'frena'; o.t = 0; o.atr = 90; } } if (o.rec > L && o.st === 'pica') { o.st = 'frena'; o.t = 0; } } if (Math.random() < dt * 26) g.puff(o.x - sx * 14, g.hgt(o.x, o.z), o.z - sz * 14, 1, 1); }
        else if (o.st === 'frena') { /* derrapa y tarda en darse la vuelta: la espalda queda a tiro */ agacha = 3 * (1 - ss(o.t / .5)); lev = .2; if (o.atr > 1) { anda(o, -Math.sin(o.yaw) * o.atr, -Math.cos(o.yaw) * o.atr, dt, 16); o.atr *= Math.exp(-dt * 6); } if (o.t > 1.25) { o.st = 'ronda'; o.t = 0; o.sig = az(1.3, 2.6); } }
        else if (o.st === 'mareado') { tum = ss(o.t / .28) * (1 - ss((o.t - o.mar + .35) / .35)); paso = 60 * tum; abre = .5 + .3 * Math.sin(o.t * 9); if (o.t > o.mar) { o.st = 'ronda'; o.t = 0; o.sig = az(1, 2); } }
        o.sac = Math.max(0, (o.sac || 0) - dt * 5); ma.visible = o.st === 'mareado'; ma.rotation.y += dt * 5; const gira2 = o.st === 'mareado' ? 17 * Math.sin(Math.min(1, o.t / .32) * Math.PI) + 11 * Math.sin(cl((o.t - o.mar + .35) / .35, 0, 1) * Math.PI) : 0;
        if (o.st === 'frena' && Math.random() < dt * 9) PE.chispas(o.x + Math.sin(o.yaw) * 13, o.y - 3, o.z + Math.cos(o.yaw) * 13, 1, 0xf4fbff, 12, 1);
        m.position.set(o.x, gy, o.z); m.rotation.y = o.yaw; B.pon(dt, o, { lev, abre, agacha, tum, sac: o.sac, frente: o.st === 'pica' ? 1 : 0, patalea: 1, salto: gira2 });
        o.sol.x = o.x; o.sol.y = o.z; o.sol.r = o.st === 'pica' ? 0 : 15; o.y = gy + 14; } }, []); luce(o, B);
    function vuelca(s) { o.st = 'mareado'; o.t = 0; o.mar = s; car.fuera(); g.tone(0, .35, 700, 300, 'triangle', .06); }
    return o; }

  /* ============ SAPO ============ */
  function sapo(x, z) {
    const { m, B, deja } = viste('sapo');
    const ma = mareo(m); ma.position.y = 46;
    /* el anillo de tierra que sale al caer */
    const nT = 34, ter = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), tm(0x9a7650), nT), cin = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: CAR, transparent: true, opacity: .7, depthWrite: false })), O = new THREE.Object3D(); ter.frustumCulled = false; ter.castShadow = true; ter.visible = cin.visible = false; PE.G.add(ter, cin);
    const RM = 150, VR = 165;
    const o = base({ k: 'sapo', n: 'Sapo', solido: 1, m, x, z, y: 18, r: 16, alto: 17, hp: 7, max: 7, vivo: true, st: 'ronda', t: 0, sig: az(1.6, 3), yaw: Math.atan2(P.x - x, P.y - z), sal: null, esp: .6, res: Math.random() * 6, al: () => { PE.G.remove(ter, cin); deja(); },
      golpe(d, dx, dz, de) { o.hp -= o.st === 'cansado' || o.st === 'mareado' ? d * 1.5 : d; o.luzT = 1; o.sac = 1; if (o.hp <= 0) { o.R = 0; ter.visible = cin.visible = false; return cae(o); } },
      aturde(s) { if (o.vivo && !o.sal) { if (o.mk) { o.mk.quita(); o.mk = null; } o.st = 'mareado'; o.t = 0; o.mar = s; } },
      tick(dt) { o.t += dt;
        /* se aleja a saltos, cada vez más lejos */
        if (o.st === 'vase') { adios(o); o.sal = null; ma.visible = false; const n = Math.floor(o.t / .58), q = (o.t % .58) / .58, u = q < .2 ? -1 : (q - .2) / .8; o.yaw += giro(o.hu - o.yaw) * Math.min(1, dt * 14); if (u >= 0) { o.x += Math.sin(o.hu) * 190 * dt; o.z += Math.cos(o.hu) * 190 * dt; } const al = u < 0 ? 0 : 128 * u * (1 - u), k = n < 2 ? 1 : Math.max(.01, 1 - ss(Math.max(0, u))), gy = g.hgt(o.x, o.z); B.pon(dt, o, { u, alto: al, agacha: u < 0 ? .6 : 0, grande: .6 }); m.position.set(o.x, gy + al, o.z); m.rotation.y = o.yaw; m.scale.setScalar(k); if (n >= 3 || (n === 2 && u > .96)) { g.puff(o.x, gy, o.z, 5, 1); o.quita(); } return; }
        const d = Math.hypot(P.x - o.x, P.y - o.z) || 1, a = hacia(o), gy0 = g.hgt(o.x, o.z); let alto = 0, apl = 0, hin = .25 + .2 * Math.sin(o.res * 2.4), est = 0; o.res += dt;
        if (o.st === 'ronda') { gira(o, a, 3, dt); if (o.sal) { const S = o.sal; S.t += dt; const u = Math.min(1, S.t / S.d); o.x = S.x + (S.X - S.x) * u; o.z = S.z + (S.Z - S.z) * u; alto = 15 * Math.sin(u * Math.PI); est = Math.sin(u * Math.PI) * .5; if (u >= 1) { o.sal = null; o.esp = az(.45, .9); o.ap = 1; g.puff(o.x, gy0, o.z, 2, .7); g.ruido(0, .07, 'lowpass', 300, 1, .05); } }
          else if ((o.esp -= dt) < 0) { const me = d > 150 ? a : d < 85 ? a + Math.PI : a + (Math.random() < .5 ? 1 : -1) * 1.5, q = { x: o.x, z: o.z }; anda(q, Math.sin(me) * 44, Math.cos(me) * 44, 1, 18); o.sal = { x: o.x, z: o.z, X: q.x, Z: q.z, t: 0, d: .4 }; }
          if (!o.sal && !cfg.quietos && !PE.S.ko && o.t > o.sig && d < 215 && !cfg.turno(o)) { o.st = 'avisa'; o.t = 0; g.tone(0, .28, 130, 210, 'sawtooth', .05); g.tone(.3, .3, 140, 250, 'sawtooth', .06); } }
        else if (o.st === 'avisa') { gira(o, hacia(o, .5), 6, dt); apl = ss(o.t / .5); hin = .4 + 1.1 * ss(o.t / .5); if (o.t > .62) { const q = { x: P.x - Math.sin(P.yaw) * P.speed * .55 - o.x, z: P.y + Math.cos(P.yaw) * P.speed * .55 - o.z }, l = Math.hypot(q.x, q.z) || 1, k = Math.min(1, 200 / l), f = { x: o.x, z: o.z }; anda(f, q.x * k, q.z * k, 1, 18); o.sal = { x: o.x, z: o.z, X: f.x, Z: f.z, t: 0, d: .78 }; o.mk = PE.marca(f.x, f.z, 27, .78); o.st = 'pica'; o.t = 0; g.tone(0, .4, 240, 620, 'sine', .05); g.puff(o.x, gy0, o.z, 7, 1.1); } }
        else if (o.st === 'pica') { const S = o.sal; S.t += dt; const u = Math.min(1, S.t / S.d); o.x = S.x + (S.X - S.x) * u; o.z = S.z + (S.Z - S.z) * u; alto = 92 * 4 * u * (1 - u); est = 1 - 2 * Math.abs(u - .35); hin = .2;
          if (u >= 1) { o.sal = null; o.ap = 1.6; if (o.mk) { o.mk.quita(); o.mk = null; } o.st = 'onda'; o.t = 0; o.R = 16; o.dioR = 0; const gy = g.hgt(o.x, o.z); g.puff(o.x, gy, o.z, 16, 2); g.ruido(0, .5, 'lowpass', 220, .8, .3); g.tone(0, .35, 120, 50, 'sine', .16); PE.S.tiembla = Math.max(PE.S.tiembla, .75); o.X = o.x; o.Z = o.z; if (Math.hypot(P.x - o.x, P.y - o.z) < 28) { const r = PE.golpe(1, o.x, o.z, o); if (r !== 'nada') o.dioR = 1; } } }
        else if (o.st === 'onda' && o.t > (RM - 16) / VR) { o.st = 'cansado'; o.t = 0; }
        else if (o.st === 'cansado') { apl = .8; hin = .5 + .45 * Math.sin(o.t * 9); if (o.t > 1.7) { o.st = 'ronda'; o.t = 0; o.sig = az(1.5, 3); o.esp = .2; } }
        else if (o.st === 'mareado') { apl = .6; if (o.t > o.mar) { o.st = 'ronda'; o.t = 0; o.sig = az(.8, 1.8); } }
        /* el anillo: avanza siempre igual; solo da una vez y se cruza rodando (o se para con el escudo) */
        if (o.R) { o.R += VR * dt; const e = Math.hypot(P.x - o.X, P.y - o.Z); if (!o.dioR && Math.abs(e - o.R) < 9) { const r = PE.golpe(1, o.X, o.Z, ter); if (r !== 'nada') o.dioR = 1; } const u = o.R / RM; ter.visible = cin.visible = u < 1; if (u >= 1) o.R = 0; else { const f = 1 - ss((u - .7) / .3); for (let i = 0; i < nT; i++) { const b = i / nT * TAU + (i % 3) * .05, rr = o.R + (i % 2 ? 3 : -3), X = o.X + Math.cos(b) * rr, Z = o.Z + Math.sin(b) * rr; O.position.set(X, g.hgt(X, Z) + (3 + 5 * Math.abs(Math.sin(i * 2.4 + o.R * .16))) * f - 1, Z); O.rotation.set(i + o.R * .05, i * 2, o.R * .04); O.scale.setScalar((2.6 + (i * 7 % 5) * .6) * (.35 + .65 * f)); O.updateMatrix(); ter.setMatrixAt(i, O.matrix); } ter.instanceMatrix.needsUpdate = true; cin.position.set(o.X, g.hgt(o.X, o.Z) + 2, o.Z); cin.scale.setScalar(o.R + 5); cin.material.opacity = .75 * f; } }
        o.ap = Math.max(0, (o.ap || 0) - dt * 4.5); o.sac = Math.max(0, (o.sac || 0) - dt * 5); const gy = g.hgt(o.x, o.z); m.position.set(o.x, gy + alto, o.z); m.rotation.y = o.yaw;
        B.pon(dt, o, { u: o.sal ? o.sal.t / o.sal.d : -1, alto, agacha: apl + .75 * ss(o.ap), hin: hin / 1.5, cierra: o.st === 'mareado' ? .85 : o.st === 'cansado' ? .5 : 0, sac: o.sac, mira: giro(a - o.yaw), grande: o.st === 'pica' ? 1 : .2 });
        ma.visible = o.st === 'mareado' || o.st === 'cansado'; ma.rotation.y += dt * 5; o.sol.x = o.x; o.sol.y = o.z; o.sol.r = alto > 4 || o.st === 'pica' ? 0 : 14; o.y = gy + 17 + alto; } }, []); luce(o, B);
    return o; }

  /* ============ JARRO (planta) ============ */
  function jarro(x, z) {
    const { m, B, deja } = viste('jarro'), hoj = tm(0x5d8a41), cla = tm(0xe0d58a);
    const ma = mareo(m); ma.position.y = 74; const sem = () => { const q = new THREE.Group(); M(esf, tm(0xd98b3c), [0, 0, 0], [4.8, 4.8, 5.8], q); M(new THREE.ConeGeometry(2, 5, 6), hoj, [0, 5.4, 0], 1, q); M(esf, cla, [0, 0, 3.6], [3, 3, 2.6], q); tinta(q); return q; };
    const o = base({ k: 'jarro', n: 'Jarro', solido: 1, m, x, z, y: 26, r: 14, alto: 24, hp: 9, max: 9, vivo: true, st: 'ronda', t: 0, sig: az(1, 2), yaw: Math.atan2(P.x - x, P.y - z), res: Math.random() * 6, ta: 0, al: deja,
      golpe(d, dx, dz, de) { const ab = o.ta > .45; if (!ab && de !== 'onda') return rebota(o, dx, dz, de, 'Cerrado no le entra nada'); o.hp -= o.st === 'cansado' ? d * 1.5 : d; o.luzT = 1; o.sac = 1; if (o.hp <= 0) return cae(o); if (de === 'piedra' && o.st !== 'cansado') { o.st = 'cansado'; o.t = -.8; } },
      aturde(s, de) { if (o.vivo && o.ta > .45 && o.st !== 'cansado') { o.st = 'cansado'; o.t = 0; } },
      tick(dt) { o.t += dt; o.res += dt;
        /* cierra la tapa, se pliega y vuelve a la tierra */
        if (o.st === 'vase') { adios(o); ma.visible = false; const k = 1 - ss((o.t - .25) / .8); if (Math.random() < dt * 24) g.puff(o.x + az(-16, 16), g.hgt(o.x, o.z), o.z + az(-16, 16), 1, .9); B.pon(dt, o, { inc: .35 * (1 - k), alto: Math.max(.04, k) }); m.position.set(o.x, g.hgt(o.x, o.z) - 6 * (1 - k), o.z); if (o.t > 1.1) o.quita(); return; }
        const d = Math.hypot(P.x - o.x, P.y - o.z) || 1; let bulto = -1, ta = 0, inc = .04 * Math.sin(o.res * 1.3), hin = 0;
        if (o.st === 'ronda') { gira(o, hacia(o), 1.6, dt); if (!cfg.quietos && !PE.S.ko && o.t > o.sig && d < 290 && !cfg.turno(o)) { o.st = 'avisa'; o.t = 0; g.tone(0, .6, 170, 420, 'sine', .07); g.ruido(.1, .5, 'bandpass', 500, .8, .07); } }
        else if (o.st === 'avisa') { gira(o, hacia(o, .3), 4, dt); ta = ss((o.t - .1) / .45); hin = ss(o.t / .7); inc = -.22 * ss(o.t / .6); if (Math.random() < dt * 14) PE.chispas(o.x, o.y + 22, o.z, 1, 0xffc46a, 22, .9); if (o.t > .95) { o.st = 'pica'; o.t = 0; o.n = 0; } }
        else if (o.st === 'pica') { gira(o, hacia(o, .3), 3.4, dt); ta = 1; const C = .62, u = (o.t % C) / C, n = Math.floor(o.t / C); inc = u < .3 ? -.24 * ss(u / .3) : .62 * (1 - ss((u - .42) / .5)) - .1; hin = u < .3 ? ss(u / .3) : 0; if (n < 3 && u < .4) bulto = .1 + 1.05 * u / .38;
          if (n < 3 && n >= o.n && u >= .36) { o.n = n + 1; const f = [Math.sin(o.yaw), Math.cos(o.yaw)], h = new V3(o.x + f[0] * 20, g.hgt(o.x, o.z) + 52, o.z + f[1] * 20), ad = n ? .7 : 0, t0 = d / 215, to = new V3(P.x - Math.sin(P.yaw) * P.speed * t0 * ad, g.hgt(P.x, P.y) + 20, P.y + Math.cos(P.yaw) * P.speed * t0 * ad), s = Math.max(.34, h.distanceTo(to) / 215); PE.dispara({ m: sem(), p: h, v: PE.parabola(h, to, s, 90), g: 90, r: 5.5, de: o, dmg: 1, coge: 1, vida: 3.2 }); PE.chispas(h.x, h.y, h.z, 6, 0xffc46a, 60); g.tone(0, .13, 520, 180, 'triangle', .08); g.ruido(0, .1, 'bandpass', 900, .9, .09); } if (o.t > C * 3) { o.st = 'cansado'; o.t = 0; } }
        else if (o.st === 'cansado') { ta = .92; inc = .5 * ss(o.t / .4) + .05 * Math.sin(o.res * 5); if (o.t > 2.5) { o.st = 'ronda'; o.t = 0; o.sig = az(1.2, 2.4); g.ruido(0, .1, 'lowpass', 500, 1, .12); } }
        o.ta += (ta - o.ta) * Math.min(1, dt * 13); o.hi = (o.hi || 0) + (hin - (o.hi || 0)) * Math.min(1, dt * 15); o.sac = Math.max(0, (o.sac || 0) - dt * 4); const gy = g.hgt(o.x, o.z); m.position.set(o.x, gy, o.z); m.rotation.y = o.yaw; B.pon(dt, o, { inc, ta, hin: o.hi, bulto, sac: o.sac, luz: o.hi });
        ma.visible = o.st === 'cansado'; ma.rotation.y += dt * 4; o.sol.x = o.x; o.sol.y = o.z; o.sol.r = 13; o.y = gy + 28; } }, []); luce(o, B);
    return o; }

  /* ============ COCUYOS (nube) ============ */
  function cocuyos(x, z) {
    const { m, B, deja } = viste('cocuyos'), N = B.N, ma = mareo(m); ma.position.y = 22;
    const o = base({ k: 'cocuyos', n: 'Cocuyos', m, x, z, y: 46, r: 17, alto: 15, hp: 6, max: 6, vivo: true, st: 'ronda', t: 0, sig: az(1.4, 2.6), a: Math.random() * TAU, sen: Math.random() < .5 ? 1 : -1, yaw: 0, res: 0, ab: 1, ira: 0, cd: 0, al: deja,
      golpe(d, dx, dz, de) { const su = o.st === 'mareado', k = su ? 1.5 : de === 'onda' ? 1.5 : de === 'auto' ? .5 : .5; o.hp -= d * k; o.luzT = 1; o.emp = 1; if (!su && (de === 'chispa' || de === 'piedra') && cfg.dice && (o.av = (o.av || 0) + 1) < 3) cfg.dice('Se apartan: prueba el destello'); if (o.hp <= 0) cae(o); },
      aturde(s) { if (!o.vivo) return; if (o.mk) { o.mk.quita(); o.mk = null; } o.st = 'mareado'; o.t = 0; o.mar = s + .9; g.tone(0, .4, 1500, 500, 'sine', .05); },
      tick(dt) { o.t += dt; o.res += dt; const gy = g.hgt(o.x, o.z), d = Math.hypot(P.x - o.x, P.y - o.z) || 1, fu = o.st === 'vase'; let ab = 1, ira = 0, alt = 40, vel = 1; if (o.cd > 0) o.cd -= dt;
        if (fu) { ab = 1 + o.t * 4; alt = 40 + 90 * o.t; if (!o.ad) { o.ad = 1; PE.chispas(o.x, o.y, o.z, 14, 0xd9ff7a, 80); g.tone(0, .4, 700, 1500, 'sine', .05); } if (o.t > 1.2) return o.quita(); }
        else if (o.st === 'ronda') { o.a += dt * .7 * o.sen; const X = P.x + Math.cos(o.a) * 96 - o.x, Z = P.y + Math.sin(o.a) * 96 - o.z, l = Math.hypot(X, Z) || 1, v = Math.min(78, l * 1.6); anda(o, X / l * v, Z / l * v, dt, 12); alt = 42 + 6 * Math.sin(o.res * 1.7); if (Math.random() < dt * 2.4) g.tone(0, .09, az(900, 1300), az(900, 1300), 'sine', .006); if (!cfg.quietos && !PE.S.ko && o.t > o.sig && d < 190 && !cfg.turno(o)) { o.st = 'avisa'; o.t = 0; g.tone(0, .9, 190, 520, 'sawtooth', .025); } }
        /* aviso: se juntan en una bola naranja que zumba; luego se pinta dónde van a caer */
        else if (o.st === 'avisa') { ab = 1 - .62 * ss(o.t / .4); ira = ss(o.t / .3); alt = 52; vel = 2.6; if (!o.mk && o.t > .4) { o.X = P.x - Math.sin(P.yaw) * P.speed * .42; o.Z = P.y + Math.cos(P.yaw) * P.speed * .42; o.mk = PE.marca(o.X, o.Z, 32, .6); } if (o.t > 1) { o.st = 'pica'; o.t = 0; o.x0 = o.x; o.z0 = o.z; o.mk2 = 1; g.ruido(0, 1.5, 'bandpass', 520, 2, .07); } }
        else if (o.st === 'pica') { ira = 1; vel = 3; const u = ss(o.t / .22); o.x = o.x0 + (o.X - o.x0) * u; o.z = o.z0 + (o.Z - o.z0) * u; alt = 52 - 30 * u; ab = .4 + 1.15 * u; if (o.t > .2 && o.cd <= 0 && Math.hypot(P.x - o.x, P.y - o.z) < 30) { const r = PE.golpe(1, o.x, o.z, o); if (r === 'perfecto') o.aturde(1.6); else if (r !== 'nada') o.cd = .7; } if (o.t > 1.7 && o.st === 'pica') { if (o.mk) { o.mk.quita(); o.mk = null; } o.st = 'cansado'; o.t = 0; } }
        else if (o.st === 'cansado') { ab = .9; alt = 24; vel = .6; if (o.t > 1.1) { o.st = 'ronda'; o.t = 0; o.sig = az(1.4, 2.8); o.a = Math.atan2(o.z - P.y, o.x - P.x); } }
        else if (o.st === 'mareado') { ab = 1.25; alt = 2; vel = 0; /* se levantan con el salto en clic de su familia */ if (!o.cli && o.mar - o.t < .5) { o.cli = 1; for (let i = 0; i < 5; i++) g.tone(.06 + i * .07, .03, 2600 + 300 * (i % 3), 1900, 'square', .02); } if (o.t > o.mar) { o.st = 'ronda'; o.t = 0; o.cli = 0; o.sig = az(1, 2); } }
        o.ab += (ab - o.ab) * Math.min(1, dt * 7); o.ira += (ira - o.ira) * Math.min(1, dt * 9); o.emp = Math.max(0, (o.emp || 0) - dt * 2.4); o.y += (gy + alt - o.y) * Math.min(1, dt * (o.st === 'mareado' ? 9 : 5)); m.position.set(o.x, o.y, o.z);
        /* quedan tantos como fuerza le queda */
        B.pon(dt, o, { modo: { ronda: 'cinta', avisa: 'bola', pica: 'lluvia', cansado: 'bajo', mareado: 'suelo', vase: 'fuera' }[o.st], t: o.t, vivos: fu ? 8 : Math.max(3, Math.ceil(N * o.hp / o.max)), ira, emp: o.emp, cam: g.camera.quaternion, sueloY: gy - o.y, queda: (o.mar || 0) - o.t }); ma.visible = o.st === 'mareado'; ma.rotation.y += dt * 4; } }, []); luce(o, B);
    return o; }

  return { cangrejo, sapo, jarro, cocuyos };
}

/* cómo se le gana a cada uno (para el cartel de la arena) */
export const PISTA = {
  muneco: ['Muñeco', 'No se mueve: sirve para probar golpes.'],
  murcielago: ['Murciélago', 'Chilla y pica en línea recta. Ruédale de lado o páralo justo a tiempo.'],
  gusano: ['Gusano', 'No ve: te oye correr. Quieto te pierde. Coge sus piedras y tíraselas.'],
  cangrejo: ['Cangrejo', 'Por delante rebota todo. Haz que embista contra una peña o dale por detrás.'],
  sapo: ['Sapo', 'Sal del círculo y rueda a través del anillo de tierra. Luego se queda cansado.'],
  jarro: ['Jarro', 'Solo se abre para escupir. Devuélvele una semilla con el escudo en el último momento.'],
  cocuyos: ['Cocuyos', 'Se apartan de la chispa. Un destello los tira al suelo.']
};
/* rondas: de uno en uno primero, mezclas después */
export const RONDAS = [['cangrejo'], ['sapo'], ['cocuyos', 'murcielago'], ['jarro', 'cangrejo'], ['sapo', 'gusano', 'cocuyos']];
