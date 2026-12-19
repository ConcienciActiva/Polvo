/* uso: en ?taller → 🎬 Laboratorio → Andar o Correr; luego en la consola: await medTronco(4). Cabeza/mochila/antena: bote pico a pico (mundo), proporción con la cadera y retraso en fracción de paso */
/* medición de la parte de arriba (Claude): cadera, cabeza, tronco, mochila y antena durante un ciclo estable */
window.medTronco = async function (seg = 4) {
  const g = window.__game, A = g.AL, P = g.P, T = g.THREE || window.THREE, V = () => new T.Vector3(), Q = () => new T.Quaternion();
  const S = { ph: [], hip: [], head: [], hpw: [], hr: [], tor: [], pack: [], packP: [], ant: [], sp: [] };
  const v = V(), q = Q(), f = V(), box = new T.Box3(), c = V();
  await new Promise(ok => { const t0 = performance.now(); const fr = () => {
    A.U.getWorldPosition(v); S.hip.push(v.y);
    A.headO.updateWorldMatrix(true, false); A.headO.localToWorld(f.set(0, 75, 0)); S.head.push(f.y);
    A.headO.getWorldQuaternion(q); f.set(0, 0, 1).applyQuaternion(q); S.hpw.push(Math.asin(f.y) * 57.3);
    const r = V().set(1, 0, 0).applyQuaternion(q); S.hr.push(Math.asin(r.y) * 57.3);
    S.tor.push(A.U.rotation.x * 57.3);
    box.setFromObject(A.pack); box.getCenter(c); S.pack.push(c.y);
    A.pack.getWorldQuaternion(q); f.set(0, 0, 1).applyQuaternion(q); S.packP.push(Math.asin(f.y) * 57.3);
    S.ph.push(P.ph); S.sp.push(P.speed);
    if (A.knob) { A.knob.getWorldPosition(v); S.ant.push(v.y); }
    if (performance.now() - t0 < seg * 1000) requestAnimationFrame(fr); else ok(); };
    requestAnimationFrame(fr); });
  const N = S.ph.length, h2 = (x0, k = 2) => { const m = x0.reduce((s, y) => s + y, 0) / N, x = x0.map(y => y - m); let a = 0, b = 0; for (let i = 0; i < N; i++) { a += x[i] * Math.cos(k * S.ph[i]); b += x[i] * Math.sin(k * S.ph[i]); } return { amp: 2 * Math.hypot(a, b) / N, th: Math.atan2(b, a) }; };
  const ptp = x => { const m = x.reduce((s, y) => s + y, 0) / x.length; const d = x.map(y => y - m).sort((a, b) => a - b); return d[Math.floor(.97 * d.length)] - d[Math.floor(.03 * d.length)]; };
  const H = h2(S.hip), lag = th => { let d = (th - H.th) / (2 * Math.PI); d -= Math.round(d); return +d.toFixed(2); };
  const out = { n: N, sp: +(S.sp.reduce((s, y) => s + y, 0) / N).toFixed(1), hip: +ptp(S.hip).toFixed(2) };
  for (const k of ['head', 'pack', 'ant']) if (S[k].length) { const F = h2(S[k]); out[k] = +ptp(S[k]).toFixed(2); out[k + 'Lag'] = lag(F.th); }
  for (const k of ['hpw', 'tor', 'packP']) out[k] = +ptp(S[k]).toFixed(2);
  out.hr = +ptp(S.hr).toFixed(2); out.headRatio = +(out.head / out.hip).toFixed(2); out.packRatio = +(out.pack / out.hip).toFixed(2);
  /* tirón de la cabeza (derivada 3ª): picos raros = tironcillos */
  const dt = seg / N, j = []; for (let i = 3; i < N; i++) j.push(Math.abs(S.head[i] - 3 * S.head[i - 1] + 3 * S.head[i - 2] - S.head[i - 3]) / dt ** 3);
  j.sort((a, b) => a - b); out.headJerk95 = Math.round(j[Math.floor(.95 * j.length)]);
  return out;
};
