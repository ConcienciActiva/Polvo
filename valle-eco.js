// ============================================================
//  EL ECOSISTEMA DEL VALLE: poblaciones que se regulan solas
//  El valle se parte en zonas (celdas de F.celda m). Cada zona lleva la cuenta de:
//    G  hierba (0–1)       · crece más donde hay humedad; los grillos se la comen
//    C  grillos (Cn ninfas, Ce huevos en la tierra) · ponen sobre todo de noche y si hay comida y sitio
//    L  chipojos (Ln crías, Le huevos)             · necesitan troncos; comen grillos de día; crían si van bien comidos
//  Reglas como en la vida real: comida → crías; demasiados → menos crías y más muertes; los que pasan hambre mueren antes;
//  sobran grillos → los chipojos crían → bajan los grillos → los chipojos pasan hambre → vuelven a subir los grillos.
//  Los grillos se reparten a las zonas vecinas con hierba; los chipojos jóvenes buscan troncos libres.
//  Cerca del alien las cuentas se convierten en bichos de verdad (valle-bichos.js); lejos solo son números.
//  El tiempo va en horas de juego (1 h = 20 s). Se guarda en el navegador y sigue donde lo dejaste.
// ============================================================
export function eco({ V, SPOTS, F }) {
  const { inRect, riverD, riverW, MOG, mogQ, moist } = V._;
  const S = F.celda, NX = Math.ceil(160 / S), NY = Math.ceil(110 / S), cells = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const grassy = (x, y) => inRect(x, y) && !V.blockedM(x, y) && V.trailD(x, y) > 1.2 && riverD(x, y).d > riverW(riverD(x, y).x) + 1.5 && !MOG.some(m => mogQ(m, x, y) < 1.05);
  /* cómo es cada zona: cuánta hierba tiene, cómo de húmeda es y cuántos troncos hay */
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let gN = 0, w = 0, N = 0;
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const x = (i + (a + .5) / 5) * S, y = (j + (b + .5) / 5) * S; N++; if (grassy(x, y)) { gN++; w += moist(x, y); } }
    cells.push({ i, j, x: (i + .5) * S, y: (j + .5) * S, gras: gN / N, wet: gN ? w / gN : 0, perch: 0, G: 1, C: 0, Cn: 0, Ce: 0, L: 0, Ln: 0, Le: 0, food: 1 }); }
  const cellAt = (x, y) => { const i = Math.floor(x / S), j = Math.floor(y / S); return i >= 0 && j >= 0 && i < NX && j < NY ? cells[j * NX + i] : null; };
  for (const k of Object.keys(F.troncos)) for (const s of (SPOTS[k] || [])) { const c = cellAt(s.x, s.y); if (c) c.perch++; }
  for (const c of cells) { c.Kc = 70 * c.gras * (.6 + .6 * c.wet); c.Kl = c.perch * 1.6 + (c.gras > .5 ? .25 : 0);
    c.nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => cellAt((c.i + a + .5) * S, (c.j + b + .5) * S)).filter(Boolean); }
  function fresh() { for (const c of cells) { c.G = 1; c.C = c.Kc * .5; c.Cn = 0; c.Ce = c.Kc * .1; c.L = Math.min(c.Kl, c.perch * .8) * (c.Kc > 5 ? 1 : .3); c.Ln = 0; c.Le = 0; c.food = 1; } }

  /* ---------- un paso del reloj (dt en horas, hour = hora del día) ---------- */
  const dC = new Float32Array(cells.length), dL = new Float32Array(cells.length);
  function sub(dt, hour) { const day = hour > 7 && hour < 18, night = hour > 19 || hour < 5.5;
    dC.fill(0); dL.fill(0);
    cells.forEach((c, ci) => { if (c.Kc <= 0 && c.C < .01 && c.L < .01) return; const Kc = Math.max(.1, c.Kc), Kl = Math.max(.05, c.Kl);
      /* hierba: vuelve a crecer (más si hay agua) y los grillos la mordisquean */
      c.G = clamp(c.G + dt * (.04 * (1 - c.G) * (.5 + c.wet) - .0002 * c.C / Math.max(.08, c.gras)), .05, 1);
      /* grillos: ponen huevos (de noche mucho más), nacen ninfas a las ~16 h, crecen en ~30 h, mueren de viejos, de hambre o apretados */
      const adC = Math.max(0, c.C - c.Cn), lay = dt * .05 * (night ? 2 : .3) * adC * c.G * Math.max(0, 1 - c.C / Kc);
      c.Ce += lay; const hatch = c.Ce * dt / 16; c.Ce -= hatch; c.C += hatch; c.Cn += hatch; c.Cn -= c.Cn * dt / 30;
      const dieC = c.C * dt * (.008 + .01 * c.C / Kc + .02 * (1 - c.G));
      /* chipojos: de día cazan (como mucho uno por hora cada uno, menos si cuesta encontrarlos) */
      const eat = day ? Math.min(c.C * .5, dt * c.L * c.C / (c.C + 20)) : 0, f0 = c.C;
      c.C = Math.max(0, c.C - dieC - eat); c.Cn = f0 > 0 ? c.Cn * c.C / f0 : 0;
      if (day) { const need = dt * c.L * .45, alt = dt * c.L * .2; c.food += ((need > 1e-6 ? clamp((eat + alt) / need, 0, 2) : 1) - c.food) * clamp(dt * .1, 0, 1); }   /* el hambre se mide en las horas que cazan; además de grillos pillan moscas y hormigas (alt) */
      /* bien comidos y con sitio en los troncos → ponen; el huevo tarda ~40 h; la cría tarda ~5 días en hacerse adulta */
      const adL = Math.max(0, c.L - c.Ln), layL = dt * .006 * adL * clamp((c.food - .5) * 2, 0, 1) * Math.max(0, 1 - c.L / Kl);
      c.Le += layL; const hatchL = c.Le * dt / 40; c.Le -= hatchL; c.L += hatchL; c.Ln += hatchL; c.Ln -= c.Ln * dt / 120;
      const dieL = c.L * dt * (.0015 + .01 * Math.max(0, .8 - c.food) + .003 * Math.max(0, c.L / Kl - 1)), l0 = c.L; c.L = Math.max(0, c.L - dieL); c.Ln = l0 > 0 ? c.Ln * c.L / l0 : 0;
      /* se reparten: grillos a las zonas con hierba de al lado, chipojos jóvenes a troncos con sitio */
      const kSum = c.nb.reduce((a, n) => a + n.Kc, 0); if (kSum > 0) { const m = c.C * dt * .03; dC[ci] -= m; c.nb.forEach(n => dC[n.j * NX + n.i] += m * n.Kc / kSum); }
      if (c.L > Kl * .8) { const room = c.nb.map(n => Math.max(0, n.Kl - n.L)), rs = room.reduce((a, b) => a + b, 0); if (rs > 0) { const m = c.L * dt * .005; dL[ci] -= m; c.nb.forEach((n, k) => dL[n.j * NX + n.i] += m * room[k] / rs); } } });
    cells.forEach((c, ci) => { c.C = Math.max(0, c.C + dC[ci]); c.L = Math.max(0, c.L + dL[ci]); c.Cn = Math.min(c.Cn, c.C); c.Ln = Math.min(c.Ln, c.L); }); }
  const hist = []; let clock = 0, lastRec = -1;
  function tot() { const t = { C: 0, Cn: 0, Ce: 0, L: 0, Ln: 0, Le: 0, G: 0, gw: 0 }; for (const c of cells) { t.C += c.C; t.Cn += c.Cn; t.Ce += c.Ce; t.L += c.L; t.Ln += c.Ln; t.Le += c.Le; t.G += c.G * c.gras; t.gw += c.gras; } t.G /= t.gw || 1; return t; }
  function step(h, hour) { let left = Math.min(h, 24 * 30), el = 0; while (left > 1e-6) { const dt = Math.min(.25, left); sub(dt, (hour + el) % 24); left -= dt; el += dt; clock += dt;
      if (Math.floor(clock) !== lastRec) { lastRec = Math.floor(clock); const t = tot(); hist.push([clock, t.C, t.L, t.G]); if (hist.length > 24 * 20) hist.shift(); } } }
  /* un bicho de verdad se come / se lleva uno de la cuenta */
  function take(c, k, n = 1) { if (!c) return; c[k] = Math.max(0, c[k] - n); if (k === 'C') c.Cn = Math.min(c.Cn, c.C); if (k === 'L') c.Ln = Math.min(c.Ln, c.L); }
  /* guardar y seguir donde se dejó */
  const KEY = 'valleEco:' + F.nombre + ':' + cells.length;
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ clock, c: cells.map(c => [c.G, c.C, c.Cn, c.Ce, c.L, c.Ln, c.Le, c.food].map(v => Math.round(v * 1000) / 1000)) })); } catch (e) {} }
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || !Array.isArray(d.c) || d.c.length !== cells.length || !d.c.every(a => Array.isArray(a) && a.length === 8 && a.every(Number.isFinite))) return false; clock = d.clock || 0;
      d.c.forEach((a, i) => { const c = cells[i]; [c.G, c.C, c.Cn, c.Ce, c.L, c.Ln, c.Le, c.food] = a; }); return true; } catch (e) { return false; } }
  function reset() { fresh(); hist.length = 0; clock = 0; lastRec = -1; save(); }
  if (!load()) fresh();
  return { cells, cellAt, step, take, tot, hist, save, reset, grassy, get clock() { return clock; }, S };
}
