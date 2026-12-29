// ============================================================
//  LA TOCORORO — boceto en 3D del personaje (pedido por Conciencia, 2026-12-29). Todavía NO entra en el juego: se perfecciona en el Taller (🪶 Personajes).
//  Descendiente gigante del tocororo (Priotelus temnurus): corona azul violeta, cara oscura, ojo y pico rojos, pecho blanco,
//  vientre rojo, espalda verde, alas azules con barras blancas y la cola de puntas abiertas en media luna.
//  Lo que ha cambiado: el tamaño, una cresta larga, la cola hecha manto y unas motas turquesa que laten con lo que siente.
//  +z = hacia donde mira · +y = arriba · los pies en y = 0. abre: 0 = alas plegadas, 1 = alas abiertas.
// ============================================================
export function tocororo(THREE, { abre = 0, gira = 0, cola = 'cae' } = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = new THREE.Group();
  const CO = { corona: 0x3f55c8, violeta: 0x6a4fc4, verde: 0x2f9a72, verdeC: 0x5cc487, azul: 0x2b57b8, noche: 0x24305f, blanco: 0xf5f1e6, perla: 0xd5d8dc, rojo: 0xd8392f, rojoC: 0xf06a4e, cara: 0x2a2c40, pico: 0xe2574a, culmen: 0x4a4048, pata: 0xe0968a, una: 0x2b2830, turq: 0x6ff0e0 };
  const sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  const az = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const bolsa = () => ({ p: [], c: [], ix: [], n: [] });
  const CU = bolsa(), PL = bolsa(), LU = bolsa();   /* cuerpo y plumas grandes (con contorno) · plumitas del cuerpo (sin contorno) · motas de luz */
  function pon(B, g, color, m) { if (m) g.applyMatrix4(m); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, b = B.p.length / 3, q = V(0, 0, 0), k = typeof color === 'function' ? color : (c => () => c)(C(color));
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const c = k(q, i); B.p.push(q.x, q.y, q.z); B.n.push(n.getX(i), n.getY(i), n.getZ(i)); B.c.push(c.r, c.g, c.b); }
    const ix = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i), f = m && m.determinant() < 0; for (let i = 0; i < ix.length; i += 3) B.ix.push(b + ix[i], b + ix[i + (f ? 2 : 1)], b + ix[i + (f ? 1 : 2)]); }
  const geo = (v, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; };
  const malla = (B, mat) => { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', B.p], ['normal', B.n], ['color', B.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(B.ix); g.computeBoundingSphere(); return new THREE.Mesh(g, mat); };

  /* ---------- cuerpo: anillos a lo largo de la espina [y, z, medio ancho, medio fondo], de la rabadilla a la corona ---------- */
  const AN = [[58, -60, 7, 6], [68, -46, 19, 16], [88, -26, 34, 33], [114, -6, 44, 45], [141, 8, 44, 45], [164, 14, 35, 36], [184, 20, 28, 28], [201, 25, 29.5, 30], [217, 27, 28, 28], [229, 25, 18.5, 18.5], [234.5, 24, 1, 1]];
  const eC = new THREE.CatmullRomCurve3(AN.map(a => V(0, a[0], a[1]))), eR = new THREE.CatmullRomCurve3(AN.map(a => V(a[2], a[3], 0)));
  const giro = p => { const w = gira * sst(168, 200, p.y), dz = p.z - 20, x = p.x, c = Math.cos(w), s = Math.sin(w); p.x = x * c + dz * s; p.z = 20 - x * s + dz * c; return p; };
  const cru = (u, a, o = 0) => { u = Math.min(1, Math.max(0, u)); const c = eC.getPoint(u), t = eC.getTangent(u), r = eR.getPoint(u), f = V(0, -t.z, t.y); return c.addScaledVector(V(1, 0, 0), Math.sin(a) * (Math.max(.1, r.x) + o)).addScaledVector(f, Math.cos(a) * (Math.max(.1, r.y) + o)); };
  const sup = (u, a, o = 0) => giro(cru(u, a, o));
  const nor = (u, a) => { const du = sup(Math.min(.99, u + .012), a).sub(sup(u - .012, a)), da = sup(u, a + .03).sub(sup(u, a - .03)); return da.cross(du).normalize(); };
  /* color: a = 0 es el frente (pecho), ±π la espalda */
  const tinte = (u, a, j) => { a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); const b = (az(j) - .5) * .16, c = C(0);
    const frente = a < lerp(1.75, 1.5, sst(.3, .6, u)) + b;
    if (u < .66 - .02) { if (frente) { const r = sst(.36, .46, u + b * .35 + .04 * Math.cos(a * 2)); c.copy(C(CO.rojo).lerp(C(CO.rojoC), az(j + 3) * .55)).lerp(C(CO.blanco).lerp(C(CO.perla), az(j + 5) * .7), r); } else c.copy(C(CO.verde).lerp(C(CO.verdeC), az(j + 7) * .65)); }
    else if (a < 1.25 + b && u < .725) c.copy(C(CO.blanco).lerp(C(CO.perla), az(j) * .5));
    else if (u >= .725 && u < .835 && a < 1.75 + b) c.copy(C(CO.cara).lerp(C(CO.corona), .16 * az(j)));
    else c.copy(C(CO.corona).lerp(C(CO.violeta), .15 + .6 * az(j + 2)).lerp(C(CO.verde), 1 - sst(.66, .8, u)));
    return c; };
  { const nu = 72, na = 48, v = [], ix = []; for (let i = 0; i <= nu; i++) for (let k = 0; k < na; k++) { const p = sup(i / nu, k / na * 6.28319); v.push(p.x, p.y, p.z); } for (let i = 0; i < nu; i++) for (let k = 0; k < na; k++) { const a = i * na + k, b = i * na + (k + 1) % na; ix.push(a, b, a + na, b, b + na, a + na); }
    pon(CU, geo(v, ix), (q, i) => tinte(Math.floor(i / na) / nu, (i % na) / na * 6.28319, 1).multiplyScalar(.72)); }
  /* plumitas: escamas que siguen la piel, de abajo arriba para que cada fila tape la raíz de la de abajo */
  { let j = 0; const U0 = .05, FI = 40; for (let i = 0; i < FI; i++) { const u = lerp(U0, .955, i / (FI - 1)), r = eR.getPoint(u).x, cab = sst(.6, .7, u), w = lerp(7.2, 4.2, cab), N = Math.max(6, Math.round(6.2832 * r / (w * 1.5))), largo = lerp(.075, .042, cab);
      for (let k = 0; k < N; k++) { j++; const a = (k + (i % 2) * .5) / N * 6.28319 + (az(j) - .5) * .1, b0 = tinte(u, a, j), v = [], ix = [], M = 6, al = .9 + az(j + 9) * 1.1, wa = 3.1416 / N * 1.18;
        for (let m = 0; m <= M; m++) { const s = m / M, e = m === M ? .001 : Math.sqrt(1 - Math.pow(s, 3.2)) * (.72 + .28 * Math.sin(s * 2.6)), n = u - largo * s; for (const x of [-1, 0, 1]) { const q = sup(n, a + x * wa * e, .5 + al * s * s * 1.5 + (x ? 0 : .5)); v.push(q.x, q.y, q.z); } }
        for (let m = 0; m < M; m++) for (const x of [0, 1]) { const p = m * 3 + x; ix.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); }
        pon(PL, geo(v, ix), (q, i) => { const s = Math.floor(i / 3) / M; return b0.clone().multiplyScalar((.74 + .34 * sst(.05, .75, s)) * (i % 3 === 1 ? 1.05 : 1 - .16 * sst(.6, 1, s))); }); } } }

  /* ---------- pluma grande: sigue un camino; borde fino, raquis, vexilos y punta (redonda o en media luna) ---------- */
  function pluma(pts, up, W, { punta = 'redonda', color, perfil, nS = 20, luna = 0, curva = .16 } = {}) { const cv = new THREE.CatmullRomCurve3(pts), v = [], ix = [], cs = []; const L = cv.getLength();
    for (let i = 0; i <= nS; i++) { const s = i / nS, p = cv.getPoint(s), t = cv.getTangent(s), x = t.clone().cross(up).normalize(), n = x.clone().cross(t).normalize();
      let w = perfil ? perfil(s) : Math.min(1, .3 + 2.6 * s) * (punta === 'luna' ? 1 : Math.sqrt(Math.max(.0004, 1 - Math.pow(Math.max(0, (s - .7) / .3), 2.4)))); w *= W;
      const atras = luna ? luna * W * sst(.8, 1, s) : 0;
      for (const [k, h] of [[-1, 0], [-.5, .5], [0, 1], [.5, .5], [1, 0], [0, -.55]]) { const q = p.clone().addScaledVector(x, k * w).addScaledVector(n, h * W * curva).addScaledVector(t, (Math.abs(k) - 1) * atras); v.push(q.x, q.y, q.z); cs.push(color(s, k, i)); } }
    for (let i = 0; i < nS; i++) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6; ix.push(a, a + 6, b, b, a + 6, b + 6); }
    for (const [o, f] of [[0, 0], [nS * 6, 1]]) for (let k = 0; k < 4; k++) f ? ix.push(o + k, o + 5, o + k + 1) : ix.push(o + k, o + k + 1, o + 5);
    pon(CU, geo(v, ix), (q, i) => cs[i]); return { cv, L, fin: cv.getPoint(1), tan: cv.getTangent(1) }; }
  const mota = (p, r, sx = 1, sy = 1, sz = 1) => pon(LU, new THREE.SphereGeometry(1, 12, 8).scale(r * sx, r * sy, r * sz).translate(p.x, p.y, p.z), CO.turq);

  /* ---------- cola: diez plumas escalonadas, abiertas en media luna ---------- */
  { const N = 10; for (let k = 0; k < N; k++) { const f = (k - (N - 1) / 2) / ((N - 1) / 2), af = Math.abs(f), l = 1 - .5 * af, ab = lerp(1, 1.5, abre), h = -af * 1.6;
      const P = cola === 'cae' ? [V(f * 5, 66 + h, -48), V(f * 16 * ab, 44 + h, -84), V(f * 34 * ab, 44 - 82 * l + h, -84 - 62 * l), V(f * 54 * ab, 44 - 165 * l + h, -84 - 185 * l)] : [V(f * 5, 66 + h, -48), V(f * 16 * ab, 40 + h, -88), V(f * 40 * ab, 9 + h, -88 - 90 * l), V(f * 74 * ab, 5 + h, -88 - 215 * l)];
      const r = pluma(P, V(0, .8, -.6), 11.5, { punta: 'luna', nS: 30, luna: 1.05, curva: .13, perfil: s => (.45 + .55 * sst(0, .3, s)) * (1 + .75 * sst(.84, 1, s)),
        color: (s, e) => { const c = C(CO.verde).lerp(C(CO.azul), sst(.1, .55, s)).lerp(C(CO.violeta), .55 * sst(.5, .9, s)); if (Math.abs(e) === 1) c.lerp(C(CO.blanco), sst(.35, .5, s) * (af > .5 ? 1 : .55)); c.lerp(C(CO.blanco), sst(.935, .95, s)); if (e === 0) c.multiplyScalar(1.12); return c; } });
      const q = r.cv.getPoint(.86); mota(q.addScaledVector(V(0, .8, -.6), 1.7), 3.1, 1, .7, 1.25); } }

  /* escamas sueltas: una plumita apoyada en p, que apunta a d, con la cara hacia n */
  const escama = (p, d, n, l, w, c0) => { const x = d.clone().cross(n).normalize(), v = [], ix = [], M = 5; for (let m = 0; m <= M; m++) { const s = m / M, e = m === M ? .001 : Math.sqrt(1 - Math.pow(s, 3)) * (.75 + .25 * Math.sin(s * 2.6)); for (const k of [-1, 0, 1]) { const q = p.clone().addScaledVector(d, l * s).addScaledVector(x, k * w * e).addScaledVector(n, .5 + s * s * 1.2 + (k ? 0 : .7)); v.push(q.x, q.y, q.z); } }
    for (let m = 0; m < M; m++) for (const k of [0, 1]) { const a = m * 3 + k; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const g = geo(v, ix); pon(PL, g, (q, i) => c0.clone().multiplyScalar(.76 + .3 * sst(.05, .75, Math.floor(i / 3) / M))); };
  for (const L of [1, -1]) for (let i = 0; i < 9; i++) for (let k = 0; k < 14; k++) { const t = lerp(2.75, .9, i / 8), a = (k + (i % 2) * .5) / 14 * 6.28319, n = V(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)), p = V(n.x * 15 + L * 17, n.y * 27 + 66, n.z * 17 - 10), d = V(0, -1, 0).addScaledVector(n, n.y).normalize(); escama(p, d, n, 9, 4.4, C(CO.rojo).lerp(C(CO.rojoC), az(i * 31 + k) * .6)); }

  /* ---------- alas ---------- */
  const barra = (s, f) => sst(.47, .5, Math.abs(((s * 7 + f) % 1 + 1) % 1 - .5) + .12);
  for (const L of [1, -1]) { const X = p => { p.x *= L; return p; };
    const vuelo = (k, blancas) => (s, e) => { const c = C(CO.noche).lerp(C(CO.azul), .35 + .5 * sst(.1, .9, s)); if (blancas && e * L < 0 && s > .18 && s < .8) c.lerp(C(CO.blanco), .95 * (Math.floor(s * 13) % 2)); if (e === 0) c.lerp(C(0x9fb4e8), .3); return c.lerp(C(CO.turq), .25 * sst(.9, 1, s)); };
    const cobert = (j, fr) => (s, e) => { const c = C(CO.verde).lerp(C(CO.verdeC), az(j) * .6).multiplyScalar(.82 + .25 * s); return fr ? c.lerp(C(CO.blanco), sst(.72, .8, s)) : c; };
    const cerr = 1 - abre;
    if (abre < .5) { const cam = (f, l, o, d = 0) => { const a0 = lerp(1.12, 2.25, f), P = [[.53, a0], [.38, a0 + .22 * (1 - f)], [.22, a0 + .62 * (1 - f)], [.08, lerp(2.2, 2.6, f)]].map(([u, a]) => cru(u, a, 1.5 + o)); P.push(V(13 - 7 * f + o * .4, 52 + 13 * f, -96 + 16 * f)); const cv = new THREE.CatmullRomCurve3(P); return [0, .25, .5, .75, 1].map(t => X(cv.getPointAt(d + t * (l - d)))); }, upd = f => { const n = nor(.33, lerp(1.3, 2.25, f)); n.x = Math.abs(n.x); return X(n); };
      for (let k = 0; k < 8; k++) { const f = k / 7; pluma(cam(f, 1 - .2 * f, 1 + k * .35), upd(f), 8.4, { color: vuelo(k, true) }); }
      for (let k = 0; k < 8; k++) { const f = k / 7; pluma(cam(f, .56 - .05 * f, 3.6 + k * .35, .2), upd(f), 9.4, { color: cobert(k + 20 * L, true) }); }
      for (let k = 0; k < 7; k++) { const f = k / 6; pluma(cam(f, .36, 5 + k * .3, .17), upd(f), 9.6, { color: cobert(k + 50 * L, true), nS: 14 }); }
      for (let i = 0; i < 9; i++) for (let k = 0; k < 13; k++) { const t = i / 8, u = lerp(.4, .61, t), a = lerp(lerp(.98, 1.2, t), 2.75, (k + (i % 2) * .5) / 12.5), bo = Math.sin(Math.min(1, (k + .5) / 2.5) * 1.5708), o = lerp(9.5, 0, t * t) * bo, p = cru(u, a, o), d = cru(u - .03, a, o + 1.2).sub(p).normalize(), n = nor(u, a); escama(X(p), X(d), X(n), 17, 7.4, C(CO.verde).lerp(C(CO.verdeC), az(i * 19 + k + 3 * L) * .7)); } }
    else { /* abiertas: hombro → codo → muñeca → mano; la cara del ala mira al frente */ const S = V(30, 158, 2), E = V(84, 176, -20), W = V(134, 226, -14), H = V(152, 262, -4), z = V(0, .1, 1), at = f => f < 0 ? S.clone().lerp(E, f + 1) : f < 1 ? E.clone().lerp(W, f) : W.clone().lerp(H, f - 1);
      const dir = f => { const a = f < 1 ? lerp(-105, -48, (f + 1) / 2) : lerp(-48, 76, Math.pow(f - 1, .9)); return V(Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0); };
      const una = (f, l, ade, w, color, nS, vuelta = 1) => { const o = at(f), d = dir(f), p = [o.clone(), o.clone().addScaledVector(d, l * .35), o.clone().addScaledVector(d, l * .7), o.clone().addScaledVector(d, l)]; p.forEach((q, i) => { q.z += ade + [0, 5, 2, -12][i] * vuelta; q.y += [0, 3, 3, -2][i]; }); return pluma(p.map(X), z, w, { color, nS }); };
      for (let k = 0; k < 22; k++) { const f = -.92 + 2.9 * k / 21, l = f < 1 ? lerp(84, 118, (f + 1) / 2) : lerp(124, 158, Math.sin((f - 1) * 2.2)); const r = una(f, l, -k * .25, f < 1 ? 10 : 9, vuelo(k, true), 22); if (f > 1) mota(r.cv.getPoint(.92).add(V(0, 0, 1.8)), 2.4); }
      for (let k = 0; k < 20; k++) { const f = -.9 + 2.8 * k / 19; una(f, f < 1 ? lerp(48, 62, (f + 1) / 2) : 62, 4 - k * .1, 9, cobert(k + 20 * L, true), 14, .5); }
      for (let k = 0; k < 18; k++) { const f = -.9 + 2.75 * k / 17; una(f, 36, 7, 8.5, cobert(k + 60 * L, true), 12, .3); }
      for (let k = 0; k < 18; k++) { const f = -.95 + 2.8 * k / 17; una(f, 20, 9.5, 8, cobert(k + 90 * L, false), 10, .2); }
      const br = [V(18, 152, 4), S, E, W, H, V(157, 274, -2)].map(q => X(q.clone())), cv = new THREE.CatmullRomCurve3(br), g = new THREE.TubeGeometry(cv, 60, 1, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 15) / 60, c = cv.getPointAt(u), r = lerp(17, 5, Math.pow(u, .7)) * (u > .97 ? .5 : 1), q = V(p.getX(i), p.getY(i), p.getZ(i)).sub(c); p.setXYZ(i, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r * .8 + 2); } pon(CU, g, CO.verde); for (let i = 0; i < 34; i++) for (let k = 0; k < 12; k++) { const u = lerp(.97, .02, i / 33), c = cv.getPointAt(u), t = cv.getTangentAt(u), rr = lerp(17, 5, Math.pow(u, .7)), n0 = V(0, 0, 1).addScaledVector(t, -t.z).normalize(), b = t.clone().cross(n0), a = (k + (i % 2) * .5) / 12 * 6.28319, n = n0.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); escama(c.clone().addScaledVector(n, rr * .96).add(V(0, 0, 2)), t.clone().multiplyScalar(.75).add(V(0, -.65, 0)).addScaledVector(n, -n.dot(t) * .75 + n.y * .65).normalize(), n, lerp(12, 8, u), lerp(5.6, 2.6, u), C(CO.verde).lerp(C(CO.verdeC), az(i * 17 + k) * .7)); } } }

  /* ---------- cresta: siete plumas largas que salen de la corona y caen hacia atrás ---------- */
  for (let k = 0; k < 9; k++) { const f = (k - 4) / 4, l = 1 - .4 * f * f - .08 * (k % 2), al = abre * 34, P = [V(f * 9, 226 - 4 * f * f, 30 - 4 * Math.abs(f)), V(f * 18, 243 - 5 * f * f + al * .45, 8), V(f * 34, 247 - 12 * f * f + al, -38 * l + abre * 14), V(f * 56, 230 - 14 * f * f + al * 1.5, -92 * l + abre * 26)].map(giro);
    const r = pluma(P, V(0, 1, .25), 5.6, { nS: 18, curva: .2, perfil: s => (.5 + .5 * sst(0, .7, s)) * Math.sqrt(Math.max(.0004, 1 - Math.pow(Math.max(0, (s - .8) / .2), 2.2))), color: s => C(CO.corona).lerp(C(CO.violeta), sst(0, .8, s)) }); mota(r.cv.getPoint(.87).add(V(0, 1.4, 0)), 2.5); }

  /* ---------- cara ---------- */
  const UO = .78; for (const L of [1, -1]) { const a = L * 1.02, p = sup(UO, a, -2.6), n = nor(UO, a); if (n.dot(V(L * Math.cos(gira), 0, L * -Math.sin(gira))) < 0) n.negate(); const M = new THREE.Matrix4().lookAt(n, V(0, 0, 0), V(0, 1, 0)).multiply(new THREE.Matrix4().makeScale(.86, .86, .86)).setPosition(p), en = (g, c, x, y, z, B = CU) => pon(B, g.translate(x, y, z), c, M);
    en(new THREE.TorusGeometry(9.6, 1.9, 10, 36).scale(1, .94, 1), 0x7fa8e6, 0, 0, 3.6); const cas = (r, th, t0 = 0) => new THREE.SphereGeometry(r, 44, 10, 0, 6.28319, t0, th - t0).rotateX(Math.PI / 2);
    en(new THREE.SphereGeometry(9.2, 32, 22), 0x2a1a1c, 0, 0, 0); en(cas(9.36, .86, .3), q => { const w = q.clone().sub(p).normalize().dot(n); return C(0xffb054).lerp(C(0xd93a20), sst(.72, .92, w)); }, 0, 0, 0); en(cas(9.46, .47), 0x15131a, 0, 0, 0);
    en(new THREE.SphereGeometry(1.9, 12, 8), 0xffffff, 2.6, 3.2, 8.4, PL); en(new THREE.SphereGeometry(.9, 10, 7), 0xffffff, -2.6, -2.8, 8.6, PL);
    /* párpado con gesto y pestañas (los trogones las tienen de verdad) */ { const g = new THREE.SphereGeometry(10.3, 30, 12, 0, 6.2832, 0, 1.12).rotateX(.24).rotateZ(-L * .2); en(g, 0x39426e, 0, 0, 0); }
    for (let k = 0; k < 6; k++) { const t = lerp(-.95, .95, k / 5), b = V(Math.sin(t) * 9.6, Math.cos(t) * 6.6 + .6, 6.6), d = V(Math.sin(t) * 6, 4.8, 3.8), c = new THREE.CatmullRomCurve3([b, b.clone().addScaledVector(d, .55), b.clone().add(d).add(V(0, 2, 0))]), g = new THREE.TubeGeometry(c, 8, 1, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 6) / 8, o = c.getPointAt(u), q = V(P.getX(i), P.getY(i), P.getZ(i)).sub(o).multiplyScalar(.75 * (1 - u * .85)).add(o); P.setXYZ(i, q.x, q.y, q.z); } en(g, 0x1b1a24, 0, 0, 0, PL); } }
  /* pico: corto, ancho y curvo; arriba con el lomo oscuro */
  { const pic = (y0, h, la, cae, w0, arr) => { const nS = 18, nA = 20, v = [], ix = [], cs = []; for (let i = 0; i <= nS; i++) { const s = i / nS, k = Math.sqrt(Math.max(.0008, 1 - Math.pow(s, 1.9))); for (let j = 0; j < nA; j++) { const a = j / nA * 6.28319, sy = Math.sin(a), q = giro(V(Math.cos(a) * w0 * k, y0 - cae * s * s + sy * (sy > 0 === arr ? h : h * .28) * k, 49 + la * s)); v.push(q.x, q.y, q.z); cs.push(C(arr ? CO.pico : 0xc8483e).lerp(C(CO.culmen), arr ? sst(.55, .95, sy) * .9 : 0).lerp(C(CO.culmen), .5 * sst(.8, 1, s))); } }
      for (let i = 0; i < nS; i++) for (let j = 0; j < nA; j++) { const a = i * nA + j, b = i * nA + (j + 1) % nA; ix.push(a, b, a + nA, b, b + nA, a + nA); } pon(CU, geo(v, ix), (q, i) => cs[i]); };
    pic(203, 10, 30, 10, 11.5, true); pic(200, 6, 21, 3, 9.6, false);
    for (const s of [-1, 1]) { const q = giro(V(s * 5.6, 209, 58)); pon(PL, new THREE.SphereGeometry(1.5, 10, 7).scale(.8, .7, 1.5).translate(q.x, q.y, q.z), 0x3a2228); } }

  const PIE = 20;
  /* ---------- patas: cortas, con calzas de pluma; dos dedos delante y dos detrás ---------- */
  for (const L of [1, -1]) { const o = V(L * 17, PIE, -4); pon(CU, new THREE.SphereGeometry(1, 24, 16).scale(15, 27, 17).translate(L * 17, 66, -10), q => C(CO.rojo).lerp(C(CO.rojoC), .5 + .4 * Math.sin(q.y * .8))); const tub = (P, r0, r1, c) => { const cv = new THREE.CatmullRomCurve3(P), g = new THREE.TubeGeometry(cv, 14, 1, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 11) / 14, q0 = cv.getPointAt(u), q = V(p.getX(i), p.getY(i), p.getZ(i)).sub(q0).multiplyScalar(lerp(r0, r1, u) * (1 + .1 * Math.sin(u * 28))).add(q0); p.setXYZ(i, q.x, q.y, q.z); } pon(CU, g, c); };
    tub([V(L * 17, 48, -8), V(L * 17, 36, -9), o.clone().add(V(0, 5, 0))], 6, 5, CO.pata);
    for (const [a, l] of [[.3, 27], [-.22, 25], [2.75, 20], [-2.8, 18]]) { const d = V(Math.sin(a * L), 0, Math.cos(a)), f = o.clone().addScaledVector(d, l); tub([o.clone().add(V(0, 6, 0)), o.clone().addScaledVector(d, l * .5).add(V(0, 7, 0)), f.clone().add(V(0, 3.4, 0))], 4.8, 3.4, CO.pata); tub([f.clone().add(V(0, 3.6, 0)), f.clone().addScaledVector(d, 5).add(V(0, 4.2, 0)), f.clone().addScaledVector(d, 10).add(V(0, -.6, 0))], 2.9, .3, CO.una); } }

  /* ---------- materiales: el mismo dibujo de sombra que la nave ---------- */
  const GR = (() => { const n = 16, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = Math.round(168 + 87 * sst(.1, .85, i / (n - 1))); d.set([v, v, v, 255], i * 4); } const T = new THREE.DataTexture(d, n, 1); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; return T; })();
  const M = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GR, side: THREE.DoubleSide }), luz = new THREE.MeshBasicMaterial({ vertexColors: true });
  M.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor*.26;'); };
  const cu = malla(CU, M), pl = malla(PL, M), tinta = new THREE.MeshBasicMaterial({ color: 0x23202a, side: THREE.BackSide }); tinta.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.55;'); };
  cu.castShadow = cu.receiveShadow = pl.receiveShadow = true; const li = new THREE.Mesh(cu.geometry, tinta); li.userData.linea = 1; R.add(cu, pl, li, malla(LU, luz));
  R.children.forEach(m => m.position.y = -PIE);
  const paso = (t, noche = 0, animo = 0) => { const l = .5 + .5 * Math.sin(t * lerp(1.6, 6, animo)); luz.color.setScalar(.75 + .2 * l + .3 * noche); };
  return { g: R, paso, tri: (CU.ix.length * 2 + PL.ix.length + LU.ix.length) / 3 };
}
