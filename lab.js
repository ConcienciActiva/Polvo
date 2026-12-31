// ============================================================
//  LABORATORIO — banco de pruebas dentro del mismo motor del juego
//  Se abre con ?lab (o desde el menú). No guarda partida.
//  Piezas (como en los estudios):
//    1. Mapa de pruebas ("gym") editable: rampas, muros, escalones y baches que se ponen, se mueven, se estiran y se quitan
//    2. Catálogo libre: todas las hierbas y plantas del juego, objetos del mundo y criaturas; el diseño se guarda
//    3. Control de tiempo: pausa, ¼ ½ 1 2×, avance de 1 fotograma
//    4. Rayos X (debug draw): esqueleto, objetivos de pezuña, zonas de choque, cuerpo fantasma
//    5. Forzar comportamiento: paso / trote / galope / libre, pastar, alerta, huir, pisotón
//    6. Telemetría: fps, ms, marcha, fases de pata, ángulos, curvas, métricas y captura JSON
// ============================================================
const g = window.__game, THREE = g.THREE, P = g.P, ANI = g.ANI, cam = g.cam;
/* ?lab&valle: en vez del gimnasio, la maqueta en gris del Escenario 1 (valle.js) */
/* el valle (Escenario 1, en obras) solo lo abren los administradores; el resto del equipo vuelve al gimnasio */
if (new URLSearchParams(location.search).has('valle')) { let c = null; try { c = JSON.parse(localStorage.getItem('polvo-cuenta') || 'null'); } catch (e) {}
  if (!c || c.nivel !== 'admin') { location.replace(location.pathname + '?lab'); throw new Error('valle: solo administradores'); } }
const ADM = (() => { try { return (JSON.parse(localStorage.getItem('polvo-cuenta') || 'null') || {}).nivel === 'admin'; } catch (e) { return false; } })();
const VALLE = new URLSearchParams(location.search).has('valle'), GRIS = new URLSearchParams(location.search).has('gris');
/* el valle es el mismo que el del juego (valle-juego.js): módulos, modelos de Blender, choques, vida, cámara y ciervos */
const VJ = VALLE ? await (await import('./valle-juego.js?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()))).preparar(g, { gris: GRIS }) : null, VM = VJ ? VJ.VM : null;
const SK = VALLE ? 'labStateValle' : 'labState', LK = VALLE ? 'labLayoutValle' : 'labLayout';
const D2R = 180 / Math.PI, sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- 1. terreno de pruebas: piezas que se ponen, se mueven, se estiran y se quitan ----------
   cada pieza: centro (x,z), largo L (su eje), ancho W, alto H y giro yaw. La altura del suelo es la suma de todas */
const TERR = [];
const TINFO = { ramp: { n: 'Rampa', col: 0xc9b98a }, wall: { n: 'Muro', col: 0xa49a8a }, steps: { n: 'Escalones', col: 0xb5b0a4 }, bumps: { n: 'Baches', col: 0xa7a774 } };
const loc = (d, x, z) => { const dx = x - d.x, dz = z - d.z, c = Math.cos(d.yaw || 0), s = Math.sin(d.yaw || 0); return [dx * c - dz * s, dx * s + dz * c]; };
const wld = (d, u, v) => { const c = Math.cos(d.yaw || 0), s = Math.sin(d.yaw || 0); return [d.x + u * c + v * s, d.z - u * s + v * c]; };
const rampDeg = d => Math.atan(d.H / Math.max(1, (d.L - 50) / 2)) * D2R;
function pieceH(d, x, z) { const [u, v] = loc(d, x, z), du = d.L / 2 - Math.abs(u), dv = d.W / 2 - Math.abs(v); if (du <= 0 || dv <= 0) return 0;
  if (d.t === 'wall') return d.H;
  const fz = sst(0, 17, dv);
  if (d.t === 'ramp') return d.H * Math.min(1, du / Math.max(1, (d.L - 50) / 2)) * fz;
  if (d.t === 'steps') return fz > .5 ? Math.floor(du / 30) * d.H : 0;
  if (d.t === 'bumps') return d.H * Math.sin(x * .09) * Math.sin(z * .1) * fz * sst(0, 20, du);
  return 0; }
function labH(x, z) { let h = 0; for (const d of TERR) h += pieceH(d, x, z); if (VM) return h + VM.h(x, z); const r = Math.max(Math.abs(x), Math.abs(z)); if (r > 440) h += (r - 440) * .6; return h; }
/* calzado, mochila y traje del Taller, y las piezas del valle: se cargan aquí, ANTES de dar LAB al juego (si se esperase más abajo, el bucle ya llamaría a LAB.tick sin estar todo listo y se pararía) */
const VQ = '?v=' + ((document.getElementById('verv') || {}).textContent || '');
const TV = await import('./taller-valle.js' + VQ), VARM = await import('./taller-variantes.js' + VQ), VAR = VARM.crear({ THREE, g });
const LAB = window.__lab = {
  ts: 1, paused: false, stepN: 0, sel: null, follow: false, side: false, tool: null,
  xr: { bones: true, feet: true, col: false, ghost: false }, objs: [], fps: 60, ms: 16,
  time(dt) { if (this.stepN > 0) { this.stepN--; return 1 / 60; } return this.paused ? 0 : dt * this.ts; },
  tick(dt, rdt) { tick(dt, rdt); }
};

/* ---------- vaciar el mundo y montar el gimnasio ---------- */
for (const h of ANI.herds) for (const a of h.list) a.m.parent && a.m.parent.remove(a.m);
ANI.herds.length = 0; ANI.list.length = 0; ANI.home = []; ANI.cd = 1e9;
const KEEP = VJ ? VJ.KEEP : new Set();
const hideWorld = VJ ? VJ.hideWorld : () => { for (const o of g.scene.children) { if (KEEP.has(o) || o.userData.keep || o === g.AL.root || o.isLight || o.isCamera) continue; if (ANI.list.some(a => a.m === o)) continue; if (o.visible) o.visible = false; } };
hideWorld();
g.OBJ.splice(0); g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; window.__labH = labH;
document.getElementById('start')?.classList.remove('on'); g.startClose && g.startClose();
const tut = document.getElementById('tut'); if (tut) tut.style.display = 'none'; document.body.classList.add('lab'); /* oculta todo lo de la historia (pensamientos, mochila, cuaderno, diálogos) */
P.x = P.tx = 0; P.y = P.ty = -80; P.path = null; P.act = null; P.freeze = 0; cam.x = 0; cam.y = 0;
const VMT = VJ ? VJ.montar() : null, VB = VMT && VMT.VB, VIDA = VMT && VMT.VIDA, VCAM = VMT && VMT.VCAM; LAB.vida = VIDA; LAB.vcam = VCAM;   /* ?lab&valle&gris → la maqueta en gris */
if (VJ) window.__labH = labH;   /* las piezas del gimnasio se suman al suelo del valle */

/* ---------- suelo, piezas, plantas y objetos: todo es un "elemento" que se puede elegir, mover, estirar y quitar ---------- */
const GEO = new THREE.PlaneGeometry(960, 960, 220, 220); GEO.rotateX(-Math.PI / 2); GEO.setAttribute('color', new THREE.BufferAttribute(new Float32Array(GEO.attributes.position.count * 3), 3));
LAB.ground = new THREE.Mesh(GEO, new THREE.MeshLambertMaterial({ vertexColors: true })); LAB.ground.receiveShadow = true; if (VB) LAB.ground = VB.ground; else g.scene.add(LAB.ground); KEEP.add(LAB.ground);
LAB.items = [];
const WALLM = new THREE.MeshLambertMaterial({ color: 0xa49a8a }), WALLT = new THREE.MeshLambertMaterial({ color: 0x8fa070 });
function mkLabel() { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false })); sp.scale.set(64, 16, 1); sp.userData.cv = cv; sp.renderOrder = 30; g.scene.add(sp); KEEP.add(sp); return sp; }
function setLabel(sp, txt) { if (sp.userData.txt === txt) return; sp.userData.txt = txt; const q = sp.userData.cv.getContext('2d'); q.clearRect(0, 0, 256, 64);
  q.fillStyle = 'rgba(30,40,30,.55)'; q.beginPath(); q.roundRect(4, 8, 248, 48, 14); q.fill(); q.fillStyle = '#fff'; q.font = '600 28px Fredoka, sans-serif'; q.textAlign = 'center'; q.fillText(txt, 128, 42); sp.material.map.needsUpdate = true; }
const terrName = d => d.t === 'ramp' ? `Rampa ${Math.round(rampDeg(d))}°` : d.t === 'wall' ? `Muro ${Math.round(d.H)} u` : d.t === 'steps' ? `Escalones ${Math.round(d.H)} u` : 'Baches';
/* el suelo entero se recalcula (alturas y tintes) cuando cambia una pieza; los muros llevan además una caja con paredes rectas */
function rebuildGround() { const pos = GEO.attributes.position, col = GEO.attributes.color.array, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = labH(x, z); pos.setY(i, y);
    const chk = ((Math.floor(x / 40) + Math.floor(z / 40)) & 1) ? .93 : 1, line = (Math.abs(x % 40) < 1.6 || Math.abs(z % 40) < 1.6) ? .82 : 1;
    let base = 0x9fc27e; for (const d of TERR) { const [u, v] = loc(d, x, z); if (Math.abs(u) < d.L / 2 && Math.abs(v) < d.W / 2) base = TINFO[d.t].col; }
    c.setHex(base).multiplyScalar(chk * line * (1 + Math.min(.25, y * .004))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  pos.needsUpdate = GEO.attributes.color.needsUpdate = true; GEO.computeVertexNormals(); GEO.computeBoundingSphere();
  for (const it of LAB.items) { if (it.type === 'terr') placeTerr(it); else if (it.type === 'plant') buildPlant(it); else if (it.type === 'obj') placeObj(it); }
  g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; if (typeof rebuildRoutes === 'function') rebuildRoutes(); }
function placeTerr(it) { const d = it.d; if (it.box) { g.scene.remove(it.box); it.box.geometry.dispose(); it.box = null; }
  if (d.t === 'wall') { const top = labH(d.x, d.z), b = new THREE.Mesh(new THREE.BoxGeometry(d.L, d.H + 40, d.W), [WALLM, WALLM, WALLT, WALLM, WALLM, WALLM]); b.position.set(d.x, top - (d.H + 40) / 2 - .3, d.z); b.rotation.y = d.yaw || 0; b.castShadow = b.receiveShadow = true; g.scene.add(b); KEEP.add(b); it.box = b; }
  if (!it.label) it.label = mkLabel(); setLabel(it.label, terrName(d)); const [lx, lz] = wld(d, 0, -d.W / 2 - 14); it.label.position.set(lx, labH(d.x, d.z) + 34, lz); }

/* plantas: las mismas especies que el juego (mismo material: viento, rastro del alien, manos) */
const GR = g.GRASS, GM0 = (GR.chunks && GR.chunks[0]) || GR.stalks   /* para copiar la capa del suelo (L_FLOOR) */;
const PLANTS = {
  alta: { n: 'Hierba alta', geo: () => GR.geos.mata, d: .087, sx: [9, 15], sy: [16, 32], cols: [0x8fb85a, 0x9cc464, 0x86ad52], hide: 1 },
  corta: { n: 'Hierba corta', geo: () => GR.geos.mata, d: .05, sx: [3, 5], sy: [6, 12], cols: [0x8fc150, 0x9ccb5a, 0x82b648, 0xadd468] },
  fina: { n: 'Hierba fina', geo: () => GR.geos.fina, d: .1, sx: [1.6, 2.4], sy: [16, 28], cols: [0xa9d061, 0xbcd975, 0x9cc858, 0xc8dc84], hide: .8 },
  espiga: { n: 'Espigas', geo: () => GR.stalks.geometry, d: .02, sx: [1.6, 2.4], sy: [20, 30], cols: [0xe0c870, 0xd4c26a, 0xead48a, 0xc9c46a], hide: .3 },
  helecho: { n: 'Helechos', geo: () => GR.ferns.geometry, d: .006, sx: [12, 19], sy: [11, 17], cols: [0x4f8a3a, 0x5c9a40, 0x467e36, 0x63a046] },
  llanten: { n: 'Llantén', geo: () => GR.geos.llanten, d: .02, sx: [2.6, 3.6], sy: [2.4, 3.6], cols: [0x5f9a3c, 0x6aa242, 0x578f37, 0x74ac44] },
  trebol: { n: 'Trébol', geo: () => GR.geos.trebol, d: .03, sx: [2.4, 3.4], sy: [2, 3.2], cols: [0x6fae4a, 0x7cb852, 0x64a043, 0x88c05a] },
  flores: { n: 'Flores', geo: () => GR.flw.geo, mat: () => GR.flw.mat, d: .01, sx: [1.6, 2.6], sy: 'u', y: [5, 11], cols: [0xf2efe0, 0xf3d35a, 0xe9e2ff] },
};
function buildPlant(it) { const d = it.d, K = PLANTS[d.k]; if (it.mesh) { g.scene.remove(it.mesh); it.mesh.geometry.dispose(); it.mesh.dispose && it.mesh.dispose(); }
  const N = Math.max(1, Math.min(7000, Math.round(d.L * d.W * K.d * (d.dens ?? 1)))), geo = K.geo().clone(), m = new THREE.InstancedMesh(geo, K.mat ? K.mat() : GR.mat, N), o = new THREE.Object3D(), col = new THREE.Color(), gr = new Float32Array(N * 3);
  let sd = 1 + Math.abs(Math.round(d.seed || (d.x * 13.7 + d.z * 7.3))) % 2147483646; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, RR = ([a, b]) => a + rr() * (b - a), hs = d.hs ?? 1;
  for (let i = 0; i < N; i++) { const u = (rr() - .5) * d.L, v = (rr() - .5) * d.W, [x, z] = wld(d, u, v), k = Math.min(1, Math.min(d.L / 2 - Math.abs(u), d.W / 2 - Math.abs(v)) / 20);
    o.position.set(x, labH(x, z) - .6 + (K.y ? RR(K.y) * hs : 0), z); o.rotation.set(0, rr() * 6.28, 0); const sx = RR(K.sx);
    if (K.sy === 'u') o.scale.setScalar(sx); else { const sy = RR(K.sy) * hs * (K.hide ? .5 + .5 * k : 1); o.scale.set(sx, sy, sx); }
    o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setHex(K.cols[i % K.cols.length])); gr[i * 3] = .55; gr[i * 3 + 1] = .7; gr[i * 3 + 2] = .38; }
  geo.setAttribute('aGround', new THREE.InstancedBufferAttribute(gr, 3)); m.computeBoundingSphere(); m.boundingSphere.radius += 40; m.receiveShadow = true; if (GM0) m.layers.mask = GM0.layers.mask; g.scene.add(m); KEEP.add(m); it.mesh = m; }
/* la hierba alta (y algo la fina) esconde al alien */
window.__tallGrass = (x, z) => { let best = VM ? VM.tall(x, z) : 0; for (const it of LAB.items) { if (it.type !== 'plant') continue; const K = PLANTS[it.d.k]; if (!K.hide) continue; const d = it.d, [u, v] = loc(d, x, z), e = Math.min(d.L / 2 - Math.abs(u), d.W / 2 - Math.abs(v)); if (e <= 0) continue;
  best = Math.max(best, Math.min(1, e / 20) * K.hide * Math.min(1, (d.dens ?? 1) * (d.hs ?? 1))); } return best; };

/* objetos: los del laboratorio (roca, tronco, pino) y todos los del mundo del juego */
const MAT = { wood: new THREE.MeshLambertMaterial({ color: 0xa8743f, flatShading: true }), rock: new THREE.MeshLambertMaterial({ color: 0x8d8a86, flatShading: true }), bark: new THREE.MeshLambertMaterial({ color: 0x6b4a33 }), leaf: new THREE.MeshLambertMaterial({ color: 0x4f8a45, flatShading: true }) };
const LABO = {
  roca: { n: 'Roca', mk() { const g0 = new THREE.Group(), m = new THREE.Mesh(new THREE.DodecahedronGeometry(18, 0), MAT.rock); m.scale.set(1, .7, 1); m.position.y = 6; g0.add(m); g0.userData.cs = [[0, 0, 18]]; return g0; } },
  tronco: { n: 'Tronco', mk() { const g0 = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 80, 8), MAT.bark); t.rotation.z = Math.PI / 2; t.position.y = 5; g0.add(t); g0.userData.cs = [-2, -1, 0, 1, 2].map(i => [i * 17, 0, 8]); return g0; } },
  /* empujables (A1 Empujar): push = masa (1 = caja ligera). La caja llega a la altura de sus manos al empujar (19) */
  caja: { n: 'Caja (se empuja)', push: 1, mk() { const g0 = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(18, 19, 18), MAT.wood); m.position.y = 9.5; g0.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x5a3a1e })); e.position.y = 9.5; g0.add(e); g0.userData.cs = [[0, 0, 11]]; return g0; } },
  cajita: { n: 'Caja pequeña (se lleva: E)', push: .6, carry: 1, hw: 6, hh: 6, mk() { const g0 = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), MAT.wood); m.position.y = 6; g0.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x5a3a1e })); e.position.y = 6; g0.add(e); g0.userData.cs = [[0, 0, 7.5]]; return g0; } },
  tunel: { n: 'Túnel bajo (gatear)', low: { hw: 15, hd: 20, h: 34 }, mk() { const g0 = new THREE.Group();
    for (const x of [-18.5, 18.5]) { const m = new THREE.Mesh(new THREE.BoxGeometry(3, 34, 40), MAT.wood); m.position.set(x, 17, 0); g0.add(m); }
    const t = new THREE.Mesh(new THREE.BoxGeometry(42, 4, 40), MAT.wood); t.position.y = 36; g0.add(t);
    g0.userData.cs = [[-18.5, -14, 3.5], [-18.5, 0, 3.5], [-18.5, 14, 3.5], [18.5, -14, 3.5], [18.5, 0, 3.5], [18.5, 14, 3.5]]; return g0; } },
  charca: { n: 'Charca (vadear)', water: { hw: 45, hd: 45, y: 13 }, mk() { const g0 = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(90, 13, 90), new THREE.MeshLambertMaterial({ color: 0x4f8fbf, transparent: true, opacity: .5, depthWrite: false }));
    m.position.y = 6.5; g0.add(m); g0.userData.cs = []; return g0; } },
  piedra: { n: 'Piedra pesada (se empuja)', push: 2.5, mk() { const g0 = new THREE.Group(), m = new THREE.Mesh(new THREE.DodecahedronGeometry(10, 0), MAT.rock); m.scale.set(1.1, .85, 1); m.position.y = 7; g0.add(m); g0.userData.cs = [[0, 0, 10]]; return g0; } },
  pino: { n: 'Pino', mk() { const g0 = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 60, 7), MAT.bark); t.position.y = 30; const c = new THREE.Mesh(new THREE.ConeGeometry(28, 60, 7), MAT.leaf); c.position.y = 75; g0.add(t, c); g0.userData.cs = [[0, 0, 8]]; return g0; } },
};
const OBJK = { ...LABO, ...(g.PROPS || {}) };
/* ---------- lo del Taller también aquí (Conciencia, 2026-12-18): las piezas del valle como objetos, y los calzados, mochilas y trajes puestos al alien ----------
   las piezas del valle se sacan del valle de verdad (taller-valle.js): se carga la primera vez que se usa una; lo guardado con ellas se rehace al terminar de cargar */
let TVV = null, tvPend = null;
function tvCargar() { if (!tvPend) { TVV = TV.valle({ THREE, g }); toast('⏳ Cargando las piezas del valle…');
    tvPend = TVV.cargar().then(() => { for (const it of LAB.items) if (it.type === 'obj' && String(it.d.k).startsWith('v_')) buildObj(it); toast('🏞️ Piezas del valle listas'); }, e => { console.warn('lab: valle', e); toast('⚠ No se pudo cargar el valle'); tvPend = null; }); }
  return tvPend; }
for (const [grp, L] of TV.LISTA) { if (grp.includes('Animales')) continue; const planta = grp.includes('Plantas'), ico = grp.split(' ')[0];
  for (const [k, n] of L) { OBJK['v_' + k] = { n, sink: 0, ico, mk() { const g0 = new THREE.Group(); g0.userData.cs = [[0, 0, 4]]; if (!(TVV && TVV.listo())) { tvCargar(); return g0; }
      const o = TVV.copia(k); if (!o) return g0; g0.add(o); const sz = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3()), m = Math.min(sz.x, sz.z);
      /* choque: el tronco en los árboles (no la copa), el bulto entero en rocas, restos y lugares */
      g0.userData.cs = [[0, 0, Math.max(2, planta ? Math.min(7, m * .12) : m * .4)]]; return g0; } }; } }
function buildObj(it) { const d = it.d, K = OBJK[d.k]; if (it.grp) { g.scene.remove(it.grp); }
  const grp = new THREE.Group(), inner = K.mk(), sc = (K.s || 1); inner.scale.multiplyScalar(sc); grp.add(inner); g.scene.add(grp); KEEP.add(grp); it.grp = grp;
  grp.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  it.cs = inner.userData.cs ? inner.userData.cs.map(([a, b, r]) => [a * sc, b * sc, r * sc]) : K.r === 0 ? [] : [[0, 0, K.r || Math.max(4, new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3()).length() * .22)]];
  placeObj(it); }
function placeObj(it) { const d = it.d, s = d.s ?? 1; for (const o of it.parts || []) { const i = g.OBJ.indexOf(o); if (i >= 0) g.OBJ.splice(i, 1); } it.parts = [];
  it.grp.position.set(d.x, labH(d.x, d.z) - (OBJK[d.k].sink ?? (LABO[d.k] ? 0 : 1.2)), d.z); it.grp.rotation.y = d.yaw || 0; it.grp.scale.setScalar(s); it.grp.updateMatrixWorld(true);
  const K = OBJK[d.k];
  /* techo bajo (gatear, A7): un rectángulo en g.LOWC con el techo a h sobre el suelo del sitio */
  if (it.low) { const j = g.LOWC.indexOf(it.low); if (j >= 0) g.LOWC.splice(j, 1); it.low = null; }
  if (it.water) { const j = g.WATR.indexOf(it.water); if (j >= 0) g.WATR.splice(j, 1); it.water = null; }
  if (K.water) { it.water = { x: d.x, z: d.z, hw: K.water.hw * s, hd: K.water.hd * s, y: labH(d.x, d.z) + K.water.y * s }; g.WATR.push(it.water); }
  if (K.low) { it.low = { x: d.x, z: d.z, c: Math.cos(d.yaw || 0), s: -Math.sin(d.yaw || 0), hw: K.low.hw * s, hd: K.low.hd * s, h: labH(d.x, d.z) + K.low.h * s }; g.LOWC.push(it.low); }
  for (const [a, b, r] of it.cs) { const p = it.grp.localToWorld(new THREE.Vector3(a, 0, b)); const o = { x: p.x, y: p.z, r: r * s, lab: 1, m: it.grp }; if (K.push) o.push = { m: K.push * s * s, mv: (dx, dz) => pushObj(it, dx, dz), hw: (K.hw || 9) * s, hh: (K.hh || 9.5) * s, carry: K.carry ? (on, gx, gz) => carryObj(it, on, gx, gz) : null, place: (x, y, z, yaw) => { it.grp.position.set(x, y, z); it.grp.rotation.y = yaw; } }; g.OBJ.push(o); it.parts.push(o); } }
/* el alien lo empuja (index.html pushStep): se mueve si no choca con otra cosa, no se sale del recinto y el suelo no sube ni baja de golpe */
/* levantar y llevar (A5): mientras lo lleva no choca (sus círculos se apagan); al dejarlo vuelve a su sitio nuevo */
function carryObj(it, on, gx, gz) { if (on) { for (const q of it.parts) { q.r0 = q.r; q.r = 0; } return; }
  it.d.x = Math.round(gx); it.d.z = Math.round(gz); it.d.yaw = it.grp.rotation.y; placeObj(it); }
function pushObj(it, dx, dz) { const d = it.d, nx = d.x + dx, nz = d.z + dz; if (Math.abs(nx) > BOX - 12 || Math.abs(nz) > BOX - 12) return false; if (Math.abs(labH(nx, nz) - labH(d.x, d.z)) > 2.5) return false;
  for (const o of g.OBJ) { if (it.parts.includes(o)) continue; for (const q of it.parts) if (Math.hypot(o.x - (q.x + dx), o.y - (q.y + dz)) < o.r + q.r - .5) return false; }
  /* se mueve en su sitio (sin rehacer sus círculos de choque: el alien guarda el suyo mientras tira) */
  d.x = nx; d.z = nz; it.grp.position.set(d.x, labH(d.x, d.z) - (OBJK[d.k].sink ?? (LABO[d.k] ? 0 : 1.2)), d.z); for (const q of it.parts) { q.x += dx; q.y += dz; } return true; }

/* crear, quitar y elegir elementos */
function addItem(type, d, tmp) { const it = { type, d, tmp: !!tmp }; LAB.items.push(it);
  if (type === 'terr') { TERR.push(d); rebuildGround(); } else if (type === 'plant') buildPlant(it); else { buildObj(it); g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; rebuildRoutes(); } return it; }
function delItem(it) { const i = LAB.items.indexOf(it); if (i < 0) return; LAB.items.splice(i, 1); if (LAB.esel === it) setEsel(null);
  for (const k of ['box', 'label', 'mesh', 'grp']) if (it[k]) { g.scene.remove(it[k]); KEEP.delete(it[k]); }
  if (it.low) { const j = g.LOWC.indexOf(it.low); if (j >= 0) g.LOWC.splice(j, 1); }
  if (it.water) { const j = g.WATR.indexOf(it.water); if (j >= 0) g.WATR.splice(j, 1); }
  for (const o of it.parts || []) { const j = g.OBJ.indexOf(o); if (j >= 0) g.OBJ.splice(j, 1); }
  if (it.type === 'terr') { TERR.splice(TERR.indexOf(it.d), 1); rebuildGround(); } else { g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; rebuildRoutes(); } }
function itemAt(p) { let best = null, bs = 1e18;
  for (const it of LAB.items) { const d = it.d; let sc;
    if (it.type === 'obj') { const r = Math.max(14, ...it.cs.map(c => Math.hypot(c[0], c[1]) + c[2]).map(v => v * (d.s ?? 1))), dd = Math.hypot(d.x - p.x, d.z - p.z); if (dd > r + 6) continue; sc = dd; }
    else { const [u, v] = loc(d, p.x, p.z); if (Math.abs(u) > d.L / 2 || Math.abs(v) > d.W / 2) continue; sc = (it.type === 'plant' ? 1e6 : 1e9) + d.L * d.W; }
    if (sc < bs) { bs = sc; best = it; } } return best; }
/* contorno del elemento elegido, pegado al suelo */
const SELL = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd24a, depthTest: false, transparent: true })); SELL.renderOrder = 40; SELL.frustumCulled = false; g.scene.add(SELL); KEEP.add(SELL);
function drawSel() { const it = LAB.esel; if (!it || !LAB.items.includes(it)) { SELL.visible = false; return; } const d = it.d, pts = [];
  if (it.type === 'obj') { const r = Math.max(14, ...it.cs.map(c => Math.hypot(c[0], c[1]) + c[2])) * (d.s ?? 1); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283, x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r; pts.push(new THREE.Vector3(x, labH(x, z) + 1.5, z)); } }
  else { const C = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]; for (let k = 0; k < 4; k++) for (let j = 0; j < 12; j++) { const t = j / 12, u = (C[k][0] + (C[k + 1][0] - C[k][0]) * t) * d.L / 2, v = (C[k][1] + (C[k + 1][1] - C[k][1]) * t) * d.W / 2, [x, z] = wld(d, u, v); pts.push(new THREE.Vector3(x, labH(x, z) + 1.5, z)); } pts.push(pts[0].clone()); }
  SELL.geometry.setFromPoints(pts); SELL.visible = true; }
/* el elemento elegido se estira con deslizadores */
const SLD = {
  ramp: [['L', 'Largo', 80, 600, 5], ['W', 'Ancho', 30, 400, 5], ['H', 'Alto', 0, 150, 1], ['yaw', 'Giro', 0, 180, 15]],
  wall: [['L', 'Largo', 10, 500, 5], ['W', 'Ancho', 10, 500, 5], ['H', 'Alto', 2, 160, 1], ['yaw', 'Giro', 0, 180, 15]],
  steps: [['L', 'Largo', 60, 600, 5], ['W', 'Ancho', 30, 400, 5], ['H', 'Alto del escalón', 1, 25, 1], ['yaw', 'Giro', 0, 180, 15]],
  bumps: [['L', 'Largo', 40, 600, 5], ['W', 'Ancho', 40, 400, 5], ['H', 'Altura', 1, 25, 1], ['yaw', 'Giro', 0, 180, 15]],
  plant: [['L', 'Largo', 10, 500, 5], ['W', 'Ancho', 10, 500, 5], ['dens', 'Densidad', .1, 2, .05], ['hs', 'Altura', .3, 2.5, .05], ['yaw', 'Giro', 0, 180, 15]],
  obj: [['s', 'Tamaño', .3, 3, .05], ['yaw', 'Giro', 0, 360, 15]],
};
const itName = it => it.type === 'terr' ? terrName(it.d) : it.type === 'plant' ? PLANTS[it.d.k].n : OBJK[it.d.k].n;
function setEsel(it) { LAB.esel = it; const box = document.getElementById('labedit'); if (!box) return; if (it) LAB.sel = null; if (!it) { box.innerHTML = ''; drawSel(); if (typeof renderInspector === 'function') renderInspector(true); return; }
  const S = SLD[it.type === 'terr' ? it.d.t : it.type], d = it.d, val = k => k === 'yaw' ? Math.round(((d.yaw || 0) * D2R % 360 + 360) % 360) : (d[k] ?? 1);
  box.innerHTML = `<div class="sel"><b>${itName(it)}</b></div>` + S.map(([k, n, a, b, st]) => `<label>${n} <b>${(+val(k)).toFixed(st < 1 ? 2 : 0)}</b><input type="range" data-e="${k}" min="${a}" max="${b}" step="${st}" value="${val(k)}"></label>`).join('')
    + `<div class="row">${B('ed:frame', '🎯 Encuadrar')}${B('ed:dup', '⧉ Duplicar')}${B('ed:del', '🗑 Quitar')}${B('ed:none', '✕ Soltar')}</div><div class="k" style="font-size:11px">Arrastra en el suelo para moverlo (con ✋). Ctrl+Z deshace.</div>`; drawSel(); renderInspector(true); }
let edT = 0, edPend = null;
function editRefresh(it, final) { if (it.type !== 'obj') { const now = performance.now(); if (!final && now - edT < 90) { edPend = it; return; } edT = now; edPend = null; }
  if (it.type === 'terr') rebuildGround(); else if (it.type === 'plant') buildPlant(it); else { placeObj(it); if (final) { g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; rebuildRoutes(); } } drawSel(); }
/* guardar y cargar el diseño (también las manadas) */
const DEFAULT = () => { const H = deg => +(80 * Math.tan(deg / D2R)).toFixed(2); return {
  terr: [{ t: 'ramp', x: -255, z: 245, L: 210, W: 160, H: H(10), yaw: 0 }, { t: 'ramp', x: 0, z: 245, L: 210, W: 160, H: H(20), yaw: 0 }, { t: 'ramp', x: 255, z: 245, L: 210, W: 160, H: H(30), yaw: 0 },
    { t: 'steps', x: -210, z: -245, L: 300, W: 160, H: 5, yaw: 0 }, { t: 'bumps', x: 210, z: -245, L: 300, W: 160, H: 5, yaw: 0 },
    { t: 'wall', x: 287.5, z: 0, L: 165, W: 140, H: 12, yaw: 0 }, { t: 'wall', x: 312.5, z: 0, L: 115, W: 140, H: 28, yaw: 0 }, { t: 'wall', x: 340, z: 0, L: 60, W: 140, H: 60, yaw: 0 },
    /* viga para el equilibrio (A9): un muro de 7 de ancho */ { t: 'wall', x: -60, z: 40, L: 7, W: 130, H: 12, yaw: 0 }],
  plant: [{ k: 'alta', x: -272.5, z: 0, L: 175, W: 170, dens: 1, hs: 1, yaw: 0, seed: 77 }], obj: [{ k: 'tunel', x: 90, z: -70, yaw: 0, s: 1 }, { k: 'cajita', x: 90, z: 40, yaw: 0, s: 1 }, { k: 'charca', x: -150, z: 80, yaw: 0, s: 1 }], herds: [{ kinds: ['doe', 'doe', 'fawn', 'buck'], x: -300, z: 0 }] }; };
function getLayout() { const L = { terr: [], plant: [], obj: [], herds: [] }; for (const it of LAB.items) { if (it.tmp) continue; (it.type === 'terr' ? L.terr : it.type === 'plant' ? L.plant : L.obj).push({ ...it.d }); }
  for (const h of ANI.herds) if (h.list[0]) L.herds.push({ kinds: h.list.map(a => a.kind), x: +h.list[0].x.toFixed(1), z: +h.list[0].z.toFixed(1) }); return L; }
function setLayout(L, noHerds, keepHerds) { setEsel(null); while (LAB.items.length) { const it = LAB.items.pop(); for (const k of ['box', 'label', 'mesh', 'grp']) if (it[k]) { g.scene.remove(it[k]); KEEP.delete(it[k]); } for (const o of it.parts || []) { const j = g.OBJ.indexOf(o); if (j >= 0) g.OBJ.splice(j, 1); } }
  TERR.length = 0; if (!keepHerds) { while (ANI.herds.length) delHerd(ANI.herds[0]); LAB.sel = null; }
  for (const d of L.terr || []) { TERR.push({ ...d }); LAB.items.push({ type: 'terr', d: TERR[TERR.length - 1] }); }
  for (const d of L.plant || []) LAB.items.push({ type: 'plant', d: { ...d } });
  for (const d of L.obj || []) if (OBJK[d.k]) { const it = { type: 'obj', d: { ...d } }; LAB.items.push(it); buildObj(it); }
  rebuildGround(); if (!noHerds && !keepHerds) for (const h of L.herds || []) spawn(h.kinds, h.x, h.z); }

/* ---------- límites de la caja: valla visible, esquinas marcadas, nadie sale ---------- */
const BOX = VALLE ? 2500 : 430;
if (!VALLE) { const post = new THREE.CylinderGeometry(2.2, 2.6, 22, 6), tower = new THREE.CylinderGeometry(7, 8, 54, 8), flag = new THREE.ConeGeometry(9, 16, 4), rail = new THREE.BoxGeometry(1, 2, 1);
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), stone = new THREE.MeshLambertMaterial({ color: 0xb8b2a6, flatShading: true }), red = new THREE.MeshLambertMaterial({ color: 0xd9605a, flatShading: true });
  const grp = new THREE.Group(), E = BOX + 12;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * E, z = sz * E, t = new THREE.Mesh(tower, stone); t.position.set(x, labH(x, z) + 27, z); const f = new THREE.Mesh(flag, red); f.position.set(x, labH(x, z) + 62, z); grp.add(t, f); }
  for (let k = -E + 30; k < E - 10; k += 30) for (const [x, z] of [[k, E], [k, -E], [E, k], [-E, k]]) { const p = new THREE.Mesh(post, wood); p.position.set(x, labH(x, z) + 11, z); grp.add(p); }
  for (const [x, z, w, d] of [[0, E, 2 * E, 0], [0, -E, 2 * E, 0], [E, 0, 0, 2 * E], [-E, 0, 0, 2 * E]]) for (const hy of [8, 17]) { const r = new THREE.Mesh(rail, wood); r.scale.set(w || 1.6, 1, d || 1.6); r.position.set(x, labH(x, z) + hy, z); grp.add(r); }
  g.scene.add(grp); KEEP.add(grp); }
const clampBox = () => { const c = v => Math.max(-BOX, Math.min(BOX, v));
  if (Math.abs(P.x) > BOX || Math.abs(P.y) > BOX) { P.x = c(P.x); P.y = c(P.y); } if (Math.abs(P.tx) > BOX || Math.abs(P.ty) > BOX) { P.tx = c(P.tx); P.ty = c(P.ty); P.path = null; }
  for (const a of ANI.list) { a.x = c(a.x); a.z = c(a.z); if (VM && VM.blocked(a.x, a.z)) [a.x, a.z] = VM.fix(a.x, a.z); } };
const inBox = p => Math.abs(p.x) <= BOX && Math.abs(p.z) <= BOX;
/* ---------- 📣 avisos: el Laboratorio manda una nota (o un error) al servidor local de avisos, que la deja en el buzón de Claude ---------- */
const AVISOS = 'http://127.0.0.1:8770', ERRS = [];
const anotaErr = m => { m = String(m || '').slice(0, 400); ERRS.push(new Date().toTimeString().slice(0, 8) + ' ' + m); if (ERRS.length > 20) ERRS.shift(); return m; };
function captura() { try { g.renderer.render(g.scene, g.camera); const c = g.renderer.domElement, k = Math.min(1, 1280 / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = c.width * k | 0; o.height = c.height * k | 0; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', .82); } catch (e) { return ''; } }
function datosAviso(tipo, nota) { const f = n => Math.round(n * 10) / 10; return { tipo, nota, version: (document.getElementById('verv') || {}).textContent || '', url: location.pathname + location.search, alien: { x: f(P.x), y: f(P.y), yaw: f(P.yaw || 0), vel: f(P.speed || 0), accion: P.act ? P.act.k : null }, camara: { az: f(cam.az || 0), zoom: f(cam.z || 0) }, errores: ERRS.slice(-10), pantalla: innerWidth + 'x' + innerHeight, navegador: navigator.userAgent.slice(0, 160), captura: captura() }; }
async function mandaAviso(d) { const r = await fetch(AVISOS + '/aviso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw new Error('HTTP ' + r.status); }
async function avisar() { const nota = prompt('📣 ¿Qué quieres decirle a Claude? (se manda con una captura y los datos de la escena)'); if (nota === null) return;
  try { await mandaAviso(datosAviso('aviso', nota)); toast('📣 Aviso enviado a Claude'); } catch (e) { toast('📣 No se pudo enviar: ¿está encendido el servidor de avisos?'); } }
{ let ult = 0; const auto = m => { m = anotaErr(m); if (Date.now() - ult < 20000) return; ult = Date.now(); mandaAviso(datosAviso('error', m)).catch(() => {}); };
  addEventListener('error', e => auto((e.message || 'error') + (e.filename ? ' @ ' + e.filename.split('/').pop() + ':' + e.lineno : '')));
  addEventListener('unhandledrejection', e => auto('promesa rechazada: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
  const ce = console.error.bind(console); console.error = (...a) => { anotaErr(a.map(x => x && x.message || String(x)).join(' ')); ce(...a); }; }
let toastT = 0; const toast = msg => { let t = document.getElementById('labtoast'); if (!t) { t = document.createElement('div'); t.id = 'labtoast'; document.body.appendChild(t); } t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, 1600); };

/* ---------- circuito: los ciervos dan vueltas pasando por rampas, escalones y baches ---------- */
const SPOTS = (VALLE ? [[-540, 750], [210, 930], [600, 1050], [-120, 1110]] : [[-400, 245], [400, 245], [400, -245], [-400, -245]]).map(([x, z]) => ({ x, z }));
let LEGS = null;
const legs = () => { if (!LEGS) LEGS = SPOTS.map((p, i) => { const q = SPOTS[(i + 1) % SPOTS.length]; return straightOrNav(p.x, p.z, q.x, q.z); }); return LEGS; };
// ruta: la navegación de ciervos del juego no está expuesta como tal; usamos puntos cada 40 u que rodean obstáculos sencillos
function straightOrNav(ax, az, bx, bz) { const out = [], n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 40));
  for (let i = 0; i <= n; i++) { let x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
    for (const o of g.OBJ) { const dx = x - o.x, dz = z - o.y, d = Math.hypot(dx, dz), rr = o.r + 30; if (d < rr) { const k = d > .1 ? rr / d : 1; x = o.x + dx * k; z = o.y + dz * k + (d > .1 ? 0 : rr); } }
    out.push([x, z]); } return out; }
function nearestSpot(x, z) { let j = 0, bd = 1e9; SPOTS.forEach((p, k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; j = k; } }); return j; }
function spawn(kinds, x, z) { const j = nearestSpot(x, z), path = straightOrNav(x, z, SPOTS[j].x, SPOTS[j].z);
  const home = { spots: SPOTS, legs: legs(), tgt: j, loop: 1 }; const h = g.aniSpawn({ path, home, kinds }); if (!h) return null; h.toSpot = true; select(h.list[0]); return h; }
function rebuildRoutes() { LEGS = null; const L = legs(); for (const h of ANI.herds) if (h.home) h.home.legs = L; }

/* ---------- obstáculos de las pruebas automáticas (temporales: no se guardan con el diseño) ---------- */
function addObj(kind, x, z, yaw = 0) { return addItem('obj', { k: { rock: 'roca', tree: 'pino', log: 'tronco' }[kind], x, z, yaw, s: 1 }, true); }
function delHerd(h) { if (h.susS) g.scene.remove(h.susS); for (const a of h.list) { g.scene.remove(a.m); const i = ANI.list.indexOf(a); if (i >= 0) ANI.list.splice(i, 1); } ANI.herds.splice(ANI.herds.indexOf(h), 1); if (LAB.sel && LAB.sel.h === h) LAB.sel = null; }

/* ---------- selección y forzado ---------- */
function select(a) { if (a && LAB.esel) setEsel(null); LAB.sel = a; refreshSel(); }
const force = {
  walk: h => h.fv = 16, trot: h => h.fv = 42, gallop: h => h.fv = 95, free: h => { h.fv = null; if (h.st === 'graze') { h.st = 'walk'; h.stT = 0; } },
  graze: h => g.grazeStart(h, 1e9), alert: h => { const L = h.list[0]; P.x = P.tx = L.x + Math.sin(L.yaw) * 215; P.y = P.ty = L.z + Math.cos(L.yaw) * 215; P.path = null; },
  flee: h => { if (!g.herdFlee(h)) { const L = h.list[0]; P.x = P.tx = L.x + 90; P.y = P.ty = L.z; P.path = null; } },
  stomp: h => { const L = h.list[0]; L.stomp = 1.4; L.alT = 2; },
};

/* ---------- 4. rayos X ---------- */
const MAXV = 6000;
const mkLines = (color) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3)); geo.setDrawRange(0, 0);
  const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true })); l.renderOrder = 999; l.frustumCulled = false; g.scene.add(l); KEEP.add(l); return l; };
const mkPts = () => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAXV * 3), 3)); geo.setDrawRange(0, 0);
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 7, vertexColors: true, depthTest: false, sizeAttenuation: false })); p.renderOrder = 1000; p.frustumCulled = false; g.scene.add(p); KEEP.add(p); return p; };
const XB = mkLines(0xff8a3d), XC = mkLines(0x49c6ff), XP = mkPts(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
function drawXray() {
  let nb = 0, nc = 0, np = 0; const bp = XB.geometry.attributes.position.array, cp = XC.geometry.attributes.position.array, pp = XP.geometry.attributes.position.array, pc = XP.geometry.attributes.color.array;
  const seg = (arr, n, a, b) => { if (n + 2 > MAXV) return n; arr.set([a.x, a.y, a.z, b.x, b.y, b.z], n * 3); return n + 2; };
  const pt = (p, r, gg, b) => { if (np >= MAXV) return; pp.set([p.x, p.y, p.z], np * 3); pc.set([r, gg, b], np * 3); np++; };
  const circ = (x, z, r) => { const y = labH(x, z) + 1.5; for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.283, a1 = (k + 1) / 16 * 6.283; V.set(x + Math.sin(a0) * r, y, z + Math.cos(a0) * r); V2.set(x + Math.sin(a1) * r, y, z + Math.cos(a1) * r); nc = seg(cp, nc, V, V2); } };
  for (const a of ANI.list) { if (!a.m.visible) continue; a.m.updateMatrixWorld(true);
    if (LAB.xr.bones) a.u.legs.forEach(l => { const js = [l.L, l.j2, l.j3, l.j4]; let prev = null;
      for (const j of js) { j.getWorldPosition(V); if (prev) nb = seg(bp, nb, prev, V); pt(V, 1, .55, .2); prev = V.clone(); }
      V.set(0, -l.len[3], 0); l.j4.localToWorld(V); nb = seg(bp, nb, prev, V); pt(V, 1, .9, .3); });
    if (LAB.xr.feet && a.ft) a.ft.forEach(f => { V.set(f.x, labH(f.x, f.z) + (f.lift || 0), f.z); f.sw ? pt(V, 1, .95, .2) : pt(V, .2, 1, .4); });
    if (LAB.xr.col) { const s = a.s; for (const c of [[a.x + Math.sin(a.yaw) * s * 4.3, a.z + Math.cos(a.yaw) * s * 4.3], [a.x, a.z], [a.x - Math.sin(a.yaw) * s * 4.3, a.z - Math.cos(a.yaw) * s * 4.3]]) circ(c[0], c[1], s * 3); if (a.hp) circ(a.hp[0], a.hp[1], s * 3); } }
  if (LAB.xr.col) for (const o of g.OBJ) circ(o.x, o.y, o.r);
  XB.geometry.setDrawRange(0, nb); XB.geometry.attributes.position.needsUpdate = true; XC.geometry.setDrawRange(0, nc); XC.geometry.attributes.position.needsUpdate = true;
  XP.geometry.setDrawRange(0, np); XP.geometry.attributes.position.needsUpdate = true; XP.geometry.attributes.color.needsUpdate = true;
}
function ghost(a, on) { a.m.traverse(m => { if (!m.isMesh) return; const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const mt of ms) { if (on) { mt.__o ??= [mt.transparent, mt.opacity, mt.depthWrite]; mt.transparent = true; mt.opacity = .28; mt.depthWrite = false; } else if (mt.__o) { [mt.transparent, mt.opacity, mt.depthWrite] = mt.__o; } mt.needsUpdate = true; } }); a.__gh = on; }

/* ---------- 6. telemetría y métricas ---------- */
const MET = { jerk: 0, n: 0, slide: 0, err: 0, ne: 0, prev: new Map(), pf: new Map() };
const CURVE = []; // [t, j2 por pata]
function metrics(dt) { if (dt <= 0) return; for (const a of ANI.list) { if (!a.m.visible || !a.ft) continue;
  a.u.legs.forEach((l, i) => { for (const j of [l.L, l.j2, l.j3, l.j4]) { const p = MET.prev.get(j), r = j.rotation.x; if (p) { const v1 = (r - p[1]), v0 = (p[1] - p[0]); MET.n++; if (Math.abs(v1 - v0) * (1 / 60) / dt > .26) MET.jerk++; MET.prev.set(j, [p[1], r]); } else MET.prev.set(j, [r, r]); }
    const f = a.ft[i]; V.set(0, -l.len[3], 0); l.j4.localToWorld(V); const q = MET.pf.get(l);
    if (!f.sw) { const e = Math.hypot(V.x - f.x, V.y - labH(f.x, f.z), V.z - f.z); MET.err += e; MET.ne++; if (q && !q.sw) MET.slide = Math.max(MET.slide, Math.hypot(V.x - q.x, V.z - q.z)); }
    MET.pf.set(l, { x: V.x, z: V.z, sw: f.sw }); }); } }
const resetMet = () => { MET.jerk = MET.n = MET.slide = MET.err = MET.ne = 0; MET.prev.clear(); MET.pf.clear(); };
let REC = null;
function report() { return { version: document.getElementById('verv')?.textContent, ciervos: ANI.list.length, velocidad_tiempo: LAB.ts,
  tiron_pct: +(100 * MET.jerk / Math.max(1, MET.n)).toFixed(2), error_apoyo_medio: +(MET.err / Math.max(1, MET.ne)).toFixed(3), deslizamiento_max: +MET.slide.toFixed(2),
  fps: +LAB.fps.toFixed(0), ms_fotograma: +LAB.ms.toFixed(1), manadas: ANI.herds.map(h => ({ estado: h.st, forzada: h.fv ?? 'libre', n: h.list.length, tipos: h.list.map(a => a.kind) })) }; }

/* ---------- interfaz: como los editores profesionales (barra arriba, biblioteca a la izquierda, propiedades a la derecha) ---------- */
const css = document.createElement('style'); css.textContent = `
.lp{position:fixed;background:rgba(24,30,26,.9);color:#eef;font:13px Fredoka,system-ui,sans-serif;z-index:60;box-shadow:0 4px 18px rgba(0,0,0,.3);border-radius:14px}
.lp button{background:#3d4a40;color:#eef;border:0;border-radius:8px;padding:5px 7px;margin:2px;font:inherit;cursor:pointer}.lp button.on{background:#e0913a;color:#1a1a1a}.lp button:disabled{opacity:.35}
.lp .row{display:flex;flex-wrap:wrap;align-items:center}.lp .k{opacity:.7}.lp .grp{font-size:11px;opacity:.6;margin:8px 0 2px;text-transform:uppercase;letter-spacing:.05em}
.lp .sep{width:1px;height:24px;background:rgba(255,255,255,.18);margin:0 4px}
#labtop{top:8px;left:0;right:0;margin:0 auto;width:max-content;padding:4px 6px;display:flex;flex-wrap:wrap;align-items:center;max-width:calc(100% - 16px);justify-content:center}
#labtop .ttl{font-weight:600;margin:0 6px 0 4px}
#lablib,#labins{top:60px;bottom:8px;width:236px;overflow:auto;padding:8px 10px}#lablib{left:8px}#labins{right:8px;width:262px}
body.lab-nolib #lablib,body.lab-noins #labins{display:none}
#lablib .cats{display:flex;gap:3px;margin-bottom:6px}#lablib .cats button{flex:1;margin:0;padding:6px 0;font-size:17px}
#lablib input{width:100%;box-sizing:border-box;border:0;border-radius:8px;padding:6px 8px;background:#2c352f;color:#eef;font:inherit;margin-bottom:6px}
#lablib .tiles{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px}#lablib .tiles button{margin:0;padding:6px 2px;display:flex;flex-direction:column;align-items:center;font-size:11px;line-height:1.15;min-height:58px}
#lablib .tiles button i{font-style:normal;font-size:22px;margin-bottom:2px}
#labins .tabs{display:flex;gap:3px;margin-bottom:6px}#labins .tabs button{flex:1;margin:0}
#labins .pane{display:none}#labins .pane.on{display:block}
#labins details{border-top:1px solid rgba(255,255,255,.12);padding:5px 0}#labins summary{cursor:pointer;font-weight:600;margin-bottom:4px}
#labins .bar{height:6px;border-radius:3px;background:#555;margin:2px 0;overflow:hidden}#labins .bar i{display:block;height:100%;background:#e0913a}
#labins .feet{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:3px 0}#labins .feet div{border-radius:6px;padding:2px;text-align:center;font-size:11px}
#labins canvas{width:100%;height:70px;background:rgba(0,0,0,.25);border-radius:8px}
#labscene .it{display:flex;justify-content:space-between;align-items:center;padding:3px 6px;border-radius:7px;cursor:pointer}#labscene .it:hover{background:rgba(255,255,255,.08)}#labscene .it.on{background:rgba(224,145,58,.35)}
#labhud{position:fixed;left:8px;top:8px;background:rgba(24,30,26,.8);color:#eef;font:11px ui-monospace,monospace;border-radius:10px;padding:4px 8px;z-index:61;white-space:pre;pointer-events:none;line-height:1.35}body.lab-nohud #labhud{display:none}
body.lab:not(.lab-nolib) #lablib{top:56px}
#labtip{position:fixed;left:252px;right:396px;bottom:10px;display:flex;justify-content:center;z-index:59;pointer-events:none}#labtip span{background:rgba(24,30,26,.72);color:#eef;font:12px Fredoka,system-ui,sans-serif;border-radius:10px;padding:4px 10px;text-align:center}
body.lab-notip #labtip{display:none}body.lab-nolib #labtip{left:8px}body.lab-noins #labtip{right:130px}
#labset{display:none;top:56px;right:0;left:0;margin:0 auto;width:300px;padding:10px 12px;z-index:63}body.lab-set #labset{display:block}
#labset label{display:flex;align-items:center;gap:8px;margin:5px 0;cursor:pointer}#labset input{accent-color:#e0913a;width:16px;height:16px}
#labctl{display:none;top:56px;left:0;right:0;margin:0 auto;width:max-content;padding:4px 6px 4px 12px;z-index:62;background:rgba(224,145,58,.95);color:#1a1a1a;font-weight:600}body.labctrl #labctl{display:flex;align-items:center;gap:6px}
#labgcam{position:fixed;right:280px;bottom:12px;z-index:60;display:grid;grid-template-columns:repeat(2,40px);gap:3px;background:transparent;box-shadow:none}body.lab-noins #labgcam{right:12px}#labgcam button{margin:0;padding:6px 0;font-size:15px}
body.labspec #labgcam,body.lab:not(.labspec) #labcube{display:none}
body.lab #rotb,body.lab #actb{display:none!important}
@media (max-width:920px),(max-height:520px){
 #labtop{flex-wrap:nowrap;overflow-x:auto;max-width:calc(100% - 12px);top:4px;padding:2px 4px}#labtop .tx{display:none}#labtop button{padding:4px 6px;margin:1px;font-size:12px}#labtop .sep{margin:0 2px}
 #lablib,#labins{top:46px;width:210px;bottom:6px;padding:6px 8px;font-size:12px}#lablib{left:6px}#labins{right:6px}
 #lablib .tiles button{min-height:48px}#lablib .tiles button i{font-size:18px}
 #labhud{top:auto;bottom:6px;left:6px;font-size:10px;padding:3px 6px}body.lab:not(.lab-nolib) #labhud{left:222px}
 #labtip{display:none}#labcube,#labgcam{right:228px;bottom:6px}body.lab-noins #labcube,body.lab-noins #labgcam{right:8px}
 #labset{top:46px;width:260px;max-height:calc(100% - 56px);overflow:auto}#labctl{top:46px}
}
#labcube{position:fixed;right:280px;bottom:12px;z-index:60;display:grid;grid-template-columns:repeat(3,34px);gap:3px}body.lab-noins #labcube{right:12px}#labcube button{margin:0;padding:5px 0;font-size:12px}
body.lab #game{width:100vw!important;height:100vh!important}
body.labspec #rl,body.labspec #rr,body.labspec #zo,body.labspec #zi{display:none!important}
#labtests table{width:100%;font-size:11px;border-collapse:collapse;margin-top:4px}#labtests td{padding:2px 3px;border-top:1px solid rgba(255,255,255,.1)}
#labedit label,#labtune label{display:block;font-size:12px;margin:5px 0 0}#labedit input,#labtune input{width:100%;accent-color:#ffd24a}#labedit label b,#labtune b{float:right;font-weight:600}#labedit .sel{margin:2px 0 4px;color:#ffd24a;font-size:15px}#labtune .ch b{color:#ffd24a}
#labjoy{position:fixed;left:26px;bottom:96px;width:120px;height:120px;border-radius:50%;background:rgba(24,30,26,.45);border:2px solid rgba(255,255,255,.35);z-index:66;display:none;touch-action:none}
#labjoy i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px;border-radius:50%;background:#ffe2a8;box-shadow:0 2px 6px #0006}
#labrun{position:fixed;left:166px;bottom:110px;z-index:66;display:none;font:600 15px Fredoka,system-ui,sans-serif;border:0;border-radius:14px;padding:12px 14px;background:rgba(217,96,90,.9);color:#fff;touch-action:none}
body.labctrl #labjoy,body.labctrl #labrun{display:block}
#labsheet{display:none;position:fixed;inset:0;z-index:81;background:rgba(10,14,12,.8);overflow:auto;font:13px Fredoka,system-ui,sans-serif;color:#eef}body.lab-sheet #labsheet{display:block}#labsheet .bar{position:sticky;top:0;display:flex;gap:10px;align-items:center;padding:8px 12px;background:rgba(24,30,26,.97)}#labsheet .bar b{flex:1}#labsheet .bar a,#labsheet .bar button{background:#3d4a42;color:#eef;border:0;border-radius:8px;padding:6px 12px;font:inherit;cursor:pointer;text-decoration:none}#labsheet img{display:block;max-width:none}
#labhelp{display:none;position:fixed;inset:0;z-index:80;background:rgba(10,14,12,.55);align-items:center;justify-content:center;font:13px Fredoka,system-ui,sans-serif;color:#eef}body.lab-help #labhelp{display:flex}
#labhelp .box{background:rgba(24,30,26,.97);border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.5);width:min(1060px,calc(100% - 24px));max-height:calc(100% - 24px);display:flex;flex-direction:column;overflow:hidden}
#labhelp .hd{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.12)}#labhelp .hd b{font-size:16px;margin-right:auto}
#labhelp button{background:#3d4a40;color:#eef;border:0;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer}#labhelp button.on{background:#e0913a;color:#1a1a1a}
#labhelp .bd{overflow:auto;padding:10px 14px 14px;display:none;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:10px 18px}#labhelp .bd.on{display:grid}
#labhelp section h4{margin:6px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#ffd24a}
#labhelp .r{display:flex;align-items:center;gap:8px;padding:3px 0;border-top:1px solid rgba(255,255,255,.06)}#labhelp .r .k{flex:0 0 150px;display:flex;flex-wrap:wrap;gap:3px;align-items:center}#labhelp .r .d{opacity:.9;line-height:1.3}
#labhelp kbd{display:inline-block;min-width:20px;padding:2px 6px;border-radius:6px;background:#eef0ea;color:#1b211c;font:600 12px ui-monospace,monospace;text-align:center;box-shadow:0 2px 0 #9aa39a;border:1px solid #c9cfc6}
#labhelp .m{display:inline-block;padding:2px 6px;border-radius:6px;background:#2c4a63;color:#dff0ff;font-size:11.5px;white-space:nowrap}
#labhelp .t{display:inline-block;padding:2px 6px;border-radius:6px;background:#4b3d63;color:#eee4ff;font-size:11.5px;white-space:nowrap}
#labhelp .pl{opacity:.6;font-size:11px}
#labhelp .wasd{display:grid;grid-template-columns:repeat(3,26px);gap:3px}#labhelp .wasd kbd{min-width:0;padding:3px 0}
#labhelp .ft{padding:7px 12px;border-top:1px solid rgba(255,255,255,.12);font-size:11.5px;opacity:.75}
#labtoast{position:fixed;left:50%;top:18%;transform:translateX(-50%);background:rgba(217,96,90,.92);color:#fff;font:600 15px Fredoka,system-ui,sans-serif;padding:8px 14px;border-radius:12px;z-index:70;opacity:0;transition:opacity .3s;pointer-events:none}
#labesp{position:fixed;right:10px;top:52px;display:flex;gap:10px;align-items:center;background:rgba(33,37,58,.92);color:#fff;font:500 13px Fredoka,system-ui,sans-serif;padding:6px 8px 6px 12px;border-radius:12px;z-index:60;max-width:94vw}
#labesp button+button{margin-left:-4px}#labesp button{font:600 13px Fredoka,system-ui,sans-serif;background:#ffe2a8;color:#2a2440;border:0;border-radius:9px;padding:5px 10px;cursor:pointer;white-space:nowrap}
#labesp{max-width:min(520px,60vw)}@media (max-width:900px){#labesp .gn{display:none}#labesp{font-size:12px;max-width:44vw}}`;
document.head.appendChild(css);
const B = (id, t, tip) => `<button data-a="${id}"${tip ? ` title="${tip}"` : ''}>${t}</button>`;
const ICON = { caja: '📦', cajita: '📦', tunel: '🕳️', charca: '💧', piedra: '🪨', ramp: '⛰️', wall: '🧱', steps: '🪜', bumps: '〰️', alta: '🌾', corta: '🌱', fina: '🍃', espiga: '🌾', helecho: '🌿', llanten: '🥬', trebol: '☘️', flores: '🌼',
  roca: '🪨', tronco: '🪵', pino: '🌲', arbol: '🌳', arbusto: '🫑', escombros: '🧱', muro: '🏚️', abedul: '🎋', costillar: '🦴', arcos: '🦴', craneo: '💀', huesos: '🦴', coche: '🚗', bloque: '⬜', senal: '🪧', aro: '⭕', postes: '🚧', fawn: '🦌', doe: '🦌', buck: '🦌', herd: '🦌🦌' };
const CATS = { terr: { i: '⛰️', n: 'Terreno', l: Object.keys(TINFO).map(k => ['p:' + k, TINFO[k].n, ICON[k]]) },
  plant: { i: '🌿', n: 'Plantas', l: Object.entries(PLANTS).map(([k, v]) => ['pl:' + k, v.n, ICON[k]]) },
  obj: { i: '🪨', n: 'Objetos', l: Object.entries(OBJK).filter(([k]) => !k.startsWith('v_')).map(([k, v]) => ['o:' + k, v.n, ICON[k] || '📦']) },
  crit: { i: '🦌', n: 'Criaturas', l: [['fawn', 'Cría', '🦌'], ['doe', 'Hembra', '🦌'], ['buck', 'Macho', '🦌'], ['herd', 'Manada', '🦌🦌']] },
  valle: { i: '🏞️', n: 'Piezas del valle', l: Object.entries(OBJK).filter(([k]) => k.startsWith('v_')).map(([k, v]) => ['o:' + k, v.n, v.ico]) },
  alien: { i: '👕', n: 'Alien: calzado, mochila, traje y texturas (los del Taller)', l: VARM.TIPOS.flatMap(([t, ic, L]) => L.map(([k, n]) => ['v:' + t + ':' + k, n, ic])) } };
LAB.cat = 'terr'; LAB.q = '';
const top = document.createElement('div'); top.id = 'labtop'; top.className = 'lp';
top.innerHTML = `<span class="ttl">🧪<span class="tx"> Lab</span></span>${B('lib', '📚', 'Biblioteca')}${B('ins', '🔍', 'Propiedades')}${B('avisar', '📣', 'Avisar a Claude: nota + captura + datos')}<span class="sep"></span>
${B('pause', '⏸', 'Pausa (P)')}${B('step', '⏭', 'Un fotograma (N)')}${B('ts.25', '¼×')}${B('ts.5', '½×')}${B('ts1', '1×')}${B('ts2', '2×')}<span class="sep"></span>
${B('t:pick', '✋', 'Elegir y mover (V)')}${B('t:erase', '🗑', 'Borrar (B)')}${B('undo', '↶', 'Deshacer (Ctrl+Z)')}${B('redo', '↷', 'Rehacer (Ctrl+Y)')}<span class="sep"></span>
${B('cam:spec', '🎥<span class="tx"> Espectador</span>', 'Cámara libre: se ve desde todos los ángulos (C cambia)')}${B('cam:game', '👁<span class="tx"> Juego</span>', 'La cámara del juego, como la ve quien juega (C cambia)')}${B('sneak', '🤫', 'Sigilo del alien (Z o Ctrl)')}<span class="sep"></span>
${ADM ? B('valle', VALLE ? '🧪<span class="tx"> Gimnasio</span>' : '🏞️<span class="tx"> Valle</span>', VALLE ? 'Volver al gimnasio de pruebas' : 'Ir al valle del surco (solo administradores)') : ''}${B('hud', '📊', 'Mostrar u ocultar los datos: fps, ms… (H)')}${B('set', '⚙', 'Opciones')}${B('help', '?', 'Atajos y controles')}${B('exit', 'Salir')}`;
const lib = document.createElement('div'); lib.id = 'lablib'; lib.className = 'lp';
lib.innerHTML = `<div class="cats">${Object.entries(CATS).map(([k, c]) => `<button data-a="cat:${k}" title="${c.n}">${c.i}</button>`).join('')}</div>
<input id="labq" placeholder="Buscar…" autocomplete="off"><div class="grp" id="labcatn"></div><div class="tiles" id="labtiles"></div>
<div class="k" style="font-size:11px;margin-top:6px">Elige y toca el suelo dentro de la valla. Las plantas y objetos se pueden poner seguidos; Esc suelta la herramienta.</div>
<div class="grp">Diseño</div><div class="row">${B('lay:save', '💾 Guardar copia')}${B('lay:load', '📂 Cargar copia')}${B('lay:def', '↺ Por defecto')}${B('clear', '🧹 Vaciar')}</div>
<div class="k" style="font-size:11px">Todo se guarda solo: al volver a entrar sigue como lo dejaste.</div>`;
const ins = document.createElement('div'); ins.id = 'labins'; ins.className = 'lp';
ins.innerHTML = `<div class="tabs">${B('pt:props', '🔍 Propiedades')}${B('pt:dbg', '🧪 Depurar')}</div>
<div class="pane" data-p="props">
 <div id="labedit"></div>
 <div id="labdeer"><div class="grp">Ciervo elegido</div><div id="labsel" class="k"></div>
  <div class="row">${B('ctrl', '🎮 Controlarlo')}${B('follow', '📌 Seguir')}${B('ed:frame', '🎯 Encuadrar')}${B('sel:none', '✕ Soltar')}</div>
  <div class="grp">Marcha</div><div class="row">${B('f:walk', 'Paso')}${B('f:trot', 'Trote')}${B('f:gallop', 'Galope')}${B('f:free', 'Libre')}</div>
  <div class="grp">Conducta</div><div class="row">${B('f:graze', 'Pastar')}${B('f:alert', 'Alerta')}${B('f:flee', 'Huir')}${B('f:stomp', 'Pisotón')}</div>
  <canvas id="labcv" width="460" height="140"></canvas><div class="k" style="font-size:11px">Rodilla/corvejón (j2) de las 4 patas, últimos 3 s</div></div>
 <div id="labscene"></div></div>
<div class="pane" data-p="dbg">
 <details open><summary>Rayos X</summary><div class="row">${B('x:bones', 'Esqueleto')}${B('x:feet', 'Pezuñas')}${B('x:col', 'Choques')}${B('x:ghost', 'Fantasma')}</div></details>
 <details open><summary>Medir en vivo</summary><div id="labmet" class="k"></div><div class="row">${B('rec', '⏺ Medir 10 s')}${B('copy', '📋 Copiar informe')}${B('mreset', 'Reiniciar')}</div></details>
 <details open><summary>Pruebas automáticas</summary><div class="k" style="font-size:11px">Montan el diseño por defecto, puntúan y te devuelven tu diseño</div><div class="row">${B('atests', '👽 Alien')}${B('tests', '🦌 Ciervos')}${B('sheet', '🔬 Revisión')}${B('sheetpk', '🎒 Mochila')}${B('lidtg', '🎒 Abrir tapa')}${B('bagan', '🎒 Sacar y abrir la mochila')}</div><div id="labtests"></div></details>
 <details><summary>Ajustes de los ciervos</summary><div class="k" style="font-size:11px">Cambia en vivo cómo se mueven y reaccionan. "Copiar valores" da los cambios para pasarlos al juego.</div><div id="labtune"></div>
  <div class="row">${B('tu:reset', '↺ Restablecer')}${B('tu:copy', '📋 Copiar valores')}</div></details></div>`;
const help = document.createElement('div'); help.id = 'labhelp'; help.className = 'lp';
const Kb = (...k) => k.map(x => x === '+' ? '<span class="pl">+</span>' : x === '/' ? '<span class="pl">o</span>' : `<kbd>${x}</kbd>`).join('');
const Ms = t => `<span class="m">🖱 ${t}</span>`, Tc = t => `<span class="t">👆 ${t}</span>`;
const WASD = '<span class="wasd"><i></i><kbd>W</kbd><i></i><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>';
const ROW = (k, d) => `<div class="r"><div class="k">${k}</div><div class="d">${d}</div></div>`, SEC = (t, rows) => `<section><h4>${t}</h4>${rows.join('')}</section>`;
help.innerHTML = `<div class="box"><div class="hd"><b>🎮 Controles del Laboratorio</b>${B('hp:pc', '💻 PC')}${B('hp:touch', '📱 Táctil')}${B('hp:btn', '🔘 Botones')}${B('help', '✕')}</div>
<div class="bd" data-h="pc">
${SEC('👽 Mover al alien', [ROW(WASD + Kb('/', '↑', '←', '↓', '→'), 'Andar (va hacia donde mira la cámara)'), ROW(Kb('Mayús'), 'Mantener mientras andas: correr'), ROW(Kb('Z', '/', 'Ctrl'), 'Sigilo: se agacha y no hace ruido (otra vez para quitarlo)'), ROW(Ms('Clic izq.') + ' en el suelo', 'Ir hasta ahí (rodea lo que estorba)')])}
${SEC('🎥 Cámara espectador', [ROW(Ms('Clic izq.') + ' + arrastrar', 'Girar alrededor (desde cualquier ángulo)'), ROW(Kb('Mayús') + ' + ' + Ms('arrastrar'), 'Desplazar la vista (también con la rueda pulsada)'), ROW(Ms('Rueda'), 'Acercar y alejar'), ROW(Ms('Clic der.') + ' mantenido + ' + Kb('W', 'A', 'S', 'D'), 'Volar libre'), ROW(Ms('Clic der.') + ' + ' + Kb('Q', '/', 'E'), 'Bajar / subir volando (' + Kb('Mayús') + ' más rápido)'), ROW(Kb('F'), 'Encuadrar lo elegido'), ROW(Kb('C'), 'Cambiar a la cámara del juego')])}
${SEC('👁 Cámara del juego', [ROW(Kb('Q', '/', 'E'), 'Girar 45° (mantener: girar seguido)'), ROW(Ms('Rueda'), 'Acercar y alejar'), ROW(Kb('C'), 'Volver al espectador')])}
${SEC('🧱 Construir y editar', [ROW(Ms('Clic') + ' ficha y suelo', 'Elige en la biblioteca y haz clic dentro de la valla para ponerlo'), ROW(Kb('V'), 'Elegir y mover: clic en una pieza y arrástrala'), ROW(Kb('B'), 'Borrar: clic en lo que quieras quitar'), ROW(Kb('Supr'), 'Quitar lo elegido'), ROW(Kb('Ctrl', '+', 'Z'), 'Deshacer'), ROW(Kb('Ctrl', '+', 'Y'), 'Rehacer'), ROW(Kb('Ctrl', '+', 'D'), 'Duplicar lo elegido'), ROW(Kb('Esc'), 'Soltar la herramienta y cerrar ventanas')])}
${SEC('🦌 Ciervos', [ROW(Ms('Clic') + ' en un ciervo', 'Elegirlo (sus datos salen a la derecha)'), ROW('Botón <b>🎮 Controlarlo</b>', 'Después ' + Kb('W', 'A', 'S', 'D') + ' lo mueven y ' + Kb('Mayús') + ' corre'), ROW('Botón <b>✕ Dejar</b>', 'Arriba en naranja: vuelves al alien')])}
${SEC('⏱ Tiempo y vista', [ROW(Kb('P'), 'Pausa'), ROW(Kb('N'), 'Avanzar un fotograma'), ROW(Kb('1', '2', '3', '4'), 'Velocidad ¼× ½× 1× 2×'), ROW(Kb('X') + Kb('K') + Kb('G'), 'Rayos X: esqueleto, choques, fantasma'), ROW(Kb('H'), 'Mostrar u ocultar los datos (fps…)'), ROW(Kb('?') + Kb('/', 'F1'), 'Abrir o cerrar esta ayuda')])}
</div>
<div class="bd" data-h="touch">
${SEC('👽 Mover al alien', [ROW(Tc('Tocar') + ' el suelo', 'Ir hasta ahí; si está lejos, corre'), ROW('Botón <b>🤫</b>', 'Sigilo')])}
${SEC('🎥 Cámara espectador', [ROW(Tc('1 dedo') + ' arrastrar', 'Girar alrededor'), ROW(Tc('2 dedos') + ' pellizcar', 'Acercar y alejar'), ROW(Tc('2 dedos') + ' arrastrar', 'Desplazar la vista'), ROW('Botones abajo a la dcha.', 'Vistas: arriba, frente, lados, isométrica, a ras de suelo')])}
${SEC('👁 Cámara del juego', [ROW('Botones <b>↺ ↻</b>', 'Girar la cámara'), ROW('Botones <b>− +</b>', 'Alejar y acercar')])}
${SEC('🧱 Construir y editar', [ROW(Tc('Tocar') + ' ficha y suelo', 'Elige en 📚 y toca dentro de la valla'), ROW('<b>✋</b> + ' + Tc('arrastrar'), 'Mover una pieza; las barras la estiran'), ROW('<b>🗑</b> + ' + Tc('tocar'), 'Quitar'), ROW('<b>↶ ↷</b>', 'Deshacer y rehacer')])}
${SEC('🦌 Ciervos', [ROW(Tc('Tocar') + ' un ciervo', 'Elegirlo'), ROW('<b>🎮 Controlarlo</b>', 'Aparecen un joystick y el botón Correr'), ROW('<b>✕ Dejar</b>', 'Volver al alien')])}
</div>
<div class="bd" data-h="btn">
${SEC('Barra de arriba', [ROW('<b>📚 🔍</b>', 'Mostrar u ocultar la biblioteca y las propiedades'), ROW('<b>⏸ ⏭</b>', 'Pausa y un fotograma'), ROW('<b>¼× ½× 1× 2×</b>', 'Velocidad del tiempo'), ROW('<b>✋ 🗑</b>', 'Elegir y mover · borrar'), ROW('<b>↶ ↷</b>', 'Deshacer · rehacer'), ROW('<b>🎥 / 👁</b>', 'Cámara espectador o del juego'), ROW('<b>🤫</b>', 'Sigilo del alien'), ROW('<b>📊</b>', 'Datos: fps, ms, ciervos, piezas'), ROW('<b>⚙</b>', 'Opciones: datos, consejos, nombres, controles, sonido'), ROW('<b>?</b>', 'Esta ayuda'), ROW('<b>Salir</b>', 'Volver al juego (todo queda guardado)')])}
${SEC('Biblioteca (izquierda)', [ROW('<b>⛰️ 🌿 🪨 🦌</b>', 'Terreno, plantas, objetos y criaturas'), ROW('<b>Buscar…</b>', 'Encuentra cualquier cosa por su nombre'), ROW('<b>💾 📂</b>', 'Guardar y cargar una copia del diseño'), ROW('<b>↺ Por defecto</b>', 'El diseño de pruebas de siempre'), ROW('<b>🧹 Vaciar</b>', 'Quitar todo (Ctrl+Z lo recupera)')])}
${SEC('Propiedades (derecha)', [ROW('<b>🔍 Propiedades</b>', 'Lo elegido con sus barras, o la lista de todo lo que hay'), ROW('<b>🎯 ⧉ 🗑 ✕</b>', 'Encuadrar, duplicar, quitar, soltar'), ROW('<b>🧪 Depurar</b>', 'Rayos X, medir, pruebas automáticas, ajustes de ciervos')])}
${SEC('Abajo a la derecha', [ROW('<b>⬆ Fr ◇ ◀ 👁 ▶</b>', 'Vistas del espectador'), ROW('<b>↺ ↻ − +</b>', 'Cámara del juego: girar y zoom')])}
</div>
<div class="ft">Todo se guarda solo: al volver a entrar sigue como lo dejaste. ${Kb('Esc')} o ✕ cierra esta ventana.</div></div>`;
const cube = document.createElement('div'); cube.id = 'labcube'; cube.className = 'lp'; cube.style.background = 'transparent'; cube.style.boxShadow = 'none';
cube.innerHTML = `${B('v:top', '⬆', 'Desde arriba')}${B('v:front', 'Fr', 'De frente al alien')}${B('v:iso', '◇', 'Isométrica')}${B('v:left', '◀', 'Lado izquierdo')}${B('v:low', '👁', 'A ras de suelo')}${B('v:right', '▶', 'Lado derecho')}`;
const hud = document.createElement('div'); hud.id = 'labhud';
const tip = document.createElement('div'); tip.id = 'labtip';
const setp = document.createElement('div'); setp.id = 'labset'; setp.className = 'lp';
LAB.opt = { hud: true, tip: true, names: true };
setp.innerHTML = `<b>Opciones</b><label><input type="checkbox" data-o="hud"> Mostrar los datos (fps, ms, ciervos…)</label><label><input type="checkbox" data-o="tip"> Mostrar consejos abajo</label><label><input type="checkbox" data-o="names"> Mostrar nombres de las piezas</label>
<div class="grp">Controles del alien</div><div class="row">${B('ctl:tap', '👆 Tocar y ir')}${B('ctl:joy', '🕹 Joystick')}</div>
<div class="grp">Paneles</div><div class="row">${B('lib', '📚 Biblioteca')}${B('ins', '🔍 Propiedades')}</div>
<div class="grp">Sonido</div><div class="row">${B('snd', '🔊 Sonido sí / no')}</div><div class="row" style="justify-content:flex-end">${B('set', 'Cerrar')}</div>`;
const ctlChip = document.createElement('div'); ctlChip.id = 'labctl'; ctlChip.className = 'lp'; ctlChip.innerHTML = `<span id="labctln">🦌 Controlas un ciervo</span>${B('ctrl', '✕ Dejar')}`;
const gcam = document.createElement('div'); gcam.id = 'labgcam'; gcam.className = 'lp';
gcam.innerHTML = `${B('gc:rl', '↺', 'Girar a la izquierda')}${B('gc:rr', '↻', 'Girar a la derecha')}${B('gc:zo', '−', 'Alejar (rueda)')}${B('gc:zi', '+', 'Acercar (rueda)')}`;
document.body.append(top, lib, ins, help, cube, hud, tip, setp, ctlChip, gcam);
function helpTab(t) { LAB.htab = t; help.querySelectorAll('.bd').forEach(x => x.classList.toggle('on', x.dataset.h === t)); help.querySelectorAll('[data-a^="hp:"]').forEach(b => b.classList.toggle('on', b.dataset.a === 'hp:' + t)); }
helpTab(matchMedia('(pointer: coarse)').matches ? 'touch' : 'pc');
help.addEventListener('click', e => { e.stopPropagation(); if (e.target === help) { act('help'); return; } const b = e.target.closest('button[data-a]'); if (!b) return; if (b.dataset.a.startsWith('hp:')) helpTab(b.dataset.a.slice(3)); else act(b.dataset.a); });
['pointerdown', 'wheel'].forEach(ev => help.addEventListener(ev, e => e.stopPropagation()));
function applyOpt() { for (const k of ['hud', 'tip']) document.body.classList.toggle('lab-no' + k, !LAB.opt[k]); setp.querySelectorAll('input[data-o]').forEach(i => i.checked = !!LAB.opt[i.dataset.o]);
  for (const it of LAB.items) if (it.label) it.label.visible = !!LAB.opt.names; }
setp.addEventListener('change', e => { const i = e.target.closest('input[data-o]'); if (!i) return; LAB.opt[i.dataset.o] = i.checked; applyOpt(); saveState(); });
const el = { querySelectorAll: s => document.querySelectorAll(['#labtop', '#lablib', '#labins', '#labcube', '#labset', '#labctl', '#labgcam'].map(p => s.split(',').map(x => p + ' ' + x).join(',')).join(',')) };
const compact = () => innerWidth <= 920 || innerHeight <= 520; if (compact()) document.body.classList.add('lab-nolib', 'lab-noins');
function renderLib() { const c = CATS[LAB.cat], q = LAB.q.trim().toLowerCase(), list = q ? Object.values(CATS).flatMap(c2 => c2.l) : c.l;
  document.getElementById('labcatn').textContent = q ? 'Resultados' : c.n;
  document.getElementById('labtiles').innerHTML = list.filter(([, n]) => !q || n.toLowerCase().includes(q)).map(([t, n, i]) => `<button data-a="t:${t}"><i>${i}</i>${n}</button>`).join('') || '<div class="k">Nada con ese nombre</div>'; syncButtons(); }
function setPane(p) { LAB.pane = p; ins.querySelectorAll('.pane').forEach(x => x.classList.toggle('on', x.dataset.p === p)); syncButtons(); }
/* panel de propiedades: lo elegido; si no hay nada, la lista de la escena (como el "explorador" de los editores) */
let sceneSig = '';
function renderInspector(force) { const deer = !!(LAB.sel && ANI.list.includes(LAB.sel)); document.getElementById('labdeer').style.display = deer && !LAB.esel ? '' : 'none';
  const sc = document.getElementById('labscene'); const show = !LAB.esel && !deer; sc.style.display = show ? '' : 'none'; if (!show) { sceneSig = ''; return; }
  const sig = LAB.items.length + '|' + ANI.herds.length + '|' + LAB.items.map(i => i.d.k || i.d.t).join(); if (!force && sig === sceneSig) return; sceneSig = sig;
  const grp = (n, arr) => arr.length ? `<div class="grp">${n} (${arr.length})</div>` + arr.join('') : '';
  const row = (i, it) => `<div class="it" data-i="${i}"><span>${ICON[it.d.t || it.d.k] || '📦'} ${itName(it)}</span><span class="k">${Math.round(it.d.x)}, ${Math.round(it.d.z)}</span></div>`;
  const L = LAB.items.map((it, i) => [i, it]).filter(([, it]) => !it.tmp);
  sc.innerHTML = `<div class="grp">Escena</div><div class="k" style="font-size:11px">Nada elegido. Toca algo en la lista o en el suelo (con ✋).</div>
   <div class="it" data-al="1"><span>👽 Alien</span><span class="row">${B('al:here', 'Al centro')}${B('follow', '📌')}${B('al:frame', '🎯')}</span></div>`
   + grp('Terreno', L.filter(([, it]) => it.type === 'terr').map(([i, it]) => row(i, it))) + grp('Plantas', L.filter(([, it]) => it.type === 'plant').map(([i, it]) => row(i, it)))
   + grp('Objetos', L.filter(([, it]) => it.type === 'obj').map(([i, it]) => row(i, it)))
   + grp('Manadas', ANI.herds.map((h, i) => `<div class="it" data-h="${i}"><span>🦌 ${h.list.map(a => NAMES[a.kind] || a.kind).join(', ')}</span><span class="k">${h.st}</span></div>`)); }
document.getElementById('labscene').addEventListener('click', e => { if (e.target.closest('button')) return; const r = e.target.closest('.it'); if (!r) return;
  if (r.dataset.i != null) { const it = LAB.items[+r.dataset.i]; if (it) { setEsel(it); frameOn(it.d.x, it.d.z, it.type === 'obj' ? 60 : Math.max(it.d.L, it.d.W)); } }
  else if (r.dataset.h != null) { const h = ANI.herds[+r.dataset.h]; if (h) { select(h.list[0]); frameOn(h.list[0].x, h.list[0].z, 90); } }
  else if (r.dataset.al) frameOn(P.x, P.y, 50); renderInspector(true); syncButtons(); });
/* (el alien de Blender se quitó entero el 2026-12-18 por decisión de Conciencia) */
try { localStorage.removeItem('polvo-lab-blender'); localStorage.removeItem('polvo-blender-elige'); } catch (e) {}
function syncButtons() { el.querySelectorAll('button[data-a]').forEach(b => { const a = b.dataset.a; let on = false;
  if (a === 'pause') on = LAB.paused; else if (a.startsWith('ts')) on = !LAB.paused && LAB.ts === +a.slice(2); else if (a.startsWith('t:v:')) { const [, , t, k] = a.split(':'); on = VAR.estado()[t] === k; } else if (a.startsWith('t:')) on = LAB.tool === a.slice(2); else if (a.startsWith('x:')) on = LAB.xr[a.slice(2)];
  else if (a.startsWith('cat:')) on = LAB.cat === a.slice(4) && !LAB.q; else if (a.startsWith('pt:')) on = LAB.pane === a.slice(3); else if (a === 'help') on = document.body.classList.contains('lab-help');
  else if (a === 'lib') on = !document.body.classList.contains('lab-nolib'); else if (a === 'ins') on = !document.body.classList.contains('lab-noins');
  else if (a === 'hud') on = !!LAB.opt.hud; else if (a === 'set') on = document.body.classList.contains('lab-set'); else if (a.startsWith('ctl:')) on = g.CTL && g.CTL.mode === a.slice(4); else if (a === 'cam:spec') on = LAB.cam === 'spec'; else if (a === 'cam:game') on = LAB.cam === 'game'; else if (a === 'undo') b.disabled = !UNDO.length; else if (a === 'redo') b.disabled = !REDO.length;
  else if (a === 'follow') on = SP.follow; else if (a === 'sneak') on = !!P.sneak; else if (a === 'ctrl') on = !!LAB.ctrl; else if (a === 'rec') on = !!REC;
  else if (a.startsWith('f:') && LAB.sel) { const h = LAB.sel.h, k = a.slice(2); on = k === 'walk' ? h.fv === 16 : k === 'trot' ? h.fv === 42 : k === 'gallop' ? h.fv === 95 : k === 'free' ? h.fv == null : k === 'graze' ? h.st === 'graze' : k === 'alert' ? h.st === 'alert' : k === 'flee' ? h.st === 'flee' : false; }
  b.classList.toggle('on', on); }); renderInspector(); }
function act(a, b) {
  if (a === 'avisar') { avisar(); return; }
  if (a === 'atests') { LAB.atests = null; alienTests(); return; } if (a === 'sheet') { reviewSheet(); return; } if (a === 'sheetpk') { reviewSheet('pack'); return; } if (a === 'lidtg') { LAB.lidOpen = !LAB.lidOpen; return; } if (a === 'tests') { LAB.tests = null; runTests(); return; }
  if (a === 'bagan') { P.act = null; P.speed = 0; P.tx = P.x; P.ty = P.y; g.bagStart(false); toast('Se quita la mochila, la abre, rebusca y se la vuelve a poner'); return; }
  if (a === 'sneak') { P.sneak = !P.sneak; toast(P.sneak ? 'Sigilo: agachado y en silencio (Z o Ctrl)' : 'Sigilo desactivado'); }
  else if (a === 'ctrl') setCtrl(!LAB.ctrl && LAB.sel);
  else if (a === 'tu:reset') { Object.assign(g.DTUNE, TDEF); buildTune(); } else if (a === 'tu:copy') { const d = {}; for (const k in TDEF) if (g.DTUNE[k] !== TDEF[k]) d[k] = g.DTUNE[k]; navigator.clipboard?.writeText(JSON.stringify(d)).catch(() => {}); toast(Object.keys(d).length ? 'Valores copiados' : 'Sin cambios'); }
  else if (a === 'hud') { LAB.opt.hud = !LAB.opt.hud; applyOpt(); } else if (a === 'set') document.body.classList.toggle('lab-set');
  else if (a.startsWith('ctl:')) { g.ctlSet && g.ctlSet(a.slice(4)); toast(a === 'ctl:tap' ? 'Tocar y ir: toca el suelo y el alien va' : 'Joystick: arrastra en la mitad izquierda'); }
  else if (a === 'snd') document.getElementById('sndb')?.click(); else if (a.startsWith('gc:')) document.getElementById(a.slice(3))?.click();
  else if (a.startsWith('cat:')) { LAB.cat = a.slice(4); LAB.q = ''; document.getElementById('labq').value = ''; renderLib(); }
  else if (a.startsWith('pt:')) setPane(a.slice(3));
  else if (a === 'lib' || a === 'ins') { const open = document.body.classList.toggle('lab-no' + a) === false; if (open && compact()) document.body.classList.add('lab-no' + (a === 'lib' ? 'ins' : 'lib')); }
  else if (a === 'help') document.body.classList.toggle('lab-help'); else if (a === 'exit') { saveState(); location.href = location.pathname; } else if (a === 'valle') { saveState(); location.href = location.pathname + (VALLE ? '?lab' : '?lab&valle'); }
  else if (a === 'pause') LAB.paused = !LAB.paused; else if (a === 'step') { LAB.paused = true; LAB.stepN++; } else if (a.startsWith('ts')) { LAB.ts = +a.slice(2); LAB.paused = false; }
  else if (a.startsWith('t:v:')) { const [, , t, k] = a.split(':'); VAR.elegir(t, k); const T = VARM.TIPOS.find(x => x[0] === t), n = ((T && T[2].find(x => x[0] === k)) || [, k])[1]; toast((T ? T[1] : '👕') + ' ' + n); syncButtons(); }
  else if (a.startsWith('t:')) { const t = a.slice(2); LAB.tool = LAB.tool === t ? null : t; }
  else if (a === 'undo') undo(); else if (a === 'redo') redo();
  else if (a.startsWith('cam:')) setCam(a.slice(4)); else if (a.startsWith('v:')) viewPreset(a.slice(2));
  else if (a === 'clear') { pushUndo(); setLayout({}); toast('Caja vacía (Ctrl+Z para deshacer)'); }
  else if (a === 'lay:save') { localStorage.setItem(LK, JSON.stringify(getLayout())); toast('Copia guardada'); }
  else if (a === 'lay:load') { let L = null; try { L = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) {} if (L) { pushUndo(); setLayout(L); toast('Copia cargada'); } else toast('No hay copia guardada'); }
  else if (a === 'lay:def') { pushUndo(); setLayout(DEFAULT()); toast('Diseño por defecto'); }
  else if (a === 'ed:del' && LAB.esel) { pushUndo(); delItem(LAB.esel); } else if (a === 'ed:none') setEsel(null); else if (a === 'sel:none') { LAB.sel = null; if (LAB.ctrl) setCtrl(null); }
  else if (a === 'ed:frame') { const e = LAB.esel; if (e) frameOn(e.d.x, e.d.z, e.type === 'obj' ? 60 : Math.max(e.d.L, e.d.W)); else if (LAB.sel) frameOn(LAB.sel.x, LAB.sel.z, 90); }
  else if (a === 'ed:dup' && LAB.esel) dupSel();
  else if (a.startsWith('x:')) { const k = a.slice(2); LAB.xr[k] = !LAB.xr[k]; if (k === 'ghost') for (const d of ANI.list) ghost(d, LAB.xr.ghost); }
  else if (a.startsWith('f:') && LAB.sel) force[a.slice(2)](LAB.sel.h);
  else if (a === 'follow') { if (LAB.cam !== 'spec') setCam('spec'); SP.follow = !SP.follow; } else if (a === 'al:here') { P.x = P.tx = 0; P.y = P.ty = -80; P.path = null; } else if (a === 'al:frame') frameOn(P.x, P.y, 50);
  else if (a === 'rec') { resetMet(); REC = { t: 10 }; } else if (a === 'mreset') resetMet();
  else if (a === 'copy') { const txt = JSON.stringify(report(), null, 1); navigator.clipboard?.writeText(txt).catch(() => {}); LAB.last = txt; b.textContent = '✔ Copiado'; setTimeout(() => b.textContent = '📋 Copiar informe', 1500); }
  syncButtons(); }
for (const p of [top, lib, ins, cube, setp, ctlChip, gcam]) { p.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); }); p.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; e.stopPropagation(); act(b.dataset.a, b); });
  ['pointerdown', 'wheel'].forEach(ev => p.addEventListener(ev, e => e.stopPropagation())); }
document.getElementById('labq').addEventListener('input', e => { LAB.q = e.target.value; renderLib(); });
document.getElementById('labq').addEventListener('keydown', e => e.stopPropagation());
function dupSel() { const o = LAB.esel; if (!o) return; pushUndo(); const d = { ...o.d }, [x, z] = o.type === 'obj' ? [d.x + 40, d.z] : wld(d, 0, d.W / 2 + 20); d.x = Math.round(Math.max(-BOX, Math.min(BOX, x))); d.z = Math.round(Math.max(-BOX, Math.min(BOX, z))); if (d.seed) d.seed++; setEsel(addItem(o.type, d)); }

/* ---------- deshacer / rehacer ---------- */
const UNDO = [], REDO = [];
function pushUndo() { if (LAB.testing) return; UNDO.push(JSON.stringify(getLayout())); if (UNDO.length > 60) UNDO.shift(); REDO.length = 0; setTimeout(syncButtons); }
function undo() { if (!UNDO.length) return toast('Nada que deshacer'); REDO.push(JSON.stringify(getLayout())); setLayout(JSON.parse(UNDO.pop())); toast('Deshecho'); syncButtons(); }
function redo() { if (!REDO.length) return toast('Nada que rehacer'); UNDO.push(JSON.stringify(getLayout())); setLayout(JSON.parse(REDO.pop())); toast('Rehecho'); syncButtons(); }

/* ---------- cámara espectador: órbita libre alrededor de un punto, desde cualquier ángulo, y vuelo ---------- */
const SPC = new THREE.PerspectiveCamera(45, 1, 1, VALLE ? 22000 : 8000); SPC.layers.mask = g.camera.layers.mask;
const SP = { fx: 0, fy: 0, fz: 0, yaw: .6, pitch: .55, dist: 520, t: null, follow: false }; LAB.SP = SP;
const R0r = g.renderer.render.bind(g.renderer); g.renderer.render = (s, c) => { if (LAB.cam === 'spec' && c === g.camera) { SPC.layers.mask = c.layers.mask; c = SPC; } const out = R0r(s, c); if (LAB.grab && c === SPC) { const f = LAB.grab; LAB.grab = null; f(); } return out; };
LAB.SP = SP; LAB.SPC = SPC; const activeCam = () => LAB.cam === 'spec' ? SPC : g.camera;
function setCam(m) { if (m === 'spec' && LAB.cam !== 'spec') LAB.gaz = [cam.az, cam.taz]; if (m === 'game' && LAB.cam === 'spec' && LAB.gaz) [cam.az, cam.taz] = LAB.gaz; SP.follow = m === 'spec' && SP.follow;
  LAB.cam = m; document.body.classList.toggle('labspec', m === 'spec'); LAB.free = m === 'spec';
  if (m === 'spec') { SP.fx = cam.x; SP.fz = cam.y; SP.fy = labH(cam.x, cam.y); } else { cam.x = P.x; cam.y = P.y; LAB.free = false; g.placeCam(); } syncButtons(); }
function frameOn(x, z, size) { if (LAB.cam !== 'spec') setCam('spec'); SP.t = { fx: x, fy: labH(x, z) + 6, fz: z, dist: Math.max(40, size * 1.6) }; }
function viewPreset(k) { if (LAB.cam !== 'spec') setCam('spec'); const ay = g.AL.root.rotation.y; const T = { top: [SP.yaw, 1.5], iso: [.785, .62], low: [SP.yaw, .06], front: [ay, .12], left: [ay + Math.PI / 2, .15], right: [ay - Math.PI / 2, .15] }[k];
  if (k === 'front' || k === 'left' || k === 'right') SP.t = { fx: P.x, fy: (g.AL.ry ?? labH(P.x, P.y)) + 17, fz: P.y, dist: 95, yaw: T[0], pitch: T[1] }; else SP.t = { yaw: T[0], pitch: T[1] }; }
const KF = new Set(); let rmb = false;
function specTick(rdt) { if (LAB.cam !== 'spec') return; const dt = Math.min(.05, rdt);
  if (SP.t) { const k = Math.min(1, dt * 7); for (const q of ['fx', 'fy', 'fz', 'dist', 'pitch']) if (SP.t[q] != null) SP[q] += (SP.t[q] - SP[q]) * k;
    if (SP.t.yaw != null) { let d = SP.t.yaw - SP.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); SP.yaw += d * k; }
    if (['fx', 'fz', 'dist', 'pitch'].every(q => SP.t[q] == null || Math.abs(SP.t[q] - SP[q]) < .5) && (SP.t.yaw == null || Math.abs(Math.atan2(Math.sin(SP.t.yaw - SP.yaw), Math.cos(SP.t.yaw - SP.yaw))) < .01)) SP.t = null; }
  const cp = Math.cos(SP.pitch), dir = new THREE.Vector3(-cp * Math.sin(SP.yaw), -Math.sin(SP.pitch), -cp * Math.cos(SP.yaw)), right = new THREE.Vector3(Math.cos(SP.yaw), 0, -Math.sin(SP.yaw));
  if (rmb && KF.size) { const sp = Math.max(80, SP.dist * 1.4) * (KF.has('shift') ? 3 : 1) * dt, f = (KF.has('w') ? 1 : 0) - (KF.has('s') ? 1 : 0), r = (KF.has('d') ? 1 : 0) - (KF.has('a') ? 1 : 0), u = (KF.has('e') ? 1 : 0) - (KF.has('q') ? 1 : 0);
    SP.fx += (dir.x * f + right.x * r) * sp; SP.fy += (dir.y * f + u) * sp; SP.fz += (dir.z * f + right.z * r) * sp; SP.t = null; }
  if (SP.follow) { const a = LAB.sel && ANI.list.includes(LAB.sel) ? LAB.sel : null, tx = a ? a.x : P.x, tz = a ? a.z : P.y, ty = labH(tx, tz) + 12, k = Math.min(1, dt * 6); SP.fx += (tx - SP.fx) * k; SP.fz += (tz - SP.fz) * k; SP.fy += (ty - SP.fy) * k; }
  const SPB = VALLE ? 3200 : 520; SP.fx = Math.max(-SPB, Math.min(SPB, SP.fx)); SP.fz = Math.max(-SPB, Math.min(SPB, SP.fz)); SP.dist = Math.max(12, Math.min(VALLE ? 7000 : 2200, SP.dist)); SP.pitch = Math.max(-.35, Math.min(1.55, SP.pitch));
  SPC.position.set(SP.fx - dir.x * SP.dist, SP.fy - dir.y * SP.dist, SP.fz - dir.z * SP.dist); const gy = labH(SPC.position.x, SPC.position.z) + 4; if (SPC.position.y < gy) SPC.position.y = gy;
  SPC.lookAt(SP.fx, SP.fy, SP.fz); const r = cv.getBoundingClientRect(); SPC.aspect = r.width / Math.max(1, r.height); SPC.near = SP.nearMin ? Math.max(SP.nearMin, SP.dist / 400) : Math.max(.5, SP.dist / 400); SPC.updateProjectionMatrix(); SPC.updateMatrixWorld();
  cam.x = SP.fx; cam.y = SP.fz; cam.az = cam.taz = SP.yaw; }
/* ratón y dedos: arrastrar gira, botón derecho también (y vuela con WASD), Mayús o botón central desplaza, rueda o pellizco acerca.
   Un toque sin arrastrar hace lo de siempre: poner, borrar, elegir o mandar al alien */
const cv = g.renderer.domElement, PTR = new Map(); let gest = null;
cv.addEventListener('contextmenu', e => { if (LAB.cam === 'spec') e.preventDefault(); });
cv.addEventListener('wheel', e => { if (LAB.cam !== 'spec') return; e.preventDefault(); e.stopImmediatePropagation(); SP.dist *= Math.exp(e.deltaY * .0012); SP.t = null; }, { capture: true, passive: false });
cv.addEventListener('pointerdown', ev => { if (LAB.cam !== 'spec' || ev.__syn) return;
  const p = groundAt(ev); let near = null; if (p) { for (const a of ANI.list) if (Math.hypot(a.x - p.x, a.z - p.z) < 26) near = a; }
  const passItem = ev.button === 0 && !ev.shiftKey && LAB.tool === 'pick' && p && (near || itemAt(p)); if (passItem && PTR.size === 0) return;
  ev.stopImmediatePropagation(); ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
  /* si se perdió un "soltar" (ventana, menú…), el primer dedo o clic empieza de cero: nunca queda un gesto colgado */
  if (ev.isPrimary || PTR.has(ev.pointerId)) { PTR.clear(); gest = null; rmb = false; }
  PTR.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, b: ev.button, sh: ev.shiftKey, ev });
  if (ev.button === 2) rmb = true;
  if (PTR.size === 2) { const [a, b] = [...PTR.values()]; gest = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, moved: true }; } }, { capture: true });
addEventListener('pointermove', ev => { if (rmb && ev.pointerType === 'mouse' && !(ev.buttons & 2)) rmb = false; const q = PTR.get(ev.pointerId); if (!q || LAB.cam !== 'spec') return; const dx = ev.clientX - q.x, dy = ev.clientY - q.y; q.x = ev.clientX; q.y = ev.clientY;
  if (Math.hypot(q.x - q.x0, q.y - q.y0) > 6) q.moved = true; if (!q.moved) return; SP.t = null;
  if (PTR.size >= 2 && gest) { const [a, b] = [...PTR.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    SP.dist *= gest.d / Math.max(1, d); pan(cx - gest.cx, cy - gest.cy); gest.d = d; gest.cx = cx; gest.cy = cy; return; }
  if (q.b === 1 || q.sh) pan(dx, dy); else { SP.yaw -= dx * .006; SP.pitch += dy * .005; } }, true);
function pan(dx, dy) { const k = SP.dist * .0016, c = Math.cos(SP.yaw), s = Math.sin(SP.yaw); SP.fx += (-dx * c - dy * s) * k; SP.fz += (dx * s - dy * c) * k; }
const ptrUp = ev => { const q = PTR.get(ev.pointerId); if (!q) return; PTR.delete(ev.pointerId); if (q.b === 2) rmb = false; if (PTR.size < 2) gest = null;
  if (q.moved || q.b !== 0 || ev.type === 'pointercancel' || gest) return;
  /* toque: lo mismo que antes (herramienta, ciervo o el alien va al punto) */
  const e2 = new PointerEvent('pointerdown', { clientX: q.x0, clientY: q.y0, bubbles: true, pointerId: ev.pointerId, button: 0 }); e2.__syn = 1; cv.dispatchEvent(e2);
  if (!e2.__done && !LAB.ctrl) { const p = groundAt(q.ev); if (p && inBox(p)) g.go(p.x, p.z, null, null, 1); } };
addEventListener('pointerup', ptrUp, true); addEventListener('pointercancel', ptrUp, true);
/* cámara del juego en modo joystick: el juego no anda al tocar el suelo; en el laboratorio sí, para que siempre se pueda mover al alien */
let gTap = null;
cv.addEventListener('pointerdown', ev => { gTap = LAB.cam === 'game' && !ev.__syn && ev.button === 0 ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, ev } : null; }, { capture: true });
addEventListener('pointerup', ev => { const q = gTap; gTap = null; if (!q || q.id !== ev.pointerId || LAB.cam !== 'game' || LAB.tool || LAB.ctrl || !g.CTL || g.CTL.mode !== 'joy') return;
  if (Math.hypot(ev.clientX - q.x, ev.clientY - q.y) > 12) return; const p = groundAt(q.ev); if (!p || !inBox(p)) return;
  for (const a of ANI.list) if (Math.hypot(a.x - p.x, a.z - p.z) < 26) return; if (Math.hypot(p.x - P.x, p.z - P.y) < 14) return; g.go(p.x, p.z, null, null, 1); }, true);
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; const k = e.key.toLowerCase(); if (rmb && ['w', 'a', 's', 'd', 'q', 'e', 'shift'].includes(k)) { KF.add(k); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('keyup', e => { KF.delete(e.key.toLowerCase()); }, true);
addEventListener('blur', () => { KF.clear(); rmb = false; });

/* ---------- autoguardado: al volver a entrar, todo sigue como lo dejaste ---------- */
let lastSave = '';
/* espacio compartido (?lab&esp=…): el diseño es de todos y va en vivo; tu laboratorio de siempre (mio) no se toca */
const LESP = { id: VALLE ? null : new URLSearchParams(location.search).get('esp'), mio: null };   /* el valle va siempre solo, sin espacio compartido */
function saveState() { if (LAB.testing) return; const st = { v: 1, layout: LESP.mio || getLayout(), al: { x: +P.x.toFixed(1), z: +P.y.toFixed(1), yaw: +(P.yaw || 0).toFixed(3), sneak: !!P.sneak },
  cam: LAB.cam, sp: { fx: SP.fx, fy: SP.fy, fz: SP.fz, yaw: SP.yaw, pitch: SP.pitch, dist: SP.dist }, ts: LAB.ts, paused: LAB.paused, xr: LAB.xr, tune: g.DTUNE, cat: LAB.cat, pane: LAB.pane,
  opt: LAB.opt, lib: !document.body.classList.contains('lab-nolib'), ins: !document.body.classList.contains('lab-noins') };
  const s = JSON.stringify(st); if (s === lastSave) return; lastSave = s; try { localStorage.setItem(SK, s); } catch (e) {} }
addEventListener('pagehide', saveState); document.addEventListener('visibilitychange', () => { if (document.hidden) saveState(); });

/* tocar el suelo: colocar, borrar o elegir; si no, el alien camina como siempre */
const RC = new THREE.Raycaster(), NDC = new THREE.Vector2();
function groundAt(ev) { const r = cv.getBoundingClientRect(); NDC.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); RC.setFromCamera(NDC, activeCam()); const hit = RC.intersectObject(LAB.ground)[0]; return hit ? hit.point : null; }
cv.addEventListener('pointerdown', ev => { const p = groundAt(ev); if (!p) return; if (!inBox(p)) { ev.stopImmediatePropagation(); ev.preventDefault(); toast('Fuera de la zona de pruebas'); return; }
  let best = null, bd = 1e9; for (const a of ANI.list) { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < bd) { bd = d; best = a; } }
  const T = LAB.tool;
  if (!T && !(best && bd < 26)) return; ev.stopImmediatePropagation(); ev.preventDefault(); ev.__done = 1;
  if (!T) { select(best); return; }
  if (T === 'pick') { if (best && bd < 26) { select(best); return; } const it = itemAt(p); setEsel(it); if (it) dragItem(it, p); return; }
  if (T === 'erase') { const it = itemAt(p), od = it ? (it.type === 'obj' ? Math.hypot(it.d.x - p.x, it.d.z - p.z) : 60) : 1e9;
    if (best && bd < 30 && bd <= od) { pushUndo(); delHerd(best.h); } else if (it) { pushUndo(); delItem(it); } refreshSel(); return; }
  const R0 = v => Math.round(v); if (T !== 'pick') pushUndo();
  if (T.startsWith('p:')) { const t = T.slice(2), D = { ramp: { L: 210, W: 160, H: 29 }, wall: { L: 80, W: 80, H: 30 }, steps: { L: 200, W: 120, H: 5 }, bumps: { L: 200, W: 160, H: 5 } }[t];
    setEsel(addItem('terr', { t, x: R0(p.x), z: R0(p.z), yaw: 0, ...D })); LAB.tool = 'pick'; syncButtons(); toast('Puesta. Arrástrala para moverla y estírala con las barras'); return; }
  if (T.startsWith('pl:')) { setEsel(addItem('plant', { k: T.slice(3), x: R0(p.x), z: R0(p.z), L: 90, W: 90, dens: 1, hs: 1, yaw: 0, seed: 1 + ((Math.random() * 2e9) | 0) })); return; }
  if (T.startsWith('o:')) { const k = T.slice(2); setEsel(addItem('obj', { k, x: R0(p.x), z: R0(p.z), yaw: k === 'tronco' ? Math.atan2(p.x - P.x, p.z - P.y) + Math.PI / 2 : +(Math.random() * 6.28).toFixed(2), s: 1 })); return; }
  const kinds = T === 'herd' ? ['doe', 'doe', 'fawn', 'buck'] : [T]; spawn(kinds, p.x, p.z); }, { capture: true });
/* un toque repetido por la cámara espectador que no fue para el laboratorio no llega al juego (el alien ya va al punto) */
cv.addEventListener('pointerdown', ev => { if (ev.__syn) ev.stopImmediatePropagation(); }, { capture: true });

/* arrastrar lo elegido: sigue al dedo (el terreno se recalcula a ratos mientras se mueve) */
function dragItem(it, p0) { const ox = it.d.x - p0.x, oz = it.d.z - p0.z; let moved = false;
  const mv = e2 => { const q = groundAt(e2); if (!q) return; if (!moved) pushUndo(); moved = true; it.d.x = Math.round(Math.max(-BOX, Math.min(BOX, q.x + ox))); it.d.z = Math.round(Math.max(-BOX, Math.min(BOX, q.z + oz))); editRefresh(it); };
  const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); if (moved) editRefresh(it, true); }; addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); }
const toolName = t => t === 'pick' ? 'elegir y mover' : t === 'erase' ? 'borrar' : t.startsWith('p:') ? TINFO[t.slice(2)].n : t.startsWith('pl:') ? PLANTS[t.slice(3)].n : t.startsWith('o:') ? OBJK[t.slice(2)].n : (NAMES[t] || (t === 'herd' ? 'Manada' : t));
function refreshSel() { const s = document.getElementById('labsel'); const a = LAB.sel; if (!a || !ANI.list.includes(a)) { LAB.sel = null; s.textContent = 'Toca un ciervo para elegirlo'; return; } }
const NAMES = { fawn: 'Cría', doe: 'Hembra', buck: 'Macho' }, LEG = ['MI', 'MD', 'PI', 'PD'];
let sweepT = 0, metT = 0, saveT = 3;
function tick(dt, rdt) { VAR.paso(Math.min(.05, rdt || .016), g.camera, false); clampBox(); if (VMT) VJ.tick(VMT, dt, rdt, LAB.cam === 'spec' ? { spec: 1, focus: { x: SP.fx, z: SP.fz }, dist: SP.dist } : {}); ctrlInput(); if (edPend && performance.now() - edT > 90) editRefresh(edPend, true);
  LAB.fps = LAB.fps * .95 + (1 / Math.max(1e-3, rdt)) * .05; LAB.ms = LAB.ms * .95 + rdt * 1000 * .05;
  sweepT -= rdt; if (sweepT < 0) { sweepT = .5; hideWorld(); for (const it of LAB.items) if (it.label) it.label.visible = !!LAB.opt.names; }
  for (const a of ANI.list) if (!!a.__gh !== LAB.xr.ghost) ghost(a, LAB.xr.ghost);
  metrics(dt); if (REC) { REC.t -= dt; if (REC.t <= 0) { REC = null; LAB.last = JSON.stringify(report(), null, 1); syncButtons(); } }
  const a = LAB.sel && ANI.list.includes(LAB.sel) ? LAB.sel : null;
  specTick(rdt); if (LAB.cam === 'game') { const c = LAB.ctrl && ANI.list.includes(LAB.ctrl) ? LAB.ctrl : null; LAB.free = !!c; if (c) { cam.x += (c.x - cam.x) * Math.min(1, rdt * 8); cam.y += (c.z - cam.y) * Math.min(1, rdt * 8); g.placeCam(); } }
  saveT -= rdt; if (saveT < 0) { saveT = 2; saveState(); }
  drawXray();
  if (a) { CURVE.push([performance.now(), a.u.legs.map(l => l.j2.rotation.x)]); while (CURVE.length && performance.now() - CURVE[0][0] > 3000) CURVE.shift(); }
  metT -= rdt; if (metT > 0) return; metT = .12;
  if (LAB.opt.hud) hud.textContent = `fps ${LAB.fps.toFixed(0)} · ${LAB.ms.toFixed(1)} ms\nciervos ${ANI.list.length} · piezas ${LAB.items.length}\ntiempo ${LAB.paused ? 'en pausa' : LAB.ts + '×'} · ${LAB.cam === 'spec' ? 'espectador' : 'juego'}`;
  if (LAB.opt.tip) { const T = LAB.tool, t = LAB.ctrl ? 'WASD o flechas mueven al ciervo · Mayús corre · ✕ Dejar arriba para volver al alien'
      : T && T !== 'pick' && T !== 'erase' ? `${toolName(T)}: toca el suelo dentro de la valla para ponerlo · Esc suelta la herramienta`
      : T === 'erase' ? 'Borrar: toca lo que quieras quitar · Ctrl+Z deshace' : T === 'pick' ? 'Elegir: toca una pieza y arrástrala para moverla · las barras de la derecha la estiran'
      : LAB.cam === 'spec' ? 'Arrastra: girar · Mayús+arrastrar: desplazar · rueda: acercar · toca el suelo: el alien va · WASD: mover al alien'
      : 'Cámara del juego · toca el suelo o usa WASD para mover al alien · ↺ ↻ − + abajo a la derecha'; if (tip.textContent !== t) tip.innerHTML = `<span>${t}</span>`; }
  if (LAB.ctrl) { const n = document.getElementById('labctln'), t = '🦌 Controlas: ' + (NAMES[LAB.ctrl.kind] || 'ciervo').toLowerCase(); if (n.textContent !== t) n.textContent = t; }
  document.getElementById('labmet').innerHTML = `alien: ruido <b>${Math.round(100 * (P.noise || 0))} %</b>${P.sneak ? ' · 🤫' : ''}${(P.hid || 0) > .3 ? ' · 🌾 escondido' : ''} · tirón <b>${(100 * MET.jerk / Math.max(1, MET.n)).toFixed(2)} %</b> · error apoyo <b>${(MET.err / Math.max(1, MET.ne)).toFixed(2)}</b> · desliz. máx <b>${MET.slide.toFixed(2)}</b>${REC ? `<br>midiendo… ${REC.t.toFixed(1)} s` : LAB.last ? '<br>informe listo para copiar' : ''}`;
  const s = document.getElementById('labsel');
  if (a) { const h = a.h, gw = a.gw || [1, 0, 0], vF = a.sp / Math.sqrt(2.5 * a.s);
    s.innerHTML = `<b>${NAMES[a.kind] || a.kind}</b> · manada: ${h.st}${h.fv != null ? ' (forzada)' : ''}<br>vel ${a.sp.toFixed(1)} · vel/tamaño ${(a.sp / a.s).toFixed(1)} · Froude ${vF.toFixed(1)}
      ${['paso', 'trote', 'galope'].map((n, i) => `<div class="k">${n}</div><div class="bar"><i style="width:${(100 * (gw[i] || 0)).toFixed(0)}%"></i></div>`).join('')}
      <div class="feet">${a.ft ? a.ft.map((f, i) => `<div style="background:${f.sw ? '#d8b23a' : '#3f9a57'}">${LEG[i]}<br>${f.sw ? 'vuelo ' + (100 * (f.k || 0)).toFixed(0) + '%' : 'apoyo'}</div>`).join('') : ''}</div>
      <div class="k" style="font-size:11px">${a.u.legs.map((l, i) => `${LEG[i]} ${[l.L, l.j2, l.j3, l.j4].map(j => (j.rotation.x * D2R).toFixed(0)).join('/')}°`).join('<br>')}</div>`;
    const c = document.getElementById('labcv'), q = c.getContext('2d'); q.clearRect(0, 0, c.width, c.height); const cols = ['#ff8a3d', '#ffd24a', '#49c6ff', '#9be27a'];
    if (CURVE.length > 1) { const t0 = CURVE[0][0], t1 = CURVE[CURVE.length - 1][0] || t0 + 1; for (let i = 0; i < 4; i++) { q.strokeStyle = cols[i]; q.lineWidth = 2; q.beginPath();
      CURVE.forEach(([t, v], k) => { const x = (t - t0) / Math.max(1, t1 - t0) * c.width, y = c.height / 2 - v[i] * 40; k ? q.lineTo(x, y) : q.moveTo(x, y); }); q.stroke(); } } }
  syncButtons();
}

/* ---------- pestañas ---------- */
/* ---------- escenas preparadas (se pueden repetir igual) ---------- */
let rs = 1; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
function wipe() { while (ANI.herds.length) delHerd(ANI.herds[0]); for (const it of LAB.items.filter(i => i.tmp)) delItem(it); LAB.sel = null; resetMet(); }
function scene(k) { if (k === 'again') k = LAB.scene || 'llano'; LAB.scene = k; rs = 12345; wipe(); P.x = P.tx = VM ? VM.START[0] : 0; P.y = P.ty = VM ? VM.START[1] : -80; P.path = null; LAB.paused = false; LAB.ts = 1;
  if (k === 'llano') spawn(['doe', 'doe', 'fawn', 'buck'], -300, 0);
  if (k === 'rampas') { const h = spawn(['doe'], -400, 245); if (h) h.fv = 95; P.x = P.tx = 0; P.y = P.ty = -380; }
  if (k === 'bosque') { for (let i = 0; i < 16; i++) addObj('tree', -320 + rnd() * 640, -130 + rnd() * 260); spawn(['doe', 'fawn', 'doe'], -400, 0); }
  if (k === 'troncos') { for (const x of [-250, -50, 150, 330]) addObj('log', x, 245 + (rnd() - .5) * 40, Math.PI / 2 * (rnd() < .5 ? 1 : 0) + (rnd() - .5) * .6); spawn(['doe', 'doe', 'fawn'], -400, 245); }
  if (k === 'estampida') { for (const [x, z] of [[-300, -100], [0, 60], [120, -120]]) spawn(['doe', 'doe', 'fawn', 'buck'], x, z); setTimeout(() => ANI.herds.forEach(h => force.flee(h)), 400); }
  if (ANI.list[0]) select(ANI.list[0]); toast('Escena: ' + ({ llano: 'manada en el llano', rampas: 'galope por rampas', bosque: 'bosque cerrado', troncos: 'troncos en el camino', estampida: 'estampida', vacio: 'caja vacía' })[k]); syncButtons(); }
/* ---------- atajos de teclado ---------- */
let ctrlSolo = false;
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; const k = e.key.toLowerCase(); let hit = true;
  if (e.key === 'Control') { ctrlSolo = true; e.stopImmediatePropagation(); return; } ctrlSolo = false;
  if (e.ctrlKey || e.metaKey) { if (k === 'z' && !e.shiftKey) undo(); else if (k === 'y' || (k === 'z' && e.shiftKey)) redo(); else if (k === 'd') dupSel(); else return; e.preventDefault(); e.stopImmediatePropagation(); syncButtons(); return; }
  if (rmb && 'wasdqe'.includes(k)) return;
  if (k === 'p') LAB.paused = !LAB.paused; else if (k === 'n') { LAB.paused = true; LAB.stepN++; } else if ('1234'.includes(k) && k.length === 1) { LAB.ts = [.25, .5, 1, 2][+k - 1]; LAB.paused = false; }
  else if (k === 'x') LAB.xr.bones = !LAB.xr.bones; else if (k === 'k') LAB.xr.col = !LAB.xr.col; else if (k === 'g') LAB.xr.ghost = !LAB.xr.ghost;
  else if (k === 'f') act('ed:frame'); else if (k === 'v') LAB.tool = 'pick'; else if (k === 'b') LAB.tool = 'erase'; else if (k === 'c') setCam(LAB.cam === 'spec' ? 'game' : 'spec'); else if (k === 'h') act('hud'); else if (e.key === '?' || e.key === 'F1') act('help'); else if (k === 'escape') { LAB.tool = null; document.body.classList.remove('lab-help', 'lab-set'); }
  else if ((k === 'delete' || k === 'backspace') && (LAB.esel || LAB.sel)) { pushUndo(); if (LAB.esel) delItem(LAB.esel); else { delHerd(LAB.sel.h); refreshSel(); } } else hit = false;
  if (hit) { e.preventDefault(); e.stopImmediatePropagation(); syncButtons(); } }, true);
/* Ctrl solo (sin otra tecla) sigue siendo el sigilo; Ctrl+Z, Ctrl+Y y Ctrl+D no lo tocan */
addEventListener('keyup', e => { if (e.key === 'Control' && ctrlSolo) { ctrlSolo = false; P.sneak = !P.sneak; syncButtons(); } }, true);
/* ---------- pruebas automáticas: cada escena con límites de aprobado ---------- */
const LIM = { tiron: 3, desliz: 3, error: 1, choque: 0, fuera: 0 };
async function runTests() { const out = document.getElementById('labtests'); if (LAB.testing) return; LAB.testing = true; const saved = getLayout(), res = []; setLayout(DEFAULT(), true);
  for (const k of ['llano', 'rampas', 'bosque', 'troncos', 'estampida']) {
    out.innerHTML = `<div class="k">Probando: ${k}…</div>`; scene(k); if (k === 'estampida') ANI.herds.forEach(h => force.flee(h)); resetMet(); let hit = 0, outB = 0;
    for (let c = 0; c < 12; c++) { g.sim(1 / 60, 60, () => { clampBox(); metrics(1 / 60);
        for (const a of ANI.list) { if (Math.abs(a.x) > BOX + 1 || Math.abs(a.z) > BOX + 1) outB++; for (const o of g.OBJ) if (Math.hypot(a.x - o.x, a.z - o.y) < o.r - 2) hit++; } });
      await new Promise(r => setTimeout(r, 0)); }
    const r = { k, tiron: 100 * MET.jerk / Math.max(1, MET.n), desliz: MET.slide, error: MET.err / Math.max(1, MET.ne), choque: hit, fuera: outB };
    r.ok = r.tiron <= LIM.tiron && r.desliz <= LIM.desliz && r.error <= LIM.error && r.choque <= LIM.choque && r.fuera <= LIM.fuera; res.push(r); }
  const f = (v, lim, d = 2) => `<span style="color:${v <= lim ? '#9be27a' : '#ff8a7a'}">${(+v).toFixed(d)}</span>`;
  out.innerHTML = `<table><tr><td></td><td>tirón %</td><td>desliz.</td><td>error</td><td>choq.</td></tr>${res.map(r => `<tr><td>${r.ok ? '✅' : '❌'} ${r.k}</td><td>${f(r.tiron, LIM.tiron)}</td><td>${f(r.desliz, LIM.desliz)}</td><td>${f(r.error, LIM.error)}</td><td>${f(r.choque + r.fuera, 0, 0)}</td></tr>`).join('')}</table>
    <div class="k" style="font-size:11px">Aprueba si: tirón ≤ ${LIM.tiron} %, deslizamiento ≤ ${LIM.desliz}, error de apoyo ≤ ${LIM.error}, 0 choques y 0 fuera de la caja</div>`;
  LAB.tests = res; LAB.last = JSON.stringify({ version: document.getElementById('verv')?.textContent, pruebas: res }, null, 1); LAB.testing = false; setLayout(saved); }
/* ---------- hoja de revisión: el alien en varias poses, cada una desde varios ángulos y con primeros planos (manos, zapatillas, hombros),
   todo en una sola imagen para buscar fallos de forma y de contorno sin perder ninguno ---------- */
async function reviewSheet(mode) { if (LAB.testing) return; LAB.testing = true; const saved = getLayout(), wasCam = LAB.cam, wasPaused = LAB.paused, wasSP = { ...SP }; setLayout(DEFAULT(), true); scene('vacio'); LAB.paused = true; if (LAB.cam !== 'spec') setCam('spec');
  const A = g.AL, v = new THREE.Vector3(), cvs = g.renderer.domElement;
  const place = (x, z) => { P.clm = null; P.sneak = false; P.run = 0; P.x = P.tx = x; P.y = P.ty = z; P.path = null; P.speed = 0; A.ry = undefined; g.sim(1 / 60, 40); };
  /* calle despejada (sin hierba alta que tape la cámara) */
  const go = (x, tx, run, snk) => { place(x, -100); P.sneak = !!snk; P.run = run; P.tx = tx; P.ty = -100; };
  const POSES = [['quieto', () => { place(0, -100); g.sim(1 / 60, 140); }], ['andar 1', () => { go(-200, 300, 0); g.sim(1 / 60, 60); }], ['andar 2', () => g.sim(1 / 60, 10)],
    ['correr 1', () => { go(-200, 300, 1); g.sim(1 / 60, 70); }], ['correr 2', () => g.sim(1 / 60, 7)],
    ['sigilo', () => { go(-200, 300, 0, 1); g.sim(1 / 60, 80); }], ['escalar', () => { place(170, 0); P.tx = 345; g.sim(1 / 60, 140); }]];
  const hid = []; g.scene.traverse(o => { if (o.isSprite && o.visible) { hid.push(o); o.visible = false; } });
  let ANG = [['frente', 0, .12], ['3/4 izq.', .8, .15], ['lado izq.', Math.PI / 2, .1], ['espalda', Math.PI, .15], ['lado der.', -Math.PI / 2, .1], ['3/4 der.', -.8, .15], ['juego', .5, .75]];
  const meshOf = geo => { let m = null; A.root.traverse(o => { if (!m && o.isMesh && o.geometry === geo) m = o; }); return m; };
  const handW = i => { const geo = A.arms[i], m = meshOf(geo), pa = geo.attributes.position, n = pa.count - 1; return m.localToWorld(v.set(pa.getX(n), pa.getY(n), pa.getZ(n)).clone()); };
  const CLOSE = [['mano der.', () => handW(0), 14, .2, 1.25], ['mano izq.', () => handW(1), 14, .2, -1.25], ['pie der.', () => A.shoes[0].getWorldPosition(new THREE.Vector3()).add(v.set(0, 2, 0)), 16, .2, .6], ['pie izq.', () => A.shoes[1].getWorldPosition(new THREE.Vector3()).add(v.set(0, 2, 0)), 16, .2, -.6],
    ['hombro der.', () => A.UB.localToWorld(new THREE.Vector3(8, 47, -4)), 18, .15, 1.25], ['hombro izq.', () => A.UB.localToWorld(new THREE.Vector3(-8, 47, -4)), 18, .15, -1.25]];
  /* modo mochila: solo primeros planos de la mochila y las correas, vuelta completa y desde arriba */
  if (mode === 'pack') { ANG = []; CLOSE.length = 0; const pk = (x, y, z) => () => A.UB.localToWorld(new THREE.Vector3(x, y, z));
    CLOSE.push(['pecho', pk(0, 46, 2), 20, .1, 0], ['pecho 3/4 der.', pk(3, 47, 0), 20, .2, .7], ['hombro der.', pk(6, 49, -3), 17, .25, 1.35], ['lado der.', pk(0, 46, -9), 24, .12, 1.75], ['espalda 3/4 der.', pk(0, 46, -12), 24, .2, 2.4],
      ['espalda', pk(0, 46, -12), 24, .15, Math.PI], ['espalda 3/4 izq.', pk(0, 46, -12), 24, .2, -2.4], ['lado izq.', pk(0, 46, -9), 24, .12, -1.75], ['hombro izq.', pk(-6, 49, -3), 17, .25, -1.35], ['pecho 3/4 izq.', pk(-3, 47, 0), 20, .2, -.7],
      ['arriba', pk(0, 50, -8), 24, 1.0, 2.6], ['abajo', pk(0, 38, -12), 20, -.35, 2.8]); }
  const cols = ANG.length + CLOSE.length, cw = 400, chh = 250, lw = 70, sh = document.createElement('canvas'); sh.width = lw + cols * cw; sh.height = 22 + POSES.length * chh; const x2 = sh.getContext('2d');
  x2.fillStyle = '#1b211d'; x2.fillRect(0, 0, sh.width, sh.height); x2.font = '15px Fredoka,system-ui'; x2.fillStyle = '#cfe';
  [...ANG, ...CLOSE].forEach((a, j) => x2.fillText(a[0], lw + j * cw + 6, 15));
  /* cada foto usa la cámara de verdad del Laboratorio: se coloca, se deja pintar un fotograma y se copia justo al terminar de pintarlo */
  const frame = () => new Promise(q => requestAnimationFrame(() => q()));
  const shot = async (fx, fy, fz, yaw, pitch, dist, col, row) => { Object.assign(SP, { fx, fy, fz, yaw, pitch, dist, t: null, follow: false, nearMin: dist > 45 ? dist - 18 : 0 }); await frame();
    await new Promise(q => { LAB.grab = () => { const sa = cvs.width / cvs.height, ta = cw / chh; let sw = cvs.width, shh = cvs.height; if (sa > ta) sw = shh * ta; else shh = sw / ta;
      x2.drawImage(cvs, (cvs.width - sw) / 2, (cvs.height - shh) / 2, sw, shh, lw + col * cw + 1, 22 + row * chh + 1, cw - 2, chh - 2); q(); }; }); };
  for (let r = 0; r < POSES.length; r++) { POSES[r][1](); A.root.updateMatrixWorld(true); const ay = A.root.rotation.y, y0 = A.root.position.y;
    x2.fillStyle = '#cfe'; x2.fillText(POSES[r][0], 6, 22 + r * chh + chh / 2);
    for (let j = 0; j < ANG.length; j++) { const a = ANG[j]; await shot(A.root.position.x, y0 + 22, A.root.position.z, ay + a[1], a[2], a[2] > .5 ? 70 : 58, j, r); }
    for (let j = 0; j < CLOSE.length; j++) { const c = CLOSE[j], p = c[1](); await shot(p.x, p.y, p.z, ay + c[4], c[3], c[2], ANG.length + j, r); } }
  hid.forEach(o => o.visible = true); P.sneak = false; P.run = 0;
  if (!LAB.sheetEsc) { LAB.sheetEsc = 1; addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('lab-sheet')) document.body.classList.remove('lab-sheet'); }); }
  const url = sh.toDataURL('image/png'); LAB.sheetURL = url; let box = document.getElementById('labsheet'); if (!box) { box = document.createElement('div'); box.id = 'labsheet'; document.body.appendChild(box); }
  box.innerHTML = `<div class="bar"><b>🔬 Hoja de revisión · ${document.getElementById('verv')?.textContent || ''} · ${POSES.length} poses × ${cols} vistas</b><a download="revision.png" href="${url}">⬇ Guardar</a><button data-x>✕ Cerrar</button></div><img src="${url}" alt="hoja de revisión">`;
  box.querySelector('[data-x]').onclick = () => document.body.classList.remove('lab-sheet'); document.body.classList.add('lab-sheet');
  LAB.testing = false; setLayout(saved); LAB.paused = wasPaused; Object.assign(SP, wasSP, { nearMin: 0 }); if (wasCam !== LAB.cam) setCam(wasCam); }
/* ---------- pruebas automáticas del alien ---------- */
const ALIM = { pie: .6, pose: 2.5, salto: 1.6 };
async function alienTests() { const out = document.getElementById('labtests'); if (LAB.testing) return; LAB.testing = true; const saved = getLayout(); setLayout(DEFAULT(), true); const A = g.AL, v = new THREE.Vector3(), res = [];
  scene('vacio'); const inv = new THREE.Matrix4();
  /* mide: patinaje del pie apoyado (por fotograma), salto de pose (codos, manos y pies respecto al cuerpo) y salto del cuerpo */
  const measure = (n, fn) => { let pie = 0, pose = 0, salto = 0, prevF = [null, null], prevJ = null, prevY = null;
    g.sim(1 / 60, n, i => { fn && fn(i); A.root.updateMatrixWorld(true); inv.copy(A.root.matrixWorld).invert();
      for (let k = 0; k < 2; k++) { A.shoes[k].getWorldPosition(v); const pl = (A.fh[k] || 0) < .01 && !P.clm; if (pl && prevF[k]) pie = Math.max(pie, Math.hypot(v.x - prevF[k][0], v.z - prevF[k][1])); prevF[k] = pl ? [v.x, v.z] : null; }
      const J = []; for (const j of A.armJ || []) { J.push(j.el.clone(), j.hd.clone()); } for (const sh of A.shoes) J.push(sh.position.clone());
      if (prevJ && i > 2) for (let q = 0; q < J.length; q++) pose = Math.max(pose, J[q].distanceTo(prevJ[q]) * .41);
      prevJ = J; const y = A.root.position.y; if (prevY != null && !(A.vy < 0)) salto = Math.max(salto, Math.abs(y - prevY)); prevY = y; });
    return { pie, pose, salto }; };
  const place = (x, z) => { P.clm = null; P.sneak = false; P.run = 0; P.x = P.tx = x; P.y = P.ty = z; P.path = null; P.speed = 0; A.ry = undefined; g.sim(1 / 60, 40); };
  const cases = [
    ['andar', () => { place(-300, 60); P.tx = 100; return measure(240); }],
    ['correr', () => { place(-300, 60); P.tx = 200; P.run = 1; return measure(240); }],
    ['frenar', () => { place(-300, 60); P.tx = 300; P.run = 1; g.sim(1 / 60, 110); P.tx = P.x; P.ty = P.y; return measure(90); }],
    ['girar 180°', () => { place(-100, 60); P.tyaw = P.yaw + Math.PI; return measure(90); }],
    ['sigilo', () => { place(-300, 60); P.sneak = true; P.tx = 0; const r = measure(240); P.sneak = false; return r; }],
    ['rampa 30°', () => { place(130, 245); P.tx = 385; P.ty = 245; P.run = 1; return measure(240); }],
    ['bajar en diagonal', () => { place(255, 250); P.tx = 370; P.ty = 300; return measure(260); }],
    ['escalar', () => { place(170, 0); P.tx = 345; let fin = false; const r = measure(620, () => {}); fin = Math.abs(g.hgt(P.x, P.y) - 100) < 1 && !P.clm; r.ok2 = fin; return r; }],
  ];
  for (const [k, fn] of cases) { out.innerHTML = `<div class="k">Probando alien: ${k}…</div>`; await new Promise(r => setTimeout(r, 0)); const r = fn(); r.k = k;
    r.ok = r.pie <= ALIM.pie && r.pose <= ALIM.pose && r.salto <= ALIM.salto && (r.ok2 !== false); res.push(r); }
  P.sneak = false; const f = (v, lim) => `<span style="color:${v <= lim ? '#9be27a' : '#ff8a7a'}">${(+v).toFixed(2)}</span>`;
  out.innerHTML = `<table><tr><td>alien</td><td>pie</td><td>pose</td><td>cuerpo</td></tr>${res.map(r => `<tr><td>${r.ok ? '✅' : '❌'} ${r.k}${r.ok2 === false ? ' (no llegó)' : ''}</td><td>${f(r.pie, ALIM.pie)}</td><td>${f(r.pose, ALIM.pose)}</td><td>${f(r.salto, ALIM.salto)}</td></tr>`).join('')}</table>
    <div class="k" style="font-size:11px">Por fotograma: pie apoyado que patina ≤ ${ALIM.pie}, salto de pose (codos, manos, pies) ≤ ${ALIM.pose}, salto del cuerpo ≤ ${ALIM.salto}; al escalar tiene que llegar arriba</div>`;
  LAB.atests = res; LAB.testing = false; place(0, -80); setLayout(saved); }
/* ---------- ajustes en vivo ---------- */
const TDEF = { ...g.DTUNE };
const TUNE = [['Conducta'], ['alert', 'Distancia de alerta', 120, 400, 5], ['flee', 'Distancia de huida (alien quieto)', 40, 250, 5], ['fleeRun', 'Distancia de huida (alien corriendo)', 60, 350, 5],
  ['Velocidad'], ['vWalk', 'Paso', 6, 30, 1], ['vCalm', 'Al calmarse', 15, 70, 1], ['vFlee', 'Huida', 50, 140, 1], ['turn', 'Agilidad al girar', .4, 2, .05],
  ['Patas'], ['cad', 'Cadencia (pasos por segundo)', .6, 1.6, .02], ['lift', 'Altura de la pata en el aire', .4, 1.8, .05], ['legW', 'Rapidez de hombro y cadera', 25, 110, 1], ['ankW', 'Rapidez de tobillo y pezuña', 30, 120, 1], ['land', 'Suavidad del aterrizaje (menos = más suave)', 200, 3000, 25]];
function buildTune() { const box = document.getElementById('labtune'); box.innerHTML = TUNE.map(t => t.length === 1 ? `<div class="grp">${t[0]}</div>` :
  `<label class="${g.DTUNE[t[0]] !== TDEF[t[0]] ? 'ch' : ''}">${t[1]} <b>${g.DTUNE[t[0]]}</b><input type="range" data-t="${t[0]}" min="${t[2]}" max="${t[3]}" step="${t[4]}" value="${g.DTUNE[t[0]]}"></label>`).join(''); }
document.getElementById('labtune').addEventListener('input', e => { const k = e.target.dataset.t; if (!k) return; g.DTUNE[k] = +e.target.value; const l = e.target.parentElement; l.querySelector('b').textContent = g.DTUNE[k]; l.classList.toggle('ch', g.DTUNE[k] !== TDEF[k]); });
['pointerdown', 'keydown'].forEach(ev => document.getElementById('labtune').addEventListener(ev, e => e.stopPropagation()));
buildTune();
{ const ed = document.getElementById('labedit'); ['pointerdown', 'keydown'].forEach(ev => ed.addEventListener(ev, e => { e.stopPropagation(); if (e.target.matches && e.target.matches('input[type=range]')) pushUndo(); }));
  const upd = (e, fin) => { const k = e.target.dataset.e, it = LAB.esel; if (!k || !it) return; const v = +e.target.value; if (k === 'yaw') it.d.yaw = v / D2R; else it.d[k] = v;
    e.target.parentElement.querySelector('b').textContent = v.toFixed(+e.target.step < 1 ? 2 : 0); const sb = ed.querySelector('.sel b'); if (sb) sb.textContent = itName(it); editRefresh(it, fin); };
  ed.addEventListener('input', e => upd(e)); ed.addEventListener('change', e => upd(e, true)); }
/* ---------- tomar el control de un ciervo ---------- */
const KEYS = new Set(), JOY = { x: 0, y: 0, run: false };
const joy = document.createElement('div'); joy.id = 'labjoy'; joy.innerHTML = '<i></i>'; const runB = document.createElement('button'); runB.id = 'labrun'; runB.textContent = '💨 Correr'; document.body.append(joy, runB);
joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); joy.setPointerCapture(e.pointerId); const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const mv = ev => { let dx = (ev.clientX - cx) / 50, dy = (ev.clientY - cy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } JOY.x = dx; JOY.y = -dy; joy.firstChild.style.transform = `translate(${dx * 36}px,${dy * 36}px)`; };
  const up = () => { JOY.x = JOY.y = 0; joy.firstChild.style.transform = ''; joy.removeEventListener('pointermove', mv); joy.removeEventListener('pointerup', up); joy.removeEventListener('pointercancel', up); };
  mv(e); joy.addEventListener('pointermove', mv); joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up); });
runB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); JOY.run = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => runB.addEventListener(t, () => JOY.run = false));
const CK = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
addEventListener('keydown', e => { if (!LAB.ctrl) return; const k = e.key.toLowerCase(); if (CK.includes(k)) { KEYS.add(k); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (KEYS.delete(k) && LAB.ctrl) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
function setCtrl(a) { const was = LAB.ctrl; if (LAB.ctrl) { const h = LAB.ctrl.h; h.ctrl = null; h.toSpot = false; h.pi = h.path.length; SP.follow = false; if (LAB.alBack && !a) { P.x = P.tx = LAB.alBack[0]; P.y = P.ty = LAB.alBack[1]; P.path = null; } } LAB.ctrl = null; document.body.classList.remove('labctrl');
  if (!a) return; const h = a.h; if (h.list[0] !== a) { const old = h.list[0]; h.list = [a, ...h.list.filter(x => x !== a)]; old.gap = old.kind === 'fawn' ? 48 : 64; a.gap = 0; h.trail = [[a.x, a.z]]; }
  if (!was) LAB.alBack = [P.x, P.y]; h.ctrl = { x: 0, z: 0, m: 0, run: false }; LAB.ctrl = a; if (LAB.cam === 'spec') SP.follow = true; P.x = P.tx = 420; P.y = P.ty = 420; P.path = null; document.body.classList.add('labctrl'); toast('Controlas a ' + (NAMES[a.kind] || 'un ciervo').toLowerCase()); }
function ctrlInput() { const a = LAB.ctrl; if (!a) return; if (!ANI.list.includes(a)) { setCtrl(null); return; } const K = k => KEYS.has(k);
  let ix = JOY.x + (K('d') || K('arrowright') ? 1 : 0) - (K('a') || K('arrowleft') ? 1 : 0), iy = JOY.y + (K('w') || K('arrowup') ? 1 : 0) - (K('s') || K('arrowdown') ? 1 : 0); const m = Math.min(1, Math.hypot(ix, iy));
  const az = cam.az, fx = -Math.sin(az), fz = -Math.cos(az), rx = Math.cos(az), rz = -Math.sin(az); let wx = rx * ix + fx * iy, wz = rz * ix + fz * iy; const l = Math.hypot(wx, wz) || 1;
  a.h.ctrl = { x: wx / l, z: wz / l, m, run: JOY.run || K('shift') }; }
/* al entrar: lo que dejaste (diseño, manadas, alien, cámara, paneles y ajustes); si no hay nada, el diseño por defecto */
{ let st = null; try { st = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) {}
  let L0 = st && st.layout; if (!L0) { try { L0 = JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) {} }
  if (st && st.tune) { Object.assign(g.DTUNE, st.tune); buildTune(); }
  setLayout(L0 || (VALLE ? { terr: [], plant: [], obj: [], herds: [{ kinds: ['doe', 'doe', 'fawn', 'buck'], x: -240, z: 900 }] } : DEFAULT()));
  if (st) { if (st.al) { P.x = P.tx = st.al.x; P.y = P.ty = st.al.z; P.yaw = P.tyaw = st.al.yaw; P.sneak = !!st.al.sneak; } if (st.sp) Object.assign(SP, st.sp); LAB.ts = st.ts || 1; /* siempre arranca en marcha: en pausa los pies no se colocan y las piernas se estiran */ if (st.xr) Object.assign(LAB.xr, st.xr);
    if (st.opt) Object.assign(LAB.opt, st.opt); if (st.cat) LAB.cat = st.cat; document.body.classList.toggle('lab-nolib', st.lib === false); document.body.classList.toggle('lab-noins', st.ins === false || (compact() && st.lib !== false)); }
  setCam(st && st.cam === 'game' ? 'game' : 'spec'); if (st && st.sp) Object.assign(SP, st.sp); else SP.t = { fx: 0, fy: 0, fz: 0, dist: 820, pitch: .7, yaw: .6 };
  setPane(st && ['props', 'dbg'].includes(st.pane) ? st.pane : 'props'); renderLib(); applyOpt(); if (ANI.list[0] && !st) select(ANI.list[0]); }
if (LESP.id) { LESP.mio = getLayout(); /* se guarda lo tuyo antes de que llegue lo compartido */
  const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const firma = L => JSON.stringify([L.terr, L.plant, L.obj, (L.herds || []).map(h => h.kinds)]), manadas = L => JSON.stringify((L.herds || []).map(h => h.kinds));
  const S = { nombre: '', gente: [], estado: 'conectando', last: null, cola: null, canal: null };
  const ban = document.createElement('div'); ban.id = 'labesp'; document.body.appendChild(ban);
  const pinta = () => { ban.title = S.gente.length ? 'Dentro: ' + S.gente.join(', ') : ''; ban.innerHTML = `<span>👥 <b>${esc(S.nombre)}</b> · ${S.estado === 'en vivo' ? '🟢 en vivo' : '🟠 ' + esc(S.estado)}${S.gente.length ? ` · 👤 ${S.gente.length}<i class="gn" style="font-style:normal">: ${S.gente.map(esc).join(', ')}</i>` : ''}</span><button data-b="inv" title="Copiar o mandar el código de invitación">🔗 Invitar</button><button data-b="mio" title="Volver a tu laboratorio">🏠</button>`;
    ban.querySelector('[data-b=mio]').onclick = () => { S.canal && S.canal.cerrar(); location.href = location.pathname + '?lab'; };
    ban.querySelector('[data-b=inv]').onclick = async () => { const r = await S.N.mandarInvitacion(S); toast(r === 'copiado' ? 'Invitación copiada · código ' + S.invit : r === 'enviado' ? 'Invitación enviada' : 'Código: ' + S.invit); }; };
  const fuera = m => { toast(m + ': estás en tu laboratorio'); LESP.mio = null; ban.remove(); try { const u = new URL(location.href); u.searchParams.delete('esp'); history.replaceState(null, '', u); } catch (e) {} };
  /* poner lo que llega: las manadas siguen vivas si no cambió cuáles hay */
  const pon = L => { if (LAB.testing) { S.cola = L; return; } setLayout(L, false, manadas(L) === manadas(getLayout())); S.last = firma(getLayout()); };
  (async () => { const N = await import('./nube.js?v=' + ((document.getElementById('verv') || {}).textContent || ''));
    const c = N.cuenta(); let e = c && (c.espacios || []).find(x => x.id === LESP.id);
    try { const y = await N.yo(); e = (y.espacios || []).find(x => x.id === LESP.id); } catch (x) { if (!e) return fuera('Sin conexión'); }
    if (!e) return fuera('Ese espacio ya no está'); S.nombre = e.nombre; S.invit = e.invit; S.N = N; pinta();
    S.canal = N.canal(e.id, {
      doc: d => { if (d && d.lab) { if (S.last === null || firma(getLayout()) === S.last) pon(d.lab); else S.canal.enviar({ lab: getLayout() }); } /* lo tuyo sin mandar manda */
        else { S.last = ''; } /* espacio sin escenario todavía: se sube lo que tienes abierto */ },
      patch: (P, autor) => { if (!P || P.lab === undefined) return; if (S.last !== null && firma(getLayout()) !== S.last) return; pon(P.lab); if (autor) toast(`✏️ ${autor} ha cambiado el escenario`); },
      gente: g => { S.gente = g; pinta(); }, estado: t => { S.estado = t; pinta(); if (t === 'fuera') { S.canal.cerrar(); fuera('Ya no estás en ese espacio'); } } });
    /* cada medio segundo: si el diseño cambió aquí, se manda entero (es pequeño) */
    setInterval(() => { if (!S.canal || LAB.testing || S.last === null) return; if (S.cola) { const L = S.cola; S.cola = null; pon(L); return; }
      const L = getLayout(), f = firma(L); if (f !== S.last) { S.canal.enviar({ lab: L }); S.last = f; } }, 500);
    toast(`👥 Entraste en «${e.nombre}»: el escenario se ve en vivo`); })();
  LAB.esp = S; }
syncButtons();
console.log('[Laboratorio] listo');
if (window.__warm) { window.__warm(); setTimeout(window.__warm, 5000); }
