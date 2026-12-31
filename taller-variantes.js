// ============================================================
//  VARIANTES DEL TALLER — otros diseños para probar puestos en el alien
//  Calzado y mochila: se eligen arriba (👟 / 🎒) y se ven andando, corriendo y con la tapa abierta.
//  Los diseños de antes se quedan siempre en la lista. Solo cambian el Taller: el juego y lo esculpido no se tocan
//  (las piezas nuevas no entran en la lista de piezas, así lo guardado sigue valiendo).
// ============================================================
import * as TRAJES from './taller-trajes.js';
import * as TEX from './taller-texturas.js';
export const TIPOS = [
  ['calzado', '👟', [['lona', 'Zapatillas de lona (las de ahora)'], ['slipon', 'Slip-on azul, suela gorda'], ['calcetin', 'Calcetín con suela ondulada (tu imagen)']]],
  ['mochila', '🎒', [['roja', 'Mochila roja (la de ahora)'], ['capsula', 'Cápsula magnética con ojos'], ['dialmag', 'Roja con dial, magnética (flota)'], ['blanca', 'Blanca y azul (referencia de Jancel)'], ['blancamag', 'Blanca magnética (flota, sin correas)']]],
  ['traje', '🧑‍🚀', TRAJES.LISTA], ['piel', '🎨', TEX.PIEL], ['tela', '🧵', TEX.TELA]];
const KEY = 'polvo-taller-var';

export function crear({ THREE, g }) {
  const A = g.AL, C = g.C, AEM = g.AEM ?? .3, LA = g.L_ALIEN ?? 1, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const back = o => o.isMesh && o.material && o.material.side === THREE.BackSide;
  const base = (() => { const m = A.knob.userData.tlM0 || A.knob.material; return m; })();
  const hb = (() => { const h = A.knob.children.find(back); return h.userData.tlH0 || h.material; })();
  const shm = (() => { for (const c of A.shoes[0].children) { const h = c.children.find(back); if (h && c.geometry.attributes.hk) return h.userData.tlH0 || h.material; } return hb; })();
  /* contorno fino para los zapatos (nota de Jancel: "un poco menos gruesos que los del alien"): el mismo casco con menos grosor en el mundo (.5 → .3) y en pantalla (×.65) */
  const hbF = hb.clone(); hbF.onBeforeCompile = (sh, r) => { hb.onBeforeCompile(sh, r);
    sh.vertexShader = sh.vertexShader.replace('normal*.5;', 'normal*.3;').replace("-.5*sc)*(1.)", '-.3*sc)*(.65)'); };
  hbF.customProgramCacheKey = () => 'casco-fino-zapatos';
  const MC = new Map();
  const mat = c => { if (!MC.has(c)) { const m = base.clone(); if (Object.prototype.hasOwnProperty.call(base, 'onBeforeCompile')) m.onBeforeCompile = base.onBeforeCompile;
      m.color.setHex(c); if (m.emissive) m.emissive.setHex(c).multiplyScalar(AEM); MC.set(c, m); } return MC.get(c); };
  const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
  const part = (geo, c, par, hull = true) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.layers.set(LA); m.castShadow = hull; m.receiveShadow = true; par.add(m);
    if (hull) { const h = new THREE.Mesh(geo, hb); h.layers.set(LA); m.add(h); } return m; };
  /* la misma pieza con una textura de taller-texturas.js encima: aclara u oscurece su color, sin cambiarlo */
  const conTx = (m0, id, cy = 0) => { const m = m0.clone(), kf = Object.prototype.hasOwnProperty.call(m0, 'customProgramCacheKey') ? m0.customProgramCacheKey.call(m0) : 'base'; m.onBeforeCompile = (sh, r) => { if (m0.onBeforeCompile) m0.onBeforeCompile(sh, r); TEX.mete(sh, id, { uTR: { value: 9 }, uTZ: { value: cy } }); };
    m.customProgramCacheKey = () => kf + '|pieza:' + id; return m; };
  const aQ = m => { TEX.reposo({ THREE, A }, m); return m; };
  /* normales seguidas en una malla de caras sueltas: junta las de los triángulos que se tocan si giran menos de 40°, así un brillo resbala por la curva sin escalones y los cantos vivos se quedan */
  const suaviza = m => { const G = m.geometry, P = G.attributes.position, N = G.attributes.normal, n = P.count; if (G.index) return m; const F = new Float32Array(n), Q = new Map(), a = V(), b = V(), c = V(), o = V(), K = Math.cos(40 * Math.PI / 180), f = N.array.slice();
    for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); F[i] = F[i + 1] = F[i + 2] = b.cross(c).length(); }
    for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 200)).join(); Q.has(k) ? Q.get(k).push(i) : Q.set(k, [i]); }
    for (const L of Q.values()) for (const i of L) { o.set(0, 0, 0); for (const j of L) if (f[i * 3] * f[j * 3] + f[i * 3 + 1] * f[j * 3 + 1] + f[i * 3 + 2] * f[j * 3 + 2] > K) o.addScaledVector(a.fromArray(f, j * 3), F[j]); if (o.lengthSq() > 1e-12) { o.normalize(); N.setXYZ(i, o.x, o.y, o.z); } }
    N.needsUpdate = true; return m; };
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
  /* el pie del alien cae en z≈0,6 con unas 2,5 de radio: el talón se acorta (lo de detrás de z=0 se encoge) para que no sobre zapato por detrás */
  const KT = .66, zq = Z => Z < 0 ? Z * KT : Z;
  const sq = G => { const q = G.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, zq(q.getZ(i))); G.computeVertexNormals(); return G; };
  /* una sola pieza: el contorno de la tela se apaga donde entra en la suela (yt(Z) = alto de la suela), como en la zapatilla del juego;
     así no queda una raya entre la tela y la suela */
  const uno = (m, yt) => { const G = m.geometry, q = G.attributes.position, hk = new Float32Array(q.count);
    for (let i = 0; i < q.count; i++) { const f = Math.max(0, Math.min(1, (q.getY(i) - yt(q.getZ(i)) - .15) / .6)); hk[i] = f * f * (3 - 2 * f); }
    G.setAttribute('hk', new THREE.BufferAttribute(hk, 1)); const h = m.children.find(back); if (h) h.material = shm; return m; };
  /* aro de tela alrededor del tobillo: la altura del borde cambia alrededor (alto delante y detrás, bajo a los lados) */
  function aro(rx, rz, cz, prof, flip) { const N = 56, M = prof.length, P = [], I = [];
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a);
      for (const [dr, yf] of prof) P.push(sa * (rx + dr), yf(a), cz + ca * (rz + dr)); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; if (flip) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); return G; }
  /* 👟 calcetín (como la imagen de Conciencia): cuello alto de tela que sube delante y detrás, presilla en la lengüeta,
     suela gorda de dos capas onduladas (más alta en el talón) y puntera de goma que sube por delante */
  function calcetin() { const sh = new THREE.Group(), CZ0 = .45, RX = 2.95, RZ = 3.1, CUERO = conTx(mat(C.blue), 't-cuero'), CUERO2 = conTx(mat(0x2f6fb0), 't-cuero');   /* cuero gastado (nota de Jancel 2w6gtqx4); la suela sigue de goma */
    const top = a => { const c = Math.cos(a); return -.25 + 2.5 * Math.max(0, c) ** 2 + 2.3 * Math.max(0, -c) ** 2.4; }, Y0 = () => -2.7;
    const zu = Z => Z < 0 ? Z / KT : Z, upTop = Z => -3.3 + upH((zu(Z) - 3.6) / 8.45) * .8 + SPR(zu(Z));
    const UP = aQ(part(sq(upper()), CUERO, sh));
    /* el cuello sale de la tela sin raya: su contorno se apaga por debajo de la tela */
    uno(aQ(part(aro(RX, RZ, CZ0, [[.55, Y0], [.55, a => top(a) - .35], [.42, a => top(a) - .06], [.22, a => top(a) + .04], [.02, a => top(a) - .12], [.02, a => top(a) - .45]], false), CUERO, sh)), upTop);
    { const lm = mat(0xf39a3b).clone(); lm.side = THREE.DoubleSide; part(aro(RX, RZ, CZ0, [[.03, a => top(a) - .4], [.03, () => -.9]], false), lm, sh, false); }
    part(new THREE.SphereGeometry(1, 24, 10).scale(RX, .25, RZ).translate(0, -.75, CZ0), 0xc96a26, sh, false);
    /* presilla de la lengüeta */
    aQ(part(new THREE.SphereGeometry(1, 14, 10).scale(.85, 1.05, .22).rotateX(.25).translate(0, top(0) - .55, CZ0 + RZ + .72), CUERO2, sh));
    /* suela ondulada: capa de arriba (sube en el talón, baja en el centro, vuelve a subir un poco en la punta) y capa de abajo más ancha */
    const wave = z => { const t = Math.max(0, Math.min(1, (z - .6) / .4)); return -2.7 - 1.35 * Math.exp(-(((z - .05) / .5) ** 2)) + .6 * t * t * (3 - 2 * t); };
    part(sq(sole(-6.1, wave, 0, 1.035)), 0xf7f7f5, sh);
    part(sq(sole(-6.1, z => wave(z) - 1.15, 0, 1.075)), 0xf7f7f5, sh);
    part(sq(sole(-6.08, () => -5.6, 0, 1.08)), 0xd3d8de, sh, false);
    uno(UP, Z => wave((zu(Z) - 3.6) / (8.6 * 1.035)) + SPR(zu(Z)));
    /* la capa de arriba sube por la punta: hace de puntera de goma */
    return tag(sh); }
  function zapato() { const sh = new THREE.Group(), zu = Z => Z < 0 ? Z / KT : Z;
    uno(part(sq(upper()), C.blue, sh), Z => -3.6 - .45 * Math.max(0, (zu(Z) - 3.6) / (8.6 * 1.04)) + SPR(zu(Z)));
    part(sq(sole(-6.1, -3.6, -4.05, 1.04)), 0xf7f7f5, sh);
    part(sq(sole(-6.08, -5.55, -5.6, 1.047)), 0xd3d8de, sh, false); /* franja de goma abajo, sin contorno propio */
    /* forro naranja que asoma por la boca y el hueco de dentro */
    part(new THREE.TorusGeometry(2.55, .5, 14, 44).rotateX(Math.PI / 2).scale(1.2, 1, 1.12).translate(0, -.5, .5), 0xf39a3b, sh);
    part(new THREE.SphereGeometry(1, 20, 10).scale(2.9, .3, 2.7).translate(0, -.7, .5), 0xc96a26, sh, false);
    /* cinta elástica blanca que cruza el empeine */
    { const z0 = 4.1, u = (z0 - 3.6) / 8.45, wd = wdF(u) * .97, H = upH(u), pts = [];
      for (let a = -.32; a <= Math.PI + .32; a += .12) { const s = Math.sin(a), c = Math.cos(a), y = s > 0 ? s * H : s * 1.1;
        pts.push(V(c * wd * (s > 0 ? 1 - .16 * s * s : 1) * 1.03, -3.3 + y * 1.04 + .02, 0)); }
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .36, 10).scale(1, 1, 2.3).translate(0, SPR(z0), z0), C.white, sh); }
    /* costura de la lona alrededor, justo encima de la suela */
    { const pts = []; for (let a = 0; a <= Math.PI * 2 + .01; a += .1) { const u = Math.sin(a), Z = 3.6 + u * 8.45 * 1.0; pts.push(V(Math.cos(a) * wdF(u) * .985, -3.25 + SPR(Z), zq(Z))); }
      part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, .1, 6, true), 0x2f5f99, sh, false); }
    /* tirador del talón */
    part(new THREE.SphereGeometry(1, 14, 10).scale(.75, .95, .3).rotateX(-.25).translate(0, -.1, zq(-4.85) - .05), C.white, sh);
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


  /* ---------------- 🎒 blanca y azul (rehecha desde cero, solo con la imagen de referencia de Jancel) ----------------
     Se construye como un objeto de diseño industrial, no como concha: un cuerpo EXTRUIDO con la silueta en U
     (arriba recto con esquinas pequeñas, lados rectos, abajo casi semicircular) y cantos biselados;
     delante un marco en U abierto por arriba que sobresale y acaba en dos pestañas por encima de la tapa;
     una cinta azul segmentada que nace en un ojal ovalado abajo, sube por delante y pasa por encima hacia la espalda
     (sin asa: nota de Jancel); en cada lado una puerta gris en relieve sobre un marco azul segmentado, con dos puntitos;
     abajo un faldón más ancho que hace de bolsillos; placa en la espalda; correas propias. Medidas: 18 (20 abajo) de ancho, 27 de alto, 13 de fondo. */
  const BLANCO = 0xf1f3f6, BLANCO2 = 0xe2e6ec, ROJO_B = 0xdf5a50, NARANJA = 0xf2962f, NEGRO_C = 0x1e2126, NARANJA_OSC = 0xb5621b, AZUL = 0x3f86d6, AZUL_OSC = 0x24569a, GRIS = 0xaeb4bc;
  const RB = { y: 41.6,   /* 2 más abajo (nota de Jancel: bajar la mochila sin las correas) */ zb: -10.4, w: 15, h: 24, d: 10, bv: 1.5, rt: 2.4, rb: 7.5 };   /* abajo medio círculo exacto (nota de Jancel: curvas) */
  const forma = (w, h, rt, rb) => { const s = new THREE.Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x, -y + rb); s.lineTo(-x, y - rt); s.absarc(-x + rt, y - rt, rt, Math.PI, Math.PI / 2, true); s.lineTo(x - rt, y);
    s.absarc(x - rt, y - rt, rt, Math.PI / 2, 0, true); s.lineTo(x, -y + rb); s.absarc(x - rb, -y + rb, rb, 0, -Math.PI / 2, true);
    s.lineTo(-x + rb, -y); s.absarc(-x + rb, -y + rb, rb, -Math.PI / 2, -Math.PI, true); return s; };
  const extr = (sh, d, bv, seg = 5) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: seg, curveSegments: 28 });
  /* cinta: recorrido en el plano YZ (x fija), con grosor hacia fuera; caras planas para que se lea como pieza */
  const cinta = (pts, w, th) => { const P = [], n = pts.length, Q = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], ty = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(ty, tz) || 1, ny = tz / l, nz = -ty / l, [y, z] = pts[i];
      Q.push([[-w / 2, y - ny * .03, z - nz * .03], [w / 2, y - ny * .03, z - nz * .03], [-w / 2, y + ny * th, z + nz * th], [w / 2, y + ny * th, z + nz * th]]); }
    const quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...c, ...b, ...d);
    for (let i = 0; i < n - 1; i++) { const A0 = Q[i], A1 = Q[i + 1]; quad(A0[2], A1[2], A0[3], A1[3]); quad(A0[0], A1[0], A0[2], A1[2]); quad(A1[1], A0[1], A1[3], A0[3]); }
    quad(Q[0][0], Q[0][2], Q[0][1], Q[0][3]); quad(Q[n - 1][2], Q[n - 1][0], Q[n - 1][3], Q[n - 1][1]);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); return { G, Q }; };
  /* parte los triángulos largos (arista > L) de los que tengan algún vértice con dentro(y): así una pieza se puede doblar sin atravesar lo de debajo */
  const trocea = (G, L, dentro) => { const P0 = G.attributes.position.array, U0 = G.attributes.uv.array, P = [], UV = [], cola = [], L2 = L * L;
    for (let i = 0; i < P0.length / 3; i += 3) cola.push([0, 1, 2].map(k => [P0[(i + k) * 3], P0[(i + k) * 3 + 1], P0[(i + k) * 3 + 2], U0[(i + k) * 2], U0[(i + k) * 2 + 1]]));
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, mid = (a, b) => a.map((v, k) => (v + b[k]) / 2);
    while (cola.length) { const t = cola.pop(), D = [d2(t[0], t[1]), d2(t[1], t[2]), d2(t[2], t[0])], m = D.indexOf(Math.max(...D));
      if (D[m] > L2 && (dentro(t[0][1]) || dentro(t[1][1]) || dentro(t[2][1]))) { const a = t[m], b = t[(m + 1) % 3], c = t[(m + 2) % 3], q = mid(a, b); cola.push([a, q, c], [q, b, c]); }
      else for (const v of t) { P.push(v[0], v[1], v[2]); UV.push(v[3], v[4]); } }
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); G.deleteAttribute('normal'); G.clearGroups(); return G; };
  /* imanes de las mochilas magnéticas (la del dial y la blanca): en T.mz los sitios de los de la mochila; hace esos, los anillos de campo,
     los de la espalda del alien y la separación T.gap0 para que nada toque la piel */
  function imanes(T, R) { T.rings = [];
      for (const p of T.mz) {
        /* imanes más finos (nota de Jancel) */
        /* pegados a la placa (nota de Jancel: estaban separados de la mochila): el cuerpo arranca dentro de la placa y asoma solo medio dedo */
        part(new THREE.CylinderGeometry(2.05, 2.2, .55, 32).rotateX(Math.PI / 2).translate(p.x, p.y, p.z + .03), DK, R);
        part(new THREE.TorusGeometry(1.75, .17, 10, 32).translate(p.x, p.y, p.z + .3), cromo(), R, false);
        part(new THREE.CylinderGeometry(1.25, 1.25, .2, 28).rotateX(Math.PI / 2).translate(p.x, p.y, p.z + .34), glow(CYAN), R, false);
        for (let k = 0; k < 3; k++) { const m = part(new THREE.TorusGeometry(1.35, .12, 6, 28), glow(CYAN, .6), R, false); m.position.set(p.x, p.y, 0); m.userData.k = k / 3; m.userData.p = p; T.rings.push(m); } }
      /* los de la espalda se hacen en el mismo sitio que la placa (en reposo la placa toca la espalda) y luego se pasan a la espalda del alien */
      /* dónde está la piel detrás de cada imán (en reposo): el punto más atrás del cuerpo cerca de ese sitio */
      A.pack.updateWorldMatrix(true, false); A.UB.updateWorldMatrix(true, false); A.body.updateWorldMatrix(true, false);
      const inv = A.pack.matrixWorld.clone().invert(), bp = A.body.geometry.attributes.position, w = V();
      const piel = (x, y) => { let z = Infinity; for (let i = 0; i < bp.count; i++) { w.fromBufferAttribute(bp, i).applyMatrix4(A.body.matrixWorld).applyMatrix4(inv); if (Math.abs(w.x - x) < 1.6 && Math.abs(w.y - y) < 2.2) z = Math.min(z, w.z); } return isFinite(z) ? z : -9; };
      T.back = new THREE.Group(); T.gap0 = 0;
      for (const p of T.mz) { const zs = piel(p.x, p.y); p.zs = zs;
        part(new THREE.CylinderGeometry(1.9, 1.9, .5, 28).rotateX(Math.PI / 2).translate(p.x, p.y, zs - .15), cromo(), T.back);
        part(new THREE.CylinderGeometry(1.45, 1.45, .2, 24).rotateX(Math.PI / 2).translate(p.x, p.y, zs - .45), DK, T.back, false);
        part(new THREE.CylinderGeometry(.9, .9, .12, 20).rotateX(Math.PI / 2).translate(p.x, p.y, zs - .56), glow(CYAN), T.back, false);
        /* separación para que entre el imán de la mochila y el de la espalda quede un hueco de aire de 1,3 (flota, pero cerca: nota de Jancel) */
        T.gap0 = Math.max(T.gap0, p.z + .4 - (zs - .62 - 1.3)); }
      /* y que ninguna parte de la mochila quede a menos de 1,3 de la piel (la placa y las cinchas, no solo los imanes) */
      { const cel = new Map(); for (let i = 0; i < bp.count; i++) { w.fromBufferAttribute(bp, i).applyMatrix4(A.body.matrixWorld).applyMatrix4(inv); if (w.z > -2) continue; const k = Math.round(w.x) + ',' + Math.round(w.y); cel.set(k, Math.min(cel.get(k) ?? Infinity, w.z)); }
        R.traverse(m => { if (!m.isMesh || !m.geometry.attributes.position || m.material === hb) return; const q = m.geometry.attributes.position;
          for (let i = 0; i < q.count; i += 2) { const sk = cel.get(Math.round(q.getX(i)) + ',' + Math.round(q.getY(i))); if (sk !== undefined) T.gap0 = Math.max(T.gap0, q.getZ(i) - sk + 1.3); } }); }
      T.back.matrixAutoUpdate = false; T.back.matrix.copy(A.UB.matrixWorld).invert().multiply(A.pack.matrixWorld); T.back.matrixWorldNeedsUpdate = true;
      A.UB.add(T.back); tag(T.back); }
  function blanca(mag = false) { const R = new THREE.Group(), T = { R }, { y: BY, zb, w, h, d, bv, rt, rb } = RB;
    const Z0 = zb - d - bv, ZF = Z0 - bv, XS = w / 2 + bv, top = h / 2;   /* Z0: cara delantera de la extrusión; ZF: su superficie */
    /* arriba, vista de lado, como en la referencia de Jancel: baja delante (donde está la U) y sube en rampa curva hacia la espalda;
       solo se levanta la parte de arriba del cuerpo (los últimos 9 de alto), el resto queda igual */
    const METAL = conTx(metalU(), 'm-cepillado', BY);   /* refleja la luz según su dirección (nota de Jancel 9wgtbea3) */
    const SUBE = 2.4, rampa = z => SUBE * Math.pow(Math.max(0, Math.min(1, (z - ZF) / (zb - ZF))), 1.5), pesoY = y => sst(BY + top - 9, BY + top, y);
    /* esquina de arriba delante (vista de lado) muy redondeada (nota de Jancel): todo lo que cae en el cuadrado de la esquina se lleva a un cuarto de círculo de radio RC */
    const RC = 6.5, YC = BY + top + bv - RC, ZC0 = ZF + RC;
    const redondea = (y, z) => { const dy = y - YC, dz = ZC0 - z; if (dy <= 0 || dz <= 0) return [y, z]; return [YC + dy * Math.sqrt(Math.max(0, 1 - (dz / RC) ** 2)), z]; };   /* solo baja cada punto según lo cerca que está del frente: la curva es igual en toda la anchura, sin hundidos (nota de Jancel) */
    const alza = G => { const P = G.attributes.position; for (let i = 0; i < P.count; i++) { const [y, z] = redondea(P.getY(i), P.getZ(i)); P.setY(i, y + pesoY(y) * rampa(z)); P.setZ(i, z); } P.needsUpdate = true; G.computeVertexNormals(); return G; };
    /* cuerpo */
    /* trama uniforme en todas las caras (nota de Jancel): cada triángulo toma la textura desde el eje hacia el que mira (proyección de caja), así los cantos no estiran la fibra */
      const cajaUV = G => { const P = G.attributes.position, uv = G.attributes.uv, a = V(), b = V(), c = V(), n = V();
        for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); n.copy(c).sub(b).cross(V().copy(a).sub(b)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
          for (let k = 0; k < 3; k++) { const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k); if (az >= ax && az >= ay) uv.setXY(i + k, x, y); else if (ax >= ay) uv.setXY(i + k, z, y); else uv.setXY(i + k, x, z); } }
        uv.needsUpdate = true; return G; };
    /* rojo gastado como el de la magnética (nota de Jancel): la misma textura de grano y rozaduras, a una escala que se ve igual que en la concha */
    const rojoG = (() => { const m0 = rojo(), m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = m0.customProgramCacheKey; m.map = m.map.clone(); m.map.repeat.set(.14, .14); m.map.needsUpdate = true; return conTx(m, 't-neopreno'); })();   /* + neopreno con brillo (nota de Jancel 2w6gtqx4) */
    suaviza(aQ(part(cajaUV(alza(new THREE.ExtrudeGeometry(forma(w, h, rt, rb), { depth: d, steps: 16, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 6, curveSegments: 28 }).translate(0, BY, Z0))), rojoG, R)));   /* 16 tramos de delante a atrás: así la rampa de arriba sale curva */   /* la base, en el rojo de las correas (nota de Jancel) */
    /* faldón de abajo (vista de frente: medio disco más ancho que el cuerpo; de lado: el bolsillo bajo la puerta) */
    { const f0 = carbonoR(), fm = f0.clone(); fm.onBeforeCompile = f0.onBeforeCompile; fm.customProgramCacheKey = f0.customProgramCacheKey;   /* el clon no copia el sombreado del juego: sin esto salían sombras raras (nota de Jancel) */
      fm.map = fm.map.clone(); fm.map.repeat.set(.22, .22); fm.map.needsUpdate = true;
   /* faldón con la misma fibra de carbono que el collar del dial, a la misma escala de trama (nota de Jancel) */
      part(cajaUV(extr(forma(18.4, 10, .8, 9.2), d - 2, 1.2, 5).translate(0, BY - top + 3.3, Z0 + 1)), fm, R); }   /* curva concéntrica con la de la U (mismo centro, 1,4 más fuera) */
    /* placa de la espalda */
    suaviza(aQ(part(cajaUV(alza(extr(forma(w - 2, h - 3, 2, rb - 1), .5, .2, 2).translate(0, BY + .6, zb - .45))), rojoG, R, false)));
    /* marco en U delante (abierto arriba, con pestañas que asoman por encima y la punta azul) */
    { const xo = w / 2 + .1, yo = top + .1, ro = xo, xi = xo - 3.4, ri = xi,   /* fuera y dentro, medio círculo exacto alrededor del mismo centro: sin tramo recto ni codo (nota de Jancel) */ yi = yo - 3.4, yT = top + 1.1,   /* curva de dentro concéntrica con la de fuera y del mismo grosor: sin el bulto en el codo (nota de Jancel) */   /* barras de la U más anchas hacia dentro (nota de Jancel): 4,6 a los lados, 3,2 abajo, bajo el ojal */ s = new THREE.Shape();
      /* los brazos de la U siguen hacia arriba, doblan por la curva de arriba y siguen por encima hacia la espalda (nota de Jancel):
         se hacen rectos y largos, con muchos puntos, y luego se doblan con la misma curva que el cuerpo */
      const yE = (YC - BY) + RC * Math.PI / 2 + (zb - 1.8 - ZC0), paso = (x, y0, y1) => { const n = Math.ceil(Math.abs(y1 - y0) / .35); for (let k = 1; k <= n; k++) s.lineTo(x, y0 + (y1 - y0) * k / n); };
      s.moveTo(-xo, yE); paso(-xo, yE, -yo + ro); s.absarc(0, -yo + ro, ro, Math.PI, Math.PI * 2, false); paso(xo, -yo + ro, yE); s.lineTo(xi, yE); paso(xi, yE, -yo + ro);
      s.absarc(0, -yo + ro, ri, 0, -Math.PI, true); paso(-xi, -yo + ro, yE); s.closePath();   /* el marco acaba bajo la punta azul: sin cuadradito blanco encima (nota de Jancel) */
      { const G = new THREE.ExtrudeGeometry(s, { depth: .6, bevelEnabled: true, bevelThickness: .25, bevelSize: .25, bevelSegments: 4, curveSegments: 72 }).translate(0, BY, ZF - .75);
        /* antes de doblar, los triángulos largos (la cara de delante de los brazos iba de punta a punta) se parten hasta medir como mucho .6:
           así siguen la curva y no se meten dentro del cuerpo (nota de Jancel: superposiciones) */
        trocea(G, .6, y => y > YC - 1);
        /* hacia dónde mira cada punto: se suaviza con la pieza recta y se gira con el mismo doblez (exacto). Sacarlo de los triángulos ya doblados dejaba rayitas en el brillo */
        G.computeVertexNormals(); suaviza({ geometry: G });
        { const P = G.attributes.position, N = G.attributes.normal, QA = RC * Math.PI / 2; for (let i = 0; i < P.count; i++) { const sa = P.getY(i) - YC; if (sa <= 0) continue; const o = ZF - P.getZ(i), Rr = RC + o; let y, z;
            if (sa <= QA) { const t = sa / RC; y = YC + Rr * Math.sin(t); z = ZC0 - Rr * Math.cos(t); } else { y = YC + Rr; z = ZC0 + sa - QA; }
            const t = Math.min(sa, QA) / RC, ct = Math.cos(t), st = Math.sin(t), ny = N.getY(i) * ct - N.getZ(i) * st, nz = N.getY(i) * st + N.getZ(i) * ct - ny * pesoY(y) * (rampa(z + .1) - rampa(z - .1)) / .2, nl = Math.hypot(N.getX(i), ny, nz); N.setXYZ(i, N.getX(i) / nl, ny / nl, nz / nl);
            P.setY(i, y + pesoY(y) * rampa(z)); P.setZ(i, z); } P.needsUpdate = N.needsUpdate = true; }
        aQ(part(G, METAL, R)); }   /* gris oscuro metálico (nota de Jancel) */
      /* sin las puntas azules (nota de Jancel) */ }
    /* cinta azul: nace bajo el ojal redondo, sube por delante, pasa el canto y va por encima hacia la espalda */
    const CW = 3.6, CT = .32, ruta = [];
    for (let y = -top + 4.4; y < top - .01; y += .6) ruta.push([BY + y, ZF]);
    for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; ruta.push([BY + top + bv * Math.sin(a), Z0 - bv * Math.cos(a)]); }
    for (let z = Z0 + .5; z < Z0 + d; z += .6) ruta.push([BY + top + bv, z]);
    for (let k = 0; k <= 7; k++) { const a = k / 10 * Math.PI / 2; ruta.push([BY + top + bv * Math.cos(a), Z0 + d + bv * Math.sin(a)]); }
    for (const q of ruta) { const [y, z] = redondea(q[0], q[1]); q[0] = y + pesoY(y) * rampa(z); q[1] = z; }
    for (let i = ruta.length - 1; i > 0; i--) if (Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1]) < .08) ruta.splice(i, 1);   /* sin puntos repetidos donde el frente se junta con la curva */   /* la cinta sigue la rampa de arriba */
    const { G: gc, Q: qc } = cinta(ruta, CW, CT); part(gc, NEGRO_C, R, false);   /* cinta negra con rayas gris claro (nota de Jancel) */
    for (const sx of [-1, 1]) part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(qc.map(q => V(sx * CW / 2, ...q[2].slice(1)).lerp(V(sx * CW / 2, ...q[0].slice(1)), .35))), 160, .13, 6), NEGRO_C, R, false);
    for (let i = 6; i < qc.length - 3; i += 5) { const q = qc[i]; if (q[2][1] < BY - top + 11.6) continue; part(new THREE.TubeGeometry(new THREE.LineCurve3(V(-CW / 2, q[2][1], q[2][2]), V(CW / 2, q[2][1], q[2][2])), 1, .15, 6), 0x8d949e, R, false); }   /* rayas más gruesas (nota de Jancel) */
    /* el dial con la brújula de la magnética, en lugar del ojal (nota de Jancel): base, collar de carbono, aro de cromo con brillo,
       bisel oscuro y el cristal azul abombado con sus rayitas, a escala .6 para que quepa en la curva de la U sin tocarla */
    { const D = new THREE.Group(); D.position.set(0, BY - top - .1 + RB.rb + .1, ZF - CT - .1); D.scale.setScalar(.88);   /* U más estrecha y dial más grande, concéntrico con su curva (nota de Jancel) */ R.add(D); T.dial = D;
      const RS = 2.85 / Math.sin(.5), cap = () => { const G = new THREE.SphereGeometry(RS, 44, 12, 0, Math.PI * 2, 0, .5), uv = G.attributes.uv, ps = G.attributes.position;
        for (let i = 0; i < ps.count; i++) uv.setXY(i, .5 - ps.getX(i) / (2 * 2.85), .5 + ps.getZ(i) / (2 * 2.85)); return G.rotateX(-Math.PI / 2); };
      part(new THREE.CylinderGeometry(3.6, 3.75, 1.2, 44).rotateX(Math.PI / 2).translate(0, 0, .15), DK, D);
      part(new THREE.TorusGeometry(3.72, .55, 12, 56).scale(1, 1, .8).translate(0, 0, .12), carbonoR(), D);
      T.aro = part(new THREE.TorusGeometry(3.15, .44, 14, 56).translate(0, 0, -.5), cromo(), D);
      part(new THREE.TorusGeometry(3.18, .14, 6, 20, 1.1).rotateZ(1.75).translate(0, 0, -.93), glow(0xffffff, .75), D, false);
      part(new THREE.TorusGeometry(2.86, .17, 8, 48).translate(0, 0, -.32), DK, D, false);
      const cara = new THREE.Mesh(cap().translate(0, 0, RS * Math.cos(.5) - .3), new THREE.MeshBasicMaterial({ map: lienzo(512, 512, pintaDial), fog: false })); cara.layers.set(LA); D.add(cara);
      part(new THREE.SphereGeometry(1, 12, 8).scale(1.15, .42, .1).rotateZ(.5).translate(-1.2, 1.5, -.66), glow(0xffffff, .5), D, false);
      part(new THREE.SphereGeometry(1, 8, 6).scale(.28, .2, .08).translate(-2.05, .55, -.5), glow(0xffffff, .6), D, false); }
    /* lados: banda azul en L (baja por el canto delantero y gira por debajo de la puerta), puerta gris grande con dos puntitos */
    const ZC = Z0 + d / 2 + .9, YD = BY + 4.6;   /* puertas subidas (nota de Jancel) */
    T.door = [1, -1].map(s => { const lado = g => g.rotateY(s * Math.PI / 2), xs = s * (XS - .2);
      part(lado(extr(forma(1.25, 8, .55, .55), .4, .14, 2)).translate(xs, BY + 4.6, Z0 + .25), NARANJA, R, false);   /* más pequeña (nota de Jancel) */   /* naranja (nota de Jancel) */   /* acaba encima del bolsillo, sin montarse (nota de Jancel) */
      for (let k = 0; k < 3; k++) part(new THREE.BoxGeometry(.1, .09, .85).translate(s * (XS + .37), BY + 2.6 + k * 2, Z0 + .25), NARANJA_OSC, R, false);
      /* la puerta sube hasta cerca de arriba y se dobla con el hombro de la mochila y con su curva de arriba (nota de Jancel) */
      const puerta = (dep, bev, xo) => { const sh = new THREE.Shape(), z0 = ZC - 3.6, z1 = ZC + 3.6, y0 = BY - .7, y1 = BY + top - .9, rf = 2.6, rr = 1, X = z => s * (ZC - z);
        sh.moveTo(X(z0), y0 + rr - YD); sh.lineTo(X(z0), y1 - rf - YD); sh.absarc(X(z0 + rf), y1 - rf - YD, rf, s > 0 ? 0 : Math.PI, Math.PI / 2, s < 0);
        sh.lineTo(X(z1 - rr), y1 - YD); sh.absarc(X(z1 - rr), y1 - rr - YD, rr, Math.PI / 2, s > 0 ? Math.PI : 0, s < 0); sh.lineTo(X(z1), y0 + rr - YD);
        sh.absarc(X(z1 - rr), y0 + rr - YD, rr, s > 0 ? Math.PI : 0, -Math.PI / 2, s < 0); sh.lineTo(X(z0 + rr), y0 - YD); sh.absarc(X(z0 + rr), y0 + rr - YD, rr, -Math.PI / 2, s > 0 ? 0 : -Math.PI, s < 0);
        const G = trocea(lado(new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 20 })).translate(s * (XS + xo), YD, ZC), .5, () => true);
        const P = G.attributes.position, yS = BY + top - rt, Rh = rt + bv, xc = w / 2 - rt;
        for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
          if (y > yS) { const o = s * x - XS, f = (y - yS) / Rh, r = Rh + o; x = s * (xc + r * Math.cos(f)); y = yS + r * Math.sin(f); }
          [y, z] = redondea(y, z); P.setXYZ(i, x, y + pesoY(y) * rampa(z), z); }
        P.needsUpdate = true; G.computeVertexNormals(); return G; };
      part(puerta(.2, 0, .05), 0x1d2229, R, false);
      const D = new THREE.Group(); R.add(D);
      suaviza(aQ(part(puerta(.35, .14, .2), METAL, D, false)));   /* el mismo metal cepillado que la U (nota de Jancel) */
      for (const dy of [3.4, 2.1]) { const [y, z] = redondea(YD + dy, ZC - 2.4); part(new THREE.SphereGeometry(.3, 12, 8).scale(.45, 1, 1).translate(s * (XS + .72), y + pesoY(y) * rampa(z), z), AZUL_OSC, D, false); }   /* siguen a la puerta doblada */
      D.userData.s = s; return D; });
    /* correas nuevas, hechas para esta mochila (no son las del juego): banda ancha y plana como en la referencia,
       cara de fuera azul sobre un alma blanca que asoma por los cantos. Salen por arriba de la espalda, pasan por el hombro, bajan por el pecho,
       vuelven por debajo del brazo y entran abajo en la mochila. */
    if (!mag) for (const s of [1, -1]) { const C = new THREE.CatmullRomCurve3([[4.6, 55, -10.4], [5.2, 56.6, -8], [5.6, 57.6, -4.5], [5.8, 57.9, -.5], [5.7, 57.4, 3.4], [5.6, 55.6, 6.6], [5.6, 52.4, 8.6],
        [5.8, 49, 9], [6.4, 46.6, 8.1], [7.3, 45, 5.9], [8.3, 44.4, 2.4], [8.4, 44.2, -1.2], [8, 42.6, -4.6], [7.6, 39.8, -6.3], [7.2, 37.4, -7.6], [6.9, 35.9, -8.9], [6.6, 35.3, -10.1], [6.4, 35.1, -11.6]]   /* bajo el brazo pegada al cuerpo (nota de Jancel) */.map(([x, y, z]) => V(s * x, y, z)), false, 'centripetal');
      const tira = (u0, u1, w, a, b, col, N = 90) => { const P = [], F = [];
        for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, p = C.getPointAt(u), t = C.getTangentAt(u), c = V(s * 3, Math.min(51, Math.max(40, p.y)), 0), n = p.clone().sub(c).normalize().lerp(V(p.x, 0, p.z * .35).normalize(), 1 - sst(44, 50, p.y));   /* abajo la cara mira hacia fuera, de lado: entra plana en la mochila (nota de Jancel) */
          n.addScaledVector(t, -n.dot(t)).normalize(); const bi = V().crossVectors(t, n).normalize();
          F.push([-1, 1].flatMap(k => [-1, 1].map(j => p.clone().addScaledVector(bi, k * w / 2).addScaledVector(n, j < 0 ? a : b)))); }
        const q = (A1, B1, C1, D1) => P.push(...A1.toArray(), ...B1.toArray(), ...C1.toArray(), ...C1.toArray(), ...B1.toArray(), ...D1.toArray());
        for (let i = 0; i < N; i++) { const [a0, a1, b0, b1] = F[i], [c0, c1, d0, d1] = F[i + 1]; q(a1, c1, b1, d1); q(b0, d0, a0, c0); q(a0, c0, a1, c1); q(b1, d1, b0, d0); }
        const [a0, a1, b0, b1] = F[0], [c0, c1, d0, d1] = F[N]; q(a0, a1, b0, b1); q(c1, c0, d1, d0);
        const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); return part(G, col, R, false); };
      tira(0, 1, 3.1, -.42, .12, 0x1e2126, 160);   /* correas: alma negra y cara roja (nota de Jancel) */
      tira(0, 1, 2.55, .06, .4, ROJO_B, 160);   /* casi C.red: el rojo exacto lo cambia el Taller por la textura de la mochila roja */
      /* sin fundas ni lazos más gruesos (nota de Jancel): la correa tiene el mismo grosor de punta a punta */ }
    /* versión magnética (nota de Jancel): sin correas; flota a un dedo de la espalda con el mismo sistema de imanes que la magnética del dial:
       dos imanes en la placa de atrás, uno encima del otro, dos en la espalda del alien y anillos de campo entre ellos */
    if (mag) { T.mag = true; T.mz = [V(0, BY + 5.5, zb + .15), V(0, BY - 4.5, zb + .15)]; imanes(T, R); }
    tag(R); return T; }

  /* ---------------- 🎒 roja con dial (el modelo de Conciencia): concha en forma de huevo en dos capas sobre una placa oscura,
     panel en U hundido con fibra de carbono, cincha negra con un dial de cristal rojo en el centro, cinchas abajo a los lados,
     asa arriba, ganchos a los hombros y dos luces blancas que parpadean y miran como ojos ---------------- */
  const DY = 43.2, DW = 9.3, DH = 12.9, ZB = -9.7, DK = 0x26292f, CARB = 0x34383f, PLATA = 0xc9ced6, ROJO_OSC = 0x9c2b24;
  /* contorno de huevo (más ancho arriba) y "distancia al borde" de un punto: 0 en el centro, 1 en el borde */
  const tp = v => 1 + .05 * v - .04 * Math.max(0, -v) ** 2;
  const rho = (L, x, y) => { const v = (y - L.cy) / L.b, xp = (x - L.cx) / (L.tp ? tp(Math.max(-1, Math.min(1, v))) : 1); return (Math.abs(xp / L.a) ** L.n + Math.abs(v) ** L.n) ** (1 / L.n); };
  /* perfil de una capa: alto L.d en el centro, borde redondeado que baja a la base; con L.hu el centro se hunde (queda un reborde) */
  const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const prof = (L, u) => L.d * (1 - Math.min(1, u) ** L.k) ** L.e - (L.hu ? L.hu * (1 - ss((u - L.hr) / .1)) : 0);
  const alto = (L, r) => r >= 1 ? -1 : prof(L, r);
  /* capa de fuera más plana (deja un reborde alrededor) y cúpula de dentro que sale más, con escalón */
  /* concha en dos capas; la de arriba ancha y no muy alta, con los hombros redondos (antes era estrecha y alta y, vista desde arriba, la mochila parecía un cono) */
  const CAPAS = [{ cx: 0, cy: DY, a: DW, b: DH, n: 2.5, tp: 1, d: 3.5, k: 3.2, e: .42 }, { cx: 0, cy: DY + .6, a: DW * .86, b: DH * .92, n: 2.4, tp: 1, d: 4.6, k: 6, e: .28 }];
  const fuera = (x, y) => { let z = ZB; for (const L of CAPAS) { const h = alto(L, rho(L, x, y)); if (h > 0) z = Math.min(z, ZB - h); } return z; };
  const fsup = (q, n) => Math.sign(q) * Math.abs(q) ** (2 / n);
  const borde = (L, u, t) => { const y = L.cy + u * L.b * fsup(Math.sin(t), L.n), v = u * fsup(Math.sin(t), L.n); return [L.cx + u * L.a * fsup(Math.cos(t), L.n) * (L.tp ? tp(v) : 1), y]; };
  function capa(L, base, col, par, hull = true) { const NU = 30, NT = 104, P = [], UV = [], I = [];
    for (let i = 0; i <= NU; i++) { const u = i < NU ? Math.max(.002, i / (NU - 1)) : 1, sink = i === NU;
      for (let j = 0; j <= NT; j++) { const [x, y] = borde(L, u, j / NT * Math.PI * 2); P.push(x, y, base(x, y) - (sink ? -.35 : prof(L, u))); UV.push(x * .16, y * .16); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    /* tapa de atrás: la pieza queda maciza (abierta por detrás, su contorno se veía como rayitas sueltas alrededor) */
    { const r0 = NU * (NT + 1), c = P.length / 3; let cx = 0, cy = 0, cz = 0; for (let j = 0; j < NT; j++) { cx += P[(r0 + j) * 3]; cy += P[(r0 + j) * 3 + 1]; cz += P[(r0 + j) * 3 + 2]; }
      P.push(cx / NT, cy / NT, cz / NT); UV.push(0, 0);
      const pa = j => V(P[(r0 + j) * 3], P[(r0 + j) * 3 + 1], P[(r0 + j) * 3 + 2]), C0 = V(cx / NT, cy / NT, cz / NT), nz = pa(1).sub(C0).cross(pa(0).sub(C0)).z;
      for (let j = 0; j < NT; j++) { if (nz > 0) I.push(c, r0 + j + 1, r0 + j); else I.push(c, r0 + j, r0 + j + 1); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); G.setIndex(I); G.computeVertexNormals(); return part(G, col, par, hull); }
  /* línea que sigue el contorno de una capa (escalones, filos gastados); solo el tramo donde f(t) es verdad */
  function linea(L, u, base, dz, r, col, par, f = () => true) { let tramo = []; const out = [];
    /* si la línea da la vuelta entera se cierra sin costura (el último punto es el primero) */
    const cierra = () => { if (tramo.length > 3) { const todo = tramo.length === 121; if (todo) tramo.pop(); out.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tramo, todo), tramo.length * 2, r, 6, todo), col, par, false)); } tramo = []; };
    for (let j = 0; j <= 120; j++) { const t = j / 120 * Math.PI * 2; if (!f(t)) { cierra(); continue; } const [x, y] = borde(L, u, t); tramo.push(V(x, y, base(x, y) - dz)); } cierra(); return out; }
  /* cincha de sección redondeada que da la vuelta por fuera a la altura y (o solo los trozos de los lados) */
  function cincha(y, hh, th, col, par, tramos, atras = 0) { const out = [];
    for (const [a0, a1] of tramos) { const C3 = [];
      for (let i = 0; i <= 64; i++) { const a = a0 + (a1 - a0) * i / 64, wy = DW * tp((y - DY) / DH) * (1 - Math.abs((y - DY) / DH) ** 2.5) ** (1 / 2.5) + .25, x = wy * Math.sin(a);
        C3.push(V(x, y, Math.min(ZB + .6, fuera(x, y) - .05))); }
      if (atras) { const e0 = C3[0], e1 = C3[C3.length - 1]; if (a0 < -1.5) C3.unshift(V(e0.x - .25, y, ZB + atras)); if (a1 > 1.5) C3.push(V(e1.x + .25, y, ZB + atras)); }
      const NP = 22, P = [], UV = [], I = [], n = V(), tg = V(); let len = 0;
      for (let i = 0; i < C3.length; i++) { if (i) len += C3[i].distanceTo(C3[i - 1]); tg.copy(C3[Math.min(C3.length - 1, i + 1)]).sub(C3[Math.max(0, i - 1)]).normalize(); n.set(tg.z, 0, -tg.x); if (n.z > 0) n.negate();
        for (let j = 0; j < NP; j++) { const t = j / NP * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), sx = Math.sign(c) * Math.abs(c) ** .7, sy = Math.sign(s) * Math.abs(s) ** .7;
          P.push(C3[i].x + n.x * th * (sx + 1) / 2 - n.x * .2, y + sy * hh, C3[i].z + n.z * th * (sx + 1) / 2 - n.z * .2); UV.push(len * .45, j / NP * 2); } }
      for (let i = 0; i < C3.length - 1; i++) for (let j = 0; j < NP; j++) { const a = i * NP + j, b = i * NP + (j + 1) % NP, c = a + NP, d = b + NP; I.push(a, c, b, b, c, d); }
      /* tapas en los dos extremos (sin ellas el contorno asomaba por dentro como flecos) */
      for (const [ri, fl] of [[0, 1], [C3.length - 1, 0]]) { let cx = 0, cy = 0, cz = 0; for (let j = 0; j < NP; j++) { cx += P[(ri * NP + j) * 3]; cy += P[(ri * NP + j) * 3 + 1]; cz += P[(ri * NP + j) * 3 + 2]; }
        const c = P.length / 3; P.push(cx / NP, cy / NP, cz / NP); UV.push(0, 0); for (let j = 0; j < NP; j++) { const a = ri * NP + j, b = ri * NP + (j + 1) % NP; if (fl) I.push(c, b, a); else I.push(c, a, b); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); G.setIndex(I); G.computeVertexNormals(); out.push({ m: part(G, col, par), C3 }); }
    return out; }
  const lienzo = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  /* materiales con textura pintada: fibra de carbono (tejido en diagonal) y el rojo con un poco de grano y rozaduras */
  const matTx = (c, tx) => { const m = mat(c).clone(); if (Object.prototype.hasOwnProperty.call(base, 'onBeforeCompile')) m.onBeforeCompile = base.onBeforeCompile; m.map = tx; m.color.setHex(0xffffff); if (m.emissive) m.emissive.setHex(c).multiplyScalar(AEM * .7); return m; };
  let TXC = null, TXR = null;
  const carbono = () => TXC || (TXC = matTx(CARB, lienzo(64, 64, (q, w) => { q.fillStyle = '#2a2e34'; q.fillRect(0, 0, w, w);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const on = (x + y) % 4 < 2; q.fillStyle = on ? '#3d434c' : '#24282d'; q.fillRect(x * 8 + .5, y * 8 + .5, 7, 7); q.fillStyle = on ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; q.fillRect(x * 8 + 1, y * 8 + 1, 6, 2); } }, true)));
  const carb0 = carbono; let carbOk = 0; const carbonoR = () => { const m = carb0(); if (!carbOk) { m.map.repeat.set(4.5, 4.5); carbOk = 1; } return m; };
  const rojo = () => TXR || (TXR = matTx(C.red, lienzo(256, 256, (q, w) => { const c0 = new THREE.Color(C.red); q.fillStyle = '#' + c0.getHexString(); q.fillRect(0, 0, w, w);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { q.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; q.fillRect(rnd() * w, rnd() * w, 2, 2); }
    q.strokeStyle = 'rgba(255,235,230,.16)'; q.lineCap = 'round'; for (let i = 0; i < 18; i++) { const x = rnd() * w, y = rnd() * w, a = rnd() * Math.PI, l = 6 + rnd() * 14; q.lineWidth = .8 + rnd(); q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } }, true)));
  /* cromo gastado (aro del dial, filos y rayas): gris claro con rayitas finas y algún roce */
  let TXM = null, TXB = null;
  const cromo = () => TXM || (TXM = matTx(PLATA, lienzo(128, 128, (q, w) => { const g = q.createLinearGradient(0, 0, 0, w); g.addColorStop(0, '#e9ecf0'); g.addColorStop(.5, '#c3c8cf'); g.addColorStop(1, '#dde1e6'); q.fillStyle = g; q.fillRect(0, 0, w, w);
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const y = rnd() * w; q.strokeStyle = rnd() < .6 ? 'rgba(255,255,255,.35)' : 'rgba(90,96,106,.22)'; q.lineWidth = .6; q.beginPath(); q.moveTo(rnd() * w, y); q.lineTo(rnd() * w, y + (rnd() - .5) * 3); q.stroke(); }
    for (let i = 0; i < 6; i++) { q.fillStyle = 'rgba(160,40,34,.25)'; q.beginPath(); q.arc(rnd() * w, rnd() * w, 1 + rnd() * 2, 0, Math.PI * 2); q.fill(); } }, true)));
  /* metal gris oscuro cepillado (marco en U de la blanca): degradado de arriba abajo con una franja de brillo, rayitas horizontales finas */
  let TXU = null;
  const metalU = () => TXU || (TXU = (() => { const tx = lienzo(1024, 1024, (q, w) => { const g = q.createLinearGradient(0, 0, 0, w);
      g.addColorStop(0, '#959ba3'); g.addColorStop(.5, '#868c94'); g.addColorStop(1, '#747a82');   /* sin el brillo pintado: ahora lo pone la luz (nota de Jancel 9wgtbea3) */   /* un poco más claro (nota de Jancel) */ q.fillStyle = g; q.fillRect(0, 0, w, w);
      let s = 23; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 1400; i++) { const y = rnd() * w; q.strokeStyle = rnd() < .55 ? 'rgba(255,255,255,.09)' : 'rgba(20,24,30,.1)'; q.lineWidth = .6; q.beginPath(); q.moveTo(rnd() * w, y); q.lineTo(rnd() * w, y + (rnd() - .5) * 1.5); q.stroke(); } });
    tx.wrapS = tx.wrapT = THREE.MirroredRepeatWrapping; tx.repeat.set(1 / 16, 1 / 26); tx.offset.set(.5, .5); return matTx(0x6b7178, tx); })());
  /* cincha: tejido oscuro con una costura clara arriba y abajo en la cara de fuera (como en el modelo) */
  const cinchaM = () => { if (TXB) return TXB; TXB = matTx(CARB, lienzo(64, 256, (q, w, h) => { q.fillStyle = '#2a2e34'; q.fillRect(0, 0, w, h);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 8; x++) { const on = (x + y) % 4 < 2; q.fillStyle = on ? '#3b4048' : '#25292e'; q.fillRect(x * 8 + .5, y * 8 + .5, 7, 7); }
      q.fillStyle = 'rgba(214,218,224,.85)'; for (const v of [.15, .85]) for (let k = 0; k < 3; k++) q.fillRect(k * 21 + 3, v * h - 1.5, 13, 3); }, true));
    TXB.map.repeat.set(1.8, 1); return TXB; };
  /* esfera azul del dial (con sus rayitas de brújula): la usan la magnética y la blanca */
  const pintaDial = (q, w) => { const c = w / 2;
        const gr = q.createRadialGradient(c - 40, c - 50, 20, c, c, c); /* azul claro y brillante (nota de Jancel) */ gr.addColorStop(0, '#e6fbff'); gr.addColorStop(.45, '#7fdcff'); gr.addColorStop(.85, '#34aef0'); gr.addColorStop(1, '#13679e'); q.fillStyle = gr; q.fillRect(0, 0, w, w);
        q.strokeStyle = 'rgba(255,238,238,.95)'; q.lineCap = 'round';
        for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2 - Math.PI / 2, big = i % 5 === 0; q.lineWidth = big ? 7 : 4; q.beginPath(); q.moveTo(c + Math.cos(a) * 226, c + Math.sin(a) * 226); q.lineTo(c + Math.cos(a) * (big ? 180 : 198), c + Math.sin(a) * (big ? 180 : 198)); q.stroke(); }
        q.lineWidth = 3; q.beginPath(); q.arc(c, c, 168, 0, Math.PI * 2); q.stroke();
        q.strokeStyle = 'rgba(255,238,238,.35)'; q.lineWidth = 2; q.beginPath(); q.arc(c, c, 160, 0, Math.PI * 2); q.stroke();
        /* sin logo, sin letras y sin el rombo de puntitos (nota de Jancel: "elimina los elementos del reloj"): queda la esfera limpia con sus rayitas */
        /* viñeta del cristal (más oscuro en el borde) */
        const vg = q.createRadialGradient(c, c, 170, c, c, 256); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,30,60,.35)'); q.fillStyle = vg; q.fillRect(0, 0, w, w); };
  function dial(mag = false) { const R = new THREE.Group(), T = { R, mag };
    /* la concha misma se abomba alrededor del dial (nota de Jancel: sin hueco entre el reloj y la superficie; Conciencia: sin piezas sueltas ni cono):
       una sola superficie que sube suave y llega a tocar la base del dial; todo lo que va encima (rayas, panel, luces) la sigue */
    const bulto = (x, y) => { const r = Math.hypot(x, (y - DY - 1.6) * .92), q = Math.max(0, r - 3.9) / 3.4; return q < 1 ? 1.05 * (1 - q * q) ** 2 : 0; },
      fueraD = (x, y) => fuera(x, y) - bulto(x, y);
    /* placa de atrás (toca la espalda) con su reborde oscuro, y la concha en dos capas con el escalón marcado */
    capa({ ...CAPAS[0], a: DW + .6, b: DH + .55, d: 1.15, k: 8, e: .25 }, () => ZB + 1.15, DK, R);
    CAPAS.forEach((L, i) => capa(L, (x, y) => ZB - bulto(x, y), rojo(), R, i === 0));
    linea(CAPAS[1], .985, fueraD, -.02, .13, ROJO_OSC, R);
    /* filo plateado gastado alrededor del reborde (por abajo y los lados, como en el modelo) y las rayas grises de los lados */
    /* da la vuelta entera a la mochila (nota de Jancel: "continúa la línea rodeando perfectamente la mochila") */
    /* sigue solo la capa de fuera: antes, arriba en el centro, se subía a la capa de encima y hacía un bulto (nota de Jancel: "haz que cierre bien") */
    linea(CAPAS[0], .972, (x, y) => ZB - alto(CAPAS[0], rho(CAPAS[0], x, y)), .05, .12, cromo(), R);
    /* sin las rayas grises de los lados (nota de Jancel: "elimina la raya blanca") */
    /* panel en U: sin reborde rojo (nota de Jancel: "elimina por completo esta protuberancia"); la fibra de carbono y su filo plateado van
       directamente sobre la concha, apenas levantados para que no se mezclen con ella */
    const U = { cx: 0, cy: DY - 4.7, a: 3.95, b: 7.3, n: 2.6, d: .95, k: 3, e: .75, hu: .5, hr: .68 };
    const surfU = (x, y) => fueraD(x, y) - .06;
    const Ui = { ...U, a: U.a * .71, b: U.b * .8, cy: U.cy - .55, d: .06, k: 8, e: .3, hu: 0 };
    capa(Ui, (x, y) => surfU(x, y) - .14, carbonoR(), R, false);
    /* filo del panel encajado en la concha: antes flotaba y de lado se veía el rojo por debajo (nota de Jancel) */
    linea(Ui, 1.02, surfU, .14, .2, cromo(), R);
    /* sin cinchas (nota de Jancel: "elimina por completo estas bandas negras con sus texturas y contornos"): la concha queda lisa;
       con ellas se fueron sus remaches y las flechas ‹‹‹ ››› que llevaban encima */
    const YB = DY + 1.6; T.chev = [];
    /* dial: base oscura, aro de cromo con su brillo, bisel oscuro y cristal rojo abombado con rayitas, letras y el logo */
    const ZD = fuera(0, YB) - 1.6; /* el dial se queda donde estaba: es la concha la que sube hasta él */
    part(new THREE.CylinderGeometry(3.6, 3.75, 1.2, 44).rotateX(Math.PI / 2).translate(0, YB, ZD + .15), DK, R);
    /* collar oscuro redondeado alrededor del dial (en el modelo el dial va encajado en un aro que sobresale de la cincha) */
    part(new THREE.TorusGeometry(3.72, .55, 12, 56).scale(1, 1, .8).translate(0, YB, ZD + .12), carbonoR(), R);
    T.ring = part(new THREE.TorusGeometry(3.15, .44, 14, 56), cromo(), R); T.ring.position.set(0, YB, ZD - .5);
    part(new THREE.TorusGeometry(3.18, .14, 6, 20, 1.1).rotateZ(1.75).translate(0, YB, ZD - .93), glow(0xffffff, .75), R, false);
    part(new THREE.TorusGeometry(2.86, .17, 8, 48).translate(0, YB, ZD - .32), DK, R, false);
    const RS = 2.85 / Math.sin(.5), cap = () => { const G = new THREE.SphereGeometry(RS, 44, 12, 0, Math.PI * 2, 0, .5), uv = G.attributes.uv, ps = G.attributes.position;
      for (let i = 0; i < ps.count; i++) uv.setXY(i, .5 - ps.getX(i) / (2 * 2.85), .5 + ps.getZ(i) / (2 * 2.85)); return G.rotateX(-Math.PI / 2); };
    /* cristal del dial dibujado a 512: degradado rojo con viñeta, 60 rayitas (las largas cada 5), aro fino, el logo (A dentro de un círculo),
       SYSTEM UNLOCK / SECURITY PRESSURE y el rombo de puntitos de abajo, como en el modelo */
    { const tx = lienzo(512, 512, pintaDial);
      const fm = new THREE.MeshBasicMaterial({ map: tx, fog: false });
      if (!mag) { T.face = new THREE.Mesh(cap().translate(0, YB, ZD + RS * Math.cos(.5) - .3), fm); T.face.layers.set(LA); R.add(T.face); }
      else { /* magnética: el cristal es un diafragma de 6 pétalos (con la misma imagen) que al abrir se recogen bajo el aro y dejan ver el ojo */
        T.pet = []; const NP = 6;
        for (let i = 0; i < NP; i++) { const G = new THREE.SphereGeometry(RS, 10, 12, i / NP * Math.PI * 2 + .012, Math.PI * 2 / NP - .024, 0, .5), uv = G.attributes.uv, ps = G.attributes.position;
          for (let j = 0; j < ps.count; j++) uv.setXY(j, .5 - ps.getX(j) / (2 * 2.85), .5 + ps.getZ(j) / (2 * 2.85));
          G.rotateX(-Math.PI / 2).translate(0, 0, RS * Math.cos(.5) - .3); G.computeBoundingBox(); const c = G.boundingBox.getCenter(V());
          const m = new THREE.Mesh(G, fm); m.layers.set(LA); m.position.set(0, YB, ZD); m.userData.dir = V(c.x, c.y, 0).normalize(); R.add(m); T.pet.push(m); }
        T.face = T.pet[0];
        /* cerrada se ve un cristal entero (sin las juntas de los pétalos); los pétalos solo salen al empezar a abrir */
        T.entero = new THREE.Mesh(cap().translate(0, YB, ZD + RS * Math.cos(.5) - .3), fm); T.entero.layers.set(LA); R.add(T.entero);
        /* el ojo escáner de debajo: cuenca oscura, iris de luz cian con radios y marcas, pupila que se abre y se cierra, cristal y un aro que gira */
        T.eye = new THREE.Group(); T.eye.position.set(0, YB, ZD); R.add(T.eye);
        const em = (G, mt) => { const m = new THREE.Mesh(G, mt); m.layers.set(LA); return m; };
        T.eye.add(em(new THREE.CylinderGeometry(2.86, 2.86, .3, 44).rotateX(Math.PI / 2), mat(0x15171b)));
        T.iris = new THREE.Group(); T.eye.add(T.iris);
        T.irisM = new THREE.MeshBasicMaterial({ fog: false, map: lienzo(256, 256, (q, w) => { const c = w / 2;
          q.fillStyle = '#061218'; q.fillRect(0, 0, w, w);
          const gr = q.createRadialGradient(c, c, 20, c, c, 118); gr.addColorStop(0, '#d9ffff'); gr.addColorStop(.35, '#6ff3ff'); gr.addColorStop(.75, '#1aa7c4'); gr.addColorStop(1, '#063a4a');
          q.fillStyle = gr; q.beginPath(); q.arc(c, c, 118, 0, Math.PI * 2); q.fill();
          q.strokeStyle = 'rgba(220,255,255,.55)'; q.lineWidth = 2; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; q.beginPath(); q.moveTo(c + Math.cos(a) * 34, c + Math.sin(a) * 34); q.lineTo(c + Math.cos(a) * (i % 3 ? 92 : 108), c + Math.sin(a) * (i % 3 ? 92 : 108)); q.stroke(); }
          q.strokeStyle = 'rgba(3,40,52,.9)'; q.lineWidth = 7; q.beginPath(); q.arc(c, c, 118, 0, Math.PI * 2); q.stroke();
          q.strokeStyle = 'rgba(200,255,255,.8)'; q.lineWidth = 3; for (let i = 0; i < 4; i++) { q.beginPath(); q.arc(c, c, 124, i * Math.PI / 2 + .25, i * Math.PI / 2 + 1.3); q.stroke(); } }) });
        T.iris.add(em(new THREE.CircleGeometry(1.9, 48).translate(0, 0, 0).rotateY(Math.PI).translate(0, 0, -.17), T.irisM));
        T.pupil = em(new THREE.CircleGeometry(.62, 32).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x02080b, fog: false })); T.pupil.position.z = -.22; T.iris.add(T.pupil);
        T.iris.add(em(new THREE.CircleGeometry(.2, 12).rotateY(Math.PI).translate(-.32, .3, -.26), glow(0xffffff)));
        T.lens = em(new THREE.SphereGeometry(2.3, 32, 10, 0, Math.PI * 2, 0, .9).rotateX(-Math.PI / 2).translate(0, 0, 2.3 * Math.cos(.9) - .15), new THREE.MeshBasicMaterial({ color: 0x6ff3ff, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); T.eye.add(T.lens);
        T.radar = em(new THREE.RingGeometry(2.05, 2.5, 48, 1, 0, Math.PI * 1.2).rotateY(Math.PI).translate(0, 0, -.18), new THREE.MeshBasicMaterial({ color: 0x6ff3ff, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); T.eye.add(T.radar); }
      /* barrido de luz que gira despacio por las rayitas (como un radar): el dial "respira" */
      T.scan = new THREE.Mesh(cap().translate(0, 0, RS * Math.cos(.5) - .36), new THREE.MeshBasicMaterial({ map: lienzo(128, 128, (q, w) => { const c = w / 2; for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(255,240,240,${.5 * (1 - i / 40) ** 2})`; q.beginPath(); q.moveTo(c, c); q.arc(c, c, c, -Math.PI / 2 + i * .02, -Math.PI / 2 + (i + 1) * .02 + .005); q.fill(); } }),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      T.scan.layers.set(LA); T.scan.position.set(0, YB, ZD); R.add(T.scan);
      /* brillo del cristal */
      T.gl = []; T.gl.push(part(new THREE.SphereGeometry(1, 12, 8).scale(1.15, .42, .1).rotateZ(.5).translate(-1.2, YB + 1.5, ZD - .66), glow(0xffffff, .5), R, false));
      T.gl.push(part(new THREE.SphereGeometry(1, 8, 6).scale(.28, .2, .08).translate(-2.05, YB + .55, ZD - .5), glow(0xffffff, .6), R, false)); }
    /* dos luces blancas arriba (parpadean y miran) */
    T.eyes = [1, -1].map(s => { const x = s * 3.4, y = DY + 7.4, m = part(new THREE.SphereGeometry(.44, 14, 10).scale(1, 1, .45), glow(0xffffff), R, false); m.position.set(x, y, fueraD(x, y) - .05); m.userData.p0 = m.position.clone(); return m; });
    /* sin los puntitos de abajo (nota de Jancel: "elimina … los puntos blancos") */
    /* sin asa arriba (nota de Jancel: "elimina el mango de la mochila") */
    /* proporción con el cuerpo: arriba queda entre los hombros (donde salen los ganchos) y crece hacia abajo, hacia la espalda baja
       (nota de Jancel: "más grande y más alargada hacia la espalda baja"); algo más gruesa, y con los lados curvados hacia la espalda
       para que se apoye en ella (el centro, con el dial, no se dobla) */
    /* la magnética, más grande en general (notas de Jancel, v246 y v250); los imanes no se escalan, mantienen su tamaño */
    const SX = mag ? 1.25 : .95, SY = mag ? 1.42 : 1.08, SZ = mag ? 1.58 : 1.3, YT = DY + 1.6 + DH * .84 + (mag ? 2.2 : 0) /* la magnética, un poco más arriba con sus imanes (nota de Jancel) */, TF = new THREE.Matrix4().makeTranslation(0, YT, ZB).multiply(new THREE.Matrix4().makeScale(SX, SY, SZ)).multiply(new THREE.Matrix4().makeTranslation(0, -(DY + DH), -ZB));
    const curva = x => (mag ? 0 : .075) * Math.max(0, Math.abs(x) - 3) ** 2, hechas = new Set();
    const piv = [T.ring, T.scan, ...T.eyes, ...(T.pet || [])], delOjo = m => { for (let o = m; o; o = o.parent) if (o === T.eye) return true; return false; };
    R.traverse(m => { if (!m.isMesh || hechas.has(m.geometry) || (T.eye && delOjo(m))) return; hechas.add(m.geometry); const G = m.geometry;
      if (piv.includes(m)) { m.position.applyMatrix4(TF); m.position.z += curva(m.position.x); G.scale(SX, SY, SZ); G.computeBoundingSphere(); if (m.userData.p0) m.userData.p0.copy(m.position); return; }
      m.updateMatrix(); G.applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix(); G.applyMatrix4(TF);
      const q = G.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + curva(q.getX(i))); q.needsUpdate = true; G.computeVertexNormals(); G.computeBoundingSphere(); });
    T.dc = V(0, YB, ZD).applyMatrix4(TF);
    if (T.eye) { T.eye.position.applyMatrix4(TF); T.eye.scale.set(SX, SY, SZ); T.eye.userData.p0 = T.eye.position.clone(); for (const m of T.pet) m.userData.p0 = m.position.clone(); T.op = 0; }
    /* ganchos de los hombros (como en el modelo): salen de arriba de la placa, pasan por encima del hombro y bajan un poco por delante.
       Siguen el camino por encima del hombro que ya tiene calculado el alien (a distancia fija de la piel), hasta pasar un poco delante */
    T.hooks = new THREE.Group();
    if (!mag) (A.strapPts || []).forEach(sp => { const s = sp[0].x > 0 ? 1 : -1, p0 = V(s * 3.9, DY + DH * .6, ZB + .3).applyMatrix4(TF), pts = [p0.setZ(ZB + .3 + curva(p0.x))];
      /* el camino del alien es el del hombro antiguo: desde la v224 el hombro sube en pendiente hacia el cuello, así que el gancho va más alto */
      for (const p of sp) { if (p.z > ZB + 1.2 && p.y > 50) pts.push(V(p.x * .97, p.y + .15 + 1.9 * Math.min(1, Math.max(0, (9 - Math.abs(p.x)) / 3)), p.z)); if (p.z > 1.2) break; }
      const e = pts[pts.length - 1]; pts.push(V(e.x, e.y - 2.6, e.z + 1.4)); /* nota de Jancel: ganchos más grandes y anchos (más gruesos y bajan más por delante) */
      const cu = new THREE.CatmullRomCurve3(pts), N = 48, P = [], I = [], NR = 10, fr = cu.computeFrenetFrames(N, false);
      for (let i = 0; i <= N; i++) { const u = i / N, c = cu.getPointAt(u), r = .95 * (u > .88 ? Math.sqrt(Math.max(.06, 1 - ((u - .88) / .12) ** 2)) : 1) * (1 + .25 * Math.max(0, 1 - u / .12)), n = fr.normals[i], bn = fr.binormals[i];
        for (let j = 0; j < NR; j++) { const a = j / NR * Math.PI * 2, rw = r * 1.35; P.push(c.x + (Math.cos(a) * n.x * r + Math.sin(a) * bn.x * rw), c.y + (Math.cos(a) * n.y * r + Math.sin(a) * bn.y * rw), c.z + (Math.cos(a) * n.z * r + Math.sin(a) * bn.z * rw)); } }
      for (let i = 0; i < N; i++) for (let j = 0; j < NR; j++) { const a = i * NR + j, b = i * NR + (j + 1) % NR; I.push(a, a + NR, b, b, a + NR, b + NR); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); part(G, DK, T.hooks); });
    A.UB.add(T.hooks);
    /* magnética (como la cápsula): sin ganchos; flota a un dedo de la espalda, sujeta por dos imanes en la placa y dos en la espalda del alien,
       con anillos de campo que van de unos a otros. Los imanes: aro de cromo, cuerpo oscuro y núcleo de luz */
    if (mag) { T.mz = []; T.rings = [];
      /* en vertical, uno encima del otro por el centro (nota de Jancel); los de la espalda salen enfrente, así que también van en vertical */
      for (const s of [1, -1]) { const p = V(0, DY + 1 + s * 4.4, ZB + 1.5).applyMatrix4(TF); p.z += curva(p.x); T.mz.push(p); }
      imanes(T, R);
      T.fx = escaner(); g.scene.add(T.fx.G); }
    tag(R); return T; }

  /* ---------------- 👁 escáner de la mochila magnética ----------------
     Abierta, el ojo busca por el suelo con un cono de luz, se fija en algo (un cristal, una piedra, una bolita de polvo),
     lo vuelve holograma, lo sube por el rayo hecho chispas hasta el ojo y enseña encima una copia en holograma girando. */
  function escaner() {
    const G = new THREE.Group(), add = (geo, mt, par = G) => { const m = new THREE.Mesh(geo, mt); m.layers.set(LA); m.frustumCulled = false; par.add(m); return m; };
    /* holograma: cian translúcido normal (con mezcla aditiva, sobre el cielo claro del juego se quemaba a blanco) */
    const holoM = (o = .55, c = 0x2fd8f5) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const rayas = lienzo(16, 128, (q, w, h) => { for (let y = 0; y < h; y += 8) { q.fillStyle = `rgba(160,250,255,${y % 32 ? .35 : .9})`; q.fillRect(0, y, w, 3); } }); rayas.wrapS = rayas.wrapT = THREE.RepeatWrapping; rayas.repeat.set(1, 3);
    const cono = add(new THREE.CylinderGeometry(.35, 1, 1, 28, 1, true).translate(0, -.5, 0), Object.assign(holoM(.4), { map: rayas }));
    const borde = add(new THREE.CylinderGeometry(.36, 1.02, 1, 28, 1, true).translate(0, -.5, 0), Object.assign(holoM(.25, 0x0aa6c8), { wireframe: true }));
    const mancha = add(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), Object.assign(holoM(.5), { map: lienzo(128, 128, (q, w) => { const c = w / 2; q.strokeStyle = 'rgba(180,255,255,.95)'; q.lineWidth = 4;
      for (const r of [60, 44, 26]) { q.beginPath(); q.arc(c, c, r, 0, Math.PI * 2); q.stroke(); } q.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; q.beginPath(); q.moveTo(c + Math.cos(a) * 26, c + Math.sin(a) * 26); q.lineTo(c + Math.cos(a) * 62, c + Math.sin(a) * 62); q.stroke(); } }) }));
    /* las cosas del suelo: cada una con su color de juego y su contorno, y una copia en holograma (relleno + alambre) */
    const COSAS = [[new THREE.OctahedronGeometry(2.2, 0).scale(1, 1.7, 1), 0xb48cff], [new THREE.DodecahedronGeometry(2.4, 0).scale(1.2, .7, 1), 0x9aa0a8], [new THREE.IcosahedronGeometry(1.9, 1), 0xffd36e]];
    const cosas = COSAS.map(([geo, c]) => { const o = new THREE.Group(); G.add(o); const m = part(geo, c, o); m.castShadow = true;
      const h = new THREE.Group(); o.add(h); add(geo, holoM(.35), h); add(geo, Object.assign(holoM(.9, 0x0aa6c8), { wireframe: true }), h); h.scale.setScalar(1.06); return { o, h, geo }; });
    /* chispas del rayo y la copia que gira encima de la mochila */
    const NCH = 70, pc = new Float32Array(NCH * 3), chis = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pc, 3)), new THREE.PointsMaterial({ color: 0x22d0f0, size: .7, transparent: true, opacity: .9, depthWrite: false, fog: false }));
    chis.layers.set(LA); chis.frustumCulled = false; G.add(chis);
    const vit = new THREE.Group(); vit.scale.setScalar(2.2); G.add(vit); const vitM = cosas.map(({ geo }) => { const q = new THREE.Group(); vit.add(q); add(geo, holoM(.28), q); add(geo, Object.assign(holoM(.95, 0x0aa6c8), { wireframe: true }), q); return q; });
    const peana = add(new THREE.RingGeometry(.9, 1.5, 40).rotateX(-Math.PI / 2), holoM(.45), vit);
    const haz = add(new THREE.CylinderGeometry(.9, 1.5, 2.2, 28, 1, true).translate(0, -1.1, 0), Object.assign(holoM(.18), { map: rayas }), vit);
    return { G, cono, borde, mancha, cosas, chis, pc, NCH, vit, vitM, peana, haz, rayas, f: 'nada', t: 0, i: 0, sitio: V(), mira: V() }; }

  /* ---------------- poner y quitar ---------------- */
  /* desde la v245 se trabaja solo con la magnética del dial: sale siempre por defecto, y la de asas ('dial') ya no se ofrece (Conciencia) */
  const ST = { calzado: 'calcetin', mochila: 'blancamag', traje: 'ninguno', piel: 'p-acuarela', tela: 't-cuero', t: 0, open: 0, blink: 2, bl: 0 };
  /* acuarela y cuero gastado salen por defecto (nota de Jancel txtg3b37). Lo guardado antes de eso (sin `v`) llevaba «lisa» sin que nadie la eligiera: no cuenta */
  try { const q = JSON.parse(localStorage.getItem(KEY) || '{}'); if (!q.v) { if (q.piel === 'p-lisa') delete q.piel; if (q.tela === 't-lisa') delete q.tela; } delete q.v; Object.assign(ST, q); } catch (e) {}
  ST.mochila = 'blancamag'; /* al abrir el Taller sale la blanca magnética: la predeterminada (nota de Jancel lcablgkp) */
  const SH = {}; let MO = null, MD = null, MM = null, MB = null, MBM = null;
  const straps = () => A.UB.children.filter(o => o.isMesh && !o.userData.tlVar && ((o.material.color && (o.userData.tlC0 ?? o.material.color.getHex()) === C.red) || (A.strapG && A.strapG.includes(o.geometry))));
  const TRJ = TRAJES.crear({ THREE, g }), TXP = TEX.crear({ THREE, g });
  function aplicar() {
    TRJ.ponTela(ST.tela); TRJ.poner(ST.traje); TXP.pon(ST.piel);
    const ZK = { slipon: zapato, calcetin }, k = ST.calzado, f = ZK[k];
    if (f && !SH[k]) SH[k] = A.shoes.map(s => { const z = f(); s.parent.add(z); return z; });
    for (const [q, L] of Object.entries(SH)) L.forEach(z => { z.visible = q === k; z.traverse(m => { if (m.isMesh && (m.material === hb || m.material === shm)) m.material = hbF; }); }); A.shoes.forEach(s => s.visible = !f);
    const cap = ST.mochila === 'capsula';
    if (cap && !MO) { MO = mochila(); A.pack.parent.add(MO.R); A.UB.add(MO.back); }
    const di = ST.mochila === 'dial'; if (di && !MD) { MD = dial(); A.pack.parent.add(MD.R); tag(MD.hooks); }
    const dm = ST.mochila === 'dialmag'; if (dm && !MM) { MM = dial(true); A.pack.parent.add(MM.R); }
    const bl = ST.mochila === 'blanca'; if (bl && !MB) { MB = blanca(); A.pack.parent.add(MB.R); }
    const bm = ST.mochila === 'blancamag'; if (bm && !MBM) { MBM = blanca(true); A.pack.parent.add(MBM.R); }
    if (MO) { MO.R.visible = MO.back.visible = cap; } if (MD) MD.R.visible = MD.hooks.visible = di; if (MM) MM.R.visible = MM.back.visible = dm; if (MB) MB.R.visible = bl; if (MBM) MBM.R.visible = MBM.back.visible = bm;
    const otra = cap || di || dm || bl || bm; A.pack.visible = !otra;
    /* la blanca lleva sus propias correas (dentro de blanca()): las del juego se esconden como con las demás */
    A.sinCorreas = otra; A.bocaLado = bl || bm; for (const o of straps()) { o.visible = !otra; if (o.userData.blM0) { o.material = o.userData.blM0; delete o.userData.blM0; } }
    sync(); }
  let elegir = function (tipo, id) { ST[tipo] = id; try { localStorage.setItem(KEY, JSON.stringify({ calzado: ST.calzado, mochila: ST.mochila, traje: ST.traje, piel: ST.piel, tela: ST.tela, v: 2 })); } catch (e) {} aplicar(); };
  const sst = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  /* abrir la magnética: 1) el aro gira un cuarto de vuelta (desbloquea), 2) los pétalos del cristal se encogen hacia el borde y se meten bajo el aro,
     3) el ojo sale un poco hacia fuera, se enciende y la pupila se abre; el aro de radar gira y el iris mira a lo que escanea (o a la cámara) */
  function ojo(T, t) { const a = T.op, ra = sst(0, .35, a), pa = sst(.25, .75, a), ea = sst(.55, 1, a);
    T.ring.rotation.z = -ra * Math.PI * .5 - (t * .5) * ea;
    if (T.entero) T.entero.visible = pa < .002;
    for (const m of T.pet) { const d = m.userData.dir, sc = 1 - .9 * pa; m.visible = pa >= .002 && pa < .995; m.scale.setScalar(sc); m.rotation.z = .45 * pa;
      m.position.set(m.userData.p0.x + d.x * 2.85 * .95 * (1 - sc), m.userData.p0.y + d.y * 2.85 * 1.08 * (1 - sc), m.userData.p0.z + .7 * pa); }
    for (const m of T.gl) m.visible = pa < .05; T.scan.visible = pa < .9;
    T.eye.visible = a > .2; T.eye.position.copy(T.eye.userData.p0); T.eye.position.z -= .6 * ea;
    T.irisM.color.setScalar(.12 + .88 * ea * (.9 + .1 * Math.sin(t * 7))); T.lens.material.opacity = .2 * ea; T.radar.material.opacity = .75 * ea; T.radar.rotation.z = -t * 3;
    const F = T.fx, fij = F && (F.f === 'fijar' || F.f === 'coger'); T.pupil.scale.setScalar(fij ? .55 + .1 * Math.sin(t * 20) : .8 + .25 * (1 - ea) + .08 * Math.sin(t * 1.7));
    let lx = 0, ly = 0; const tg = F && F.f !== 'nada' && F.f !== 'espera' ? F.mira : ST.cam && ST.cam.position;
    if (tg && ea > 0) { T.R.updateMatrixWorld(true); const p = T.R.worldToLocal(tg.clone()).sub(T.dc).normalize(); lx = Math.max(-1, Math.min(1, p.x * 1.5)) * .55; ly = Math.max(-1, Math.min(1, p.y * 1.5)) * .55; }
    T.iris.position.x += (lx * ea - T.iris.position.x) * .2; T.iris.position.y += (ly * ea - T.iris.position.y) * .2; }
  /* el escáner en el mundo: busca, se fija, lo coge por el rayo y enseña el holograma; se ve con el alien entero (no en la vista aislada) */
  const _a = V(), _b = V(), _u = V(0, -1, 0);
  function escanea(T) { const F = T.fx, dt = ST.dt || .016, t = ST.t; if (!F) return;
    const on = A.body.layers.isEnabled(LA) && A.root.visible; F.G.visible = on; if (!on) return;
    T.R.updateMatrixWorld(true); A.root.updateMatrixWorld(true);
    const raiz = V().setFromMatrixPosition(A.root.matrixWorld), suelo = raiz.y + .02, atras = V(0, 0, -1).transformDirection(T.R.matrixWorld).setY(0).normalize(), lado = V(atras.z, 0, -atras.x);
    const E = T.eye.localToWorld(V(0, 0, -.9));
    const colocar = () => { F.sitio.copy(raiz).addScaledVector(atras, 13 + Math.random() * 5).addScaledVector(lado, Math.random() * 14 - 7); F.sitio.y = suelo + 2.4; F.listo = true; };
    if (!F.listo) colocar();
    F.rayas.offset.y -= dt * 1.6; F.t += dt;
    const C = F.cosas[F.i], abierto = T.op > .97;
    F.cosas.forEach((c, j) => { c.o.visible = j === F.i && F.f !== 'holo' && F.f !== 'espera'; c.h.visible = false; });
    if (!abierto && F.f !== 'nada') { F.f = 'nada'; F.t = 0; }
    /* cerrada no queda nada en el suelo: la cosa aparece (crece) mientras se abre y se va al cerrar */
    if (F.f === 'nada') { const cr = sst(.55, 1, T.op); C.o.visible = cr > .01; C.o.position.copy(F.sitio); C.o.scale.setScalar(Math.max(.01, cr)); C.o.rotation.set(0, t * .4, 0); C.o.children[0].visible = true;
      for (const m of [F.cono, F.borde, F.mancha, F.chis]) m.visible = false; F.vit.visible = false; if (abierto) { F.f = 'buscar'; F.t = 0; } return; }
    const rayo = (r, o) => { _a.subVectors(F.mira, E); const L = _a.length(); for (const m of [F.cono, F.borde]) { m.visible = true; m.position.copy(E); m.quaternion.setFromUnitVectors(_u, _a.normalize()); m.scale.set(r, L, r); }
      F.cono.material.opacity = .35 * o; F.borde.material.opacity = .22 * o; };
    F.chis.visible = false; F.vit.visible = false; F.mancha.visible = false;
    if (F.f === 'buscar') { const u = Math.min(1, F.t / 2.2), w = 1 - u;
      F.mira.copy(F.sitio).addScaledVector(lado, Math.sin(F.t * 2.6) * 9 * w).addScaledVector(atras, Math.cos(F.t * 1.9) * 4 * w); F.mira.y = suelo;
      rayo(5.5 - 1.5 * u, .8 + .2 * Math.sin(t * 13)); F.mancha.visible = true; F.mancha.position.copy(F.mira).setY(suelo + .05); F.mancha.scale.setScalar(6 - 1.5 * u); F.mancha.rotation.y = t * 2;
      C.o.position.copy(F.sitio); if (u >= 1) { F.f = 'fijar'; F.t = 0; } }
    else if (F.f === 'fijar') { const u = Math.min(1, F.t / .8); F.mira.copy(F.sitio).setY(suelo);
      rayo(4.2, 1); F.mancha.visible = true; F.mancha.position.copy(F.sitio).setY(suelo + .05); F.mancha.scale.setScalar(4.2 + .5 * Math.sin(t * 16)); F.mancha.rotation.y = -t * 4;
      C.o.position.copy(F.sitio); C.o.position.y += 1.5 * sst(0, 1, u); C.o.rotation.y += dt * 4; C.h.visible = Math.sin(t * 40) > -.3; C.o.children[0].visible = u < .7 || Math.sin(t * 50) > 0;
      if (u >= 1) { F.f = 'coger'; F.t = 0; } }
    else if (F.f === 'coger') { const u = sst(0, 1, F.t / 1.3); _b.copy(F.sitio); _b.y += 1.5;
      C.o.position.lerpVectors(_b, E, u); C.o.scale.setScalar(Math.max(.02, 1 - .95 * u)); C.o.rotation.y += dt * (6 + 14 * u); C.o.children[0].visible = false; C.h.visible = true;
      F.mira.copy(C.o.position); rayo(.6 + 3.4 * (1 - u), 1);
      F.chis.visible = true; for (let i = 0; i < F.NCH; i++) { const f = ((i / F.NCH) + F.t * 1.4) % 1, q = Math.max(0, f - (1 - u) * .2);
        _a.lerpVectors(_b, E, q); const j = (1 - q) * 2.6; F.pc[i * 3] = _a.x + Math.sin(i * 7.1 + t * 9) * j; F.pc[i * 3 + 1] = _a.y + Math.cos(i * 3.3 + t * 7) * j; F.pc[i * 3 + 2] = _a.z + Math.sin(i * 5.7 + t * 8) * j; }
      F.chis.geometry.attributes.position.needsUpdate = true; F.chis.material.opacity = .9 * (1 - u * .4);
      if (F.t >= 1.3) { F.f = 'holo'; F.t = 0; } }
    else if (F.f === 'holo') { const u = F.t / 2.8, ap = sst(0, .12, u) * (1 - sst(.85, 1, u));
      F.vit.visible = true; F.vit.position.copy(E).addScaledVector(atras, 9); F.vit.position.y -= 2 + .25 * Math.sin(t * 2.5);
      F.vitM.forEach((q, j) => { q.visible = j === F.i; q.rotation.y = t * 1.6; q.position.y = 1.4; q.scale.setScalar(.9 * ap * (1 + .04 * Math.sin(t * 31))); });
      const fl = ap * (Math.sin(t * 47) > -.85 ? 1 : .3); F.vitM[F.i].children[0].material.opacity = .4 * fl; F.vitM[F.i].children[1].material.opacity = .95 * fl;
      F.peana.material.opacity = .45 * ap; F.haz.material.opacity = .18 * ap; F.peana.rotation.y = -t * 2;
      F.mira.copy(F.vit.position); rayo(1.2, .6 * ap); if (u >= 1) { F.f = 'espera'; F.t = 0; } }
    else if (F.f === 'espera') { F.cono.visible = F.borde.visible = false; if (F.t >= 1) { F.cosas[F.i].o.scale.setScalar(1); F.cosas[F.i].o.children[0].visible = true; F.i = (F.i + 1) % F.cosas.length; colocar(); F.f = 'buscar'; F.t = 0; } } }
  /* las piezas nuevas copian el sitio de las de antes justo antes de dibujar (pisan igual y la mochila se mece con la misma inercia) */
  function sync() {
    for (const L of Object.values(SH)) if (L[0].visible) L.forEach((z, i) => { const s = A.shoes[i]; z.position.copy(s.position); z.quaternion.copy(s.quaternion); z.scale.copy(s.scale); });
    if (MM && MM.fx && !MM.R.visible) MM.fx.G.visible = false;
    for (const T of [MD, MM]) if (T && T.R.visible) { const t = ST.t; T.R.position.copy(A.pack.position); T.R.quaternion.copy(A.pack.quaternion);
      /* la magnética abre a su ritmo (algo más de un segundo, por pasos): gira el aro, se recoge el diafragma y sale el ojo */
      if (T.mag) T.op = Math.max(0, Math.min(1, (T.op || 0) + (ST.ab ? 1 : -1) * (ST.dt || 0) * .85));
      const k = T.mag ? sst(0, .35, T.op) : ST.open;
      /* magnética: se separa un poco de la espalda y flota (sube y baja despacio); abierta se aleja algo más y los anillos van más deprisa */
      if (T.mag) { const gap = T.gap0 + 1.4 * T.op, hov = .32 * Math.sin(t * 2.1); T.R.translateZ(-gap); T.R.translateY(hov); T.R.rotateZ(.025 * Math.sin(t * 1.3));
        for (const m of T.rings) { const f = (t * (.8 + 1.2 * k) + m.userData.k) % 1, z0 = m.userData.p.z + .45, z1 = m.userData.p.zs - .62 + gap; m.position.z = z0 + f * (z1 - z0); m.position.y = m.userData.p.y - hov * f; m.scale.setScalar(.75 + .45 * f); m.material.opacity = .7 * Math.sin(f * Math.PI); } }
      /* abierta: el aro del dial gira y el cristal brilla más; las flechas se encienden por turnos; las luces de arriba parpadean */
      if (T.mag) ojo(T, t); else T.ring.rotation.z = -t * 2.5 * k;
      T.face.material.color.setScalar(.82 + .12 * Math.sin(t * 2.2) + .25 * k);
      for (const m of T.chev) { const f = ((t * (1.6 + 2.5 * k) - m.userData.k * .33) % 1 + 1) % 1; m.material.opacity = .35 + .65 * Math.max(0, 1 - f * 2.2); }
      T.scan.rotation.z = -t * (.7 + 2.2 * k); T.scan.material.opacity = .55 + .45 * k;
      /* las luces de arriba parpadean y miran un poquito hacia la cámara (como ojos) */
      const bl = ST.bl > 0 ? Math.max(.08, Math.abs(ST.bl - .07) / .07) : 1; let lx = 0, ly = 0;
      if (ST.cam) { const p = T.R.worldToLocal(ST.cam.position.clone()).sub(T.dc).normalize(); lx = Math.max(-1, Math.min(1, p.x * 1.6)) * .32; ly = Math.max(-1, Math.min(1, p.y * 1.6)) * .22; }
      for (const e of T.eyes) { e.scale.y = bl; e.position.set(e.userData.p0.x + lx, e.userData.p0.y + ly, e.userData.p0.z); }
      if (T.mag) escanea(T); }
    for (const T of [MB, MBM]) if (T && T.R.visible) { T.R.position.copy(A.pack.position); T.R.quaternion.copy(A.pack.quaternion); const k = sst(0, 1, ST.open); for (const D of T.door) D.position.set(D.userData.s * .4 * k, 0, 3.4 * k);
      /* la magnética flota como la del dial: separada de la espalda, sube y baja despacio, y los anillos van de sus imanes a los de la espalda */
      if (T.mag) { const t = ST.t, gap = T.gap0 + .6 * k, hov = .32 * Math.sin(t * 2.1); T.R.translateZ(-gap); T.R.translateY(hov); T.R.rotateZ(.025 * Math.sin(t * 1.3));
        for (const m of T.rings) { const f = (t * (.8 + 1.2 * k) + m.userData.k) % 1, z0 = m.userData.p.z + .45, z1 = m.userData.p.zs - .62 + gap; m.position.z = z0 + f * (z1 - z0); m.position.y = m.userData.p.y - hov * f; m.scale.setScalar(.75 + .45 * f); m.material.opacity = .7 * Math.sin(f * Math.PI); } } }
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
  function paso(dt, camera, abierta) { ST.t += dt; ST.dt = dt; ST.ab = !!abierta; ST.cam = camera; ST.open += ((abierta ? 1 : 0) - ST.open) * Math.min(1, dt * 5);
    ST.blink -= dt; if (ST.blink <= 0) { ST.bl = .14; ST.blink = 2.2 + Math.random() * 3; } if (ST.bl > 0) ST.bl = Math.max(0, ST.bl - dt);
    if (window.__tpost !== hook) { prev = window.__tpost; window.__tpost = hook; } }
  /* con seguro: si otro módulo se engancha a __tpost envolviendo al de antes, al reengancharse los dos se llamarían sin fin y se pararía el dibujo */
  let prev = window.__tpost, dentro = false; const hook = () => { if (dentro) return; dentro = true; try { prev && prev(); sync(); } finally { dentro = false; } }; window.__tpost = hook;
  aplicar();
  /* para aislar en el Taller: qué grupos hay puestos de cada tipo, todas sus piezas (sin contornos) y encender/apagar sus contornos */
  const piezas = t => t === 'traje' ? TRJ.piezas() : t === 'calzado' ? (SH[ST.calzado] || []) : ST.mochila === 'capsula' && MO ? [MO.R, MO.back] : ST.mochila === 'dial' && MD ? [MD.R, MD.hooks] : ST.mochila === 'dialmag' && MM ? [MM.R, MM.back] : ST.mochila === 'blanca' && MB ? [MB.R] : ST.mochila === 'blancamag' && MBM ? [MBM.R, MBM.back] : [];
  const todos = () => [...Object.values(SH).flat(), ...(MO ? [MO.R, MO.back] : []), ...(MD ? [MD.R, MD.hooks] : []), ...(MM ? [MM.R, MM.back, MM.hooks] : []), ...(MB ? [MB.R] : []), ...(MBM ? [MBM.R, MBM.back] : []), ...TRJ.piezas()];
  let hullOn = true; const esHull = m => m.material === hb || m.material === shm || m.material === hbF;
  /* la mochila va sin contorno negro (nota de Jancel: "elimina los contornos negros de la mochila y de los zapatos");
     los zapatos lo recuperan pero más fino que el del alien (nota siguiente de Jancel) */
  const SIN_CONTORNO = true, zap = () => Object.values(SH).flat();
  function contornos(on) { hullOn = on; const Z = new Set(zap()); for (const G of todos()) G.traverse(m => { if (m.isMesh && esHull(m)) m.visible = on && (Z.has(G) || !SIN_CONTORNO); }); }
  contornos(true);
  const mallas = () => { const out = []; for (const G of todos()) G.traverse(m => { if (m.isMesh && !esHull(m) && m.geometry.attributes.position.count > 8) out.push(m); }); return out; };
  const elegir0 = elegir; elegir = (t, k) => { elegir0(t, k); contornos(hullOn); };
  /* notas con chincheta sobre una variante: cada pieza se nombra por su variante y su número dentro de ella (w:dial:12), así la chincheta se guarda y vuelve a su sitio */
  const grupos = (t, k) => t === 'traje' ? TRJ.piezas(k) : t === 'calzado' ? (SH[k] || []) : k === 'capsula' ? (MO ? [MO.R, MO.back] : []) : k === 'dial' ? (MD ? [MD.R, MD.hooks] : []) : k === 'dialmag' ? (MM ? [MM.R, MM.back] : []) : k === 'blanca' ? (MB ? [MB.R] : []) : k === 'blancamag' ? (MBM ? [MBM.R, MBM.back] : []) : [];
  const lista = (t, k) => { const out = []; for (const G of grupos(t, k)) G.traverse(m => { if (m.isMesh && !esHull(m) && m.userData.tlVar) out.push(m); /* tlVar: las piezas propias (las mallas y marcas que añade el Taller no lo llevan) */ }); return out; };
  const cual = m => { for (const [t, , ls] of TIPOS) for (const [k] of ls) { const i = lista(t, k).indexOf(m); if (i >= 0) return { t, k, i }; } return null; };
  const clave = m => { const q = m && cual(m); return q ? `w:${q.k}:${q.i}` : ''; };
  const porClave = c => { const [, k, i] = String(c).split(':'), T = TIPOS.find(([, , ls]) => ls.some(x => x[0] === k)); return T ? lista(T[0], k)[+i] || null : null; };
  const nombre = m => { const q = m && cual(m); if (!q) return ''; const lab = TIPOS.find(x => x[0] === q.t)[2].find(x => x[0] === q.k)[1]; return `${lab} · pieza ${q.i + 1}`; };
  return { elegir: (t, k) => elegir(t, k), paso, piezas, todos, mallas, contornos, clave, porClave, nombre, estado: () => ({ calzado: ST.calzado, mochila: ST.mochila, traje: ST.traje, piel: ST.piel, tela: ST.tela }) };
}
