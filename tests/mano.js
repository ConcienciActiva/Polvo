// conciencia de contacto: para cada gesto, cuánto dobla el codo y a qué distancia queda la mano de la superficie que toca
(() => {
  const g = window.__game, A = g.AL, P = g.P, V3 = A.root.position.constructor;
  const arms = []; A.UB.traverse(o => { if (o.isMesh && o.material.side !== 1 && A.arms.includes(o.geometry)) arms.push(o); });
  arms.sort((a, b) => A.arms.indexOf(a.geometry) - A.arms.indexOf(b.geometry));
  const ring = (m, i) => { const { nRad } = m.geometry.userData, p = m.geometry.attributes.position, c = new V3(); for (let j = 0; j < nRad; j++) c.add(new V3().fromBufferAttribute(p, i * nRad + j)); return c.divideScalar(nRad).applyMatrix4(m.matrixWorld); };
  const surfPts = (root) => { const out = []; root.traverse(o => { if (!o.isMesh || o.material.side === 1 || !o.userData.hull) return; o.updateMatrixWorld(true); o.geometry.computeVertexNormals(); const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; const st = Math.max(1, Math.floor(p.count / 1500)); for (let i = 0; i < p.count; i += st) out.push([new V3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), new V3().fromBufferAttribute(n, i).transformDirection(o.matrixWorld)]); }); return out; };
  // distancia con signo de un punto a una nube de superficie (negativo = dentro)
  const sd = (q, S) => { let b = 1e9, bi = -1; for (let i = 0; i < S.length; i++) { const d = q.distanceToSquared(S[i][0]); if (d < b) { b = d; bi = i; } } const v = q.clone().sub(S[bi][0]); return v.dot(S[bi][1]) < 0 ? -Math.sqrt(b) : Math.sqrt(b); };
  window.handInfo = (i) => { A.root.updateMatrixWorld(true); const J = A.armJ[i], inv = A.UB.matrixWorld.clone().invert();
    const a = J.sh.clone().sub(J.el).normalize(), b = J.hd.clone().sub(J.el).normalize();
    const elbow = Math.round(180 - Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI);
    const S = []; { const o = A.body; o.updateMatrixWorld(true); o.geometry.computeVertexNormals(); const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; const m = new A.UB.matrixWorld.constructor().multiplyMatrices(inv, o.matrixWorld); for (let k = 0; k < p.count; k++) S.push([new V3().fromBufferAttribute(p, k).applyMatrix4(m), new V3().fromBufferAttribute(n, k).transformDirection(m)]); }
    // la mano es una bola de radio ~2.6 alrededor de hd+d2*1.2: distancia de su borde a la piel
    const hc = J.hd.clone().lerp(J.tip, .5);
    return { codo: elbow, piel: +(sd(hc, S) - 2.6).toFixed(1), alcance: +(J.sh.distanceTo(J.hd) / 29.4).toFixed(2), mano: [hc.x, hc.y, hc.z].map(v => +v.toFixed(1)) }; };
  window.handSuite = () => { const out = {}; for (const [k, arm] of [['scratch', 0], ['hand', 1], ['wave', 0], ['stretch', 0], ['giggle', 0], ['sneeze', 0], ['flor', 0]]) { const rows = []; for (const f of [.3, .5, .7]) { for (let n = 0; n < 45; n++) { P.act = { k, t: f * 3, d: 3 }; P.idle = 0; g.sim(1 / 60, 1); } rows.push(handInfo(arm)); } P.act = null; out[k] = rows; } return out; };
})();
