/* ============================================================
   Alien hecho en Blender (prueba): sustituye al alien del juego mientras está activado.
   Se mueve con las animaciones de Blender (modelos/alien.glb), mezcladas según lo que hace el alien del juego:
   - reposo / caminar / correr / sigilo / agachado: un solo reloj de pasos para todas (los pies no patinan);
   - salto: encima de lo demás;
   - abrir la mochila: al abrir la mochila del juego (🎒) estando quieto.
   El alien del juego sigue calculándose debajo (posición, giro, suelo); solo se oculta.
   ============================================================ */
const G = window.__game, { THREE, P, AL, scene, OUTU, L_ALIEN, AEM } = G;
const V = new URL(import.meta.url).searchParams.get('v') || '1';
const COLS = { skin: 0x8cc588, ring: 0x1c201c, brillo: 0xffffff, eye: 0xf4b055, pupil: 0x1c1c1a, stripe: 0x379fe0, interior: 0x3a2622, redD: 0xc84a43,
  blue: 0x379fe0, white: 0xf6f6f1, red: 0xe05a50, web: 0xa8403b, buckle: 0x3b3f46, blueD: 0x2b7fc0, sole: 0xe9e6dc };
const FLAT = new Set(['ring', 'brillo', 'eye', 'pupil', 'stripe']);
const LINE = 0x1c201c;
/* el mismo degradado de luz que el alien del juego: relleno claro con una sombra suave */
const GRAD = (() => { const n = 16, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const t = i / (n - 1), v = Math.round(205 + 50 * (t * t * (3 - 2 * t)) ** .8); d.set([v, v, v, 255], i * 4); }
  const T = new THREE.DataTexture(d, n, 1); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; return T; })();
const mats = {};
function mat(name) {
  const k = name.replace(/\.\d+$/, ''); if (mats[k]) return mats[k];
  /* piezas sacadas del juego: el material se llama «juego <color>» */
  const jm = /^juego ([0-9a-f]{6})/.exec(k), c = jm ? parseInt(jm[1], 16) : (COLS[k] ?? 0xff00ff);
  const m = FLAT.has(k) ? new THREE.MeshBasicMaterial({ color: c, fog: false })
    : new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, emissive: new THREE.Color(c).multiplyScalar(AEM), fog: false });
  return (mats[k] = m);
}
/* contorno de tinta: copia por dentro, empujada por la normal; nunca más fina que ~0,7 píxeles */
const hulls = {};
function hullMat(t) {
  if (hulls[t]) return hulls[t];
  const m = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide, fog: false });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, OUTU); sh.uniforms.uT = { value: t };
    sh.vertexShader = 'uniform float uVH;uniform float uPX;uniform float uT;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed=position+normal*uT;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{
#ifdef USE_SKINNING
 vec3 vn=normalize(transformedNormal);
#else
 vec3 vn=normalize(normalMatrix*normal);
#endif
 vec2 d=vn.xy;float l=length(d);float sc=length(modelViewMatrix[0].xyz);float px=2./(projectionMatrix[1][1]*uVH);
 float ex=max(0.,uPX*px-uT*sc)*smoothstep(.3,.7,l);mvPosition.xyz+=(l>1e-4?vec3(d/l,0.):vec3(0.))*ex;gl_Position=projectionMatrix*mvPosition;}`);
  };
  return (hulls[t] = m);
}
function lineFor(name) {
  /* sin contorno, como en el juego: ojos, raya, tapa y boca de la mochila, puntera, goma y costuras de la zapatilla */
  if (/^Ojo|^Raya|^Mochila · (boca|tapa|botón)|cremallera| · (puntera|goma|raya|costuras)$/.test(name)) return 0;
  if (/Cordón|tirador|costura|lengüeta|refuerzo|hebilla|cinta|botón|borde|cosa|talón|puntera|suela/.test(name)) return .0026;
  if (/Correa|Zapatilla|Mano|Antena/.test(name)) return .0036;
  return .0045;
}

let B = null, on = false, loading = null;
/* qué se coge de Blender (se elige en el Laboratorio). Lo que no se coge usa otra: correr, sigilo y agachado -> caminar */
export const CLIPS = ['Reposo', 'Caminar', 'Correr', 'Sigilo', 'Agachado', 'Salto', 'Abrir mochila'];
export const TAKE = (() => { let t = null; try { t = JSON.parse(localStorage.getItem('polvo-blender-elige') || 'null'); } catch (e) {} return Object.assign(Object.fromEntries(CLIPS.map(c => [c, true])), t || {}); })();
export function setTake(n, v) { TAKE[n] = !!v; try { localStorage.setItem('polvo-blender-elige', JSON.stringify(TAKE)); } catch (e) {} }
/* probar una animación sola (se repite hasta pulsar otra o pararla) */
let FORCE = null;
export function play(n) { FORCE = n ? { n, t: 0 } : null; if (B) { if (n) B.A[n].reset().play(); else B.A['Reposo'].timeScale = 1; } }
function prepare(gltf, meta) {
  const root = new THREE.Group(); root.scale.setScalar(41); root.add(gltf.scene);
  const list = [];
  gltf.scene.traverse(o => { if (o.isMesh) list.push(o); });
  for (const m of list) {
    const mm = Array.isArray(m.material) ? m.material : [m.material];
    m.material = Array.isArray(m.material) ? mm.map(x => mat(x.name)) : mat(mm[0].name);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.layers.set(L_ALIEN); m.renderOrder = 10;
    const t = lineFor(m.name.match(/^[A-ZÁ-Ú]/) ? m.name : (m.parent?.name || ''));
    if (t > 0) {
      const h = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, hullMat(t)) : new THREE.Mesh(m.geometry, hullMat(t));
      if (m.isSkinnedMesh) h.bind(m.skeleton, m.bindMatrix);
      h.frustumCulled = false; h.layers.set(L_ALIEN); h.renderOrder = 10; m.add(h);
    }
  }
  /* para la silueta verde cuando queda detrás de algo (como el alien del juego) */
  root.traverse(o => { if (!o.isMesh) return; for (const mt of (Array.isArray(o.material) ? o.material : [o.material]))
    Object.assign(mt, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); });
  const mixer = new THREE.AnimationMixer(gltf.scene), A = {};
  for (const c of gltf.animations) { const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); A[c.name] = a; }
  for (const k of ['Salto', 'Abrir mochila']) { A[k].setLoop(THREE.LoopOnce); A[k].clampWhenFinished = true; }
  const LOCO = ['Caminar', 'Correr', 'Sigilo', 'Agachado'];
  const stride = {}; for (const k of LOCO) stride[k] = meta[k].v * A[k].getClip().duration;   /* lo que avanza en un ciclo (unidades del juego) */
  return { suelo: meta.suelo || 0, root, mixer, A, LOCO, stride, u: 0, wm: 0, g: 0, hop: -1, hopW: 0, bag: -1, bagW: 0, bagWas: false, last: performance.now() };
}
function load() {
  if (loading) return loading;
  loading = Promise.all([
    import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js'),
    fetch('./modelos/alien.json?v=' + V).then(r => r.json()),
  ]).then(([{ GLTFLoader }, meta]) => new Promise((ok, ko) => new GLTFLoader().load('./modelos/alien.glb?v=' + V, g => ok(prepare(g, meta)), undefined, ko)));
  return loading;
}
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function step() {
  if (!on || !B) return;
  const now = performance.now(), L = window.__lab; let dt = Math.min(.05, (now - B.last) / 1000); B.last = now;
  if (L) dt *= L.paused ? 0 : L.ts;   /* en el Laboratorio sigue la pausa y la cámara lenta */
  const { A } = B, v = P.speed || 0;
  /* sitio y giro: los del alien del juego */
  B.root.position.copy(AL.root.position);B.root.position.y-=(B.suelo||0)*AL.root.scale.y; B.root.rotation.y = AL.root.rotation.y;
  /* mezcla de la marcha (suavizada) */
  const k = Math.min(1, dt * 8);
  B.wm += (sm(0, 8, v) - B.wm) * k; B.g += (sm(45, 90, v) - B.g) * k;
  const s = cl(P.snk || 0), c = cl(P.duck || 0) * (1 - s);
  const W = { Caminar: (1 - B.g) * (1 - s - c), Correr: B.g, Sigilo: (1 - B.g) * s, Agachado: (1 - B.g) * c };
  for (const n of ['Correr', 'Sigilo', 'Agachado']) if (!TAKE[n]) { W.Caminar += W[n]; W[n] = 0; }
  if (!TAKE.Caminar) { const r = W.Caminar; W.Caminar = 0; const o = W.Correr + W.Sigilo + W.Agachado; if (o > 0) for (const n of ['Correr', 'Sigilo', 'Agachado']) W[n] += r * W[n] / o; else W.Correr = TAKE.Correr ? r : 0; }
  let st = 0, ws = 0; for (const n of B.LOCO) { st += W[n] * B.stride[n]; ws += W[n]; }
  B.u = (B.u + (ws > 0 ? v * dt / (st / ws) : 0)) % 1;
  for (const n of B.LOCO) A[n].time = B.u * A[n].getClip().duration;
  /* salto: empieza al despegar el del juego */
  if ((P.hop || 0) > .95 && B.hop < 0 && TAKE.Salto) { B.hop = 0; A['Salto'].reset().play(); A['Salto'].time = .7; A['Salto'].timeScale = .62; }
  if (B.hop >= 0) { B.hop += dt; if (B.hop > 1.6) B.hop = -1; }
  B.hopW += ((B.hop >= 0 && B.hop < 1.3 ? 1 : 0) - B.hopW) * Math.min(1, dt * (B.hop >= 0 && B.hop < 1.3 ? 30 : 5));
  /* abrir la mochila: al abrir la mochila del juego, si está quieto */
  const bagOn = !!document.getElementById('bag')?.classList.contains('on');
  if (bagOn && !B.bagWas && v < 3 && B.bag < 0 && TAKE['Abrir mochila']) { B.bag = 0; A['Abrir mochila'].reset().play(); }
  B.bagWas = bagOn;
  if (B.bag >= 0) { B.bag += dt; if (B.bag > 6.6 || v > 6) B.bag = -1; }
  B.bagW += ((B.bag >= 0 ? 1 : 0) - B.bagW) * Math.min(1, dt * (B.bag >= 0 ? 12 : 4));
  /* pesos: lo de encima (salto, mochila) quita peso a la marcha; todo suma 1 */
  const top = Math.min(1, B.hopW + B.bagW), base = 1 - top;
  A['Reposo'].setEffectiveWeight(base * (1 - B.wm));
  for (const n of B.LOCO) A[n].setEffectiveWeight(base * B.wm * W[n]);
  A['Salto'].setEffectiveWeight(top > 0 ? top * B.hopW / (B.hopW + B.bagW || 1) : 0);
  A['Abrir mochila'].setEffectiveWeight(top > 0 ? top * B.bagW / (B.hopW + B.bagW || 1) : 0);
  for (const n of B.LOCO) A[n].timeScale = 0;
  if (FORCE) {   /* probando una sola: solo esa, a su velocidad, en bucle */
    FORCE.t += dt; const a = A[FORCE.n], d = a.getClip().duration;
    for (const n of CLIPS) A[n].setEffectiveWeight(n === FORCE.n ? 1 : 0);
    a.paused = false; a.enabled = true; a.timeScale = 0; a.time = FORCE.t % (d + (B.LOCO.includes(FORCE.n) || FORCE.n === 'Reposo' ? 0 : .8));
    if (a.time > d) a.time = d;
  }
  B.mixer.update(dt);
}
function hook() { const prev = window.__tpost; window.__tpost = () => { if (prev) prev(); step(); }; }
let hooked = false;
export async function enable(v) {
  on = !!v;
  if (on) {
    try { await load().then(b => B = b); } catch (e) { console.warn('alien de Blender: no se pudo cargar', e); on = false; return false; }
    if (!hooked) { hook(); hooked = true; }
    if (!B.root.parent) { B.root.userData.keep = 1; scene.add(B.root); }
    B.root.visible = true; AL.root.visible = false; B.last = performance.now();
  } else {
    if (B) B.root.visible = false; AL.root.visible = true;
  }
  return on;
}
window.__blenderAlien = { enable, play, setTake, TAKE, CLIPS, get B() { return B; }, get on() { return on; } };
