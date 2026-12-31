// ============================================================
//  EL CIERVO DEL VALLE — macho, hembra y cría (pedido por Conciencia, 2026-12-30: el doble de alto que el alien, imponente, el macho con gran cornamenta).
//  De momento solo en el Taller (🦌 Animales); el valle sigue con el de antes hasta que Conciencia lo apruebe.
//  +z = hacia donde mira · suelo en y = 0 · unidades «de esqueleto» (la escala la pone g.scale = s).
//  CÓMO ESTÁ HECHO: el esqueleto es EL MISMO que mueve deerPose() de index.html (marchas, pisadas clavadas, columna…): así hereda todo lo que ya andaba bien.
//  Lo nuevo es la carne: los músculos son volúmenes (elipsoides y conos) que se funden en UNA sola piel continua (campo de distancias → malla), con pesos
//  suaves para cada hueso. Encima van mechones, cornamenta, ojos, orejas y pezuñas. La boca, los párpados y el doblez del cuello los mueve u.vida(a, dt).
//  Estudio: fondo-ia/ciervo/ESTUDIO.md
// ============================================================
import { marcha } from './valle-ciervo-marcha.js';
import { FILO } from './valle-luz.js';
export const CLIPS = [['viva', '🌿 Vivo'], ['alerta', '👂 Alerta'], ['anda', '🚶 Andar'], ['trota', '🐎 Trotar'], ['corre', '💨 Galopar'], ['salta', '⤴️ Saltar'], ['paseo', '🎬 Todo seguido'], ['pasta', '🌱 Pastar'], ['brama', '📣 Bramar'], ['sacude', '💦 Sacudirse'], ['reto', '🦌 Imponerse']];
export const ESCALA = { buck: 4.85, doe: 4.3, fawn: 2.75 };
const MALLAS = {};   /* la piel de cada tipo se calcula una vez */

export function ciervo(THREE, tipo = 'buck') {
  const buck = tipo === 'buck', kid = tipo === 'fawn', PI = Math.PI;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  const az = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  /* PALETA: pelo rojizo que se oscurece hacia el lomo y el cuello, vientre y trasero crema, y un solo oscuro frío (hocico, pezuñas) */
  const CO = kid ? { pelo: 0xb9763f, lomo: 0x935430, claro: 0xe9c79a, crin: 0xa8683a, crema: 0xf3e5c8, pata: 0xa56c40, osc: 0x34252a, cara: 0x9a5c36 }
    : buck ? { pelo: 0xa35a30, lomo: 0x6d3826, claro: 0xc98a52, crin: 0x5a3026, crema: 0xf0dfc0, pata: 0x6e4433, osc: 0x2b2028, cara: 0x7d452e }
      : { pelo: 0xb06c3c, lomo: 0x80472d, claro: 0xd29a62, crin: 0x9a5c36, crema: 0xf2e2c4, pata: 0x865539, osc: 0x2f2329, cara: 0x915534 };
  const g = new THREE.Group(), N = (p, x = 0, y = 0, z = 0) => { const o = new THREE.Bone(); o.position.set(x, y, z); p.add(o); return o; };

  /* ---------- esqueleto (nombres y sitios que espera deerPose) ---------- */
  const PV = 11.2, NL = buck ? 7.3 : kid ? 6 : 6.8, nl = NL / 7.3, b = N(g), chest = N(b, 0, PV), hips = N(b, 0, PV), lung = N(chest), tail = N(hips, 0, 13.3 - PV, -6.7), tail2 = N(tail, 0, -1.5, 0), neck = N(chest, 0, 13.2 - PV, 5.6), nb = N(chest, 0, 13.2 - PV, 5.6), head = N(neck, 0, NL), hb = N(neck, 0, NL), jaw = N(head, 0, -.25, .7);
  const ears = [1, -1].map(s => { const e = N(head, s * .98, 1.3, -.35); e.rotation.z = -s * .75; return e; }), lids = [1, -1].map(s => N(head, s * .86, .72, 1.75));
  const legs = [[buck ? 1.8 : 1.55, 4.6, 1], [buck ? -1.8 : -1.55, 4.6, 1], [1.55, -4.7, 0], [-1.55, -4.7, 0]].map(([x, z, front]) => { const len = front ? [2.6, 4, 3.9, 1.25] : [3.3, 4.4, 4.2, 1.25], L = N(front ? chest : hips, x, (front ? 10.4 : 11) - PV, z); L.rotation.order = 'ZYX'; const j2 = N(L, 0, -len[0]), j3 = N(j2, 0, -len[1]), j4 = N(j3, 0, -len[2]), j5 = N(j4, 0, -.72); return { L, j2, j3, j4, j5, front, len }; });
  /* postura en la que se esculpe: de pie, tranquilo (la que da deerPose parado) */
  const R0 = { neck: .8, head: -.5 }; neck.rotation.x = R0.neck; nb.rotation.x = R0.neck / 2; head.rotation.x = R0.head; hb.rotation.x = R0.head / 2;
  for (const l of legs) { const r = l.front ? [1.123, -1.676, .567, -.34] : [-.909, 1.784, -1.001, -.16];[l.L, l.j2, l.j3, l.j4].forEach((o, i) => o.rotation.x = r[i]); }
  const HU = [lung, chest, hips, nb, neck, hb, head, jaw, tail, tail2, ...ears, ...lids, ...legs.flatMap(l => [l.L, l.j2, l.j3, l.j4]), ...legs.map(l => l.j5)], ID = new Map(HU.map((o, i) => [o, i]));
  g.updateMatrixWorld(true); const W = HU.map(o => o.matrixWorld.clone()), INV = W.map(m => m.clone().invert());

  /* ---------- músculos: [hueso, forma, …, fundido] ---------- */
  const PR = [], PJ = [];   /* cuerpo · quijada (aparte, para que la boca se abra) */
  const cono = (o, a, b_, ra, rb, k = .5, L = PR) => { const m = W[ID.get(o)], A = V(...a).applyMatrix4(m), B = V(...b_).applyMatrix4(m), d = B.clone().sub(A); L.push({ h: ID.get(o), t: 0, A, B, d, l2: d.lengthSq(), ra, rb, k, lo: V().copy(A).min(B).subScalar(Math.max(ra, rb)), hi: V().copy(A).max(B).addScalar(Math.max(ra, rb)) }); };
  const elip = (o, c, r, k = .6, rx = 0, L = PR) => { const m = W[ID.get(o)].clone().multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(...c)), R = Math.max(...r), c0 = V().setFromMatrixPosition(m); L.push({ h: ID.get(o), t: 1, e: m.clone().invert().elements, r, k, lo: c0.clone().subScalar(R), hi: c0.clone().addScalar(R) }); };
  const y = v => v - PV, F = buck ? 1 : kid ? .82 : .9, mus = buck ? 1.08 : kid ? .84 : .95;   /* corpulencia */
  /* tronco: pecho hondo, cruz marcada, vientre recogido, grupa redonda */
  elip(lung, [0, y(11.5), 1.9], [2.95 * F, 3.3 * F, 4.5], .9); elip(lung, [0, y(10.4), 3.4], [2.4 * F, 2.85 * F, 3], .9);
  elip(chest, [0, y(13.75), 3], [1.15 * F, 1.35, 3], 1); elip(chest, [0, y(11.2), 5.2], [2.15 * F, 2.5, 1.75], .9);
  elip(hips, [0, y(12.1), -2.2], [2.45 * F, 2.4 * F, 4], 1); elip(hips, [0, y(11.1), -.8], [2.4 * F, 2.35 * F, 3.4], .9); elip(hips, [0, y(12.45), -4.9], [2.05 * F, 2.15 * F, 2.5], .9); elip(lung, [0, y(12.6), .2], [1.55 * F, 1.85, 3.3], 1); elip(hips, [0, y(12.75), -2.6], [1.55 * F, 1.8, 3.2], 1); elip(hips, [0, y(12.6), -6.1], [1.15, 1.3, 1], .8);
  /* cuello en tres huesos: el doblez se reparte */
  const cg = buck ? 1.3 : kid ? .84 : .95; cono(chest, [0, y(12.6), 3.4], [0, y(12.7), 5.2], 2.1 * F, 1.95 * F * Math.sqrt(cg), 1);
  cono(nb, [0, -.5, -.2], [0, 1.8, .05], 1.95 * cg ** .7, 1.62 * cg, .9); cono(neck, [0, 1.6, .1], [0, 5.8 * nl, 0], 1.6 * cg, 1.12 * cg ** .8, .9); if (buck) elip(neck, [0, 2.6, 1.05], [1.45, 3.2, 1.35], .8);
  cono(hb, [0, -1.1, 0], [0, .15, .25], 1.08 * cg ** .6, 1.02, .7);
  /* cabeza: cráneo, cejas, quijada ancha y hocico fino */
  const hz = kid ? .8 : 1, hc = kid ? 1.12 : 1; elip(head, [0, .55, .55], [1.02 * hc, 1.02 * hc, 1.4], .5); cono(head, [0, .5, 1.3], [0, .02, 3.7 * hz], .86 * hc, .5, .5); elip(head, [0, -.03, 4 * hz], [.52, .47, .62], .3); elip(head, [0, .72, 1.9 * hz], [.52, .42, 1.6], .5, .12);
  for (const s of [1, -1]) { elip(head, [s * .5, .02, 1.05], [.52, .82, .95], .4); elip(head, [s * .62, 1.02, 1.62], [.34, .22, .55], .25, .1); if (buck) cono(head, [s * .52, 1.15, .1], [s * .72, 1.85, -.05], .42, .36, .35); }
  cono(jaw, [0, -.38, .1], [0, -.3, 2.75 * hz], .62, .34, .4, PJ); elip(jaw, [0, -.26, 2.95 * hz], [.36, .27, .42], .3, 0, PJ); for (const s of [1, -1]) elip(jaw, [s * .38, -.2, .25], [.34, .62, .8], .4, 0, PJ);
  /* patas: paleta y tríceps, antebrazo, rodilla, caña y tendón; muslo, pierna, corvejón marcado */
  legs.forEach((l, i) => { const s = i % 2 ? -1 : 1, m = mus, q = kid ? 1.02 : 1;
    if (l.front) { elip(chest, [l.L.position.x * .93, y(11.9), 3.5], [.95 * m, 2.7 * m, 1.45 * m], .55, -.5); elip(l.L, [-s * .05, -1.75, -.75], [.74 * m, 1.75 * m, 1.15 * m], .6, -.75); cono(l.L, [-s * .15, -.1, -.25], [0, -2.5, 0], .92 * m, .7 * m, .7);
      cono(l.j2, [0, 0, 0], [0, -4, 0], .78 * m, .39 * q, .4); elip(l.j2, [s * .1, -1.1, .12], [.6 * m, 1.45, .72 * m], .4); }
    else { elip(l.L, [-s * .22, -.75, -.35], [1.25 * m, 2.75 * m, 1.95 * m], .8, -.1); elip(l.L, [-s * .25, .1, -1.35], [.95 * m, 2.3 * m, 1.2 * m], .7, .2); cono(l.L, [0, 0, 0], [0, -3.2, .1], 1.35 * m, .85 * m, .6);
      cono(l.j2, [0, 0, 0], [0, -4.4, 0], .88 * m, .4 * q, .5); elip(l.j2, [0, -1.25, -.45], [.62 * m, 1.75, .78 * m], .5); cono(l.j2, [0, -2.4, -.62], [0, -4.35, -.42], .2, .22, .22); }
    const c3 = l.len[2]; elip(l.j3, [0, l.front ? -.05 : .05, l.front ? .1 : -.18], l.front ? [.43, .62, .46] : [.4, .72, .56], .3); cono(l.j3, [0, -.2, .04], [0, -c3, .02], .35 * q, .3 * q, .25); cono(l.j3, [0, -.3, -.27], [0, -c3 + .1, -.24], .2, .19, .16);
    elip(l.j4, [0, 0, -.03], [.38, .42, .43], .25); cono(l.j4, [0, 0, 0], [0, -.72, .04], .31, .34, .2); });
  /* cola */
  cono(tail, [0, .15, .1], [0, -1.5, -.12], .5, .42, .5); cono(tail2, [0, 0, -.12], [0, -.7, -.05], .42, .18, .3);

  const dist = (p, x, y, z) => { if (p.t === 0) { const px = x - p.A.x, py = y - p.A.y, pz = z - p.A.z, t = cl((px * p.d.x + py * p.d.y + pz * p.d.z) / p.l2), a = px - p.d.x * t, b = py - p.d.y * t, c = pz - p.d.z * t; return Math.sqrt(a * a + b * b + c * c) - (p.ra + (p.rb - p.ra) * t); }
    const e = p.e, r = p.r, X = (e[0] * x + e[4] * y + e[8] * z + e[12]) / r[0], Y = (e[1] * x + e[5] * y + e[9] * z + e[13]) / r[1], Z = (e[2] * x + e[6] * y + e[10] * z + e[14]) / r[2], k0 = Math.sqrt(X * X + Y * Y + Z * Z), a = X / r[0], b = Y / r[1], c = Z / r[2], k1 = Math.sqrt(a * a + b * b + c * c); return k1 < 1e-5 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
  const campo = (L, x, y, z) => { let d = 1e3; for (const p of L) { const e = dist(p, x, y, z), k = p.k; if (d > 100) { d = e; continue; } const h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };
  /* piel: rejilla → una malla continua (surface nets), ajustada después al campo exacto */
  function piel(L, h) { const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9); for (const p of L) { lo.min(p.lo); hi.max(p.hi); } lo.subScalar(h * 3); hi.addScalar(h * 3); const nx = Math.ceil((hi.x - lo.x) / h) + 1, ny = Math.ceil((hi.y - lo.y) / h) + 1, nz = Math.ceil((hi.z - lo.z) / h) + 1, G = new Float32Array(nx * ny * nz).fill(9), Q = 6, id = (i, j, k) => i + nx * (j + ny * k);
    const rb = Q * h * .5 * 1.75, act = []; for (let K = 0; K < nz; K += Q) for (let J = 0; J < ny; J += Q) for (let I = 0; I < nx; I += Q) { const cx = lo.x + (I + Q / 2) * h, cy = lo.y + (J + Q / 2) * h, cz = lo.z + (K + Q / 2) * h, l = L.filter(p => cx > p.lo.x - rb - 1 && cx < p.hi.x + rb + 1 && cy > p.lo.y - rb - 1 && cy < p.hi.y + rb + 1 && cz > p.lo.z - rb - 1 && cz < p.hi.z + rb + 1); if (!l.length) continue;
      for (let k = K; k < Math.min(nz, K + Q); k++) for (let j = J; j < Math.min(ny, J + Q); j++) for (let i = I; i < Math.min(nx, I + Q); i++) G[id(i, j, k)] = campo(l, lo.x + i * h, lo.y + j * h, lo.z + k * h); }
    const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], ix = [], ES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; for (let c = 0; c < 8; c++) { v[c] = G[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m++; } if (!m || m === 8) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of ES) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; } vi[id(i, j, k)] = P.length / 3; P.push(lo.x + (i + x / n) * h, lo.y + (j + y / n) * h, lo.z + (k + z / n) * h); }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = G[id(i, j, k)] < 0; for (const [b, q] of [[G[id(i + 1, j, k)] < 0, [vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)]]], [G[id(i, j + 1, k)] < 0, [vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)]]], [G[id(i, j, k + 1)] < 0, [vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)]]]]) if (a !== b) { const [A, B, D, E] = q; a ? ix.push(A, B, D, A, D, E) : ix.push(A, D, B, A, E, D); } }
    const n = P.length / 3, NO = new Float32Array(n * 3), si = [], sw = [], e = .02; for (let i = 0; i < n; i++) { let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const l = L.filter(p => x > p.lo.x - 1.2 && x < p.hi.x + 1.2 && y > p.lo.y - 1.2 && y < p.hi.y + 1.2 && z > p.lo.z - 1.2 && z < p.hi.z + 1.2); let gx, gy, gz;
      for (let q = 0; q < 2; q++) { const d = campo(l, x, y, z); gx = campo(l, x + e, y, z) - campo(l, x - e, y, z); gy = campo(l, x, y + e, z) - campo(l, x, y - e, z); gz = campo(l, x, y, z + e) - campo(l, x, y, z - e); const m = Math.hypot(gx, gy, gz) || 1; gx /= m; gy /= m; gz /= m; if (!q) { const w = cl(d, -h, h); x -= gx * w; y -= gy * w; z -= gz * w; } }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; NO[i * 3] = gx; NO[i * 3 + 1] = gy; NO[i * 3 + 2] = gz; const w = pesos(l, x, y, z); si.push(...w[0]); sw.push(...w[1]); }
    return { P, NO, ix, si, sw }; }
  /* cuánto manda cada hueso en un punto: los músculos cercanos, con un paso más suave en el tronco que en las patas */
  function pesos(L, x, y, z) { const D = L.map(p => dist(p, x, y, z)), m = Math.min(...D), a = new Map(); L.forEach((p, i) => { const s = p.h < 6 ? .5 : p.h < 8 ? .3 : p.h < 14 ? .2 : .22, w = Math.exp(-(D[i] - m) / s); a.set(p.h, Math.max(a.get(p.h) || 0, w)); }); const o = [...a].sort((p, q) => q[1] - p[1]).slice(0, 4), t = o.reduce((s, q) => s + q[1], 0); while (o.length < 4) o.push([0, 0]); return [o.map(q => q[0]), o.map(q => q[1] / t)]; }

  /* ---------- acumulador ---------- */
  const B = { p: [], n: [], c: [], si: [], sw: [], a: [], f: [] }, IX = [], IT = [];
  /* aP = (mece, fase, brillo) · aF = (a lo ancho, a lo largo, tipo, —). tipos: 0 liso · 1 mechón · 2 pelo corto · 3 cuerna · 4 ojo */
  const MEZ = (a, b_, t) => a.lerp(C(b_), cl(t));
  function mete(P, NO, ix, col, sk, { tinta = true, ap, af } = {}) { const b0 = B.p.length / 3, n = P.length / 3; for (let i = 0; i < n; i++) { const p = V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), q = V(NO[i * 3], NO[i * 3 + 1], NO[i * 3 + 2]), c = typeof col === 'function' ? col(p, q, i) : col, w = sk(i, p); B.p.push(p.x, p.y, p.z); B.n.push(q.x, q.y, q.z); B.c.push(c.r, c.g, c.b); B.si.push(...w[0]); B.sw.push(...w[1]); B.a.push(...(ap ? ap(i, p) : [0, 0, 0])); B.f.push(...(af ? af(i, p) : [0, 0, 0, 0])); } for (const t of ix) { IX.push(b0 + t); if (tinta) IT.push(b0 + t); } }
  /* pieza rígida dibujada en el hueso o */
  const pieza = (o, geo, col, op = {}) => { const h = ID.get(o); geo.applyMatrix4(op.m ? W[h].clone().multiply(op.m) : W[h]); if (!op.suave) geo.computeVertexNormals(); const ix = geo.index ? [...geo.index.array] : [...Array(geo.attributes.position.count).keys()]; if (op.m && op.m.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; mete(geo.attributes.position.array, geo.attributes.normal.array, ix, typeof col === 'number' ? C(col) : col, () => [[h, 0, 0, 0], [1, 0, 0, 0]], op); geo.dispose(); };

  /* ---------- color de la piel: se decide por el sitio, con bordes limpios ---------- */
  const lp = V(), LOC = (o, p) => lp.copy(p).applyMatrix4(INV[ID.get(o)]);
  const pinta = (p, n, si, sw) => { const c = C(CO.pelo), s = p.x > 0 ? 1 : -1; let wH = 0, wC = 0, wL = [0, 0, 0, 0], wt = 0; const pie = [0, 0, 0, 0]; for (let q = 0; q < 4; q++) { const h = si[q], w = sw[q]; if (h === ID.get(head) || h === ID.get(jaw)) wH += w; else if (h >= 3 && h <= 5) wC += w; else if (h === ID.get(tail) || h === ID.get(tail2)) wt += w; else if (h >= 14) { wL[(h - 14) % 4] += w; pie[(h - 14) >> 2] += w; } }
    /* tronco: lomo oscuro, flanco vivo, vientre crema */
    const dorso = sst(.35, .95, n.y) * sst(11.5, 13.5, p.y); MEZ(c, CO.lomo, dorso * .95); MEZ(c, CO.claro, .55 * sst(.15, -.35, n.y) * sst(12, 9.8, p.y)); if (wH < .5) MEZ(c, CO.crema, sst(-.3, -.72, n.y) * sst(10.4, 9.2, p.y) * (1 - wC) * (wL[2] + wL[3] > .4 ? 0 : 1) * (buck ? sst(4.6, 3, p.z) : 1)); if (buck) MEZ(c, CO.crin, .7 * sst(3.6, 5.4, p.z) * sst(13.6, 12, p.y) * sst(8.6, 9.8, p.y) * sst(2.3, 1.4, Math.abs(p.x)) * (1 - wL[0] - wL[1]));
    /* cuello: el del macho, oscuro y poderoso; la hembra y la cría, con la garganta clara */
    if (wC > .02) { const q = LOC(neck, p), th = Math.atan2(Math.abs(q.x), q.z), g_ = sst(1.7, .7, th), al = sst(-1.4, 1.2, q.y) * sst(7.6, 6, q.y); if (buck) { MEZ(c, CO.crin, wC * al * lerp(.45, 1, g_)); } else MEZ(c, CO.crema, wC * .8 * sst(.95, .45, th) * al); }
    /* trasero: escudo crema con borde oscuro */
    { const r = Math.hypot(p.x / 1.75, (p.y - 11.5) / 2.5), z = sst(-5.8, -6.4, p.z) * sst(-.12, -.45, n.z) * (1 - wt); MEZ(c, CO.lomo, z * sst(1.35, 1.12, r) * .75); MEZ(c, CO.crema, z * sst(1.1, .98, r)); }
    if (wt > .02) MEZ(c, n.z > .1 ? CO.crema : CO.lomo, wt * (n.z > .1 ? 1 : .55));
    /* patas: se oscurecen hacia abajo; la cara de dentro, clara arriba */
    const wl = wL[0] + wL[1] + wL[2] + wL[3]; if (wl > .02) { const lado = pie[0] + pie[2] > pie[1] + pie[3] ? 1 : -1; MEZ(c, CO.crema, .8 * sst(-.35, -.8, n.x * lado) * (wL[0] + wL[1]) * sst(5.6, 7, p.y) * sst(11, 9.6, p.y)); MEZ(c, CO.pata, sst(7.6, 4.6, p.y) * .95); MEZ(c, CO.osc, .55 * sst(3, 1.2, p.y)); if (kid || !buck) MEZ(c, CO.claro, .3 * sst(.2, -.6, n.z) * sst(1.5, 3, p.y) * sst(6, 4.5, p.y)); }
    /* cara */
    if (wH > .02) { const q = LOC(head, p), d = C(CO.pelo), L = kid ? .8 : 1; MEZ(d, CO.cara, sst(.35, .9, q.y) * sst(.75, .3, Math.abs(q.x)) * sst(4, 2.6, q.z / L)); MEZ(d, CO.claro, .7 * sst(.45, -.25, q.y) * sst(.2, 1.2, q.z)); MEZ(d, CO.crema, .95 * sst(-.42, -.62, q.y) * sst(.4, 1.6, q.z)); MEZ(d, CO.crema, .85 * sst(3.05, 3.35, q.z / L) * sst(3.95, 3.7, q.z / L) * sst(.62, .3, q.y));
      const eo = Math.hypot((q.z - 1.78) / 1.05, (q.y - .74) / .72); MEZ(d, CO.crema, .75 * sst(1.02, .8, eo) * sst(.45, .62, Math.abs(q.x)) * (q.y < .8 ? 1 : .35)); MEZ(d, CO.osc, sst(.68, .55, eo) * sst(.45, .6, Math.abs(q.x))); MEZ(d, CO.osc, .75 * sst(.1, .02, Math.abs(Math.abs(q.x) - (.82 - .1 * (q.z - 1.5))) - .06) * sst(1.9, 2.3, q.z) * sst(3.1, 2.6, q.z) * sst(.12, .03, Math.abs(q.y - (.52 - .22 * (q.z - 2))) - .05)); MEZ(d, CO.osc, sst(3.85, 4.05, q.z / L) * sst(-.32, -.18, q.y)); c.lerp(d, wH); }
    return c; };
  /* motas de la cría: filas suaves a los dos lados del lomo */
  const motas = kid ? Array.from({ length: 34 }, (_, i) => { const s = i % 2 ? -1 : 1, f = i >> 1, r = f % 3; return V(s * [1.1, 1.9, 2.3][r], [13.6, 12.7, 11.5][r] + .3 * (az(i) - .5), lerp(4.6, -5.8, (Math.floor(f / 3) + .5 * (r % 2) + .3 * az(i + 7)) / 5.6)); }) : [];

  const cel = kid ? .2 : .19; const M0 = MALLAS[tipo] || (MALLAS[tipo] = [piel(PR, cel), piel(PJ, .13)]);
  /* hacia dónde crece el pelo (en la postura de esculpir): del hocico a la cola y hacia abajo */
  const flujo = (p, n, si, sw) => { const d = V(0, -.45, -1); let q = 0, w = 0; for (let i = 0; i < 4; i++) if (sw[i] > w) { w = sw[i]; q = si[i]; } if (q >= 14) d.set(0, -1, -.15); else if (q >= 3 && q <= 5) d.set(0, -.75, -.7); else if (q === 6 || q === 7) d.set(0, .25, -1); else if (q === 8 || q === 9) d.set(0, -1, -.2); d.addScaledVector(n, -d.dot(n)); return d.lengthSq() < .01 ? d.set(0, 0, -1) : d.normalize(); };
  const AD = [];   /* dirección del pelo por vértice */
  M0.forEach((m, q) => { mete(m.P, m.NO, m.ix, (p, n, i) => { const si = m.si.slice(i * 4, i * 4 + 4), sw = m.sw.slice(i * 4, i * 4 + 4), c = pinta(p, n, si, sw); for (const o of motas) MEZ(c, 0xfaf0da, .92 * sst(.5, .36, Math.hypot(p.x - o.x, p.y - o.y, (p.z - o.z) * .85))); const f = flujo(p, n, si, sw); AD.push(f.x, f.y, f.z); return c; }, i => [m.si.slice(i * 4, i * 4 + 4), m.sw.slice(i * 4, i * 4 + 4)], { af: () => [0, 0, 2, 0] }); });

  /* ---------- mechones: hojas de pelo apoyadas en la piel, con la luz de la piel de debajo ---------- */
  const FS = [0, .3, .58, .82, 1], FW = [.8, 1, .78, .42, .02];
  function mechon(p, n, d, l, w, c, sk, { alza = .25, fa = 0, mece = .6, cae = .1, fino = 0 } = {}) { const x = d.clone().cross(n).normalize(), P = [], NO = [], ix = [], f = []; FS.forEach((s, m) => { for (const k of [-1, 0, 1]) { const q = p.clone().addScaledVector(d, l * s).addScaledVector(x, k * w * FW[m]).addScaledVector(n, .02 + alza * l * s * (1 - .45 * s) + (k ? 0 : w * .18 * (1 - s))); q.y -= cae * l * s * s; P.push(q.x, q.y, q.z); NO.push(n.x, n.y, n.z); f.push([k, s, 1, fino]); } }); for (let m = 0; m < 4; m++) for (const k of [0, 1]) { const a = m * 3 + k; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } mete(P, NO, ix, c, () => sk, { tinta: false, ap: i => [mece * FS[Math.floor(i / 3)] ** 2, fa, 0], af: i => f[i] }); }
  /* siembra: recorre la piel y planta donde diga la función → {l, w, alza…} o null */
  { const m = M0[0], n = m.P.length / 3, usados = []; const cerca = (p, r) => { for (let i = usados.length - 1; i >= 0; i--) { const u = usados[i]; if (Math.abs(u[0].z - p.z) < r && u[0].distanceTo(p) < Math.min(r, u[1])) return true; } return false; };
    const orden = [...Array(n).keys()].sort((a, b_) => az(a) - az(b_)), pl = []; for (const i of orden) { const p = V(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]), nn = V(m.NO[i * 3], m.NO[i * 3 + 1], m.NO[i * 3 + 2]), si = m.si.slice(i * 4, i * 4 + 4), sw = m.sw.slice(i * 4, i * 4 + 4); let wC = 0, wp = 0, wt = 0; for (let q = 0; q < 4; q++) { if (si[q] >= 3 && si[q] <= 5) wC += sw[q]; if (si[q] <= 1) wp += sw[q]; if (si[q] === ID.get(tail) || si[q] === ID.get(tail2)) wt += sw[q]; } const q = LOC(neck, p), th = Math.atan2(Math.abs(q.x), q.z); let o = null;
      if (wt > .5) o = nn.y < -.6 ? null : { l: buck ? 1.15 : .95, w: .3, a: .22, r: .34, cae: .15 };
      else if (buck && wC > .45 && q.y > -.8 && q.y < 6.7) { const g_ = sst(2.2, .5, th); o = { l: lerp(.85, 2.05, g_) * sst(7.2, 4.8, q.y) + .45, w: lerp(.3, .4, g_), a: lerp(.12, .3, g_), r: lerp(.52, .5, g_), cae: .22 * g_ }; }
      else if (buck && wC + wp > .6 && p.z > 4.3 && Math.abs(p.x) < 1.5 && p.y < 13.4 && p.y > 8.6 && nn.z > .1) o = { pecho: 1, l: 1.5, w: .38, a: .22, r: .55, cae: .2 };
      else if (!buck && wC > .5 && th < .85 && q.y < 5.9 * nl) o = { l: 1.15, w: .17, a: .1, r: .42, cae: .05, fino: 1 };
      else if (p.z < -5.6 && Math.abs(p.x) < 1.9 && p.y < 13.4 && p.y > 9.2 && nn.z < -.3) o = { l: .95, w: .19, a: .13, r: .38, fino: 1 };
      else if (nn.y < -.55 && p.y < 9.8 && wp + sw[si.indexOf(2)] > .5) o = { l: .75, w: .17, a: .12, r: .5, cae: .15, fino: 1 };
      else if (nn.y > .8 && p.y > 13.2 && Math.abs(p.x) < .5 && p.z < 5) o = { l: .8, w: .22, a: .1, r: .6 };
      if (!o || cerca(p, o.r)) continue; usados.push([p, o.r]); pl.push([p, nn, si, sw, o, i]); }
    pl.sort((a, b_) => a[0].y - b_[0].y); for (const [p, nn, si, sw, o, i] of pl) { const d = flujo(p, nn, si, sw), c = pinta(p, nn, si, sw).multiplyScalar(.94 + .12 * az(i + 3)); if (o.pecho) c.copy(C(CO.crin)).lerp(C(CO.pelo), .35 * az(i + 5) + .3 * sst(10.5, 8.8, p.y)); if (buck && o.l > 1.2) MEZ(c, 0x8a4a2e, .3 * az(i)); mechon(p, nn, d, o.l * (.85 + .3 * az(i + 1)), o.w, c, [si, sw], { alza: o.a, cae: o.cae || .05, fino: o.fino, fa: p.z * .8 + p.y * .4, mece: cl(o.l * .5, .2, 1) }); } }

  /* ---------- pezuñas: dos dedos con su punta y los dos espolones ---------- */
  for (const l of legs) for (const s of [1, -1]) { const G = new THREE.SphereGeometry(1, 16, 12), P = G.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const t = (1 - y) / 2; y = Math.max(y, -.72); P.setXYZ(i, s * .19 + x * .2 * (.75 + .35 * t) - s * .03 * z, -.92 + y * .42, .16 + z * lerp(.3, .52, t) + .14 * t - (z > .5 ? s * 0 : 0)); } const m = new THREE.Matrix4().makeRotationX(l.front ? .326 : .286); pieza(l.j5, G, CO.osc, { m: new THREE.Matrix4().makeTranslation(0, .72, 0).multiply(m) });
    pieza(l.j4, new THREE.SphereGeometry(1, 8, 6).scale(.1, .19, .12), CO.osc, { m: new THREE.Matrix4().makeTranslation(s * .2, -.2, -.38) }); }

  /* ---------- orejas: hoja con cuenco, clara y con pelo por dentro ---------- */
  ears.forEach((e, k) => { const s = k ? -1 : 1, LL = kid ? 3 : 3.1, aw = kid ? .86 : .78, nu = 16, nv = 12, S = (u, v, o) => { const w = aw * Math.pow(Math.sin(PI * Math.pow(u, .72) * .985 + .02), .8) * (1 - .25 * u) + .04, a = v * lerp(1.95, 1.15, u); return V(Math.sin(a) * w * 1.02, -.15 + u * LL, (1 - Math.cos(a)) * w * .95 - .34 * w + .25 * Math.sin(u * PI) * -.6 + o); };
    for (const dentro of [0, 1]) { const P = [], ix = [], cs = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv * 2 - 1, p = S(u, v, dentro ? .055 * (1 - v ** 4) : 0); P.push(p.x, p.y, p.z); const c = dentro ? MEZ(MEZ(C(CO.crema), 0xd79a86, .55 * (1 - Math.abs(v)) * sst(1, .3, u)), CO.osc, .55 * sst(.86, 1, Math.abs(v)) + .5 * sst(.9, 1, u)) : MEZ(MEZ(C(CO.pelo), CO.lomo, .5 * u), CO.osc, .75 * sst(.8, .97, u)); cs.push(c); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, q = [a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1]; if (!dentro) q.reverse(); ix.push(...q); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(ix); pieza(e, G, (p, n, i) => cs[i], { tinta: !dentro, af: () => [0, 0, 2, 0] }); }
    const h = ID.get(e), sk = [[h, 0, 0, 0], [1, 0, 0, 0]]; for (let i = 0; i < 9; i++) { const v = (i % 2 ? 1 : -1) * lerp(.35, .8, az(i)), u = lerp(.08, .55, i / 8), p = S(u, v, .07).applyMatrix4(W[h]), n = V(0, 0, 1).transformDirection(W[h]), d = V(-Math.sign(v) * .35, 1, .15).transformDirection(W[h]).normalize(); mechon(p, n, d, kid ? .7 : .95, .13, C(CO.crema), sk, { alza: .12, cae: 0, mece: .15 }); } });

  /* ---------- ojos: grandes, oscuros y con ámbar abajo; párpado que cierra y pestañas ---------- */
  lids.forEach((e, k) => { const s = k ? -1 : 1, r = kid ? .56 : buck ? .45 : .5, q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V(s * .9, .1, .5), V(), V(0, 1, 0))), M = new THREE.Matrix4().compose(V(s * .86, .72, 1.75), q, V(1, .92, .8)), cas = (R, th, x = 0, y = 0) => new THREE.SphereGeometry(R, 22, 8, 0, 2 * PI, 0, th).rotateX(PI / 2).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(x, y, 1).normalize()));
    pieza(head, new THREE.SphereGeometry(r, 26, 18), 0x1d1216, { m: M }); pieza(head, cas(r * 1.012, .98), (p, n, i) => { const w = LOC(head, p); return MEZ(MEZ(C(0x3a1c14), 0xb4622a, sst(.82, .42, w.y)), 0xe9a24c, .75 * sst(.58, .36, w.y)); }, { m: M, tinta: false, af: () => [0, 0, 4, 0], ap: () => [0, 0, .1] });
    pieza(head, cas(r * 1.024, .5).scale(1.35, .8, 1), 0x120b10, { m: M, tinta: false, af: () => [0, 0, 4, 0] }); for (const [x, y_, t] of [[.32 * -s, .42, .24], [-.35 * -s, -.38, .12]]) pieza(head, cas(r * 1.045, t, x, y_), 0xffffff, { m: M, tinta: false, af: () => [0, 0, 4, 0], ap: () => [0, 0, .6] });
    const ML = new THREE.Matrix4().compose(V(), q, V(1, .94, .86)); pieza(e, new THREE.SphereGeometry(r * 1.09, 24, 9, 0, 2 * PI, 0, 1.24).rotateX(-.36).rotateZ(-s * (buck ? .2 : .42)), C(CO.cara).lerp(C(CO.pelo), .35), { m: ML });
    for (let i = 0; i < 5; i++) { const t = lerp(-.85, .95, i / 4), b_ = V(Math.sin(t) * r * 1.06, Math.cos(t) * r * .42 + .08, r * (1 - .3 * Math.abs(t))), d = V(Math.sin(t) * .3, .16, .32).multiplyScalar(kid ? 1.05 : buck ? .5 : .95), c = new THREE.CatmullRomCurve3([b_, b_.clone().addScaledVector(d, .55), b_.clone().add(d).add(V(0, .09, 0))]), G = new THREE.TubeGeometry(c, 5, .04, 5), P = G.attributes.position; for (let j = 0; j < P.count; j++) { const u = Math.floor(j / 6) / 5, o = c.getPointAt(u), w = V().fromBufferAttribute(P, j).sub(o).multiplyScalar(1 - .85 * u).add(o); P.setXYZ(j, w.x, w.y, w.z); } pieza(e, G, 0x1b1218, { m: ML, tinta: false }); } });

  /* ---------- hocico: nariz húmeda con sus agujeros, boca por dentro, lengua y dientes ---------- */
  { const z = kid ? .8 : 1, Zn = 4.42 * z; pieza(head, new THREE.SphereGeometry(1, 22, 16).scale(.46, .33, .27).rotateX(-.35), 0x241b22, { m: new THREE.Matrix4().makeTranslation(0, .12, Zn - .02), af: () => [0, 0, 4, 0] });
    for (const s of [1, -1]) { pieza(head, new THREE.SphereGeometry(1, 12, 8).scale(.13, .085, .1).rotateZ(s * .6), 0x0b070b, { m: new THREE.Matrix4().makeTranslation(s * .26, .1, Zn + .17), tinta: false }); pieza(head, new THREE.SphereGeometry(1, 10, 6).scale(.13, .035, .04), 0x8b8494, { m: new THREE.Matrix4().makeTranslation(s * .13, .31, Zn + .11), tinta: false, af: () => [0, 0, 4, 0] }); }
    pieza(head, new THREE.SphereGeometry(1, 14, 10).scale(.3, .15, 1.45 * z), 0x5c1d26, { m: new THREE.Matrix4().makeTranslation(0, -.33, 2.65 * z), tinta: false }); pieza(jaw, new THREE.SphereGeometry(1, 14, 10).scale(.27, .1, 1.15 * z), 0xc9717a, { m: new THREE.Matrix4().makeTranslation(0, -.04, 1.85 * z), tinta: false }); }

  /* ---------- cornamenta: doce puntas (un «ciervo real»): luchadera, contraluchadera, central y corona de tres ---------- */
  if (buck) for (const s of [1, -1]) { const h = head, P0 = V(s * .74, 1.85, -.08), v = (x, y, z) => V(s * x, y, z).add(P0), j = s > 0 ? 0 : 40, hu = C(0x5b3f33), ma = C(0xf0dfc0);
    const rama = (pts, r0, r1, n, k, claro) => { const cv = new THREE.CatmullRomCurve3(pts), na = 10, P = [], ix = [], cs = [], fs = [], T = cv.computeFrenetFrames(n, false); for (let i = 0; i <= n; i++) { const u = i / n, c = cv.getPointAt(u), r = lerp(r0, r1, Math.pow(u, .85)) * (u > .93 ? Math.sqrt(Math.max(.02, 1 - ((u - .93) / .07) ** 2)) : 1); for (let q = 0; q < na; q++) { const a = q / na * 2 * PI, e = r * (1 + .1 * Math.sin(a * 5 + u * 3 + k) * (1 - u)), w = c.clone().addScaledVector(T.normals[i], Math.cos(a) * e).addScaledVector(T.binormals[i], Math.sin(a) * e); P.push(w.x, w.y, w.z); cs.push(hu.clone().lerp(C(0x94705a), .55 * sst(0, .7, u)).lerp(ma, claro * sst(.55, .97, u))); fs.push([q / na * 5, u * cv.getLength() * .9 + k, 3, u]); } } for (let i = 0; i < n; i++) for (let q = 0; q < na; q++) { const a = i * na + q, b_ = i * na + (q + 1) % na; ix.push(a, b_, a + na, b_, b_ + na, a + na); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(ix); pieza(h, G, (p, nn, i) => cs[i], { af: i => fs[i] }); return cv; };
    const J = q => (az(q + j) - .5) * .35, vara = rama([v(0, -.35, 0), v(1, 1.05, -.8), v(3.15, 3.1, -1.75), v(4.75, 5.6, -1.6), v(5.05, 8, -.6), v(4.45, 10.1 + J(1), .5)], .5, .16, 34, 1, .9), at = u => vara.getPointAt(u);
    const punta = (u, d, l, r, k, cur = .3) => { const o = at(u), D = V(s * d[0], d[1], d[2]).normalize(), up = V(0, 1, 0); rama([o, o.clone().addScaledVector(D, l * .5).addScaledVector(up, -cur * l * .12), o.clone().addScaledVector(D, l).addScaledVector(up, cur * l)], r, .05, 14, k, 1); };
    punta(.045, [.28, .12, 1], 2.9 + J(2), .31, 3, .55); punta(.15, [.5, .3, 1], 2.2 + J(3), .25, 7, .5); punta(.46, [.35, .35, 1], 2.9 + J(4), .27, 11, .5); punta(.76, [1, .75, -.35], 2.4 + J(5), .23, 15, .25); punta(.84, [-.35, .9, -.9], 2.4 + J(6), .21, 19, .2);
    { const G = new THREE.TorusGeometry(.52, .17, 8, 22), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), k = 1 + .1 * Math.sin(a * 9); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * (1 + .3 * Math.sin(a * 9 + 1))); } G.rotateX(PI / 2 - .5).rotateZ(-s * .5); pieza(h, G, 0x6a4c3c, { m: new THREE.Matrix4().makeTranslation(P0.x + s * .05, P0.y + .08, P0.z - .04) }); } }

  /* ---------- malla y materiales ---------- */
  const nV = B.p.length / 3; while (AD.length < nV * 3) AD.push(0, -1, 0);
  const G = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['aP', B.a, 3], ['aF', B.f, 4], ['aD', AD, 3], ['skinWeight', B.sw, 4]]) G.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); G.setAttribute('aO', G.attributes.position); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B.si, 4)); G.setIndex(IX);
  const GT = new THREE.BufferGeometry(); for (const k in G.attributes) GT.setAttribute(k, G.attributes[k]); GT.setIndex(IT);
  const GR = (() => { const n = 16, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = Math.round(140 + 115 * sst(.22, .72, i / (n - 1))); d.set([v, v, v, 255], i * 4); } const T = new THREE.DataTexture(d, n, 1); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; return T; })();
  const U = { uT: { value: 0 }, uB: { value: .5 }, uE: { value: 0 } };   /* tiempo · brisa · erizado */
  const M = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GR, side: THREE.DoubleSide });
  const VX = 'vec3 transformed=position+normal*aP.x*(uE*.5+.05*sin(uT*2.1-aP.y)+.025*sin(uT*5.1+aP.y*2.3))*uB*2.+vec3(.12*sin(uT*1.7-aP.y),0.,0.)*aP.x*uB;';
  M.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aP,aD;attribute vec4 aF;uniform float uT,uB,uE;varying float vLu;varying vec4 vF;varying vec3 vO,vD;\n' + s.vertexShader.replace('#include <begin_vertex>', VX + 'vLu=aP.z;vF=aF;vO=position;vD=aD;');
    s.fragmentShader = `varying float vLu;varying vec4 vF;varying vec3 vO,vD;
float hh(vec3 p){p=fract(p*.3183+vec3(.1,.7,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 float tp=vF.z,lj=length(fwidth(vO)); vec3 c=diffuseColor.rgb;
 if(tp>1.5&&tp<2.5){ vec3 d=normalize(vD+vec3(1e-4)),a=normalize(cross(d,vec3(.31,.9,.29))),e=cross(d,a); vec3 q=vec3(dot(vO,d)*.95,dot(vO,a)*4.6,dot(vO,e)*4.6); float n=rz(q)*.65+rz(q*2.1+4.)*.35; float m=1.-smoothstep(.06,.22,lj); c*=1.+.13*(smoothstep(.42,.58,n)-.5)*m; c*=1.+.1*(rz(vO*.55+3.)-.5); }   /* pelo corto: pinceladas a favor del pelo que de lejos se apagan; y un matiz ancho */
 else if(tp>.5&&tp<1.5){ float ax=abs(vF.x),ay=vF.y; float su=1.-.72*vF.w; c*=1.+su*(mix(.8,1.06,smoothstep(.05,.8,ay))-1.); float w=fwidth(vF.x)+.02; c*=1.-.1*su*(1.-smoothstep(.05,.05+w,abs(ax-.45)))*(1.-ay); c*=1.+.14*su*smoothstep(.55,.9,ax)*smoothstep(.2,.5,ay); }
 else if(tp>2.5&&tp<3.5){ float w=fwidth(vF.x)+.05,f=abs(fract(vF.x+.12*sin(vF.y*2.))-.5); float m=1.-smoothstep(.5,1.6,w*3.); c*=1.-.24*m*(1.-smoothstep(.08,.08+w,f))*(1.-smoothstep(.45,.85,vF.w)); }   /* surcos de la cuerna: se pierden hacia la punta pulida */
 diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 totalEmissiveRadiance+=diffuseColor.rgb*(.3*(1.-.35*smoothstep(.3,.8,diffuseColor.g))+vLu);`).replace('#include <opaque_fragment>', `{ float lz=dot(reflectedLight.directDiffuse,vec3(1.))/(dot(diffuseColor.rgb,vec3(1.))+.002); float k=smoothstep(.18,.5,lz);
  float lm=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=max(vec3(0.),mix(vec3(lm),outgoingLight,mix(1.18,1.03,k)))*mix(vec3(1.08,.98,1.12),vec3(1.05,1.0,.94),k);
  float up=clamp(normal.y*.5+.6,0.,1.),pl=step(tp,3.5); outgoingLight+=(diffuseColor.rgb*.8+.06)*vec3(1.05,.98,.88)*smoothstep(.6,.8,1.-nv)*up*mix(.1,.5,k)*pl; }
 ${FILO}
 #include <opaque_fragment>`); };
  M.customProgramCacheKey = () => 'ciervo-piel';
  const T = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); T.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uG: UG }); s.vertexShader = 'attribute vec3 aP;uniform float uT,uB,uE,uG;\n' + s.vertexShader.replace('#include <begin_vertex>', VX.replace('position', 'position+normal*uG')); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=diffuseColor.rgb*.2+vec3(.012,.006,.012);'); }; T.customProgramCacheKey = () => 'ciervo-tinta'; const UG = { value: .055 };
  const SK = new THREE.Skeleton(HU, INV), mal = [new THREE.SkinnedMesh(G, M), new THREE.SkinnedMesh(GT, T)]; for (const m of mal) { m.frustumCulled = false; g.add(m); m.bind(SK, new THREE.Matrix4()); } mal[0].castShadow = mal[0].receiveShadow = true;
  const s = ESCALA[tipo]; g.scale.setScalar(s); if (kid) { head.scale.setScalar(1.17); hb.scale.setScalar(1.08); }

  /* ---------- lo que deerPose no sabe: doblez repartido del cuello, párpados, boca, cola que ondea ---------- */
  const EJ = [1, -1].map(s => V(.5, 0, -.9 * s).normalize());   /* el párpado baja girando sobre el eje de su propio ojo, que mira de lado */
  const I = new THREE.Quaternion(), vi = { pest: 2, pk: 0, boca: 0, x: {} }, sm = (k, t, v, dt) => vi.x[k] = (vi.x[k] ?? t) + (t - (vi.x[k] ?? t)) * (1 - Math.exp(-v * dt));
  const vida = (a, dt) => { const E = a.extra || {}; U.uT.value += dt; vi.pest -= dt; if (vi.pest < 0) { vi.pk = .15; vi.pest = Math.random() < .2 ? .3 : 1.6 + Math.random() * 3.6; } vi.pk -= dt;
    if (E.neck) neck.rotation.x += sm('n', E.neck, 6, dt); else if (vi.x.n) neck.rotation.x += sm('n', 0, 5, dt); if (E.head) head.rotation.x += sm('h', E.head, 7, dt); else if (vi.x.h) head.rotation.x += sm('h', 0, 5, dt); if (E.ny) { neck.rotation.y += E.ny; } if (E.nr) { head.rotation.z = E.nr; } else head.rotation.z = 0;
    { const c = sm('l', vi.pk > 0 ? 1.5 : (E.lid || .03) * 1.5, 38, dt); lids.forEach((e, k) => e.quaternion.setFromAxisAngle(EJ[k], c)); }
    const mas = a.gz > .7 ? .1 + .1 * Math.sin((a.t + a.ph * 12) * 8.5) : 0; jaw.rotation.x = sm('j', E.boca ?? mas, 16, dt); U.uE.value = E.eriza || 0;
    tail2.rotation.x = sm('t', -.35 * tail.rotation.x + .06 * Math.sin(U.uT.value * 1.7), 7, dt); tail.rotation.z = sm('tz', (E.cola || 0) + .08 * Math.sin(U.uT.value * .9), 12, dt); if (E.oreja) ears.forEach((e, i) => e.rotation.y = E.oreja * (i ? -1 : 1)); else ears.forEach(e => e.rotation.y = 0);
    nb.quaternion.copy(I).slerp(neck.quaternion, .5); hb.quaternion.copy(I).slerp(head.quaternion, .5); hb.position.copy(head.position); };
  g.userData = { b, chest, hips, lung, neck, head, legs, tail, ears, vida };
  return { g, s, tri: IX.length / 3, U, mal, dispose() { G.dispose(); GT.dispose(); M.dispose(); T.dispose(); GR.dispose(); SK.dispose(); } };
}

/* ---------- vivo en el Taller: cada animación solo dice la intención; las patas y la columna las resuelve deerPose del juego ---------- */
export function vivo(THREE, g_, tipo) { const D = ciervo(THREE, tipo), s = D.s, R = new THREE.Group(); R.add(D.g); const cl = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, pu = (t, a, b, k = .2) => sst(a, a + k, t) * (1 - sst(b - k, b, t)), rnd = (a, b) => a + Math.random() * (b - a);
  const a = { kind: tipo, s, u: D.g.userData, m: D.g, x: 0, z: 0, yaw: 0, yr: 0, sp: 0, t: 0, ph: .1, gw: [1, 0, 0], gz: 0, al: 0, flee: 0, look: 0, lookT: 0, earC: 1, earK: 0, tf: 2, stomp: 0, suelo: () => 0, extra: {} }, AN = { k: 'viva', t: 0 }, vi = { mir: 1, l: 0, ojo: null, sub: null, g: 7, st: 0 };
  const pose = marcha(THREE), tq = Math.sqrt(4.85 / s), VEL = { anda: 14.5 * s * tq, trota: 43 * s * tq, corre: 100 * s * tq }; let zs = 0;
  /* franja de suelo que corre debajo: se ve que el pie apoyado no patina */
  const SU = { uZ: { value: 0 }, uA: { value: 0 } }, su = new THREE.Mesh(new THREE.PlaneGeometry(15, 62).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: SU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uZ,uA;varying vec3 p;void main(){float z=fract((p.z+uZ)/8.),l=smoothstep(.0,.03,z)*(1.-smoothstep(.09,.12,z)),b=smoothstep(7.4,6.8,abs(p.x));float f=smoothstep(31.,14.,abs(p.z));gl_FragColor=vec4(.2,.22,.24,l*b*f*uA*.3);}' })); su.scale.setScalar(s); su.position.y = .12; su.renderOrder = 1; su.raycast = () => {}; su.userData.suelo = 1; R.add(su);
  const r_ = { oye: null }, di = (e, d) => r_.oye && r_.oye(e, d), en = (q, dt, m, e, d) => { if (q >= m && q - dt < m) di(e, d); };
  const mira = (dt, amp = 1) => { vi.mir -= dt; if (vi.mir < 0) { vi.mir = rnd(1.2, 3.6); vi.l = vi.ojo !== null && Math.abs(vi.ojo) < 1.3 && Math.random() < .4 ? vi.ojo : rnd(-1, 1) * .9; } a.lookT = vi.l * amp; a.al = .5; a.alT = 0; };
  const HAZ = {
    quieto(t, dt) { mira(dt); a.extra.nr = .05 * Math.sin(t * .5); },
    viva(t, dt) { vi.g -= dt; if (vi.g < 0 && !vi.sub) { vi.sub = ['pasta', 'sacude', 'alerta', ...(tipo === 'buck' ? ['brama'] : [])][Math.random() * (tipo === 'buck' ? 4 : 3) | 0]; vi.st = 0; } if (vi.sub) { vi.st += dt; HAZ[vi.sub](vi.st, dt); if (vi.st > ({ pasta: 7, sacude: 2.4, alerta: 3, brama: 5 })[vi.sub]) { vi.sub = null; vi.g = rnd(5, 10); } } else HAZ.quieto(t, dt); },
    alerta(t, dt) { a.al = 1; a.alT = 0; a.lookT = vi.ojo !== null && Math.abs(vi.ojo) < 1.2 ? vi.ojo : .35 * Math.sin(t * .5); a.extra.neck = -.16; a.extra.lid = -.12; const q = t % 5; a.stomp = tipo !== 'fawn' && q > 2.4 && q < 3.1 ? 3.1 - q : 0; if (a.stomp) a.alT = 3; en(q, dt, 3.05, 'pisa', { f: 1.4 }); },
    anda() { a.v = VEL.anda; }, trota() { a.v = VEL.trota; }, corre() { a.v = VEL.corre; a.flee = 1; },
    salta(t, dt) { a.v = VEL.corre * .92; a.flee = 1; vi.sa = (vi.sa || 0) - dt; if (a.sp > VEL.corre * .8 && !a.sl && !a.salta && vi.sa < 0) { a.salta = tipo === 'fawn' ? 8 : 12; vi.sa = 3.1 / tq; } },
    paseo(t, dt) { const q = t % 21; if (q < 1.2) HAZ.quieto(t, dt); else if (q < 5) a.v = VEL.anda; else if (q < 9) a.v = VEL.trota; else if (q < 16) { a.v = VEL.corre; a.flee = 1; if (q > 12 && q - dt <= 12) a.salta = tipo === 'fawn' ? 8 : 12; } else if (q < 18) a.v = VEL.anda; else { a.al = 1; a.alT = 0; } },
    pasta(t) { a.gzT = pu(t % 8, .1, 6.6, .9); },
    brama(t, dt) { const q = t % 5.4, k = pu(q, .5, 3.9, .7), v = pu(q, 1, 3.6, .25); a.al = .5; a.alT = 0; a.lookT = 0; a.extra = { neck: .42 * k, head: -.78 * k + .03 * v * Math.sin(t * 38), boca: .62 * v, lid: .55 * v, oreja: .5 * k, eriza: .5 * v }; en(q, dt, 1.05, 'brama'); },
    sacude(t) { const q = t % 2.6, k = pu(q, .3, 1.7, .25); a.extra = { ny: .3 * k * Math.sin(q * 27), nr: .34 * k * Math.sin(q * 27 - .9), eriza: .8 * k, lid: k, cola: .7 * k * Math.sin(q * 27 - 2), neck: .15 * k }; },
    reto(t, dt) { const q = t % 6, k = pu(q, .3, 5, .8), b = pu(q, 2, 4.2, .4); a.al = 1; a.alT = 0; a.lookT = 0; a.extra = { neck: -.3 * k + .75 * b, head: .1 * k + .72 * b, eriza: .6 * k, nr: .16 * b * Math.sin(q * 5), lid: .2 * k, boca: 0 }; a.stomp = b > .5 && q < 3.2 ? .5 : 0; if (a.stomp) a.alT = 3; } };
  const sitio = new THREE.Vector3();   /* la marcha pisa en coordenadas del mundo: se posa en el origen y luego se vuelve a su sitio */
  const paso = dt => { dt = Math.min(.05, dt); if (dt > 0) { AN.t += dt; a.t += dt; a.v = 0; a.gzT = 0; a.al = 0; a.flee = 0; a.lookT = 0; a.stomp = 0; a.extra = {}; HAZ[AN.k](AN.t, dt); { const d = a.sl ? Math.max(0, a.v - a.sp) : a.v - a.sp /* en pleno salto no se frena */, m = (d > 0 ? 48 : 62) * s * tq * dt; a.sp += cl(d * (1 - Math.exp(-dt * 3.2)), -m, m); if (a.v === 0 && a.sp < .3 * s) a.sp = 0; } a.gz += (a.gzT - a.gz) * (1 - Math.exp(-dt * 3)); a.z += a.sp * dt; const an = a.ft && a.ft.map(f => f.sw); sitio.copy(R.position); R.position.set(0, 0, 0); R.updateMatrixWorld(); pose(a, dt); R.position.copy(sitio); zs += a.sp / s * dt; SU.uZ.value = zs % 8; SU.uA.value = sst(1, 6, a.sp / s); if (an) a.ft.forEach((f, i) => { if (an[i] && !f.sw) di('pisa', { f: .6 + a.sp / (s * 30), i }); }); D.g.position.z -= a.z; r_.avance = a.sp * dt; } };
  const anima = k => { if (HAZ[k]) { a.salta = 0; AN.k = k; AN.t = 0; vi.sub = null; vi.g = rnd(5, 8); } };
  const T3 = new THREE.Vector3(), atiende = p => { if (!p) { vi.ojo = null; return; } T3.copy(p); R.worldToLocal(T3); vi.ojo = Math.atan2(T3.x, T3.z - 8 * s); };
  for (let i = 0; i < 30; i++) paso(1 / 60);
  return Object.assign(r_, { marco: { buck: { ty: 76, dist: 470, ancho: { ty: 100, dist: 620 }, junto: { x: 82, z: 0, ty: 76, dist: 500 } }, doe: { ty: 54, dist: 360, ancho: { ty: 76, dist: 480 }, junto: { x: 66, z: 0, ty: 54, dist: 390 } }, fawn: { ty: 34, dist: 230, ancho: { ty: 45, dist: 300 }, junto: { x: 48, z: 0, ty: 36, dist: 290 } } }[tipo], g: R, paso, anima, atiende, cual: () => AN.k, tri: D.tri, a, D, dispose() { D.dispose(); su.geometry.dispose(); su.material.dispose(); } }); }
