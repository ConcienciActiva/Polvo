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

/* uso: await medBrazos(4) (apaga antes el roce de la hierba: __game.P.gzCd=999) */
window.medBrazos = async function (seg = 4) {
  const g = window.__game, A = g.AL, P = g.P, D = 57.2958;
  const S = { ph: [], sh: [[], []], el: [[], []], hx: [[], []], hz: [[], []], lz: [[], []] };
  await new Promise(ok => { const t0 = performance.now(); const fr = () => {
    if (A.armJ && A.armJ[1]) for (let i = 0; i < 2; i++) { const J = A.armJ[i], s = i ? -1 : 1, u = J.el.clone().sub(J.sh), f = J.hd.clone().sub(J.el);
      S.sh[i].push(Math.atan2(u.z, -u.y) * D); S.el[i].push(180 - u.clone().negate().angleTo(f) * D); S.hx[i].push(s * J.hd.x); S.hz[i].push(J.hd.z);
      S.lz[i].push(A.shoes[1 - i].position.z); }
    S.ph.push(P.ph); if (performance.now() - t0 < seg * 1000) requestAnimationFrame(fr); else ok(); }; requestAnimationFrame(fr); });
  const N = S.ph.length, h1 = x0 => { const m = x0.reduce((s, y) => s + y, 0) / N; let a = 0, b = 0; for (let i = 0; i < N; i++) { a += (x0[i] - m) * Math.cos(S.ph[i]); b += (x0[i] - m) * Math.sin(S.ph[i]); } return Math.atan2(b, a); };
  const mn = x => Math.min(...x), mx = x => Math.max(...x), av = x => x.reduce((s, y) => s + y, 0) / x.length, r1 = x => +x.toFixed(1);
  const o = { n: N, sp: r1(P.speed) };
  for (let i = 0; i < 2; i++) { const k = i ? 'I' : 'D';
    o['hombro' + k] = [r1(mn(S.sh[i])), r1(mx(S.sh[i]))]; o['rango' + k] = r1(mx(S.sh[i]) - mn(S.sh[i]));
    o['codo' + k] = [r1(mn(S.el[i])), r1(av(S.el[i])), r1(mx(S.el[i]))];
    o['manoCentro' + k] = r1(mn(S.hx[i])); o['manoZ' + k] = [r1(mn(S.hz[i])), r1(mx(S.hz[i]))];
    let d = (h1(S.sh[i]) - h1(S.lz[i])) / (2 * Math.PI); d -= Math.round(d); o['desfase' + k] = +d.toFixed(3); }
  return o;
};

/* resbalón por punto de la suela (talón, bola, medio): recorrido horizontal mientras ese punto está a <0,15 del suelo. Quitar la cinta: casilla «En el sitio» */
window.medPies = async function (seg = 4) {
  const g = window.__game, A = g.AL, T = g.THREE, v = new T.Vector3();
  const pts = [new T.Vector3(0, -6, -5.4), new T.Vector3(0, -5.9, 11.5), new T.Vector3(0, -6, 3)];
  const L = [], ank = [], last = [null, null];
  await new Promise(ok => { const t0 = performance.now(); const fr = () => { const row = [];
    for (let i = 0; i < 2; i++) { const sh = A.shoes[i]; sh.updateWorldMatrix(true, false);
      for (const p of pts) { v.copy(p).applyMatrix4(sh.matrixWorld); row.push([v.x, v.y, v.z]); }
      sh.getWorldPosition(v); if (last[i] != null) ank.push(Math.abs(v.y - last[i])); last[i] = v.y; }
    L.push(row); if (performance.now() - t0 < seg * 1000) requestAnimationFrame(fr); else ok(); }; requestAnimationFrame(fr); });
  const ys = L.flatMap(r => r.map(q => q[1])).sort((a, b) => a - b), gy = ys[Math.floor(.02 * ys.length)], ep = [];
  for (let k = 0; k < 6; k++) { let s0 = null, n = 0, lq = null, mx = 0; for (const r of L) { const q = r[k]; if (q[1] - gy < .15) { if (!s0) { s0 = q; n = 0; mx = 0; } n++; mx = Math.max(mx, Math.hypot(q[0] - s0[0], q[2] - s0[2])); } else { if (s0 && n > 2) ep.push(mx); s0 = null; } } }
  ep.sort((a, b) => a - b); ank.sort((a, b) => a - b);
  return { apoyos: ep.length, max: +(ep[ep.length - 1] || 0).toFixed(2), p90: +(ep[Math.floor(.9 * ep.length)] || 0).toFixed(2), media: +(ep.reduce((s, x) => s + x, 0) / Math.max(1, ep.length)).toFixed(2), tobilloMax: +(ank[ank.length - 1] || 0).toFixed(2) };
};
/* dónde resbala al arrancar: cada apoyo con su momento (s desde el clic), velocidad, punto de la suela (0 talón, 1 bola, 2 medio) y pie */
window.dondeArr = async function () { const clk = x => [...document.querySelectorAll('#tlan button')].find(b => b.textContent.includes(x)).click(), w = ms => new Promise(r => setTimeout(r, ms));
  const g = window.__game, A = g.AL, T = g.THREE, v = new T.Vector3(), pts = [new T.Vector3(0, -6, -5.4), new T.Vector3(0, -5.9, 11.5), new T.Vector3(0, -6, 3)];
  clk('Correr'); await w(3000); clk('Frenar'); await w(2500); clk('Arrancar'); const L = [], t0 = performance.now();
  await new Promise(ok => { const fr = () => { const row = []; for (let i = 0; i < 2; i++) { const sh = A.shoes[i]; sh.updateWorldMatrix(true, false); for (const p of pts) { v.copy(p).applyMatrix4(sh.matrixWorld); row.push([v.x, v.y, v.z]); } }
    L.push({ t: (performance.now() - t0) / 1000, sp: g.P.speed, w: g.P.w, row }); if (performance.now() - t0 < 2500) requestAnimationFrame(fr); else ok(); }; requestAnimationFrame(fr); });
  const ys = L.flatMap(r => r.row.map(q => q[1])).sort((a, b) => a - b), gy = ys[Math.floor(.02 * ys.length)], ep = [];
  for (let k = 0; k < 6; k++) { let s0 = null, mx = 0, n = 0; for (const r of L) { const q = r.row[k]; if (q[1] - gy < .15) { if (!s0) { s0 = { q, t: r.t, sp: r.sp, w: r.w }; mx = 0; n = 0; } n++; mx = Math.max(mx, Math.hypot(q[0] - s0.q[0], q[2] - s0.q[2])); } else { if (s0 && n > 2) ep.push({ pie: k < 3 ? 'D' : 'I', punto: k % 3, t0: +s0.t.toFixed(2), t1: +r.t.toFixed(2), v0: +s0.sp.toFixed(0), v1: +r.sp.toFixed(0), w0: +s0.w.toFixed(2), resb: +mx.toFixed(2) }); s0 = null; } } }
  return ep.filter(e => e.resb > 1.2).sort((a, b) => b.resb - a.resb).slice(0, 6); };

window.repArr = async function (n = 4) { const clk = x => [...document.querySelectorAll('#tlan button')].find(b => b.textContent.includes(x)).click(), w = ms => new Promise(r => setTimeout(r, ms)); window.__rep = null; const r = [];
  for (let k = 0; k < n; k++) { clk('Correr'); await w(3000); clk('Frenar'); const f = await medPies(2.5); clk('Arrancar'); const a = await medPies(3); r.push({ fre: f.max, arr: a.max }); } window.__rep = r; return r; };
