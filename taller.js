// ============================================================
//  TALLER DE MODELOS — un "Blender" personal dentro del juego
//  Se abre con ?taller (menú → Laboratorio → Taller de modelos). No guarda partida.
//   - Estudio limpio: el modelo solo, suelo claro, cámara que gira alrededor (arrastrar, rueda/pellizco, desplazar)
//   - Piezas: lista con nombre, tocar una pieza en el modelo la elige; "Grupo" sube al conjunto (cabeza, mochila…)
//   - Pinceles: inflar, hundir, suavizar, borrar relieve, pintar, borrar pintura; con simetría
//   - Pieza: color, contorno (sí/no y grosor), mover, girar, tamaño y estirar
//   - Animación: quieto, andar, correr, sigilo, abrir la tapa, pausa; vistas de frente, lado, atrás y arriba
//   - Deshacer/rehacer, guardado automático, exportar/importar, "Usar en el juego"
//   - Variantes (taller-variantes.js): 👟 calzado y 🎒 mochila para probar otros diseños puestos (slip-on, cápsula magnética con ojos)
//   - Piezas del valle (taller-valle.js): plantas, rocas, nave, torre de hormigas y ciervos, tal como están en el juego,
//     para mirarlas sueltas y dejar notas a Claude (no se esculpen: se cambian en el código del valle)
// ============================================================
/* lo que se cuenta de cada animal pequeño al elegirlo */
const FICHA = { mariposa_azufre: ' Mariposa azufre (<i>Phoebis sennae</i>). Liba en la flor de mariposa, la flor nacional de Cuba.', mariposa_naranja: ' Mariposa naranja (<i>Dryas iulia</i>): alas largas y vuelo rápido.', mariposa_cebra: ' Mariposa cebra (<i>Heliconius charithonia</i>): aletea despacio y planea.', libelula: ' Libélula rosada: alas de cristal, frena en seco en el aire y caza al vuelo.', cocuyo: ' Cocuyo: dos faroles verdes detrás de la cabeza y otro en el vientre que solo se ve al volar. Si cae de espaldas, salta con un ¡clic!', grillo: ' Grillo: canta frotando las alas y escucha con las patas de delante.', bibijagua: ' Bibijagua: la hormiga cortahojas. Corta su trozo y se lo lleva a cuestas.', lagartija: ' Chipojo: el lagarto grande de los árboles de Cuba. Cada ojo mira por su lado, despliega la papada, pasa del verde al pardo y descansa cabeza abajo en el tronco.',
  ceiba: 'Ceiba (<i>Ceiba pentandra</i>): contrafuertes altos como muros, aguijones en lo joven, curujeyes en las ramas y frutos que se abren y sueltan lana.', real: 'Palma real (<i>Roystonea regia</i>), el árbol nacional de Cuba: tronco de columna, capitel verde y racimos de palmiche. Suelta la penca vieja.', yag: 'Yagruma (<i>Cecropia</i>): zancos, tronco de anillos y hojas como manos, verdes por arriba y de plata por debajo.', bosque: 'Copa del bosque: horquillas, corteza agrietada y racimos de hojas que se mueven rama a rama.', cand: 'Palma candelabro: huso blanco barrigudo que se parte en tres brazos, con frutos naranjas que caen y rebotan.', odre: 'Ceibón-odre: guarda agua en la barriga. Cuando llueve, bebe y engorda.',
  corcho: 'Corcho-colmena: tronco de corcho, hojas recias cortadas a tijera y conos que se encienden y dan calor.', guano: 'Guano-erizo: barba de fibra y abanicos plateados que se cierran y se abren.', bambu: 'Bambú-órgano: cada caña da su nota cuando el viento le pasa por la boca.', mari: 'Mariposa (<i>Hedychium coronarium</i>), la flor nacional de Cuba: hojas a dos filas y flor blanca que se cierra.', brom: 'Bromelia-cisterna: recoge la lluvia en el centro de la roseta.', flor: 'Florecitas: cada cabezuela en su tallo; de noche recogen los pétalos.', mara: 'Marabú: maraña espinosa con farolillos lila y amarillos. Al caer la noche pliega las hojas.',
  roca: 'Roca con musgo de hebras, liquen y helechos; al mojarse se oscurece y brilla.', roto: 'Árbol partido por la nave: tocón astillado, tronco en el suelo y copa mustia que suelta hojas.', quemado: 'Tocón quemado: carbón con brasas vivas en las grietas, ceniza y humo.', chapa: 'Chapa de la nave: doblada, con remaches, óxido y los cables arrancados que aún dan chispazos.', terron: 'Terrones de tierra roja con piedrecitas y raicillas; se desmoronan.', hormigas: 'Torre de hormigas: barro en capas, chimeneas y bibijaguas que suben hojas y bajan de vacío. De noche brilla por dentro.' };
const CORE = await import('./taller-core.js?v=' + ((document.getElementById('verv') || {}).textContent || ''));
const NUBE = await import('./nube.js?v=' + ((document.getElementById('verv') || {}).textContent || ''));
const g = window.__game, THREE = g.THREE, P = g.P, A = g.AL, cam = g.cam, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- el juego en modo taller: sin historia, sin ciervos, sin mundo ---------- */
/* el juego llama a tick desde el primer fotograma: hasta que el taller termina de cargar (lleva varias esperas) no se anima nada */
let LISTO = false;
const LAB = window.__lab = { paused: false, ts: 1, free: false, lidOpen: false,
  time(dt) { if (this.paused) { if (this.stepN > 0) { this.stepN--; return 1 / 60; } return 0; } return dt * this.ts; }, tick(dt, rdt) { if (LISTO) tick(dt, rdt); } };
document.body.classList.add('lab', 'taller');
for (const h of g.ANI.herds) for (const a of h.list) a.m.parent && a.m.parent.remove(a.m);
g.ANI.herds.length = 0; g.ANI.list.length = 0; g.ANI.home = []; g.ANI.cd = 1e9;
const KEEP = new Set();
for (const o of g.scene.children) { if (o === A.root || o.isLight || o.isCamera) continue; o.visible = false; }
g.OBJ.splice(0); g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; window.__labH = () => 0;
document.getElementById('start')?.classList.remove('on'); g.startClose && g.startClose();
const tut = document.getElementById('tut'); if (tut) tut.style.display = 'none';
P.x = P.tx = 0; P.y = P.ty = 0; P.path = null; P.act = null; P.freeze = 0; P.yaw = 0; cam.x = 0; cam.y = 0;
g.scene.background = new THREE.Color(0xdfe6dc);
/* suelo del estudio: disco claro con anillos suaves (para ver si el modelo pisa bien) */
{ const cv = document.createElement('canvas'); cv.width = cv.height = 512; const q = cv.getContext('2d'); const gr = q.createRadialGradient(256, 256, 20, 256, 256, 256); gr.addColorStop(0, '#f3f1ea'); gr.addColorStop(.8, '#e4e6dc'); gr.addColorStop(1, '#dfe6dc'); q.fillStyle = gr; q.fillRect(0, 0, 512, 512);
  q.strokeStyle = 'rgba(120,130,110,.18)'; q.lineWidth = 2; for (let r = 40; r < 256; r += 40) { q.beginPath(); q.arc(256, 256, r, 0, Math.PI * 2); q.stroke(); }
  q.beginPath(); q.moveTo(256, 30); q.lineTo(256, 482); q.moveTo(30, 256); q.lineTo(482, 256); q.stroke();
  const fl = new THREE.Mesh(new THREE.CircleGeometry(260, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), fog: false }));
  fl.receiveShadow = true; fl.position.y = -.05; g.scene.add(fl); KEEP.add(fl); }

/* ---------- cámara propia que gira alrededor del modelo ---------- */
const TC = new THREE.PerspectiveCamera(35, 1, .5, 4000);
const OR = { yaw: .5, pitch: .18, dist: 105, tx: 0, ty: 21, tz: 0, t: null, follow: true };
const R0r = g.renderer.render.bind(g.renderer);
g.renderer.render = (s, c) => { if (c === g.camera && LISTO) { TC.layers.mask = c.layers.mask; const r = R0r(s, TC); HOOK.post && HOOK.post(s, R0r); return r; } return R0r(s, c); };
function camTick(dt) {
  if (OR.t) { const k = Math.min(1, dt * 8); for (const q of ['tx', 'ty', 'tz', 'dist', 'pitch']) if (OR.t[q] != null) OR[q] += (OR.t[q] - OR[q]) * k;
    if (OR.t.yaw != null) { let d = OR.t.yaw - OR.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); OR.yaw += d * k; }
    if (['tx', 'ty', 'tz', 'dist', 'pitch'].every(q => OR.t[q] == null || Math.abs(OR.t[q] - OR[q]) < .05) && (OR.t.yaw == null || Math.abs(Math.atan2(Math.sin(OR.t.yaw - OR.yaw), Math.cos(OR.t.yaw - OR.yaw))) < .002)) OR.t = null; }
  if (OR.follow && ANIM.mode !== 'idle') { const k = Math.min(1, dt * 4), ay = (A.ry ?? 0); OR.tx += (P.x - OR.tx) * k; OR.tz += (P.y - OR.tz) * k; OR.ty += (ay + 18 - OR.ty) * k; }
  OR.dist = Math.max(GAL.obj ? 5 : 8, Math.min(GAL.obj ? 3000 : 600, OR.dist)); OR.pitch = Math.max(-1.2, Math.min(1.5, OR.pitch));
  const cp = Math.cos(OR.pitch); TC.position.set(OR.tx + OR.dist * cp * Math.sin(OR.yaw), OR.ty + OR.dist * Math.sin(OR.pitch), OR.tz + OR.dist * cp * Math.cos(OR.yaw));
  TC.lookAt(OR.tx, OR.ty, OR.tz); const r = cv.getBoundingClientRect(); TC.aspect = r.width / Math.max(1, r.height); TC.near = Math.max(.3, OR.dist / 300); TC.far = Math.max(4000, OR.dist * 8); TC.updateProjectionMatrix(); TC.updateMatrixWorld(); }
const frontYaw = () => A.root.rotation.y;
function view(k) { const y = frontYaw(), T = { front: [y, .12], left: [y + Math.PI / 2, .12], right: [y - Math.PI / 2, .12], back: [y + Math.PI, .15], top: [OR.yaw, 1.45], low: [OR.yaw, -.45] }[k]; OR.t = { ...(GAL.k && OR.t || {}), yaw: T[0], pitch: T[1] }; }
function frameSel() { const o = SEL.o || GAL.obj || A.root; const b = new THREE.Box3().setFromObject(o, true); if (b.isEmpty()) return; const c = b.getCenter(V()), s = b.getSize(V()).length();
  OR.t = { tx: c.x, ty: c.y, tz: c.z, dist: Math.max(10, s * (o === A.root ? 1.6 : o === GAL.obj ? 1.2 : 2.4)) }; }

/* ---------- piezas del modelo: lista estable y nombres ---------- */
const MODEL = 'alien';
/* ---------- piezas del valle (taller-valle.js): cada una suelta en el estudio, tal como está en el juego; se mira y se le dejan notas ---------- */
const VALLE = await import('./taller-valle.js?v=' + ((document.getElementById('verv') || {}).textContent || '')), GALL = VALLE.LISTA;
const GAL = { k: null, obj: null, name: '', V: null };
/* ---------- variantes (taller-variantes.js): otros calzados y mochilas para probar puestos; los de antes se quedan en la lista ---------- */
const VARM = await import('./taller-variantes.js?v=' + ((document.getElementById('verv') || {}).textContent || '')), VAR = VARM.crear({ THREE, g });
/* 🔵 esfera para esculpir desde cero (taller-esfera.js, nota de Jancel ej9kx9g3) */
/* 🐸 la rana (taller-rana.js) se maneja igual; ESF es el modelo suelto elegido */
const [BOLA, RANA] = (await Promise.all(['esfera', 'rana'].map(n => import(`./taller-${n}.js?v=` + ((document.getElementById('verv') || {}).textContent || ''))))).map(m => m.crear({ THREE, g, CORE, A, toast: s => toast(s), guardada: () => { clearTimeout(esfT); esfT = setTimeout(esfMandar, 3000); } }));
let ESF = BOLA;
/* dentro de un espacio lo esculpido también se guarda en él, uno por persona, junto a las referencias (claves esf:cuenta y esf:rana:cuenta) */
let esfT = 0; function esfMandar() { const c = NUBE.cuenta(); if (!ESP || !ESP.base || ESP.estado !== 'en vivo' || !c || !c.id) return; for (const M of [BOLA, RANA]) { const p = M.paquete(), k = M.prefijo + c.id; if (!p || ESP.esfH[k] === p.h) continue; ESP.esfH[k] = p.h; ESP.canal.enviar({ refs: { [k]: p } }); } if (ESF.on) stat('👥 Guardado en el espacio ✓'); }
const inGal = o => { for (let p = o; p; p = p.parent) if (p === GAL.obj) return true; return false; };
async function galMostrar(k) { GAL.k = k; GAL.name = VALLE.nombre(k); select(null); galSacar(); document.body.classList.add('tlgal');
  A.root.visible = false; setAnim('idle'); OR.follow = false; if (!['pick', 'nota'].includes(BR.tool)) { BR.tool = 'pick'; renderTools(); }
  for (const id of ['tlr', 'tlc']) $(id).classList.add('hide'); renderList(); renderPart(); syncBottom();
  if (!GAL.V) GAL.V = VALLE.valle({ THREE, g }); if (!GAL.V.listo(k)) toast(VALLE.PREP(k) || VALLE.BICHO(k) || VALLE.FLORA(k) ? '⏳ Cargando…' : '⏳ Cargando el valle…');
  try { await GAL.V.cargar(k); } catch (e) { console.warn('taller: valle', e); toast('⚠ No se pudo cargar el valle'); return; }
  if (GAL.k !== k) return; let o = null; try { o = GAL.V.copia(k); } catch (e) { console.warn('taller: pieza', k, e); }
  if (!o) { toast('⚠ Esa pieza no se encontró en el valle'); return; }
  galSacar(); GAL.obj = o; g.scene.add(o); const b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(V()), sz = b.getSize(V());
  OR.t = { tx: c.x, ty: c.y, tz: c.z, dist: Math.max(25, Math.max(sz.x, sz.y, sz.z) * 2.4), pitch: .2, yaw: OR.yaw + .6 }; renderPart(); syncBottom(); HOOK.galeria && HOOK.galeria(); toast(GAL.name); if (VIVO()) { GAL.lento = false; if (GAL.son === undefined) GAL.son = !(g.SND && g.SND().on === false); vivoVoz(GAL.son); vivoAnima('viva'); OR.t.yaw = frontYaw() + .6; } }
/* el alien al lado del personaje, a su tamaño real */
function galJunto() { const o = GAL.obj; if (!o) return; const on = !A.root.visible, vm = VIVO() && VIVO().marco; A.root.visible = on; const p = A.root.getWorldPosition(V());
  if (vm && VIVO().companera) { const c = COMPA() || (VIVO().compa = VIVO().companera({ g, setAnim: k => { ANIM.sitio = k === 'walk' || k === 'run'; ANIM.lab.x0 = null; ANIM.lab.giro = 0; setAnim(k); } })); OR.follow = false; c.pon(on); vivoAnima('viva'); if (on) OR.t.yaw = frontYaw() + .3; return; }   /* la compañera de viaje vive encima de él */
  if (vm) { const m = vm.junto; o.position.set(on ? p.x - m.x : 0, 0, on ? p.z - m.z : 0); if (on) { OR.t = { tx: p.x - m.x * .5, ty: m.ty, tz: p.z, dist: m.dist * Math.max(1, 1 / TC.aspect), pitch: .08, yaw: frontYaw() + .15 }; syncBottom(); } else vivoAnima(VIVO().cual()); return; }   /* cada animal trae su encuadre */
  if (VIVO()) { o.position.x = on ? p.x - 125 : 0; o.position.z = on ? p.z - 10 : 0; if (on) { OR.t = { tx: p.x - 85, ty: 95, tz: p.z, dist: 680 * Math.max(1, .8 / TC.aspect), pitch: .1, yaw: frontYaw() + .2 }; syncBottom(); } else vivoAnima(VIVO().cual()); return; }
  /* piezas quietas: el alien se pone pegado a lo que haya a su altura (el tronco, el casco de la nave…), no al borde de la copa */
  o.position.x = o.position.z = 0; o.updateMatrixWorld(true);
  if (on) { let x = -1e9; const v = V(); o.traverse(m => { if (!m.isMesh || !m.visible) return; const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld); if (v.y < 52 && Math.abs(v.z) < 18 && v.x > x) x = v.x; } });
    o.position.set(p.x - (x > -1e8 ? x : 6) - 20, o.position.y, p.z); o.updateMatrixWorld(true); }
  const b = new THREE.Box3().setFromObject(o, true); if (on) b.expandByObject(A.root, true); const c = b.getCenter(V()), s = b.getSize(V());
  OR.t = { tx: c.x, ty: c.y, tz: c.z, dist: Math.max(40, Math.max(s.y, Math.hypot(s.x, s.z * .3) / Math.min(1.15, TC.aspect)) * 2.1 + s.z * .4), pitch: .1, yaw: frontYaw() + .25 }; syncBottom(); }
function galSacar() { const o = GAL.obj; if (!o) return; if (COMPA()) { COMPA().quita(); LAB.paused = false; LAB.ts = 1; ANIM.sitio = false; } vivoVoz(false); g.scene.remove(o); if (o.userData.vivo && o.userData.vivo.limpia) o.userData.vivo.limpia(); else if (o.userData.vivo) o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.skeleton) m.skeleton.dispose(); } }); GAL.obj = null; }
/* personajes vivos: elegir animación, pausa y cámara lenta; cada una se encuadra entera */
const VIVO = () => GAL.obj && GAL.obj.userData.vivo, COMPA = () => VIVO() && VIVO().compa, JUNTAS = () => { const c = COMPA(); return c && c.activa() ? c : null; };
/* su voz: nace al primer toque (el navegador no deja sonar antes) y se apaga con 🔊 o al salir */
function vivoVoz(on) { const v = VIVO(); if (GAL.vz) { GAL.vz.calla(); GAL.vz = null; } if (!v) return; v.oye = null; if (!on || !v.voz) return;
  try { const S = g.SND ? g.SND() : {}, AC = window.AudioContext || window.webkitAudioContext, c = S.ctx || GAL.ctx || (GAL.ctx = new AC()); if (c.state !== 'running') c.resume(); const vz = GAL.vz = v.voz(c, c.destination); v.oye = (ev, d) => { if (v.compa) v.compa.oyeRana(ev); if (c.state !== 'running') return; vz.vel = GAL.lento ? .3 : 1; vz.suena(ev, d); }; } catch (e) { console.warn('taller: voz', e); } }
function vivoAnima(k) { if (GAL.vz && GAL.vz.despierta) GAL.vz.despierta(); const v = VIVO(); if (!v) return; GAL.pausa = false; { const c = JUNTAS(); if (c) { c.anima(k); const f = c.foco(k); OR.follow = false; OR.t = { tx: f.x, ty: f.y, tz: f.z, dist: f.d * Math.max(1, 1 / TC.aspect), pitch: k === 'zapato' ? .3 : .1, yaw: OR.yaw }; syncBottom(); return; } } v.anima(k); const ancho = ['vuela', 'planea', 'salta', 'guarda', 'saluda'].includes(k), aire = ['vuela', 'planea', 'salta'].includes(k), o = GAL.obj.position, mc = v.marco && ((v.marco.de || ['salta', 'paseo']).includes(k) && v.marco.ancho || v.marco); if (!A.root.visible) OR.t = mc ? { tx: o.x, ty: mc.ty, tz: o.z, dist: mc.dist * Math.max(1, .85 / TC.aspect), pitch: .1, yaw: OR.yaw } : { tx: o.x, ty: aire ? 165 : ancho ? 140 : 105, tz: o.z - 30, dist: (ancho ? 1120 : 660) * Math.max(1, .8 / TC.aspect), pitch: aire ? .05 : .14, yaw: OR.yaw }; syncBottom(); }
function vivoPaso(dt) { window.__silK = GAL.obj ? 0 : 1;   /* la silueta verde del juego (el alien visto a través de lo que lo tapa) teñía a la ranita y a todo lo que se pusiera delante de él */ const v = VIVO(); if (!v) return; { const c = JUNTAS(); if (c) { LAB.paused = !!GAL.pausa; LAB.ts = GAL.lento ? .3 : 1; c.paso(GAL.pausa ? 0 : dt * LAB.ts); return; } } v.atiende(A.root.visible ? A.root.getWorldPosition(V()).setY(60) : TC.position); v.paso(GAL.pausa ? 0 : dt * (GAL.lento ? .3 : 1)); }
function galQuitar() { if (!GAL.k) return; galSacar(); GAL.k = null; document.body.classList.remove('tlgal'); A.root.visible = true; OR.follow = true; renderList(); renderPart(); syncBottom(); HOOK.galeria && HOOK.galeria(); }
function elegirModelo(v) { $('tlm').value = v; const M = v === 'esfera' ? BOLA : v === 'rana' ? RANA : null; if (ESF !== M) esferaQuitar(); if (M) { galQuitar(); ESF = M; esferaMostrar(); } else if (v.startsWith('v:')) galMostrar(v.slice(2)); else { galQuitar(); setView(v); } }
function esferaMostrar() { if (VIEW.k !== 'full') setView('full'); select(null); setAnim('idle'); const c = ESF.encender(); $('tlesfn').textContent = ESF.nombre; $('tlesf').querySelector('[data-e=otra]').textContent = ESF === RANA ? '🔄 Como al principio' : '🔄 Esfera nueva'; document.body.classList.add('tlesf'); $('tlesf').classList.remove('hide'); syncTop();
  if (['pick', 'shape', 'erase'].includes(BR.tool)) { BR.tool = 'up'; } renderTools(); OR.follow = false; OR.t = { tx: c.x, ty: c.y + ESF.R * .3, tz: c.z, dist: ESF.R * 7, pitch: .15, yaw: OR.yaw };
  renderList(); renderPart(); syncBottom(); toast(ESF.nombre + ': esculpe con 🫧 Inflar, 🔨 Hundir, ✋ Mover, 🪝 Estirar y ↔️ Cambiar tamaño'); }
function esferaQuitar() { if (!ESF.on) return; ESF.apagar(); document.body.classList.remove('tlesf'); $('tlesf').classList.add('hide'); syncTop(); renderTools(); OR.follow = true; renderList(); renderPart(); syncBottom(); }
let L = CORE.objList(A.root);
const NAME = new Map();
function nameParts() { const set = (o, n) => o && NAME.set(o, n), sideX = o => { const b = new THREE.Box3().setFromObject(o, true); if (b.isEmpty()) return 0; const c = b.getCenter(V()); A.root.updateMatrixWorld(true); A.root.worldToLocal(c); return c.x; },
    LR = o => { const x = sideX(o); return x > .5 ? ' izq.' : x < -.5 ? ' der.' : ''; };
  set(A.U, 'Parte de arriba'); set(A.UB, 'Cuerpo entero'); set(A.body, 'Cuerpo y cabeza (piel)'); set(A.headO, 'Cuello (giro)'); set(A.head, 'Cabeza');
  set(A.knob, 'Bolita de la antena'); set(L.find(o => o.geometry === A.ant), 'Antena'); set(A.pack, 'Mochila'); set(A.lid, 'Tapa');
  for (const E of A.eyes || []) { const s = E.s > 0 ? 'izq.' : 'der.'; set(E.open, `Ojo ${s}`); set(E.closed, `Ojo ${s} cerrado`);
    ['aro negro', 'iris', 'pupila', 'línea del párpado (arriba)', 'línea del párpado (abajo)'].forEach((n, i) => set(E.open.children[i], `Ojo ${s} · ${n}`));
    ['párpado', 'raya'].forEach((n, i) => set(E.closed.children[i], `Ojo ${s} cerrado · ${n}`)); }
  for (const o of A.head.children) if (o.isMesh && !NAME.has(o) && o.material.color && o.material.color.getHex() === g.C.blue) set(o, 'Raya azul de la cabeza');
  { const ch = A.pack.children; set(ch[0], 'Bolsa de la mochila'); const m = ch.find(o => o.isMesh && o !== ch[0]); if (m) { set(m, 'Boca de la mochila'); set(m.children.find(o => !CORE.isHull(o)), 'Fondo de la boca'); } }
  { const ch = A.lid.children.filter(o => !CORE.isHull(o)); ['Tapa (lámina)', 'Cremallera de la tapa', 'Tirador de la tapa'].forEach((n, i) => set(ch[i], n)); }
  /* mochila nueva (v205): bolsillos, cremallera, asa, base y hebillas; el lado se mide en la propia mochila (en reposo va algo ladeada) */
  { const LRp = o => { const b = new THREE.Box3().setFromObject(o, true); if (b.isEmpty()) return ''; const c = b.getCenter(V()); A.pack.updateMatrixWorld(true); A.pack.worldToLocal(c); return c.x > .5 ? ' izq.' : c.x < -.5 ? ' der.' : ''; },
      yP = o => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.getCenter(V()); }, hx = o => o.material && o.material.color ? o.material.color.getHex() : -1;
    if (A.bagIt) { set(A.bagIt, 'Cosas dentro de la mochila'); const it = A.bagIt.children.filter(o => o.isMesh && !CORE.isHull(o)); set(it[0], 'Cosa azul (dentro)'); set(it[1], 'Cosa naranja (dentro)'); }
    for (const o of A.pack.children) { if (!o.isMesh || NAME.has(o) || o === A.mouth) continue; const c = hx(o), q = yP(o), s = LRp(o);
      if (c === 0xa8403b) set(o, o.geometry.type === 'BufferGeometry' ? 'Asa de arriba' : 'Remate del asa' + s);
      else if (c === g.C.redD) set(o, 'Base reforzada');
      else if (c === g.C.red) set(o, Math.abs(q.x) > 5 ? 'Bolsillo lateral' + s : 'Bolsillo de delante');
      else if (c === 0x8e302b) set(o, 'Cremallera del bolsillo');
      else if (c === 0x5a1c19) set(o, 'Boca del bolsillo lateral' + s);
      else if (c === 0x3b3f46) set(o, q.y > 38 ? 'Tirador del bolsillo' : 'Hebilla de abajo' + s); } }
  for (const o of A.UB.children) if (o.isMesh && A.strapG && A.strapG.includes(o.geometry)) set(o, 'Hebilla del pecho' + LR(o));
  for (const o of A.UB.children) if (o.isMesh && o.material.color && o.material.color.getHex() === g.C.red) set(o, 'Correa' + LR(o));
  for (const o of L) { if (o.isMesh && A.arms.includes(o.geometry)) set(o, 'Brazo' + LR(o)); if (o.isMesh && A.legs.includes(o.geometry)) set(o, 'Pierna' + LR(o)); }
  const SH = ['Lona', 'Puntera', 'Suela', 'Goma de la suela', 'Raya de la puntera', 'Costuras', 'Lengüeta', 'Ribete'];
  for (const o of A.root.children) if (!o.isMesh && o !== A.U && o.children.length >= 6) { const s = LR(o); set(o, 'Zapatilla' + s); o.children.filter(c => !CORE.isHull(c)).forEach((c, i) => set(c, `Zapatilla${s} · ${(SH[i] || 'pieza ' + (i + 1)).toLowerCase()}`)); }
  L.forEach((o, i) => { if (!NAME.has(o)) NAME.set(o, (o.isMesh ? 'Pieza ' : 'Grupo ') + i); }); }
nameParts();
const nm = o => !o || !o.userData ? '—' : GAL.obj && inGal(o) ? GAL.name : o.userData.nombre ? o.userData.nombre : CORE.isAdd(o) ? `Forma ${o.userData.tlAdd.id} · ${CORE.SHAPES[o.userData.tlAdd.t].toLowerCase()}` : (o.userData.tlVar && VAR.nombre(o)) || NAME.get(o) || '—';
/* todas las piezas: las del modelo y las formas nuevas */
const ALL = () => ESF.on ? ESF.list() : L.concat(CORE.addList(A.root));
const shown = o => GAL.obj && inGal(o) ? true : visibleChain(o) && o.layers.isEnabled(g.L_ALIEN);
/* pareja del otro lado (para la simetría con "solo esta pieza") */
const twin = o => { if (o.userData.par) return o.userData.par; if (CORE.isAdd(o)) return null; for (const F of [A.arms, A.legs]) { const i = F.indexOf(o.geometry); if (i >= 0) return L.find(x => x.isMesh && x.geometry === F[1 - i]) || null; } const n = nm(o); const t = n.includes('izq.') ? n.replace('izq.', 'der.') : n.includes('der.') ? n.replace('der.', 'izq.') : null; return t ? L.find(x => nm(x) === t) || null : null; };
const depth = o => { let d = 0; for (let p = o.parent; p && p !== A.root; p = p.parent) d++; return d; };
const visibleChain = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

/* ---------- guardar ---------- */
const store = () => { try { return JSON.parse(localStorage.getItem(CORE.KEY) || 'null') || { v: 1, on: true, m: {} }; } catch (e) { return { v: 1, on: true, m: {} }; } };
let DATA = store(); DATA.m = DATA.m || {}; if (DATA.on == null) DATA.on = true;
const HOOK = {}; /* lo engancha taller-plus.js (referencias y notas) */
/* 🔄 Actualizar: pantalla de carga, espera a que se termine de guardar, pide la última versión y recarga el taller sin pasar por el menú */
function actualizar() { if ($('tlcarga')) return; const ov = document.createElement('div'); ov.id = 'tlcarga';
  ov.innerHTML = '<div><span class="al">👽</span><b>Actualizando el taller…</b><i><s></s></i><small>Guardando lo tuyo y trayendo lo último</small></div>'; document.body.appendChild(ov);
  const sw = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}) : null;
  Promise.all([new Promise(r => setTimeout(r, saveT ? 1100 : 600)), Promise.race([sw, new Promise(r => setTimeout(r, 2500))])]).then(() => location.reload()); }
let saveT = 0, ESP = null; /* ESP: espacio compartido abierto (lo hecho va al espacio, en vivo, y no a tu taller) */
function save() { if (ESF.on) { ESF.despues(); stat('Guardado en este aparato ✓'); return; } clearTimeout(saveT); if (ESP) { stat('👥 Enviando…'); saveT = setTimeout(() => { saveT = 0; espEnviar(); }, 500); return; }
  stat('Guardando…'); saveT = setTimeout(() => { DATA.v = 1; DATA.m[MODEL] = CORE.serialize(L, A.root); try { localStorage.setItem(CORE.KEY, JSON.stringify(DATA)); stat('Guardado ✓'); } catch (e) { stat('⚠ No se pudo guardar (sin espacio)'); } subirMio(); }, 350); }
CORE.installHooks();
A.root.updateMatrixWorld(true); const nFollow = CORE.autoFollow(L);
const loaded = CORE.load(L, DATA.m[MODEL], A.root);

/* ---------- deshacer ---------- */
const UNDO = [], REDO = [];
const snap = () => JSON.stringify(CORE.serialize(L, A.root));
function pushUndo() { if (ESF.on) { ESF.antes(); return syncTop(); } UNDO.push(snap()); if (UNDO.length > 50) UNDO.shift(); REDO.length = 0; syncTop(); }
function clearAll() { for (const m of CORE.addList(A.root).reverse()) if (m.parent && !CORE.isAdd(m.parent)) CORE.removeShape(m); for (const o of L) if (o.userData.tlE) { CORE.applyE(o, {}); delete o.userData.tlE; }
  for (const [G] of CORE.geoMeshes(L)) { const S = G.userData.tls; CORE.clearSculpt(G); const pc = G.attributes.pc; if (pc) { pc.array.fill(0); pc.needsUpdate = true; } } }
function restore(str) { clearAll(); CORE.load(L, JSON.parse(str), A.root); if (SEL.o && !SEL.o.parent) select(null); applyView(); if (WIRE.on) wire(true); renderPart(); renderList(); save(); }
function undo() { if (ESF.on) { ESF.deshacer(); return syncTop(); } if (!UNDO.length) return toast('Nada que deshacer'); REDO.push(snap()); restore(UNDO.pop()); toast('Deshecho'); syncTop(); }
function redo() { if (ESF.on) { ESF.rehacer(); return syncTop(); } if (!REDO.length) return toast('Nada que rehacer'); UNDO.push(snap()); restore(REDO.pop()); toast('Rehecho'); syncTop(); }

/* ---------- selección (con un brillo naranja que respira) ---------- */
const SEL = { o: null, ov: [] };
const OVM = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: false });
function select(o) { for (const m of SEL.ov) m.parent && m.parent.remove(m); SEL.ov = []; SEL.o = o || null;
  if (o) o.traverse(m => { if (!m.isMesh || CORE.isHull(m) || m.userData.tlOv) return; const ov = new THREE.Mesh(m.geometry, OVM); ov.userData.tlOv = 1; ov.layers.mask = m.layers.mask; ov.renderOrder = 20; ov.frustumCulled = false; ov.raycast = () => {}; m.add(ov); SEL.ov.push(ov); });
  renderPart(); renderList(); }
/* malla de alambre para ver los vértices (dónde se puede esculpir con detalle) */
const WIRE = { on: false, ms: [] }, WM = new THREE.MeshBasicMaterial({ color: 0x24302a, wireframe: true, transparent: true, opacity: .35, depthWrite: false, fog: false });
function wire(on) { WIRE.on = on; for (const m of WIRE.ms) m.parent && m.parent.remove(m); WIRE.ms = [];
  if (on) for (const o of [...ALL(), ...VAR.mallas()]) if (o.isMesh) { const w = new THREE.Mesh(o.geometry, WM); w.userData.tlOv = 1; w.layers.mask = o.layers.mask; w.renderOrder = 21; w.frustumCulled = false; w.raycast = () => {}; o.add(w); WIRE.ms.push(w); } }
let hullsOn = true;
function hullsAll(on) { hullsOn = on; VAR.contornos(on); for (const o of ALL()) if (o.isMesh) { const E = o.userData.tlE || {}; CORE.setHull(o, on ? E.h : false); } }

/* ---------- pinceles ---------- */
const BR = Object.assign({ tool: 'pick', r: 3, str: .5, sym: true, only: true, col: '#3d7fc0', st: 'bola', scol: '#e05a50' }, (() => { try { return JSON.parse(localStorage.getItem('polvo-taller-ui') || '{}'); } catch (e) { return {}; } })());
const saveUI = () => { try { localStorage.setItem('polvo-taller-ui', JSON.stringify(BR)); } catch (e) {} };
const TOOLS = [['pick', '👆', 'Elegir'], ['up', '🫧', 'Inflar'], ['down', '🔨', 'Hundir'], ['move', '✋', 'Mover'], ['pull', '🪝', 'Estirar'], ['size', '↔️', 'Cambiar tamaño'], ['smooth', '〰️', 'Suavizar'], ['flat', '🧽', 'Borrar relieve'], ['paint', '🖌️', 'Pintar'], ['unpaint', '🩹', 'Borrar pintura'], ['shape', '➕', 'Formas'], ['erase', '❌', 'Borrar formas'], ['nota', '📝', 'Nota para Claude']];
const RC = new THREE.Raycaster(); RC.layers.enableAll();
const cv = g.renderer.domElement, NDC = new THREE.Vector2();
function pick(cx, cy, only) { const r = cv.getBoundingClientRect(); NDC.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); RC.setFromCamera(NDC, TC);
  if (GAL.obj) { const h = RC.intersectObject(GAL.obj, true)[0]; return h ? Object.assign(h, { object: GAL.obj }) : null; }
  /* también las piezas de los diseños puestos (mochilas y zapatos de ✨ Diseños), que no están en la lista del modelo */
  const ms = only || ALL().concat(VAR.mallas()).filter(o => o.isMesh && shown(o)); const h = RC.intersectObjects(ms, false); return h[0] || null; }
/* las piezas pegadas encima (ojos, raya, tapa, costuras) no se esculpen sueltas: el pincel trabaja la pieza de debajo y ellas la siguen */
const baseOf = o => { if (o && o.geometry && o.geometry.userData.tlPiel) return A.body; const F = o && o.geometry && o.geometry.userData.tls && o.geometry.userData.tls.fw; return F ? L.find(b => b.isMesh && b.geometry === F.src && visibleChain(b)) || o : o; };
const sculptTool = () => ['up', 'down', 'smooth', 'flat', 'move', 'pull', 'size'].includes(BR.tool);
/* herramientas que agarran la forma y la arrastran, en vez de ir pasando por encima */
const dragTool = () => ['move', 'pull', 'size'].includes(BR.tool);
const strokeTargets = o => { const b = sculptTool() ? baseOf(o) : o, t = twin(b); return [b, t && shown(t) ? t : null].filter(Boolean); };
const ADJ = new WeakMap();
function adj(G) { let a = ADJ.get(G); if (a) return a; const n = G.attributes.position.count, S = Array.from({ length: n }, () => new Set()), ix = G.index ? G.index.array : null, m = ix ? ix.length : n;
  for (let i = 0; i < m; i += 3) { const t = ix ? [ix[i], ix[i + 1], ix[i + 2]] : [i, i + 1, i + 2]; for (let k = 0; k < 3; k++) { S[t[k]].add(t[(k + 1) % 3]); S[t[k]].add(t[(k + 2) % 3]); } }
  /* vértices repetidos en la costura (mismo sitio): se suavizan juntos y no se abre una grieta */
  const P0 = G.attributes.position, key = i => `${P0.getX(i).toFixed(3)},${P0.getY(i).toFixed(3)},${P0.getZ(i).toFixed(3)}`, H = new Map();
  for (let i = 0; i < n; i++) { const k = key(i); const j = H.get(k); if (j == null) H.set(k, i); else { for (const q of S[i]) S[j].add(q); S[i] = S[j]; } }
  a = S.map(s => Int32Array.from(s)); ADJ.set(G, a); return a; }
const _l = V(), _p = V();
/* en la esfera se elige (nota de Jancel 5ephkjyj): trabajar la superficie, con el tamaño del pincel, o cambiar la forma entera,
   donde las mismas herramientas abarcan toda la pieza y el lado contrario hace de ancla */
const entera = () => ESF.on && BR.forma && sculptTool();
const radio = m => { if (!entera()) return BR.r; const G = m.geometry; G.computeBoundingSphere(); return G.boundingSphere.radius * 2 * (.5 + BR.r / 14); };
/* eje de la simetría: en la cabeza (y lo que cuelga de ella) manda el de la cabeza, que gira y se inclina sola; en lo demás, el del cuerpo */
function ejeDe(hit) { for (let p = hit.object; p; p = p.parent) if (p === A.head) return A.head; return baseOf(hit.object) === A.body && A.head.worldToLocal(hit.point.clone()).y > 59 ? A.head : A.root; }
function brushApply(hit, dt) {
  const R = radio(hit.object), pts = [hit.point.clone()];
  if (BR.sym) { const eje = ejeDe(hit), q = eje.worldToLocal(hit.point.clone()); if (Math.abs(q.x) > Math.min(R, 6) * .15 / .41) { q.x = -q.x; pts.push(eje.localToWorld(q)); } }
  let targets = BR.only ? (stroke && stroke.tg) || strokeTargets(hit.object) : ALL().filter(o => o.isMesh && shown(o) && !(sculptTool() && baseOf(o) !== o));
  const seen = new Set(), GM = CORE.geoMeshes(L), paint = BR.tool === 'paint' || BR.tool === 'unpaint', pcol = new THREE.Color(BR.col);
  for (const m of targets) { const G = m.geometry; if (seen.has(G)) continue; seen.add(G);
    m.updateMatrixWorld(true); const sc = m.matrixWorld.getMaxScaleOnAxis() || 1, Rl = R / sc, inv = m.matrixWorld.clone().invert(), lp = pts.map(p => p.clone().applyMatrix4(inv));
    if (!G.boundingSphere) G.computeBoundingSphere(); if (!lp.some(p => p.distanceTo(G.boundingSphere.center) < G.boundingSphere.radius + Rl)) continue;
    const pa = G.attributes.position, n = pa.count, W = new Float32Array(n); let any = false;
    for (let i = 0; i < n; i++) { _l.fromBufferAttribute(pa, i); let w = 0; for (const p of lp) { const d = _l.distanceTo(p) / Rl; if (d < 1) { const f = (1 - d * d) ** 2; if (f > w) w = f; } } if (w > 0) { W[i] = w; any = true; } }
    if (!any) continue;
    if (paint) { const a = CORE.ensurePc(G, GM.get(G)?.meshes || [m]), c = a.array, k = Math.min(1, BR.str * dt * 9);
      for (let i = 0; i < n; i++) { const w = W[i]; if (!w) continue; const o = i * 4, f = Math.min(1, w * 1.6) * k;
        if (BR.tool === 'paint') { if (c[o + 3] < .01) { c[o] = pcol.r; c[o + 1] = pcol.g; c[o + 2] = pcol.b; } else { c[o] += (pcol.r - c[o]) * f; c[o + 1] += (pcol.g - c[o + 1]) * f; c[o + 2] += (pcol.b - c[o + 2]) * f; } c[o + 3] = Math.min(1, c[o + 3] + f); }
        else c[o + 3] = Math.max(0, c[o + 3] - f); }
      a.needsUpdate = true; continue; }
    const sd = CORE.ensureSd(G), td = G.userData.tls.td, amt = BR.str * Math.min(R, 14) * 1.1 * dt / sc;
    if (BR.tool === 'up' || BR.tool === 'down') { const s = BR.tool === 'up' ? 1 : -1; for (let i = 0; i < n; i++) if (W[i]) sd[i] = Math.max(-Rl * 1.5, Math.min(Rl * 1.5, sd[i] + s * W[i] * amt)); }
    else if (BR.tool === 'flat') { const k = Math.min(1, BR.str * dt * 6); for (let i = 0; i < n; i++) if (W[i]) { const q = 1 - W[i] * k; sd[i] *= q; if (td) { td[i * 2] *= q; td[i * 2 + 1] *= q; } } }
    else if (BR.tool === 'smooth') { const A2 = adj(G), cp = sd.slice(), k = Math.min(1, BR.str * dt * 10);
      /* suaviza el relieve y además la forma: los vértices se acercan a la media de sus vecinos (quita bultitos y escalones) */
      const N = G.attributes.normal, S = G.userData.tls;
      for (let i = 0; i < n; i++) { if (!W[i]) continue; const nb = A2[i]; if (!nb.length) continue; let s = 0; _p.set(0, 0, 0); for (const j of nb) { s += cp[j]; _p.x += pa.getX(j); _p.y += pa.getY(j); _p.z += pa.getZ(j); } s /= nb.length; _p.multiplyScalar(1 / nb.length); const ax = _p.x, ay = _p.y, az = _p.z;
        _l.fromBufferAttribute(pa, i); const toAvg = _p.sub(_l).dot(_l.set(N.getX(i), N.getY(i), N.getZ(i)));
        if (td && Math.abs(td[i * 2]) + Math.abs(td[i * 2 + 1]) > .02) { /* también lo movido de lado: se reparte hacia la media de los vecinos, medida en los ejes de este punto */
          const f = CORE.ejes(G, i), dx = ax - pa.getX(i), dy = ay - pa.getY(i), dz = az - pa.getZ(i); td[i * 2] += (f[0] * dx + f[1] * dy + f[2] * dz) * .5 * W[i] * k; td[i * 2 + 1] += (f[3] * dx + f[4] * dy + f[5] * dz) * .5 * W[i] * k; }
        sd[i] += ((s - sd[i]) + toAvg * .5) * W[i] * k; } }
    CORE.markDirty(G); }
}
/* ✋ Mover, 🪝 Estirar y ↔️ Cambiar tamaño (nota de Jancel 5wre6tg6): se agarra la forma y se arrastra.
   Mover lleva la zona entera con el dedo; Estirar tira de ella poco a poco y saca puntas largas (cuernos, orejas, dedos);
   Cambiar tamaño agranda la zona al arrastrar hacia arriba o a la derecha y la encoge hacia abajo o a la izquierda */
function dragPoint(x, y) { const r = cv.getBoundingClientRect(); NDC.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); RC.setFromCamera(NDC, TC); return RC.ray.intersectPlane(stroke.pl, V()); }
const espejo = p => { const q = stroke.mk.worldToLocal(p.clone()); q.x = -q.x; return stroke.mk.localToWorld(q); };
const campo = d => d < 1 ? (1 - d * d) ** 2 : 0;
function dragStart(hit) { const n = TC.getWorldDirection(V()); stroke.pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, hit.point); stroke.p0 = hit.point.clone(); stroke.pc = hit.point.clone(); stroke.x0 = stroke.x; stroke.y0 = stroke.y;
  /* cerca de la mitad del alien se trabaja centrado; lejos, con su reflejo al otro lado */
  const R = stroke.R = radio(hit.object), lx = (stroke.mk = ejeDe(hit)).worldToLocal(hit.point.clone()).x; stroke.eje = BR.sym && Math.abs(lx) <= Math.min(R, 6) * .15 / .41; stroke.dos = BR.sym && !stroke.eje;
  const targets = BR.only ? strokeTargets(hit.object) : ALL().filter(o => o.isMesh && shown(o) && baseOf(o) === o), seen = new Set(); stroke.dg = [];
  for (const m of targets) { const G = m.geometry; if (seen.has(G)) continue; seen.add(G); CORE.ensureTd(G); CORE.markDirty(G); stroke.dg.push({ m, G }); } CORE.post();
  for (const D of stroke.dg) { const S = D.G.userData.tls, pa = D.G.attributes.position, n = pa.count; D.inv = D.m.matrixWorld.clone().invert(); D.sd = S.sd.slice(); D.td = S.td.slice(); D.P = Float32Array.from(pa.array); if (BR.tool === 'pull') { D.ac = new Float32Array(n * 3); continue; }
    const at = c => { const w = new Float32Array(n); if (!c) return w; for (let i = 0; i < n; i++) { _l.fromBufferAttribute(pa, i).applyMatrix4(D.m.matrixWorld); w[i] = campo(_l.distanceTo(c) / R); } return w; };
    if (BR.tool === 'size' && entera()) { D.a = new Float32Array(n).fill(1); D.b = new Float32Array(n); continue; }
    D.a = at(hit.point); D.b = at(stroke.dos ? espejo(hit.point) : null); }
  /* el centro del cambio de tamaño queda por debajo de la piel: así crece el bulto entero y no solo se abre la superficie */
  if (BR.tool === 'size' && entera()) { hit.object.geometry.computeBoundingBox(); stroke.c1 = hit.object.localToWorld(hit.object.geometry.boundingBox.getCenter(V())); const q = stroke.mk.worldToLocal(stroke.c1.clone()); if (BR.sym) { q.x = 0; stroke.c1 = stroke.mk.localToWorld(q); } }
  else if (BR.tool === 'size') { const nn = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : n.clone().negate(); stroke.c1 = hit.point.clone().addScaledVector(nn, -R * .55);
    if (stroke.eje) { const q = stroke.mk.worldToLocal(stroke.c1.clone()); q.x = 0; stroke.c1 = stroke.mk.localToWorld(q); } stroke.c2 = stroke.dos ? espejo(stroke.c1) : null; } }
/* una dirección del mundo pasada a la pieza, y su reflejo al otro lado del alien (f = -1) o pegada al centro (f = 0) */
const enPieza = (d, inv) => { const e = inv.elements; return [e[0] * d.x + e[4] * d.y + e[8] * d.z, e[1] * d.x + e[5] * d.y + e[9] * d.z, e[2] * d.x + e[6] * d.y + e[10] * d.z]; };
function ladoX(d, f) { const q = stroke.mk.getWorldQuaternion(new THREE.Quaternion()), v = d.clone().applyQuaternion(q.clone().invert()); v.x *= f; return v.applyQuaternion(q); }
function dragStep() { const S = stroke, R = S.R, fz = .4 + BR.str * 1.2;
  if (BR.tool === 'size') { const s = Math.max(.15, Math.min(entera() ? 2.5 : 4, Math.exp(((S.x - S.x0) - (S.y - S.y0)) * .006 * fz))) - 1; if (s === S.ls) return; S.ls = s;
    for (const D of S.dg) { const c1 = S.c1.clone().applyMatrix4(D.inv), c2 = S.c2 && S.c2.clone().applyMatrix4(D.inv), P = D.P;
      for (let i = 0; i < D.a.length; i++) { const a = D.a[i], b = D.b[i]; if (!a && !b) continue; const k = i * 3, wa = a * Math.max(a, b) / (a + b) * s, wb = b * Math.max(a, b) / (a + b) * s;
        const mv = q => (P[k + q] - c1.getComponent(q)) * wa + (c2 ? (P[k + q] - c2.getComponent(q)) * wb : 0); CORE.pushVert(D.G, i, mv(0), mv(1), mv(2), D.sd, D.td); }
      CORE.markDirty(D.G); } return; }
  const p = dragPoint(S.x, S.y); if (!p) return;
  if (BR.tool === 'move') { let d = p.sub(S.p0); if (S.eje) d = ladoX(d, 0); if (S.ld && S.ld.distanceTo(d) < 1e-4) return; S.ld = d; S.pc.copy(S.p0).add(d); const d2 = S.dos ? ladoX(d, -1) : null;
    for (const D of S.dg) { const v = enPieza(d, D.inv), u = d2 ? enPieza(d2, D.inv) : [0, 0, 0];
      for (let i = 0; i < D.a.length; i++) { let a = D.a[i], b = D.b[i]; if (!a && !b) continue; const k = Math.max(a, b) / (a + b); a *= k; b *= k; CORE.pushVert(D.G, i, v[0] * a + u[0] * b, v[1] * a + u[1] * b, v[2] * a + u[2] * b, D.sd, D.td); }
      CORE.markDirty(D.G); } return; }
  /* estirar: lo que se agarra va cambiando con la punta, en pasos cortos */
  let d = p.sub(S.pc); if (S.eje) d = ladoX(d, 0); const L0 = d.length(); if (L0 < 1e-3) return; const N = Math.min(24, Math.ceil(L0 / (R * .15))), st = d.multiplyScalar(1 / N), st2 = S.dos ? ladoX(st, -1) : null;
  for (let q = 0; q < N; q++) { const c2 = S.dos ? espejo(S.pc) : null;
    for (const D of S.dg) { const sc = D.m.matrixWorld.getMaxScaleOnAxis() || 1, a1 = S.pc.clone().applyMatrix4(D.inv), a2 = c2 && c2.clone().applyMatrix4(D.inv), v = enPieza(st, D.inv), u = st2 && enPieza(st2, D.inv), P = D.P, Rl = R / sc;
      for (let k = 0; k < P.length; k += 3) { let a = campo(Math.hypot(P[k] - a1.x, P[k + 1] - a1.y, P[k + 2] - a1.z) / Rl), b = a2 ? campo(Math.hypot(P[k] - a2.x, P[k + 1] - a2.y, P[k + 2] - a2.z) / Rl) : 0; if (!a && !b) continue; const w = Math.max(a, b) / (a + b); a *= w; b *= w;
        for (let z = 0; z < 3; z++) { const mv = v[z] * a + (u ? u[z] * b : 0); P[k + z] += mv; D.ac[k + z] += mv; } } }
    S.pc.add(st); }
  for (const D of S.dg) { const c = D.ac; for (let k = 0; k < c.length; k += 3) if (c[k] || c[k + 1] || c[k + 2]) CORE.pushVert(D.G, k / 3, c[k], c[k + 1], c[k + 2], D.sd, D.td); CORE.markDirty(D.G); } }
/* aro que muestra el tamaño del pincel donde apunta */
const RING = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide, fog: false }));
RING.renderOrder = 50; RING.visible = false; g.scene.add(RING); KEEP.add(RING);

/* eje de simetría a la vista mientras se usa un pincel con «Simetría» puesta: un plano suave que parte el modelo por la mitad, con su borde y su línea del centro */
const EJE = new THREE.Group(); { const pl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x39a0ff, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false, fog: false })); pl.renderOrder = 40;
  const ln = (p, o) => { const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: 0x1f7fe0, transparent: true, opacity: o, depthWrite: false, fog: false })); l.renderOrder = 41; return l; };
  EJE.add(pl, ln([0, -1, -1, 0, 1, -1, 0, 1, -1, 0, 1, 1, 0, 1, 1, 0, -1, 1, 0, -1, 1, 0, -1, -1], .8), EJE.userData.c = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2, 8), new THREE.MeshBasicMaterial({ color: 0x1f7fe0, transparent: true, opacity: .6, depthTest: false, depthWrite: false, fog: false }))); EJE.userData.c.renderOrder = 42; EJE.visible = false; EJE.traverse(o => { o.frustumCulled = false; o.raycast = () => {}; }); g.scene.add(EJE); KEEP.add(EJE); }
let ejeM = null;
function ejePaso(h) { const v = BR.sym && !GAL.obj && !(ESF.on && A.root.visible) && (isBrush() || BR.tool === 'shape'); EJE.visible = v; if (!v) return;
  ejeM = ESF.on ? null : stroke ? stroke.mk || ejeM : h ? ejeDe(h) : ejeM; const F = ejeM || A.root; F.getWorldQuaternion(EJE.quaternion);
  if (ESF.on) { const m = ALL().find(o => o.userData.tlEsfera) || ALL()[0]; if (!m) return; const b = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); m.localToWorld(EJE.position.copy(b.center)); const q = A.root.worldToLocal(EJE.position); q.x = 0; A.root.localToWorld(q); EJE.scale.setScalar(b.radius * 1.2); }
  else if (F === A.head) { A.head.localToWorld(EJE.position.set(0, 79, 1)); EJE.scale.set(1, 12, 12); }
  else { A.root.getWorldPosition(EJE.position); EJE.position.y += 25; EJE.scale.set(1, 27, 14); }
  /* la línea del centro mide lo mismo en pantalla de cerca que de lejos: de frente es lo único que se ve del plano */
  const w = OR.dist * .0016, c = EJE.userData.c; c.scale.set(w / EJE.scale.x, 1, w / EJE.scale.z); }

/* ---------- animación del modelo ---------- */
const ANIM = { mode: 'idle' };
/* 🧍 Quieto se queda de pie (antes, a los 26 s se sentaba solo); 🪑 Sentarse es su propio botón (nota de Jancel) */
function setAnim(k) { ANIM.mode = k; P.sneak = k === 'sneak'; P.run = k === 'run'; if (k === 'sit') P.sit = 1; else if (P.sit) { P.sit = 0; P.sleep = 0; P.nodT = 0; } if (k === 'idle' || k === 'sit') { P.tx = P.x; P.ty = P.y; P.path = null; } LAB.paused = false; syncBottom(); }
function animTick() { if (ANIM.mode === 'idle' || ANIM.mode === 'sit') { P.run = false; P.tx = P.x; P.ty = P.y; P.path = null; if (ANIM.mode === 'sit') P.sit = 1; else { P.idle = Math.min(P.idle || 0, 20); if (P.sit) { P.sit = 0; P.sleep = 0; P.nodT = 0; } } return; }
  P.run = ANIM.mode === 'run'; if (P.run) { P.stam = 1; P.exh = 0; }
  if (ANIM.sitio) { cinta(); return; }
  const a = Math.atan2(P.y, P.x), R = P.run ? 130 : 80, ah = P.run ? 1.5 : .85; P.path = null; P.tx = Math.cos(a + ah) * R; P.ty = Math.sin(a + ah) * R; if (P.pullForce) { const ux = P.tx - P.x, uy = P.ty - P.y; P.pullYaw = Math.atan2(ux, -uy); } }
/* ---------- 🎬 laboratorio de animación: cada animación por separado, en el sitio, a cámara lenta y fotograma a fotograma (Conciencia, 2026-12-18) ----------
   «en el sitio»: anda en línea recta hacia donde mira, pero el suelo corre por debajo como una cinta: cada fotograma se le devuelve a su sitio
   y los pies apoyados (que guardan su punto en el mundo para no patinar) se mueven lo mismo, así el paso es el real y no se desplaza */
function cinta() { const L = ANIM.lab; if (L.x0 == null) { L.x0 = P.x; L.y0 = P.y; L.yaw = P.yaw; }
  /* en curva: la dirección gira (giro, rad/s) pero sigue en el sitio, para estudiar cómo se inclina */ if (L.giro) L.yaw += L.giro * (L.dt || 0);
  const fx = -Math.sin(L.yaw), fz = Math.cos(L.yaw), sg = P.pullForce ? -1 : 1; P.path = null; P.tx = P.x + fx * 400 * sg; P.ty = P.y + fz * 400 * sg; P.tyaw = L.yaw; if (P.pullForce) P.pullYaw = L.yaw;
  const dx = P.x - L.x0, dy = P.y - L.y0; if (dx || dy) { P.x -= dx; P.y -= dy; P.tx -= dx; P.ty -= dy; for (const F of (A.fl || [])) if (F.wx != null) { F.wx -= dx; F.wz -= dy; } } }
const GESTO = { scratch: 1.9, stretch: 2.6, hand: 3.4, sneeze: 1.7, giggle: 1.6 };
const gesto = k => () => { P.act = { k, t: 0, d: GESTO[k] }; };
/* cada animación: pasos [segundo de juego, acción]; los ciclos se repiten solos, las demás se repiten con ↻ */
const CLIPS = [
  ['Ciclos', [['idle', '🧍 Quieto (respira)', [[0, () => setAnim('idle')]], 1], ['walk', '🚶 Andar', [[0, () => setAnim('walk')]], 1], ['run', '🏃 Correr', [[0, () => setAnim('run')]], 1], ['trot', '🏃‍♂️ Trote (a la velocidad de abajo)', [[0, () => { setAnim('run'); ANIM.lab.vel = ANIM.lab.vel || 65; }]], 1], ['sneak', '🤫 Sigilo', [[0, () => setAnim('sneak')]], 1]]],
  ['Acciones (nuevas)', [['push', '📦 Empujar', [[0, () => setAnim('walk')], [.3, () => { P.pushForce = 1; }]], 1], ['wade', '💧 Vadear (agua a 12)', [[0, () => { P.wadeForce = 1; setAnim('idle'); }], [.4, () => setAnim('walk')]], 1], ['fall', '🤕 Caer y levantarse', [[0, () => setAnim('idle')], [.4, () => { P.fallForce = 1; }], [3.2, () => { P.fallForce = 1; }]]], ['crawl', '🐛 Gatear', [[0, () => { P.crawlForce = 1; setAnim('idle'); }], [.6, () => setAnim('walk')]], 1], ['throw', '🥏 Lanzar una piedra', [[0, () => setAnim('idle')], [.5, () => { P.throwForce = 1; }], [2.2, () => { P.throwForce = 1; }]]], ['slip', '🫨 Resbalar (corriendo)', [[0, () => setAnim('run')], [1.6, () => { P.slipForce = 1; }], [4, () => { P.slipForce = 1; }]]], ['pull', '🪢 Tirar / arrastrar', [[0, () => { setAnim('idle'); P.pullYaw = P.yaw; }], [.3, () => { P.pullForce = 1; setAnim('walk'); }]], 1]]],
  ['Transiciones', [['ram', '📈 Andar → correr poco a poco', [[0, () => { setAnim('run'); ANIM.lab.rampa = 1; }]]], ['arr', '▶️ Arrancar a correr', [[0, () => setAnim('idle')], [.8, () => setAnim('run')]]], ['fre', '⏹ Frenar en seco', [[0, () => setAnim('run')], [2.2, () => setAnim('idle')]]],
    ['cur', '🌀 Curva corriendo', [[0, () => { setAnim('run'); ANIM.lab.giro = 0; }], [1.6, () => { ANIM.lab.giro = 1.4; }], [4.6, () => { ANIM.lab.giro = -1.4; }], [7.6, () => { ANIM.lab.giro = 0; }]]],
    ['gir', '↩️ Girar en el sitio', [[0, () => setAnim('idle')], [.7, () => { P.tyaw = P.yaw + Math.PI; }]]], ['sen', '🪑 Sentarse', [[0, () => setAnim('idle')], [.6, () => setAnim('sit')]]],
    ['lev', '🧍 Levantarse', [[0, () => setAnim('sit')], [3.2, () => setAnim('idle')]]], ['ate', '🪂 Aterrizar', [[0, () => setAnim('idle')], [.6, () => { P.land = 1; }]]]]],
  ['Gestos', [['stl', '😱 Susto', [[0, () => setAnim('idle')], [.6, () => { P.stl = 1; }]]], ['scratch', '🤔 Rascarse', [[0, () => setAnim('idle')], [.4, gesto('scratch')]]], ['stretch', '🙆 Estirarse', [[0, () => setAnim('idle')], [.4, gesto('stretch')]]],
    ['hand', '✋ Mirarse la mano', [[0, () => setAnim('idle')], [.4, gesto('hand')]]], ['tkf', '✨ Recoger y guardar (primera vez, lo mira)', [[0, () => setAnim('idle')], [.5, () => g.tkLab(true)]]], ['tka', '✨ Recoger y guardar (otra vez, rápido)', [[0, () => setAnim('idle')], [.5, () => g.tkLab(false)]]], ['bag', '🎒 Abrir la mochila y rebuscar', [[0, () => setAnim('idle')], [.4, () => g.bagStart(false)]]], ['sneeze', '🤧 Estornudo', [[0, () => setAnim('idle')], [.4, gesto('sneeze')]]], ['giggle', '😆 Risa', [[0, () => setAnim('idle')], [.4, gesto('giggle')]]]]]];
const CLIPK = Object.fromEntries(CLIPS.flatMap(([, l]) => l.map(c => [c[0], c])));
ANIM.sitio = false; ANIM.lab = { on: false, k: null, ct: 0, i: 0 };
function clip(k) { const L = ANIM.lab, c = CLIPK[k]; if (!c) return; P.crawlForce = 0; P.wadeForce = 0; P.pushForce = 0; P.pullForce = 0; P.pull = null; L.k = k; L.giro = 0; L.rampa = 0; if (k !== 'trot') L.vel = 0; L.ct = 0; L.i = 0; P.act = null; P.stl = 0; P.land = 0; P.speed = 0; P.w = 0;
  if (ANIM.sitio) { if (L.x0 != null) { const dx = P.x - L.x0, dy = P.y - L.y0; P.x = L.x0; P.y = L.y0; /* los pies apoyados vuelven con él: si no, las piernas quedaban colgando hacia su sitio de antes */ for (const F of (A.fl || [])) if (F.wx != null) { F.wx -= dx; F.wz -= dy; } } P.yaw = P.tyaw = L.yaw ?? P.yaw; } LAB.paused = false; labPaso(0); labRender(); }
/* avanza la animación elegida con el tiempo del juego (se para con la pausa y va lenta a cámara lenta) */
function labPaso(dt) { const L = ANIM.lab; if (!L.on) return; L.dt = dt; P.idle = 0; P.actCd = Math.max(P.actCd || 0, 2);   /* nada de gestos sueltos: solo lo que se estudia */ if (g.GUST) g.GUST.on = false;   /* ni ráfagas de viento (se sujetaba la antena tapándose la cara) */
  /* velocidad elegida (trote) o rampa de andar a correr en 8 s: tope de velocidad solo del laboratorio */ P.capL = L.rampa ? 40 + 44 * Math.min(1, (L.ct || 0) / 8) : (L.vel || 0);
  if (!L.k) return; const c = CLIPK[L.k]; L.ct += dt; while (L.i < c[2].length && c[2][L.i][0] <= L.ct) c[2][L.i++][1](); }
function labRender() { const D = $('tlan'), L = ANIM.lab; if (!D) return; D.classList.toggle('hide', !L.on); if (!L.on) return;
  const vb = (v, t) => `<button data-l="v:${v}" class="${LAB.ts === v ? 'on' : ''}">${t}</button>`;
  D.innerHTML = `<b>🎬 Laboratorio de animación</b><button class="x" data-l="x">✕</button>` + CLIPS.map(([t, l]) => `<p>${t}</p><div class="g">` + l.map(c => `<button data-l="c:${c[0]}" class="${L.k === c[0] ? 'on' : ''}">${c[1]}</button>`).join('') + '</div>').join('') +
    `<div class="ctl"><button data-l="re" title="Repetir desde el principio">↻</button><button data-l="pp" class="${LAB.paused ? 'on' : ''}">${LAB.paused ? '▶' : '⏸'}</button><button data-l="st" title="Un fotograma">⏭</button>
     <span class="sep"></span>${vb(1, '1×')}${vb(.5, '½')}${vb(.25, '¼')}${vb(.1, '⅒')}<span class="sep"></span><label><input type="checkbox" data-l="sitio" ${ANIM.sitio ? 'checked' : ''}> En el sitio</label></div>
     <div class="fa"><span>Velocidad del trote</span><input type="range" min="40" max="120" value="${L.vel || 65}" data-l="vel"><i id="tlanv">${L.vel || 65}</i></div><div class="fa"><span>Fase del paso</span><input type="range" min="0" max="1000" value="0" data-l="fase"><i id="tlanf"></i></div><div class="inf" id="tlani"></div>`; }
function labAbrir(on) { const L = ANIM.lab; if (!on) { P.crawlForce = 0; P.wadeForce = 0; } L.on = on; document.body.classList.toggle('tlab', on); if (on) { ANIM.sitio = true; L.x0 = L.y0 = null; if (!L.k) clip('idle'); } else { ANIM.sitio = false; LAB.ts = 1; P.capL = 0; P.pushForce = 0; P.pullForce = 0; } labRender(); syncBottom(); }
function labInfo() { const L = ANIM.lab; if (!L.on) return; const u = ((P.ph / (2 * Math.PI)) % 1 + 1) % 1, f = $('tlanf'), r = $('tlan')?.querySelector('[data-l=fase]'), i = $('tlani');
  if (r && document.activeElement !== r) r.value = Math.round(u * 1000); if (f) f.textContent = Math.round(u * 100) + ' %';
  /* pasos por segundo (cadencia), medidos con el reloj del juego: un paso = medio ciclo */
  { const tg = performance.now() / 1000; if (!LAB.paused && L.cT != null) { const d = tg - L.cT; if (d > 0 && d < .2) { const r = (P.ph - L.cP) / Math.PI / (d * LAB.ts); L.cad = (L.cad ?? r) + (r - (L.cad ?? r)) * Math.min(1, d * 3); } } L.cT = tg; L.cP = P.ph; }
  if (i) { const fh = A.fh || [9, 9], ap = [fh[0] < .6 ? 'izq.' : '', fh[1] < .6 ? 'der.' : ''].filter(Boolean).join(' + ') || 'en el aire';
    i.textContent = `velocidad ${Math.round(P.speed)} · ${P.speed > 3 ? (L.cad || 0).toFixed(1) + ' pasos/s · ' : ''}pie de apoyo: ${ap} · ${LAB.paused ? 'en pausa' : LAB.ts === 1 ? 'a velocidad real' : 'a cámara lenta ×' + LAB.ts}`; } }

/* ---------- interfaz ---------- */
const css = document.createElement('style'); css.textContent = `
body.taller #game{width:100vw!important;height:100vh!important;height:100dvh!important}
body.taller #rotb,body.taller #actb,body.taller #ctlt,body.taller #thought,body.taller #joy,body.taller #tapm{display:none!important}
@media(max-height:520px){body.tlgal #tlb{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start}body.tlgal #tlb>*{flex-shrink:0}}
/* ventana estrecha y alta, mirando una pieza: la ficha se recoge arriba y los botones van en una fila abajo, para que la pieza se vea entera */
@media(max-width:760px) and (orientation:portrait){body.tlgal #tl .side{bottom:auto;height:30vh;width:min(230px,48vw)}body.tlgal #tl .bot{left:10px;right:10px;flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start}body.tlgal #tlb>*{flex-shrink:0}}
body.tlgal #tlt button:not([data-t=pick]):not([data-t=nota]),body.tlgal #tl .top .dis,body.tlgal #tl .top [data-a=undo],body.tlgal #tl .top [data-a=redo],body.tlgal #tl .top .chk,body.tlgal #tl .top [data-a=exp],body.tlgal #tl .top [data-a=imp],body.tlgal #tl .top [data-a=wipe],body.tlgal #tl .top [data-a=refs],body.tlgal #tl .top [data-a=cloud]{display:none!important}
#tl{position:fixed;inset:0;pointer-events:none;z-index:40;font:500 13px 'Fredoka',system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
#tl .pn{pointer-events:auto;background:rgba(32,40,34,.84);backdrop-filter:blur(6px);border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.25)}
#tl button{font:inherit;color:#fff;background:rgba(255,255,255,.09);border:0;border-radius:9px;padding:6px 9px;cursor:pointer;white-space:nowrap}
#tl button:hover{background:rgba(255,255,255,.18)}#tl button.on{background:#f0973a;color:#2a1a0e}#tl button:disabled{opacity:.35}
#tl .top{position:absolute;left:10px;right:10px;top:8px;display:flex;gap:6px;align-items:center;padding:6px 8px;flex-wrap:wrap}
#tl .top b{font-size:15px;margin-right:4px}#tl .top .st{opacity:.75;margin-left:auto;font-size:12px}
#tl select{font:inherit;background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:9px;padding:5px 8px}#tl select option{color:#222}#tl .top .dis{background:#f0a040;color:#2a1a08;font-weight:700}#tl .top .dis.on{background:#ffd08a}#tlan{position:absolute;top:58px;left:8px;width:min(290px,60vw);max-height:calc(100% - 170px);overflow:auto;padding:10px 12px;z-index:31}#tlan p{margin:8px 0 4px;font-size:12px;opacity:.75}#tlan .g{display:flex;flex-wrap:wrap;gap:5px}#tlan .g button,#tlan .ctl button{padding:5px 9px}#tlan button.on{background:#f0a040;color:#2a1a08}#tlan .x{position:absolute;right:8px;top:6px}body.tlab #tlt,body.tlab #tl .side,body.tlab #tlh{display:none}#tlan .ctl{display:flex;align-items:center;gap:5px;margin-top:10px;flex-wrap:wrap}#tlan .ctl .sep{width:8px}#tlan .fa{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px}#tlan .fa input{flex:1}#tlan .inf{font-size:11.5px;opacity:.8;margin-top:6px}#tldis{position:absolute;top:58px;left:10px;width:min(300px,46vw);max-height:calc(100% - 70px);overflow:auto;padding:12px 14px;z-index:5}#tldis b{font-size:15px}#tldis .x{float:right;background:none;border:0;color:#fff;font-size:18px;min-width:40px;min-height:36px}#tldis p{margin:10px 0 4px;opacity:.8}#tldis [data-d]:not(.x){display:block;width:100%;text-align:left;margin:4px 0;min-height:44px;padding:8px 12px;border:0;border-radius:11px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:14px;white-space:normal}@media(max-height:520px){#tl #tldis{width:236px;padding:8px 10px}#tl #tldis [data-d]:not(.x){min-height:38px;font-size:13px;padding:6px 10px}}#tldis .tb{display:flex;gap:6px;margin:8px 0 2px;clear:both}#tldis .tb [data-d]:not(.x){text-align:center;margin:0;flex:1;padding:6px}#tldis [data-d].on{background:#f0a040;color:#2a1a08;font-weight:700}#tldis small{display:block;margin-top:8px;opacity:.7}body.taller #rot{z-index:200}#tlcarga{position:fixed;inset:0;z-index:500;display:grid;place-items:center;background:rgba(22,28,24,.9);backdrop-filter:blur(4px);font:600 15px 'Fredoka',system-ui,sans-serif;color:#fff;animation:tlci .25s ease}#tlcarga>div{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}#tlcarga .al{font-size:44px;animation:tlcb 1s ease-in-out infinite}#tlcarga i{display:block;width:220px;height:10px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden}#tlcarga s{display:block;height:100%;width:40%;border-radius:6px;background:#f0a040;animation:tlcs 1.1s ease-in-out infinite}#tlcarga small{opacity:.7;font-weight:500}@keyframes tlci{from{opacity:0}}@keyframes tlcb{50%{transform:translateY(-8px)}}@keyframes tlcs{from{transform:translateX(-110%)}to{transform:translateX(260%)}}
#tl .tools{position:absolute;left:10px;top:62px;display:flex;flex-direction:column;gap:4px;padding:6px;width:158px;max-height:calc(100% - 130px);overflow:auto}
#tl .tools button{text-align:left}#tl .lbl{font-size:11px;opacity:.7;margin:6px 2px 1px}
#tl input[type=range]{width:100%;accent-color:#f0973a}#tl input[type=color]{width:100%;height:28px;border:0;background:none;padding:0}
#tl .chk{display:flex;gap:6px;align-items:center;font-size:12px;cursor:pointer}
#tl .side{position:absolute;right:10px;top:62px;bottom:62px;width:250px;display:flex;flex-direction:column;padding:8px;gap:6px}
#tl .list{flex:1 1 40%;overflow:auto;min-height:80px;background:rgba(0,0,0,.18);border-radius:10px;padding:4px}
#tl .list div{padding:3px 6px;border-radius:7px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
#tl .list div:hover{background:rgba(255,255,255,.1)}#tl .list div.on{background:#f0973a;color:#2a1a0e}#tl .list div.ed::after{content:' ●';color:#9fd37f}
#tl .part{flex:1 1 60%;overflow:auto}#tl .part h4{margin:2px 0 4px;font-size:14px}
#tl .row{display:flex;gap:5px;align-items:center;margin:2px 0}#tl .row span{width:58px;font-size:11px;opacity:.8;flex:none}#tl .row output{width:36px;text-align:right;font-size:11px;opacity:.8;flex:none}
#tl .bot{position:absolute;left:176px;right:270px;bottom:8px;display:flex;gap:5px;padding:6px;flex-wrap:wrap;justify-content:center}
#tl .sep{width:1px;background:rgba(255,255,255,.2);margin:0 3px}
#tl #tlesf{position:absolute;left:50%;top:104px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px 10px;font-size:13px;z-index:3}#tl #tlesf.hide{display:none}@media (max-height:520px){#tl #tlesf{top:54px;padding:3px 8px;font-size:12px}}
#tl .toast{position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(255,253,247,.96);color:#4a2f22;padding:6px 14px;border-radius:12px;opacity:0;transition:opacity .25s;font-weight:600}#tl .toast.on{opacity:1}
#tl .warn{background:#b8452f!important}
#tl .help{position:absolute;left:176px;top:62px;font-size:11px;opacity:.85;padding:5px 9px;max-width:330px}
#tl .hide{display:none!important}#tl i.tx,#tl i.sx{font-style:normal}#tl i.sx{display:none}
#tl .fold{display:none}
@media (max-width:1180px){#tl .top .ic i.tx{display:none}}
#tl .cloud{position:absolute;left:50%;transform:translateX(-50%);top:62px;width:360px;max-width:calc(100% - 20px);max-height:calc(100% - 140px);overflow:auto;padding:12px;z-index:3}
#tl .cloud h3{margin:0 0 6px;font-size:16px}#tl .cloud p{margin:4px 0;font-size:12px;opacity:.85}
#tl .cloud input[type=text],#tl .cloud input[type=password]{width:100%;box-sizing:border-box;font:inherit;border:0;border-radius:9px;padding:7px 9px;margin:3px 0;background:rgba(255,255,255,.92);color:#222}
#tl .cloud .pf{background:rgba(0,0,0,.2);border-radius:10px;padding:8px;margin:6px 0}#tl .cloud .pf b{font-size:14px}#tl .cloud .pf .r{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}
#tl .cloud .hv{font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 0;border-top:1px solid rgba(255,255,255,.08)}
#tl .viewing{position:absolute;left:50%;transform:translateX(-50%);bottom:112px;padding:8px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;background:rgba(40,70,120,.92);z-index:2}
@media (max-width:820px),(max-height:520px){#tl{font-size:12px}#tl .tools{width:132px;top:56px}#tl .side{width:210px;top:56px;bottom:56px}#tl .bot{left:146px;right:226px}#tl .help{display:none}#tl .fold{display:inline-block}
 #tl i.tx{display:none}#tl i.sx{display:inline}#tl .top{flex-wrap:nowrap;gap:4px;padding:4px 6px}#tl .top .st{display:none}#tl button{padding:5px 7px}#tl .bot{gap:3px;padding:4px}
 #tl.pfold .side{display:none}#tl.pfold .bot{right:10px}#tl.tfold .tools{display:none}#tl.tfold .bot{left:10px}}
`; document.head.appendChild(css);
/* en el taller la vista ocupa toda la pantalla (el juego va en franja panorámica) */
requestAnimationFrame(() => dispatchEvent(new Event('resize')));
const UI = document.createElement('div'); UI.id = 'tl'; document.body.appendChild(UI);
UI.innerHTML = `
<div class="pn top"><b>🛠 Taller</b><select id="tlm"><option value="full">Alien</option><option value="bare">Alien sin accesorios</option><option value="acc:mochila">🎒 Mochila (accesorio)</option><option value="acc:zapatos">👟 Zapatos (accesorio)</option><option value="esfera">🔵 Esfera (esculpir desde cero)</option><option value="rana">🐸 Rana (esculpir)</option>${GALL.map(([t, L]) => `<optgroup label="${t}${VALLE.PREP(L[0][0]) ? ' · en preparación' : ' · del valle'}">${L.map(([k, n]) => `<option value="v:${k}">${n}</option>`).join('')}</optgroup>`).join('')}</select><button class="dis" data-a="dis" title="Probar otros diseños de calzado y mochila">✨<i class="tx"> Diseños</i></button>
 <button data-a="undo" title="Deshacer (Ctrl+Z)">↶</button><button data-a="redo" title="Rehacer (Ctrl+Mayús+Z)">↷</button>
 <span class="sep"></span><label class="chk" title="Lo hecho en el Taller se ve también al jugar"><input type="checkbox" id="tlon"> <i class="tx">Usar en el juego</i><i class="sx">En juego</i></label>
 <button class="ic" data-a="exp" title="Descargar todo lo hecho en un archivo">⬇<i class="tx"> Exportar</i></button><button class="ic" data-a="imp" title="Cargar un archivo exportado">⬆<i class="tx"> Importar</i></button><button class="ic" data-a="wipe" title="Quitar todos los cambios del modelo">🗑<i class="tx"> De cero</i></button>
 <button class="ic" data-a="refs" title="Imágenes de referencia detrás del modelo">🖼<i class="tx"> Referencias</i></button><button class="ic" data-a="notas" title="Notas para Claude: marca lo que hay que arreglar">📝<i class="tx"> Notas</i><b class="nb" id="tlnb"></b></button>
 <button data-a="cloud" title="Equipo: subir tu trabajo y ver el de los demás">☁<i class="tx"> Equipo</i></button>
 <button class="fold" data-a="tfold">🧰</button><button class="fold" data-a="pfold">📋</button>
 <span class="st" id="tlst"></span><button data-a="refresh" title="Actualizar a la última versión sin salir (guarda antes)">🔄<i class="tx"> Actualizar</i></button><button data-a="exit">← Salir</button></div>
<div class="pn tools" id="tlt"></div>
<div class="pn help" id="tlh"></div>
<div class="pn side"><div class="list" id="tll"></div><div class="part" id="tlp"></div></div>
<div class="pn bot" id="tlb"></div>
<div class="pn cloud hide" id="tlc"></div><div class="pn cloud hide" id="tlr"></div><div class="pn cloud hide" id="tln"></div><div class="pn viewing hide" id="tlv"></div>
<div class="pn hide" id="tldis"></div><div class="pn hide" id="tlan"></div><div class="toast" id="tlto"></div><div class="pn hide" id="tlesf"><b id="tlesfn">🔵 Esfera</b> <button data-e="otra" title="Empezar otra vez desde una bola lisa">🔄 Esfera nueva</button> <button data-e="obj" title="Descargar la malla para abrirla en Blender u otro programa">⬇ .obj</button></div><input type="file" id="tlf" accept=".json,application/json" style="display:none">`;
const $ = id => document.getElementById(id);
setTimeout(() => { const D = $('tlan'); if (!D) return;
  D.addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (!b) return; const d = b.dataset.l, L = ANIM.lab;
    if (d === 'x') return labAbrir(false); if (d.startsWith('c:')) clip(d.slice(2)); else if (d === 're') clip(L.k || 'idle'); else if (d === 'pp') LAB.paused = !LAB.paused;
    else if (d === 'st') { LAB.paused = true; LAB.stepN = (LAB.stepN || 0) + 1; } else if (d.startsWith('v:')) LAB.ts = +d.slice(2); labRender(); syncBottom(); });
  D.addEventListener('change', e => { if (e.target.dataset.l === 'sitio') { ANIM.sitio = e.target.checked; ANIM.lab.x0 = null; } });
  /* arrastrar la fase: se pausa y se coloca el paso en ese punto del ciclo */
  D.addEventListener('input', e => { if (e.target.dataset.l === 'vel') { const L = ANIM.lab; L.vel = +e.target.value; $('tlanv').textContent = L.vel; if (L.k !== 'trot') clip('trot'); return; } if (e.target.dataset.l !== 'fase') return; LAB.paused = true; const u = e.target.value / 1000, b = Math.floor(P.ph / (2 * Math.PI)); P.ph = (b + u) * 2 * Math.PI; labRender(); }); }, 0);
let toT = 0; function toast(s) { const t = $('tlto'); t.textContent = s; t.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => t.classList.remove('on'), 1600); }
function stat(s) { $('tlst').textContent = s; }
$('tlm').onchange = e => elegirModelo(e.target.value);
$('tlesf').onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; if (b.dataset.e === 'otra') ESF.otra(); else ESF.obj(); };
/* ✨ Diseños: panel con botones grandes (en el teléfono los menús desplegables no se veían); los diseños de antes siempre se quedan */
const DISP = [['dis', '✨ Diseños', ['calzado', 'mochila', 'traje']], ['tex', '🎨 Texturas', ['piel', 'tela']]]; let disP = 'dis';
function disRender() { const E = VAR.estado(), ver = DISP.find(p => p[0] === disP)[2], P = $('tldis'), y = P.scrollTop;
  P.innerHTML = `<b>Para probar</b><button class="x" data-d="x">✕</button><div class="tb">${DISP.map(([k, n]) => `<button data-d="ver:${k}" class="${k === disP ? 'on' : ''}">${n}</button>`).join('')}</div>` + VARM.TIPOS.filter(([t]) => ver.includes(t)).map(([t, ic, L]) => `<p>${ic} ${{ calzado: 'Calzado', traje: 'Traje', piel: 'Piel del alien', tela: 'Tela del traje' }[t] || 'Mochila'}</p>` + (t === 'tela' && E.traje === 'ninguno' ? '<small>Ponle un traje en ✨ Diseños para verla.</small>' : '') + L.map(([k, n]) => `<button data-d="${t}:${k}" class="${E[t] === k ? 'on' : ''}">${E[t] === k ? '✔ ' : ''}${n}</button>`).join('')).join('') + `<small>${disP === 'tex' ? 'El color y los contornos no cambian. ' : ''}Solo cambia el Taller.${disP === 'dis' ? ' Pulsa 🎒 Tapa para abrir la mochila.' : ''}</small>`; P.scrollTop = y; }
function disAbrir(on) { const P = $('tldis'); P.classList.toggle('on', on); P.classList.toggle('hide', !on); $('tl').querySelector('[data-a=dis]').classList.toggle('on', on); if (on) disRender(); }
$('tldis').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = b.dataset.d; if (d === 'x') return disAbrir(false); const [t, k] = d.split(':'); if (t === 'ver') { disP = k; $('tldis').scrollTop = 0; return disRender(); } VAR.elegir(t, k); applyView(); if (WIRE.on) wire(true); disRender(); toast(b.textContent.replace('✔ ', '')); };
if (!localStorage.getItem('polvo-taller-dis-visto')) { setTimeout(() => { disAbrir(true); try { localStorage.setItem('polvo-taller-dis-visto', '1'); } catch (e) {} }, 1200); } $('tlon').checked = !!DATA.on; $('tlon').onchange = e => { DATA.on = e.target.checked; save(); toast(DATA.on ? 'Se verá en el juego' : 'El juego usa el modelo original'); };

function renderTools() { const t = BR.tool, brush = isBrush();
  $('tlt').innerHTML = TOOLS.map(([k, i, n]) => `<button data-t="${k}" class="${t === k ? 'on' : ''}">${i} ${n}</button>`).join('') +
  `<div class="${ESF.on && sculptTool() ? '' : 'hide'}"><div class="lbl">Qué modelar</div><div style="display:flex;gap:3px"><button data-f="0" class="${BR.forma ? '' : 'on'}" style="padding:4px 6px;flex:1;text-align:center">Superficie</button><button data-f="1" class="${BR.forma ? 'on' : ''}" style="padding:4px 6px;flex:1;text-align:center" title="Cambia la forma de toda la esfera">Entera</button></div></div>
  <div class="${brush ? '' : 'hide'}"><div class="lbl">${entera() ? 'Cuánto abarca' : 'Tamaño del pincel'}</div><input type="range" id="tbr" min="0.4" max="14" step="0.1" value="${BR.r}">
   <div class="lbl">Fuerza</div><input type="range" id="tbs" min="0.05" max="1" step="0.01" value="${BR.str}">
   <div class="${t === 'paint' ? '' : 'hide'}"><div class="lbl">Color de pintura</div><input type="color" id="tbc" value="${BR.col}"></div>
   <label class="chk" style="margin-top:6px"><input type="checkbox" id="tby" ${BR.sym ? 'checked' : ''}> Simetría</label>
   <label class="chk"><input type="checkbox" id="tbo" ${BR.only ? 'checked' : ''}> Solo esta pieza</label></div>
  <div class="${t === 'shape' ? '' : 'hide'}"><div class="lbl">Forma</div><div style="display:flex;flex-wrap:wrap;gap:3px">${Object.entries(CORE.SHAPES).map(([k, n]) => `<button data-s="${k}" class="${BR.st === k ? 'on' : ''}" style="padding:4px 6px">${n}</button>`).join('')}</div>
   <div class="lbl">Tamaño</div><input type="range" id="tsr" min="0.4" max="14" step="0.1" value="${BR.r}">
   <div class="lbl">Color</div><input type="color" id="tsc" value="${BR.scol}">
   <label class="chk" style="margin-top:6px"><input type="checkbox" id="tsy" ${BR.sym ? 'checked' : ''}> Simetría</label></div>`;
  $('tlh').innerHTML = entera() ? `<b>Forma entera · ${TOOLS.find(x => x[0] === t)[2]}:</b> agarra ${ESF.que} y cambia toda su forma de una vez; el lado contrario se queda de ancla. Para detalles, vuelve a «Superficie».` : t === 'shape' ? `<b>Formas:</b> toca el modelo donde quieras poner la forma: se pega a esa pieza y se mueve con ella. Luego puedes esculpirla con los pinceles, pintarla, moverla o estirarla. En la vista 🎒 Mochila se pegan a la mochila.` :
    t === 'nota' ? `<b>Nota para Claude:</b> toca el modelo justo donde está lo que hay que arreglar y escribe qué cambiar. Se manda con una foto de esta vista.` :
    t === 'erase' ? `<b>Borrar formas:</b> toca una forma que hayas añadido para quitarla (se puede deshacer). Las piezas originales del modelo no se borran.` : t === 'move' ? `<b>Mover:</b> agarra una zona y arrástrala: la forma va con el dedo o el ratón. El tamaño del pincel dice cuánto agarras.` :
    t === 'pull' ? `<b>Estirar:</b> agarra y tira para sacar puntas largas (cuernos, orejas, colas). Con un pincel pequeño salen más finas; luego 〰️ Suavizar las redondea.` :
    t === 'size' ? `<b>Cambiar tamaño:</b> agarra una zona y arrastra hacia arriba o a la derecha para agrandarla, hacia abajo o a la izquierda para encogerla.` : brush ? `<b>${TOOLS.find(x => x[0] === t)[2]}:</b> pasa el dedo o el ratón por el modelo. Fuera del modelo, arrastrar gira la cámara. Teclas [ ] cambian el tamaño.` :
    `Toca una pieza para elegirla. Arrastra para girar · rueda o pellizco para acercar · Mayús o botón central para desplazar · F encuadra.`;
  $('tlt').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { BR.tool = b.dataset.t; saveUI(); renderTools(); });
  $('tlt').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { BR.forma = b.dataset.f === '1'; saveUI(); renderTools(); toast(BR.forma ? 'Forma entera: las herramientas cambian ' + (ESF === RANA ? 'la pieza entera' : 'toda la esfera') : 'Superficie: las herramientas trabajan solo donde tocas'); });
  $('tlt').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { BR.st = b.dataset.s; saveUI(); renderTools(); });
  const on = (id, f) => { const e = $(id); if (e) e.oninput = e.onchange = () => { f(e); saveUI(); }; };
  on('tbr', e => BR.r = +e.value); on('tbs', e => BR.str = +e.value); on('tbc', e => BR.col = e.value); on('tby', e => BR.sym = e.checked); on('tbo', e => BR.only = e.checked); on('tsr', e => BR.r = +e.value); on('tsc', e => BR.scol = e.value); on('tsy', e => BR.sym = e.checked); }
function renderList() { const box = $('tll'), st = box.scrollTop;
  if (ESF.on) { box.innerHTML = `<div class="on" style="cursor:default">${ESF.nombre} (${ESF.nv} vértices)</div>`; return; }
  if (GAL.k) { box.innerHTML = GALL.map(([t, L2]) => `<div style="opacity:.7;cursor:default;margin-top:4px">${t}</div>` + L2.map(([k, n]) => `<div data-g="${k}" class="${GAL.k === k ? 'on' : ''}" style="padding-left:16px">${n}</div>`).join('')).join('');
    box.querySelectorAll('[data-g]').forEach(d => d.onclick = () => elegirModelo('v:' + d.dataset.g)); box.scrollTop = st; return; }
  const all = ALL(), adds = CORE.addList(A.root), row = o => `<div data-i="${all.indexOf(o)}" class="${SEL.o === o ? 'on' : ''} ${edited(o) ? 'ed' : ''}" style="padding-left:${6 + (CORE.isAdd(o) ? 1 : depth(o)) * 10}px">${o.isMesh ? '' : '▸ '}${nm(o)}</div>`;
  box.innerHTML = (VIEW.k === 'acc' ? `<div style="opacity:.7;cursor:default">${VIEW.acc.ico || "🎒"} Accesorio: ${VIEW.acc.name}</div>` : '') + L.filter(inView).map(row).join('') +
    (adds.some(inView) ? `<div style="opacity:.7;cursor:default;margin-top:4px">➕ Formas nuevas</div>` + adds.filter(inView).map(row).join('') : '');
  box.scrollTop = st; box.querySelectorAll('[data-i]').forEach(d => d.onclick = () => select(all[+d.dataset.i])); }
const edited = o => { const E = o.userData.tlE; if (E && Object.keys(E).length) return true; const G = o.geometry; if (!G) return false; const S = G.userData.tls; if (S && ((S.sd && S.sd.some(v => v)) || (S.td && S.td.some(v => v)))) return true; const pc = G.attributes.pc; return !!(pc && pc.array.some((v, k) => k % 4 === 3 && v > 0)); };
const hex = n => '#' + n.toString(16).padStart(6, '0');
function pivotOf(o) { if (o.isMesh) { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.getCenter(V()).toArray().map(v => +v.toFixed(3)); }
  const b = new THREE.Box3(); o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(); o.traverse(m => { if (m.isMesh && !CORE.isHull(m) && !m.userData.tlOv) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld))); } });
  return b.isEmpty() ? [0, 0, 0] : b.getCenter(V()).toArray().map(v => +v.toFixed(3)); }
let editUndo = false;
function editE(o, f) { if (!editUndo) { pushUndo(); editUndo = true; } const E = Object.assign({}, o.userData.tlE || {}); f(E);
  if (E.su != null || E.sa) { const su = E.su ?? 1, sa = E.sa || [1, 1, 1]; E.s = sa.map(v => +(v * su).toFixed(4)); if (E.s.every(v => Math.abs(v - 1) < 1e-4)) { delete E.s; delete E.su; delete E.sa; } }
  if (E.p && E.p.every(v => !v)) delete E.p; if (E.r && E.r.every(v => !v)) delete E.r; if ((E.p || E.r || E.s) && !E.piv) E.piv = pivotOf(o); if (!E.p && !E.r && !E.s) delete E.piv;
  for (const k of Object.keys(E)) if (E[k] === undefined) delete E[k];
  CORE.applyE(o, E); if (!hullsOn && o.isMesh) CORE.setHull(o, false); save(); renderListSoon(); }
let rlT = 0; const renderListSoon = () => { clearTimeout(rlT); rlT = setTimeout(renderList, 300); };
function renderPart() { const box = $('tlp'), o = SEL.o;
  if (GAL.k) { box.innerHTML = `<h4>${GAL.name}</h4><div style="opacity:.85;font-size:12px;line-height:1.45">${GAL.obj && VALLE.TOCO(GAL.k) ? 'La guardiana del valle, en preparación: todavía no está en el juego. Abajo eliges qué hace; <b>⏸</b> la congela <b>🐢</b> la pone a cámara lenta y <b>🔊</b> le quita o le da la voz. Con <b>👽 Al lado</b> comparas su tamaño con el del alien.<br><br>Para pedir un cambio, congélala, usa <b>📝 Nota para Claude</b> y toca el sitio exacto.' : GAL.obj && VALLE.CIERVO(GAL.k) ? 'El ciervo nuevo, en preparación: en el juego sigue el de antes hasta que se apruebe este. Abajo eliges qué hace; <b>⏸</b> lo congela y <b>🐢</b> lo pone a cámara lenta. Con <b>👽 Al lado</b> comparas su tamaño con el del alien.<br><br>Para pedir un cambio, congélalo, usa <b>📝 Nota para Claude</b> y toca el sitio exacto.' : GAL.obj && VALLE.FLORA(GAL.k) ? FICHA[GAL.k] + ' Conserva el tamaño que tiene en el valle. En preparación: en el valle sigue la de antes.<br><br>Abajo eliges qué hace; <b>⏸</b> congela, <b>🐢</b> pone a cámara lenta y <b>🔊</b> quita o da el sonido. Con <b>👽 Al lado</b> comparas su tamaño con el del alien.<br><br>Para pedir un cambio, congela, usa <b>📝 Nota para Claude</b> y toca el sitio exacto.' : GAL.obj && VALLE.BICHO(GAL.k) ? (GAL.k === 'cotorra' ? 'Cotorrita cubana, la mitad que el cuervo. En preparación: en el valle siguen las de antes.' : GAL.k === 'cotorravieja' ? 'La cotorra vieja: un personaje para hablar con el alien. Lleva sombrero de yarey con plumas de la guardiana, collar de semillas con una tuerca y una anilla en la pata. En preparación: todavía no está en el juego.' : GAL.k === 'cuervo' ? 'Cuervo cubano, la mitad de alto que el alien. En preparación: todavía no está en el valle.' : GAL.k === 'ranita' ? 'Ranita enana del Monte Iberia, una de las más pequeñas del mundo. Es la compañera de viaje del alien. Aquí sola la ves catorce veces más grande; con <b>👽 Juntos</b> sale de su tamaño (cabe encima de la esfera de la antena) y vive encima de él: abajo eliges dónde se posa y qué hacen los dos. En preparación: todavía no está en el valle.' : 'Conserva el tamaño que tiene en el valle; aquí lo ves de cerca. En preparación: en el valle siguen los de antes.' + (FICHA[GAL.k] || '')) + ' Abajo eliges qué hace; <b>⏸</b> congela y <b>🐢</b> pone a cámara lenta.' + (GAL.k === 'ranita' ? '' : ' Con <b>👽 Al lado</b> comparas su tamaño con el del alien.') + '<br><br>Para pedir un cambio, congela, usa <b>📝 Nota para Claude</b> y toca el sitio exacto.' : GAL.obj ? 'Pieza del valle, tal como está ahora en el juego. Gírala, acércate y mírala desde todos los lados. Con <b>👽 Al lado</b> comparas su tamaño con el del alien.<br><br>Aquí no se esculpe: para pedir un cambio usa <b>📝 Nota para Claude</b> y toca el sitio exacto (o 📝 Notas → nota general). Claude lo arregla en el valle y te contesta en la nota.' : '⏳ Cargando el valle…'}</div>`; return; }
  if (!o) { box.innerHTML = `<h4>Ninguna pieza elegida</h4><div style="opacity:.75;font-size:12px">Toca el modelo con 👆 Elegir, o una pieza de la lista. Los pinceles funcionan sin elegir nada.</div>`; return; }
  const E = o.userData.tlE || {}, p = E.p || [0, 0, 0], r = (E.r || [0, 0, 0]).map(v => Math.round(v * 180 / Math.PI)), su = E.su ?? 1, sa = E.sa || [1, 1, 1];
  const sl = (id, lab, min, max, st, v) => `<div class="row"><span>${lab}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${st}" value="${v}"><output id="${id}o">${(+v).toFixed(st < 1 ? 2 : 0)}</output></div>`;
  const mesh = o.isMesh, hasHull = mesh && CORE.hullsOf(o).length;
  box.innerHTML = `<h4>${nm(o)}</h4><div class="row" style="flex-wrap:wrap">${o.parent && o.parent !== A.root ? '<button data-p="up">⬆ Grupo</button>' : ''}<button data-p="frame">🎯 Encuadrar</button><button data-p="reset">↺ Restaurar</button>${CORE.isAdd(o) ? '<button data-p="del" class="warn">🗑 Borrar forma</button>' : ''}</div>
   ${mesh ? `<div class="lbl">Color</div><div class="row"><input type="color" id="tpc" value="${hex(o.material.color ? o.material.color.getHex() : 0)}" style="flex:1"><button data-p="cr" title="Color original">↺</button></div>` : ''}
   ${hasHull ? `<div class="lbl">Contorno</div><label class="chk"><input type="checkbox" id="tph" ${E.h === false ? '' : 'checked'}> Con contorno</label>${sl('tplw', 'Grosor', -.45, 1.5, .01, E.lw || 0)}` : ''}
   <div class="lbl">Mover</div>${sl('tpx', '↔ X', -15, 15, .05, p[0])}${sl('tpy', '↕ Y', -15, 15, .05, p[1])}${sl('tpz', '⤢ Z', -15, 15, .05, p[2])}
   <div class="lbl">Girar (grados)</div>${sl('trx', 'X', -180, 180, 1, r[0])}${sl('try', 'Y', -180, 180, 1, r[1])}${sl('trz', 'Z', -180, 180, 1, r[2])}
   <div class="lbl">Tamaño</div>${sl('tsu', 'Todo', .2, 3, .01, su)}${sl('tsx', 'Ancho', .2, 3, .01, sa[0])}${sl('tsy', 'Alto', .2, 3, .01, sa[1])}${sl('tsz', 'Fondo', .2, 3, .01, sa[2])}`;
  box.querySelectorAll('input[type=range]').forEach(e => { const out = $(e.id + 'o'); e.addEventListener('input', () => { if (out) out.textContent = (+e.value).toFixed(+e.step < 1 ? 2 : 0); }); e.addEventListener('change', () => { editUndo = false; }); });
  const bind = (id, f) => { const e = $(id); if (e) e.addEventListener('input', () => editE(o, E2 => f(E2, +e.value, e))); };
  ['tpx', 'tpy', 'tpz'].forEach((id, k) => bind(id, (E2, v) => { E2.p = (E2.p || [0, 0, 0]).slice(); E2.p[k] = v; }));
  ['trx', 'try', 'trz'].forEach((id, k) => bind(id, (E2, v) => { E2.r = (E2.r || [0, 0, 0]).slice(); E2.r[k] = v * Math.PI / 180; }));
  bind('tsu', (E2, v) => { E2.su = v; }); ['tsx', 'tsy', 'tsz'].forEach((id, k) => bind(id, (E2, v) => { E2.sa = (E2.sa || [1, 1, 1]).slice(); E2.sa[k] = v; }));
  bind('tplw', (E2, v) => { E2.lw = v || undefined; });
  const ph = $('tph'); if (ph) ph.onchange = () => { editE(o, E2 => { E2.h = ph.checked ? undefined : false; }); editUndo = false; };
  const pc = $('tpc'); if (pc) { pc.addEventListener('input', () => editE(o, E2 => { E2.c = parseInt(pc.value.slice(1), 16); })); pc.addEventListener('change', () => { editUndo = false; }); }
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const a = b.dataset.p;
    if (a === 'up') select(o.parent); else if (a === 'frame') frameSel(); else if (a === 'del') delShape(o);
    else if (a === 'cr') { editE(o, E2 => { delete E2.c; }); editUndo = false; renderPart(); }
    else if (a === 'reset') { pushUndo(); CORE.applyE(o, {}); delete o.userData.tlE; if (o.isMesh) { const G = o.geometry, S = G.userData.tls; CORE.clearSculpt(G); if (G.attributes.pc) { G.attributes.pc.array.fill(0); G.attributes.pc.needsUpdate = true; } }
      if (!hullsOn && o.isMesh) CORE.setHull(o, false); save(); renderPart(); renderList(); toast('Pieza restaurada'); } }); }
function syncBottom() { const B = $('tlb'), m = ANIM.mode, b = (a, t, on) => `<button data-b="${a}" class="${on ? 'on' : ''}">${t}</button>`;
  if (GAL.k) { const vi = VIVO(), sx = B.scrollLeft; B.innerHTML = (vi ? b('pausa', GAL.pausa ? '▶' : '⏸', GAL.pausa) + b('lento', '🐢', GAL.lento) + (vi.voz ? b('son', GAL.son ? '🔊' : '🔇', GAL.son) : '') + (JUNTAS() || vi).clips.map(([k, n]) => b('n:' + k, n, (JUNTAS() || vi).cual() === k)).join('') + '<span class="sep"></span>' : '') + b('v:front', 'Frente') + b('v:left', 'Lado') + b('v:back', 'Atrás') + b('v:top', 'Arriba') + b('v:low', 'Abajo') + b('frame', '🎯') + b('junto', VIVO() && VIVO().companera ? '👽 Juntos' : '👽 Al lado', A.root.visible); B.scrollLeft = sx;
    B.querySelectorAll('[data-b]').forEach(e => e.onclick = () => { const a = e.dataset.b; if (a.startsWith('v:')) view(a.slice(2)); else if (a.startsWith('n:')) vivoAnima(a.slice(2)); else if (a === 'son') { GAL.son = !GAL.son; vivoVoz(GAL.son); syncBottom(); } else if (a === 'pausa' || a === 'lento') { GAL[a] = !GAL[a]; syncBottom(); } else if (a === 'junto') galJunto(); else frameSel(); }); return; }
  B.innerHTML = b('pause', LAB.paused ? '▶<i class="tx"> Seguir</i>' : '⏸<i class="tx"> Pausa</i>', LAB.paused) + b('idle', '🧍<i class="tx"> Quieto</i>', m === 'idle') + b('walk', '🚶<i class="tx"> Andar</i>', m === 'walk') + b('run', '🏃<i class="tx"> Correr</i>', m === 'run') + b('sneak', '🤫<i class="tx"> Sigilo</i>', m === 'sneak') + b('sit', '🪑<i class="tx"> Sentarse</i>', m === 'sit') + b('lid', '🎒<i class="tx"> Tapa</i>', LAB.lidOpen) + b('lab', '🎬<i class="tx"> Laboratorio</i>', ANIM.lab.on) +
   '<span class="sep"></span>' + b('v:front', 'Frente') + b('v:left', 'Lado') + b('v:back', 'Atrás') + b('v:top', 'Arriba') + b('v:low', 'Abajo') + b('frame', '🎯') +
   '<span class="sep"></span>' + b('wire', '🕸<i class="tx"> Malla</i>', WIRE.on) + b('hulls', '✏️<i class="tx"> Contornos</i>', hullsOn) + b('follow', '📌<i class="tx"> Seguir</i>', OR.follow) + (ESF.on || VIEW.k === 'acc' ? b('junto', '👽<i class="tx"> ' + (ESF.on ? 'Al lado' : 'Puesto') + '</i>', ESF.on ? A.root.visible : VIEW.puesto) : '');
  B.querySelectorAll('[data-b]').forEach(e => e.onclick = () => { const a = e.dataset.b;
    if (a === 'pause') LAB.paused = !LAB.paused; else if (a === 'lab') return labAbrir(!ANIM.lab.on); else if (['idle', 'walk', 'run', 'sneak', 'sit'].includes(a)) { if (ANIM.lab.on) { clip(a); syncBottom(); return; } setAnim(a); } else if (a === 'lid') LAB.lidOpen = !LAB.lidOpen;
    else if (a.startsWith('v:')) view(a.slice(2)); else if (a === 'frame') frameSel(); else if (a === 'wire') wire(!WIRE.on); else if (a === 'hulls') hullsAll(!hullsOn); else if (a === 'follow') OR.follow = !OR.follow; else if (a === 'junto') sueltoJunto();
    syncBottom(); }); }
function syncTop() { const u = UI.querySelector('[data-a=undo]'), r = UI.querySelector('[data-a=redo]'); if (u) u.disabled = ESF.on ? !ESF.nu : !UNDO.length; if (r) r.disabled = ESF.on ? !ESF.nr : !REDO.length; }
UI.querySelector('.top').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'dis') { disAbrir(!$('tldis').classList.contains('on')); return; }
  if (a === 'undo') undo(); else if (a === 'redo') redo();
  else if (a === 'exp') { DATA.m[MODEL] = CORE.serialize(L, A.root); const bl = new Blob([JSON.stringify(DATA)], { type: 'application/json' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = 'polvo-taller.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast('Archivo descargado'); }
  else if (a === 'imp') $('tlf').click();
  else if (a === 'wipe') { if (!b.dataset.sure) { b.dataset.sure = 1; b.classList.add('warn'); b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { delete b.dataset.sure; b.classList.remove('warn'); b.innerHTML = '🗑<i class="tx"> De cero</i>'; }, 3000); return; }
    pushUndo(); clearAll(); if (!hullsOn) hullsAll(false); save(); renderPart(); renderList(); delete b.dataset.sure; b.classList.remove('warn'); b.innerHTML = '🗑<i class="tx"> De cero</i>'; toast('Modelo como el original (se puede deshacer)'); }
  else if (a === 'refs' || a === 'notas') HOOK.panel && HOOK.panel(a);
  else if (a === 'cloud') { const c = $('tlc'); c.classList.toggle('hide'); $('tlr').classList.add('hide'); $('tln').classList.add('hide'); if (!c.classList.contains('hide')) { c.innerHTML = '<p>Cargando…</p>'; renderCloud(); } }
  else if (a === 'exit') { location.href = location.pathname; }
  else if (a === 'refresh') actualizar();
  else if (a === 'tfold') UI.classList.toggle('tfold'); else if (a === 'pfold') UI.classList.toggle('pfold'); });
$('tlf').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const D = JSON.parse(await f.text()); if (!D || D.v !== 1 || !D.m) throw 0; pushUndo(); clearAll(); const r = CORE.load(L, D.m[MODEL], A.root); applyView(); DATA = D; if (DATA.on == null) DATA.on = true; $('tlon').checked = !!DATA.on; save(); renderPart(); renderList(); toast(r === -1 ? '⚠ El archivo es de otra versión del modelo' : 'Importado'); } catch (err) { toast('⚠ Ese archivo no es del Taller'); } e.target.value = ''; };

/* ---------- equipo: tu taller va con tu cuenta; los espacios compartidos se editan en vivo entre los que están dentro ----------
   - Mi taller: lo de siempre (se ve en tu juego si "Usar en el juego"); además se guarda en tu cuenta y se recupera en otro aparato.
   - Espacio: lo que cualquiera cambia llega a los demás al momento (pieza a pieza: si tú tocas la mochila y él la cabeza, se juntan).
     No toca tu taller ni tu juego hasta que pulsas "Llevar a mi taller". */
function applyData(D) { clearAll(); const r = CORE.load(L, D && D.m && D.m[MODEL], A.root); if (SEL.o && !SEL.o.parent) select(null); applyView(); if (WIRE.on) wire(true); if (!hullsOn) hullsAll(false); renderPart(); renderList(); return r; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let mioT = 0; function subirMio() { const c = NUBE.cuenta(); if (!c || ESP) return; clearTimeout(mioT); mioT = setTimeout(() => NUBE.guardarMio('taller', DATA).catch(() => {}), 4000); }
/* al abrir: si este aparato no tiene nada del Taller pero tu cuenta sí, se trae */
if (NUBE.cuenta() && !localStorage.getItem(CORE.KEY)) NUBE.mio('taller').then(r => { if (r && r.data && r.data.m && !ESP && !localStorage.getItem(CORE.KEY)) { DATA = r.data; if (DATA.on == null) DATA.on = true; localStorage.setItem(CORE.KEY, JSON.stringify(DATA)); applyData(DATA); $('tlon').checked = !!DATA.on; toast('Tu taller, traído de tu cuenta'); } }).catch(() => {});

/* en vivo por parches: solo se manda lo que cambió, pieza a pieza ({o,g}: piezas, {a}: formas por id). El servidor los junta.
   ESP.base = cómo está el espacio en el servidor (lo último sabido). Lo tuyo sin mandar manda sobre lo que llega hasta que se envía. */
const ser = () => CORE.serialize(L, A.root), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), cl = x => JSON.parse(JSON.stringify(x == null ? null : x));
function diff(B, C) { B = B || {}; C = C || {}; const P = {}; let any = false;
  for (const f of ['o', 'g']) { const b = B[f] || {}, c = C[f] || {}; for (const k of new Set([...Object.keys(b), ...Object.keys(c)])) if (!eq(b[k], c[k])) { (P[f] = P[f] || {})[k] = c[k] === undefined ? null : c[k]; any = true; } }
  const by = x => Object.fromEntries((x || []).map(s => [s.id, s])), ba = by(B.a), ca = by(C.a);
  for (const k of new Set([...Object.keys(ba), ...Object.keys(ca)])) if (!eq(ba[k], ca[k])) { (P.a = P.a || {})[k] = ca[k] === undefined ? null : ca[k]; any = true; }
  if (C.n != null && C.n !== B.n) { P.n = C.n; any = true; } return any ? P : null; }
function aplicar(M, P) { M = cl(M) || {}; for (const f of ['o', 'g']) { M[f] = M[f] || {}; for (const [k, v] of Object.entries(P[f] || {})) { if (v === null) delete M[f][k]; else M[f][k] = v; } }
  if (P.a) { const by = Object.fromEntries((M.a || []).map(x => [x.id, x])); for (const [k, v] of Object.entries(P.a)) { if (v === null) delete by[k]; else by[k] = v; } M.a = Object.values(by); }
  if (P.n != null) M.n = P.n; return M; }
function espEnviar() { if (!ESP || !ESP.base) return; const P = diff(ESP.base, ser()); if (P) { ESP.canal.enviar(P); ESP.base = aplicar(ESP.base, P); } stat('👥 En vivo ✓'); }
function espLlega(P, autor) { if (P && P.refs) { const r = Object.fromEntries(Object.entries(P.refs).filter(([k]) => !k.startsWith('esf:'))); if (ESP && HOOK.refs && Object.keys(r).length) HOOK.refs(r, autor); } if (!ESP || !ESP.base || !P || !['o', 'g', 'a', 'n'].some(k => P[k] != null)) return; /* lo del laboratorio de escenarios no toca el taller */ if (stroke) { ESP.cola.push([P, autor]); return; } /* mientras pintas o esculpes, se espera a que acabes */
  const cur = ser(), mine = diff(ESP.base, cur) || {}; ESP.base = aplicar(ESP.base, P);
  const Q = cl(P); for (const f of ['o', 'g', 'a']) if (Q[f] && mine[f]) for (const k of Object.keys(mine[f])) delete Q[f][k];
  const next = aplicar(cur, Q); if (!eq(next, cur)) applyData({ m: { [MODEL]: next } });
  if (diff(ESP.base, ser()) && !saveT) save();
  if (autor) toast(`✏️ ${autor} ha cambiado algo`); }
setInterval(() => { if (ESP && ESP.cola.length && !stroke) { const q = ESP.cola.splice(0); for (const [p, a] of q) espLlega(p, a); } }, 250);
function abrirEspacio(e) { const enEsp = !!ESP; if (ESP) cerrarEspacio(true); clearTimeout(saveT); saveT = 0;
  if (!enEsp) { DATA.m[MODEL] = ser(); try { localStorage.setItem(CORE.KEY, JSON.stringify(DATA)); } catch (err) {} }
  UNDO.length = 0; REDO.length = 0; syncTop();
  ESP = { id: e.id, nombre: e.nombre, invit: e.invit, base: null, gente: [], estado: 'conectando', cola: [] };
  /* al (re)conectar llega el espacio entero: si tenías algo sin mandar, se manda encima */
  ESP.canal = NUBE.canal(e.id, { doc: d => { if (!ESP) return; const S = Object.assign({ n: L.length, o: {}, g: {}, a: [] }, d && d.m && d.m[MODEL]), mine = ESP.base ? diff(ESP.base, ser()) : null;
      ESP.doc = d || null; HOOK.doc && HOOK.doc(d); ESP.base = S; const next = mine ? aplicar(S, mine) : S; if (!eq(next, ser())) applyData({ m: { [MODEL]: next } }); if (mine && !ESF.on) save(); stat('👥 En vivo ✓'); { ESP.esfH = {}; for (const [k, v] of Object.entries((d && d.refs) || {})) if (k.startsWith('esf:') && v) ESP.esfH[k] = v.h; clearTimeout(esfT); esfT = setTimeout(esfMandar, 1500); } },
    patch: espLlega,
    gente: g => { if (ESP) { ESP.gente = g; marca(); } }, estado: t => { if (ESP) { ESP.estado = t; marca(); if (t === 'fuera') { toast('Ya no estás en ese espacio'); cerrarEspacio(); } } } });
  urlEsp(e.id); marca(); renderCloud(); toast(`👥 Entraste en «${e.nombre}»: en vivo. Toca 👥 arriba para invitar o volver`); }
/* la dirección recuerda en qué taller estás: al recargar vuelves al mismo */
function urlEsp(id) { try { const u = new URL(location.href); if (id) u.searchParams.set('esp', id); else u.searchParams.delete('esp'); history.replaceState(null, '', u); } catch (e) {} }
function cerrarEspacio(sinCargar) { if (!ESP) return; clearTimeout(saveT); saveT = 0; espEnviar(); ESP.canal.cerrar(); ESP = null; HOOK.cierra && HOOK.cierra(); UNDO.length = 0; REDO.length = 0; syncTop();
  if (!sinCargar) { DATA = store(); DATA.m = DATA.m || {}; applyData(DATA); stat('🏠 Tu taller'); urlEsp(''); } marca(); renderCloud(); }
function marca() { const b = UI.querySelector('[data-a=cloud]'); if (b) { b.innerHTML = ESP ? `👥<i class="tx"> ${esc(ESP.nombre)}</i> ${ESP.estado === 'en vivo' ? '🟢' : '🟠'}${ESP.gente.length ? ' ' + ESP.gente.length : ''}` : `☁<i class="tx"> Equipo</i>`;
    b.title = ESP ? `Espacio compartido «${ESP.nombre}» · ${ESP.estado}${ESP.gente.length ? ' · Dentro: ' + ESP.gente.join(', ') : ''} · toca para invitar o volver a tu taller` : 'Equipo: espacios compartidos'; }
  $('tlv').classList.add('hide'); /* sin cartel en medio: el estado va en el botón de arriba y lo demás en su panel */ }
let HIST = null;
async function renderCloud(msg) { const box = $('tlc'); if (box.classList.contains('hide')) return; const c = NUBE.cuenta();
  if (!c) { box.innerHTML = `<h3>☁ Equipo</h3><p>Para trabajar con otros entra con tu cuenta desde el menú principal (👤).</p><div class="r"><button id="tcx">Cerrar</button></div>`; $('tcx').onclick = () => box.classList.add('hide'); return; }
  let E = []; try { E = (await NUBE.yo()).espacios || []; } catch (e) { box.innerHTML = `<h3>☁ Equipo</h3><p>⚠ ${esc(e.message)}</p><div class="r"><button id="tcx">Cerrar</button></div>`; $('tcx').onclick = () => box.classList.add('hide'); return; }
  const H = ESP && HIST === ESP.id ? await NUBE.historial(ESP.id).catch(() => []) : null;
  box.innerHTML = `<h3>☁ Equipo</h3><p>Eres <b>${esc(c.nick)}</b>. Ahora trabajas en: <b>${ESP ? '👥 ' + esc(ESP.nombre) : '🏠 tu taller'}</b></p>
   ${ESP ? `<div class="pf"><b>👥 ${esc(ESP.nombre)}</b><p>${ESP.estado === 'en vivo' ? '🟢 en vivo' : '🟠 ' + esc(ESP.estado)}${ESP.gente.length ? ' · Dentro: ' + ESP.gente.map(esc).join(', ') : ''}</p><p>Código de invitación:</p><div style="font:700 18px ui-monospace,Menlo,monospace;letter-spacing:2px;user-select:all;-webkit-user-select:all">${esc(ESP.invit || '…')}</div>
     <div class="r"><button id="tcic">📋 Copiar código</button><button id="tcis">📤 Mandar invitación</button></div>
     <div class="r"><button id="tcm" class="on">✔ Llevar a mi taller</button><button id="tch">🕘 Historial</button><button id="tcv">📌 Guardar versión</button><button id="tcq">🏠 Volver a mi taller</button></div>
     ${H ? (H.length ? H.map(h => `<div class="hv"><span>${NUBE.hace(h.ts)} · ${esc(h.autor)}${h.nota ? ' · ' + esc(h.nota) : ''}</span><button data-n="${h.n}">↺ Usar</button></div>`).join('') : '<p>Sin versiones todavía</p>') : ''}</div>` : ''}
   <div class="pf"><b>Espacios compartidos</b><p>Lo que hagáis dentro se ve en vivo solo entre vosotros. A tu juego no llega hasta que pulses "Llevar a mi taller".</p>
     ${E.map(e => `<div class="hv"><span>${ESP && ESP.id === e.id ? '🟢 ' : ''}${e.ajeno ? '👑 ' : ''}${esc(e.nombre)} · ${e.ajeno ? 'de ' + esc(e.gente || 'nadie') : `${e.n} ${e.n === 1 ? 'persona' : 'personas'}`}</span>${ESP && ESP.id === e.id ? '' : `<button data-esp="${e.id}">Entrar</button>`}</div>`).join('') || '<p>Todavía no estás en ningún espacio.</p>'}
     <input type="text" id="tcj" placeholder="Código de invitación (XXXX-XXXX)" maxlength="12"><div class="r"><button id="tcjb">🔑 Unirme</button></div>
     ${NUBE.esEquipo(c) ? `<input type="text" id="tcn" placeholder="Nombre del espacio nuevo" maxlength="40"><div class="r"><button id="tcnb">➕ Crear espacio</button></div>` : ''}</div>
   <p id="tcmsg">${esc(msg || '')}</p><div class="r"><button id="tcx">Cerrar</button></div>`;
  const q = id => box.querySelector('#' + id), say = t => { q('tcmsg').textContent = t; };
  q('tcx').onclick = () => box.classList.add('hide');
  box.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
  box.querySelectorAll('[data-esp]').forEach(b => b.onclick = () => { const e = E.find(x => x.id === b.dataset.esp); if (e) abrirEspacio(e); });
  q('tcjb').onclick = async () => { try { const e = await NUBE.unirse(q('tcj').value); abrirEspacio(Object.assign({}, e, { invit: q('tcj').value.toUpperCase() })); } catch (e) { say('⚠ ' + e.message); } };
  if (q('tcnb')) q('tcnb').onclick = async () => { const n = q('tcn').value.trim(); if (!n) return say('Ponle un nombre'); try { const e = await NUBE.crearEspacio(n); abrirEspacio(e); } catch (e) { say('⚠ ' + e.message); } };
  if (ESP) {
    q('tcic').onclick = async () => { say((await NUBE.copiar(ESP.invit || '')) ? '✔ Código copiado: ' + ESP.invit : 'Mantén pulsado el código para copiarlo'); };
    q('tcis').onclick = async () => { const r = await NUBE.mandarInvitacion(ESP); say(r === 'copiado' ? '✔ Invitación copiada: pégala en WhatsApp o donde quieras' : r === 'enviado' ? '✔ Invitación enviada' : r === 'no' ? 'Mantén pulsado el código para copiarlo' : ''); };
    q('tcq').onclick = () => { cerrarEspacio(); toast('De vuelta en tu taller'); };
    q('tch').onclick = () => { HIST = HIST === ESP.id ? null : ESP.id; renderCloud(); };
    q('tcv').onclick = async () => { espEnviar(); try { await NUBE.guardarVersion(ESP.id, ''); toast('📌 Versión guardada'); if (HIST) renderCloud(); } catch (e) { say('⚠ ' + e.message); } };
    q('tcm').onclick = () => { const b = q('tcm'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro? Cambia tu taller'; b.classList.add('warn'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = '✔ Llevar a mi taller'; b.classList.remove('warn'); } }, 3000); return; }
      const mine = store(); mine.m = mine.m || {}; localStorage.setItem('polvo-taller-antes', JSON.stringify(mine)); mine.m[MODEL] = ser(); if (mine.on == null) mine.on = true; mine.v = 1; localStorage.setItem(CORE.KEY, JSON.stringify(mine)); DATA = mine;
      NUBE.guardarMio('taller', mine).catch(() => {}); toast('✔ Copiado a tu taller (lo anterior quedó guardado aparte)'); renderCloud(); };
    box.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => { try { const v = await NUBE.version(ESP.id, +b.dataset.n); pushUndo(); applyData(v.data); save(); toast('↺ Versión recuperada (se puede deshacer)'); } catch (e) { say('⚠ ' + e.message); } });
  }
}

/* ---------- formas nuevas ---------- */
/* de qué pieza se cuelga: el grupo que se mueve con esa pieza (cabeza, mochila, tapa, zapatilla, cuerpo…) */
function holderOf(o) { if (VIEW.k === 'acc') return VIEW.acc.holder(); if (CORE.isAdd(o)) return o.parent; let p = o.isMesh ? o.parent : o; return p || A.root; }
function placeShape(par, wp, wn, r) { par.updateMatrixWorld(true); const inv = par.matrixWorld.clone().invert(), sc = par.matrixWorld.getMaxScaleOnAxis() || 1, rl = r / sc,
    lp = wp.clone().applyMatrix4(inv), ln = wn.clone().transformDirection(inv).normalize(); lp.addScaledVector(ln, -rl * .35);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ln), sp = { id: CORE.nextShapeId(), t: BR.st, r: +rl.toFixed(3), c: parseInt(BR.scol.slice(1), 16), p: lp.toArray().map(v => +v.toFixed(3)), q: q.toArray().map(v => +v.toFixed(4)) };
  return CORE.makeShape(sp, par); }
function addShapeAt(h) { pushUndo(); const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : V(0, 1, 0), par = holderOf(h.object), m = placeShape(par, h.point, n, BR.r);
  if (BR.sym) { const q = A.root.worldToLocal(h.point.clone()); if (Math.abs(q.x) > .5) { q.x = -q.x; const wp = A.root.localToWorld(q), ln = n.clone().transformDirection(A.root.matrixWorld.clone().invert()); ln.x = -ln.x; const wn = ln.transformDirection(A.root.matrixWorld);
    const tp = VIEW.k === 'acc' ? par : (twin(par) || par); placeShape(tp, wp, wn, BR.r); } }
  applyView(); if (WIRE.on) wire(true); if (!hullsOn) hullsAll(false); select(m); save(); toast('Forma añadida: esculpe, pinta o muévela'); }
function delShape(m) { pushUndo(); if (SEL.o === m || (SEL.o && CORE.isAdd(SEL.o) && !SEL.o.parent)) select(null); CORE.removeShape(m); if (SEL.o && !visibleChain(SEL.o)) select(null); if (WIRE.on) wire(true); renderList(); renderPart(); save(); toast('Forma borrada (se puede deshacer)'); }

/* ---------- accesorios: lo que el personaje lleva puesto se puede trabajar suelto ----------
   la mochila (bolsa, tapa, boca y correas) se ve sola para esculpirla, pintarla o añadirle formas; lo que se hace se guarda con el alien
   y se ve puesto, enganchado en su sitio. "Alien sin accesorios" enseña el cuerpo sin la mochila */
const ACC = [{ id: 'mochila', name: 'Mochila', sola: 'sola', roots: () => [A.pack, ...VAR.piezas('mochila'), ...A.UB.children.filter(o => o.isMesh && ((o.material.color && (o.userData.tlC0 ?? o.material.color.getHex()) === g.C.red) || (A.strapG && A.strapG.includes(o.geometry))))], holder: () => A.pack },
  /* zapatos: los de ahora y el diseño de calzado que esté puesto (✨ Diseños cambia cuál se ve, también aislados) */
  { id: 'zapatos', name: 'Zapatos', ico: '👟', sola: 'solos', roots: () => [...A.shoes, ...VAR.piezas('calzado')], holder: () => A.shoes[0] }];
const VIEW = { k: 'full', acc: null };
const inAcc = (o, acc) => { const R = acc.roots(); for (let p = o; p && p !== A.root; p = p.parent) if (R.includes(p)) return true; return false; };
const inView = o => VIEW.k === 'full' ? true : VIEW.k === 'bare' ? !ACC.some(a => inAcc(o, a)) : inAcc(o, VIEW.acc);
const HIDEL = 7;
function applyView() { for (const o of [...ALL(), ...VAR.mallas()]) { if (!o.isMesh) continue; const on = VIEW.puesto || inView(o); o.traverse(c => { if (c === o || CORE.isHull(c) || c.userData.tlOv) { c.layers.set(on ? g.L_ALIEN : HIDEL); /* lo escondido tampoco hace sombra */ if (c.userData.tlCS == null) c.userData.tlCS = c.castShadow; c.castShadow = on ? c.userData.tlCS : false; } }); } }
/* la rana y la esfera, con el alien al lado; un accesorio suelto, puesto en el alien: para ver su tamaño */
function sueltoJunto() { if (ESF.on) { const on = !A.root.visible; ESF.junto(on ? -34 : 0); A.root.visible = on; const p = A.root.getWorldPosition(V()); OR.follow = false; OR.t = on ? { tx: p.x - 15, ty: (A.ry ?? 0) + 24, tz: p.z, dist: 140 * Math.max(1, 1 / TC.aspect), pitch: .1, yaw: frontYaw() + .15 } : { tx: p.x, ty: (A.ry ?? 0) + (ESF === RANA ? 10 : ESF.R * 1.4), tz: p.z, dist: ESF.R * 7, pitch: .15, yaw: OR.yaw }; return; }
  if (VIEW.puesto) return setView('acc:' + VIEW.acc.id); VIEW.puesto = true; applyView(); OR.follow = false; OR.t = { tx: P.x, ty: (A.ry ?? 0) + 22, tz: P.y, dist: 115 * Math.max(1, .8 / TC.aspect), pitch: .15, yaw: frontYaw() + (VIEW.acc.id === 'mochila' ? Math.PI * .8 : .5) }; }
function setView(v) { VIEW.puesto = false; VIEW.k = v === 'full' || v === 'bare' ? v : 'acc'; VIEW.acc = VIEW.k === 'acc' ? ACC.find(a => a.id === v.slice(4)) : null; applyView();
  if (SEL.o && !inView(SEL.o)) select(null); if (VIEW.k === 'acc') { setAnim('idle'); select(null); const R = VIEW.acc.roots(), b = new THREE.Box3(); for (const o of R) b.union(new THREE.Box3().setFromObject(o, true)); const c = b.getCenter(V()); OR.follow = false; OR.t = { tx: c.x, ty: c.y, tz: c.z, dist: b.getSize(V()).length() * 1.7, yaw: frontYaw() + Math.PI * .8, pitch: .25 }; }
  else { OR.follow = true; OR.t = { tx: P.x, ty: (A.ry ?? 0) + 18, tz: P.y, dist: 105 }; }
  renderList(); renderPart(); syncBottom(); toast(VIEW.k === 'acc' ? `${VIEW.acc.ico || '🎒'} ${VIEW.acc.name} ${VIEW.acc.sola}: lo que hagas se queda puesto en el alien` : VIEW.k === 'bare' ? 'Alien sin accesorios' : 'Alien completo'); }

/* ---------- ratón y dedos ---------- */
const PTR = new Map(); let gest = null, stroke = null, hover = null;
const isBrush = () => !['pick', 'shape', 'erase', 'nota'].includes(BR.tool);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); e.stopImmediatePropagation(); OR.dist *= Math.exp(e.deltaY * .0012); OR.t = null; }, { capture: true, passive: false });
cv.addEventListener('pointerdown', ev => { ev.stopImmediatePropagation(); ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
  if (ev.isPrimary) { PTR.clear(); gest = null; stroke = null; }
  const q = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, b: ev.button, sh: ev.shiftKey, moved: false }; PTR.set(ev.pointerId, q);
  if (PTR.size === 2) { stroke = null; const [a, b] = [...PTR.values()]; gest = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return; }
  const h0 = isBrush() && ev.button === 0 && !ev.shiftKey ? pick(ev.clientX, ev.clientY) : null;
  /* la pincelada se queda en la pieza donde empezó (y su pareja con simetría), aunque luego pase por encima de otra */
  if (h0) { OR.t = null; /* la cámara se queda quieta durante el trazo */ pushUndo(); stroke = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), tg: BR.only ? strokeTargets(h0.object) : null }; q.brush = true; if (dragTool()) dragStart(h0); } }, { capture: true });
const onMove = ev => { hover = { x: ev.clientX, y: ev.clientY }; const q = PTR.get(ev.pointerId); if (!q) return; const dx = ev.clientX - q.x, dy = ev.clientY - q.y; q.x = ev.clientX; q.y = ev.clientY;
  if (Math.hypot(q.x - q.x0, q.y - q.y0) > 5) q.moved = true;
  if (stroke && stroke.id === ev.pointerId) { stroke.x = ev.clientX; stroke.y = ev.clientY; return; }
  if (!q.moved) return; OR.t = null;
  if (PTR.size >= 2 && gest) { const [a, b] = [...PTR.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; OR.dist *= gest.d / Math.max(1, d); pan(cx - gest.cx, cy - gest.cy); gest.d = d; gest.cx = cx; gest.cy = cy; return; }
  if (q.b === 1 || q.sh) pan(dx, dy); else { OR.yaw -= dx * .007; OR.pitch += dy * .006; } };
cv.addEventListener('pointermove', ev => { ev.stopImmediatePropagation(); onMove(ev); }, { capture: true });
const onUp = ev => { const q = PTR.get(ev.pointerId); if (!q) return; PTR.delete(ev.pointerId); if (PTR.size < 2) gest = null;
  if (stroke && stroke.id === ev.pointerId) { if (stroke.dg) { stroke.x = ev.clientX; stroke.y = ev.clientY; dragStep(); } /* el último tramo del arrastre también cuenta */ stroke = null; save(); renderListSoon(); return; }
  if (!q.moved && !q.brush && q.b === 0 && BR.tool === 'pick') { const h = pick(ev.clientX, ev.clientY); if (GAL.obj) { if (h) toast(GAL.name + ' · para pedir un cambio: 📝 Nota para Claude'); } else if (ESF.on) { if (h) toast((h.object.userData.nombre || ESF.nombre) + ' · elige un pincel para trabajarla, o 📝 Nota para Claude'); } else select(h ? h.object : null); }
  else if (!q.moved && q.b === 0 && BR.tool === 'shape' && ESF.on) toast('Aquí, saca la forma con los pinceles 🫧 🔨 〰️');
  else if (!q.moved && q.b === 0 && BR.tool === 'shape') { const h = pick(ev.clientX, ev.clientY); if (h) addShapeAt(h); else toast('Toca el modelo para poner la forma'); }
  else if (!q.moved && q.b === 0 && BR.tool === 'nota') { const h = pick(ev.clientX, ev.clientY); HOOK.tap && HOOK.tap(h); }
  else if (!q.moved && q.b === 0 && BR.tool === 'erase' && ESF.on) toast('Aquí no hay formas añadidas que borrar');
  else if (!q.moved && q.b === 0 && BR.tool === 'erase') { const h = pick(ev.clientX, ev.clientY); if (h && CORE.isAdd(h.object)) delShape(h.object); else if (h) toast('Esa pieza es del modelo: solo se borran las formas añadidas'); } };
cv.addEventListener('pointerup', ev => { ev.stopImmediatePropagation(); onUp(ev); }, { capture: true });
cv.addEventListener('pointercancel', ev => { ev.stopImmediatePropagation(); PTR.delete(ev.pointerId); stroke = null; gest = null; }, { capture: true });
cv.addEventListener('pointerleave', () => { hover = null; });
function pan(dx, dy) { const k = OR.dist * .0016, c = Math.cos(OR.yaw), s = Math.sin(OR.yaw); OR.tx += (-dx * c) * k; OR.tz += (dx * s) * k; OR.ty += dy * k; OR.follow = false; syncBottom(); }
addEventListener('keydown', e => { if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return; e.stopImmediatePropagation();
  const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (k === '[' || k === ']') { BR.r = Math.max(.4, Math.min(14, BR.r * (k === ']' ? 1.15 : 1 / 1.15))); saveUI(); renderTools(); return; }
  if (k === 'f') frameSel(); else if (k === 'escape') select(null); else if (k === ' ') { e.preventDefault(); LAB.paused = !LAB.paused; syncBottom(); }
  else if (/^[1-9]$/.test(k)) { BR.tool = TOOLS[+k - 1][0]; saveUI(); renderTools(); } }, true);
addEventListener('keyup', e => { if (!(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) e.stopImmediatePropagation(); }, true);

/* ---------- cada fotograma ---------- */
let lastT = performance.now();
function tick(dt, rdt) { if (ESF.paso) ESF.paso(rdt || .016); vivoPaso(rdt || .016); labPaso(dt); animTick(); labInfo(); VAR.paso(Math.min(.05, rdt || .016), TC, LAB.lidOpen || (g.ITEMS.lid || 0) > .25 || !!(A.bgN && A.bgN.w > .5 && A.bgN.c('MOU') > .3)); cam.x = P.x; cam.y = P.y; camTick(Math.min(.05, rdt || .016)); for (const m of SEL.ov) { m.material.opacity = .18 + .14 * Math.sin(performance.now() / 260); } }
/* después de que el juego coloca el modelo (y se aplican los cambios del taller): pincel y aro */
window.__tpost = () => { CORE.post(); if (ESF.tras) ESF.tras(); const now = performance.now(), dt = Math.min(.05, (now - lastT) / 1000); lastT = now; A.root.updateMatrixWorld(true);
  const pt = stroke || ((isBrush() || BR.tool === 'shape') && hover && !PTR.size ? hover : null); const h = pt ? (stroke && stroke.tg ? pick(pt.x, pt.y, stroke.tg) : pick(pt.x, pt.y)) : null;
  if (h && (isBrush() || BR.tool === 'shape')) { const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : V(0, 1, 0); RING.position.copy(h.point).addScaledVector(n, .05); RING.lookAt(h.point.clone().add(n)); RING.scale.setScalar(entera() ? 2.5 : BR.r); RING.visible = true;
    RING.material.color.set(BR.tool === 'shape' ? BR.scol : BR.tool === 'paint' ? BR.col : BR.tool === 'down' || BR.tool === 'flat' || BR.tool === 'unpaint' ? 0x6ab0ff : 0xff8a2a); } else RING.visible = false;
  ejePaso(h);
  if (stroke && stroke.dg) { dragStep(); RING.position.copy(stroke.pc); RING.quaternion.copy(TC.quaternion); RING.scale.setScalar(entera() ? 2.5 : BR.r); RING.visible = true; }
  else if (stroke && h && !dragTool()) brushApply(h, dt); HOOK.frame && HOOK.frame(); };

/* ---------- arranque ---------- */
renderTools(); renderList(); renderPart(); syncBottom(); syncTop();
/* los lados (izq./der.) se miden con el modelo ya colocado: se vuelven a nombrar al poco de empezar */
setTimeout(() => { NAME.clear(); nameParts(); renderList(); renderPart(); }, 700); view('front'); OR.yaw = OR.t.yaw; OR.pitch = OR.t.pitch; OR.t = null;
stat(loaded === -1 ? '⚠ Lo guardado era de otra versión del modelo' : loaded ? 'Cambios cargados ✓' : 'Sin cambios todavía');
/* si se eligió un espacio compartido antes de entrar (menú → Taller), se abre directamente */
{ const id = new URLSearchParams(location.search).get('esp'); if (id) { const c = NUBE.cuenta(), E0 = (c && c.espacios || []).find(x => x.id === id);
    if (E0) abrirEspacio(E0); /* con lo recordado se entra al momento; luego se comprueba que sigues dentro */
    (c ? NUBE.yo() : Promise.reject(new Error('sin cuenta'))).then(y => { const e = (y.espacios || []).find(x => x.id === id); if (!e) { if (ESP) cerrarEspacio(); else urlEsp(''); toast('Ese espacio ya no está: estás en tu taller'); } else if (!ESP) abrirEspacio(e); })
      .catch(() => { if (!ESP) { urlEsp(''); toast('Sin conexión: estás en tu taller'); } }); } }
import('./taller-plus.js?v=' + ((document.getElementById('verv') || {}).textContent || '')).then(m => { window.__tplus = m.montar({ THREE, g, A, TC, OR, cv, $, UI, toast, esc, NUBE, HOOK, MODEL, view, select, nm, shown, ALL, L, KEEP,
  ESP: () => ESP, varClave: o => VAR.clave(o), varObj: c => VAR.porClave(c), notaModelo: () => GAL.k ? 'valle:' + GAL.k : MODEL, gal: () => GAL.obj, vista: () => GAL.k ? 'v:' + GAL.k : ESF.on ? ESF.vista : VIEW.k === 'acc' ? 'acc:' + VIEW.acc.id : VIEW.k, setVista: elegirModelo, anim: () => ANIM.mode, setTool: t => { BR.tool = t; saveUI(); renderTools(); } }); }).catch(e => console.warn('taller+', e));
LISTO = true;
window.__taller = { RANA, BOLA, GAL, VAR, elegirModelo, NUBE, renderCloud, abrirEspacio, cerrarEspacio, diff, aplicar, get ESP() { return ESP; }, setView, addShapeAt, delShape, ALL, nFollow, CORE, L, NAME, TC, pick, brushApply, select, BR, OR, ANIM, setAnim, view, undo, redo, save, nm };
if (window.__warm) { window.__warm(); setTimeout(window.__warm, 4000); }   /* sombreadores listos de una vez: sin tirones al cambiar de vista o de diseño */
