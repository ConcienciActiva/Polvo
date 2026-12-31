// ============================================================
//  ARENA DE COMBATE (?arena): campo de pruebas para la pelea y la acción. Solo para el equipo; no guarda partida.
//  Se eligen criaturas, se prueban movimientos y se mira en cámara lenta. El motor está en pelea.js y las criaturas en pelea-criaturas.js.
// ============================================================
const g = window.__game, THREE = g.THREE, P = g.P, cam = g.cam, v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now());
const { pelea, NUM } = await import('./pelea.js' + v), { criaturas } = await import('./pelea-criaturas.js' + v);
const R0 = 340, sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, h2 = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };

/* ---------- vaciar el mundo y montar la arena ---------- */
for (const h of g.ANI.herds) for (const a of h.list) a.m.parent && a.m.parent.remove(a.m); g.ANI.herds.length = g.ANI.list.length = 0; g.ANI.home = []; g.ANI.cd = 1e9;
for (const o of g.scene.children) if (!(o.userData.keep || o === g.AL.root || o.isLight || o.isCamera || o === g.SHD.shell)) o.visible = false;
g.OBJ.splice(0); g.DNAV.b = null; if (g.NAV) g.NAV.ok = false;
/* suelo llano con el borde levantado; muy suave en medio para que el terreno no estorbe */
const alt = (x, z) => { const r = Math.hypot(x, z); return 1.2 * Math.sin(x * .021) * Math.cos(z * .024) + 34 * sst(R0 + 6, R0 + 120, r); };
window.__labH = alt; g.setWalk(R0 - 8);
{ const geo = new THREE.CircleGeometry(900, 96, 0, Math.PI * 2), N = 74, rad = 120, pos = [], col = [], ix = [], c = new THREE.Color(), a0 = new THREE.Color(0xcfae7c), a1 = new THREE.Color(0x86ad58), a2 = new THREE.Color(0xb9955f); geo.dispose();
  for (let j = 0; j <= N; j++) for (let i = 0; i < rad; i++) { const r = Math.pow(j / N, 1.25) * 900, a = i / rad * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, alt(x, z), z); const b = 230 + 26 * Math.sin(a * 5) + 16 * Math.sin(a * 11 + 2); c.copy(a0).lerp(a2, .55 * h2(i, j) * .5 + .28 * (Math.sin(x * .05) * Math.sin(z * .06) * .5 + .5)).lerp(a1, sst(b, b + 34, r)).multiplyScalar(.96 + .08 * h2(j, i)); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < N; j++) for (let i = 0; i < rad; i++) { const a = j * rad + i, b = j * rad + (i + 1) % rad, d = a + rad, e = b + rad; ix.push(a, b, d, b, e, d); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(ix); q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; m.userData.keep = true; m.name = 'arena'; g.scene.add(m); }
const PIED = new THREE.MeshToonMaterial({ color: 0xa79f92, gradientMap: g.GM }), MUSGO = new THREE.MeshToonMaterial({ color: 0x7f9a55, gradientMap: g.GM }), HOJA = new THREE.MeshToonMaterial({ color: 0x5f8f43, gradientMap: g.GM });
function roca(x, z, r, h, choca) { const G = new THREE.Group(), s = h2(x, z), m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), PIED), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = .84 + .3 * h2(Math.round(p.getX(i) * 9) + s * 50, Math.round(p.getY(i) * 9) + Math.round(p.getZ(i) * 9) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } m.geometry.computeVertexNormals(); m.scale.set(r * 1.08, h, r); m.position.y = h * .42; m.rotation.y = s * 6; const t = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, 1.1), MUSGO); t.scale.set(r * .66, h * .34, r * .6); t.position.y = h * 1.1; m.castShadow = m.receiveShadow = t.receiveShadow = true; G.add(m, t); G.position.set(x, alt(x, z), z); G.userData.keep = true; g.scene.add(G); if (choca) g.OBJ.push({ x, y: z, r: r * .95, alto: h * 1.3 }); return G; }
for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832 + h2(i, 1) * .08, r = R0 + 18 + 26 * h2(i, 2); roca(Math.cos(a) * r, Math.sin(a) * r, 17 + 13 * h2(i, 3), 20 + 26 * h2(i, 4)); }
/* cuatro peñas para cubrirse, como las columnas de la cueva */
for (const [x, z, r, h] of [[-120, -70, 17, 40], [125, -50, 15, 44], [-70, 130, 16, 38], [120, 120, 18, 42]]) roca(x, z, r, h, 1);
{ const ge = new THREE.ConeGeometry(1.5, 13, 4); ge.translate(0, 6, 0); const n = 460, m = new THREE.InstancedMesh(ge, HOJA, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = h2(i, 7) * 6.2832, r = 262 + 200 * h2(i, 8); o.position.set(Math.cos(a) * r, alt(Math.cos(a) * r, Math.sin(a) * r) - .5, Math.sin(a) * r); o.rotation.set((h2(i, 9) - .5) * .7, h2(i, 10) * 6, (h2(i, 11) - .5) * .7); o.scale.setScalar(.7 + .9 * h2(i, 12)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.userData.keep = true; m.receiveShadow = true; g.scene.add(m); }

document.getElementById('start')?.classList.remove('on'); g.startClose && g.startClose(); const tut = document.getElementById('tut'); if (tut) { tut.classList.remove('on'); tut.style.display = 'none'; } document.body.classList.add('lab', 'arena');
Object.assign(P, { x: 0, tx: 0, y: 60, ty: 60, path: null, act: null, freeze: 0, sit: 0, sitK: 0, sleep: 0, yaw: Math.PI, tyaw: Math.PI }); cam.x = 0; cam.y = 20; cam.z = cam.tz = .95;

/* ---------- pelea ---------- */
const ENE = [], cfg = { quietos: false, ts: 1, cajas: false, turno: e => ENE.some(o => o !== e && o.vivo && (o.st === 'avisa' || o.st === 'pica')) };   /* de uno en uno: nunca avisan dos a la vez */
const AVISO = { esquive: '¡Esquivado!', parado: 'Parado', perfecto: '¡Parada perfecta!', atrapada: '¡Al vuelo!', nada: 'No hay nada cerca que coger', sin: 'Antena sin energía', nadie: 'No hay nadie cerca que fijar', ko: 'Un respiro…', vuelve: '¡Otra vez en pie!', vida: '+1 aguante' };
const PE = pelea({ THREE, g, ENE, avisa: k => AVISO[k] && dice(AVISO[k], k) }), CR = criaturas({ THREE, g, PE, cfg });
const cajas = new THREE.Group(); PE.G.add(cajas); const cajaM = new THREE.MeshBasicMaterial({ color: 0xff5c5c, wireframe: true, transparent: true, opacity: .5 });
function pon(k) { if (ENE.length >= 12) return dice('Máximo 12 criaturas'); let x = 0, z = 0; for (let i = 0; i < 20; i++) { const a = P.yaw + (i % 2 ? 1 : -1) * i * .35, d = k === 'muneco' ? 85 : 135; x = P.x - Math.sin(a) * d; z = P.y + Math.cos(a) * d; if (Math.hypot(x, z) < R0 - 40 && !ENE.some(e => Math.hypot(e.x - x, e.z - z) < 40) && !g.OBJ.some(o => Math.hypot(o.x - x, o.y - z) < o.r + 26)) break; } const e = CR[k](x, z); ENE.push(e); pinta(); return e; }
function limpia() { for (const e of ENE) if (!e.fuera) e.quita(); ENE.length = 0; PE.limpia(); piedras(); pinta(); }
function piedras() { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + .4, r = 95 + 60 * h2(i, 21); PE.suelta1(Math.cos(a) * r, Math.sin(a) * r); } }

/* ---------- interfaz ---------- */
const css = document.createElement('style'); css.textContent = `
.ar{position:absolute;z-index:40;font-family:Fredoka,system-ui,sans-serif;color:#fffdf5;user-select:none;-webkit-user-select:none;touch-action:none}
.ar button{font:600 14px Fredoka,system-ui,sans-serif;color:#fffdf5;background:rgba(34,42,38,.82);border:1.5px solid rgba(255,255,255,.14);border-radius:12px;min-height:40px;padding:0 12px;cursor:pointer}
.ar button.on{background:#e8a550;color:#2c2117;border-color:transparent}.ar button:focus-visible{outline:2px solid #ffe9a8;outline-offset:2px}
#arsup{left:10px;right:10px;top:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;pointer-events:none}#arsup button{pointer-events:auto}#arsup i{width:1px;height:24px;background:rgba(255,255,255,.25)}
#arvida{left:10px;top:62px;width:210px;background:rgba(34,42,38,.72);border-radius:14px;padding:9px 12px;pointer-events:none}
#arcor{display:flex;gap:6px;margin-bottom:8px}#arcor b{width:22px;height:22px;border-radius:50%;background:#7be0b9;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18);transition:transform .2s,background .2s}#arcor b.no{background:rgba(255,255,255,.16);transform:scale(.72)}
#aren{height:10px;border-radius:6px;background:rgba(255,255,255,.16);overflow:hidden}#aren div{height:100%;width:100%;background:#ffe28a;border-radius:6px}
#arcta{font-size:12.5px;line-height:1.45;margin-top:7px;opacity:.92;font-variant-numeric:tabular-nums}
#arbot{right:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,74px);gap:8px}#arbot button{height:64px;padding:4px 2px;border-radius:18px;font-size:13px;line-height:1.15}#arbot button small{display:block;font-weight:500;font-size:11px;opacity:.75;margin-top:2px}#arbot button.p{background:#7be0b9;color:#17332a}
#ardice{left:50%;top:24%;transform:translateX(-50%);font-weight:600;font-size:22px;text-shadow:0 2px 0 rgba(40,30,20,.55),0 0 12px rgba(40,30,20,.5);opacity:0;pointer-events:none;white-space:nowrap}
#arene{left:0;top:0;pointer-events:none}#arene div{position:absolute;width:46px;height:6px;margin-left:-23px;border-radius:4px;background:rgba(30,30,30,.55);overflow:hidden}#arene div u{display:block;height:100%;background:#ff9d6e}
@media (max-width:900px),(max-height:460px){#arbot{grid-template-columns:repeat(3,60px);gap:6px}#arbot button{height:54px;font-size:12px}#arsup{gap:4px}#arsup i{display:none}#arsup button{min-height:36px;padding:0 7px;font-size:12px}#arbot small{display:none!important}#arvida{width:150px;top:54px}#arcta{display:none}}`; document.head.appendChild(css);
const host = document.getElementById('game') || document.body, div = (id, h = '') => { const d = document.createElement('div'); d.id = id; d.className = 'ar'; d.innerHTML = h; host.appendChild(d); return d; };
const sup = div('arsup', `<button data-a="muneco">🎯 Muñeco</button><button data-a="murcielago">🦇 Murciélago</button><button data-a="gusano">🪱 Gusano</button><button data-a="limpia">Vaciar</button><i></i><button data-a="quietos">No atacan</button><button data-a="auto">Chispa auto</button><button data-a="infinita">Sin daño</button><i></i><button data-a="t.25">¼</button><button data-a="t.5">½</button><button data-a="t1">1×</button><button data-a="cajas">Zonas</button><i></i><button data-a="salir">Salir</button>`);
const ACC = [['fijar', 'Fijar', 'F o clic'], ['chispa', 'Chispa', 'J'], ['destello', 'Destello', 'K · mantén: onda'], ['tele', 'Mover', 'U'], ['escudo', 'Escudo', 'L · mantén'], ['esquivar', 'Esquivar', 'Espacio o doble clic']];
const bot = div('arbot', ACC.map(([k, n, t]) => `<button data-k="${k}">${n}<small>${t}</small></button>`).join('')), vida = div('arvida', '<div id="arcor" role="img" aria-label="Aguante"></div><div id="aren" role="img" aria-label="Energía de la antena"><div></div></div><div id="arcta"></div>'), dic = div('ardice'), eneH = div('arene'); dic.setAttribute('role', 'status');
const cor = vida.querySelector('#arcor'), enB = vida.querySelector('#aren div'), cta = vida.querySelector('#arcta'); cor.innerHTML = '<b></b>'.repeat(NUM.vida);
let dT = 0; function dice(s, k) { dic.textContent = s; dic.style.color = k === 'perfecto' || k === 'atrapada' ? '#ffe28a' : '#fffdf5'; dT = 1.1; }
function pinta() { for (const b of sup.querySelectorAll('button')) { const a = b.dataset.a; const on = a === 'quietos' ? cfg.quietos : a === 'infinita' ? PE.S.infinita : a === 'auto' ? PE.S.auto : a === 'cajas' ? cfg.cajas : a[0] === 't' ? cfg.ts === +a.slice(1) : null; if (on !== null) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } } }
function hace(a) { if (CR[a]) pon(a); else if (a === 'limpia') { limpia(); PE.entero(); for (const k in PE.S.cuenta) PE.S.cuenta[k] = 0; } else if (a === 'quietos') cfg.quietos = !cfg.quietos; else if (a === 'auto') PE.S.auto = !PE.S.auto; else if (a === 'infinita') PE.S.infinita = !PE.S.infinita; else if (a === 'cajas') cfg.cajas = !cfg.cajas; else if (a[0] === 't') cfg.ts = +a.slice(1); else if (a === 'salir') location.href = location.pathname; pinta(); }
sup.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { hace(b.dataset.a); b.blur(); } });
for (const d of [sup, bot]) for (const ev of ['pointerdown', 'pointerup', 'pointermove']) d.addEventListener(ev, e => { if (e.target.closest('button')) e.stopPropagation(); });
const orden = k => k === 'fijar' ? PE.fijaCerca() : PE.pulsa(k);
for (const b of bot.children) { const k = b.dataset.k, s = e => { b.classList.remove('p'); PE.suelta(k); }; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('p'); orden(k); }); b.addEventListener('pointerup', s); b.addEventListener('pointercancel', s); b.addEventListener('contextmenu', e => e.preventDefault()); }
/* teclado: se mueve con WASD, fija al más cercano con F, pelea con J K L U y esquiva con Espacio */
const TEC = { f: 'fijar', j: 'chispa', k: 'destello', l: 'escudo', u: 'tele', ' ': 'esquivar' }, bt = k => bot.querySelector(`[data-k="${k}"]`);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; const k = TEC[e.key.toLowerCase()]; if (k) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { bt(k).classList.add('p'); orden(k); } } else if (['e', 'i', 'm', 'c'].includes(e.key.toLowerCase()) && e.key.toLowerCase() !== 'e') { e.stopImmediatePropagation(); } }, true);
addEventListener('keyup', e => { const k = TEC[e.key.toLowerCase()]; if (k) { e.stopImmediatePropagation(); bt(k).classList.remove('p'); PE.suelta(k); } }, true);
addEventListener('blur', () => { for (const a of ACC) { PE.suelta(a[0]); bt(a[0]).classList.remove('p'); } });

/* doble clic (o doble toque) en el suelo: esquiva hacia ahí. El primer clic ya lo pone a correr, así que no hay espera */
let ut = null;
/* clic (o toque) en una criatura: la fija. Se mide en pantalla, con un margen para que en el móvil no haga falta puntería */
const pa = new THREE.Vector3(), pb = new THREE.Vector3();
function criaturaEn(e) { const r = g.renderer.domElement.getBoundingClientRect(), px = v => [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top], tac = e.pointerType === 'touch' ? 20 : 13; let b = null, bd = 1e9; const esc = r.height / Math.abs((g.camera.top - g.camera.bottom) || 260);
  for (const c of ENE) { if (!c.vivo || c.oculto) continue; const h = c.alto || c.r, [ax, ay] = px(pa.set(c.x, c.y - h, c.z).project(g.camera)), [bx, by] = px(pb.set(c.x, c.y + h, c.z).project(g.camera)), vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((e.clientX - ax) * vx + (e.clientY - ay) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(e.clientX - ax - vx * u, e.clientY - ay - vy * u) - c.r * esc; if (d < tac && d < bd) { bd = d; b = c; } } return b; }
/* cuenta la que había debajo al apretar: se mueven, y al soltar ya podría no estar ahí */
let bajo = null; g.renderer.domElement.addEventListener('pointerdown', e => { const c = criaturaEn(e); bajo = c && { c, t: performance.now() }; }, true);
g.renderer.domElement.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') g.renderer.domElement.style.cursor = criaturaEn(e) ? 'crosshair' : ''; });
window.__toque = e => { const c = bajo && bajo.c.vivo && performance.now() - bajo.t < 700 ? bajo.c : criaturaEn(e); bajo = null; if (c) { ut = null; PE.fija(c); return true; } const n = performance.now(), d = ut && n - ut.t < 320 && Math.hypot(e.clientX - ut.x, e.clientY - ut.y) < 70; ut = d ? null : { t: n, x: e.clientX, y: e.clientY }; if (!d) return false; PE.esquivaA(g.CTL.mode === 'tap' ? g.groundAtH(e) : null); return true; };

/* ---------- bucle ---------- */
const pv = new THREE.Vector3(); let zT = 0, ult = '';
function tick(dt, rdt) { PE.tick(dt); for (const e of [...ENE]) { e.tick(dt); if (e.k !== 'gusano' || e.vivo) e.brilla(dt); if (e.fuera) ENE.splice(ENE.indexOf(e), 1); }
  /* la cámara se abre y se corre hacia donde está el peligro, para verlo venir */
  let cx = 0, cz = 0, n = 0, far = 0; for (const e of ENE) if (e.vivo && e.k !== 'muneco') { const d = Math.hypot(e.x - P.x, e.z - P.y); if (d < 260) { cx += e.x - P.x; cz += e.z - P.y; n++; far = Math.max(far, d); } } if (n) { cx = cx / n * .3; cz = cz / n * .3; const l = Math.hypot(cx, cz); if (l > 45) { cx *= 45 / l; cz *= 45 / l; } window.__camLead = [cx, cz]; } else window.__camLead = null;
  const z = n ? Math.max(.62, Math.min(.95, 118 / Math.max(110, far))) : .95; if (Math.abs(z - zT) > .04) { zT = z; cam.tz = z; }
  /* interfaz */
  if (dT > 0) { dT -= rdt; dic.style.opacity = Math.min(1, dT * 3); dic.style.transform = `translateX(-50%) scale(${1 + .25 * Math.max(0, dT - .95) / .15})`; } const S = PE.S; [...cor.children].forEach((b, i) => b.classList.toggle('no', i >= S.vida)); enB.style.width = S.en + '%'; const C = S.cuenta, tx = `Golpes ${C.dados} · Recibidos ${C.recibidos}<br>Esquivados ${C.esquivados} · Parados ${C.parados}<br>Perfectos ${C.perfectos} · Criaturas ${ENE.length}`; if (tx !== ult) { ult = tx; cta.innerHTML = tx; } bt('tele').firstChild.nodeValue = S.tk ? 'Lanzar' : 'Mover'; bt('fijar').firstChild.nodeValue = S.fijo ? 'Soltar' : 'Fijar'; bt('fijar').lastChild.textContent = S.fijo ? 'F' : 'F o clic'; bt('fijar').classList.toggle('on', !!S.fijo);
  const r = host.getBoundingClientRect(); while (eneH.children.length < ENE.length) eneH.insertAdjacentHTML('beforeend', '<div><u></u></div>'); [...eneH.children].forEach((d, i) => { const e = ENE[i]; if (!e || !e.vivo || e.oculto) { d.style.display = 'none'; return; } pv.set(e.x, e.y + (e.alto || 10) + 14, e.z).project(g.camera); d.style.display = ''; d.style.transform = `translate(${(pv.x + 1) / 2 * r.width}px,${(1 - pv.y) / 2 * r.height}px)`; d.firstChild.style.width = Math.max(0, e.hp / e.max * 100) + '%'; });
  /* zonas de golpe */
  cajas.visible = cfg.cajas; if (cfg.cajas) { const L = [[P.x, g.hgt(P.x, P.y) + 20, P.y, 9, 22], ...ENE.filter(e => e.vivo && !e.oculto).map(e => [e.x, e.y, e.z, e.r, e.alto || e.r]), ...PE.PRO.filter(o => !o.quieta).map(o => [o.p.x, o.p.y, o.p.z, o.r, o.r])]; while (cajas.children.length < L.length) cajas.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2, 12, 1, true), cajaM)); cajas.children.forEach((m, i) => { const q = L[i]; m.visible = !!q; if (q) { m.position.set(q[0], q[1], q[2]); m.scale.set(q[3], q[4], q[3]); } }); } }
window.__lab = { arena: true, PE, ENE, CR, cfg, pon, limpia, pulsa: PE.pulsa, suelta: PE.suelta, time(dt) { return PE.tiempo(dt * cfg.ts, dt); }, tick };
piedras(); pon('muneco'); pinta(); if (window.__warm) window.__warm();
