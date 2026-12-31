// ============================================================
//  TALLER · 🐸 RANA — un diseño aparte, para esculpir y pintar como la 🔵 Esfera (notas de Jancel fyr8mkyn y e8b3hdh4)
//   - CUERPO: la figura que Jancel esculpió en la esfera, con los puntos repartidos por igual (121 aros de la cola al morro; media rana, la otra mitad es su espejo).
//   - OJOS: donde pintó el amarillo. Funcionan como los del alien: aro, iris, pupila, párpados, parpadeo y saltitos de la mirada (medidas en proporción: K = radio / 6,9).
//     Se dibujan midiendo sobre la propia piel desde su centro, y se recolocan solos cuando se esculpe el cuerpo.
//   - PATAS: cuatro piezas sencillas; con simetría, la pareja se trabaja a la vez.
//  Tiene el mismo manejo que taller-esfera.js (encender, antes, despues, deshacer…), así el Taller usa las dos igual.
// ============================================================
import { CUERPO } from './rana-cuerpo.js';
export function crear({ THREE, g, CORE, A, toast, guardada }) {
  const KEY = 'polvo-taller-rana', C = g.C, LA = g.L_ALIEN, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a);
  const PIEL = 0x43212a, AMARILLO = 0xffe000, NARANJA = 0xf0922a, TINTA = 0x1c201c, FC = 400;
  const root = new THREE.Group(); root.visible = false; g.scene.add(root);
  let on = false, PZ = null, ojos = [], saveT = 0, BASE0 = null; const UNDO = [], REDO = [];
  const mat = c => { const b = g.AL.knob.userData.tlM0 || g.AL.knob.material, m = b.clone(); if (Object.prototype.hasOwnProperty.call(b, 'onBeforeCompile')) m.onBeforeCompile = b.onBeforeCompile; m.color.setHex(c); if (m.emissive) m.emissive.setHex(c).multiplyScalar(g.AEM ?? .3); return m; };
  const malla = (G, c, padre) => { const o = new THREE.Mesh(G, mat(c)); o.layers.set(LA); o.receiveShadow = true; o.frustumCulled = false; padre.add(o); return o; };
  /* 🎨 dibujo de la piel como en la foto de Jancel (nota hq982e7x): marrón oscuro con rayas amarillas y una mancha naranja en el muslo.
     Cada punto guarda a qué distancia está del centro de su raya (con signo) y media anchura; el borde se decide en cada píxel, así sale limpio aunque la malla sea gruesa,
     y como va con los puntos, sigue a la piel al esculpir. fa = amarillo, fb = naranja. La pintura del pincel va encima. */
  function rayas(m) { const c = h => { const q = new THREE.Color(h); return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`; }, ob = m.onBeforeCompile, k0 = m.customProgramCacheKey(), aem = (g.AEM ?? .3).toFixed(3);
    m.onBeforeCompile = (sh, re) => { ob && ob.call(m, sh, re); sh.vertexShader = 'attribute vec2 fa;attribute vec2 fb;varying vec2 vFa;varying vec2 vFb;\n' + sh.vertexShader.replace('void main() {', 'void main() {\nvFa=fa;vFb=fb;');
      sh.fragmentShader = 'varying vec2 vFa;varying vec2 vFb;\nfloat raya(vec2 f){float d=f.y-abs(f.x),w=max(fwidth(d),1e-4);return smoothstep(-.6*w,.6*w,d);}\n' + sh.fragmentShader.replace('#include <color_fragment>', `float rA=raya(vFa),rB=raya(vFb);diffuseColor.rgb=mix(mix(diffuseColor.rgb,${c(NARANJA)},rB),${c(AMARILLO)},rA);\n#include <color_fragment>`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance=mix(mix(totalEmissiveRadiance,${c(NARANJA)}*${aem},rB),${c(AMARILLO)}*${aem},rA);\n#include <emissivemap_fragment>`); };
    m.customProgramCacheKey = () => k0 + '|rayas'; }
  const ponRayas = (G, a, b) => { const n = G.attributes.position.count, z = () => { const q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { q[i * 2] = 9; q[i * 2 + 1] = -1; } return q; }; G.setAttribute('fa', new THREE.BufferAttribute(a || z(), 2)); G.setAttribute('fb', new THREE.BufferAttribute(b || z(), 2)); return G; };
  /* pieza que se esculpe: con contorno y su ficha, como las formas del Taller */
  function pieza(id, nombre, G) { const o = malla(G, PIEL, root); rayas(o.material); const H0 = CORE.hullsOf(g.AL.knob)[0], h = new THREE.Mesh(G, H0.userData.tlH0 || H0.material); h.layers.set(LA); h.frustumCulled = false; h.renderOrder = H0.renderOrder; o.add(h); o.castShadow = true;
    Object.assign(o.userData, { hull: h, tlAdd: { id, t: 'bola', r: 1, c: PIEL, p: [0, 0, 0], q: [0, 0, 0, 1] }, tlMat: 1, tlC0: PIEL, nombre }); CORE.ensureSd(G); CORE.markDirty(G); return o; }

  /* ---------- formas de partida ---------- */
  function cuerpoG() { const Q = new Int16Array(Uint8Array.from(atob(CUERPO), c => c.charCodeAt(0)).buffer), HJ = 40, N = 80, NR = Q.length / 3 / (HJ + 1), pos = [], ix = [];
    const pt = (r, j) => { const m = j > HJ, i = (r * (HJ + 1) + (m ? N - j : j)) * 3; return [(m ? -1 : 1) * Q[i] / 1000, Q[i + 1] / 1000, Q[i + 2] / 1000]; };
    pos.push(...pt(0, 0)); for (let r = 1; r < NR - 1; r++) for (let j = 0; j < N; j++) pos.push(...pt(r, j)); pos.push(...pt(NR - 1, 0));
    const fin = pos.length / 3 - 1, id = (r, j) => r === 0 ? 0 : r === NR - 1 ? fin : 1 + (r - 1) * N + (j + N) % N;
    for (let r = 0; r < NR - 1; r++) for (let j = 0; j < N; j++) { if (r > 0) ix.push(id(r, j), id(r, j + 1), id(r + 1, j)); if (r < NR - 2) ix.push(id(r, j + 1), id(r + 1, j + 1), id(r + 1, j)); }
    return lomo(bultos(malG(pos, ix))); }
  /* ojos saltones: dos bolas que salen de la cabeza. Los puntos de la zona se reparten por la bola, así no se estiran */
  let LISO = null; const OJO = { ro: 3.25, th: 1.42, c: null, r: 4.15 };
  function bultos(G) { const P = G.attributes.position, N = G.attributes.normal, a = P.array; LISO = Float32Array.from(a); const c = V(), n = V(), q = V(), pt = V(4.1, 19.1, 13.6); let bd = 1e9;
    for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const d = q.distanceTo(pt); if (d < bd) { bd = d; c.copy(q); } } for (let i = 0; i < P.count; i++) { const d = q.fromBufferAttribute(P, i).distanceTo(c); if (d < 3) n.addScaledVector(q.fromBufferAttribute(N, i), 3 - d); } n.normalize();
    const { ro, th } = OJO, A = ro * Math.sin(th), H = ro * (1 - Math.cos(th));
    for (const s of [1, -1]) { const C1 = V(c.x * s, c.y, c.z), n1 = V(n.x * s, n.y, n.z); for (let i = 0; i < P.count; i++) { q.set(LISO[i * 3], LISO[i * 3 + 1], LISO[i * 3 + 2]).sub(C1); const h = q.dot(n1); q.addScaledVector(n1, -h); const t = q.length(); if (t >= A || h < -4) continue; const f = t / A * th; if (t > 1e-5) q.multiplyScalar(ro * Math.sin(f) / t); q.addScaledVector(n1, h + ro * (Math.cos(f) - Math.cos(th))).add(C1); P.setXYZ(i, q.x, q.y, q.z); } }
    OJO.c = c.addScaledVector(n, H); G.computeVertexNormals(); G.computeBoundingSphere(); return G; }
  /* raya del lomo: arco en la frente, por encima de los ojos y por los lados del lomo hasta la cola. [x, z] visto desde arriba; la altura la da la piel */
  function lomo(G) { const M = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(), cu = new THREE.CatmullRomCurve3(LOMO.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), n = 160, L = []; M.updateMatrixWorld(true);
    for (let i = 0; i <= n; i++) { const p = cu.getPoint(i / n); rc.set(V(p.x, 60, p.z), V(0, -1, 0)); const h = rc.intersectObject(M, false)[0]; if (h) L.push({ p: h.point.clone(), n: h.face.normal.clone(), t: i / n }); } M.material.dispose();
    const P = G.attributes.position, fa = new Float32Array(P.count * 2), q = V(), T = V(), D = V(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); q.x = Math.abs(q.x); let bd = 1e9, b = 0; for (let k = 0; k < L.length; k++) { const d = q.distanceToSquared(L[k].p); if (d < bd) { bd = d; b = k; } }
      const l = L[b]; T.copy(L[Math.min(L.length - 1, b + 1)].p).sub(L[Math.max(0, b - 1)].p).normalize(); D.copy(q).sub(l.p); const lado = D.dot(V().crossVectors(l.n, T)) < 0 ? -1 : 1, e = Math.min(1, (1 - l.t) / .12); fa[i * 2] = lado * Math.sqrt(bd); fa[i * 2 + 1] = bd > 3.2 ? -9/* lejos de la raya: el signo salta y dejaría motitas */ : .56 * Math.sqrt(e) - (l.t >= 1 ? .3 : 0); }
    return ponRayas(G, fa); }
  const LOMO = [[0, 10.7], [1, 10.6], [2.1, 10.15], [3.1, 9.2], [3.75, 7.8], [3.6, 6], [3.5, 3], [4, 0], [4.4, -3], [4, -6.5], [2.9, -9.5], [1.7, -11.5]];
  /* geometría con las caras hacia fuera (si el volumen sale negativo se les da la vuelta) */
  function malG(pos, ix) { let v = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]; v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
    if (v < 0) for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals(); G.computeBoundingSphere(); return G; }
  function tubo(P, W, seg = 34, rad = 18, plano = 1, ry = []) { const FA = [], FB = []; const cu = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'), L = cu.getLength(), p = [], I = [], w = t => { const f = t * (W.length - 1), i = Math.min(W.length - 2, Math.floor(f)), u = f - i, s = u * u * (3 - 2 * u); return W[i] + (W[i + 1] - W[i]) * s; };
    /* la punta se redondea con anillos extra: media bola */
    const est = []; const r0 = w(0), r1 = w(1), cap = 5; for (let i = 0; i <= cap; i++) { const a = i / cap * Math.PI / 2; est.push([0, -r0 * Math.cos(a), r0 * Math.sin(a)]); } for (let i = 1; i < seg; i++) est.push([i / seg, 0, w(i / seg)]); for (let i = cap; i >= 0; i--) { const a = i / cap * Math.PI / 2; est.push([1, r1 * Math.cos(a), r1 * Math.sin(a)]); }
    let U = V(0, 1, 0); est.forEach(([t, d, r]) => { const c = cu.getPointAt(t), T = cu.getTangentAt(t); c.addScaledVector(T, d); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-4) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); const S = V().crossVectors(T, U);
      for (let k = 0; k < rad; k++) { const a = k / rad * Math.PI * 2; const q = c.clone().addScaledVector(S, Math.cos(a) * Math.max(r, .001)).addScaledVector(U, Math.sin(a) * Math.max(r, .001) * plano); p.push(q.x, q.y, q.z);
        /* rayas de la pata: hacia dónde miran (dir), de qué tramo a qué tramo y media anchura */ for (const [F, b] of [[FA, 0], [FB, 1]]) { const z = ry.find(z => !!z.b === !!b); if (!z) { F.push(9, -1); continue; } const D = V(...z.dir), an = a - Math.atan2(D.dot(U), D.dot(S)), v = (t - z.t0) / (z.t1 - z.t0); F.push(Math.sin(an) * r, Math.cos(an) > 0 ? z.w * (v < 0 || v > 1 ? -.6 : Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, v))))) ) : -1); } } });
    for (let i = 0; i < est.length - 1; i++) for (let k = 0; k < rad; k++) { const a = i * rad + k, b = i * rad + (k + 1) % rad, c = a + rad, d = b + rad; I.push(a, c, b, b, c, d); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(I); G.computeVertexNormals(); return ponRayas(G, new Float32Array(FA), new Float32Array(FB)); }
  function junta(L) { const pos = [], ix = [], fa = [], fb = []; for (const G of L) { const o = pos.length / 3; pos.push(...G.attributes.position.array); fa.push(...G.attributes.fa.array); fb.push(...G.attributes.fb.array); for (const i of G.index.array) ix.push(i + o); G.dispose(); } return ponRayas(malG(pos, ix), new Float32Array(fa), new Float32Array(fb)); }
  const SU = 1.35;
  const trasera = s => { const T = (L, W, ...o) => tubo(L.map(([x, y, z]) => [x * s, y, z]), W, ...o); /* muslo plegado hacia delante, espinilla de vuelta y pie largo con tres dedos */
    return junta([T([[4.2, 7.6, -7.4], [7.6, 8.4, -4.2], [9.6, 7.6, .4]], [3.1, 3.2, 1.9], 34, 18, 1, [{ dir: [.45 * s, .9, 0], t0: .02, t1: 1.02, w: .62 }, { b: 1, dir: [.1 * s, .25, -1], t0: .12, t1: .62, w: 1.1 }]), T([[9.6, 7.5, .5], [9.9, 5, -3.2], [8.6, SU + 1.1, -6.8]], [1.75, 1.6, 1.15], 34, 18, 1, [{ dir: [s, .35, 0], t0: -.02, t1: 1, w: .5 }]), T([[8.6, SU + .95, -6.9], [9.8, SU + .45, -3.2], [10.8, SU + .15, .2]], [1.15, 1, .9]),
      ...[[9.2, 4.4], [11.8, 4.9], [14, 3.2]].map(([x, z]) => T([[10.7, SU + .1, -.1], [(10.7 + x) / 2 + .1, SU + .1, z * .55], [x, SU, z]], [.8, .55, .95], 16, 14))]); };
  const delantera = s => { const T = (L, W, ...o) => tubo(L.map(([x, y, z]) => [x * s, y, z]), W, ...o); /* brazo y mano de tres dedos */
    return junta([T([[4.3, 11.4, 2.6], [6.7, 8, 3.6], [6.5, 4.6, 5.6], [6.4, SU + .5, 7.2]], [1.9, 1.55, 1.15, .95], 34, 18, 1, [{ dir: [.8 * s, .55, .3], t0: .02, t1: .52, w: .55 }]),
      ...[[4.4, 10], [6.7, 10.9], [9, 9.6]].map(([x, z]) => T([[6.4, SU + .2, 7.1], [(6.4 + x) / 2, SU + .1, (7.1 + z) / 2], [x, SU - .05, z]], [.8, .5, .85], 16, 14))]); };

  /* ---------- ojos ---------- */
  const rrect = (x, y, a) => { const l = Math.hypot(x, y); if (l < 1e-6) return [0, 0]; const dx = Math.abs(x / l), dy = Math.abs(y / l); let t = Math.min(dx > 1e-6 ? 1 / dx : 1e9, dy > 1e-6 ? 1 / dy : 1e9);
    if (t * dx > 1 - a && t * dy > 1 - a) { const c = 1 - a, A2 = (dx * dx + dy * dy) / (a * a), B = -2 * c * (dx + dy) / (a * a), Cc = 2 * c * c / (a * a) - 1; t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A2 * Cc))) / (2 * A2); }
    return [Math.sign(x) * dx * t * l, Math.sign(y) * dy * t * l]; };
  const EU0 = () => ({ uTop: { value: 99 }, uBot: { value: -99 } }), NRg = 14, NTh = 48;
  function crearOjo(s) { const e = { s, c: V(OJO.c.x * s, OJO.c.y, OJO.c.z), r: OJO.r }/* encima de su bola (bultos) */, GP = new Float32Array((NRg * NTh + 1) * 6), AN = new Float32Array((NRg * NTh + 1) * 6), EU = EU0(), _e = V(), hechos = [];
    const G = () => PZ[0].geometry; let K = e.r / 6.9, GS = e.r * 1.12;
    /* rejilla polar pegada a la piel: desde el centro se camina en 48 direcciones, siempre por la superficie; así el ojo sale redondo aunque la cabeza se doble mucho */
    e.trazar = () => { const P = G().attributes.position.array, N = G().attributes.normal.array, I = G().index.array; K = e.r / 6.9; GS = e.r * 1.12; const lim = GS * 1.5 + 1, tri = [];
      for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, d = Math.hypot(P[a] - e.c.x, P[a + 1] - e.c.y, P[a + 2] - e.c.z); if (d < lim) tri.push(t); }
      if (!tri.length) return; const TR = tri.map(t => { const q = k => V(P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]), T = new THREE.Triangle(q(0), q(1), q(2)), c = V(); T.getMidpoint(c); return { t, T, c, h: Math.max(c.distanceTo(T.a), c.distanceTo(T.b), c.distanceTo(T.c)) }; });
      const q = V(), bar = V(), cerca = (p, o) => { let bd = 1e9, bt = null; for (const X of TR) { const dc = p.distanceTo(X.c) - X.h; if (dc > 0 && dc * dc > bd) continue; X.T.closestPointToPoint(p, q); const d = q.distanceToSquared(p); if (d < bd) { bd = d; bt = X; o.p.copy(q); } }
        bt.T.getBarycoord(o.p, bar); const [i, j, k] = [I[bt.t], I[bt.t + 1], I[bt.t + 2]]; o.i = [i, j, k]; o.w = [bar.x, bar.y, bar.z]; o.n.set(0, 0, 0); [i, j, k].forEach((v, z) => { const w = o.w[z]; o.n.x += N[v * 3] * w; o.n.y += N[v * 3 + 1] * w; o.n.z += N[v * 3 + 2] * w; }); o.n.normalize(); return o; };
      const pon = (k, o) => { GP.set([o.p.x, o.p.y, o.p.z, o.n.x, o.n.y, o.n.z], k * 6); AN.set([...o.i, ...o.w], k * 6); };
      const o0 = cerca(e.c, { p: V(), n: V() }); e.c.copy(o0.p); pon(0, o0);
      /* hacia dónde mira el ojo entero: la media de la piel que ocupa, para que el "arriba" no dependa de un bultito */
      const nn = V(); for (const X of TR) { const d = X.c.distanceTo(e.c); if (d < e.r) { const v = I[X.t] * 3; nn.x += N[v] * (1 - d / e.r); nn.y += N[v + 1] * (1 - d / e.r); nn.z += N[v + 2] * (1 - d / e.r); } } if (nn.lengthSq() < 1e-6) nn.copy(o0.n); nn.normalize();
      const T1 = V(nn.z, 0, -nn.x); if (T1.lengthSq() < .02) T1.set(1, 0, 0); T1.normalize(); const T2 = V().crossVectors(nn, T1).normalize(), ds = GS / NRg, sub = 2;
      for (let k = 0; k < NTh; k++) { const a = k / NTh * Math.PI * 2, h = V().addScaledVector(T1, Math.cos(a)).addScaledVector(T2, Math.sin(a)), o = { p: o0.p.clone(), n: o0.n.clone() }; let av = h.addScaledVector(o.n, -h.dot(o.n)).normalize();
        for (let r = 1; r <= NRg; r++) { for (let u = 0; u < sub; u++) { const p = o.p.clone().addScaledVector(av, ds / sub); cerca(p, o); av.addScaledVector(o.n, -av.dot(o.n)); if (av.lengthSq() < 1e-6) av.copy(T1); av.normalize(); } pon(1 + (r - 1) * NTh + k, o); } }
      e.d0 = ancho(); hacer(); };
    const ancho = () => { let d = 0; const r = Math.round(NRg / 1.12) - 1; for (let k = 0; k < NTh; k++) { const i = (1 + r * NTh + k) * 6; d += Math.hypot(GP[i] - GP[0], GP[i + 1] - GP[1], GP[i + 2] - GP[2]); } return d / NTh; };
    /* mientras se esculpe: cada punto sigue a su trocito de piel */
    e.seguir = () => { const P = G().attributes.position.array, N = G().attributes.normal.array; for (let i = 0; i < GP.length; i += 6) for (let z = 0; z < 3; z++) { let p = 0, n = 0; for (let k = 0; k < 3; k++) { const v = AN[i + k] * 3 + z, w = AN[i + 3 + k]; p += P[v] * w; n += N[v] * w; } GP[i + z] = p; GP[i + 3 + z] = n; }
      e.c.set(GP[0], GP[1], GP[2]); hacer(); };
    /* al soltar: crece lo que creció la zona y se vuelve a trazar redondo */
    e.asentar = () => { e.seguir(); const k = ancho() / (e.d0 || 1); if (Math.abs(k - 1) > .03) e.r = Math.max(1, Math.min(6, e.r * Math.max(.6, Math.min(1.6, k)))); e.trazar(); };
    const eyePt = (u, v, off, o) => { off *= 1.25; const q = Math.min(NRg - 1e-4, Math.hypot(u, v) / GS * NRg), r0 = Math.floor(q), fr = q - r0, a = ((Math.atan2(v, u) / (Math.PI * 2) + 1) % 1) * NTh, k0 = Math.floor(a) % NTh, k1 = (k0 + 1) % NTh, fa = a - Math.floor(a), id = (r, k) => (r ? 1 + (r - 1) * NTh + k : 0) * 6, A0 = id(r0, k0), A1 = id(r0, k1), B0 = id(r0 + 1, k0), B1 = id(r0 + 1, k1);
      const L = z => (GP[A0 + z] * (1 - fa) + GP[A1 + z] * fa) * (1 - fr) + (GP[B0 + z] * (1 - fa) + GP[B1 + z] * fa) * fr; return o.set(L(0) + L(3) * off, L(1) + L(4) * off, L(2) + L(5) * off); };
    const discG = (rr, rings, seg, h0 = 0) => { const f = [0, 0], X = []; for (let r = 1; r <= rings; r++) for (let k = 0; k < seg; k++) { const an = k / seg * Math.PI * 2; let x = Math.cos(an), y = Math.sin(an); if (rr) [x, y] = rrect(x, y, rr); const q = h0 + (1 - h0) * r / rings; f.push(x * q, y * q); }
      const d = (r, k) => r ? 1 + (r - 1) * seg + k % seg : 0; for (let k = 0; k < seg; k++) { if (!h0) X.push(0, d(1, k), d(1, k + 1)); for (let r = 1; r < rings; r++) X.push(d(r, k), d(r + 1, k), d(r + 1, k + 1), d(r, k), d(r + 1, k + 1), d(r, k + 1)); }
      const Z = new THREE.BufferGeometry(); Z.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.length / 2 * 3), 3)); Z.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(f.length / 2 * 3), 3)); Z.setAttribute('ev', new THREE.BufferAttribute(new Float32Array(f.length / 2), 1)); Z.setIndex(X); Z.userData.f = f; return Z; };
    /* rx, ry, ox, oy y off van en medidas del ojo del alien (radio 6,9) */
    const discSet = (Z, rx, ry, ox, oy, off) => { const p = Z.attributes.position, w = Z.attributes.ev, f = Z.userData.f; for (let i = 0; i < p.count; i++) { const v = (oy + f[i * 2 + 1] * ry) * K; eyePt((ox + f[i * 2] * rx) * K, v, off * K, _e); p.setXYZ(i, _e.x, _e.y, _e.z); w.setX(i, v / K); } p.needsUpdate = w.needsUpdate = true; };
    const open = new THREE.Group(), closed = new THREE.Group(); root.add(open, closed); closed.visible = false;
    const disc = (gr, rx, ry, ox, oy, off, col, cp, rr, h0, corta = true) => { const Z = discG(rr, rr ? 5 : h0 ? 4 : 9, rr ? 40 : 48, h0), m = malla(Z, col, gr); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -cp, polygonOffsetUnits: -cp * 6 }); hechos.push(() => { discSet(Z, rx, ry, ox, oy, off); Z.computeVertexNormals(); });
      if (corta) { m.material.onBeforeCompile = sh => { Object.assign(sh.uniforms, EU); sh.vertexShader = 'attribute float ev;varying float vEy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEy=ev;'); sh.fragmentShader = 'uniform float uTop;uniform float uBot;varying float vEy;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif(vEy>uTop||vEy<uBot)discard;'); }; m.material.customProgramCacheKey = () => 'eyecut'; } return m; };
    const ER = 6.9; disc(open, ER, ER, 0, 0, .14, TINTA, 1, 0, .74); disc(open, ER - .95, ER - .95, 0, 0, .2, C.eye, 2); const pu = disc(open, 2.7, 1.43, -s * .45, 0, .27, C.pupil, 3.5, .37); pu.renderOrder = 2; hechos.pop(); const w = {};
    const linea = () => { const n = 24, Z = new THREE.BufferGeometry(), X = []; Z.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 6), 3)); for (let i = 0; i < n; i++) { const a = i * 2; X.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } Z.setIndex(X); Z.computeVertexNormals(); const m = malla(Z, TINTA, open); Object.assign(m.material, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -30 }); m.renderOrder = 3; m.visible = false; m.userData.y = null; return m; };
    const lid = [linea(), linea()], setLine = (m, y) => { if (Math.abs(y) >= ER - .25) { m.visible = false; return; } m.visible = true; if (m.userData.y !== null && Math.abs(m.userData.y - y) < .02) return; m.userData.y = y; const p = m.geometry.attributes.position, n = p.count / 2 - 1;
      for (let i = 0; i <= n; i++) for (let r = 0; r < 2; r++) { const v = y + (r ? .32 : -.32), W = Math.max(0, Math.sqrt(Math.max(0, ER * ER - v * v)) - .14), h = eyePt((-W + 2 * W * i / n) * K, v * K, .34 * K, _e); p.setXYZ(i * 2 + r, h.x, h.y, h.z); } p.needsUpdate = true; m.geometry.computeVertexNormals(); };
    disc(closed, ER, ER, 0, 0, .14, PIEL, 1, 0, 0, false); disc(closed, ER - .45, .8, 0, -.6, .22, TINTA, 2, 0, 0, false);
    const hacer = () => { for (const f of hechos) f(); w.u = null; for (const l of lid) l.userData.y = null; };
    e.pose = (op, x, y, d) => { const lp = Math.max(.18, op), k = 1 - lp, cl = op < .22, top = ER - 2 * ER * k * .8, bot = -ER + 2 * ER * k * .2; open.visible = !cl; closed.visible = cl; EU.uTop.value = k > .01 ? top : 99; EU.uBot.value = k > .01 ? bot : -99; setLine(lid[0], k > .01 ? top : 99); setLine(lid[1], k > .01 ? bot : -99);
      if (w.u != null && Math.abs(w.u - x) + Math.abs(w.v - y) + Math.abs(w.d - d) < .004) return; w.u = x; w.v = y; w.d = d; discSet(pu.geometry, 2.7 * d, 1.43 * d, -s * .45 + x, y, .27); pu.geometry.computeVertexNormals(); };
    return e; }

  /* ---------- montar, guardar, deshacer ---------- */
  function montar() { if (PZ) return; const t = trasera(1), u = trasera(-1), d = delantera(1), f = delantera(-1);
    PZ = [pieza('rana-cuerpo', 'Rana · cuerpo', cuerpoG()), pieza('rana-ti', 'Rana · pata de atrás izq.', t), pieza('rana-td', 'Rana · pata de atrás der.', u), pieza('rana-di', 'Rana · pata de delante izq.', d), pieza('rana-dd', 'Rana · pata de delante der.', f)];
    PZ[0].userData.tlEsfera = 1; for (const [a, b] of [[1, 2], [3, 4]]) { PZ[a].userData.par = PZ[b]; PZ[b].userData.par = PZ[a]; }
    ojos = [crearOjo(1), crearOjo(-1)]; CORE.post(); for (const e of ojos) e.trazar(); BASE0 = snap(); vP = PZ[0].geometry.attributes.position.version; }
  let vP = -1; const pc = G => G.attributes.pc;
  const snap = () => ({ p: PZ.map(o => Float32Array.from(o.geometry.attributes.position.array)), c: PZ.map(o => pc(o.geometry) ? Float32Array.from(pc(o.geometry).array) : null), e: ojos.map(e => [e.c.x, e.c.y, e.c.z, e.r]) });
  function poner(s) { PZ.forEach((o, i) => { const G = o.geometry, S = CORE.geoState(G), P = G.attributes.position; CORE.clearSculpt(G); P.array.set(s.p[i]); P.needsUpdate = true; G.computeVertexNormals();
      if (s.c[i]) { const a = CORE.ensurePc(G, [o]); a.array.set(s.c[i]); a.needsUpdate = true; } else if (pc(G)) { pc(G).array.fill(0); pc(G).needsUpdate = true; } G.computeBoundingSphere(); S.dirty = 1; CORE.markDirty(G); });
    CORE.post(); ojos.forEach((e, i) => { const q = s.e[i]; e.c.set(q[0], q[1], q[2]); e.r = q[3]; e.trazar(); }); vP = PZ[0].geometry.attributes.position.version; }
  /* fija el relieve en la malla: la próxima pincelada parte de aquí */
  function fijar() { if (!PZ) return; CORE.post(); const antes = PZ[0].geometry.userData.tls.any; for (const o of PZ) { const G = o.geometry, S = G.userData.tls; if (!S || !S.any) continue; CORE.clearSculpt(G); G.computeVertexNormals(); G.attributes.position.needsUpdate = true; S.dirty = 1; } CORE.post(); if (antes) for (const e of ojos) e.asentar(); vP = PZ[0].geometry.attributes.position.version; }
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }, un64 = t => Uint8Array.from(atob(t), ch => ch.charCodeAt(0));
  function guardar() { if (!PZ) return; clearTimeout(saveT); saveT = setTimeout(() => { try { const s = snap(), d = { rana: 1, o: 2, n: s.p.map(p => p.length / 3), q: s.p.map(p => b64(new Uint8Array(Int16Array.from(p, v => Math.round(Math.max(-81, Math.min(81, v)) * FC)).buffer))), c: s.c.map(c => c && c.some(v => v > 0) ? b64(Uint8Array.from(c, v => Math.round(Math.max(0, Math.min(1, v)) * 255))) : ''), e: s.e.map(e => e.map(v => +v.toFixed(3))) };
      let h = 7; for (const t of [...d.q, ...d.c]) for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; d.h = h; localStorage.setItem(KEY, JSON.stringify(d)); guardada && guardada(); } catch (e) { toast('⚠ No cabe en el aparato: descárgala con ⬇ .obj'); } }, 400); }
  const paquete = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  function cargar() { const d = paquete(); if (!d) return; try { if (d.n.some((n, i) => n !== PZ[i].geometry.attributes.position.count)) return;
    const p = d.q.map(t => Float32Array.from(new Int16Array(un64(t).buffer), v => v / FC)); if (!d.o) for (let i = 0; i < p[0].length; i++) p[0][i] += BASE0.p[0][i] - LISO[i];/* ranas de antes de los ojos saltones: se les ponen las bolas sin perder lo esculpido */
    poner({ p, c: d.c.map(t => t ? Float32Array.from(un64(t), v => v / 255) : null), e: d.o ? d.e : BASE0.e }); } catch (e) { console.warn('taller: rana guardada', e); poner(BASE0); } }

  function obj() { if (!PZ) return; const col = new THREE.Color(), base = new THREE.Color(PIEL); let s = '# Polvo de otro cielo · rana del Taller\n', o0 = 1;
    const saca = (nom, G, bc) => { const P = G.attributes.position, c = pc(G), I = G.index.array; s += `o ${nom}\n`; for (let i = 0; i < P.count; i++) { col.copy(bc); { const f = G.attributes.fa, b = G.attributes.fb; if (b && b.getY(i) > Math.abs(b.getX(i))) col.set(NARANJA); if (f && f.getY(i) > Math.abs(f.getX(i))) col.set(AMARILLO); } if (c) { const a = c.getW(i); col.r += (c.getX(i) - col.r) * a; col.g += (c.getY(i) - col.g) * a; col.b += (c.getZ(i) - col.b) * a; } s += `v ${P.getX(i).toFixed(4)} ${P.getY(i).toFixed(4)} ${P.getZ(i).toFixed(4)} ${col.r.toFixed(3)} ${col.g.toFixed(3)} ${col.b.toFixed(3)}\n`; }
      for (let t = 0; t < I.length; t += 3) s += `f ${I[t] + o0} ${I[t + 1] + o0} ${I[t + 2] + o0}\n`; o0 += P.count; };
    for (const o of PZ) saca(o.userData.tlAdd.id, o.geometry, base); root.children.filter(x => x.isGroup && x.children.length > 2).forEach((x, i) => x.children.slice(0, 3).forEach((m, k) => saca(`ojo${i + 1}-${['aro', 'iris', 'pupila'][k]}`, m.geometry, m.material.color)));
    const u = URL.createObjectURL(new Blob([s], { type: 'text/plain' })), l = document.createElement('a'); l.href = u; l.download = 'polvo-rana.obj'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }

  /* ---------- vida: el mismo parpadeo y la misma mirada que el alien ---------- */
  const E = { nx: 2, b: -1, dbl: 0, px: 0, py: 0, tx: 0, ty: 0, sc: .8, mj: .4, jx: 0, jy: 0, fijo: null };
  function paso(dt) { if (!on || !PZ) return; const ed = Math.min(dt, .05); E.nx -= ed; if (E.b < 0 && E.nx <= 0) { E.b = 0; E.nx = 2.2 + Math.random() * 4; if (!E.dbl && Math.random() < .2) E.dbl = 1; }
    let op = 1; if (E.b >= 0) { E.b += ed; const q = E.b; op = q < .055 ? 1 - q / .055 : q < .085 ? 0 : Math.min(1, (q - .085) / .09); if (q > .175) { E.b = -1; if (E.dbl === 1) { E.dbl = 2; E.nx = .12; } else E.dbl = 0; } }
    E.sc -= ed; if (E.sc <= 0) { E.tx = Math.random() * 2 - 1; E.ty = Math.random() * .9 - .5; E.sc = .5 + Math.random() * 1.8; } E.mj -= ed; if (E.mj <= 0) { E.mj = R(.25, .7); E.jx = R(-.05, .05); E.jy = R(-.04, .04); }
    E.px += (E.tx + E.jx - E.px) * Math.min(1, ed * 22); E.py += (E.ty + E.jy - E.py) * Math.min(1, ed * 22); if (E.fijo) { op = E.fijo.op ?? 1; E.px = E.fijo.x || 0; E.py = E.fijo.y || 0; }
    for (const e of ojos) e.pose(op, E.px, E.py, 1); }
  /* después de aplicar el relieve de este fotograma: si el cuerpo cambió, los ojos van con él */
  function tras() { if (!on || !PZ) return; const v = PZ[0].geometry.attributes.position.version; if (v !== vP) { vP = v; for (const e of ojos) e.seguir(); } }

  function colocar() { A.root.updateMatrixWorld(true); const c = A.root.getWorldPosition(new THREE.Vector3()); root.position.set(c.x, (A.ry ?? c.y) + .1, c.z); root.quaternion.copy(A.root.getWorldQuaternion(new THREE.Quaternion())); }
  return {
    nombre: '🐸 Rana', que: 'la rana', vista: 'rana', prefijo: 'esf:rana:', R: 11, E, ojos: () => ojos,
    get on() { return on; }, list: () => on && PZ ? PZ.slice() : [],
    encender() { const nuevo = !PZ; colocar(); root.scale.setScalar(1); root.visible = true; montar(); if (nuevo) cargar(); on = true; A.root.visible = false; return root.position.clone().add(V(0, 7, 0)); },
    junto(dx) { colocar(); root.scale.setScalar(dx ? .07 : 1);/* al lado del alien, cabe encima de la esfera de su antena (nota de Conciencia hs8hbt9c) */ root.position.x += dx * .35; root.updateMatrixWorld(true); },   /* 👽 Al lado: se aparta para que quepa el alien */
    apagar() { if (!on) return; on = false; root.visible = false; A.root.visible = true; },
    antes() { UNDO.push(snap()); if (UNDO.length > 30) UNDO.shift(); REDO.length = 0; }, despues() { fijar(); guardar(); },
    deshacer() { if (!UNDO.length) return toast('Nada que deshacer'); fijar(); REDO.push(snap()); poner(UNDO.pop()); guardar(); toast('Deshecho'); },
    rehacer() { if (!REDO.length) return toast('Nada que rehacer'); fijar(); UNDO.push(snap()); poner(REDO.pop()); guardar(); toast('Rehecho'); },
    otra() { UNDO.push(snap()); poner(BASE0); guardar(); toast('🐸 Rana como al principio (se puede deshacer)'); },
    obj, paquete, paso, tras, get nv() { return PZ ? PZ.reduce((a, o) => a + o.geometry.attributes.position.count, 0) : 0; }, get nu() { return UNDO.length; }, get nr() { return REDO.length; },
  };
}
