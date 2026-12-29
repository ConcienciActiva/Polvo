// ============================================================
//  LA VOZ DE LA GUARDIANA — todo generado aquí, sin archivos (como el resto del juego).
//  Parte del canto real del tocororo («toco-toco-tocoro», gutural y hueco), bajado al tamaño de un ave gigante.
//  Las aves cantan con dos fuentes a la vez (la siringe): aquí van dos osciladores casi iguales, un formante que se abre con el pico,
//  aire y un golpecito de garganta que hace de «t». voz(ctx, salida) → { suena(evento, datos), vel, calla() }
//  Los eventos los manda valle-tocororo.js en el fotograma exacto de cada gesto (personaje.oye = suena).
// ============================================================
export function voz(ctx, salida) {
  const T = () => ctx.currentTime, rnd = (a, b) => a + Math.random() * (b - a), G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const F = (tipo, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b; };
  const bus = G(1), eco = G(.3), comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .18; bus.connect(comp); comp.connect(salida);
  /* el valle responde: una cola larga y oscura */
  { const n = ctx.sampleRate * 2.2 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += ((Math.random() * 2 - 1) - y) * (.55 - .42 * u); d[i] = y * Math.pow(1 - u, 3.4) * (i < ctx.sampleRate * .018 ? 0 : 1); } } const cv = ctx.createConvolver(); cv.buffer = ir; eco.connect(cv); cv.connect(comp); }
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const onda = a => ctx.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)), HUECA = onda([0, 1, .34, .2, .09, .05, .02]), RONCA = onda([0, 1, .7, .55, .42, .3, .22, .16, .1, .07, .04]);
  const aire = (t, d) => { const s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.start(t, Math.random() * 1.8); s.stop(t + d + .05); return s; };
  const env = (p, t, pts) => { p.setValueAtTime(pts[0][1], t); for (const [dt, v] of pts.slice(1)) p.linearRampToValueAtTime(v, t + dt); };
  const curva = (p, t, d, vs) => { p.setValueAtTime(vs[0], t); vs.slice(1).forEach((v, i) => p.exponentialRampToValueAtTime(Math.max(1, v), t + d * (i + 1) / (vs.length - 1))); };
  const a = (n, ...r) => { let x = n; for (const m of r) { x.connect(m); x = m; } return x; };

  /* golpecito seco: garganta, pico o uña */
  function golpe(t, f, g, d = .022) { const e = G(0), b = F('bandpass', f, 3.5); env(e.gain, t, [[0, 0], [.0015, g], [d, 0]]); a(aire(t, d), b, e, bus); e.connect(eco); }
  /* una sílaba: f = recorrido del tono · boca 0…1 · trino = ronroneo en Hz */
  function silaba(t, d, f, { g = .3, boca = .6, trino = 0, hondo = .4, onda: on = HUECA, t_ = .25, sopla = .05, ataque = .016, eco: ec = 1 } = {}) {
    d /= V.vel; const m = G(0), form = F('lowpass', 700, 2.2), pecho = F('peaking', 520, 1.4), sal = Math.min(.12, d * .42); pecho.gain.value = 5; const tr = G(1);
    env(m.gain, t, [[0, 0], [ataque, g], [ataque + d * .25, g * .86], [Math.max(ataque + d * .3, d - sal), g * .74], [d, 0]]);
    curva(form.frequency, t, d, [620, 900 + 1500 * boca, 760 + 900 * boca, 560]);
    for (const [k, v] of [[1, .62], [1.0065, .42], [.5, hondo]]) { const o = ctx.createOscillator(), gg = G(v); k === .5 ? (o.type = 'sine') : o.setPeriodicWave(on); curva(o.frequency, t, d, f.map(x => x * k)); a(o, gg, pecho); o.start(t); o.stop(t + d + .03);
      if (trino) { const l = ctx.createOscillator(), lg = G(f[0] * k * .022); l.frequency.value = trino * V.vel; a(l, lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + .03); } }
    if (trino) { const l = ctx.createOscillator(), lg = G(0); l.frequency.value = trino * V.vel; env(lg.gain, t, [[0, 0], [d * .3, .3], [d, .44]]); tr.gain.value = .62; a(l, lg); lg.connect(tr.gain); l.start(t); l.stop(t + d + .03); }
    a(pecho, form, tr, m, bus); const e = G(ec); m.connect(e); e.connect(eco);
    const s = G(sopla), sf = F('bandpass', f[0] * 3.1, .9); a(aire(t, d), sf, s, m);
    if (t_) golpe(t, 1150, t_ * g); }
  /* pasada de aire: la frecuencia sube y baja con la velocidad del ala */
  function pasa(t, d, fs, g, { q = .8, pico = .4, alto = 0, tipo = 'bandpass' } = {}) { d /= V.vel; const e = G(0), f = F(tipo, fs[0], q); curva(f.frequency, t, d, fs); env(e.gain, t, [[0, 0], [d * pico, g], [d, 0]]); a(aire(t, d), f, e, bus); const r = G(.35); e.connect(r); r.connect(eco);
    if (alto) { const e2 = G(0), h = F('highpass', 2600), l = ctx.createOscillator(), lg = G(alto * .5); l.frequency.value = 34; env(e2.gain, t, [[0, 0], [d * pico, alto], [d * .9, 0]]); a(l, lg); const am = G(1); lg.gain.value = .5; lg.connect(am.gain); l.start(t); l.stop(t + d); a(aire(t, d), h, F('lowpass', 7000), am, e2, bus); } }
  const bombo = (t, f, g, d = .2) => { const o = ctx.createOscillator(), e = G(0); curva(o.frequency, t, d, [f, f * .55]); env(e.gain, t, [[0, 0], [.014, g], [d, 0]]); a(o, e, bus); o.start(t); o.stop(t + d + .02); };
  /* plumas que se rozan: muchos granitos sueltos, nunca un siseo continuo */
  function roce(t, d, g, n, cad = 0) { d /= V.vel; for (let i = 0; i < n; i++) { const u = (i + Math.random()) / n, k = Math.sin(u * Math.PI), am = cad ? .35 + .65 * Math.abs(Math.sin(u * d * cad)) : 1, e = G(0), dd = rnd(.014, .05), t1 = t + u * d; env(e.gain, t1, [[0, 0], [dd * .3, g * k * am * rnd(.4, 1)], [dd, 0]]); a(aire(t1, dd), F('bandpass', rnd(1500, 5200), 1.1), e, bus); } }

  /* el canto: to-co · to-co · to-co-rooo. Cada repetición sale un poco distinta */
  let tono = 1; const RE = 392, SI = 311;
  const CANTO = [
    (t, k) => silaba(t, .16, [RE * k * .96, RE * k * 1.04, RE * k], { g: .27, boca: .55 }), (t, k) => silaba(t, .17, [SI * k * 1.05, SI * k, SI * k * .93], { g: .25, boca: .4, t_: .18 }),
    (t, k) => silaba(t, .16, [RE * k * .97, RE * k * 1.05, RE * k], { g: .3, boca: .6 }), (t, k) => silaba(t, .17, [SI * k * 1.05, SI * k, SI * k * .93], { g: .27, boca: .45, t_: .18 }),
    (t, k) => silaba(t, .15, [RE * k, RE * k * 1.1, RE * k * 1.06], { g: .33, boca: .7 }), (t, k) => silaba(t, .16, [SI * k * 1.06, SI * k * 1.02, SI * k * 1.05], { g: .3, boca: .55, t_: .18 }),
    (t, k) => silaba(t, .5, [SI * k * 1.1, RE * k * .98, SI * k * .98, SI * k * .84], { g: .36, boca: .95, trino: 25, t_: 0, sopla: .08, ataque: .03 })];
  const EV = {
    nota(t, { i }) { if (i === 0) tono = rnd(.975, 1.03); CANTO[i](t, tono); },
    duda(t, { i }) { silaba(t, .13, i ? [350, 470, 540] : [330, 400, 430], { g: .2, boca: .4, hondo: .25, t_: .3 }); },
    arrullo(t) { silaba(t, .95, [196, 233, 220, 175], { g: .24, boca: .15, trino: 17, hondo: .7, t_: 0, ataque: .12 }); },
    grito(t) { const o = { onda: RONCA, boca: 1, hondo: .6, t_: .3, sopla: .16, ataque: .05 }; silaba(t, 1.15, [210, 392, 370, 330, 220], { ...o, g: .4, trino: 31 }); silaba(t + .03, 1.05, [315, 588, 555, 495, 330], { ...o, g: .15, trino: 31, hondo: 0 }); bombo(t, 90, .3, .5); },
    ala(t, { f = 1 }) { pasa(t, .44, [150, 620, 190], .62 * f, { pico: .5, alto: .05 * f }); bombo(t + .14 / V.vel, 74, .42 * f, .22); },
    sube(t, { f = 1 }) { pasa(t, .32, [420, 900, 500], .13 * f, { q: 1.2, alto: .03 * f }); },
    abre(t, { f = 1 }) { pasa(t, .55, [240, 1100, 420], .42 * f, { pico: .55, alto: .06 * f }); roce(t, .5, .14 * f, 22); bombo(t + .34 / V.vel, 66, .3 * f, .3); },
    cierra(t, { f = 1 }) { pasa(t, .45, [700, 420, 200], .24 * f, { pico: .3 }); roce(t + .1, .5, .13 * f, 20); },
    aire(t) { pasa(t, 2.4, [260, 480, 380, 250], .15, { q: .7, pico: .5 }); },
    paso(t, { f = 1 }) { bombo(t, 82, .2 * f, .11); golpe(t, 1500, .16 * f, .012); golpe(t + rnd(.012, .03), 2100, .1 * f, .01); },
    peina(t) { roce(t, .16, .3, 7); if (Math.random() < .5) golpe(t, 1900, .06, .012); },
    ahueca(t) { roce(t, .55, .26, 22); },
    sacude(t) { roce(t, 1.15, .6, 90, 41); pasa(t, 1.1, [500, 900, 600], .1, { q: .6 }); },
    respira(t, { i }) { pasa(t, 2.3, i ? [420, 300, 190] : [260, 380, 460], i ? .075 : .05, { q: 1.6, pico: .45 }); if (i) silaba(t + .2, 1.2, [118, 110, 98], { g: .05, boca: 0, trino: 14, t_: 0, ataque: .3, hondo: .2 }); } };
  const V = { vel: 1, despierta() { if (ctx.state !== 'running') ctx.resume(); }, vol: bus.gain, eventos: Object.keys(EV), suena(ev, d = {}, cuando) { if (EV[ev]) EV[ev]((cuando === undefined ? T() : cuando) + .004, d); }, calla() { bus.gain.setTargetAtTime(0, T(), .04); eco.gain.setTargetAtTime(0, T(), .04); setTimeout(() => comp.disconnect(), 400); } };
  return V;
}
