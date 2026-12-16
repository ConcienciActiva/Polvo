// ============================================================
//  VARIANTES DEL TALLER — otros diseños para probar puestos en el alien
//  Calzado y mochila: se eligen arriba (👟 / 🎒) y se ven andando, corriendo y con la tapa abierta.
//  Los diseños de antes se quedan siempre en la lista. Solo cambian el Taller: el juego y lo esculpido no se tocan
//  (las piezas nuevas no entran en la lista de piezas, así lo guardado sigue valiendo).
// ============================================================
export const TIPOS = [
  ['calzado', '👟', [['lona', 'Zapatillas de lona (las de ahora)'], ['slipon', 'Slip-on azul, suela gorda'], ['calcetin', 'Calcetín con suela ondulada (tu imagen)']]],
  ['mochila', '🎒', [['roja', 'Mochila roja (la de ahora)'], ['capsula', 'Cápsula magnética con ojos']]]];
const KEY = 'polvo-taller-var';

export function crear({ THREE, g }) {
  const A = g.AL, C = g.C, AEM = g.AEM ?? .3, LA = g.L_ALIEN ?? 1, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const back = o => o.isMesh && o.material && o.material.side === THREE.BackSide;
  const base = (() => { const m = A.knob.userData.tlM0 || A.knob.material; return m; })();
  const hb = (() => { const h = A.knob.children.find(back); return h.userData.tlH0 || h.material; })();
  const MC = new Map();
  const mat = c => { if (!MC.has(c)) { const m = base.clone(); if (Object.prototype.hasOwnProperty.call(base, 'onBeforeCompile')) m.onBeforeCompile = base.onBeforeCompile;
      m.color.setHex(c); if (m.emissive) m.emissive.setHex(c).multiplyScalar(AEM); MC.set(c, m); } return MC.get(c); };
  const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
  const part = (geo, c, par, hull = true) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.layers.set(LA); m.castShadow = hull; m.receiveShadow = true; par.add(m);
    if (hull) { const h = new THREE.Mesh(geo, hb); h.layers.set(LA); m.add(h); } return m; };
  const tag = o => { o.traverse(q => { q.userData.tlOv = 1; q.userData.tlVar = 1; }); return o; };

  /* ---------------- 👟 slip-on: lona azul sin cordones, suela blanca gorda y redonda, forro naranja, cinta elástica blanca y tirador en el talón ---------------- */
  const wdF = u => 3.55 + .6 * Math.max(0, 1 - ((u - .3) / .95) ** 2), SPR = Z => { const t = Math.max(0, (Z - 9.5) / 4); return t * t; };
  const upH = u => { const tq = Math.max(0, (u - .4) / .6); return (2.15 + .95 * Math.max(0, (.3 - u) / 1.3)) * (1 - .45 * tq * tq); };
  function upper() { const G = new THREE.SphereGeometry(1, 48, 30), q = G.attributes.position;
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), u = q.getZ(k), Z = 3.6 + u * 8.45;
      q.setXYZ(k, x * wdF(u) * .97 * (y > 0 ? 1 - .16 * y * y : 1), -3.3 + (y > 0 ? y * upH(u) : y * 1.1) + SPR(Z), Z); }
    G.computeVertexNormals(); return G; }
  function sole(yb, ytH, ytT, sc) { const G = new THREE.SphereGeometry(1, 64, 24), q = G.attributes.position;
    for (let k = 0; k < q.count; k++) { let x = q.getX(k), y = q.getY(k), z = q.getZ(k); const rr = Math.sqrt(Math.max(1e-9, 1 - y * y)), nr = Math.abs(y) <= .45 ? 1 : rr / .893;
      if (rr > 1e-4) { x *= nr / rr; z *= nr / rr; }
      const Z = 3.6 + z * 8.6 * sc, yt = typeof ytH === 'function' ? ytH(z) : ytH + (ytT - ytH) * Math.max(0, z), t = Math.max(0, Math.min(1, (y + .75) / 1.5));
      q.setXYZ(k, x * wdF(z) * 1.08 * sc, yb + (yt - yb) * t + SPR(Z) * (.55 + .45 * t), Z); }
    G.computeVertexNormals(); return G; }
  /* aro de tela alrededor del tobillo: la altura del borde cambia alrededor (alto delante y detrás, bajo a los lados) */
  function aro(rx, rz, cz, prof, flip) { const N = 56, M = prof.length, P = [], I = [];
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a);
      for (const [dr, yf] of prof) P.push(sa * (rx + dr), yf(a), cz + ca * (rz + dr)); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; if (flip) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); return G; }
  /* 👟 calcetín (como la imagen de Conciencia): cuello alto de tela que sube delante y detrás, presilla en la lengüeta,
     suela gorda de dos capas onduladas (más alta en el talón) y puntera de goma que sube por delante */
  function calcetin() { const sh = new THREE.Group(), CZ0 = -1.1, RX = 2.95, RZ = 3.45;
    const top = a => { const c = Math.cos(a); return -.25 + 2.5 * Math.max(0, c) ** 2 + 2.3 * Math.max(0, -c) ** 2.4; }, Y0 = () => -2.7;
    part(upper(), C.blue, sh);
    part(aro(RX, RZ, CZ0, [[.55, Y0], [.55, a => top(a) - .35], [.42, a => top(a) - .06], [.22, a => top(a) + .04], [.02, a => top(a) - .12], [.02, a => top(a) - .45]], false), C.blue, sh);
    { const lm = mat(0xf39a3b).clone(); lm.side = THREE.DoubleSide; part(aro(RX, RZ, CZ0, [[.03, a => top(a) - .4], [.03, () => -.9]], false), lm, sh, false); }
    part(new THREE.SphereGeometry(1, 24, 10).scale(RX, .25, RZ).translate(0, -.75, CZ0), 0xc96a26, sh, false);
    /* presilla de la lengüeta */
    part(new THREE.SphereGeometry(1, 14, 10).scale(.85, 1.05, .22).rotateX(.25).translate(0, top(0) - .55, CZ0 + RZ + .72), 0x2f6fb0, sh);
    /* suela ondulada: capa de arriba (sube en el talón, baja en el centro, vuelve a subir un poco en la punta) y capa de abajo más ancha */
    const wave = z => { const t = Math.max(0, Math.min(1, (z - .6) / .4)); return -2.7 - 1.35 * Math.exp(-(((z - .05) / .5) ** 2)) + .6 * t * t * (3 - 2 * t); };
    part(sole(-6.1, wave, 0, 1.035), 0xf7f7f5, sh);
    part(sole(-6.1, z => wave(z) - 1.15, 0, 1.075), 0xf7f7f5, sh);
    part(sole(-6.08, () => -5.6, 0, 1.08), 0xd3d8de, sh, false);
    /* la capa de arriba sube por la punta: hace de puntera de goma */
    return tag(sh); }
  function zapato() { const sh = new THREE.Group();
    part(upper(), C.blue, sh);
    part(sole(-6.1, -3.6, -4.05, 1.04), 0xf7f7f5, sh);
    part(sole(-6.08, -5.55, -5.6, 1.047), 0xd3d8de, sh, false); /* franja de goma abajo, sin contorno propio */
    /* forro naranja que asoma por la boca y el hueco de dentro */
    part(new THREE.TorusGeometry(2.55, .5, 14, 44).rotateX(Math.PI / 2).scale(1.2, 1, 1.12).translate(0, -.5, -1.5), 0xf39a3b, sh);
    part(new THREE.SphereGeometry(1, 20, 10).scale(2.9, .3, 2.7).translate(0, -.7, -1.5), 0xc96a26, sh, false);
    /* cinta elástica blanca que cruza el empeine */
    { const z0 = 4.1, u = (z0 - 3.6) / 8.45, wd = wdF(u) * .97, H = upH(u), pts = [];
      for (let a = -.32; a <= Math.PI + .32; a += .12) { const s = Math.sin(a), c = Math.cos(a), y = s > 0 ? s * H : s * 1.1;
        pts.push(V(c * wd * (s > 0 ? 1 - .16 * s * s : 1) * 1.03, -3.3 + y * 1.04 + .02, 0)); }
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .36, 10).scale(1, 1, 2.3).translate(0, SPR(z0), z0), C.white, sh); }
    /* costura de la lona alrededor, justo encima de la suela */
    { const pts = []; for (let a = 0; a <= Math.PI * 2 + .01; a += .1) { const u = Math.sin(a), Z = 3.6 + u * 8.45 * 1.0; pts.push(V(Math.cos(a) * wdF(u) * .985, -3.25 + SPR(Z), Z)); }
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, .1, 6, true), 0x2f5f99, sh, false); }
    /* tirador del talón */
    part(new THREE.SphereGeometry(1, 14, 10).scale(.75, .95, .3).rotateX(-.25).translate(0, -.1, -4.85), C.white, sh);
    return tag(sh); }

  /* ---------------- 🎒 cápsula magnética: flota pegada a la espalda por dos imanes, tiene una pantalla con ojos
     que parpadean y te miran, y al abrirla se separa en piezas que flotan y enseñan el núcleo de luz ---------------- */
  const CY = 44, CZ = -17.3, HW = 9.4, HH = 11.6, HD = 5.9, CYAN = 0x6ff3ff;
  const shell = s => { const G = new THREE.SphereGeometry(1, 36, 28), p = G.attributes.position, f = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), eg = 1 - .13 * y; let X = f(p.getX(i), .55) * HW * eg; X = s > 0 ? Math.max(X, .18) : Math.min(X, -.18);
      p.setXYZ(i, X, CY + f(y, .7) * HH, CZ + f(p.getZ(i), .55) * HD * eg); }
    G.computeVertexNormals(); return G; };
  function mochila() { const R = new THREE.Group(), T = { R };
    /* núcleo de luz (dentro; se ve al abrir) */
    T.core = part(new THREE.CapsuleGeometry(2.3, 12, 8, 20), glow(CYAN), R, false); T.core.position.set(0, CY, CZ);
    T.spine = new THREE.Group(); R.add(T.spine); for (const dy of [-8.6, 8.6]) part(new THREE.CylinderGeometry(3.2, 3.2, 1.3, 20).translate(0, CY + dy, CZ), 0x2d3642, T.spine);
    /* las dos mitades de la carcasa, rojas, con una franja blanca y un "imán" redondo a cada lado */
    T.half = [1, -1].map(s => { const H = new THREE.Group(); R.add(H); part(shell(s), C.red, H);
      part(new THREE.CylinderGeometry(2.7, 2.7, 1.1, 28).rotateZ(Math.PI / 2).translate(s * (HW * .97 + .25), CY - 1.5, CZ), C.white, H);
      part(new THREE.CylinderGeometry(1.4, 1.4, .3, 24).rotateZ(Math.PI / 2).translate(s * (HW * .97 + .85), CY - 1.5, CZ), glow(CYAN), H, false);
      { const m = new THREE.Mesh(shell(s)), rc = new THREE.Raycaster(), pts = []; for (let y = CY - HH * .62; y <= CY + HH * .66; y += 1.1) { rc.set(V(s * 6.6, y, CZ - 30), V(0, 0, 1)); const h = rc.intersectObject(m)[0]; if (h) pts.push(h.point.addScaledVector(h.face.normal, .12)); }
        if (pts.length > 3) part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .42, 8), C.white, H); m.geometry.dispose(); }
      H.userData.s = s; return H; });
    /* pantalla con cara, en la cara de atrás (la que ve la cámara) */
    const F = T.face = new THREE.Group(); R.add(F); const FZ = CZ - HD - .55;
    part(new THREE.SphereGeometry(1, 28, 18).scale(6.3, 4.7, 1).translate(0, CY + 3, FZ + .45), 0x1b2531, F);
    T.eyes = [1, -1].map(s => { const E = new THREE.Group(); E.position.set(s * 2.3, CY + 3.3, FZ - .45); F.add(E);
      const o = part(new THREE.SphereGeometry(1, 18, 12).scale(1.05, 1.55, .3), glow(CYAN), E, false);
      const h = part(new THREE.TorusGeometry(1.05, .3, 8, 18, Math.PI), glow(CYAN), E, false); h.visible = false;
      return { E, o, h, s }; });
    T.mouth = part(new THREE.TorusGeometry(.75, .18, 6, 14, Math.PI).rotateZ(Math.PI), glow(CYAN), F, false); T.mouth.position.set(0, CY + 1.2, FZ - .45);
    for (const s of [1, -1]) part(new THREE.SphereGeometry(1, 12, 8).scale(.75, .45, .2).translate(s * 3.9, CY + 1.7, FZ - .4), glow(0xff8fa8, .7), F, false);
    /* antenita con luz (como la del alien) y propulsor abajo */
    T.ant = new THREE.Group(); T.ant.position.set(3.2, CY + HH - .8, CZ); T.half[0].add(T.ant); /* va con la mitad derecha: al abrir se aparta de la pantalla */
    part(new THREE.CylinderGeometry(.28, .35, 3.6, 8).translate(0, 1.8, 0), 0x2d3642, T.ant);
    T.bulb = part(new THREE.SphereGeometry(.95, 14, 10).translate(0, 3.9, 0), glow(CYAN), T.ant);
    part(new THREE.CylinderGeometry(2.2, 3.1, 2.2, 20).translate(0, CY - HH - .2, CZ), 0x8b95a1, R);
    T.jet = part(new THREE.CircleGeometry(1.9, 20).rotateX(Math.PI / 2).translate(0, CY - HH - 1.35, CZ), glow(CYAN, .85), R, false);
    /* imanes: dos en la mochila y dos en la espalda del alien, con anillos de campo que van de unos a otros */
    for (const s of [1, -1]) { part(new THREE.CylinderGeometry(1.9, 1.9, .8, 24).rotateX(Math.PI / 2).translate(s * 4.4, CY + 1, CZ + HD + .15), 0xa9b2bc, R);
      part(new THREE.CylinderGeometry(.9, .9, .2, 20).rotateX(Math.PI / 2).translate(s * 4.4, CY + 1, CZ + HD + .6), glow(CYAN), R, false); }
    T.rings = []; for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const m = part(new THREE.TorusGeometry(1.5, .13, 6, 24), glow(CYAN, .6), R, false); m.position.set(s * 4.4, CY + 1, 0); m.userData.k = k / 3; T.rings.push(m); }
    T.back = new THREE.Group(); for (const s of [1, -1]) { part(new THREE.CylinderGeometry(1.9, 1.9, .7, 24).rotateX(Math.PI / 2).translate(s * 4.4, CY + 1, -8.6), 0xa9b2bc, T.back);
      part(new THREE.CylinderGeometry(.9, .9, .2, 20).rotateX(Math.PI / 2).translate(s * 4.4, CY + 1, -9.15), glow(CYAN), T.back, false); }
    tag(R); tag(T.back); return T; }

  /* ---------------- poner y quitar ---------------- */
  const ST = { calzado: 'lona', mochila: 'roja', t: 0, open: 0, blink: 2, bl: 0 };
  try { Object.assign(ST, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const SH = {}; let MO = null;
  const straps = () => A.UB.children.filter(o => o.isMesh && !o.userData.tlVar && ((o.material.color && (o.userData.tlC0 ?? o.material.color.getHex()) === C.red) || (A.strapG && A.strapG.includes(o.geometry))));
  function aplicar() {
    const ZK = { slipon: zapato, calcetin }, k = ST.calzado, f = ZK[k];
    if (f && !SH[k]) SH[k] = A.shoes.map(s => { const z = f(); s.parent.add(z); return z; });
    for (const [q, L] of Object.entries(SH)) L.forEach(z => z.visible = q === k); A.shoes.forEach(s => s.visible = !f);
    const cap = ST.mochila === 'capsula';
    if (cap && !MO) { MO = mochila(); A.pack.parent.add(MO.R); A.UB.add(MO.back); }
    if (MO) { MO.R.visible = MO.back.visible = cap; } A.pack.visible = !cap; for (const o of straps()) o.visible = !cap;
    sync(); }
  function elegir(tipo, id) { ST[tipo] = id; try { localStorage.setItem(KEY, JSON.stringify({ calzado: ST.calzado, mochila: ST.mochila })); } catch (e) {} aplicar(); }
  /* las piezas nuevas copian el sitio de las de antes justo antes de dibujar (pisan igual y la mochila se mece con la misma inercia) */
  function sync() {
    for (const L of Object.values(SH)) if (L[0].visible) L.forEach((z, i) => { const s = A.shoes[i]; z.position.copy(s.position); z.quaternion.copy(s.quaternion); z.scale.copy(s.scale); });
    if (MO && MO.R.visible) { const T = MO, k = ST.open, t = ST.t, hov = .35 * Math.sin(t * 2.3);
      T.R.position.copy(A.pack.position); T.R.quaternion.copy(A.pack.quaternion); T.R.position.y += hov; T.R.position.z += .25 * Math.sin(t * 1.7);
      T.half.forEach(H => { const s = H.userData.s; H.position.set(s * 4.2 * k, -.6 * k, .3 * k); });
      T.face.position.set(0, 10.5 * k, -1.2 * k);
      T.core.scale.setScalar(.75 + .25 * k + .04 * Math.sin(t * 6)); T.spine.visible = k > .02;
      T.bulb.material.color.setHSL(.51, .9, .6 + .18 * Math.max(0, Math.sin(t * 3)));
      T.jet.material.opacity = .55 + .3 * Math.sin(t * 9) + .1 * Math.sin(t * 23);
      for (const m of T.rings) { const f = (t * .9 + m.userData.k) % 1; m.position.z = (CZ + HD + .6) + f * (-8.9 - (CZ + HD + .6)); m.scale.setScalar(.7 + .5 * f); m.material.opacity = .65 * Math.sin(f * Math.PI) * (1 - k); }
      /* ojos: parpadean, miran a la cámara y, abierta, ponen cara contenta */
      const bl = ST.bl > 0 ? Math.max(.08, Math.abs(ST.bl - .07) / .07) : 1, happy = k > .5;
      let lx = 0, ly = 0; if (ST.cam) { const p = T.face.worldToLocal(ST.cam.position.clone()), d = p.sub(V(0, CY + 3, CZ - HD)).normalize(); lx = Math.max(-1, Math.min(1, -d.x * 1.4)) * .75; ly = Math.max(-1, Math.min(1, d.y * 1.4)) * .5; }
      T.eyes.forEach(e => { e.o.visible = !happy; e.h.visible = happy; e.E.position.x = e.s * 2.3 - lx * (happy ? 0 : 1); e.E.position.y = CY + 3.3 + ly * (happy ? 0 : 1); e.o.scale.y = bl; });
      T.mouth.scale.setScalar(happy ? 1.5 : 1); } }
  function paso(dt, camera, abierta) { ST.t += dt; ST.cam = camera; ST.open += ((abierta ? 1 : 0) - ST.open) * Math.min(1, dt * 5);
    ST.blink -= dt; if (ST.blink <= 0) { ST.bl = .14; ST.blink = 2.2 + Math.random() * 3; } if (ST.bl > 0) ST.bl = Math.max(0, ST.bl - dt);
    if (window.__tpost !== hook) { prev = window.__tpost; window.__tpost = hook; } }
  let prev = window.__tpost; const hook = () => { prev && prev(); sync(); }; window.__tpost = hook;
  aplicar();
  return { elegir, paso, estado: () => ({ calzado: ST.calzado, mochila: ST.mochila }) };
}
