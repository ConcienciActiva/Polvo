// ============================================================
//  TALLER — núcleo compartido
//  Aplica a los modelos lo hecho en el Taller: esculpir (inflar/hundir/suavizar), pintar manchas,
//  color de cada pieza, contorno (sí/no y grosor) y piezas movidas, giradas o estiradas.
//  Lo usan el Taller (?taller) y el juego (si "Usar en el juego" está activado).
//
//  Cómo funciona sin romper las animaciones:
//   - las piezas que el juego rehace en cada fotograma (brazos, piernas, correas, cuerpo) se esculpen
//     después de que el juego las coloca: cada vértice se empuja por su normal lo que diga su "relieve";
//   - mover/girar/estirar se aplica justo antes de dibujar y se quita al empezar el fotograma siguiente,
//     así la animación del juego nunca ve el cambio y no se acumula;
//   - la pintura es un color por vértice con su cantidad (0 = color de la pieza, 1 = pintado).
// ============================================================
const g = window.__game, THREE = g.THREE;
export const KEY = 'polvo-taller';

/* lista estable de piezas de un modelo (sin los contornos, que van con su pieza) */
export const isHull = o => o.isMesh && o.material && !Array.isArray(o.material) && o.material.side === THREE.BackSide;
export function objList(root) { const L = []; root.traverse(o => { if (o === root || isHull(o) || o.userData.tlOv || isAdd(o) || (o.parent && isAdd(o.parent))) return; L.push(o); }); return L; }
export const isAdd = o => !!(o && o.userData.tlAdd);
/* formas nuevas hechas en el Taller (no son del modelo original: van aparte en lo guardado) */
export function addList(root) { const L = []; root.traverse(o => { if (isAdd(o)) L.push(o); }); return L; }
export const hullsOf = o => o.children.filter(isHull);

/* ---------- materiales propios (una copia por pieza tocada, conservando sus trucos de sombreado) ---------- */
function cloneMat(m) { const c = m.clone(); if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) c.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; return c; }
export function ownMat(o) { const u = o.userData; if (!u.tlMat) { u.tlM0 = o.material; o.material = cloneMat(o.material); u.tlMat = 1; u.tlC0 = o.material.color ? o.material.color.getHex() : 0; } return o.material; }

/* pintura: atributo pc (rgb + cantidad) mezclado con el color de la pieza, también en el brillo propio del estilo dibujado */
function paintMat(o) { const m = ownMat(o); if (m.userData.tlPaint) return m; m.userData.tlPaint = 1; const ob = m.onBeforeCompile, kp = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, k0 = kp ? '' : m.customProgramCacheKey(), aem = (g.AEM ?? .3).toFixed(3);
  m.onBeforeCompile = (sh, r) => { if (ob) ob.call(m, sh, r);
    sh.vertexShader = 'attribute vec4 pc;varying vec4 vPc;\n' + sh.vertexShader.replace('void main() {', 'void main() {\nvPc=pc;');
    sh.fragmentShader = 'varying vec4 vPc;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vPc.rgb,vPc.a);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vPc.rgb*' + aem + ',vPc.a);'); };
  m.customProgramCacheKey = () => (kp ? kp.call(m) : k0) + '|tlpaint';   /* viva: si cambia la textura de la piel, cambia el programa */ m.needsUpdate = true; return m; }

/* contorno con grosor propio: se suma un empuje por la normal al casco de esa pieza */
function hullMatOwn(h) { const u = h.userData; if (u.tlLX) return u.tlLX; const m = cloneMat(h.material), ob = m.onBeforeCompile, k0 = m.customProgramCacheKey(), U = { value: 0 };
  m.onBeforeCompile = (sh, r) => { if (ob) ob.call(m, sh, r); sh.uniforms.uLX = U; let v = sh.vertexShader; const re = /vec3 transformed=[^;]*;/;
    v = re.test(v) ? v.replace(re, s => s + 'transformed+=normal*uLX;') : v.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*uLX;'); sh.vertexShader = 'uniform float uLX;\n' + v; };
  m.customProgramCacheKey = () => k0 + '|tllx'; u.tlH0 = h.material; h.material = m; u.tlLX = U; return U; }

/* ---------- estado de cada geometría: relieve (sd) y pintura (pc) ---------- */
export function geoState(G) { return G.userData.tls || (G.userData.tls = { sd: null, v: -1, dirty: 1 }); }
const SG = new Set(), XF = new Set();
export function ensureSd(G) { const S = geoState(G); if (!S.sd) S.sd = new Float32Array(G.attributes.position.count); SG.add(G); return S.sd; }
/* desplazamiento de lado (herramientas Mover, Estirar y Cambiar tamaño): dos números por vértice en sus propios ejes, sacados de la malla
   (el eje T apunta a un vértice vecino fijo, el B es el otro). Así lo estirado acompaña a la pieza cuando el brazo se dobla o la cabeza gira */
export function ensureTd(G) { const S = geoState(G); ensureSd(G); if (!S.td) S.td = new Float32Array(G.attributes.position.count * 2); return S.td; }
export function clearSculpt(G) { const S = G.userData.tls; if (!S) return; if (S.sd) S.sd.fill(0); if (S.td) S.td.fill(0); markDirty(G); }
function vecinos(G) { const S = geoState(G); if (S.nb) return S.nb; const n = G.attributes.position.count, nb = new Int32Array(n).fill(-1), ix = G.index ? G.index.array : null, m = ix ? ix.length : n;
  for (let t = 0; t + 2 < m; t += 3) for (let k = 0; k < 3; k++) { const a = ix ? ix[t + k] : t + k; for (let q = 1; q < 3; q++) { const b = ix ? ix[t + (k + q) % 3] : t + (k + q) % 3; if (b !== a && (nb[a] < 0 || b < nb[a])) nb[a] = b; } }
  return S.nb = nb; }
/* ejes T y B del vértice i (a partir de la forma sin esculpir O y su normal N) */
export function frame(O, N, nb, i, o) { const k = i * 3, nx = N[k], ny = N[k + 1], nz = N[k + 2], j = nb[i] * 3; let x = 0, y = 0, z = 0;
  if (j >= 0) { x = O[j] - O[k]; y = O[j + 1] - O[k + 1]; z = O[j + 2] - O[k + 2]; } let d = x * nx + y * ny + z * nz; x -= nx * d; y -= ny * d; z -= nz * d; let l = Math.hypot(x, y, z);
  if (l < 1e-5) { if (Math.abs(ny) < .9) { x = -ny * nx; y = 1 - ny * ny; z = -ny * nz; } else { x = 1 - nx * nx; y = -nx * ny; z = -nx * nz; } l = Math.hypot(x, y, z) || 1; }
  x /= l; y /= l; z /= l; o[0] = x; o[1] = y; o[2] = z; o[3] = ny * z - nz * y; o[4] = nz * x - nx * z; o[5] = nx * y - ny * x; return o; }
const _f6 = new Float64Array(6), lim = v => Math.max(-32, Math.min(32, v));
/* suma un movimiento (en el espacio de la pieza) al vértice i, partiendo de lo que tenía en sd0/td0 */
export function pushVert(G, i, x, y, z, sd0, td0) { const S = G.userData.tls, N = S.n, k = i * 3, f = frame(S.o, N, vecinos(G), i, _f6);
  S.sd[i] = lim(sd0[i] + x * N[k] + y * N[k + 1] + z * N[k + 2]); S.td[i * 2] = lim(td0[i * 2] + x * f[0] + y * f[1] + z * f[2]); S.td[i * 2 + 1] = lim(td0[i * 2 + 1] + x * f[3] + y * f[4] + z * f[5]); }
export const ejes = (G, i) => frame(G.userData.tls.o, G.userData.tls.n, vecinos(G), i, _f6);
export function ensurePc(G, meshes) { let a = G.attributes.pc; if (!a) { a = new THREE.BufferAttribute(new Float32Array(G.attributes.position.count * 4), 4); G.setAttribute('pc', a); } for (const m of meshes) paintMat(m); return a; }
export function markDirty(G) { const S = geoState(G); S.dirty = 1; S.rev = (S.rev || 0) + 1; }

/* ---------- piezas pegadas encima de otra (ojos, raya, tapa, puntera, costuras): siguen el relieve de su base ----------
   cada vértice de la pieza pegada toma el relieve del vértice más cercano de la base; así al inflar la cara los ojos salen con ella */
const FW = new Set();
/* punto más cercano de un triángulo (a,b,c) a p: devuelve los pesos de cada esquina */
function triW(px, py, pz, A, ia, ib, ic, out) { const ax = A[ia * 3], ay = A[ia * 3 + 1], az = A[ia * 3 + 2], abx = A[ib * 3] - ax, aby = A[ib * 3 + 1] - ay, abz = A[ib * 3 + 2] - az, acx = A[ic * 3] - ax, acy = A[ic * 3 + 1] - ay, acz = A[ic * 3 + 2] - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let u, v, w;
  if (d1 <= 0 && d2 <= 0) { u = 1; v = 0; w = 0; } else { const bpx = px - A[ib * 3], bpy = py - A[ib * 3 + 1], bpz = pz - A[ib * 3 + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { u = 0; v = 1; w = 0; } else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); u = 1 - t; v = t; w = 0; } else {
      const cpx = px - A[ic * 3], cpy = py - A[ic * 3 + 1], cpz = pz - A[ic * 3 + 2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
      if (d6 >= 0 && d5 <= d6) { u = 0; v = 0; w = 1; } else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); u = 1 - t; v = 0; w = t; } else { const va = d3 * d6 - d5 * d4;
        if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); u = 0; v = 1 - t; w = t; } else { const dn = 1 / (va + vb + vc); v = vb * dn; w = vc * dn; u = 1 - v - w; } } } } } }
  const qx = ax + abx * v + acx * w, qy = ay + aby * v + acy * w, qz = az + abz * v + acz * w; out[0] = u; out[1] = v; out[2] = w; return (qx - px) ** 2 + (qy - py) ** 2 + (qz - pz) ** 2; }
export function autoFollow(list, thr = 2.4) { const W = o => { o.updateMatrixWorld(true); const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } return a; };
  const meshes = list.filter(o => o.isMesh && o.geometry && o.geometry.attributes.position), bases = meshes.filter(o => hullsOf(o).length), cands = meshes.filter(o => !hullsOf(o).length), seen = new Set();
  /* la distancia se mide en unidades del modelo (no del mundo) */
  const sc = (list[0] && list[0].parent ? list[0].parent.matrixWorld.getMaxScaleOnAxis() : 1) || 1, T = thr * sc, C = 4 * sc, cell = (x, y, z) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`;
  /* triángulos de cada base, repartidos en celdas (cada uno en todas las celdas que toca su caja) */
  const BW = bases.map(b => { const a = W(b), G = b.geometry, ix = G.index ? G.index.array : null, nt = (ix ? ix.length : a.length / 3) / 3, tri = new Int32Array(nt * 3), H = new Map();
    for (let t = 0; t < nt; t++) { for (let k = 0; k < 3; k++) tri[t * 3 + k] = ix ? ix[t * 3 + k] : t * 3 + k; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let k = 0; k < 3; k++) { const j = tri[t * 3 + k]; x0 = Math.min(x0, a[j * 3]); x1 = Math.max(x1, a[j * 3]); y0 = Math.min(y0, a[j * 3 + 1]); y1 = Math.max(y1, a[j * 3 + 1]); z0 = Math.min(z0, a[j * 3 + 2]); z1 = Math.max(z1, a[j * 3 + 2]); }
      for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) for (let cy = Math.floor(y0 / C); cy <= Math.floor(y1 / C); cy++) for (let cz = Math.floor(z0 / C); cz <= Math.floor(z1 / C); cz++) { const k = `${cx},${cy},${cz}`; let l = H.get(k); if (!l) H.set(k, l = []); l.push(t); } }
    return { b, a, tri, H }; });
  const bw = [0, 0, 0];
  for (const c of cands) { const G = c.geometry; if (seen.has(G) || G.userData.tlNoFollow) continue; G.computeBoundingBox(); if (G.boundingBox.isEmpty() || G.boundingBox.getSize(new THREE.Vector3()).length() < 1e-3) continue; /* aún sin forma (líneas que solo salen al parpadear) */ seen.add(G); const a = W(c), n = a.length / 3; let best = null;
    for (const B of BW) { if (B.b.geometry === G) continue; const map = new Int32Array(n * 3), wt = new Float32Array(n * 3); let ok = true, worst = 0;
      for (let i = 0; i < n; i++) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C); let bd = T * T, bt = -1, bu = 0, bv = 0, bwv = 0;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = B.H.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!l) continue;
          for (const t of l) { const d = triW(x, y, z, B.a, B.tri[t * 3], B.tri[t * 3 + 1], B.tri[t * 3 + 2], bw); if (d < bd) { bd = d; bt = t; bu = bw[0]; bv = bw[1]; bwv = bw[2]; } } }
        if (bt < 0) { ok = false; break; } if (bd > worst) worst = bd; map[i * 3] = B.tri[bt * 3]; map[i * 3 + 1] = B.tri[bt * 3 + 1]; map[i * 3 + 2] = B.tri[bt * 3 + 2]; wt[i * 3] = bu; wt[i * 3 + 1] = bv; wt[i * 3 + 2] = bwv; }
      if (ok && (!best || worst < best.worst)) best = { G: B.b.geometry, bm: B.b, map, wt, worst }; }
    if (best) { const S = geoState(G); S.fw = { src: best.G, sm: best.bm, mesh: c, map: best.map, wt: best.wt }; S.fdv = new Float32Array(n * 3); FW.add(G); SG.add(G); } }
  return FW.size; }
const _m3 = new THREE.Matrix4(), _v = new THREE.Vector3();
/* cada punto pegado se mueve igual que la piel de debajo (mismo empuje y misma dirección), también cuando la cabeza gira */
function followStep() { for (const G of FW) { const S = G.userData.tls, F = S.fw, Sr = F.src.userData.tls, sd = Sr && Sr.sd, fdv = S.fdv;
  if (!sd || !Sr.n || !Sr.any) { if (S.fon) { fdv.fill(0); S.fon = 0; S.dirty = 1; } continue; }
  F.mesh.updateMatrixWorld(true); F.sm.updateMatrixWorld(true); _m3.copy(F.mesh.matrixWorld).invert().multiply(F.sm.matrixWorld); const e = _m3.elements, O = Sr.o, P = F.src.attributes.position.array;
  for (let i = 0, n = fdv.length / 3; i < n; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const j = F.map[i * 3 + k], w = F.wt[i * 3 + k]; if (!w) continue; x += (P[j * 3] - O[j * 3]) * w; y += (P[j * 3 + 1] - O[j * 3 + 1]) * w; z += (P[j * 3 + 2] - O[j * 3 + 2]) * w; }
    fdv[i * 3] = e[0] * x + e[4] * y + e[8] * z; fdv[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z; fdv[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z; }
  S.fon = 1; S.dirty = 1; } }

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function bake(G) { const S = G.userData.tls, pa = G.attributes.position; if (!S || (!S.sd && !S.fdv)) return;
  if (pa.version !== S.v) { const n = pa.array.length; if (!S.o || S.o.length !== n) { S.o = new Float32Array(n); S.n = new Float32Array(n); }
    S.o.set(pa.array); if (!G.attributes.normal) G.computeVertexNormals(); S.n.set(G.attributes.normal.array); S.dirty = 1; }
  if (!S.dirty) return; const P = pa.array, O = S.o, N = S.n, cnt = pa.count, sd = S.sd || new Float32Array(cnt), fv = S.fon ? S.fdv : null, td = S.td, nb = td ? vecinos(G) : null; let any = false;
  for (let i = 0; i < cnt; i++) { const d = sd[i], k = i * 3; if (d) any = true; P[k] = O[k] + N[k] * d; P[k + 1] = O[k + 1] + N[k + 1] * d; P[k + 2] = O[k + 2] + N[k + 2] * d;
    if (td) { const a = td[i * 2], b = td[i * 2 + 1]; if (a || b) { any = true; const f = frame(O, N, nb, i, _f6); P[k] += f[0] * a + f[3] * b; P[k + 1] += f[1] * a + f[4] * b; P[k + 2] += f[2] * a + f[5] * b; } }
    if (fv) { P[k] += fv[k]; P[k + 1] += fv[k + 1]; P[k + 2] += fv[k + 2]; } }
  S.any = any; if (fv) { /* una pieza pegada solo se traslada: conserva su luz */ pa.needsUpdate = true; G.attributes.normal.array.set(N); G.attributes.normal.needsUpdate = true; G.computeBoundingSphere(); S.v = pa.version; S.dirty = 0; return; }
  pa.needsUpdate = true; const na = G.attributes.normal;
  if (any) { G.computeVertexNormals(); const nn = G.attributes.normal.array;
    /* solo donde hay relieve cambia la luz: el resto conserva sus normales afinadas a mano (el borde de abajo del cuerpo, las correas) */
    for (let i = 0, c = sd.length; i < c; i++) { const w = ss(0, .05, Math.abs(sd[i]) + (td ? Math.abs(td[i * 2]) + Math.abs(td[i * 2 + 1]) : 0)), k = i * 3; let x = N[k] + (nn[k] - N[k]) * w, y = N[k + 1] + (nn[k + 1] - N[k + 1]) * w, z = N[k + 2] + (nn[k + 2] - N[k + 2]) * w; const l = Math.hypot(x, y, z) || 1; nn[k] = x / l; nn[k + 1] = y / l; nn[k + 2] = z / l; }
  } else { na.array.set(N); }
  G.attributes.normal.needsUpdate = true; G.computeBoundingSphere(); S.v = pa.version; S.dirty = 0; }

/* ---------- mover, girar, estirar alrededor del centro de la pieza ---------- */
const _M = new THREE.Matrix4();
export function setXf(o, T) { const u = o.userData; if (!T || (!T.p && !T.r && !T.s)) { u.tlX = null; XF.delete(o); return; }
  const c = new THREE.Vector3().fromArray(T.piv || [0, 0, 0]), p = new THREE.Vector3().fromArray(T.p || [0, 0, 0]), r = T.r || [0, 0, 0], s = new THREE.Vector3().fromArray(T.s || [1, 1, 1]);
  const D = new THREE.Matrix4().makeTranslation(c.x + p.x, c.y + p.y, c.z + p.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0], r[1], r[2]))).multiply(new THREE.Matrix4().makeScale(s.x, s.y, s.z)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  const was = u.tlX; u.tlX = { D, Di: D.clone().invert(), on: was ? was.on : false }; XF.add(o); }
function xfApply(o, M) { o.matrix.compose(o.position, o.quaternion, o.scale).multiply(M); o.matrix.decompose(o.position, o.quaternion, o.scale); }
/* los ojos se apoyan en la piel esculpida (en reposo, sin el giro de la cabeza): se recolocan solo cuando el relieve cambia */
let ojRev = 0, ojG = null;
function ojos() { const A = g.AL, G = A && A.body && A.body.geometry, S = G && G.userData.tls; if (!S || !S.sd || !A.eyes || !A.eyes[0].pegar || (S.rev || 0) === ojRev) return; ojRev = S.rev || 0;
  const O = A.base, N = A.baseN, P = O.slice(), nb = S.td ? vecinos(G) : null; let any = false;
  for (let i = 0; i < S.sd.length; i++) { const k = i * 3, d = S.sd[i]; if (d) { any = true; P[k] += N[k] * d; P[k + 1] += N[k + 1] * d; P[k + 2] += N[k + 2] * d; }
    if (nb) { const a = S.td[i * 2], b = S.td[i * 2 + 1]; if (a || b) { any = true; const f = frame(O, N, nb, i, _f6); P[k] += f[0] * a + f[3] * b; P[k + 1] += f[1] * a + f[4] * b; P[k + 2] += f[2] * a + f[5] * b; } } }
  let NR = N; if (any) { if (!ojG) { ojG = new THREE.BufferGeometry(); ojG.setIndex(G.index); } ojG.setAttribute('position', new THREE.BufferAttribute(P, 3)); ojG.deleteAttribute('normal'); ojG.computeVertexNormals(); NR = ojG.attributes.normal.array; }
  for (const e of A.eyes) e.pegar(P, NR); }
export function pre() { for (const o of XF) { const X = o.userData.tlX; if (X && X.on) { xfApply(o, X.Di); X.on = false; } } }
export function post() { for (const o of XF) { const X = o.userData.tlX; if (X && !X.on) { xfApply(o, X.D); X.on = true; } } for (const G of SG) if (!FW.has(G)) bake(G); followStep(); for (const G of FW) bake(G); ojos(); }
/* quita el cambio ya aplicado antes de cambiarlo (si no, el nuevo se sumaría al viejo) */
export function xfOff(o) { const X = o.userData.tlX; if (X && X.on) { xfApply(o, X.Di); X.on = false; } }
export function installHooks() { window.__tpre = pre; window.__tpost = post; }

/* ---------- color, contorno ---------- */
export function setColor(o, hex) { if (!o.isMesh) return; const m = ownMat(o); if (hex == null) hex = o.userData.tlC0; m.color.setHex(hex); if (m.emissive) m.emissive.setHex(hex).multiplyScalar(g.AEM ?? .3); }
export function setHull(o, vis, lw) { for (const h of hullsOf(o)) { h.visible = vis !== false; if (lw != null && (lw || h.userData.tlLX)) hullMatOwn(h).value = lw; } }

/* ---------- guardar y cargar (texto compacto) ---------- */
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function geoMeshes(list) { const M = new Map(); list.forEach((o, i) => { if (!o.isMesh || !o.geometry) return; const G = o.geometry; if (!M.has(G)) M.set(G, { i, meshes: [] }); M.get(G).meshes.push(o); }); return M; }
function geoEnc(G) { const S = G.userData.tls, e = {}, cnt = G.attributes.position.count;
  if (S && S.sd && S.sd.some(v => v)) { const q = new Int16Array(cnt); for (let k = 0; k < cnt; k++) q[k] = Math.max(-32767, Math.min(32767, Math.round(S.sd[k] * 1000))); e.sd = b64(new Uint8Array(q.buffer)); }
  if (S && S.td && S.td.some(v => v)) { const q = Int16Array.from(S.td, v => Math.round(v * 1000)); if (q.some(v => v)) e.td = b64(new Uint8Array(q.buffer)); }
  const pc = G.attributes.pc; if (pc && pc.array.some((v, k) => k % 4 === 3 && v > 0)) { const q = new Uint8Array(cnt * 4); for (let k = 0; k < q.length; k++) q[k] = Math.round(Math.max(0, Math.min(1, pc.array[k])) * 255); e.pc = b64(q); }
  if ((e.sd || e.td) && G.userData.tlDefs) e.b = G.userData.tlDefs.length;   /* cuántas formas de Jancel llevaba ya la cabeza del modelo */
  if (e.sd || e.td || e.pc) e.n = cnt; return e; }
/* la cabeza de Jancel ya es la del modelo: si lo guardado con una versión anterior la llevaba puesta encima, se descuenta (si no, saldría dos veces) */
function sinBase(sd, df) { let con = 0, sin = 0, mx = 0; for (let k = 0; k < sd.length; k++) { if (!df[k]) continue; con += Math.abs(sd[k]); sin += Math.abs(sd[k] - df[k]); }
  if (sin > con * .5) return; for (let k = 0; k < sd.length; k++) { sd[k] -= df[k]; mx = Math.max(mx, Math.abs(sd[k])); } if (mx < .25) sd.fill(0); }
/* lo mismo cuando la forma guardada también movía la piel de lado */
function sinBaseV(G, D, sd, td) { const { O, N, d } = D, nb = vecinos(G), n = sd.length, a = new Float32Array(n), b = new Float32Array(n * 2); let con = 0, sin = 0, mx = 0;
  for (let i = 0; i < n; i++) { const k = i * 3, x = d[k], y = d[k + 1], z = d[k + 2]; if (!x && !y && !z) continue; const f = frame(O, N, nb, i, _f6); a[i] = x * N[k] + y * N[k + 1] + z * N[k + 2]; b[i * 2] = x * f[0] + y * f[1] + z * f[2]; b[i * 2 + 1] = x * f[3] + y * f[4] + z * f[5];
    con += Math.abs(sd[i]) + Math.abs(td[i * 2]) + Math.abs(td[i * 2 + 1]); sin += Math.abs(sd[i] - a[i]) + Math.abs(td[i * 2] - b[i * 2]) + Math.abs(td[i * 2 + 1] - b[i * 2 + 1]); }
  if (sin > con * .5) return; for (let i = 0; i < n; i++) { sd[i] -= a[i]; td[i * 2] -= b[i * 2]; td[i * 2 + 1] -= b[i * 2 + 1]; mx = Math.max(mx, Math.abs(sd[i]), Math.abs(td[i * 2]), Math.abs(td[i * 2 + 1])); } if (mx < .6) { sd.fill(0); td.fill(0); } }
function geoDec(G, e, meshes) { if (!e || G.attributes.position.count !== e.n) return;
  if (e.sd) { const q = new Int16Array(unb64(e.sd).buffer), sd = ensureSd(G); for (let k = 0; k < sd.length; k++) sd[k] = q[k] / 1000; { const D = G.userData.tlDefs, df = D && D[e.b || 0]; if (df && !df.O) sinBase(sd, df); } markDirty(G); }
  if (e.td) { const q = new Int16Array(unb64(e.td).buffer), td = ensureTd(G); for (let k = 0; k < td.length; k++) td[k] = q[k] / 1000; { const D = G.userData.tlDefs, df = D && D[e.b || 0]; if (df && df.O && e.sd) sinBaseV(G, df, ensureSd(G), td); } markDirty(G); }
  if (e.pc) { const q = unb64(e.pc), a = ensurePc(G, meshes); for (let k = 0; k < a.array.length; k++) a.array[k] = q[k] / 255; a.needsUpdate = true; } }
export function serialize(list, root) { const out = { n: list.length, o: {}, g: {} };
  list.forEach((o, i) => { const E = o.userData.tlE; if (E && Object.keys(E).length) out.o[i] = E; });
  for (const [G, { i }] of geoMeshes(list)) { const e = geoEnc(G); if (e.n) out.g[i] = e; }
  if (root) { const A = addList(root); if (A.length) out.a = A.map(m => { const sp = m.userData.tlAdd, E = m.userData.tlE, e = geoEnc(m.geometry);
    return Object.assign({ id: sp.id, t: sp.t, r: sp.r, c: sp.c, p: sp.p, q: sp.q, par: m.parent === root ? -1 : list.indexOf(m.parent), pa: isAdd(m.parent) ? m.parent.userData.tlAdd.id : undefined }, E && Object.keys(E).length ? { e: E } : {}, e.n ? { g: e } : {}); }); }
  return out; }
/* aplica una entrada de pieza (tlE) a su objeto */
export function applyE(o, E) { o.userData.tlE = E || {}; E = o.userData.tlE;
  if (o.isMesh) { if (E.c != null) setColor(o, E.c); else if (o.userData.tlMat) setColor(o, null); setHull(o, E.h, E.lw ?? 0); }
  xfOff(o); setXf(o, E.p || E.r || E.s ? E : null); }
export function load(list, D, root) { if (!D) return 0; if (D.n !== list.length) { console.warn('[taller] el modelo cambió desde que se guardó: no se aplican los cambios', D.n, list.length); return -1; }
  for (const [i, E] of Object.entries(D.o || {})) { const o = list[+i]; if (o) applyE(o, E); }
  const GM = geoMeshes(list);
  for (const [i, e] of Object.entries(D.g || {})) { const o = list[+i]; if (!o || !o.geometry) continue; geoDec(o.geometry, e, GM.get(o.geometry)?.meshes || [o]); }
  if (root && D.a) { const byId = new Map();
    for (const sp of D.a) { const par = sp.pa != null ? byId.get(sp.pa) : sp.par === -1 ? root : list[sp.par]; if (!par) continue; const m = makeShape(sp, par); byId.set(sp.id, m); if (sp.e) applyE(m, sp.e); if (sp.g) geoDec(m.geometry, sp.g, [m]); } }
  return 1; }

/* ---------- formas nuevas: bola, caja, cilindro, cono, cápsula (redondeadas, con contorno y listas para esculpir) ---------- */
export const SHAPES = { bola: 'Bola', caja: 'Caja', cilindro: 'Cilindro', cono: 'Cono', capsula: 'Cápsula' };
/* junta los vértices repetidos (costuras): al esculpir no se abre la forma y la luz es suave */
function mergeV(g) { const p = g.attributes.position, ix = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i), H = new Map(), remap = new Int32Array(p.count), pos = [];
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; let j = H.get(k); if (j == null) { j = pos.length / 3; H.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } remap[i] = j; }
  const idx = []; for (let t = 0; t < ix.length; t += 3) { const a = remap[ix[t]], b = remap[ix[t + 1]], c = remap[ix[t + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals(); m.computeBoundingSphere(); g.dispose(); return m; }
export function shapeGeo(t, r, seg) { const sgn = (v, e) => Math.sign(v) * Math.abs(v) ** e; let g;
  if (t === 'capsula') g = new THREE.CapsuleGeometry(.55, 1, 12, 32);
  else { g = new THREE.SphereGeometry(1, seg ? seg[0] : 40, seg ? seg[1] : 28); const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      if (t === 'caja') { x = sgn(x, .32); y = sgn(y, .32); z = sgn(z, .32); }
      else if (t === 'cilindro' || t === 'cono') { const rr = Math.hypot(x, z), e = .3, k = rr > 1e-6 ? rr ** e / rr : 0, Y = sgn(y, e); x *= k; z *= k; y = Y; if (t === 'cono') { const w = .08 + .92 * (1 - Y) / 2; x *= w; z *= w; } }
      q.setXYZ(i, x, y, z); } }
  g.scale(r, r, r); return mergeV(g); }
let SHID = 0;
/* crea la forma colgada de su pieza: se mueve con ella (cabeza, mochila, zapatilla…) */
export function makeShape(sp, parent) { const A = g.AL, ref = A.knob, base = ref.userData.tlM0 || ref.material, H0 = hullsOf(ref)[0], hm = H0 ? (H0.userData.tlH0 || H0.material) : null;
  const G = shapeGeo(sp.t, sp.r, sp.seg), mat = cloneMat(base); mat.color.setHex(sp.c); if (mat.emissive) mat.emissive.setHex(sp.c).multiplyScalar(g.AEM ?? .3);
  const m = new THREE.Mesh(G, mat); m.layers.set(g.L_ALIEN); m.renderOrder = ref.renderOrder; m.castShadow = m.receiveShadow = true;
  m.position.fromArray(sp.p); m.quaternion.fromArray(sp.q); m.userData.tlAdd = { id: sp.id, t: sp.t, r: sp.r, c: sp.c, p: sp.p, q: sp.q }; m.userData.tlMat = 1; m.userData.tlC0 = sp.c;
  if (hm) { const h = new THREE.Mesh(G, hm); h.layers.set(g.L_ALIEN); h.renderOrder = H0.renderOrder; m.add(h); m.userData.hull = h; }
  SHID = Math.max(SHID, sp.id); parent.add(m); return m; }
export const nextShapeId = () => ++SHID;
export function removeShape(m) { for (const c of [...m.children]) if (isAdd(c)) removeShape(c); xfOff(m); XF.delete(m); SG.delete(m.geometry); m.parent && m.parent.remove(m); m.geometry.dispose(); }

/* modelos que se pueden editar: por ahora el alien (el ciervo y lo demás se suman aquí) */
export const MODELS = { alien: { name: 'Alien', root: () => g.AL.root } };
export function applyAll(D) { installHooks(); for (const [k, M] of Object.entries(MODELS)) { const d = D.m && D.m[k]; if (!d) continue; const R = M.root(), L = objList(R); if (Object.values(d.g || {}).some(e => e.sd)) autoFollow(L); load(L, d, R); } }
