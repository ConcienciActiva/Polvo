// ============================================================
//  LA NAVE del alien — modelada desde cero (pedida por Conciencia, 2026-12-29: «una nave mejor, más acorde»)
//  Habla el mismo idioma que él y su mochila: formas redondas, rojo de mochila, metal gris, ranura negra con costillas,
//  luces cian, la raya azul de su cabeza pintada en el casco y una antena con bolita como la suya.
//  Mide ~260 × 190 (la misma huella que la de antes). +x = morro (clavado en la tierra), −x = motores, +z = lado de la escotilla.
//  Todo lo opaco va en una sola malla con el color por vértice: pocas llamadas de dibujo.
// ============================================================
export function nave(THREE) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), KX = 1.36, R = new THREE.Group();
  const CO = { crema: 0xf1ebdd, rojo: 0xcf4f3d, metal: 0xb4b8ba, gris: 0x7f858a, oscuro: 0x2b2e34, negro: 0x1d1f24, azul: 0x2f8fd6, verde: 0x7fbf74, naranja: 0xf0973a, hollin: 0x4a4542, tierra: 0xa5583c, panza: 0x666c73 };
  const sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const col = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);

  /* ---------- acumulador: junta piezas en una malla (posición, normal y color) ---------- */
  const bolsa = () => ({ p: [], n: [], c: [], ix: [] });
  const OP = bolsa(), LUZ = bolsa(), AMB = bolsa();   /* opaco · luces cian · luces ámbar (ventanas y escotilla) */
  function pon(B, geo, color, m) { const g = geo.index ? geo : geo; if (!g.attributes.normal) g.computeVertexNormals(); if (m) g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal, gc = g.attributes.color, b0 = B.p.length / 3, c = typeof color === 'number' ? new THREE.Color(color) : null, q = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); B.p.push(q.x, q.y, q.z); B.n.push(nn.x, nn.y, nn.z);
      const k = c || (typeof color === 'function' ? color(q, nn) : null) || new THREE.Color(gc.getX(i), gc.getY(i), gc.getZ(i)); B.c.push(k.r, k.g, k.b); }
    const flip = m && m.determinant() < 0, ix = g.index ? g.index.array : Uint32Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) B.ix.push(b0 + ix[i], b0 + ix[i + (flip ? 2 : 1)], b0 + ix[i + (flip ? 1 : 2)]); }
  function malla(B, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.ix); g.computeBoundingSphere(); return new THREE.Mesh(g, mat); }
  /* caja redondeada (la misma familia de formas que la mochila) */
  const caja = (hx, hy, hz, e = .42, s = 14) => { const g = new THREE.SphereGeometry(1, s + 6, s), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * hx, f(p.getY(i)) * hy, f(p.getZ(i)) * hz); g.computeVertexNormals(); return g; };
  const tubo = (pts, r, s = 40, k = 8, cerrado = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, cerrado, 'catmullrom', .5), s, r, k, cerrado);
  /* superficie de revolución ovalada: perfil [r, y] de fuera hacia dentro */
  function torno(perfil, nT = 112, nP = 0, suave = true) { let P = perfil.map(([r, y]) => new THREE.Vector2(r, y)); if (suave && nP) P = new THREE.SplineCurve(P).getPoints(nP);
    const v = [], ix = [], w = nT + 1; for (let j = 0; j < P.length; j++) for (let i = 0; i <= nT; i++) { const a = i / nT * Math.PI * 2; v.push(P[j].x * Math.cos(a) * KX, P[j].y, P[j].x * Math.sin(a)); }
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < nT; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j < P.length; j++) { const a = j * w, b = a + nT, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g; }

  /* ---------- casco de arriba ---------- */
  const CAS = [[97, 4], [96, 12], [88, 23], [72, 32.5], [57, 38], [50, 40]], cur = new THREE.SplineCurve(CAS.map(([r, y]) => new THREE.Vector2(r, y)));
  /* punto del casco: a = ángulo, r = radio → posición, normal y base para pegar piezas (x a lo largo del borde, y hacia arriba por el casco, z hacia fuera) */
  const yDe = r => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (cur.getPoint(m).x > r) lo = m; else hi = m; } return cur.getPoint(lo).y; };
  const pt = (a, r, o = 0) => { const P = (a, r) => V(r * Math.cos(a) * KX, yDe(r), r * Math.sin(a)), p = P(a, r); if (!o) return p; return p.addScaledVector(nor(a, r), o); };
  const nor = (a, r) => { const P = (a, r) => V(r * Math.cos(a) * KX, yDe(r), r * Math.sin(a)), ta = P(a + .01, r).sub(P(a - .01, r)), tr = P(a, r - .6).sub(P(a, Math.min(96.8, r + .6))); const n = ta.clone().cross(tr).normalize(); return n.y < 0 ? n.negate() : n; };
  const base = (a, r, o = 0) => { const n = nor(a, r), up = pt(a, r - 1).sub(pt(a, r + 1)).normalize(), x = up.clone().cross(n).normalize(); return new THREE.Matrix4().makeBasis(x, up, n).setPosition(pt(a, r, o)); };
  const G = Math.PI / 180, HERIDA = { a: 218 * G, r: 72 };
  const pinta = q => { const r = Math.hypot(q.x / KX, q.z), a = Math.atan2(q.z, q.x / KX), c = col(CO.crema), banda = sst(73, 73.8, r) * (1 - sst(87.6, 88.4, r)); c.lerp(col(CO.rojo), banda);
    /* polvo rojo del surco: se pega abajo y hacia el morro */ c.lerp(col(CO.tierra), .55 * sst(80, 97, r) * (.35 + .65 * sst(-.2, .9, Math.cos(a))) * (.75 + .25 * Math.sin(a * 9 + r * .3)));
    /* hollín alrededor de la herida y hacia atrás */ const h = pt(HERIDA.a, HERIDA.r), d = Math.hypot(q.x - h.x, (q.z - h.z) * 1.15); c.lerp(col(CO.hollin), .72 * (1 - sst(20, 50, d + 4 * Math.sin(a * 23)))); return c; };
  pon(OP, torno(CAS, 144, 34), pinta);
  /* raya azul, como la de su cabeza: un brochazo de punta redonda que sube por el morro */
  { const a0 = 58 * G, L = 26, W = 3.6, v = [], ix = []; for (let i = 0; i <= L; i++) { const u = i / L, r = 71.5 - 20 * u, a = a0 + .1 * Math.sin(u * 2.2), w = W * Math.pow(Math.max(0, 1 - Math.abs(2 * u - 1) ** 3.2), .5) / (r * 1.1); for (const s of [-1, -.33, .33, 1]) { const p = pt(a + s * w, r, .35); v.push(p.x, p.y, p.z); } }
    for (let i = 0; i < L; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(20) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); } pon(OP, g, CO.azul); }
  /* juntas entre chapas: finas y hundidas de color, no líneas negras */
  for (const r of [73.4, 88]) pon(OP, tubo(Array.from({ length: 72 }, (_, i) => pt(i / 72 * 6.28319, r, .05)), .42, 180, 5, true), 0x7b3a30);
  for (let k = 0; k < 10; k++) { const a = (k * 36 + 14) * G; if (Math.abs(a - HERIDA.a) < .3) continue; pon(OP, tubo([73, 67, 61, 55, 51].map(r => pt(a, r, .05)), .38, 16, 5), 0xa39c8e); for (const r of [70.5, 54.5]) for (const s of [-1, 1]) pon(OP, new THREE.SphereGeometry(.85, 8, 6), 0x9a958a, new THREE.Matrix4().setPosition(pt(a + s * 2.6 / r, r, .1))); }

  /* ---------- borde: aro de metal con ranura negra y costillas (la columna de su mochila, dando la vuelta a la nave) ---------- */
  pon(OP, torno([[95, 7.5], [99.5, 7], [102, 4.6], [102.2, 3.4], [100.6, 3], [100.6, -3], [102.2, -3.4], [102, -4.6], [99.5, -7], [95, -7.5]].reverse(), 144, 0, false), q => { const c = col(Math.abs(q.y) < 3.2 && Math.hypot(q.x / KX, q.z) < 101.4 ? CO.negro : CO.metal); return Math.abs(q.y) > 3.1 ? c.lerp(col(CO.tierra), .35 * sst(.1, 1, q.x / 130)) : c; });
  for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, p = V(101 * Math.cos(a) * KX, 0, 101 * Math.sin(a)), yw = Math.atan2(Math.cos(a), Math.sin(a) * KX); const m = new THREE.Matrix4().makeRotationY(yw).setPosition(p);
    if (k % 9 === 4) pon(LUZ, caja(3.1, 1.7, 1.3, .5, 8), k % 27 === 4 ? 0x2a4a50 : 0x8ff0ff, m); else pon(OP, caja(1.15, 2.7, 1, .5, 6), 0x3a3e45, m); }

  /* ---------- panza ---------- */
  pon(OP, torno([[95.5, -7], [92, -15], [78, -25], [56, -33], [30, -38], [.01, -39.5]].reverse(), 112, 22), q => { const r = Math.hypot(q.x / KX, q.z), c = col(CO.panza); c.lerp(col(CO.hollin), .4 * sst(90, 40, r)); c.lerp(col(CO.tierra), .55 * sst(-.3, 1, q.x / 120) * (.8 + .2 * Math.sin(q.z * .4))); return c; });
  for (let k = 0; k < 14; k++) { const a = (k / 14 * 360 + 8) * G; pon(OP, tubo([[94.5, -10], [84, -22], [62, -31.6], [42, -36.4]].map(([r, y]) => V(r * Math.cos(a) * KX, y, r * Math.sin(a))), .8, 18, 6), 0x4d5259); }

  /* ---------- cabina: aro, cristal, arcos y por dentro ---------- */
  pon(OP, torno([[55, 37], [56, 40], [55, 43.5], [51, 45.5], [47.5, 45], [46.5, 42]], 112, 20), CO.metal);
  pon(OP, torno([[57.2, 37.4], [57.6, 38.6], [56, 40.2]], 112, 6), CO.oscuro);
  for (let k = 0; k < 16; k++) { const a = (k * 22.5 + 11) * G; pon(OP, new THREE.SphereGeometry(1.25, 10, 7), CO.gris, new THREE.Matrix4().setPosition(V(52.6 * Math.cos(a) * KX, 45, 52.6 * Math.sin(a)))); }
  const RX = 46.8 * KX, RY = 41, RZ = 46.8, Y0 = 43.5;
  { const g = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(RX + 1, 1, RZ + 1).translate(0, 41.5, 0); pon(OP, g, 0x3b4047); }
  { /* suelo: placa clara con juntas y, detrás del asiento, una maceta: su jardín de viaje */ const e = (rx, rz, y, c) => pon(OP, new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(4, y, 0), c); e(50, 36, 41.9, 0x5a616a); e(46, 32.5, 42.2, 0x4a5058);
    for (const z of [-16, 0, 16]) pon(OP, caja(34, .5, .7, .5, 6), 0x363b42, new THREE.Matrix4().setPosition(4, 42.3, z));
    const M = new THREE.Matrix4().setPosition(-43, 42, 18); pon(OP, new THREE.LatheGeometry([[.01, 0], [4.2, 0], [5.4, 7], [6.2, 7.4], [6.2, 9.4], [5, 9.4], [4.6, 8]].map(([a, b]) => new THREE.Vector2(a, b)), 24), CO.naranja, M); pon(OP, new THREE.CircleGeometry(4.9, 20).rotateX(-Math.PI / 2).translate(0, 8.4, 0), 0x4a3428, M);
    for (let k = 0; k < 7; k++) { const a = k * 2.4, l = 7 + (k % 3) * 2, m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(.35 + .1 * (k % 4))); m.setPosition(-43, 50, 18); pon(OP, new THREE.SphereGeometry(1, 10, 8).scale(1.9, l * .62, .7).translate(0, l * .6, 0), k % 2 ? 0x6fae5e : 0x87c26d, m); } }
  for (const u of [-.42, .42]) { const pts = []; for (let i = 0; i <= 28; i++) { const b = Math.PI * i / 28, k = Math.sqrt(1 - u * u) * 1.012; pts.push(V(u * RX, Y0 + Math.sin(b) * RY * k, Math.cos(b) * RZ * k)); } pon(OP, tubo(pts, 1.5, 48, 8), CO.metal); }
  /* asiento (rojo, hecho a su medida), consola con pantallas y palanca */
  { const T = (x, y, z, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z);
    pon(OP, caja(11, 4, 12), CO.rojo, T(-14, 47, 0)); pon(OP, caja(4, 14, 11.5), CO.rojo, T(-27, 58, 0, .16)); pon(OP, caja(3.2, 4.4, 7), 0x9c3a2e, T(-29.5, 73, 0, .16)); pon(OP, caja(5, 3.2, 5), CO.gris, T(-15, 42.5, 0));
    for (const s of [-1, 1]) pon(OP, caja(8, 1.6, 2), CO.oscuro, T(-15, 53, s * 13.4));
    pon(OP, caja(8, 9, 25, .5), CO.metal, T(33, 48, 0, .1)); pon(OP, caja(5.5, 7, 23, .5), CO.oscuro, T(28.6, 52, 0, .42));
    for (const [z, w] of [[-13, 6], [0, 5], [13, 6]]) pon(LUZ, caja(.7, 4.2, w, .35, 8), z ? 0x7fe9ff : 0xffb65a, T(24, 54.4, z, .42));
    pon(OP, tubo([V(14, 42, 0), V(13, 50, 0), V(9, 56, 0)], 1.1, 10, 7), CO.gris); pon(OP, new THREE.SphereGeometry(2.7, 14, 10), CO.naranja, T(8.6, 57.4, 0)); }

  /* ---------- motores: una campana grande y dos pequeñas ---------- */
  const motor = (x, y, z, r, l) => { const M = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, y, z), L = (P, s = 44) => new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a * r, b * l)), s);
    pon(OP, L([[.62, -.5], [.86, -.3], [.9, 0], [.82, .1]]), CO.gris, M); pon(OP, L([[.8, .06], [.84, .2], [.98, .62], [1.08, .96], [1.1, 1.02], [1.04, 1.05], [.96, 1], [.86, .62], [.7, .25], [0, .2]]), q => { const d = Math.hypot(q.y - y, q.z - z) / r, f = (x - q.x) / l; return col(CO.metal).lerp(col(CO.hollin), d < .97 && f > .19 ? .92 : .5 * sst(.4, 1, f)); }, M);
    pon(OP, new THREE.TorusGeometry(.93 * r, .075 * r, 10, 44), CO.rojo, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x - .42 * l, y, z)); pon(AMB, new THREE.SphereGeometry(.42 * r, 16, 8).scale(.35, 1, 1), 0xa4562c, new THREE.Matrix4().setPosition(x - .26 * l, y, z)); };
  motor(-139, 1, 0, 21, 25); motor(-125, 0, 47, 12, 19); motor(-125, 0, -47, 12, 19);

  /* ---------- aletas: la de cola y dos laterales (la del otro lado, partida) ---------- */
  const aleta = (P, gr) => { const s = new THREE.Shape(); s.moveTo(...P[0]); for (let i = 1; i < P.length; i++) { const q = P[i]; q.length === 4 ? s.quadraticCurveTo(...q) : s.lineTo(...q); } const g = new THREE.ExtrudeGeometry(s, { depth: gr, bevelEnabled: true, bevelSize: 1.8, bevelThickness: 1.6, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -gr / 2); return g; };
  /* la cola va en tres tramos (rojo, franja crema y punta azul), cada uno con su canto redondeado */
  { const sh = new THREE.Shape(); sh.moveTo(-62, 28); sh.quadraticCurveTo(-74, 54, -101, 76); sh.quadraticCurveTo(-109, 82, -114, 75); sh.quadraticCurveTo(-117, 60, -110, 40); sh.quadraticCurveTo(-108, 26, -112, 14); sh.lineTo(-62, 28);
    const P = sh.getPoints(18), corta = (P, y, arriba) => { const o = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], a = arriba ? A.y >= y : A.y <= y, b = arriba ? B.y >= y : B.y <= y; if (a) o.push([A.x, A.y]); if (a !== b) { const u = (y - A.y) / (B.y - A.y); o.push([A.x + (B.x - A.x) * u, y]); } } return o.filter((q, i) => { const n = o[(i + 1) % o.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) > .05; }); }, xy = P => P.map(([x, y]) => ({ x, y }));
    pon(OP, aleta(corta(P, 53, false), 3.4), CO.rojo); pon(OP, aleta(corta(xy(corta(P, 56, true)), 60.5, false), 3), CO.crema); pon(OP, aleta(corta(P, 63.5, true), 3.4), CO.azul); }
  for (const s of [1, -1]) { const g = aleta(s > 0 ? [[4, -8], [-6, 13, -28, 27], [-36, 31, -40, 25], [-41, 12, -36, -8]] : [[4, -8], [-4, 8, -13, 13], [-17, 9], [-22, 13], [-27, 7], [-36, 7], [-36, -8]], 2.6);
    const a = s * 139 * G, p = pt(a, 88), ax = V(1, 0, -s * .62).normalize(), fuera = V(-.42, .42, s).normalize(), z = ax.clone().cross(fuera).normalize(), y = z.clone().cross(ax).normalize();
    pon(OP, g, CO.rojo, new THREE.Matrix4().makeBasis(ax, y, z).setPosition(p)); }

  /* ---------- antena con bolita, como la suya (doblada del golpe) ---------- */
  const bola = V(-61, 86, -31); { const q = pt(207 * G, 62); pon(OP, caja(4.6, 2.2, 4.6), CO.gris, new THREE.Matrix4().setPosition(q)); pon(OP, tubo([q, V(q.x - 1, q.y + 16, q.z - 1), V(q.x + 6, q.y + 34, q.z - 3), bola], 1.15, 26, 8), CO.verde); }
  const bolaM = new THREE.MeshToonMaterial({ color: CO.verde, emissive: 0x8ff7d4, emissiveIntensity: .1 }), bolaG = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 14), bolaM); bolaG.position.copy(bola); R.add(bolaG);

  /* ---------- ojos de buey en la banda roja ---------- */
  for (const g0 of [26, 48, 70, -40, -64, -88]) { const M = base(g0 * G, 80.6, .4); pon(OP, new THREE.TorusGeometry(6.2, 1.5, 10, 32), CO.metal, M.clone()); pon(AMB, new THREE.SphereGeometry(5.9, 20, 8).scale(1, 1, .22), 0xffc878, M.clone()); }

  /* ---------- escotilla abierta y escalerilla: por aquí salió él ---------- */
  { const a = 103 * G, M = base(a, 80, .2), en = (g, c, x, y, z, rx = 0, B = OP) => pon(B, g, c, M.clone().multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z)));
    en(caja(16.5, 13.5, 2.2, .4), CO.metal, 0, 0, 0); en(caja(13.6, 10.8, 2.2, .4), CO.negro, 0, 0, .9); en(caja(12.4, 9.4, 1.4, .4), 0xffb765, 0, -.4, 2, 0, AMB); en(caja(12, 3.6, 1.2, .4), CO.oscuro, 0, -6.2, 2.8);
    /* puerta: bisagra arriba, levantada */ en(caja(13.4, 10.8, 1.5, .42), CO.rojo, 0, 19.2, 10.2, 1.12); en(caja(8.8, 6.4, 1.6, .42), CO.crema, 0, 19.6, 10.9, 1.12); for (const s of [-1, 1]) { en(caja(1.6, 2.2, 1.8), CO.gris, s * 8, 12.6, 2.2); en(new THREE.CylinderGeometry(.6, .6, 15, 8), CO.gris, s * 11.4, 9.6, 8.4, 1.0); }
    const out = V(Math.cos(a), 0, Math.sin(a) * KX).normalize(), p0 = V(103 * Math.cos(a) * KX, 0, 103 * Math.sin(a)), yw = Math.atan2(out.x, out.z), L = [];
    for (const s of [-1, 1]) { const o = V(Math.cos(yw), 0, -Math.sin(yw)).multiplyScalar(s * 9), P = [p0.clone().addScaledVector(out, -5).add(V(0, 9, 0)), p0.clone().addScaledVector(out, 2).add(V(0, 5, 0)), p0.clone().addScaledVector(out, 8).add(V(0, -14, 0)), p0.clone().addScaledVector(out, 15).add(V(0, -52, 0))].map(q => q.add(o)); L.push(P); pon(OP, tubo(P, 1.3, 24, 8), CO.metal); }
    for (let k = 0; k < 5; k++) { const y = -3 - k * 10, f = 5.4 + k * 2.3; pon(OP, caja(9.4, 1.1, 2.6), CO.naranja, new THREE.Matrix4().makeRotationY(yw).setPosition(p0.clone().addScaledVector(out, f).add(V(0, y, 0)))); } }

  /* ---------- la herida: chapa arrancada, costillas a la vista y cables sueltos (de aquí sale el humo) ---------- */
  { const { a, r } = HERIDA, N = 26, rad = k => 1 + .2 * Math.sin(k * 2.4) + .13 * Math.sin(k * 5.1 + 1), B = (k, f, o) => { const u = k / N * 6.28319; return pt(a + Math.cos(u) * 17 * f * rad(k) / r, r - Math.sin(u) * 12.5 * f * rad(k), o); }, v = [], ix = [], c0 = pt(a, r, .5); v.push(c0.x, c0.y, c0.z);
    for (let k = 0; k < N; k++) { const p = B(k, 1, .55); v.push(p.x, p.y, p.z); } for (let k = 0; k < N; k++) ix.push(0, 1 + k, 1 + (k + 1) % N); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); } pon(OP, g, CO.negro);
    for (const d of [-9, 0, 9]) pon(OP, tubo([r + 11, r + 4, r - 4, r - 11].map(q => pt(a + d / r, q, 1)), 1, 12, 6), CO.gris);
    /* bordes doblados hacia fuera */ for (let k = 0; k < N; k += 2) { const p = B(k, 1, .4), q = B(k + 1, 1.02, .4), s = B(k + .5, 1.13, 2.4 + 2.2 * Math.abs(Math.sin(k * 3.7))), g2 = new THREE.BufferGeometry(), n = nor(a, r).multiplyScalar(1.3), P = [p, q, s, p.clone().add(n), q.clone().add(n), s.clone().add(n)]; g2.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(z => [z.x, z.y, z.z]), 3)); g2.setIndex([0, 1, 2, 5, 4, 3, 0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3]); const g3 = g2.toNonIndexed(); g3.computeVertexNormals(); pon(OP, g3, k % 4 ? 0xb9b1a3 : 0x9b4034); }
    for (const [d, h, c] of [[-6, 17, CO.naranja], [2, 21, 0x3fb6c9], [8, 14, 0xd8c04a]]) { const p = pt(a + d / r, r + 3, 0), n = nor(a, r); pon(OP, tubo([p, p.clone().addScaledVector(n, h * .6), p.clone().addScaledVector(n, h).add(V(-5, 0, d * .4)), p.clone().addScaledVector(n, h * .55).add(V(-14, 0, d))], .8, 22, 6), c); pon(LUZ, new THREE.SphereGeometry(1.2, 8, 6), 0xffe0a0, new THREE.Matrix4().setPosition(p.clone().addScaledVector(n, h * .55).add(V(-14, 0, d)))); } }

  /* ---------- materiales ---------- */
  const GR = (() => { const n = 16, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const u = i / (n - 1), v = Math.round(150 + 105 * sst(.1, .85, u)); d.set([v, v, v, 255], i * 4); } const T = new THREE.DataTexture(d, n, 1); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; return T; })();
  const opM = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GR });
  opM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor*.07;'); };
  const luzM = new THREE.MeshBasicMaterial({ vertexColors: true }), ambM = new THREE.MeshBasicMaterial({ vertexColors: true });
  const cuerpo = malla(OP, opM); cuerpo.castShadow = cuerpo.receiveShadow = true; R.add(cuerpo);
  /* contorno fino de tinta, como el del alien: es suya */
  const tinta = new THREE.MeshBasicMaterial({ color: 0x2a2622, side: THREE.BackSide }); tinta.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.85;'); };
  const linea = new THREE.Mesh(cuerpo.geometry, tinta); linea.userData.linea = 1; R.add(linea);
  R.add(malla(LUZ, luzM), malla(AMB, ambM));
  const vidrio = new THREE.MeshLambertMaterial({ color: 0xa8dfe8, emissive: 0xffc878, emissiveIntensity: 0, transparent: true, opacity: .3, depthWrite: false });
  /* el canto de la burbuja se ve más que el centro, como el vidrio de verdad */ vidrio.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float fz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.a=.2+.62*fz*fz*fz;outgoingLight=mix(outgoingLight,vec3(.93,1.,1.),.45*fz*fz);\n#include <opaque_fragment>').replace('varying vec3 vViewPosition;', 'varying vec3 vViewPosition;'); };
  { const g = new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(RX, RY, RZ).translate(0, Y0, 0), m = new THREE.Mesh(g, vidrio); m.renderOrder = 2; R.add(m);
    /* brillos del cristal: dos pinceladas claras */ const B = bolsa(); for (const [b0, b1, w, e] of [[.62, 1.12, .07, .55], [.7, .95, .035, .82]]) { const v = [], ix = []; for (let i = 0; i <= 16; i++) { const u = i / 16, t = b0 + (b1 - b0) * u, k = w * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)); for (const s of [-1, 1]) { const ph = 1.15 + e * .6 + s * k; v.push(RX * 1.006 * Math.sin(t) * Math.cos(ph), Y0 + RY * 1.006 * Math.cos(t), RZ * 1.006 * Math.sin(t) * Math.sin(ph)); } } for (let i = 0; i < 16; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g2.setIndex(ix); g2.computeVertexNormals(); pon(B, g2, 0xffffff); }
    const br = malla(B, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide })); br.renderOrder = 3; R.add(br); }
  /* luces: laten despacio (0,4 Hz, como su sonido); de noche las ventanas dan calor de hogar */
  const paso = (t, noche, oro) => { const l = .5 + .5 * Math.sin(t * 2.513); vidrio.emissiveIntensity = .03 + oro * .08 + noche * (.16 + .1 * l); luzM.color.setScalar(.62 + .2 * l + .18 * noche); ambM.color.setScalar(.72 + .12 * l + .16 * Math.max(noche, oro)); bolaM.emissiveIntensity = .08 + .5 * Math.pow(l, 3) * (.5 + .5 * noche); };
  paso(0, 0, 0);
  return { g: R, paso, humo: pt(HERIDA.a, HERIDA.r, 6), tri: (OP.ix.length + LUZ.ix.length + AMB.ix.length) / 3 };
}
