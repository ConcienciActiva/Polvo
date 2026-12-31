// ============================================================
//  TALLER · PIEZAS DEL VALLE — cada pieza del Escenario 1 suelta en el estudio, tal como está en el juego ahora
//  (plantas y árboles, rocas y restos, la nave, la torre de hormigas, los ciervos y los animales pequeños).
//   - Se gira alrededor, se mira de frente, lado, atrás, arriba y abajo, como el alien.
//   - No se esculpen aquí (salen del código del valle): para cambiar algo se deja una 📝 nota para Claude
//     sobre la pieza, con su foto, y Claude la arregla en el valle y contesta.
//   - El valle se carga una sola vez y por dentro (no se dibuja): de él se copia la pieza que se elige.
// ============================================================
export const LISTA = [
  ['🪶 Personajes', [['toco', 'Guardiana (tocororo)'], ['cotorravieja', 'Cotorra vieja (NPC)']]],
  ['🌳 Plantas y árboles', [['ceiba', 'Ceiba'], ['real', 'Palma real'], ['yag', 'Yagruma'], ['bosque', 'Copa del bosque'], ['cand', 'Palma candelabro'], ['odre', 'Ceibón-odre'],
    ['corcho', 'Corcho-colmena'], ['guano', 'Guano-erizo'], ['bambu', 'Bambú-órgano'], ['mari', 'Mariposa (caña de flor blanca)'], ['brom', 'Bromelia'], ['flor', 'Florecitas'], ['mara', 'Marabú']]],
  ['🪨 Rocas y restos', [['roca', 'Roca con musgo'], ['roto', 'Árbol partido por la nave'], ['quemado', 'Tocón quemado'], ['chapa', 'Chapa de la nave'], ['terron', 'Terrones de tierra roja']]],
  ['📍 Lugares', [['nave', 'Nave'], ['hormigas', 'Torre de hormigas']]],
  ['🦌 Animales', [['buck', 'Ciervo'], ['doe', 'Cierva'], ['fawn', 'Cervatillo']]],
  ['🦋 Animales pequeños', [['mariposa_azufre', 'Mariposa azufre'], ['mariposa_naranja', 'Mariposa naranja'], ['mariposa_cebra', 'Mariposa cebra'], ['libelula', 'Libélula'], ['cocuyo', 'Cocuyo'], ['grillo', 'Grillo'], ['bibijagua', 'Bibijagua (hormiga)'], ['lagartija', 'Chipojo (lagartija)'], ['cotorra', 'Cotorrita'], ['cuervo', 'Cuervo'], ['ranita', 'Ranita']]],
];
export const nombre = k => { for (const [, L] of LISTA) for (const [id, n] of L) if (id === k) return n; return k; };

/* personajes en preparación: aún no están en el juego, se perfeccionan aquí. Están vivos: taller.js los mueve cada fotograma con obj.userData.vivo.paso(dt) */
export const TOCO = k => k === 'toco';
export const CIERVO = k => k === 'buck' || k === 'doe' || k === 'fawn';
export const PREP = k => TOCO(k) || CIERVO(k);   /* vivos y en preparación */

/* animales pequeños (taller-bichos.js): vivos también, con el mismo cuerpo, tamaño y aleteo que en el valle */
export const BICHO = k => { const c = LISTA.find(([t]) => t.startsWith('🦋')); return k === 'cotorravieja' || c[1].some(([id]) => id === k); };   /* la cotorra vieja se carga con ellos */

/* plantas, rocas y restos (valle-flora.js): vivos también, en preparación. La nave sigue saliendo del valle */
export const FLORA = k => k !== 'nave' && LISTA.some(([t, L]) => /^(🌳|🪨|📍)/u.test(t) && L.some(([id]) => id === k));

export function valle({ THREE, g }) {
  let FM = null; const cargarFlora = async () => FM || (FM = await import('./valle-flora.js?v=' + ((document.getElementById('verv') || {}).textContent || Date.now())));
  let VAL = null, cargando = null, TM = null, VZ = null, CM = null, BM = null;
  const cargarBichos = async () => BM || (BM = await (await import('./taller-bichos.js?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()))).cargar(THREE));
  const cargarCiervo = async () => CM || (CM = await import('./valle-ciervo.js?v=' + ((document.getElementById('verv') || {}).textContent || Date.now())));
  const cargarToco = async () => { if (TM) return TM; const v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()); VZ = await import('./valle-tocororo-voz.js' + v); return (TM = await import('./valle-tocororo.js' + v)); };
  /* el valle entero, por dentro: se monta en una escena que no se dibuja */
  async function cargar() {
    if (VAL) return VAL; if (cargando) return cargando;
    cargando = (async () => { const v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now());
      const VM = await import('./valle.js' + v), VV = await import('./valle-vida.js' + v), MODS = await VV.cargar(THREE).catch(() => null);
      /* el valle pone su cielo, su niebla, sus luces y su reloj: el estudio se queda como estaba */
      const sc = g.scene, sv = { bg: sc.background, bgC: sc.background && sc.background.isColor ? sc.background.clone() : null, fog: sc.fog, fogC: sc.fog ? sc.fog.color.clone() : null,
        fn: sc.fog ? [sc.fog.near, sc.fog.far] : null, cl: g.renderer.getClearColor(new THREE.Color()), ca: g.renderer.getClearAlpha(), L: [] };
      sc.traverse(o => { if (o.isLight) sv.L.push([o, o.color.clone(), o.intensity, o.groundColor ? o.groundColor.clone() : null, o.position.clone(), o.visible]); });
      const kids = new Set(sc.children), S = new THREE.Scene(), VB = VM.build(THREE, S, { vivo: true }), VIDA = VV.vida(THREE, g, VM, VB.group, MODS);
      for (const o of [...sc.children]) if (!kids.has(o)) sc.remove(o);
      sc.background = sv.bg; if (sv.bgC) sc.background.copy(sv.bgC); sc.fog = sv.fog; if (sv.fog) { sv.fog.color.copy(sv.fogC); [sv.fog.near, sv.fog.far] = sv.fn; }
      g.renderer.setClearColor(sv.cl, sv.ca); for (const [o, c, i, gc, p, v] of sv.L) { o.color.copy(c); o.intensity = i; if (gc) o.groundColor.copy(gc); o.position.copy(p); o.visible = v; }
      const ck = document.getElementById('vclock'); if (ck) ck.remove();
      return (VAL = { VM, VB, VIDA }); })();
    return cargando; }
  /* una copia de la pieza, con su base en el suelo del estudio (y = 0) y en el centro */
  function copia(k) { const { VM, VB } = VAL || {}; let o = null;
    if (TOCO(k)) { const m = TM.tocororo(THREE); o = m.g; o.userData.vivo = Object.assign(m, { clips: TM.CLIPS, voz: VZ.voz }); }
    else if (CIERVO(k)) { const m = CM.vivo(THREE, g, k); o = m.g; o.userData.vivo = Object.assign(m, { clips: CM.CLIPS.filter(c => k === 'buck' || !['brama', 'reto'].includes(c[0])) }); }
    else if (BICHO(k)) { const m = BM.vivo(k); o = m.g; o.userData.vivo = m; }
    else if (FLORA(k)) { const m = FM.flora(THREE, k); o = m.g; o.userData.vivo = m; }
    else if (k === 'nave') { const [X, Z] = VM.W(VM._.SHIP.x, VM._.SHIP.y);
      const src = VB.group.children.find(c => c.isGroup && Math.hypot(c.position.x - X, c.position.z - Z) < 2); if (!src) return null;
      o = src.clone(true); o.position.set(0, 0, 0); }   /* entera: en el valle la nave está medio enterrada, aquí se ve también lo de abajo */
    if (!o) return null;
    o.userData.galeria = k; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    if (!o.userData.vivo) { const b = new THREE.Box3().setFromObject(o, true); if (!b.isEmpty()) o.position.y -= b.min.y; }
    return o; }
  return { cargar: k => TOCO(k) ? cargarToco() : CIERVO(k) ? cargarCiervo() : BICHO(k) ? cargarBichos() : FLORA(k) ? cargarFlora() : cargar(), copia, listo: k => TOCO(k) ? !!TM : CIERVO(k) ? !!CM : BICHO(k) ? !!BM : FLORA(k) ? !!FM : !!VAL }; }
