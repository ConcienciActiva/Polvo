// ============================================================
//  LA COMPAÑERA DE VIAJE — la ranita vive encima del alien (Conciencia, 2026-12-30, nota hs8hbt9c). De momento solo en el Taller (👽 Juntos).
//  SITIOS: esfera de la antena, cabeza, hombro, mano, mochila y zapato. Cada sitio es un punto de la piel del alien que se sigue fotograma a fotograma: si él se mueve, ella va pegada.
//  Va de un sitio a otro a saltos (se agacha, vuela rodeando la cabeza y cae). El brazo del alien es el de recoger objetos (TKB) y la telequinesis usa el mismo brillo de la antena (ITEMS.gl).
//  Medidas «UB»: las del cuerpo del alien por dentro (hombros a 52, cabeza a 78, esfera a ~115).
// ============================================================
export const JUNTOS = [['viva', '🌿 Viva'], ['antena', '📡 Antena'], ['cabeza', '🙂 Cabeza'], ['hombro', '💪 Hombro'], ['mano', '✋ Mano'], ['escondite', '🙈 Escondite'], ['zapato', '👟 Zapato'], ['tele', '✨ Telequinesis'], ['besito', '😘 Besito'], ['cosquillas', '🤭 Cosquillas'], ['canta', '🎵 Cantar'], ['saluda', '👋 Saludar'], ['viaje', '🚶 De viaje'], ['corre', '🏃 Correr'], ['siesta', '💤 Siesta']];

export function companera(THREE, v, { g, setAnim }) {
  const A = g.AL, P = g.P, TKB = g.TKB, ANT = g.ANT, I = g.ITEMS, S = .07, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, Y = V(0, 1, 0);
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  const F = new THREE.Group(); F.visible = false; g.scene.add(F);   /* luz de la telequinesis: halo y chispas */
  const gm = new THREE.MeshBasicMaterial({ color: 0x3fdcae, transparent: true, opacity: 0, depthWrite: false }), halo = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), gm.clone()), oct = new THREE.OctahedronGeometry(.32, 0), CH = [...Array(14)].map(() => new THREE.Mesh(oct, gm.clone())); F.add(halo, ...CH);

  /* ---------- los sitios ---------- */
  /* dónde se busca la piel: desde un punto del cuerpo (UB) hacia una dirección; bola = lo redondo que es, en medidas de la rana */
  const BUSCA = { cabeza: { o: [0, 200, 7], bola: 130, cab: 1 }, cab1: { o: [-10, 200, 4], bola: 130, cab: 1 }, cab2: { o: [10, 200, 3], bola: 130, cab: 1 },
    hombro: { o: [-10.6, 57.4, 1.5], bola: 40, en: () => mallas(A.UB, m => !dentro(m, A.head) && !dentro(m, A.pack)) }, mochila: { o: [0, 60.5, -14], bola: 0, en: () => mallas(A.UB, m => m !== A.body && !dentro(m, A.head)) }, zapato: { o: [6, 20, 9], bola: 34, en: () => mallas(A.root, m => !dentro(m, A.UB)) } };
  const dentro = (m, p) => { while (m) { if (m === p) return true; m = m.parent; } return false; }, vista = m => { for (let p = m; p && p !== A.root.parent; p = p.parent) if (!p.visible) return false; return true; };
  const mallas = (r, ok = () => true) => { const L = []; r.traverse(m => { if (m.isMesh && m.material.side !== THREE.BackSide && !m.material.transparent && vista(m) && ok(m)) L.push(m); }); return L; };
  const RC = new THREE.Raycaster(), ANC = {}; RC.layers.enableAll();
  /* en la piel de la cabeza se busca sobre la figura en reposo: si no, con él agachado o girado, el sitio caía en un ojo */
  function reposoCab(b) { const at = A.base, ix = A.body.geometry.index, n = ix ? ix.count : at.length / 3, [x, , z] = b.o, P = i => { const q = (ix ? ix.getX(i) : i) * 3; return [at[q], at[q + 1], at[q + 2], q / 3]; }; let M = null, my = -1e9;
    for (let i = 0; i < n; i += 3) { const p = P(i), q = P(i + 1), r = P(i + 2), D = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2]); if (Math.abs(D) < 1e-9) continue; const u = ((q[2] - r[2]) * (x - r[0]) + (r[0] - q[0]) * (z - r[2])) / D, w = ((r[2] - p[2]) * (x - r[0]) + (p[0] - r[0]) * (z - r[2])) / D, o = 1 - u - w; if (u < 0 || w < 0 || o < 0) continue; const y = u * p[1] + w * q[1] + o * r[1]; if (y > my) { my = y; M = { m: A.body, f: [p[3], q[3], r[3]], bc: V(u, w, o), up: V(0, 1, 0), bola: b.bola, pr: 1 }; } } return M; }
  function ancla(k) { const b = BUSCA[k]; if (b.cab) return ANC[k] = reposoCab(b); const L = b.en(); A.root.updateMatrixWorld(true); RC.ray.origin.copy(A.UB.localToWorld(V(...b.o))); RC.ray.direction.set(0, -1, 0).transformDirection(A.UB.matrixWorld); if (k === 'zapato') { const z = A.shoes[0]; z.getWorldPosition(RC.ray.origin).addScaledVector(frente(t2), 3); RC.ray.origin.y += 9; RC.ray.direction.set(0, -1, 0); } const es = L.map(m => [m.geometry, m.geometry.boundingSphere, m.geometry.boundingBox]); for (const [q] of es) q.boundingSphere = q.boundingBox = null; const h = RC.intersectObjects(L, false)[0]; for (const [q, s, bb] of es) { q.boundingSphere = s; q.boundingBox = bb; }
    if (!h) return ANC[k] = null; const f = h.face, m = h.object, p = h.point.clone().applyMatrix4(m.matrixWorld.clone().invert()), at = m.geometry.attributes.position, T = [f.a, f.b, f.c].map(i => V().fromBufferAttribute(at, i)), bc = THREE.Triangle.getBarycoord(p, ...T, V()) || V(1, 0, 0); return ANC[k] = { m, f: [f.a, f.b, f.c], bc, up: V(0, 1, 0), bola: b.bola, pr: 1 }; }
  const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), x_ = V(), z_ = V(), M_ = new THREE.Matrix4();
  const frente = o => o.set(Math.sin(A.root.rotation.y), 0, Math.cos(A.root.rotation.y));
  const marcoM = (out, p, up, f) => { z_.copy(f).addScaledVector(up, -f.dot(up)).normalize(); x_.crossVectors(up, z_).normalize(); return out.makeBasis(x_, up, z_).setPosition(t5.copy(p).addScaledVector(z_, -v.ZC * S)); };
  /* sitio → matriz de la rana en el mundo; devuelve lo redondo que es */
  function sitioM(k, out) {
    if (k === 'antena') { A.knob.getWorldPosition(t1); t2.set(0, 99.6, 0); A.head.localToWorld(t2); const up = t3.copy(t1).sub(t2).normalize().lerp(Y, .5).normalize(), r = 2.35 * A.knob.getWorldScale(t4).x + .05; t1.addScaledVector(up, r); marcoM(out, t1, up, frente(t4)); return r / S; }
    if (k === 'mano') { const J = A.armJ[0]; t1.copy(J.hd).lerp(J.tip, .75); A.UB.localToWorld(t1); const up = t3.copy(Y), r = 2.75 * A.UB.getWorldScale(t4).x; t1.addScaledVector(up, r + .03); t2.set(0, 78, 2); A.UB.localToWorld(t2); marcoM(out, t1, up, t2.sub(t1).setY(0).normalize()); return r / S; }
    const a = ANC[k] || ancla(k) || ANC.cabeza; if (!a) return 0; const at = a.m.geometry.attributes.position, [p, q, r] = a.f; t1.fromBufferAttribute(at, p); t2.fromBufferAttribute(at, q); t3.fromBufferAttribute(at, r); const n = t4.subVectors(t2, t1).cross(x_.subVectors(t3, t1)).transformDirection(a.m.matrixWorld);
    const P0 = t1.multiplyScalar(a.bc.x).addScaledVector(t2, a.bc.y).addScaledVector(t3, a.bc.z).applyMatrix4(a.m.matrixWorld); if (n.y < 0) n.negate(); n.lerp(Y, k === 'mochila' || k === 'hombro' ? .75 : .25).normalize(); if (a.pr) { a.up.copy(n); a.pr = 0; } else a.up.lerp(n, .25).normalize(); P0.addScaledVector(a.up, .04); marcoM(out, P0, a.up, frente(t2)); return a.bola; }

  /* ---------- la rana: en un sitio, saltando a otro o flotando ---------- */
  const E = { on: false, k: 'viva', t: 0, sitio: null, J: null, sub: null, tele: 0, luz: 0, pl: 0 }, MA = new THREE.Matrix4(), MB = new THREE.Matrix4(), AQ = new THREE.Matrix4(), pa = V(), pb = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), s_ = V(), rp = V(), rq = new THREE.Quaternion();
  const TL = { p: V(), v: V(), q: new THREE.Quaternion(), o: V() }, suena = (e, d) => { if (v.oye) v.oye(e, d); };
  const ve = (k, luego = 'viva', alto = 1) => { if (E.sitio === k && !E.J) { if (v.cual() !== luego) v.anima(luego); return; } const vu = E.J && E.J.t > 0; if (vu) AQ.compose(rp, rq, s_.set(1, 1, 1));   /* a mitad de un salto: sigue desde donde está en el aire */ E.J = { de: vu ? 'aqui' : E.J ? E.J.de : E.sitio, a: k, t: vu ? 0 : -.26, luego, alto, D: 0 }; v.vu = -1; v.anima('aire'); };
  /* rodea la cabeza: lo que el salto se metería dentro, se aparta */
  const aparta = (p, k) => { A.UB.worldToLocal(t1.copy(p)); t1.y -= 79; t1.z -= 2; const R = [27.5, 26, 25], d = Math.sqrt((t1.x / R[0]) ** 2 + (t1.y / R[1]) ** 2 + (t1.z / R[2]) ** 2); if (d < 1) { t1.multiplyScalar(lerp(1, 1 / Math.max(.2, d), k)); t1.y += 79; t1.z += 2; p.copy(A.UB.localToWorld(t1)); } };
  function rana(dt) { let bola = 0; const J = E.J;
    if (J) { J.t += dt; if (J.de === 'aqui') MA.copy(AQ); else if (J.de === 'flota') MA.compose(TL.p, TL.q, s_.set(1, 1, 1)); else bola = sitioM(J.de, MA); MA.decompose(pa, qa, s_); sitioM(J.a, MB); MB.decompose(pb, qb, s_);
      if (!J.D) { J.D = .34 + Math.min(.32, pa.distanceTo(pb) * .011); }
      if (J.t < 0) { rp.copy(pa); rq.copy(qa); v.vu = -1; } else { if (J.t - dt < 0) suena('brinco', { f: .5 }); const u = cl(J.t / J.D); v.vu = u; bola = 0; rp.lerpVectors(pa, pb, u); rp.y += (2.6 + .16 * pa.distanceTo(pb)) * J.alto * 4 * u * (1 - u); aparta(rp, sst(0, .22, u) * sst(0, .22, 1 - u));
        t1.subVectors(pb, pa).setY(0); if (t1.length() > 2.5) { marcoM(M_, pa, Y, t1.normalize()); M_.decompose(t2, qc, s_); } else qc.copy(qa); rq.copy(qa).slerp(qc, sst(0, .25, u)).slerp(qb, sst(.55, 1, u));
        if (u >= 1) { E.sitio = J.a; E.J = null; v.bola = bola = sitioM(J.a, MB); suena('cae', { f: .4 }); v.anima(J.luego); llega(J.a); } } }
    else if (E.sitio === 'flota') { rp.copy(TL.p); rq.copy(TL.q); }
    else if (E.sitio) { bola = sitioM(E.sitio, MA); MA.decompose(pa, qa, s_); rp.copy(pa); rq.copy(qa); }
    v.bola = bola; v.g.position.copy(rp); v.g.quaternion.copy(rq); v.g.scale.setScalar(S); v.g.updateMatrixWorld(true); }
  /* al caer, el alien lo nota: la antena se cimbrea, la cabeza cede, la mano baja un poco */
  const CE = { hp: 0, hv: 0, my: 0, mv: 0 };
  function llega(k) { if (k === 'antena') { ANT.vz -= 26; ANT.vx += 14 * (Math.random() < .5 ? -1 : 1); } else if (k === 'mano') CE.mv -= 34; else if (k !== 'zapato') CE.hv += k === 'mochila' ? .5 : 1.1; }

  /* ---------- el alien: brazo, cabeza y mirada ---------- */
  const B = { k: 0, K: 0, h: V(12, 46, 18), H: V(12, 46, 18), gr: 0, GR: 0, hr: 0, HR: 0, hp: 0, HP: 0, mira: null };
  const PALMA = V(13, 47, 21.5), CARA = V(9.5, 51.5, 27);
  function alien(dt) { const q = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r)); B.k = q(B.k, B.K, 6); B.h.lerp(B.H, 1 - Math.exp(-dt * 7)); B.gr = q(B.gr, B.GR, 9); B.hr = q(B.hr, B.HR, 6); B.hp = q(B.hp, B.HP, 6);
    const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; for (let i = 0; i < n; i++) { CE.hv += (-160 * CE.hp - 16 * CE.hv) * h; CE.hp += CE.hv * h; CE.mv += (-190 * CE.my - 17 * CE.mv) * h; CE.my += CE.mv * h; }
    if (B.k > .004) { TKB.k = Math.min(1, sst(0, 1, B.k) + dt * 3.6); TKB.h.copy(B.h); TKB.h.y += CE.my; TKB.gr = B.gr * 1.12; } TKB.hp = (B.hp + CE.hp) * 1.12; TKB.hr = B.hr * 1.12;
    P.actCd = Math.max(P.actCd || 0, 2); P.idle = 0; if (g.GUST) g.GUST.on = false;
    /* mira hacia la rana: ojos y, si está a un lado, cabeza */
    if (B.mira) { const o = B.mira === 1 ? rp : B.mira; A.head.localToWorld(t2.set(0, 78, 0)); const a = Math.atan2(-(o.x - t2.x), o.z - t2.z); let r = a - P.yaw; r = Math.atan2(Math.sin(r), Math.cos(r)); const dh = Math.hypot(o.x - t2.x, o.z - t2.z), cerca = sst(1.5, 6, dh); r *= cerca; const giro = B.fijo ? 0 : cl(r * .62, -.8, .8); I.mira = [cl(-(r - giro) * 1.6, -1.3, 1.3), cl((o.y - t2.y) / (dh + 5) * 1.25, -.9, .9), giro]; } else I.mira = B.gesto || null; }

  /* ---------- telequinesis ---------- */
  let orb = 0;
  function tele(dt) { if (E.sitio !== 'flota') return; TL.v.addScaledVector(t1.subVectors(TL.o, TL.p), 26 * dt).multiplyScalar(Math.exp(-dt * 7.5)); TL.p.addScaledVector(TL.v, dt); aparta(TL.p, 1); const w = E.t; qa.setFromEuler(new THREE.Euler(.35 * Math.sin(w * 1.3) - .15, A.root.rotation.y + E.gira, .4 * Math.sin(w * .9), 'YXZ')); TL.q.slerp(qa, 1 - Math.exp(-dt * 5)); }
  function luces(dt) { E.luz += ((E.tele ? 1 : 0) - E.luz) * (1 - Math.exp(-dt * 7)); E.pl *= Math.exp(-dt * 7); const L = Math.max(E.luz, E.pl); if (L > .02) I.gl = Math.max(I.gl || 0, Math.min(1, L * .42)); F.visible = E.luz > .02; if (!F.visible) return; const T = E.T += dt; A.knob.getWorldPosition(t1); t2.set(0, 10, 2).multiplyScalar(S).applyQuaternion(rq).add(rp); halo.position.copy(t2); halo.scale.setScalar(1.75 + .14 * Math.sin(T * 9)); halo.material.opacity = .13 * E.luz;
    CH.forEach((m, i) => { if (i < 9) { const u = (i / 9 + T * 1.1) % 1; m.position.lerpVectors(t1, t2, u); m.position.y += Math.sin(u * PI) * 1.8 + .3 * Math.sin(T * 9 + i); m.position.x += .45 * Math.sin(T * 7 + i * 2) * Math.sin(u * PI); m.scale.setScalar(.45 + .55 * Math.sin(u * PI)); m.material.opacity = .85 * E.luz * Math.sin(u * PI); } else { const a = T * 2.6 + i * 1.257, r = 1.9; m.position.set(Math.cos(a) * r, Math.sin(a * 1.7 + i) * .9, Math.sin(a) * r).add(t2); m.scale.setScalar(.42); m.material.opacity = .7 * E.luz; } m.rotation.y = T * 4 + i; }); }
  E.T = 0; E.gira = 0;

  /* ---------- escenas ---------- */
  const reposo = () => { B.K = 0; B.GR = B.HR = B.HP = 0; B.mira = null; B.gesto = null; B.fijo = 0; E.tele = 0; }, en = (t, dt, m, f) => { if (t >= m && t - dt < m) f(); };
  const risa = () => { P.act = { k: 'giggle', t: 0, d: 1.6 }; }, arriba = y => [0, y, 0], mano = (H = PALMA) => { B.K = 1; B.H.copy(H); B.GR = -1; };
  const ESC = {
    antena: { d: 7, f(t, dt) { en(t, dt, .1, () => ve('antena', 'mirar')); B.gesto = t > .3 && t < 4.5 ? arriba(.85) : null; B.HP = t < 4.5 ? -.09 : 0; en(t, dt, 4.4, () => v.anima('viva')); } },
    cabeza: { d: 6.5, f(t, dt) { en(t, dt, .1, () => ve('cabeza', 'mirar')); B.gesto = t > .4 && t < 3.6 ? [.25 * Math.sin(t * 2), .85, 0] : null; en(t, dt, 4, () => v.anima('limpia')); } },
    /* le hace sitio: ladea la cabeza para que quepa */
    hombro: { d: 7, f(t, dt) { B.HR = -.3; B.gesto = t > .5 ? [-1.1, -.35, 0] : null; en(t, dt, .45, () => ve('hombro', 'mirar')); en(t, dt, 3.6, () => v.anima('canta')); } },
    mano: { d: 9, f(t, dt) { mano(t < 3 ? PALMA : CARA); B.mira = 1; B.HP = .1; B.HR = t > 3 ? .1 * Math.sin((t - 3) * 1.4) : 0; en(t, dt, .75, () => ve('mano', 'mirar')); en(t, dt, 3.7, () => v.anima('saluda')); en(t, dt, 6.8, () => v.anima('limpia')); } },
    besito: { d: 7.5, f(t, dt) { mano(t < 2 ? PALMA : t < 4.5 ? CARA : PALMA); B.mira = 1; B.HP = t > 1.9 && t < 3.9 ? .13 : .04; B.HR = t > 4.1 ? .16 * Math.exp(-(t - 4.1) * .6) : 0; en(t, dt, .75, () => ve('mano', 'viva')); en(t, dt, 2.7, () => v.anima('caza')); en(t, dt, 4, () => { risa(); const S = g.SFX && g.SFX(); if (v.oye && S && S.giggle) S.giggle(); }); en(t, dt, 5.2, () => v.anima('canta')); } },
    /* se le mete en la mochila; él la busca a un lado y a otro, y ella vuelve a la antena */
    escondite: { d: 9, f(t, dt) { en(t, dt, .1, () => ve('mochila', 'agacha')); const l = t < 1.3 ? 0 : t < 2.9 ? -1 : t < 4.7 ? 1 : 0; B.gesto = t < 5.4 && t > 1.2 ? [-l * .7, -.1, l * .85] : t >= 5.4 && t < 8 ? arriba(.85) : null; B.HR = l * .08; en(t, dt, 4.1, () => v.anima('agacha')); en(t, dt, 5, () => ve('antena', 'canta')); en(t, dt, 5.9, () => { P.curio = 1; }); } },
    zapato: { d: 7, f(t, dt) { en(t, dt, .1, () => ve('zapato', 'mirar')); B.mira = t > .4 ? 1 : null; B.HP = t > .4 ? .34 : 0; en(t, dt, 3.4, () => v.anima('saluda')); } },
    cosquillas: { d: 7, f(t, dt) { [['cabeza', .1], ['cab1', 1.3], ['cab2', 2.1], ['cab1', 2.9], ['cabeza', 3.7]].forEach(([k, m]) => en(t, dt, m, () => ve(k, 'viva', .6))); B.gesto = t > .5 && t < 5 ? [.5 * Math.sin(t * 4), .8, 0] : null; B.HR = t > 1.2 && t < 4.4 ? .07 * Math.sin(t * 9) : 0; en(t, dt, 1.9, () => { risa(); const S = g.SFX && g.SFX(); if (v.oye && S && S.giggle) S.giggle(); }); en(t, dt, 3.6, risa); } },
    /* cantan: ella pía y la antena se enciende con cada pío; él se mece */
    canta: { d: 10.4, f(t, dt) { en(t, dt, .1, () => ve('antena', 'canta')); const k = sst(.9, 1.6, t) * (1 - sst(9.4, 10.2, t)); B.HR = .13 * k * Math.sin(t * 3.4); B.HP = .05 * k * Math.sin(t * 6.8); B.gesto = k > .1 ? [.35 * Math.sin(t * 3.4), .55, 0] : null; } },
    saluda: { d: 6, f(t, dt) { en(t, dt, .1, () => ve('antena', 'viva')); en(t, dt, 1.3, () => v.anima('saluda')); if (t > 1.1 && t < 4.6) { B.K = 1; B.GR = -1; B.H.set(26 + 3 * Math.sin(t * 9), 63, 13); } else B.K = 0; B.HR = t > 1.1 && t < 4.6 ? .1 : 0; B.gesto = t > 1.1 && t < 4.6 ? [0, .05, 0] : null; } },
    /* la levanta del zapato con la mente, la pasea alrededor de la cabeza y la deja en la palma */
    tele: { d: 14, f(t, dt) { en(t, dt, .05, () => ve('zapato', 'mirar')); t -= 1;
        en(t, dt, .9, () => { if (E.J) { E.sitio = E.J.a; E.J = null; } TL.p.copy(rp); TL.o.copy(rp); TL.q.copy(rq); TL.v.set(0, 0, 0); TL.i = rp.clone(); E.sitio = 'flota'; E.gira = 0; v.anima('flota'); const S = g.SFX && g.SFX(); if (v.oye && S && S.tk) S.tk(true); });
        E.tele = t > .45 && t < 10.2 ? 1 : 0; const vuelta = sst(3.6, 8.2, t), a = PI * 2 * vuelta;
        if (E.sitio === 'flota' && TL.i) { const c = A.UB.localToWorld(t3.set(0, 84, 2)), ry = A.root.rotation.y, R = 16.5, X = R * Math.sin(a + .75), Z = R * Math.cos(a + .75), tb = t < 2 ? .16 * (1 - (t - .9) / 1.1) : 0, s1 = sst(1.9, 3.4, t);
          t4.set(c.x + X * Math.cos(ry) + Z * Math.sin(ry), c.y + 1.2 * Math.sin(t * 1.9) + 3.4 * Math.sin(a) , c.z - X * Math.sin(ry) + Z * Math.cos(ry)); t2.copy(TL.i); t2.y += 3.2 * sst(.9, 1.9, t); t2.x += tb * Math.sin(t * 61); t2.z += tb * Math.cos(t * 53); TL.o.copy(t2).lerp(t4, s1); E.gira = a + 2.2 * sst(8.4, 9.6, t) * 0 + PI * 2 * sst(2.2, 3.6, t);
          const s2 = sst(8.4, 10, t); if (s2 > 0) { sitioM('mano', MB); MB.decompose(pb, qb, s_); pb.y += 1.6 * (1 - sst(9.6, 10.2, t)); TL.o.lerp(pb, s2); } }
        /* la mano abierta va detrás de ella mientras la tiene delante */
        if (t < 8.2) { A.UB.worldToLocal(t1.copy(rp)); if (t1.z < 6) t1.set(30, 62, 14); t1.sub(t2.set(8.2, 52.4, 0)); t1.z = Math.max(9, t1.z); t1.setLength(24).add(t2); t1.x = cl(t1.x, 18, 29); t1.y = cl(t1.y, 38, 58); B.K = t > .2 ? 1 : 0; B.H.copy(t1); B.GR = -1; } else mano();
        en(t, dt, 10.2, () => { E.J = null; E.sitio = 'mano'; TL.i = null; v.anima('saluda'); llega('mano'); suena('cae', { f: .3 }); }); B.mira = 1; B.HP = t > 9 ? .1 : 0; B.HR = .06 * Math.sin(t * 1.2); } },
    viaje: { d: 1e9, mov: 'walk', f(t, dt) { en(t, dt, .1, () => ve('cabeza', 'viva')); const q = t % 14; en(q, dt, 7, () => ve('antena', 'mirar')); if (t > 14) en(q, dt, .1, () => ve('cabeza', 'viva')); B.gesto = q > 7.2 && q < 9 ? arriba(.8) : null; } },
    corre: { d: 1e9, mov: 'run', f(t, dt) { en(t, dt, .1, () => ve('mochila', 'agacha')); } },
    siesta: { d: 1e9, mov: 'sit', f(t, dt) { en(t, dt, .1, () => ve('cabeza', 'viva')); en(t, dt, 3, () => v.anima('duerme')); if (t > 4) P.sleep = Math.min(1, (P.sleep || 0) + dt * .5); } } };
  const VIDA = ['antena', 'canta', 'mano', 'cosquillas', 'tele', 'hombro', 'escondite', 'zapato', 'besito', 'saluda']; let iv = 0;
  /* qué encuadra la cámara: punto del cuerpo (UB) y distancia */
  const VE = { viva: [0, 78, 5, 92], antena: [0, 104, 4, 44], cabeza: [0, 98, 6, 46], hombro: [-4, 66, 6, 50], mano: [6, 70, 14, 56], besito: [6, 70, 14, 52], escondite: [0, 80, 0, 74], zapato: [0, 45, 6, 96], tele: [0, 62, 4, 108], cosquillas: [0, 92, 4, 58], canta: [0, 95, 4, 56], saluda: [6, 86, 6, 72], viaje: [0, 62, 0, 100], corre: [0, 62, 0, 108], siesta: [0, 55, 0, 92] };
  function escena(k) { const ant = E.sub; reposo(); if (E.sitio === 'flota' && !E.J) { ve('mano'); mano(); } E.sub = k; E.t = 0; const m = ESC[k].mov || 'idle'; if (E.mov !== m) { E.mov = m; setAnim(m); } if (ant === 'siesta') P.sleep = 0; }
  function anima(k) { if (k !== 'viva' && !ESC[k]) return; E.k = k; if (k === 'viva') { iv = 0; escena(VIDA[0]); } else escena(k); }
  function paso(dt) { if (!E.on) return; dt = Math.min(.05, dt); if (dt > 0) { E.t += dt; reposoSuave(); ESC[E.sub].f(E.t, dt); if (E.t > ESC[E.sub].d) { if (E.k === 'viva') { iv = (iv + 1) % VIDA.length; escena(VIDA[iv]); } else escena(E.k); } }
    /* con ella en la mano, la mano no se retira hasta que haya saltado */ if (E.sitio === 'mano' && !(E.J && E.J.t > .05) || E.J && E.J.a === 'mano') { if (!B.K) { B.K = 1; B.GR = -1; } }
    A.root.updateMatrixWorld(true); tele(dt); rana(dt); v.atiende(E.sitio === 'mano' ? A.UB.localToWorld(t1.set(0, 76, 24)).clone() : null); v.paso(dt); alien(dt); luces(dt); }
  const reposoSuave = () => { B.K = 0; B.GR = 0; B.HR = 0; B.HP = 0; B.mira = null; B.gesto = null; E.tele = 0; };
  const oyeRana = ev => { if (ev === 'ranita' && E.on && E.sub === 'canta') E.pl = .8; };
  function pon(on) { E.on = on; if (on) { for (const k in ANC) delete ANC[k]; for (const k in BUSCA) ancla(k);   /* con él de pie y quieto */ v.tam(true); E.J = null; E.sitio = 'antena'; E.mov = null; anima('viva'); A.root.updateMatrixWorld(true); v.paso(.001); } else { reposo(); I.mira = null; F.visible = false; E.luz = 0; if (E.mov !== 'idle') setAnim('idle'); P.sleep = 0; v.tam(false); v.g.position.set(0, 0, 0); } }
  const foco = k => { const [x, y, z, d] = VE[k] || VE.viva; A.root.updateMatrixWorld(true); const p = A.UB.localToWorld(V(x, y, z)); return { x: p.x, y: p.y, z: p.z, d }; };
  return { clips: JUNTOS, anima, paso, pon, foco, oyeRana, cual: () => E.k, activa: () => E.on, E, B, VE, ESC, ANC, quita() { if (E.on) pon(false); g.scene.remove(F); } };
}
