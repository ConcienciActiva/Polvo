// ============================================================
//  TALLER · ANIMALES PEQUEÑOS — mariposas, libélula, cocuyo, grillo, bibijagua, chipojo, cotorra y cuervo, sueltos y vivos en el estudio.
//   - Cada uno tiene su propio cuerpo, con esqueleto: valle-insectos.js (mariposas, libélula, cocuyo, grillo, bibijagua), valle-chipojo.js,
//     valle-cuervo.js, valle-ranita.js y valle-cotorra.js. Aquí solo se les ponen la voz y el encuadre. En el valle siguen los de valle-bichos.js.
//  +z = hacia donde mira · suelo en y = 0 · medidas del juego (el alien mide unas 48)
// ============================================================
const V_ = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()), PI = Math.PI;
/* ---------- sus voces: las mismas notas que en el juego (chirrido, graznido lejano y «¡cra!») ---------- */
function voz(c, salida) { const out = c.createGain(); out.gain.value = 1; out.connect(salida); let ruido = null;
  const nota = (t, d, f0, f1, tipo, g) => { const o = c.createOscillator(), q = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + Math.min(.01, d * .25)); q.gain.linearRampToValueAtTime(0, t + d); o.connect(q); q.connect(out); o.start(t); o.stop(t + d + .02); };
  const soplo = (t, d, f, g) => { if (!ruido) { ruido = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const a = ruido.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), b = c.createBiquadFilter(), q = c.createGain(); s.buffer = ruido; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3; q.gain.setValueAtTime(g, t); q.gain.linearRampToValueAtTime(0, t + d); s.connect(b); b.connect(q); q.connect(out); s.start(t); s.stop(t + d); };
  const S = { posa(t) { soplo(t, .04, 3200, .012); },
    /* zumbido de alas (libélula), mordisco, resorte del cocuyo, tijera de la bibijagua, papada y trago del chipojo */
    zumba(t) { for (let k = 0; k < 9; k++) soplo(t + k * .034, .03, 240 + 30 * (k % 3), .07); nota(t, .3, 175, 130, 'triangle', .035); }, chasca(t) { soplo(t, .025, 2100, .09); nota(t, .03, 760, 260, 'triangle', .05); },
    clic(t) { nota(t, .018, 2600, 900, 'square', .05); soplo(t, .02, 3600, .1); }, corta(t) { soplo(t, .045, 3000, .035); soplo(t + .07, .03, 2300, .025); }, papada(t) { soplo(t, .16, 520, .05); nota(t + .02, .12, 190, 260, 'sine', .035); }, traga(t) { nota(t, .09, 330, 120, 'sine', .07); nota(t + .1, .07, 210, 100, 'sine', .05); },
    grillo(t) { for (let k = 0; k < 3; k++) nota(t + k * .055, .034, 4500, 4480, 'sine', .035); },
    /* loro que habla: una sierra pasada por la «boca» de cada vocal (a e i o u). n = la vieja, más grave; f casi cero = cuchicheo */
    silaba(t, d) { const F = [[800, 1300], [500, 1900], [340, 2300], [520, 950], [380, 820]][d.v % 5], k = d.n ? 1 : 1.5, D = Math.max(.07, d.d); if (d.f < .01) { soplo(t, D, F[1], .05); soplo(t, D * .7, F[0], .03); return; } const p = (d.n ? 235 : 640) * d.f, q = c.createGain(), o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * .9, t); o.frequency.linearRampToValueAtTime(p * 1.14, t + D * .35); o.frequency.linearRampToValueAtTime(p * .88, t + D); l.frequency.value = d.n ? 38 : 60; lg.gain.value = p * .05; l.connect(lg); lg.connect(o.frequency);
      for (const [f, g] of [[F[0] * k, 1], [F[1] * k, .55], [3100 * k, .16]]) { const b = c.createBiquadFilter(), e = c.createGain(); b.type = 'bandpass'; b.Q.value = 6; b.frequency.setValueAtTime(f * .85, t); b.frequency.linearRampToValueAtTime(f, t + D * .4); e.gain.value = g; o.connect(b); b.connect(e); e.connect(q); } q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(d.n ? .15 : .075, t + .018); q.gain.setValueAtTime(d.n ? .15 : .075, t + D * .6); q.gain.linearRampToValueAtTime(0, t + D); q.connect(out); for (const x of [o, l]) { x.start(t); x.stop(t + D + .02); } },
    ja(t, d) { soplo(t, .05, 1400, .05); S.silaba(t + .03, { f: d.f, v: 0, d: .12, n: d.n }); },
    grito(t, d) { const D = .26, p = d.n ? 620 : 1250, q = c.createGain(), tr = c.createGain(), l = c.createOscillator(), lg = c.createGain(), b = c.createBiquadFilter(), o = c.createOscillator(); b.type = 'bandpass'; b.frequency.value = p * 2.4; b.Q.value = 1.4; o.type = 'sawtooth'; o.frequency.setValueAtTime(p * .8, t); o.frequency.linearRampToValueAtTime(p * 1.25, t + .07); o.frequency.linearRampToValueAtTime(p * .75, t + D); tr.gain.value = .65; l.type = 'square'; l.frequency.value = 88; lg.gain.value = .35; l.connect(lg); lg.connect(tr.gain); o.connect(b); b.connect(tr); tr.connect(q); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.09, t + .02); q.gain.linearRampToValueAtTime(0, t + D); q.connect(out); for (const x of [o, l]) { x.start(t); x.stop(t + D + .02); } },
    muerde(t) { soplo(t, .05, 1100, .09); soplo(t + .06, .05, 700, .07); nota(t, .04, 300, 150, 'triangle', .05); }, suelta(t) { nota(t + .16, .05, 240, 130, 'sine', .06); }, garra(t) { soplo(t, .05, 2600, .05); }, idea(t, d) { const f = d.n ? 1050 : 1900; nota(t, .1, f, f * 1.1, 'sine', .05); nota(t + .13, .2, f * 1.45, f * 1.7, 'sine', .06); }, ritmo(t) { soplo(t, .06, 5200, .03); }, aire(t) { soplo(t, .3, 500, .03); },
    /* «¡cra!»: garganta rasposa (dos sierras que se pelean y tiemblan) por una boca que se abre y se cierra */
    cuervo(t) { const D = .34, q = c.createGain(), tr = c.createGain(), l = c.createOscillator(), lg = c.createGain(), v = Math.random() * .08; tr.gain.value = .6; l.type = 'square'; l.frequency.value = 74; lg.gain.value = .4; l.connect(lg); lg.connect(tr.gain); for (const [f, g] of [[1150, 1], [1750, .7], [2900, .3]]) { const b = c.createBiquadFilter(), k = c.createGain(); b.type = 'bandpass'; b.Q.value = 4; b.frequency.setValueAtTime(f * .8, t); b.frequency.linearRampToValueAtTime(f * 1.08, t + .09); b.frequency.linearRampToValueAtTime(f * .78, t + D); k.gain.value = g; tr.connect(b); b.connect(k); k.connect(q); }
      for (const d of [1, 1.018]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(430 * d * (1 + v), t); o.frequency.linearRampToValueAtTime(510 * d * (1 + v), t + .07); o.frequency.linearRampToValueAtTime(350 * d, t + D); o.connect(tr); o.start(t); o.stop(t + D + .02); } l.start(t); l.stop(t + D + .02);
      q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.16, t + .035); q.gain.setValueAtTime(.16, t + D * .6); q.gain.linearRampToValueAtTime(0, t + D); q.connect(out); soplo(t, D * .8, 1500, .05); },
    /* píos finísimos: en una rana de un centímetro la garganta es diminuta */
    ranita(t) { const f = 5000 + Math.random() * 500; nota(t, .05, f, f * 1.1, 'sine', .045); nota(t + .004, .03, f * 2, f * 2.1, 'sine', .008); }, lengua(t) { nota(t, .05, 700, 1700, 'triangle', .05); soplo(t + .07, .03, 1500, .04); }, brinco(t) { soplo(t, .09, 700, .05); }, cae(t) { nota(t, .05, 190, 110, 'sine', .07); soplo(t, .04, 900, .04); },
    pico(t) { nota(t, .03, 900, 420, 'triangle', .07); soplo(t, .03, 2400, .05); }, ala(t) { soplo(t, .16, 420, .07); }, sacude(t) { for (let k = 0; k < 7; k++) soplo(t + k * .14, .09, 700 + 90 * (k % 2), .05); }, paso(t) { soplo(t, .03, 1800, .012); } };
  return { vel: 1, despierta() { if (c.state !== 'running') c.resume(); }, suena(ev, d) { if (S[ev]) S[ev](c.currentTime + .01, d || {}); }, calla() { out.gain.setTargetAtTime(0, c.currentTime, .03); setTimeout(() => out.disconnect(), 300); } }; }

export async function cargar(THREE) {
  const [VIN, VCH, VCT, VCU, VRA, VCO] = await Promise.all([import('./valle-insectos.js' + V_), import('./valle-chipojo.js' + V_), import('./valle-cotorra.js' + V_), import('./valle-cuervo.js' + V_), import('./valle-ranita.js' + V_), import('./valle-companera.js' + V_)]);

/* las cotorras (valle-cotorra.js): la cotorrita, la mitad que el cuervo; y la cotorra vieja, un personaje casi tan alto como el alien */
  function cotorra(npc) { const m = VCT.cotorra(THREE, npc); return Object.assign(m, { voz, marco: npc ? { ty: 21, dist: 122, ancho: { ty: 24, dist: 290 }, de: ['anda', 'vuela', 'planea', 'salta'], junto: { x: 52, z: 0, ty: 26, dist: 165 } } : { ty: 6.4, dist: 39, ancho: { ty: 11, dist: 98 }, de: ['anda', 'vuela', 'planea', 'salta', 'trepa'], junto: { x: 34, z: 6, ty: 24, dist: 140 } } }); }

  /* el cuervo: mide la mitad que el alien; al andar, brincar y volar se mueve por el estudio */
  function cuervo() { const m = VCU.cuervo(THREE); return Object.assign(m, { voz, marco: { ty: 12, dist: 74, ancho: { ty: 13, dist: 175 }, de: ['anda', 'brinca', 'vuela', 'planea', 'salta'], junto: { x: 46, z: 0, ty: 24, dist: 150 } } }); }

  /* la ranita: con el alien es diminuta y vive encima de él (valle-companera.js); sola se ve grande */
  function ranita() { const m = VRA.ranita(THREE); return Object.assign(m, { voz, marco: { ty: 11, dist: 88, ancho: { ty: 15, dist: 170 }, de: ['anda', 'brinca', 'salta'], junto: {} }, companera: o => VCO.companera(THREE, m, o) }); }

  /* los pequeños rehechos (valle-insectos.js): conservan el tamaño que tienen en el valle; aquí se acerca la cámara */
  const NUEVOS = {
    mariposa: q => [VIN.mariposa(THREE, q), { ty: 11.4, dist: 31, ancho: { ty: 13, dist: 64 }, de: ['viva', 'vuela'], junto: { x: 34, z: 8, ty: 24, dist: 135 } }],
    libelula: () => [VIN.libelula(THREE), { ty: 9.4, dist: 18, ancho: { ty: 11, dist: 66 }, de: ['viva', 'flota', 'carrera', 'caza'], junto: { x: 36, z: 8, ty: 24, dist: 135 } }],
    cocuyo: () => [VIN.cocuyo(THREE), { ty: .8, dist: 10, ancho: { ty: 5, dist: 46 }, de: ['viva', 'vuela', 'clic', 'anda'], junto: { x: 32, z: 8, ty: 24, dist: 135 } }],
    grillo: () => [VIN.grillo(THREE), { ty: 1.2, dist: 14, ancho: { ty: 3, dist: 48 }, de: ['viva', 'salta', 'anda'], junto: { x: 34, z: 8, ty: 24, dist: 135 } }],
    bibijagua: () => [VIN.bibijagua(THREE), { ty: 1, dist: 9, ancho: { ty: 1.4, dist: 30 }, de: ['viva', 'carga', 'anda'], junto: { x: 30, z: 8, ty: 24, dist: 135 } }],
    lagartija: () => [VCH.chipojo(THREE, VIN.kit), { ty: 1.6, dist: 25, ancho: { ty: 6, dist: 58 }, de: ['viva', 'anda', 'corre', 'caza', 'tronco'], junto: { x: 34, z: 10, ty: 24, dist: 135 } }] };
  function nuevo(k) { const [f, q] = k.split('_'), [m, marco] = NUEVOS[f](q); return Object.assign(m, { voz, marco }); }

  function vivo(k) { if (NUEVOS[k.split('_')[0]]) return nuevo(k); if (k === 'cuervo') return cuervo(); if (k === 'ranita') return ranita(); if (k === 'cotorra' || k === 'cotorravieja') return cotorra(k !== 'cotorra'); }
  return { vivo }; }
