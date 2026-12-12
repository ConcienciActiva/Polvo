// Banco de pruebas del alien: window.T
(() => {
  const g = window.__game, P = g.P, A = g.AL, W = q => new Promise(r => setTimeout(r, q));
  const V3 = A.body.position.constructor;
  const T = window.T = {};
  // perfil del cuerpo/cabeza (sin deformar) para medir penetración
  const prof = {};
  for (let i = 0; i < A.base.length; i += 3) {
    const y = Math.round(A.base[i + 1]); const o = prof[y] || (prof[y] = { x: 0, zf: 0, zb: 0 });
    o.x = Math.max(o.x, Math.abs(A.base[i])); o.zf = Math.max(o.zf, A.base[i + 2]); o.zb = Math.min(o.zb, A.base[i + 2]);
  }
  const meshOf = geo => { let m = null; A.root.traverse(o => { if (o.geometry === geo && !m && o.material && !o.material.side) m = o; if (o.geometry === geo && !m) m = o; }); return m; };
  T.arms = A.arms.map(meshOf); T.legs = A.legs.map(meshOf);
  const toBody = mm => { A.body.updateWorldMatrix(true, false); mm.updateWorldMatrix(true, false); return A.body.matrixWorld.clone().invert().multiply(mm.matrixWorld); };
  const verts = (mm, M) => { const ps = mm.geometry.attributes.position, out = []; for (let i = 0; i < ps.count; i++) out.push(new V3().fromBufferAttribute(ps, i).applyMatrix4(M)); return out; };
  // marco de la cabeza (giro + ladeo), igual que el código
  const headInv = v => g.hInv(v);
  // penetración brazo-cabeza (ignora la raíz del hombro escondida a propósito)
  T.armHead = i => { const vs = verts(T.arms[i], toBody(T.arms[i])); let w = 0; for (let n = 50; n < vs.length; n++) { const v = vs[n]; if (v.y < 57) continue; const q = headInv(v); const o = prof[Math.round(q.y)]; if (!o) continue; const zr = q.z >= 0 ? o.zf : -o.zb; const k = Math.pow(Math.abs(q.x / o.x) ** 2.5 + Math.abs(q.z / zr) ** 2.5, .4); if (k < 1) w = Math.max(w, 1 - k); } return +w.toFixed(3); };
  // distancia mínima de la mano a cada ojo (en el marco de la cabeza); <5 = toca el ojo
  T.eyeDist = i => { const vs = verts(T.arms[i], toBody(T.arms[i])); let d = 1e9; for (const v of vs) { const q = headInv(v); for (const e of A.eyes) d = Math.min(d, q.distanceTo(e.c)); } return +d.toFixed(1); };
  // separación de espinillas y zapatos (entre centros): legs en espacio raíz
  T.legGap = () => { const M0 = toBody(T.legs[0]), M1 = toBody(T.legs[1]); const a = verts(T.legs[0], M0), b = verts(T.legs[1], M1); let d = 1e9; for (let i = 0; i < a.length; i += 2) for (let j = 0; j < b.length; j += 2) d = Math.min(d, a[i].distanceTo(b[j])); return +d.toFixed(2); };
  T.shoeGap = () => { const bb = A.shoes.map(s => { s.updateWorldMatrix(true, true); const pts = []; s.traverse(o => { if (o.isMesh && o.geometry && o.userData.hull) { const ps = o.geometry.attributes.position, st = Math.max(3, Math.ceil(ps.count / 300)); for (let i = 0; i < ps.count; i += st) pts.push(new V3().fromBufferAttribute(ps, i).applyMatrix4(o.matrixWorld)); } }); return pts; }); let d = 1e9; for (const p of bb[0]) for (const q of bb[1]) d = Math.min(d, p.distanceTo(q)); return +(d / .41).toFixed(2); };
  // escena: esconder lo que tape cerca del alien
  T.hid = [];
  T.clear = (r = 160) => { let root = A.root; while (root.parent && root.parent.type !== 'Scene') root = root.parent; const big = []; for (const c of root.parent.children) { if (c === root || !c.visible || c.isLight || c.isCamera) continue; if (c.isInstancedMesh) { c.visible = false; T.hid.push(c); continue; } let near = false; c.traverse(o => { if (near || !o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const bs = o.geometry.boundingSphere; if (!bs) return; o.updateWorldMatrix(true, false); const cx = bs.center.clone().applyMatrix4(o.matrixWorld); const sc = o.matrixWorld.getMaxScaleOnAxis(), R = bs.radius * sc; if (R > 900) return; if (Math.hypot(cx.x - P.x, cx.z - P.y) < r + R && cx.y + R > -5) near = true; }); if (near) { c.visible = false; T.hid.push(c); } } };
  T.restore = () => { for (const c of T.hid) c.visible = true; T.hid = []; };
  T.place = (x = 300, y = 200) => { if (!isFinite(x) || !isFinite(y)) throw new Error('T.place: coordenadas no válidas'); P.freeze = 1; P.x = P.tx = x; P.y = P.ty = y; P.path = null; P.act = null; P.run = 0; P.speed = 0; P.sit = 0; P.idle = 0; P.hyaw = P.tyaw = P.yaw; g.sim(1 / 60, 60); };
  // fijar un gesto en una fracción (0..1) de su duración, aunque el juego siga corriendo
  T.pin = null;
  const loop = () => { if (T.pin) { const p = T.pin; if (p.sit != null) P.sit = p.sit; P.idle = 0; if (p.k) { if (!P.act || P.act.k !== p.k) P.act = { k: p.k, t: 0, d: p.d }; P.act.t = p.f * p.d; P.act.d = p.d; } } requestAnimationFrame(loop); };
  loop();
  T.hold = (k, f = .5, d = 3, sit = 0) => { T.pin = { k, f, d, sit }; P.sit = sit; P.act = k ? { k, t: f * d, d } : null; g.sim(1 / 60, sit ? 240 : 90); };
  T.free = () => { T.pin = null; P.act = null; };
  T.cam = async (off, z = 4.5) => { g.cam.az = g.cam.taz = -P.yaw + off; g.cam.tz = g.cam.z = z; g.cam.x = P.x; g.cam.y = P.y; await W(650); };
  // barrido de un gesto: peores medidas a lo largo de toda su duración
  T.sweep = (k, d = 3, sit = 0) => { T.pin = null; P.sit = sit; P.idle = 0; P.act = null; g.sim(1 / 60, sit ? 240 : 90); P.act = { k, t: 0, d }; const r = { head0: 0, head1: 0, eye0: 1e9, eye1: 1e9 }; while (P.act && P.act.k === k) { P.idle = 0; g.sim(1 / 60, 4); r.head0 = Math.max(r.head0, T.armHead(0)); r.head1 = Math.max(r.head1, T.armHead(1)); r.eye0 = Math.min(r.eye0, T.eyeDist(0)); r.eye1 = Math.min(r.eye1, T.eyeDist(1)); } return r; };
  // batería completa: gestos (de pie, con la cabeza girada y sentado), andar, correr y sentarse/levantarse
  T.suite = () => {
    const out = {}, wst = (o, k, v, m) => { o[k] = m === 'min' ? Math.min(o[k] ?? 1e9, v) : Math.max(o[k] ?? 0, v); };
    const gest = ['scratch', 'hand', 'wave', 'stretch', 'giggle', 'sneeze', 'flor'];
    for (const turn of [0, -1.1, 1.1]) for (const k of gest) { T.place(300, 260); P.act = { k, t: 0, d: 3 }; const o = out['gesto_' + k] || (out['gesto_' + k] = {}); while (P.act) { P.hyaw = P.yaw + turn; P.idle = 0; g.sim(1 / 60, 4); wst(o, 'cabeza', Math.max(T.armHead(0), T.armHead(1))); wst(o, 'ojo', Math.min(T.eyeDist(0), T.eyeDist(1)), 'min'); } }
    for (const run of [0, 1]) { T.place(300, 260); g.go(P.x + 300, P.y + 80); P.run = run; const o = out[run ? 'correr' : 'andar'] = {}; for (let i = 0; i < 120; i++) { g.sim(1 / 60, 2); wst(o, 'cabeza', Math.max(T.armHead(0), T.armHead(1))); wst(o, 'zapatos', T.shoeGap(), 'min'); wst(o, 'piernas', T.legGap(), 'min'); } }
    { T.place(300, 260); const o = out.sentarse = {}; P.sit = 1; for (let i = 0; i < 40; i++) { P.idle = 0; g.sim(1 / 60, 4); wst(o, 'zapatos', T.shoeGap(), 'min'); wst(o, 'piernas', T.legGap(), 'min'); }
      for (const k of ['scratch', 'hand', 'sneeze']) { P.act = { k, t: 0, d: 3 }; while (P.act) { P.sit = 1; P.idle = 0; g.sim(1 / 60, 4); wst(o, 'cabeza', Math.max(T.armHead(0), T.armHead(1))); wst(o, 'ojo', Math.min(T.eyeDist(0), T.eyeDist(1)), 'min'); } }
      P.sit = 0; for (let i = 0; i < 30; i++) { g.sim(1 / 60, 4); wst(o, 'zapatos', T.shoeGap(), 'min'); wst(o, 'piernas', T.legGap(), 'min'); } }
    let nan = 0; for (const gm of [...A.arms, ...A.legs, A.body.geometry]) { const a = gm.attributes.position.array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) nan++; } out.nan = nan;
    for (const o of Object.values(out)) if (typeof o === 'object') for (const k in o) o[k] = +(+o[k]).toFixed(3);
    return out;
  };
  // salto máximo de un vértice entre dos fotogramas seguidos (pops/parpadeos), en unidades del alien
  T.snap = () => [...T.arms, ...T.legs].map(m => Float32Array.from(m.geometry.attributes.position.array));
  T.jump = (a, b) => { let mx = 0; for (let k = 0; k < a.length; k++) { const x = a[k], y = b[k]; for (let i = 0; i < x.length; i += 3) { const d = Math.hypot(x[i] - y[i], x[i + 1] - y[i + 1], x[i + 2] - y[i + 2]); if (d > mx) mx = d; } } return mx; };
  T.jumps = () => { const out = {}; for (const k of ['scratch', 'hand', 'wave', 'stretch', 'giggle', 'sneeze']) { let mx = 0; for (let rep = 0; rep < 3; rep++) { T.place(300, 260); P.act = { k, t: 0, d: 3 }; let a = T.snap(); while (P.act) { P.idle = 0; g.sim(1 / 60, 1); const b = T.snap(); mx = Math.max(mx, T.jump(a, b)); a = b; } g.sim(1 / 60, 1); mx = Math.max(mx, T.jump(a, T.snap())); } out[k] = +mx.toFixed(2); }
    T.place(300, 260); let a = T.snap(), mx = 0; P.sit = 1; for (let i = 0; i < 200; i++) { P.idle = 0; g.sim(1 / 60, 1); const b = T.snap(); mx = Math.max(mx, T.jump(a, b)); a = b; } P.sit = 0; for (let i = 0; i < 150; i++) { g.sim(1 / 60, 1); const b = T.snap(); mx = Math.max(mx, T.jump(a, b)); a = b; } out.sentarse = +mx.toFixed(2);
    T.place(300, 260); g.go(P.x + 300, P.y + 80); P.run = 1; a = T.snap(); mx = 0; for (let i = 0; i < 200; i++) { g.sim(1 / 60, 1); const b = T.snap(); mx = Math.max(mx, T.jump(a, b)); a = b; } out.correr = +mx.toFixed(2); return out; };
  T.ready = true;
})();
