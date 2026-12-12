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
function labH(x, z) { let h = 0; for (const d of TERR) h += pieceH(d, x, z); const r = Math.max(Math.abs(x), Math.abs(z)); if (r > 440) h += (r - 440) * .6; return h; }
const LAB = window.__lab = {
  ts: 1, paused: false, stepN: 0, sel: null, follow: false, side: false, tool: null,
  xr: { bones: true, feet: true, col: false, ghost: false }, objs: [], fps: 60, ms: 16,
  time(dt) { if (this.stepN > 0) { this.stepN--; return 1 / 60; } return this.paused ? 0 : dt * this.ts; },
  tick(dt, rdt) { tick(dt, rdt); }
};

/* ---------- vaciar el mundo y montar el gimnasio ---------- */
for (const h of ANI.herds) for (const a of h.list) a.m.parent && a.m.parent.remove(a.m);
ANI.herds.length = 0; ANI.list.length = 0; ANI.home = []; ANI.cd = 1e9;
const KEEP = new Set();
const hideWorld = () => { for (const o of g.scene.children) { if (KEEP.has(o) || o.userData.keep || o === g.AL.root || o.isLight || o.isCamera) continue; if (ANI.list.some(a => a.m === o)) continue; if (o.visible) o.visible = false; } };
hideWorld();
g.OBJ.splice(0); g.DNAV.b = null; window.__labH = labH;
document.getElementById('start')?.classList.remove('on'); g.startClose && g.startClose();
const tut = document.getElementById('tut'); if (tut) tut.style.display = 'none'; document.body.classList.add('lab'); /* oculta todo lo de la historia (pensamientos, mochila, cuaderno, diálogos) */
P.x = P.tx = 0; P.y = P.ty = -80; P.path = null; P.act = null; P.freeze = 0; cam.x = 0; cam.y = 0;

/* ---------- suelo, piezas, plantas y objetos: todo es un "elemento" que se puede elegir, mover, estirar y quitar ---------- */
const GEO = new THREE.PlaneGeometry(960, 960, 220, 220); GEO.rotateX(-Math.PI / 2); GEO.setAttribute('color', new THREE.BufferAttribute(new Float32Array(GEO.attributes.position.count * 3), 3));
LAB.ground = new THREE.Mesh(GEO, new THREE.MeshLambertMaterial({ vertexColors: true })); LAB.ground.receiveShadow = true; g.scene.add(LAB.ground); KEEP.add(LAB.ground);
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
  g.DNAV.b = null; if (typeof rebuildRoutes === 'function') rebuildRoutes(); }
function placeTerr(it) { const d = it.d; if (it.box) { g.scene.remove(it.box); it.box.geometry.dispose(); it.box = null; }
  if (d.t === 'wall') { const top = labH(d.x, d.z), b = new THREE.Mesh(new THREE.BoxGeometry(d.L, d.H + 40, d.W), [WALLM, WALLM, WALLT, WALLM, WALLM, WALLM]); b.position.set(d.x, top - (d.H + 40) / 2 - .3, d.z); b.rotation.y = d.yaw || 0; b.castShadow = b.receiveShadow = true; g.scene.add(b); KEEP.add(b); it.box = b; }
  if (!it.label) it.label = mkLabel(); setLabel(it.label, terrName(d)); const [lx, lz] = wld(d, 0, -d.W / 2 - 14); it.label.position.set(lx, labH(d.x, d.z) + 34, lz); }

/* plantas: las mismas especies que el juego (mismo material: viento, rastro del alien, manos) */
const GR = g.GRASS, GM0 = GR.chunks && GR.chunks[0];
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
window.__tallGrass = (x, z) => { let best = 0; for (const it of LAB.items) { if (it.type !== 'plant') continue; const K = PLANTS[it.d.k]; if (!K.hide) continue; const d = it.d, [u, v] = loc(d, x, z), e = Math.min(d.L / 2 - Math.abs(u), d.W / 2 - Math.abs(v)); if (e <= 0) continue;
  best = Math.max(best, Math.min(1, e / 20) * K.hide * Math.min(1, (d.dens ?? 1) * (d.hs ?? 1))); } return best; };

/* objetos: los del laboratorio (roca, tronco, pino) y todos los del mundo del juego */
const MAT = { rock: new THREE.MeshLambertMaterial({ color: 0x8d8a86, flatShading: true }), bark: new THREE.MeshLambertMaterial({ color: 0x6b4a33 }), leaf: new THREE.MeshLambertMaterial({ color: 0x4f8a45, flatShading: true }) };
const LABO = {
  roca: { n: 'Roca', mk() { const g0 = new THREE.Group(), m = new THREE.Mesh(new THREE.DodecahedronGeometry(18, 0), MAT.rock); m.scale.set(1, .7, 1); m.position.y = 6; g0.add(m); g0.userData.cs = [[0, 0, 18]]; return g0; } },
  tronco: { n: 'Tronco', mk() { const g0 = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 80, 8), MAT.bark); t.rotation.z = Math.PI / 2; t.position.y = 5; g0.add(t); g0.userData.cs = [-2, -1, 0, 1, 2].map(i => [i * 17, 0, 8]); return g0; } },
  pino: { n: 'Pino', mk() { const g0 = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 60, 7), MAT.bark); t.position.y = 30; const c = new THREE.Mesh(new THREE.ConeGeometry(28, 60, 7), MAT.leaf); c.position.y = 75; g0.add(t, c); g0.userData.cs = [[0, 0, 8]]; return g0; } },
};
const OBJK = { ...LABO, ...(g.PROPS || {}) };
function buildObj(it) { const d = it.d, K = OBJK[d.k]; if (it.grp) { g.scene.remove(it.grp); }
  const grp = new THREE.Group(), inner = K.mk(), sc = (K.s || 1); inner.scale.multiplyScalar(sc); grp.add(inner); g.scene.add(grp); KEEP.add(grp); it.grp = grp;
  grp.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  it.cs = inner.userData.cs ? inner.userData.cs.map(([a, b, r]) => [a * sc, b * sc, r * sc]) : K.r === 0 ? [] : [[0, 0, K.r || Math.max(4, new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3()).length() * .22)]];
  placeObj(it); }
function placeObj(it) { const d = it.d, s = d.s ?? 1; for (const o of it.parts || []) { const i = g.OBJ.indexOf(o); if (i >= 0) g.OBJ.splice(i, 1); } it.parts = [];
  it.grp.position.set(d.x, labH(d.x, d.z) - (OBJK[d.k].sink ?? (LABO[d.k] ? 0 : 1.2)), d.z); it.grp.rotation.y = d.yaw || 0; it.grp.scale.setScalar(s); it.grp.updateMatrixWorld(true);
  for (const [a, b, r] of it.cs) { const p = it.grp.localToWorld(new THREE.Vector3(a, 0, b)); const o = { x: p.x, y: p.z, r: r * s, lab: 1, m: it.grp }; g.OBJ.push(o); it.parts.push(o); } }

/* crear, quitar y elegir elementos */
function addItem(type, d, tmp) { const it = { type, d, tmp: !!tmp }; LAB.items.push(it);
  if (type === 'terr') { TERR.push(d); rebuildGround(); } else if (type === 'plant') buildPlant(it); else { buildObj(it); g.DNAV.b = null; rebuildRoutes(); } return it; }
function delItem(it) { const i = LAB.items.indexOf(it); if (i < 0) return; LAB.items.splice(i, 1); if (LAB.esel === it) setEsel(null);
  for (const k of ['box', 'label', 'mesh', 'grp']) if (it[k]) { g.scene.remove(it[k]); KEEP.delete(it[k]); }
  for (const o of it.parts || []) { const j = g.OBJ.indexOf(o); if (j >= 0) g.OBJ.splice(j, 1); }
  if (it.type === 'terr') { TERR.splice(TERR.indexOf(it.d), 1); rebuildGround(); } else { g.DNAV.b = null; rebuildRoutes(); } }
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
function setEsel(it) { LAB.esel = it; const box = document.getElementById('labedit'); if (!box) return; if (!it) { box.innerHTML = '<div class="k" style="font-size:11px">Con ✋ toca una pieza, planta u objeto para elegirlo; arrástralo para moverlo</div>'; drawSel(); return; }
  const S = SLD[it.type === 'terr' ? it.d.t : it.type], d = it.d, val = k => k === 'yaw' ? Math.round(((d.yaw || 0) * D2R % 360 + 360) % 360) : (d[k] ?? 1);
  box.innerHTML = `<div class="sel"><b>${itName(it)}</b></div>` + S.map(([k, n, a, b, st]) => `<label>${n} <b>${(+val(k)).toFixed(st < 1 ? 2 : 0)}</b><input type="range" data-e="${k}" min="${a}" max="${b}" step="${st}" value="${val(k)}"></label>`).join('')
    + `<div class="row">${B('ed:dup', '⧉ Duplicar')}${B('ed:del', '🗑 Quitar')}${B('ed:none', '✕ Soltar')}</div>`; drawSel(); }
let edT = 0, edPend = null;
function editRefresh(it, final) { if (it.type !== 'obj') { const now = performance.now(); if (!final && now - edT < 90) { edPend = it; return; } edT = now; edPend = null; }
  if (it.type === 'terr') rebuildGround(); else if (it.type === 'plant') buildPlant(it); else { placeObj(it); if (final) { g.DNAV.b = null; rebuildRoutes(); } } drawSel(); }
/* guardar y cargar el diseño (también las manadas) */
const DEFAULT = () => { const H = deg => +(80 * Math.tan(deg / D2R)).toFixed(2); return {
  terr: [{ t: 'ramp', x: -255, z: 245, L: 210, W: 160, H: H(10), yaw: 0 }, { t: 'ramp', x: 0, z: 245, L: 210, W: 160, H: H(20), yaw: 0 }, { t: 'ramp', x: 255, z: 245, L: 210, W: 160, H: H(30), yaw: 0 },
    { t: 'steps', x: -210, z: -245, L: 300, W: 160, H: 5, yaw: 0 }, { t: 'bumps', x: 210, z: -245, L: 300, W: 160, H: 5, yaw: 0 },
    { t: 'wall', x: 287.5, z: 0, L: 165, W: 140, H: 12, yaw: 0 }, { t: 'wall', x: 312.5, z: 0, L: 115, W: 140, H: 28, yaw: 0 }, { t: 'wall', x: 340, z: 0, L: 60, W: 140, H: 60, yaw: 0 }],
  plant: [{ k: 'alta', x: -272.5, z: 0, L: 175, W: 170, dens: 1, hs: 1, yaw: 0, seed: 77 }], obj: [], herds: [{ kinds: ['doe', 'doe', 'fawn', 'buck'], x: -300, z: 0 }] }; };
function getLayout() { const L = { terr: [], plant: [], obj: [], herds: [] }; for (const it of LAB.items) { if (it.tmp) continue; (it.type === 'terr' ? L.terr : it.type === 'plant' ? L.plant : L.obj).push({ ...it.d }); }
  for (const h of ANI.herds) if (h.list[0]) L.herds.push({ kinds: h.list.map(a => a.kind), x: +h.list[0].x.toFixed(1), z: +h.list[0].z.toFixed(1) }); return L; }
function setLayout(L, noHerds) { setEsel(null); while (LAB.items.length) { const it = LAB.items.pop(); for (const k of ['box', 'label', 'mesh', 'grp']) if (it[k]) { g.scene.remove(it[k]); KEEP.delete(it[k]); } for (const o of it.parts || []) { const j = g.OBJ.indexOf(o); if (j >= 0) g.OBJ.splice(j, 1); } }
  TERR.length = 0; while (ANI.herds.length) delHerd(ANI.herds[0]); LAB.sel = null;
  for (const d of L.terr || []) { TERR.push({ ...d }); LAB.items.push({ type: 'terr', d: TERR[TERR.length - 1] }); }
  for (const d of L.plant || []) LAB.items.push({ type: 'plant', d: { ...d } });
  for (const d of L.obj || []) if (OBJK[d.k]) { const it = { type: 'obj', d: { ...d } }; LAB.items.push(it); buildObj(it); }
  rebuildGround(); if (!noHerds) for (const h of L.herds || []) spawn(h.kinds, h.x, h.z); }

/* ---------- límites de la caja: valla visible, esquinas marcadas, nadie sale ---------- */
const BOX = 430;
{ const post = new THREE.CylinderGeometry(2.2, 2.6, 22, 6), tower = new THREE.CylinderGeometry(7, 8, 54, 8), flag = new THREE.ConeGeometry(9, 16, 4), rail = new THREE.BoxGeometry(1, 2, 1);
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), stone = new THREE.MeshLambertMaterial({ color: 0xb8b2a6, flatShading: true }), red = new THREE.MeshLambertMaterial({ color: 0xd9605a, flatShading: true });
  const grp = new THREE.Group(), E = BOX + 12;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * E, z = sz * E, t = new THREE.Mesh(tower, stone); t.position.set(x, labH(x, z) + 27, z); const f = new THREE.Mesh(flag, red); f.position.set(x, labH(x, z) + 62, z); grp.add(t, f); }
  for (let k = -E + 30; k < E - 10; k += 30) for (const [x, z] of [[k, E], [k, -E], [E, k], [-E, k]]) { const p = new THREE.Mesh(post, wood); p.position.set(x, labH(x, z) + 11, z); grp.add(p); }
  for (const [x, z, w, d] of [[0, E, 2 * E, 0], [0, -E, 2 * E, 0], [E, 0, 0, 2 * E], [-E, 0, 0, 2 * E]]) for (const hy of [8, 17]) { const r = new THREE.Mesh(rail, wood); r.scale.set(w || 1.6, 1, d || 1.6); r.position.set(x, labH(x, z) + hy, z); grp.add(r); }
  g.scene.add(grp); KEEP.add(grp); }
const clampBox = () => { const c = v => Math.max(-BOX, Math.min(BOX, v));
  if (Math.abs(P.x) > BOX || Math.abs(P.y) > BOX) { P.x = c(P.x); P.y = c(P.y); } if (Math.abs(P.tx) > BOX || Math.abs(P.ty) > BOX) { P.tx = c(P.tx); P.ty = c(P.ty); P.path = null; }
  for (const a of ANI.list) { a.x = c(a.x); a.z = c(a.z); } };
const inBox = p => Math.abs(p.x) <= BOX && Math.abs(p.z) <= BOX;
let toastT = 0; const toast = msg => { let t = document.getElementById('labtoast'); if (!t) { t = document.createElement('div'); t.id = 'labtoast'; document.body.appendChild(t); } t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, 1600); };

/* ---------- circuito: los ciervos dan vueltas pasando por rampas, escalones y baches ---------- */
const SPOTS = [[-400, 245], [400, 245], [400, -245], [-400, -245]].map(([x, z]) => ({ x, z }));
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
function select(a) { LAB.sel = a; refreshSel(); }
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

/* ---------- interfaz ---------- */
const css = document.createElement('style'); css.textContent = `
#lab{position:fixed;top:8px;right:8px;width:250px;max-height:calc(100% - 16px);overflow:auto;background:rgba(24,30,26,.86);color:#eef;border-radius:14px;font:13px Fredoka,system-ui,sans-serif;z-index:60;padding:8px 10px;box-shadow:0 4px 18px rgba(0,0,0,.3)}
#lab h3{margin:2px 0 6px;font-size:15px;display:flex;justify-content:space-between;align-items:center}#lab details{border-top:1px solid rgba(255,255,255,.12);padding:5px 0}#lab summary{cursor:pointer;font-weight:600;margin-bottom:4px}
#lab button{background:#3d4a40;color:#eef;border:0;border-radius:8px;padding:5px 7px;margin:2px;font:inherit;cursor:pointer}#lab button.on{background:#e0913a;color:#1a1a1a}#lab .row{display:flex;flex-wrap:wrap}
#lab .k{opacity:.7}#lab .bar{height:6px;border-radius:3px;background:#555;margin:2px 0;overflow:hidden}#lab .bar i{display:block;height:100%;background:#e0913a}
#lab .feet{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:3px 0}#lab .feet div{border-radius:6px;padding:2px;text-align:center;font-size:11px}
#labhud{position:fixed;left:8px;top:8px;background:rgba(24,30,26,.75);color:#eef;font:12px ui-monospace,monospace;border-radius:10px;padding:5px 8px;z-index:60;white-space:pre;pointer-events:none}
#labmin{position:fixed;right:8px;top:8px;z-index:61;display:none;font-size:20px;border:0;border-radius:12px;padding:6px 10px;background:rgba(24,30,26,.86);color:#fff}
#lab canvas{width:100%;height:70px;background:rgba(0,0,0,.25);border-radius:8px}
#lab .tabs{display:flex;gap:3px;margin-bottom:4px}#lab .tab{flex:1;padding:6px 2px;margin:0;border-radius:8px 8px 4px 4px;font-size:12px}
#lab .pane{display:none;border-top:1px solid rgba(255,255,255,.12);padding-top:6px}#lab .pane.on{display:block}#lab .grp{font-size:11px;opacity:.6;margin:6px 0 1px;text-transform:uppercase;letter-spacing:.05em}
#lab .col{display:flex;flex-direction:column}#lab .col button{text-align:left}#lab .tbar{background:rgba(0,0,0,.2);border-radius:10px;margin-bottom:4px}
#labtests table{width:100%;font-size:11px;border-collapse:collapse;margin-top:4px}#labtests td{padding:2px 3px;border-top:1px solid rgba(255,255,255,.1)}
#labedit label{display:block;font-size:12px;margin:5px 0 0}#labedit input{width:100%;accent-color:#ffd24a}#labedit label b{float:right;font-weight:600}#labedit .sel{margin:4px 0 0;color:#ffd24a}
#labtune label{display:block;font-size:12px;margin:5px 0 0}#labtune input{width:100%;accent-color:#e0913a}#labtune b{float:right;font-weight:600}#labtune .ch b{color:#ffd24a}
#labjoy{position:fixed;left:26px;bottom:96px;width:120px;height:120px;border-radius:50%;background:rgba(24,30,26,.45);border:2px solid rgba(255,255,255,.35);z-index:66;display:none;touch-action:none}
#labjoy i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px;border-radius:50%;background:#ffe2a8;box-shadow:0 2px 6px #0006}
#labrun{position:fixed;left:166px;bottom:110px;z-index:66;display:none;font:600 15px Fredoka,system-ui,sans-serif;border:0;border-radius:14px;padding:12px 14px;background:rgba(217,96,90,.9);color:#fff;touch-action:none}
body.labctrl #labjoy,body.labctrl #labrun{display:block}
#labhelp{display:none;margin-top:8px;font-size:12px;line-height:1.5;background:rgba(0,0,0,.25);border-radius:10px;padding:6px 8px}#lab.help #labhelp{display:block}
#labtoast{position:fixed;left:50%;top:18%;transform:translateX(-50%);background:rgba(217,96,90,.92);color:#fff;font:600 15px Fredoka,system-ui,sans-serif;padding:8px 14px;border-radius:12px;z-index:70;opacity:0;transition:opacity .3s;pointer-events:none}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'lab'; const hud = document.createElement('div'); hud.id = 'labhud'; const mini = document.createElement('button'); mini.id = 'labmin'; mini.textContent = '🧪';
const B = (id, t) => `<button data-a="${id}">${t}</button>`;
const TAB = (id, t) => `<button class="tab" data-a="tab:${id}">${t}</button>`;
el.innerHTML = `<h3>🧪 Laboratorio <span>${B('help', '?')}${B('min', '—')}${B('exit', 'Salir')}</span></h3>
<div class="tabs">${TAB('crear', 'Crear')}${TAB('probar', 'Probar')}${TAB('ver', 'Ver')}${TAB('ajustar', 'Ajustar')}${TAB('medir', 'Medir')}</div>
<div class="row tbar">${B('pause', '⏸')}${B('step', '⏭')}${B('ts.25', '¼×')}${B('ts.5', '½×')}${B('ts1', '1×')}${B('ts2', '2×')}${B('sneak', '🤫')}</div>
<div class="pane" data-p="crear"><div class="row">${B('t:pick', '✋ Elegir y mover')}${B('t:erase', '🗑 Borrar')}</div><div id="labedit"></div>
 <div class="grp">Terreno</div><div class="row">${B('t:p:ramp', 'Rampa')}${B('t:p:wall', 'Muro')}${B('t:p:steps', 'Escalones')}${B('t:p:bumps', 'Baches')}</div>
 <div class="grp">Plantas</div><div class="row">${Object.entries(PLANTS).map(([k, v]) => B('t:pl:' + k, v.n)).join('')}</div>
 <div class="grp">Objetos</div><div class="row">${Object.entries(OBJK).map(([k, v]) => B('t:o:' + k, v.n)).join('')}</div>
 <div class="grp">Criaturas</div><div class="row">${B('t:fawn', 'Cría')}${B('t:doe', 'Hembra')}${B('t:buck', 'Macho')}${B('t:herd', 'Manada')}</div>
 <div class="grp">Diseño</div><div class="row">${B('lay:save', '💾 Guardar')}${B('lay:load', '📂 Cargar')}${B('lay:def', '↺ Por defecto')}${B('clear', 'Vaciar todo')}</div>
 <div class="k" style="font-size:11px">Elige algo y toca el suelo dentro de la valla para ponerlo. Con ✋ tocas una pieza para elegirla, la arrastras para moverla y la estiras con las barras.</div></div>
<div class="pane" data-p="probar"><div id="labsel" class="k">Toca un ciervo para elegirlo</div>
 <div class="row">${B('ctrl', '🎮 Controlar este ciervo')}</div><div class="k" style="font-size:11px">Teclado: WASD o flechas, Mayús para huir. En pantalla: joystick y botón Correr. La marcha elegida abajo marca la velocidad máxima.</div>
 <div class="grp">Marcha</div><div class="row">${B('f:walk', 'Paso')}${B('f:trot', 'Trote')}${B('f:gallop', 'Galope')}${B('f:free', 'Libre')}</div>
 <div class="grp">Conducta</div><div class="row">${B('f:graze', 'Pastar')}${B('f:alert', 'Alerta')}${B('f:flee', 'Huir')}${B('f:stomp', 'Pisotón')}</div>
 <div class="grp">Alien</div><div class="row">${B('al:here', 'Al centro')}${B('al:far', 'Al rincón')}</div></div>
<div class="pane" data-p="ver"><div class="grp">Rayos X</div><div class="row">${B('x:bones', 'Esqueleto')}${B('x:feet', 'Pezuñas')}${B('x:col', 'Choques')}${B('x:ghost', 'Fantasma')}</div>
 <div class="grp">Cámara</div><div class="row">${B('free', '🕹 Libre')}${B('follow', '🎥 Seguir')}${B('side', '📐 Perfil')}</div>
 <div class="grp">Ángulo</div><div class="row">${B('el:iso', 'Isométrica')}${B('el:low', 'Baja')}${B('el:top', 'Cenital')}</div>
 <div class="grp">Ir a</div><div class="row">${B('go:c', 'Centro')}${B('go:a', 'Alien')}${B('go:e', 'Lo elegido')}</div>
 <div class="k" style="font-size:11px">Con la cámara libre, arrastra el suelo para moverte</div>
 <canvas id="labcv" width="460" height="140"></canvas><div class="k" style="font-size:11px">Curva: rodilla/corvejón (j2) de las 4 patas, últimos 3 s</div></div>
<div class="pane" data-p="ajustar"><div class="k" style="font-size:11px">Cambia en vivo cómo se mueven y reaccionan los ciervos. Solo afecta al laboratorio; "Copiar valores" da los cambios para pasarlos al juego.</div><div id="labtune"></div>
 <div class="row">${B('tu:reset', '↺ Restablecer')}${B('tu:copy', '📋 Copiar valores')}${B('tests', '▶ Pasar pruebas')}</div></div>
<div class="pane" data-p="medir"><div class="grp">En vivo</div><div id="labmet" class="k"></div><div class="row">${B('rec', '⏺ Medir 10 s')}${B('copy', '📋 Copiar informe')}${B('mreset', 'Reiniciar')}</div>
 <div class="grp">Pruebas automáticas</div><div class="k" style="font-size:11px">Pasa cada escena 12 s a máxima velocidad y la puntúa</div><div class="row">${B('atests', '👽 Pruebas del alien')}</div><div class="row">${B('tests', '▶ Pasar todas las pruebas')}</div><div id="labtests"></div></div>
<div id="labhelp"><b>Atajos</b><br>P pausa · N un fotograma · 1 2 3 4 velocidad (¼ ½ 1 2)<br>X esqueleto · K choques · G fantasma · Z o Ctrl sigilo del alien<br>L cámara libre · F seguir · V perfil · Esc soltar herramienta<br>Supr quitar lo elegido (pieza, planta, objeto o manada)</div>`;
document.body.append(el, hud, mini);
const btn = id => el.querySelector(`[data-a="${id}"]`);
function syncButtons() { el.querySelectorAll('button[data-a]').forEach(b => { const a = b.dataset.a; let on = false;
  if (a === 'pause') on = LAB.paused; else if (a.startsWith('ts')) on = !LAB.paused && LAB.ts === +a.slice(2); else if (a.startsWith('t:')) on = LAB.tool === a.slice(2); else if (a.startsWith('x:')) on = LAB.xr[a.slice(2)]; else if (a.startsWith('tab:')) on = LAB.tab === a.slice(4); else if (a === 'help') on = el.classList.contains('help');
  else if (a === 'sneak') on = !!P.sneak; else if (a === 'ctrl') on = !!LAB.ctrl; else if (a === 'free') on = !!LAB.free; else if (a.startsWith('el:')) on = cam.el === { iso: undefined, low: .2, top: 1.45 }[a.slice(3)]; else if (a === 'follow') on = LAB.follow; else if (a === 'side') on = LAB.side; else if (a === 'rec') on = !!REC;
  else if (a.startsWith('f:') && LAB.sel) { const h = LAB.sel.h, k = a.slice(2); on = k === 'walk' ? h.fv === 16 : k === 'trot' ? h.fv === 42 : k === 'gallop' ? h.fv === 95 : k === 'free' ? h.fv == null : k === 'graze' ? h.st === 'graze' : k === 'alert' ? h.st === 'alert' : k === 'flee' ? h.st === 'flee' : false; }
  b.classList.toggle('on', on); }); }
el.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; e.stopPropagation(); const a = b.dataset.a;
  if (a === 'atests') { LAB.atests = null; alienTests(); return; } if (a === 'sneak') { P.sneak = !P.sneak; toast(P.sneak ? 'Sigilo: agachado y en silencio (Z o Ctrl)' : 'Sigilo desactivado'); syncButtons(); return; } if (a === 'ctrl') { setCtrl(!LAB.ctrl && LAB.sel); syncButtons(); return; } if (a === 'tests') { LAB.tests = null; runTests(); return; } if (a === 'tu:reset') { Object.assign(g.DTUNE, TDEF); buildTune(); return; } if (a === 'tu:copy') { const d = {}; for (const k in TDEF) if (g.DTUNE[k] !== TDEF[k]) d[k] = g.DTUNE[k]; navigator.clipboard?.writeText(JSON.stringify(d)).catch(() => {}); toast(Object.keys(d).length ? 'Valores copiados' : 'Sin cambios'); return; } if (a.startsWith('tab:')) setTab(a.slice(4)); else if (a === 'help') el.classList.toggle('help'); else if (a === 'exit') location.href = location.pathname; else if (a === 'min') { el.style.display = 'none'; mini.style.display = 'block'; }
  else if (a === 'pause') LAB.paused = !LAB.paused; else if (a === 'step') { LAB.paused = true; LAB.stepN++; } else if (a.startsWith('ts')) { LAB.ts = +a.slice(2); LAB.paused = false; }
  else if (a.startsWith('t:')) { const t = a.slice(2); LAB.tool = LAB.tool === t ? null : t; }
  else if (a === 'clear') { setLayout({}); refreshSel(); toast('Caja vacía'); }
  else if (a === 'lay:save') { localStorage.setItem('labLayout', JSON.stringify(getLayout())); toast('Diseño guardado'); }
  else if (a === 'lay:load') { let L = null; try { L = JSON.parse(localStorage.getItem('labLayout') || 'null'); } catch (e) {} if (L) { setLayout(L); toast('Diseño cargado'); } else toast('No hay diseño guardado'); }
  else if (a === 'lay:def') { setLayout(DEFAULT()); toast('Diseño por defecto'); }
  else if (a === 'ed:del' && LAB.esel) delItem(LAB.esel); else if (a === 'ed:none') setEsel(null);
  else if (a === 'ed:dup' && LAB.esel) { const o = LAB.esel, d = { ...o.d }, [x, z] = o.type === 'obj' ? [d.x + 40, d.z] : wld(d, 0, d.W / 2 + 20); d.x = Math.round(Math.max(-BOX, Math.min(BOX, x))); d.z = Math.round(Math.max(-BOX, Math.min(BOX, z))); if (d.seed) d.seed++; setEsel(addItem(o.type, d)); }
  else if (a.startsWith('x:')) { const k = a.slice(2); LAB.xr[k] = !LAB.xr[k]; if (k === 'ghost') for (const d of ANI.list) ghost(d, LAB.xr.ghost); }
  else if (a.startsWith('f:') && LAB.sel) force[a.slice(2)](LAB.sel.h);
  else if (a === 'free') { LAB.free = !LAB.free; if (LAB.free) LAB.follow = false; }
  else if (a.startsWith('el:')) { cam.el = { iso: undefined, low: .2, top: 1.45 }[a.slice(3)]; g.placeCam(); }
  else if (a.startsWith('go:')) { const k = a.slice(3), e = LAB.esel, [x, z] = k === 'a' ? [P.x, P.y] : k === 'e' && e ? [e.d.x, e.d.z] : [0, 0]; LAB.free = true; LAB.follow = false; cam.x = x; cam.y = z; g.placeCam(); }
  else if (a === 'follow') { LAB.follow = !LAB.follow; if (LAB.follow) LAB.free = false; } else if (a === 'side') LAB.side = !LAB.side;
  else if (a === 'al:here') { P.x = P.tx = 0; P.y = P.ty = -80; P.path = null; } else if (a === 'al:far') { P.x = P.tx = 420; P.y = P.ty = 420; P.path = null; }
  else if (a === 'rec') { resetMet(); REC = { t: 10 }; } else if (a === 'mreset') resetMet();
  else if (a === 'copy') { const txt = JSON.stringify(report(), null, 1); navigator.clipboard?.writeText(txt).catch(() => {}); LAB.last = txt; b.textContent = '✔ Copiado'; setTimeout(() => b.textContent = '📋 Copiar informe', 1500); }
  syncButtons(); });
mini.onclick = () => { el.style.display = ''; mini.style.display = 'none'; };

/* tocar el suelo: colocar, borrar o elegir; si no, el alien camina como siempre */
const RC = new THREE.Raycaster(), NDC = new THREE.Vector2(), cv = g.renderer.domElement;
function groundAt(ev) { const r = cv.getBoundingClientRect(); NDC.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); RC.setFromCamera(NDC, g.camera); const hit = RC.intersectObject(LAB.ground)[0]; return hit ? hit.point : null; }
cv.addEventListener('pointerdown', ev => { const p = groundAt(ev); if (!p) return; if (!inBox(p)) { ev.stopImmediatePropagation(); ev.preventDefault(); toast('Fuera de la zona de pruebas'); return; }
  let best = null, bd = 1e9; for (const a of ANI.list) { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < bd) { bd = d; best = a; } }
  const T = LAB.tool;
  if (!T && !(best && bd < 26)) { if (!LAB.free) return; ev.stopImmediatePropagation(); ev.preventDefault(); let prev = p;
    const mv = e2 => { const q = groundAt(e2); if (!q) return; cam.x = Math.max(-520, Math.min(520, cam.x + prev.x - q.x)); cam.y = Math.max(-520, Math.min(520, cam.y + prev.z - q.z)); g.placeCam(); prev = groundAt(e2) || q; };
    const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); }; addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); return; } ev.stopImmediatePropagation(); ev.preventDefault();
  if (!T) { select(best); return; }
  if (T === 'pick') { if (best && bd < 26) { select(best); return; } const it = itemAt(p); setEsel(it); if (it) dragItem(it, p); return; }
  if (T === 'erase') { const it = itemAt(p), od = it ? (it.type === 'obj' ? Math.hypot(it.d.x - p.x, it.d.z - p.z) : 60) : 1e9;
    if (best && bd < 30 && bd <= od) delHerd(best.h); else if (it) delItem(it); refreshSel(); return; }
  const R0 = v => Math.round(v);
  if (T.startsWith('p:')) { const t = T.slice(2), D = { ramp: { L: 210, W: 160, H: 29 }, wall: { L: 80, W: 80, H: 30 }, steps: { L: 200, W: 120, H: 5 }, bumps: { L: 200, W: 160, H: 5 } }[t];
    setEsel(addItem('terr', { t, x: R0(p.x), z: R0(p.z), yaw: 0, ...D })); LAB.tool = 'pick'; syncButtons(); toast('Puesta. Arrástrala para moverla y estírala con las barras'); return; }
  if (T.startsWith('pl:')) { setEsel(addItem('plant', { k: T.slice(3), x: R0(p.x), z: R0(p.z), L: 90, W: 90, dens: 1, hs: 1, yaw: 0, seed: 1 + ((Math.random() * 2e9) | 0) })); return; }
  if (T.startsWith('o:')) { const k = T.slice(2); setEsel(addItem('obj', { k, x: R0(p.x), z: R0(p.z), yaw: k === 'tronco' ? Math.atan2(p.x - P.x, p.z - P.y) + Math.PI / 2 : +(Math.random() * 6.28).toFixed(2), s: 1 })); return; }
  const kinds = T === 'herd' ? ['doe', 'doe', 'fawn', 'buck'] : [T]; spawn(kinds, p.x, p.z); }, { capture: true });

/* arrastrar lo elegido: sigue al dedo (el terreno se recalcula a ratos mientras se mueve) */
function dragItem(it, p0) { const ox = it.d.x - p0.x, oz = it.d.z - p0.z; let moved = false;
  const mv = e2 => { const q = groundAt(e2); if (!q) return; moved = true; it.d.x = Math.round(Math.max(-BOX, Math.min(BOX, q.x + ox))); it.d.z = Math.round(Math.max(-BOX, Math.min(BOX, q.z + oz))); editRefresh(it); };
  const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); if (moved) editRefresh(it, true); }; addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); }
const toolName = t => t === 'pick' ? 'elegir y mover' : t === 'erase' ? 'borrar' : t.startsWith('p:') ? TINFO[t.slice(2)].n : t.startsWith('pl:') ? PLANTS[t.slice(3)].n : t.startsWith('o:') ? OBJK[t.slice(2)].n : (NAMES[t] || (t === 'herd' ? 'Manada' : t));
function refreshSel() { const s = document.getElementById('labsel'); const a = LAB.sel; if (!a || !ANI.list.includes(a)) { LAB.sel = null; s.textContent = 'Toca un ciervo para elegirlo'; return; } }
const NAMES = { fawn: 'Cría', doe: 'Hembra', buck: 'Macho' }, LEG = ['MI', 'MD', 'PI', 'PD'];
let sweepT = 0, metT = 0;
function tick(dt, rdt) { clampBox(); ctrlInput(); if (edPend && performance.now() - edT > 90) editRefresh(edPend, true);
  LAB.fps = LAB.fps * .95 + (1 / Math.max(1e-3, rdt)) * .05; LAB.ms = LAB.ms * .95 + rdt * 1000 * .05;
  sweepT -= rdt; if (sweepT < 0) { sweepT = .5; hideWorld(); }
  for (const a of ANI.list) if (!!a.__gh !== LAB.xr.ghost) ghost(a, LAB.xr.ghost);
  metrics(dt); if (REC) { REC.t -= dt; if (REC.t <= 0) { REC = null; LAB.last = JSON.stringify(report(), null, 1); syncButtons(); } }
  const a = LAB.sel && ANI.list.includes(LAB.sel) ? LAB.sel : null;
  if (a) { if (LAB.follow) { cam.x += (a.x - cam.x) * Math.min(1, rdt * 8); cam.y += (a.z - cam.y) * Math.min(1, rdt * 8); }
    if (LAB.side) { cam.taz = a.yaw + Math.PI / 2; } if (LAB.follow || LAB.side) g.placeCam(); }
  drawXray();
  if (a) { CURVE.push([performance.now(), a.u.legs.map(l => l.j2.rotation.x)]); while (CURVE.length && performance.now() - CURVE[0][0] > 3000) CURVE.shift(); }
  metT -= rdt; if (metT > 0) return; metT = .12;
  hud.textContent = `fps ${LAB.fps.toFixed(0)}  ${LAB.ms.toFixed(1)} ms\nciervos ${ANI.list.length}  tiempo ${LAB.paused ? 'pausa' : LAB.ts + '×'}\n${LAB.tool ? 'herramienta: ' + toolName(LAB.tool) : 'toca un ciervo para elegirlo'}`;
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
function setTab(t) { LAB.tab = t; el.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.dataset.p === t)); syncButtons(); }
/* ---------- escenas preparadas (se pueden repetir igual) ---------- */
let rs = 1; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
function wipe() { while (ANI.herds.length) delHerd(ANI.herds[0]); for (const it of LAB.items.filter(i => i.tmp)) delItem(it); LAB.sel = null; resetMet(); }
function scene(k) { if (k === 'again') k = LAB.scene || 'llano'; LAB.scene = k; rs = 12345; wipe(); P.x = P.tx = 0; P.y = P.ty = -80; P.path = null; LAB.paused = false; LAB.ts = 1;
  if (k === 'llano') spawn(['doe', 'doe', 'fawn', 'buck'], -300, 0);
  if (k === 'rampas') { const h = spawn(['doe'], -400, 245); if (h) h.fv = 95; P.x = P.tx = 0; P.y = P.ty = -380; }
  if (k === 'bosque') { for (let i = 0; i < 16; i++) addObj('tree', -320 + rnd() * 640, -130 + rnd() * 260); spawn(['doe', 'fawn', 'doe'], -400, 0); }
  if (k === 'troncos') { for (const x of [-250, -50, 150, 330]) addObj('log', x, 245 + (rnd() - .5) * 40, Math.PI / 2 * (rnd() < .5 ? 1 : 0) + (rnd() - .5) * .6); spawn(['doe', 'doe', 'fawn'], -400, 245); }
  if (k === 'estampida') { for (const [x, z] of [[-300, -100], [0, 60], [120, -120]]) spawn(['doe', 'doe', 'fawn', 'buck'], x, z); setTimeout(() => ANI.herds.forEach(h => force.flee(h)), 400); }
  if (ANI.list[0]) select(ANI.list[0]); toast('Escena: ' + ({ llano: 'manada en el llano', rampas: 'galope por rampas', bosque: 'bosque cerrado', troncos: 'troncos en el camino', estampida: 'estampida', vacio: 'caja vacía' })[k]); syncButtons(); }
/* ---------- atajos de teclado ---------- */
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; const k = e.key.toLowerCase(); let hit = true;
  if (k === 'p') LAB.paused = !LAB.paused; else if (k === 'n') { LAB.paused = true; LAB.stepN++; } else if ('1234'.includes(k) && k.length === 1) { LAB.ts = [.25, .5, 1, 2][+k - 1]; LAB.paused = false; }
  else if (k === 'x') LAB.xr.bones = !LAB.xr.bones; else if (k === 'k') LAB.xr.col = !LAB.xr.col; else if (k === 'g') LAB.xr.ghost = !LAB.xr.ghost;
  else if (k === 'l') { LAB.free = !LAB.free; if (LAB.free) LAB.follow = false; } else if (k === 'f') { LAB.follow = !LAB.follow; if (LAB.follow) LAB.free = false; } else if (k === 'v') LAB.side = !LAB.side; else if (k === 'escape') LAB.tool = null;
  else if ((k === 'delete' || k === 'backspace') && (LAB.esel || LAB.sel)) { if (LAB.esel) delItem(LAB.esel); else { delHerd(LAB.sel.h); refreshSel(); } } else hit = false;
  if (hit) { e.preventDefault(); e.stopPropagation(); syncButtons(); } }, true);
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
{ const ed = document.getElementById('labedit'); ['pointerdown', 'keydown'].forEach(ev => ed.addEventListener(ev, e => e.stopPropagation()));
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
function setCtrl(a) { if (LAB.ctrl) { const h = LAB.ctrl.h; h.ctrl = null; h.toSpot = false; h.pi = h.path.length; } LAB.ctrl = null; document.body.classList.remove('labctrl');
  if (!a) return; const h = a.h; if (h.list[0] !== a) { const old = h.list[0]; h.list = [a, ...h.list.filter(x => x !== a)]; old.gap = old.kind === 'fawn' ? 48 : 64; a.gap = 0; h.trail = [[a.x, a.z]]; }
  h.ctrl = { x: 0, z: 0, m: 0, run: false }; LAB.ctrl = a; LAB.follow = true; LAB.free = false; P.x = P.tx = 420; P.y = P.ty = 420; P.path = null; document.body.classList.add('labctrl'); toast('Controlas a ' + (NAMES[a.kind] || 'un ciervo').toLowerCase()); }
function ctrlInput() { const a = LAB.ctrl; if (!a) return; if (!ANI.list.includes(a)) { setCtrl(null); return; } const K = k => KEYS.has(k);
  let ix = JOY.x + (K('d') || K('arrowright') ? 1 : 0) - (K('a') || K('arrowleft') ? 1 : 0), iy = JOY.y + (K('w') || K('arrowup') ? 1 : 0) - (K('s') || K('arrowdown') ? 1 : 0); const m = Math.min(1, Math.hypot(ix, iy));
  const az = cam.az, fx = -Math.sin(az), fz = -Math.cos(az), rx = Math.cos(az), rz = -Math.sin(az); let wx = rx * ix + fx * iy, wz = rz * ix + fz * iy; const l = Math.hypot(wx, wz) || 1;
  a.h.ctrl = { x: wx / l, z: wz / l, m, run: JOY.run || K('shift') }; }
setTab('crear');
{ let L0 = null; try { L0 = JSON.parse(localStorage.getItem('labLayout') || 'null'); } catch (e) {} setLayout(L0 || DEFAULT()); if (ANI.list[0]) select(ANI.list[0]); }
syncButtons();
console.log('[Laboratorio] listo');
