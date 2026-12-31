// ============================================================
//  TALLER · ANIMALES PEQUEÑOS — mariposas, libélula, cocuyo, grillo, bibijagua, chipojo, cotorra y cuervo, sueltos y vivos en el estudio.
//   - El cuerpo (modelos/valle/valle.glb), el tamaño y el aleteo son los del valle: vienen de valle-bichos.js (ESPECIES, materialBicho).
//     Lo que se retoque allí se ve también aquí.
//   - El cuervo tiene su propio cuerpo, con esqueleto y plumas (valle-cuervo.js); aquí solo se le ponen la voz y el encuadre. La ranita (valle-ranita.js) y las cotorras (valle-cotorra.js), igual.
//   - Aquí solo están los gestos: cada uno dice dónde y cómo debe estar el animal (T) y él llega suave.
//  +z = hacia donde mira · suelo en y = 0 · medidas del juego (el alien mide unas 48)
// ============================================================
const V_ = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()), PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), cam = (a, b, k) => a + Math.atan2(sin(b - a), cos(b - a)) * k;
/* corre por un camino cerrado f(t) → [x, z] mirando hacia donde va */
const ruta = (T, f, t) => { const [x, z] = f(t), [x2, z2] = f(t + .02); T.x = x; T.z = z; T.yaw = Math.atan2(x2 - x, z2 - z); };
const ocho = (r, w) => t => [r * sin(t * w), r * .55 * sin(t * w * 2)], corro = (r, w) => t => [r * sin(t * w), r * cos(t * w)];

/* ---------- gestos: [clave, botón, (T, t, ev)] ; T = { x, y, z, yaw, pitch (+ = morro arriba), roll, s, e, k (prisa por llegar) } ---------- */
const MARI = { alto: 6, clips: [
  ['vuela', '🦋 Volar', (T, t) => { ruta(T, ocho(15, .85), t); const plan = t % 2.1 > 1.65; T.s = plan ? .55 : 0; T.y = 15 + 3.5 * sin(t * 5.3) + 4 * sin(t * 1.7) - (plan ? 2 : 0); T.pitch = .18 * sin(t * 5.3); T.roll = .25 * sin(t * 2.3); T.k = 6; }],
  ['posa', '🌼 Posada', (T, t) => { T.s = 1; T.yaw = .4 + .25 * sin(t * .5); T.k = 3; }]],
  viva: [['posa', 4.5], ['vuela', 9]], ancho: ['viva', 'vuela'], marco: { ty: 3, dist: 34 }, lejos: { ty: 13, dist: 82 }, junto: 36 };
const GESTOS = {
  mariposa_azufre: MARI, mariposa_naranja: MARI, mariposa_cebra: MARI,
  libelula: { clips: [
    ['flota', '🚁 Suspendida', (T, t) => { T.y = 15 + 1.6 * sin(t * 3.2); T.yaw = .5 + .8 * Math.round(sin(t * .9) * 1.4); T.k = 14; }],
    ['carrera', '💨 Carrera', (T, t) => { const c = t % 3.6, ida = c < 1.8, q = cl((c % 1.8 - .7) / .42), k = q * q * (3 - 2 * q), a = ida ? k : 1 - k; T.x = -20 + 40 * a; T.y = 15 + 1.2 * sin(t * 3.2); T.yaw = ida ? PI / 2 : -PI / 2; T.pitch = q > 0 && q < .75 ? -.24 : q >= .75 && c % 1.8 < 1.25 ? .2 : 0; T.k = 22; }]],
    viva: [['flota', 4], ['carrera', 7.2]], ancho: ['viva', 'carrera'], marco: { ty: 15, dist: 38 }, lejos: { ty: 15, dist: 82 }, junto: 38 },
  cocuyo: { clips: [
    ['vuela', '✨ Volar', (T, t) => { ruta(T, ocho(10, .75), t); T.y = 13 + 3 * sin(t * .9); T.pitch = .1; T.k = 5; }],
    ['posa', '🌿 Posado', (T, t) => { T.s = .92; T.y = .55; T.yaw = .5 + .2 * sin(t * .6); T.k = 3; }]],
    viva: [['vuela', 9], ['posa', 4]], ancho: ['viva', 'vuela'], marco: { ty: 1, dist: 20 }, lejos: { ty: 12, dist: 58 }, junto: 32 },
  grillo: { clips: [
    ['canta', '🎵 Cantar', (T, t, ev) => { T.yaw = .5; const c = t % 1.25; if (ev(0, 1.25)) ev.oye('grillo'); T.roll = c < .24 ? .09 * sin(t * 85) : 0; T.k = 40; }],
    ['salta', '⤴️ Saltar', (T, t) => { const c = t % 1.7, n = Math.floor(t / 1.7) % 2, prep = cl(c / .16), q = cl((c - .16) / .42), a = n ? 1 - q : q; T.x = -13 + 26 * a; T.yaw = n ? -PI / 2 : PI / 2; T.y = 15 * sin(q * PI); T.pitch = q > 0 && q < 1 ? .5 - 1 * q : c < .16 ? .3 * prep : 0; T.k = q > 0 && q < 1 ? 400 : 24; }],
    ['quieto', '🧍 Quieto', (T, t) => { T.yaw = .5 + .5 * Math.floor(t / 3 % 2); T.k = 9; }]],
    viva: [['canta', 5], ['salta', 5.1], ['quieto', 3]], ancho: ['viva', 'salta'], marco: { ty: 1, dist: 24 }, lejos: { ty: 6, dist: 56 }, junto: 34, pide: 'canta' },
  bibijagua: { clips: [
    ['anda', '🚶 Andar', (T, t) => { ruta(T, corro(5, 1.8), t); T.roll = .12 * sin(t * 16); T.k = 14; }],
    ['para', '🧍 Quieta', (T, t) => { T.yaw = .5 + .35 * Math.round(sin(t * 1.1)); T.k = 6; }]],
    viva: [['anda', 7], ['para', 2]], ancho: ['viva', 'anda'], marco: { ty: 1, dist: 10 }, lejos: { ty: 1.5, dist: 24 }, junto: 26 },
  lagartija: { clips: [
    ['quieta', '🧍 Quieta', (T, t) => { T.y = .9; T.yaw = .6; T.k = 8; }],
    ['papada', '❤️ Papada', (T, t) => { const k = cl((t % 2.6) / 1.6), a = sin(k * PI); T.y = .9 + 1.4 * a * Math.max(0, sin(k * PI * 6)); T.yaw = .9; T.pitch = .32 * a; T.e = sin(cl(k * 1.15) * PI); T.k = 26; }],
    ['corre', '💨 Correr', (T, t) => { ruta(T, corro(15, 3.4), t); T.y = .9; T.s = 1; T.k = 20; }]],
    viva: [['quieta', 2], ['papada', 5.2], ['corre', 3.7]], ancho: ['viva', 'corre'], marco: { ty: 2, dist: 38 }, lejos: { ty: 3, dist: 78 }, junto: 38 },
};

/* ---------- sus voces: las mismas notas que en el juego (chirrido, graznido lejano y «¡cra!») ---------- */
function voz(c, salida) { const out = c.createGain(); out.gain.value = 1; out.connect(salida); let ruido = null;
  const nota = (t, d, f0, f1, tipo, g) => { const o = c.createOscillator(), q = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + Math.min(.01, d * .25)); q.gain.linearRampToValueAtTime(0, t + d); o.connect(q); q.connect(out); o.start(t); o.stop(t + d + .02); };
  const soplo = (t, d, f, g) => { if (!ruido) { ruido = c.createBuffer(1, c.sampleRate * .5, c.sampleRate); const a = ruido.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), b = c.createBiquadFilter(), q = c.createGain(); s.buffer = ruido; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3; q.gain.setValueAtTime(g, t); q.gain.linearRampToValueAtTime(0, t + d); s.connect(b); b.connect(q); q.connect(out); s.start(t); s.stop(t + d); };
  const S = { grillo(t) { for (let k = 0; k < 3; k++) nota(t + k * .055, .034, 4500, 4480, 'sine', .035); },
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
  const [VV, VBI, VCT, VCU, VRA, VCO] = await Promise.all([import('./valle-vida.js' + V_), import('./valle-bichos.js' + V_), import('./valle-cotorra.js' + V_), import('./valle-cuervo.js' + V_), import('./valle-ranita.js' + V_), import('./valle-companera.js' + V_)]), MODS = await VV.cargar(THREE), U = 30;
  const tonos = L => { const t = new THREE.DataTexture(new Uint8Array(L.flatMap(v => [v, v, v, 255])), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }, GMt = tonos([105, 185, 232]), GM = tonos([105, 185, 255]);

  /* bicho del valle: una sola copia de la malla con instancias, con sus alas, su papada y sus faroles */
  function insecto(k) { const [sc, o] = VBI.ESPECIES[k], G = MODS[k][0].clone().scale(U * sc, U * sc, U * sc), uTime = { value: 0 }, NIGHT = { value: .45 };
    const aS = new THREE.InstancedBufferAttribute(new Float32Array(1), 1), aE = new THREE.InstancedBufferAttribute(new Float32Array(1), 1); G.setAttribute('aS', aS); G.setAttribute('aE', aE);
    const m = VBI.materialBicho({ THREE, GMt, uTime, NIGHT }, o), im = new THREE.InstancedMesh(G, m, 1), un = m.userData.un; if (o.piv) un.uPiv.value.set(...o.piv).multiplyScalar(U * sc);
    /* la sombra también bate las alas */
    const d = im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime }, un); VBI.vertices(sh, o); }; d.customProgramCacheKey = () => 'bichoS:' + JSON.stringify(o);
    im.setMatrixAt(0, new THREE.Matrix4()); im.computeBoundingSphere(); im.rotation.y = PI; G.computeBoundingBox(); im.position.y = -Math.min(0, G.boundingBox.min.y);   /* los modelos miran hacia −z; apoyado en y = 0 */
    return { o: im, pon(T, t) { uTime.value = t % (10 * PI); aS.array[0] = T.s; aE.array[0] = T.e; aS.needsUpdate = aE.needsUpdate = true; } }; }

/* las cotorras (valle-cotorra.js): la cotorrita, la mitad que el cuervo; y la cotorra vieja, un personaje casi tan alto como el alien */
  function cotorra(npc) { const m = VCT.cotorra(THREE, npc); return Object.assign(m, { voz, marco: npc ? { ty: 21, dist: 122, ancho: { ty: 24, dist: 290 }, de: ['anda', 'vuela', 'planea', 'salta'], junto: { x: 52, z: 0, ty: 26, dist: 165 } } : { ty: 6.4, dist: 39, ancho: { ty: 11, dist: 98 }, de: ['anda', 'vuela', 'planea', 'salta', 'trepa'], junto: { x: 34, z: 6, ty: 24, dist: 140 } } }); }

  /* el cuervo: mide la mitad que el alien; al andar, brincar y volar se mueve por el estudio */
  function cuervo() { const m = VCU.cuervo(THREE); return Object.assign(m, { voz, marco: { ty: 12, dist: 74, ancho: { ty: 13, dist: 175 }, de: ['anda', 'brinca', 'vuela', 'planea', 'salta'], junto: { x: 46, z: 0, ty: 24, dist: 150 } } }); }

  /* la ranita: con el alien es diminuta y vive encima de él (valle-companera.js); sola se ve grande */
  function ranita() { const m = VRA.ranita(THREE); return Object.assign(m, { voz, marco: { ty: 11, dist: 88, ancho: { ty: 15, dist: 170 }, de: ['anda', 'brinca', 'salta'], junto: {} }, companera: o => VCO.companera(THREE, m, o) }); }

  function vivo(k) { if (k === 'cuervo') return cuervo(); if (k === 'ranita') return ranita(); if (k === 'cotorra' || k === 'cotorravieja') return cotorra(k !== 'cotorra'); const E = GESTOS[k], cuerpo = insecto(k), R = new THREE.Group(), N = new THREE.Group(); N.rotation.order = 'YXZ'; N.add(cuerpo.o); R.add(N);
    const cero = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, s: 0, e: 0, al: 0, hx: 0, hy: 0, k: 10 }), A = cero(), F = Object.fromEntries(E.clips.map(([a, , f]) => [a, f])), marca = {};
    let cual = 'viva', real = E.viva[0][0], paso = 0, t = 0, tt = 0, listo = false; const self = { oye: null };
    /* ev(a, cada): verdadero una vez, cuando el gesto pasa por el segundo a de cada vuelta */
    const ev = (a, cada) => { const n = Math.floor((t - a) / cada); if (t < a || marca[a] === n) return false; marca[a] = n; return true; }; ev.oye = x => self.oye && self.oye(x);
    const entra = c => { real = c; t = 0; for (const q in marca) delete marca[q]; };
    const f = E.lejos || E.marco, base = m => ({ ty: m.ty, dist: m.dist });
    return Object.assign(self, { g: R, clips: [['viva', '🌿 Vivo'], ...E.clips.map(([a, n]) => [a, n])], voz: E.pide ? voz : null,
      marco: { ...base(E.marco), ancho: base(f), de: E.ancho, junto: { x: E.junto, z: 0, ty: E.jy || 24, dist: E.jd || 135 } }, cual: () => cual, atiende() {},
      anima(c) { cual = c; paso = 0; entra(c === 'viva' ? E.viva[0][0] : c); },
      paso(dt) { dt = Math.min(dt, .05); if (dt > 0) { t += dt; tt += dt; if (cual === 'viva' && t > E.viva[paso][1]) { paso = (paso + 1) % E.viva.length; entra(E.viva[paso][0]); } }
        const T = cero(); F[real](T, t, dt > 0 ? ev : Object.assign(() => false, { oye() {} })); const q = listo ? 1 - Math.exp(-T.k * dt) : 1; listo = true;
        for (const p of ['x', 'y', 'z', 'pitch', 'roll', 's', 'e', 'hx', 'hy']) A[p] += (T[p] - A[p]) * q; A.yaw = cam(A.yaw, T.yaw, q); A.al += (T.al - A.al) * (real === 'vuela' ? Math.min(1, dt * 40) : q);
        N.position.set(A.x, A.y, A.z); N.rotation.set(-A.pitch, A.yaw, A.roll); cuerpo.pon(A, tt); } }); }
  return { vivo }; }
