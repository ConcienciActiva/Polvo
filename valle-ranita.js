// ============================================================
//  LA RANITA — ranita enana del Monte Iberia (Eleutherodactylus iberia), una de las más pequeñas del mundo. Nota de Conciencia 6xrlpe69 (2026-12-30). De momento solo en el Taller.
//  La figura y los colores son los que esculpió y pintó Jancel (rana-cuerpo.js): marrón muy oscuro, raya cobriza en la cara que pasa a naranja en el ojo y a amarillo en el lomo, y vientre morado.
//  Tamaño de verdad en el juego: MANO (cabe entera encima de la esfera de su antena). En el estudio, sola, se dibuja catorce veces más grande para poder verla.
//  CÓMO SE MUEVE (como las de verdad): los pies se clavan en el suelo y el cuerpo va por encima. Anda pata a pata; salta agachándose, estirando las patas de atrás hasta los dedos,
//  volando con ellas colgando y cayendo sobre las manos. No gira el cuello: gira el cuerpo y los ojos. La garganta late sin parar y, al tragar, los ojos se hunden para empujar la comida.
//  +z = hacia donde mira · suelo en y = 0
// ============================================================
import { CUERPO } from './rana-cuerpo.js';
export const CLIPS = [['viva', '🌿 Viva'], ['mirar', '👀 Curiosa'], ['anda', '🚶 Andar'], ['brinca', '⤴️ Saltitos'], ['salta', '🐸 Gran salto'], ['canta', '🎵 Cantar'], ['caza', '👅 Cazar'], ['limpia', '🧼 Limpiarse el ojo'], ['agacha', '🍂 Esconderse'], ['duerme', '💤 Dormir']];
export const MANO = .07;   /* de la medida en que está dibujada a la del juego */

export function ranita(THREE) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), R = new THREE.Group(), PI = Math.PI, LIN = .24;
  const CO = { lomo: 0x4b2632, lado: 0x3a1b29, vientre: 0x54265f, pata: 0x47232f, yema: 0x5d3040, iris: 0xf0a63a, oro: 0xffcf62, borde: 0xa8541c, tinta: 0x170c12 };
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- huesos (matriz ya resuelta en el espacio del personaje) y bolsa de geometría ---------- */
  const HU = [], INV = [], hueso = inv => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; HU.push(b); INV.push(inv || new THREE.Matrix4()); return HU.length - 1; }, H = {};
  for (const k of ['cad', 'pec', 'cab', 'gar', 'oj1', 'oj-1', 'pu1', 'pu-1', 'lb1', 'lb-1', 'la1', 'la-1', 'boca', 'len']) H[k] = hueso();
  const B = { p: [], n: [], c: [], si: [], sw: [], l: [], fa: [], fb: [], e: [] }, IX = [], IT = [];
  /* pesos: hueso o función (punto, i) → [hueso, peso, hueso, peso] · tr = tramo del color de la raya (0 cobre … 1 amarillo) · e = [brillo propio, piel mojada] */
  function pon(g, color, pesos, { m, lin = LIN, tr = 1, luz = 0, piel = 1 } = {}) { if (m) g.applyMatrix4(m); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, fa = g.attributes.fa, fb = g.attributes.fb, b = B.p.length / 3, q = V(), nn = V(), k = typeof color === 'function' ? color : (c => () => c)(C(color));
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); const c = k(q, nn, i), w = typeof pesos === 'number' ? [pesos, 1, 0, 0] : pesos(q, nn, i); B.p.push(q.x, q.y, q.z); B.n.push(nn.x, nn.y, nn.z); B.c.push(c.r, c.g, c.b); B.si.push(w[0], w[2], 0, 0); B.sw.push(w[1], w[3], 0, 0); B.l.push(lin); B.fa.push(fa ? fa.getX(i) : 9, fa ? fa.getY(i) : -1, typeof tr === 'function' ? tr(i) : tr); B.fb.push(fb ? fb.getX(i) : 9, fb ? fb.getY(i) : -1); B.e.push(luz, piel); }
    const ix = g.index.array, f = m && m.determinant() < 0; for (let i = 0; i < ix.length; i += 3) { const t = [b + ix[i], b + ix[i + (f ? 2 : 1)], b + ix[i + (f ? 1 : 2)]]; IX.push(...t); if (lin) IT.push(...t); } g.dispose(); }
  function malG(pos, ix) { let v = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]; v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
    if (v < 0) for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals(); return G; }
  function tubo(P, W, seg = 34, rad = 18, plano = 1, ry = []) { const FA = [], FB = []; const cu = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'), L = cu.getLength(), p = [], I = [], w = t => { const f = t * (W.length - 1), i = Math.min(W.length - 2, Math.floor(f)), u = f - i, s = u * u * (3 - 2 * u); return W[i] + (W[i + 1] - W[i]) * s; };
    /* la punta se redondea con anillos extra: media bola */
    const est = []; const r0 = w(0), r1 = w(1), cap = 5; for (let i = 0; i <= cap; i++) { const a = i / cap * Math.PI / 2; est.push([0, -r0 * Math.cos(a), r0 * Math.sin(a)]); } for (let i = 1; i < seg; i++) est.push([i / seg, 0, w(i / seg)]); for (let i = cap; i >= 0; i--) { const a = i / cap * Math.PI / 2; est.push([1, r1 * Math.cos(a), r1 * Math.sin(a)]); }
    let U = V(0, 1, 0); est.forEach(([t, d, r]) => { const c = cu.getPointAt(t), T = cu.getTangentAt(t); c.addScaledVector(T, d); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-4) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); const S = V().crossVectors(T, U);
      for (let k = 0; k < rad; k++) { const a = k / rad * Math.PI * 2; const q = c.clone().addScaledVector(S, Math.cos(a) * Math.max(r, .001)).addScaledVector(U, Math.sin(a) * Math.max(r, .001) * plano); p.push(q.x, q.y, q.z);
        /* rayas de la pata: hacia dónde miran (dir), de qué tramo a qué tramo y media anchura */ for (const [F, b] of [[FA, 0], [FB, 1]]) { const z = ry.find(z => !!z.b === !!b); if (!z) { F.push(9, -1); continue; } const D = V(...z.dir), an = a - Math.atan2(D.dot(U), D.dot(S)), v = (t - z.t0) / (z.t1 - z.t0); F.push(Math.sin(an) * r, Math.cos(an) > 0 ? z.w * (v < 0 || v > 1 ? -.6 : Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, v))))) ) : -1); } } });
    for (let i = 0; i < est.length - 1; i++) for (let k = 0; k < rad; k++) { const a = i * rad + k, b = i * rad + (k + 1) % rad, c = a + rad, d = b + rad; I.push(a, c, b, b, c, d); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(I); G.computeVertexNormals(); G.setAttribute('fa', new THREE.BufferAttribute(new Float32Array(FA), 2)); G.setAttribute('fb', new THREE.BufferAttribute(new Float32Array(FB), 2)); return G; }

  const LOMO = [[0, 10.7], [1, 10.6], [2.1, 10.15], [3.1, 9.2], [3.75, 7.8], [3.6, 6], [3.5, 3], [4, 0], [4.4, -3], [4, -6.5], [2.9, -9.5], [1.7, -11.5]];

  /* ---------- cuerpo: la figura de Jancel, con los dos bultos de los ojos ---------- */
  const OJ = {};
  { const Q = new Int16Array(Uint8Array.from(atob(CUERPO), c => c.charCodeAt(0)).buffer), HJ = 40, N = 80, NR = Q.length / 3 / (HJ + 1), pos = [], ix = [], pt = (r, j) => { const m = j > HJ, i = (r * (HJ + 1) + (m ? N - j : j)) * 3; return [(m ? -1 : 1) * Q[i] / 1000, Q[i + 1] / 1000, Q[i + 2] / 1000]; };
    pos.push(...pt(0, 0)); for (let r = 1; r < NR - 1; r++) for (let j = 0; j < N; j++) pos.push(...pt(r, j)); pos.push(...pt(NR - 1, 0)); const fin = pos.length / 3 - 1, id = (r, j) => r === 0 ? 0 : r === NR - 1 ? fin : 1 + (r - 1) * N + (j + N) % N;
    for (let r = 0; r < NR - 1; r++) for (let j = 0; j < N; j++) { if (r > 0) ix.push(id(r, j), id(r, j + 1), id(r + 1, j)); if (r < NR - 2) ix.push(id(r, j + 1), id(r + 1, j + 1), id(r + 1, j)); }
    const G = malG(pos, ix), P = G.attributes.position, NN = G.attributes.normal, L0 = Float32Array.from(P.array), c = V(), n = V(), q = V(), pt0 = V(4.1, 19.1, 13.6), ro = 3.25, th = 1.42, A = ro * Math.sin(th), HH = ro * (1 - Math.cos(th)); let bd = 1e9;
    for (let i = 0; i < P.count; i++) { const d = q.fromBufferAttribute(P, i).distanceTo(pt0); if (d < bd) { bd = d; c.copy(q); } } for (let i = 0; i < P.count; i++) { const d = q.fromBufferAttribute(P, i).distanceTo(c); if (d < 3) n.addScaledVector(q.fromBufferAttribute(NN, i), 3 - d); } n.normalize();
    for (const s of [1, -1]) { const C1 = V(c.x * s, c.y, c.z), n1 = V(n.x * s, n.y, n.z); for (let i = 0; i < P.count; i++) { q.set(L0[i * 3], L0[i * 3 + 1], L0[i * 3 + 2]).sub(C1); const h = q.dot(n1); q.addScaledVector(n1, -h); const t = q.length(); if (t >= A || h < -4) continue; const f = t / A * th; if (t > 1e-5) q.multiplyScalar(ro * Math.sin(f) / t); q.addScaledVector(n1, h + ro * (Math.cos(f) - Math.cos(th))).add(C1); P.setXYZ(i, q.x, q.y, q.z); }
      OJ[s] = { n: n1, c: C1.clone().addScaledVector(n1, HH - ro) }; } G.computeVertexNormals();
    /* raya del lomo: nace en el morro, pasa sobre el ojo y baja por los lados del lomo hasta casi la cola, donde se parte */
    const M = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(), cu = new THREE.CatmullRomCurve3(LOMO.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), nL = 160, L = []; M.updateMatrixWorld(true); for (let i = 0; i <= nL; i++) { const p = cu.getPoint(i / nL); rc.set(V(p.x, 60, p.z), V(0, -1, 0)); const h = rc.intersectObject(M, false)[0]; if (h) L.push({ p: h.point.clone(), n: h.face.normal.clone(), t: i / nL }); }
    const fa = new Float32Array(P.count * 2), tt = new Float32Array(P.count), T = V(), D = V(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); q.x = Math.abs(q.x); let bd = 1e9, b = 0; for (let k = 0; k < L.length; k++) { const d = q.distanceToSquared(L[k].p); if (d < bd) { bd = d; b = k; } } const l = L[b]; T.copy(L[Math.min(L.length - 1, b + 1)].p).sub(L[Math.max(0, b - 1)].p).normalize(); D.copy(q).sub(l.p); const e = Math.min(1, (1 - l.t) / .12), corte = 1 - sst(.79, .8, l.t) * (1 - sst(.84, .85, l.t)); fa[i * 2] = (D.dot(V().crossVectors(l.n, T)) < 0 ? -1 : 1) * Math.sqrt(bd); fa[i * 2 + 1] = bd > 3.2 ? -9 : (.6 * Math.sqrt(e) - (l.t >= 1 ? .3 : 0)) * corte - .5 * (1 - corte); tt[i] = l.t; } G.setAttribute('fa', new THREE.BufferAttribute(fa, 2));
    /* raya de la boca: ancha, de lado a lado */
    const bo = []; for (let k = -12; k <= 12; k++) { const a = k / 12 * 1.12, o = V(0, 15.7 + .5 * (k / 12) ** 2, 10.5); rc.set(o.clone().add(V(Math.sin(a) * 30, 0, Math.cos(a) * 30)), V(-Math.sin(a), 0, -Math.cos(a))); const h = rc.intersectObject(M, false)[0]; if (h) bo.push(h.point.clone()); }
    const nariz = [1, -1].map(s => { rc.set(V(s * 1.15, 18.1, 40), V(0, 0, -1)); const h = rc.intersectObject(M, false)[0]; return h && h.point.clone(); }).filter(Boolean); M.material.dispose();
    const pes = (q) => { for (const s of [1, -1]) { const d = q.distanceTo(OJ[s].c); if (d < 4.6 && q.clone().sub(OJ[s].c).dot(OJ[s].n) > -1.6) { const k = 1 - sst(3.3, 4.6, d); if (k > .01) return [H['oj' + s], k, H.cab, 1 - k]; } }
      const g = sst(6.5, 10, q.z) * (1 - sst(13.2, 15.4, q.y)) * (1 - sst(15, 17, q.z)); if (g > .02) return [H.gar, g, q.z > 8 ? H.cab : H.pec, 1 - g]; if (q.z > 3) { const k = sst(3.5, 9, q.z); return [H.cab, k, H.pec, 1 - k]; } const k = sst(-6, 2, q.z); return [H.pec, k, H.cad, 1 - k]; };
    pon(G, (q, n) => { const c = C(CO.lado).lerp(C(CO.lomo), sst(-.1, .8, n.y)); return c.lerp(C(CO.vientre), sst(.15, -.55, n.y)); }, pes, { tr: i => tt[i] });
    pon(tubo(bo.map(p => [p.x, p.y, p.z]), [.05, .17, .17, .17, .05], 40, 8), CO.tinta, H.cab, { lin: 0, piel: 0 });
    for (const p of nariz) pon(new THREE.SphereGeometry(.24, 10, 8).scale(1, .75, .6).translate(p.x, p.y, p.z), CO.tinta, H.cab, { lin: 0, piel: 0 }); }

  /* ---------- ojos: bola con iris dorado y pupila tumbada; párpado de abajo que sube (así cierran las ranas) y uno pequeño arriba ---------- */
  const rrect = (x, y, a) => { const l = Math.hypot(x, y); if (l < 1e-6) return [0, 0]; const dx = Math.abs(x / l), dy = Math.abs(y / l); let t = Math.min(dx > 1e-6 ? 1 / dx : 1e9, dy > 1e-6 ? 1 / dy : 1e9);
    if (t * dx > 1 - a && t * dy > 1 - a) { const c = 1 - a, A2 = (dx * dx + dy * dy) / (a * a), B = -2 * c * (dx + dy) / (a * a), Cc = 2 * c * c / (a * a) - 1; t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A2 * Cc))) / (2 * A2); }
    return [Math.sign(x) * dx * t * l, Math.sign(y) * dy * t * l]; };

  for (const s of [1, -1]) { const { n, c } = OJ[s], M = new THREE.Matrix4().lookAt(n, V(), V(0, 1, 0)).setPosition(c), h = H['oj' + s]; Object.assign(OJ[s], { s, M, Mi: M.clone().invert() });
    const cas = (r, t1, t0 = 0, seg = 40, an = 14) => new THREE.SphereGeometry(r, seg, an, 0, 2 * PI, t0, t1 - t0).rotateX(PI / 2), en = (g, col, hh, o = {}) => pon(g, col, hh, { m: M, lin: 0, piel: 0, ...o });
    en(cas(3.5, 1.24, 0, 48, 20), (q) => { const d = q.clone().sub(c).normalize(), w = Math.acos(cl(d.dot(n), -1, 1)), y = (q.y - c.y) / 3.5; return C(CO.iris).lerp(C(CO.oro), .7 * sst(.1, .8, y)).lerp(C(CO.borde), .85 * sst(.78, 1.2, w)).lerp(C(CO.borde), .3 * sst(0, -.8, y)); }, h, { luz: .1 });
    en(new THREE.TorusGeometry(3.5 * Math.sin(1.25), .26, 8, 44).translate(0, 0, 3.5 * Math.cos(1.25)), CO.tinta, h);
    /* pupila: rectángulo redondeado pegado a la bola */
    { const nR = 7, nS = 44, p = [0, 0, 3.58], ix = []; for (let r = 1; r <= nR; r++) for (let k = 0; k < nS; k++) { const a = k / nS * 2 * PI, [x, y] = rrect(Math.cos(a), Math.sin(a), .5), u = x * r / nR * .43, v = y * r / nR * .235, d = V(Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)).multiplyScalar(3.58); p.push(d.x, d.y, d.z); } for (let k = 0; k < nS; k++) { ix.push(0, 1 + k, 1 + (k + 1) % nS); for (let r = 1; r < nR; r++) { const a = 1 + (r - 1) * nS + k, b = 1 + (r - 1) * nS + (k + 1) % nS; ix.push(a, a + nS, b, b, a + nS, b + nS); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); en(g, 0x0d090c, H['pu' + s]); }
    for (const [x, y, t] of [[-.34 * s, .5, .2], [.34 * s, -.42, .085]]) { const g = new THREE.SphereGeometry(3.66, 16, 4, 0, 2 * PI, 0, t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(x, y, 1).normalize())); en(g, 0xffffff, h, { luz: .55 }); }
    for (const [k, col] of [['lb', C(CO.lado).lerp(C(CO.vientre), .5)], ['la', C(CO.lomo)]]) { en(cas(3.86, 1.74, 0, 36, 14), col, H[k + s], { piel: 1 }); if (k === 'lb') en(new THREE.TorusGeometry(3.86 * Math.sin(1.74), .12, 6, 30, PI * .9).rotateZ(PI * .05).translate(0, 0, 3.86 * Math.cos(1.74)), CO.tinta, H[k + s]); } }
  /* boca por dentro y lengua: solo se ven al cazar */
  pon(new THREE.SphereGeometry(1, 20, 12).scale(2.7, 1.1, .9).translate(0, 0, -.55), 0x5a1424, H.boca, { lin: .16, piel: 0 });
  pon(tubo([[0, 0, 0], [0, .1, .5], [0, 0, 1]], [.8, .55, .55, .95], 16, 12), 0xe8788a, q => [H.len, 1, 0, 0], { lin: .1 });

  /* ---------- patas: cada tramo dibujado recto hacia +z y con un hueso; las manos tienen cuatro dedos y los pies cinco, con su yema ---------- */
  const LF = 9.8, LT = 9.4, LK = 7.3, LH = 5.6, LA = 7, cT = (q, n) => C(CO.lado).lerp(C(CO.pata), sst(-.6, .5, n.y)).lerp(C(CO.vientre), .7 * sst(-.35, -.95, n.y));
  const recto = (L, W, ry, pl = 1) => tubo([[0, 0, 0], [0, 0, L * .5], [0, 0, L]], W, 26, 18, pl, ry), dedo = (L, w, d) => tubo([[0, 0, 0], [0, .35, L * .5], [0, -.1, L]], [w, w * .72, w * .72, d], 14, 12);
  const PIES = [];
  for (const [tras, s] of [[1, 1], [1, -1], [0, 1], [0, -1]]) { const w = { tras, s, h: [hueso(), hueso(), hueso()], pi: hueso(), de: [], P: V(), A: V(), B: V(), g: 0, phi: .13, curl: 0, abre: 1 };
    if (tras) { pon(recto(LF, [2.9, 3.35, 2.9, 1.85], [{ dir: [.1 * s, 1, 0], t0: .05, t1: 1.02, w: .62 }, { b: 1, dir: [-.9 * s, .35, 0], t0: .1, t1: .6, w: 1.1 }]), cT, w.h[0]); pon(recto(LT, [1.75, 1.95, 1.5, 1.15], [{ dir: [.5 * s, 1, 0], t0: .02, t1: .98, w: .5 }]), cT, w.h[1]); pon(recto(LK, [1.18, 1, .95, 1.05]), cT, w.h[2]); }
    else { pon(recto(LH, [1.9, 1.75, 1.35], [{ b: 1, dir: [.2 * s, 1, 0], t0: .1, t1: .95, w: .62 }]), cT, w.h[0]); pon(recto(LA, [1.36, 1.5, 1.15, .95]), cT, w.h[1]); }
    pon(new THREE.SphereGeometry(1, 16, 12).scale(tras ? 1.25 : 1.2, .8, tras ? 1.3 : 1.15), cT, w.pi);
    const D = tras ? [[-.62, 3.4], [-.28, 4.4], [.04, 5.4], [.34, 6.1], [.72, 4.3]] : [[-.75, 3.1], [-.22, 3.9], [.26, 4.1], [.8, 3.4]]; for (const [an, l] of D) { const h = hueso(); w.de.push({ h, an: an * s }); pon(dedo(l, .55, .82), (q, n) => cT(q, n).lerp(C(CO.yema), .8 * sst(l * .8, l, q.z)), h); }
    PIES.push(w); }

  /* ---------- malla y materiales ---------- */
  const G = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['aL', B.l, 1], ['aF', B.fa, 3], ['aG', B.fb, 2], ['aE', B.e, 2], ['skinWeight', B.sw, 4]]) G.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B.si, 4)); G.setIndex(IX);
  const GT = new THREE.BufferGeometry(); for (const k in G.attributes) GT.setAttribute(k, G.attributes[k]); GT.setIndex(IT);
  const GR = (() => { const n = 16, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = Math.round(140 + 115 * sst(.22, .72, i / (n - 1))); d.set([v, v, v, 255], i * 4); } const T = new THREE.DataTexture(d, n, 1); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; return T; })();
  const M = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GR }), vt = 'attribute vec3 aF;attribute vec2 aG;attribute vec2 aE;varying vec3 vF;varying vec2 vG;varying vec2 vE;varying vec3 vQ;\n';
  M.onBeforeCompile = s => { s.vertexShader = vt + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;vF=aF;vG=aG;vE=aE;vQ=position;');
    s.fragmentShader = `varying vec3 vF;varying vec2 vG;varying vec2 vE;varying vec3 vQ;
 float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float grano(vec3 p){vec3 i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(hs(i+g),hs(i+g+31.),hs(i+g+57.))*.7+.15;d=min(d,length(g+o-f));}return d;}
 float raya(vec2 f){float d=f.y-abs(f.x),w=max(fwidth(d),1e-4);return smoothstep(-.6*w,.6*w,d);}
 float gRa=0.,gGr=0.;\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { float cerca=1.-smoothstep(.25,.7,length(fwidth(vQ))*1.5); if(vE.y>.5&&cerca>0.){ gGr=(1.-smoothstep(.12,.5,grano(vQ*1.15)))*cerca; diffuseColor.rgb*=1.+.24*gGr-.05*cerca; }   /* piel de granitos: solo se ve de cerca */
  float a=raya(vF.xy),b=raya(vG); vec3 am=mix(mix(vec3(.66,.20,.06),vec3(.93,.35,.04),smoothstep(.04,.16,vF.z)),vec3(1.,.68,.045),smoothstep(.2,.36,vF.z)); gRa=max(a,b); diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.88,.30,.04),b),am,a); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*(.3+.1*gRa+vE.x*1.4);`).replace('#include <opaque_fragment>', `{ float lz=dot(reflectedLight.directDiffuse,vec3(1.))/(dot(diffuseColor.rgb,vec3(1.))+.002),k=smoothstep(.18,.5,lz);
  outgoingLight*=mix(vec3(1.02,.98,1.16),vec3(1.05,1.,.95),k);
  #if NUM_DIR_LIGHTS > 0
  if(vE.y>.5){ vec3 h=normalize(directionalLights[0].direction+normalize(vViewPosition)); float sp=dot(normal,h)+.012*(gGr-.4); outgoingLight+=(diffuseColor.rgb*1.2+vec3(.16,.13,.17))*(.62*smoothstep(.966,.976,sp)+.22*smoothstep(.84,.93,sp))*(.2+.8*k); }   /* piel mojada */
  #endif
  float up=clamp(normal.y*.5+.6,0.,1.); outgoingLight+=(diffuseColor.rgb*.7+vec3(.10,.07,.12))*smoothstep(.64,.8,1.-nv)*up*mix(.2,.6,k); }   /* canto de luz */
 #include <opaque_fragment>`); };
  const uL = { value: 1 }, tinta = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.BackSide }); tinta.onBeforeCompile = s => { s.uniforms.uL = uL; s.vertexShader = 'attribute float aL;uniform float uL;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*aL*uL;'); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=vColor*.16+vec3(.006,.004,.008);'); };
  const SK = new THREE.Skeleton(HU, INV), cu = new THREE.SkinnedMesh(G, M), li = new THREE.SkinnedMesh(GT, tinta); li.userData.linea = 1; R.add(...HU, cu, li); for (const m of [cu, li]) { m.bind(SK, new THREE.Matrix4()); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(V(0, 12, 0), 90); } li.raycast = () => {}; cu.castShadow = cu.receiveShadow = true;

  /* ============================================================  MOVIMIENTO  ============================================================ */
  const MA = {}, mando = (w, z, ...ks) => { for (const k of ks) MA[k] = { x: 0, v: 0, t: 0, w, z }; };
  mando(16, .75, 'bx', 'by', 'bz', 'bp', 'br', 'bw', 'pp', 'pw'); mando(20, .8, 'hp', 'hw'); mando(38, 1, 'lid', 'boca'); mando(26, 1, 'hun1', 'hun-1'); mando(45, 1, 'mx', 'my'); mando(30, .7, 'sac'); mando(12, .8, 'pan');
  const m_ = {}; for (const k of ['base', 'cad', 'pec', 'cab']) m_[k] = new THREE.Matrix4();
  const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q2 = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), a1 = V(), a3 = V(), a4 = V(), a5 = V(), T3 = V(), up = V(), _x = V(), _y = V(); let reloj = 0;
  const BASE = (m, p, z, y) => { const x = _x.crossVectors(y, z).normalize(), yy = _y.crossVectors(z, x); return m.makeBasis(x, yy, z).setPosition(p); };
  const gira = (out, pad, px, py, pz, rx, ry, rz) => { _e.set(rx, ry, rz); _r.makeRotationFromEuler(_e).setPosition(px, py, pz); _m.makeTranslation(-px, -py, -pz); return out.multiplyMatrices(pad, _r).multiply(_m); };
  const pone = (i, m) => { HU[i].matrix.copy(m); HU[i].matrixWorldNeedsUpdate = true; };
  const RU = { x: 0, z: 0, g: .5 }, AN_ = { k: 'viva', t: 0, len: 0, prisa: 1 }, CERO = Object.keys(MA), rnd = (a, b) => a + Math.random() * (b - a);
  /* del cuerpo al suelo del estudio (sin inclinación) */
  const mundo = (o, x, y, z, g = RU.g, X = RU.x, Z = RU.z) => { const s = Math.sin(g), c = Math.cos(g); return o.set(X + x * c + z * s, y, Z - x * s + z * c); };
  const SITIO = w => w.tras ? [10.6 * w.s, 1.05, .4] : [6.5 * w.s, 1, 7.6];

  function resuelve(dt) { const x = k => MA[k].x, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) for (const k in MA) { const s = MA[k]; s.v += (s.w * s.w * (s.t - s.x) - 2 * s.z * s.w * s.v) * h; s.x += s.v * h; }
    reloj += dt; const lat = Math.sin(reloj * 19 * AN_.prisa) * (.5 + .5 * Math.sin(reloj * .9)) * (1 - cl(x('sac') * 3)), aire = x('pan');
    _e.set(0, RU.g, 0); m_.base.makeRotationFromEuler(_e).setPosition(RU.x, x('by'), RU.z); _m.makeTranslation(x('bx'), 0, x('bz')); m_.base.multiply(_m);
    gira(m_.cad, m_.base, 0, 7, -6, x('bp'), x('bw'), x('br')); gira(m_.pec, m_.cad, 0, 10, 0, x('pp'), x('pw'), 0); gira(m_.cab, m_.pec, 0, 14, 6, x('hp'), x('hw'), 0);
    _r.makeScale(1 + .06 * aire, 1 + .025 * aire, 1); for (const [k, py] of [['cad', 8], ['pec', 10]]) pone(H[k], _q2.copy(m_[k]).multiply(_m.makeTranslation(0, py, 0)).multiply(_r).multiply(_m.makeTranslation(0, -py, 0))); pone(H.cab, m_.cab);
    /* garganta: late sin parar; al cantar se infla la bolsa */ { const s = cl(x('sac'), 0, 1.2); _r.makeScale(1 + .95 * s + .03 * lat, 1 + 1.75 * s + .11 * lat, 1 + .6 * s + .02 * lat); _q2.copy(m_.cab).multiply(_m.makeTranslation(0, 15.6, 11)).multiply(_r).multiply(_m.makeTranslation(0, -15.6, -11)); pone(H.gar, _q2); }
    for (const s of [1, -1]) { const o = OJ[s], hu = cl(x('hun' + s), 0, 1), li_ = cl(x('lid')), t = o.n; _m.makeTranslation(-t.x * 1.9 * hu, -t.y * 1.9 * hu - .5 * hu, -t.z * 1.9 * hu); const mo = _q2.multiplyMatrices(m_.cab, _m).clone(); pone(H['oj' + s], mo);
      const loc = (rx, ry, k) => { _e.set(rx, ry, 0); _r.makeRotationFromEuler(_e); _r.scale(T3.set(k, k, k)); return _q2.copy(mo).multiply(o.M).multiply(_r).multiply(o.Mi); };
      pone(H['pu' + s], loc(-x('my') * .3, x('mx') * .42, 1)); const k = lerp(.5, 1, sst(.02, .12, li_));   /* abiertos, guardados dentro de la cabeza */ pone(H['lb' + s], loc(2.75 - 1.81 * li_, 0, k)); pone(H['la' + s], loc(-2.75 + 1.25 * li_, 0, k * .985)); }
    { const b = cl(x('boca')); _r.makeScale(Math.max(.001, .55 + .45 * b) * (b > .03 ? 1 : .001), Math.max(.001, b), Math.max(.001, b)).setPosition(0, 15.9, 16.9); pone(H.boca, _q2.multiplyMatrices(m_.cab, _r)); const L = AN_.len; _e.set(.5, 0, 0); _r.makeRotationFromEuler(_e).setPosition(0, 15.7, 16.5); _r.scale(T3.set(L > .02 ? 1 : .001, L > .02 ? 1 : .001, Math.max(.001, L))); pone(H.len, _q2.multiplyMatrices(m_.cab, _r)); }
    /* patas: el pie manda; la cadera y el hombro van con el cuerpo, y rodilla y codo salen solos */
    for (const w of PIES) { const s = w.s, L1 = w.tras ? LF : LH, L2 = w.tras ? LT : LA; T3.set(...(w.tras ? [4.3 * s, 7.6, -7] : [4.4 * s, 11, 3])).applyMatrix4(w.tras ? m_.cad : m_.pec); const cg = Math.cos(w.g), sg = Math.sin(w.g);
      if (w.tras) { const ca = Math.cos(w.phi), sa = Math.sin(w.phi); a3.set(-sg * ca, sa, -cg * ca).multiplyScalar(LK).add(w.P); } else a3.copy(w.P).add(up.set(0, .5, 0));
      a4.copy(a3).sub(T3); let d = a4.length(); const mx = L1 + L2 - .15, mn = 4; if (d > mx) { const e = d - mx; a3.addScaledVector(a4, -e / d); if (!w.tras || w.P.y > 1.6) w.P.addScaledVector(a4, -e / d); d = mx; } a4.normalize(); if (d < mn) d = mn;
      const A = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - A * A)); a5.set(...(w.tras ? [.62 * s, .5, .62] : [.75 * s, .1, -.7])).transformDirection(w.tras ? m_.cad : m_.pec); a5.addScaledVector(a4, -a5.dot(a4)).normalize(); a1.copy(T3).addScaledVector(a4, A).addScaledVector(a5, hh);
      up.set(.45 * s, .9, w.tras ? 0 : .2).transformDirection(m_.pec); const r = _z.copy(a1).sub(T3).normalize(); BASE(_q2, T3, r, up); pone(w.h[0], _q2); r.copy(a3).sub(a1).normalize(); up.set(s * .8, .5, 0).transformDirection(m_.pec); BASE(_q2, a1, r, up); pone(w.h[1], _q2);
      if (w.tras) { r.copy(w.P).sub(a3).normalize(); up.set(0, 1, 0).addScaledVector(r, -r.y); if (up.lengthSq() < .02) up.set(sg, 0, cg); BASE(_q2, a3, r, up); pone(w.h[2], _q2); }
      _e.set(w.pitch || 0, w.g, 0); _r.makeRotationFromEuler(_e); if (R_.bola) { a5.copy(w.P).sub(_bc); const d = a5.length(); if (d < R_.bola + 2.2) _r.premultiply(_q2.makeRotationFromQuaternion(_qu.setFromUnitVectors(_x.set(0, 1, 0), a5.divideScalar(d)))); } _r.setPosition(w.P); pone(w.pi, _r); for (const D of w.de) { _e.set(w.curl, D.an * w.abre, 0); _q2.makeRotationFromEuler(_e).setPosition(0, -.1, 0).premultiply(_r); pone(D.h, _q2); } } }
  const _z = V(), _bc = V(), _qu = new THREE.Quaternion();

  /* ---------- las animaciones ---------- */
  const vida = { pest: 1.5, pk: 0, mir: .4, mx: 0, my: 0, gesto: 2.5, sub: null, st: 0, res: 2, rk: 0, tirones: 0 };
  const pon1 = o => { for (const k in o) MA[k].t = o[k]; }, fija = o => { for (const k in o) { const m = MA[k]; m.x = m.t = o[k]; m.v = 0; } }, pulso = (t, a, b, s = .12) => sst(a, a + s, t) * (1 - sst(b - s, b, t));
  const R_ = { oye: null }, di = (ev, d) => { if (R_.oye) R_.oye(ev, d); }, en = (a, dt, m, ev, d) => { if (a >= m && a - dt < m) di(ev, d); };
  /* los pies van a su sitio de reposo; `cola` suaviza el cambio de un gesto a otro */
  let cola = 0; const T4 = V(), ZC = 2.5;
  const lleva = (w, p, g, phi, dt, curl = 0, pitch = 0, abre = 1) => { const k = cola > 0 ? 1 - Math.exp(-dt * 16) : 1; w.P.lerp(p, k); w.g += Math.atan2(Math.sin(g - w.g), Math.cos(g - w.g)) * k; w.phi += (phi - w.phi) * k; w.curl += (curl - w.curl) * k; w.pitch = (w.pitch || 0) + (pitch - (w.pitch || 0)) * k; w.abre += (abre - w.abre) * k; };
  const giroPie = w => w.tras ? .28 * w.s : .12 * w.s, planta = (w, dt, dx = 0, dz = 0) => { const [x, y, z] = SITIO(w); mundo(T4, x + dx * w.s, y, z + dz);
    /* encima de algo redondo (la esfera de la antena, la mano, la cabeza): los pies se juntan y se pegan a la curva */ if (R_.bola) { const B = R_.bola, k = B < 40 ? .72 : 1; _bc.set(0, -B, ZC); T4.x *= k; T4.z = ZC + (T4.z - ZC) * k; T4.y = 0; T4.sub(_bc).setLength(B + y).add(_bc); } lleva(w, T4, RU.g + giroPie(w), .13, dt); };
  const quietos = dt => { for (const w of PIES) planta(w, dt); };
  function mirada(dt, amp = 1) { vida.mir -= dt; if (vida.mir < 0) { vida.mir = rnd(.5, 2.6); if (vida.ojo && Math.random() < .4) [vida.mx, vida.my] = vida.ojo; else { vida.mx = rnd(-1, 1); vida.my = rnd(-.6, .6); } } pon1({ mx: vida.mx * amp, my: vida.my * amp }); }
  /* al parpadear, el ojo se hunde un poco; de vez en cuando toma una bocanada y se le hinchan los costados */
  function pestaneo(dt, base = 0) { vida.pest -= dt; if (vida.pest < 0) { vida.pk = .16; vida.pest = Math.random() < .2 ? .34 : rnd(2, 5.5); } vida.pk -= dt; const k = vida.pk > 0 ? 1 : 0; pon1({ lid: Math.max(base, k), hun1: .45 * k, 'hun-1': .45 * k }); vida.res -= dt; if (vida.res < 0) { vida.res = rnd(1.8, 3.6); vida.rk = .4; } vida.rk -= dt; pon1({ pan: vida.rk > 0 ? 1 : 0 }); }
  const DUR = { mirar: 4, brinca: 3.3, salta: 3, canta: 5, caza: 3.4, limpia: 3.2, anda: 5.6, agacha: 4 };
  /* rumbo para dar la vuelta al estudio en un círculo de radio r */
  const rumbo = r => { const d = Math.hypot(RU.x, RU.z), g = Math.atan2(RU.x, RU.z) + PI / 2 + cl((d - r) / r, -1, 1) * 1.1; return Math.atan2(Math.sin(g - RU.g), Math.cos(g - RU.g)); };
  const S = { };   /* salto en curso */
  /* un salto entero. c = segundo dentro del salto · D largo · Al alto · Ta tiempo en el aire · pr lo que se agacha antes */
  function salto(c, dt, D, Al, Ta, pr, r) { const Ld = 9, vel = (D - Ld - 4) / Ta, Tp = 2 * Ld / vel, t0 = pr, t1 = pr + Tp, t2 = t1 + Ta, fr = Al / 30;
    if (dt > 0 && (c - dt < 0 || S.D !== D)) { Object.assign(S, { D, x: RU.x, z: RU.z, g: RU.g, dg: cl(rumbo(r), -1.15, 1.15) }); }
    const dg = S.dg || 0, gf = S.g + dg, go = S.g + dg * sst(t0, t2, c), adel = c < t0 ? 0 : c < t1 ? Ld * ((c - t0) / Tp) ** 2 : c < t2 ? Ld + vel * (c - t1) : D - 4 * Math.exp(-(c - t2) * vel / 4 * .5), u = cl((c - t1) / Ta), q = cl((c - t0) / Tp);
    if (dt > 0) { RU.g = go; RU.x = S.x + Math.sin(gf) * adel; RU.z = S.z + Math.cos(gf) * adel; } en(c, dt, t0, 'brinco', { f: fr }); en(c, dt, t2, 'cae', { f: fr });
    const ag = sst(0, pr * .8, c) * (1 - q), caida = c - t2, am = caida > 0 ? Math.exp(-caida * 9) * Math.sin(Math.min(PI, caida * 13)) : 0, sal = .42 + .2 * fr;
    const y = c < t0 ? -1.3 * ag : c < t1 ? lerp(-1.3, 4.5, q * q) : c < t2 ? lerp(4.5, .6, u) + 4 * Al * u * (1 - u) : .6 * Math.exp(-caida * 14) - (1.6 + fr) * am;
    const bp = c < t0 ? .06 * ag : c < t1 ? lerp(.06, -sal, q) : c < t2 ? lerp(-sal, .34, sst(.1, .95, u)) : .34 * Math.exp(-caida * 11) + .1 * am;
    fija({ by: y, bp, hp: c < t1 ? .1 * q : c < t2 ? lerp(.1, -.22, u) : -.22 * Math.exp(-caida * 8), bz: -1.4 * ag, pp: 0, bw: 0, br: 0 });
    pon1({ lid: c > t0 && c < t1 + .03 ? .55 : caida > 0 && caida < .12 ? .9 : 0, hun1: caida > -.02 && caida < .14 ? .9 : c > t0 && c < t1 ? .5 : 0, mx: 0, my: .1 }); MA['hun-1'].t = MA.hun1.t; vida.pk = 0;
    for (const w of PIES) { const [x, yy, z] = SITIO(w), fin = mundo(w.B, x, yy, z, gf, S.x + Math.sin(gf) * D, S.z + Math.cos(gf) * D), ini = mundo(w.A, x, yy, z, S.g, S.x, S.z), cuerpo = (o, X, Y, Z) => o.set(X * w.s, Y, Z).applyMatrix4(_c);
      /* matriz del cuerpo en este instante (los muelles ya están fijados) */ _e.set(0, RU.g, 0); _c.makeRotationFromEuler(_e).setPosition(RU.x, MA.by.x, RU.z); gira(_c2, _c, 0, 7, -6, MA.bp.x, 0, 0); _c.copy(_c2);
      if (w.tras) { if (c < t1) lleva(w, ini, S.g + giroPie(w), .13 + 1.25 * q * q, dt); else if (c < t2) { const e = sst(0, .16, u), f = sst(.42, 1, u), a = cuerpo(V(), 6.2, .5, -31), b = cuerpo(V(), 9.8, .4, -4.5); a.lerp(b, f); a.lerp(ini, 1 - e); const pit = lerp(lerp(0, 2.95, e), 0, f); a.y = Math.max(1.05 + 7 * Math.sin(Math.min(PI, pit + .15 * (1 - f) * sst(0, .3, e))) + 2.5 * Math.sin(PI * u), a.y);   /* nunca arrastra los dedos */ lleva(w, a, RU.g + giroPie(w), lerp(lerp(1.38, 2.8, e), .3, f), dt, .15 * (1 - f) * sst(0, .3, e), pit, lerp(.45, 1, f)); w.C = (w.C || V()).copy(w.P); } else { const k = sst(0, .13, caida); T4.copy(w.C || fin).lerp(fin, k); T4.y += Math.sin(k * PI) * 1.8; lleva(w, T4, gf + giroPie(w), .13, dt); } }
      else { if (c < t0 + Tp * .45) lleva(w, ini, S.g + giroPie(w), 0, dt); else if (c < t2) { const e = sst(t0 + Tp * .45, t1 + Ta * .15, c), f = sst(.3, .8, u), a = cuerpo(V(), 6, 6.2, -2), b = cuerpo(V(), 5.6, 4.2, 14); a.lerp(b, f).lerp(ini, 1 - e).lerp(fin, sst(.8, 1, u)); const pit = lerp(1.1 * e, -.25, f) * (1 - sst(.85, 1, u)); a.y = Math.max(a.y, 1 + 5.5 * Math.sin(Math.max(0, pit + .35 * e * (1 - f)))); lleva(w, a, RU.g + giroPie(w), 0, dt, .35 * e * (1 - f), pit, lerp(.5, 1.15, f)); } else lleva(w, fin, gf + giroPie(w), 0, dt); } }
    return t2; }
  const _c = new THREE.Matrix4(), _c2 = new THREE.Matrix4();
  const HAZ = {
    viva(t, dt) { mirada(dt); pestaneo(dt); quietos(dt); pon1({ by: .12 * Math.sin(t * 1.1), hp: .02 * Math.sin(t * .8) }); vida.gesto -= dt; if (vida.gesto < 0 && !vida.sub) { const L = ['brinca', 'canta', 'caza', 'mirar', 'anda', 'limpia', 'salta', 'agacha'].filter(k => k !== vida.ult && !(R_.montada && ['brinca', 'anda', 'salta'].includes(k))); vida.sub = vida.ult = L[Math.floor(Math.random() * L.length)]; vida.st = 0; cola = .25; entra(); }
      if (vida.sub) { vida.st += dt; cero(); HAZ[vida.sub](vida.st, dt); if (vida.st > DUR[vida.sub]) { vida.sub = null; vida.gesto = rnd(1.5, 4); cola = .3; } } },
    /* curiosa: se alza sobre las manos y gira el cuerpo entero (las ranas casi no tienen cuello) */
    mirar(t, dt) { pestaneo(dt); quietos(dt); const a = t % 4, l = a < 1.5 ? 1 : a < 2.8 ? -1 : 0, k = pulso(a, .05, 3.6, .3); pon1({ bp: -.17 * k, by: .9 * k, bw: .2 * l, pw: .1 * l, hw: .06 * l, br: .05 * l, mx: .9 * l, my: .3 * k, hp: .06 * k }); },
    /* anda pata a pata: trasera, delantera del mismo lado, trasera, delantera. Cada pie se queda clavado mientras el cuerpo pasa por encima */
    anda(t, dt) { pestaneo(dt); mirada(dt, .6); const T = .92, DU = .68, v = 17; if (dt > 0) { RU.g += cl(rumbo(46) * 2, -1.1, 1.1) * dt; RU.x += Math.sin(RU.g) * v * dt; RU.z += Math.cos(RU.g) * v * dt; } const f = t / T; PIES.forEach((w, i) => { const p = (f + [0, .5, .3, .8][i]) % 1, q = w.fase; w.fase = p; const [x, y, z] = SITIO(w);
        if (q === undefined || w.libre || (q >= DU && p < DU)) { if (q === undefined || w.libre) { w.A.copy(w.P); w.A.y = y; } else { w.A.copy(w.B); en(1, 1, 1, 'paso'); } w.libre = 0; }
        if (p < DU) { const s = p / DU; lleva(w, w.A, w.g, .13 + (w.tras ? .5 * sst(.55, 1, s) : 0), dt); } else { const u = (p - DU) / (1 - DU), e = sst(0, 1, u), ad = v * ((1 - u) * (1 - DU) * T + DU * T * .5); mundo(w.B, x, y, z + ad); T4.copy(w.A).lerp(w.B, e); T4.y += Math.sin(u * PI) * (w.tras ? 2.2 : 2.8); lleva(w, T4, RU.g + giroPie(w), lerp(.63, .13, e), dt, .18 * Math.sin(u * PI), .22 * Math.sin(u * PI) * (1 - u)); } });
      const s = Math.sin(f * 2 * PI); pon1({ bw: .1 * s, pw: -.13 * s, br: .05 * Math.cos(f * 2 * PI), by: .5 + .35 * Math.cos(f * 4 * PI), bp: -.03, hw: -.02 * s }); },
    brinca(t, dt) { const T = 1.1, c = t % T; const fin = salto(c, dt, 30, 7, .19, .16, 40); if (c > fin + .25) { MA.lid.t = 0; mirada(dt); pestaneo(dt); } },
    salta(t, dt) { const T = 3, c = t % T; const fin = salto(c, dt, 64, 25, .36, .42, 46); if (c > fin + .3) { mirada(dt); pestaneo(dt); } },
    /* canta: se alza, llena la bolsa y suelta una tanda de píos muy agudos y sin ritmo fijo */
    canta(t, dt) { pestaneo(dt, .12); quietos(dt); const a = t % 5, k = pulso(a, .15, 4.5, .4); let p = 0; for (const m of [.9, 1.12, 1.3, 1.62, 1.8, 2.3, 2.46, 2.9, 3.08, 3.24, 3.7]) { p = Math.max(p, pulso(a, m - .03, m + .09, .035)); en(a, dt, m, 'ranita'); } pon1({ bp: -.2 * k - .02 * p, by: .9 * k, sac: k * (.62 + .38 * p), hp: .05 * k, pan: k * (.5 - .9 * p), mx: 0, my: .15 }); },
    /* caza: se fija, se inclina, dispara la lengua y traga hundiendo los ojos, uno detrás de otro */
    caza(t, dt) { const a = t % 3.4; pestaneo(dt); quietos(dt); const ac = pulso(a, .2, 1.15, .3), go = pulso(a, 1, 1.32, .09); AN_.len = 9.5 * pulso(a, 1.06, 1.24, .055); en(a, dt, 1.06, 'lengua'); pon1({ bp: .13 * ac + .2 * go, bz: 1.2 * ac + 2.4 * go, by: -.5 * ac, hp: .06 * ac - .1 * go, boca: pulso(a, 1.02, 1.34, .06), mx: 0, my: -.5 * pulso(a, .1, 1.3, .1) }); for (const [m, s] of [[1.55, 1], [1.62, -1], [2.1, 1], [2.17, -1]]) { const k = pulso(a, m, m + .34, .1); if (k > 0) { MA['hun' + s].t = Math.max(MA['hun' + s].t, k); MA.lid.t = Math.max(MA.lid.t, .75 * k); MA.by.t -= .25 * k; MA.sac.t = .12 * k; } } },
    /* se pasa la mano por el ojo, con el ojo cerrado y hundido */
    limpia(t, dt) { const a = t % 3.2, k = pulso(a, .2, 2.7, .3), m = .5 - .5 * Math.cos(cl((a - .5) / 1.9) * PI * 6); pestaneo(dt); for (const w of PIES) { if (w.tras || w.s < 0) { planta(w, dt); continue; } const [x, y, z] = SITIO(w); mundo(T4, x, y, z); _c.copy(m_.cab); a5.set(7.6, lerp(20.6, 15.6, m), lerp(14.4, 16.6, m)).applyMatrix4(_c); T4.lerp(a5, k); T4.y += 2 * Math.sin(k * PI); lleva(w, T4, RU.g - .5 * k, 0, dt, .35 * k, -1.1 * k, 1 - .4 * k); } pon1({ hp: .36 * k, bp: .1 * k, br: .1 * k, hw: .12 * k, by: -.4 * k, bx: -.8 * k, lid: Math.max(MA.lid.t, k > .5 ? .9 : 0), hun1: k * (.35 + .5 * m) }); },
    /* se esconde: se aplasta contra el suelo, recoge las patas y mete los ojos */
    agacha(t, dt) { const a = t % 4, k = pulso(a, .1, 3.4, .16), aso = pulso(a, 1.7, 3.3, .3); AN_.prisa = 1 + .6 * k; pestaneo(dt, .5 * k * (1 - aso)); for (const w of PIES) planta(w, dt, -1.2 * k, w.tras ? 0 : -1.4 * k); pon1({ by: -1.35 * k, bp: .2 * k, hp: -.05 * k, hun1: .8 * k * (1 - .8 * aso), 'hun-1': .8 * k * (1 - .8 * aso), mx: aso * Math.sin(a * 5) * .8, my: .2 * k }); },
    /* con el alien: en el aire de un salto de un sitio a otro (R_.vu = parte del vuelo; negativa, aún agachándose) */
    aire(t, dt) { const u = R_.vu; if (u < 0) { quietos(dt); pon1({ by: -1.35, bp: .08, lid: .25 }); return; } const e = sst(0, .2, u), f = sst(.5, .95, u); pon1({ bp: lerp(-.42, .3, sst(.15, .95, u)), hp: lerp(.1, -.2, u), lid: u < .12 ? .5 : 0, my: .2 }); cola = Math.max(cola, .04);
      for (const w of PIES) { if (w.tras) T4.set(6.2 * w.s, .5, -31).lerp(a5.set(8.6 * w.s, 0, -5), f).applyMatrix4(m_.cad); else T4.set(6 * w.s, 6.2, -2).lerp(a5.set(5.4 * w.s, 2.6, 13), Math.min(1, f * 1.5)).applyMatrix4(m_.cad); lleva(w, T4, RU.g + giroPie(w), w.tras ? .25 : 0, dt, .15 * (1 - f), w.tras ? lerp(2.9 * e, 0, f) : lerp(1, -.25, f), lerp(.5, 1.1, f)); } },
    /* telequinesis: flota sin suelo, con las patas colgando y nadando despacio, los ojos muy abiertos */
    flota(t, dt) { pestaneo(dt); mirada(dt, .8); cola = Math.max(cola, .04); pon1({ bp: -.12 + .06 * Math.sin(t * 1.3), br: .08 * Math.sin(t * 1.7), hp: .05 * Math.sin(t * 1.1) }); PIES.forEach((w, i) => { const q = t * 2.6 + [0, PI, PI * .6, PI * 1.6][i], n = Math.sin(q); if (w.tras) T4.set(8.8 * w.s, -.5 + 1.4 * Math.cos(q), -17 + 4.5 * n); else T4.set(8.6 * w.s, 5 + 1.6 * Math.cos(q), 8.5 + 2.6 * n); T4.applyMatrix4(m_.cad); lleva(w, T4, RU.g + giroPie(w) + .25 * w.s, .3, dt, .25, w.tras ? 2.2 + .3 * n : .55 + .3 * n, 1.25); }); },
    /* saluda con la mano: se alza y la mueve de lado a lado */
    saluda(t, dt) { const a = t % 3.2, k = pulso(a, .15, 2.7, .3); pestaneo(dt); for (const w of PIES) { if (w.tras || w.s < 0) { planta(w, dt); continue; } cola = Math.max(cola, .04); const [x, y, z] = SITIO(w); mundo(T4, x, y, z); a5.set(11 + 2.2 * Math.sin(a * 11), 18.5, 10.5).applyMatrix4(m_.pec); T4.lerp(a5, k); lleva(w, T4, RU.g, 0, dt, -.1 * k, -1.35 * k, 1 + .25 * k); } pon1({ bp: -.2 * k, by: .8 * k, br: -.08 * k, hw: .08 * k, my: .3 * k }); },
    duerme(t, dt) { const k = sst(0, 1.6, t), r = Math.sin(t * 1.3); AN_.prisa = .45; for (const w of PIES) planta(w, dt, -1 * k, w.tras ? 0 : -1.2 * k); pon1({ by: -1.3 * k + .1 * r, bp: .17 * k, hp: .06 * k, lid: k > .4 ? 1 : k, hun1: .6 * k, 'hun-1': .6 * k, pan: .5 + .5 * r }); } };
  function cero() { for (const k of CERO) MA[k].t = 0; AN_.len = 0; AN_.prisa = 1; }
  const entra = () => { S.D = null; for (const w of PIES) w.libre = 1; };
  const paso = dt => { dt = Math.min(.05, dt); if (dt > 0) { AN_.t += dt; cola -= dt; cero(); HAZ[AN_.k](AN_.t, dt); if (!['anda', 'brinca', 'salta', 'viva'].includes(AN_.k)) { const d = Math.hypot(RU.x, RU.z); if (d > .05) { const q = 1 - Math.exp(-dt * 5); RU.x -= RU.x * q; RU.z -= RU.z * q; cola = Math.max(cola, .05); } } } resuelve(Math.max(dt, 1e-5)); };
  const anima = k => { if (!HAZ[k]) return; AN_.k = k; AN_.t = 0; vida.sub = null; vida.gesto = rnd(1.2, 2.5); cola = .3; entra(); };
  const atiende = p => { if (!p) { vida.ojo = null; return; } a5.copy(p); R.worldToLocal(a5); const dx = a5.x - RU.x, dz = a5.z - RU.z, g = Math.atan2(dx, dz) - RU.g; vida.ojo = [cl(Math.atan2(Math.sin(g), Math.cos(g)), -1, 1), cl(Math.atan2(a5.y - 19, Math.hypot(dx, dz)), -.6, .8)]; };
  for (const w of PIES) { mundo(w.P, ...SITIO(w)); w.g = RU.g + giroPie(w); } for (let i = 0; i < 30; i++) paso(1 / 60);
  /* tam(junto al alien): su medida de verdad; sola, mucho más grande para verla bien */
  const tam = junto => { R.scale.setScalar(junto ? MANO : 1); uL.value = junto ? 2.6 : 1; R_.montada = !!junto; R_.bola = 0; RU.x = RU.z = 0; RU.g = junto ? 0 : .5; if (!junto) R.quaternion.identity(); anima('viva'); };
  return Object.assign(R_, { g: R, tam, paso, anima, atiende, cual: () => AN_.k, clips: CLIPS, tri: (IX.length + IT.length) / 3, huesos: HU.length, ZC, MA, RU, H, HU, PIES });
}
