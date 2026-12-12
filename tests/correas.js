// choques de las correas con el cuerpo y los brazos (penetración por vértice usando la normal del vértice más cercano)
(() => {
  const g = window.__game, A = g.AL, V3 = A.root.position.constructor;
  const straps = [], arms = [];
  A.UB.traverse(o => { if (!o.isMesh || o.material.side === 1) return; const u = o.geometry.userData; if (u && (u.nSeg === 48 || u.nSeg === 72) && u.nRad === 14) straps.push(o); if (A.arms.includes(o.geometry)) arms.push(o); });
  const W = m => { m.updateMatrixWorld(true); m.geometry.computeVertexNormals(); const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, e = m.matrixWorld.elements, Pp = [], Nn = [];
    for (let i = 0; i < p.count; i++) { Pp.push(new V3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); const x = n.getX(i), y = n.getY(i), z = n.getZ(i); Nn.push(new V3(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z).normalize()); } return { P: Pp, N: Nn }; };
  const pen = (S, B, out) => { for (const v of S.P) { let best = 1e9, bi = -1; for (let i = 0; i < B.P.length; i++) { const d = v.distanceToSquared(B.P[i]); if (d < best) { best = d; bi = i; } }
      if (best > 9) continue; const dep = -(v.x - B.P[bi].x) * B.N[bi].x - (v.y - B.P[bi].y) * B.N[bi].y - (v.z - B.P[bi].z) * B.N[bi].z; if (dep > .05) { out.n++; out.d = Math.max(out.d, dep); } } };
  window.strapHit = () => { A.root.updateMatrixWorld(true); const B = W(A.body), As = arms.map(W), c = { n: 0, d: 0 }, a = { n: 0, d: 0 };
    for (const s of straps) { const S = W(s); pen(S, B, c); for (const X of As) pen(S, X, a); } return { cuerpo: [c.n, +c.d.toFixed(2)], brazo: [a.n, +a.d.toFixed(2)] }; };
  window.strapSuite = () => { const P = g.P, out = {}, mx = (k, r) => { const o = out[k] || (out[k] = { cuerpo: [0, 0], brazo: [0, 0] }); for (const t of ['cuerpo', 'brazo']) { o[t][0] = Math.max(o[t][0], r[t][0]); o[t][1] = Math.max(o[t][1], r[t][1]); } };
    T.place(300, 260); for (let i = 0; i < 60; i++) { P.idle = 0; g.sim(1 / 60, 1); } mx('quieto', strapHit());
    for (const run of [0, 1]) { T.place(300, 260); g.go(P.x + 300, P.y + 80); P.run = run; for (let i = 0; i < 24; i++) { g.sim(1 / 60, 3); mx(run ? 'correr' : 'andar', strapHit()); } }
    for (const k of ['scratch', 'hand', 'wave', 'stretch', 'giggle', 'sneeze']) { T.place(300, 260); P.act = { k, t: 0, d: 3 }; let n = 0; while (P.act && n++ < 400) { P.idle = 0; g.sim(1 / 60, 1); if (n % 12 === 0) mx(k, strapHit()); } }
    T.place(300, 260); P.sit = 1; for (let i = 0; i < 20; i++) { P.idle = 0; g.sim(1 / 60, 6); mx('sentarse', strapHit()); } P.sit = 0; g.sim(1 / 60, 120);
    return out; };
})();
