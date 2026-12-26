// ============================================================
//  TALLER+ — imágenes de referencia y notas para Claude
//   - Referencias: un dibujo o foto detrás del modelo (frente, lado, detrás) para copiar su forma.
//     Se ven al mirar desde su lado, con la misma escala que el modelo aunque acerques la cámara.
//     "Encajar con el modelo" mide el dibujo (lo que no es fondo) y lo pone a la altura del modelo.
//     Se guardan con tu cuenta; dentro de un espacio compartido son del espacio y van en vivo.
//   - Notas para Claude: se toca el modelo donde hay algo que arreglar, se escribe qué y se manda con una foto
//     de esa vista. Las ve todo el equipo (chinchetas numeradas en el modelo) y Claude las lee, las arregla y responde.
// ============================================================
export function montar(X) {
  const { THREE, g, A, TC, OR, cv, $, UI, toast, esc, NUBE, HOOK, MODEL, view, select, nm, shown, ALL, L, KEEP } = X;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  /* qué modelo se está mirando: el alien o una pieza del valle (las notas van con él) */
  const MM = () => X.notaModelo ? X.notaModelo() : MODEL, GAL = () => X.gal ? X.gal() : null;
  const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const css = document.createElement('style'); css.textContent = `
#tl .top .nb{background:#e05a50;color:#fff;border-radius:9px;padding:0 6px;margin-left:4px;font-size:11px}#tl .top .nb:empty{display:none}
#tl .rf{background:rgba(0,0,0,.2);border-radius:10px;padding:8px;margin:6px 0}#tl .rf .h{display:flex;justify-content:space-between;align-items:center;gap:6px}#tl .rf .h b{font-size:14px}
#tl .rf .r{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;align-items:center}#tl .rf img{max-width:64px;max-height:64px;border-radius:6px;background:#fff}
#tl .rf .row span{width:62px}#tl .rf .chk{margin-right:8px}
#tl .nt{background:rgba(0,0,0,.2);border-radius:10px;padding:8px;margin:6px 0;font-size:12px;cursor:pointer}#tl .nt.hecha{opacity:.8}#tl .nt.nuevo{outline:2px solid #8fd47e;opacity:1}#tl .nt .nv{background:#8fd47e;color:#1d2a1a;border-radius:8px;padding:0 5px;font-weight:700;margin-left:4px}#tl .nt textarea{width:100%;min-height:54px;margin-top:5px}#tl .tabs .nv{background:#8fd47e;color:#1d2a1a;border-radius:8px;padding:0 5px;margin-left:3px}
#tl .nt .m{opacity:.75;font-size:11px}#tl .nt .tx{white-space:pre-wrap;margin:4px 0;font-size:13px}#tl .nt .rs{background:rgba(120,190,110,.25);border-radius:8px;padding:5px 7px;margin:4px 0;white-space:pre-wrap}
#tl .nt img{max-width:100%;border-radius:8px;margin-top:4px}#tl .nt .r{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}
#tl .nt .num{display:inline-block;min-width:18px;text-align:center;background:#e05a50;border-radius:9px;padding:0 5px;margin-right:4px;font-weight:700}
#tl textarea{width:100%;box-sizing:border-box;font:inherit;border:0;border-radius:9px;padding:7px 9px;margin:3px 0;background:rgba(255,255,255,.92);color:#222;min-height:80px;resize:vertical}
#tl .tabs{display:flex;gap:4px;margin:6px 0;flex-wrap:wrap}
#tl .uso{background:rgba(0,0,0,.22);border-radius:10px;padding:7px 9px;margin:6px 0;font-size:12px}#tl .uso .m{opacity:.7;font-size:11px}#tl .ub{display:flex;align-items:center;gap:6px;margin-top:4px}#tl .ub span:first-child{width:52px}#tl .ub i{flex:1;height:8px;background:rgba(255,255,255,.15);border-radius:5px;overflow:hidden}#tl .ub i b{display:block;height:100%;border-radius:5px}
#tl .nt .st{font-size:11px;background:rgba(255,255,255,.14);border-radius:8px;padding:0 6px;margin-left:4px}#tl .nt .st.w{background:#f0c23a;color:#2a2410}#tl .nt .st.ok{background:rgba(143,212,126,.35)}
#tl .nt .ls{background:rgba(255,255,255,.08);border-radius:8px;padding:5px 7px;margin:4px 0}#tl .nt .ls .ok{opacity:.6;text-decoration:line-through}#tl .nt .pq{background:rgba(240,194,58,.18);border-radius:8px;padding:5px 7px;margin:4px 0}#tl .nt .pq button.on{outline:2px solid #8fd47e}
#tl #tlr,#tl #tln{left:auto;right:10px;transform:none;width:300px;max-height:calc(100% - 80px);z-index:4}
@media (max-width:820px),(max-height:520px){#tl #tlr,#tl #tln{width:240px;top:52px;max-height:calc(100% - 64px)}}`; document.head.appendChild(css);
  const stopK = el => el.querySelectorAll('input,textarea').forEach(i => { i.addEventListener('keydown', e => e.stopPropagation()); i.addEventListener('keyup', e => e.stopPropagation()); });

  /* ======================= REFERENCIAS ======================= */
  const SLOTS = [
    { k: 'front', n: 'Frente', ax: V(0, 0, 1), rt: V(1, 0, 0), ry: 0 },
    { k: 'left', n: 'Lado', ax: V(1, 0, 0), rt: V(0, 0, -1), ry: Math.PI / 2 },
    { k: 'back', n: 'Detrás', ax: V(0, 0, -1), rt: V(-1, 0, 0), ry: Math.PI }];
  const RK = 'polvo-taller-refs';
  const leerMio = () => { try { return JSON.parse(localStorage.getItem(RK) || 'null') || { siempre: false, s: {} }; } catch (e) { return { siempre: false, s: {} }; } };
  let MIO = leerMio(), REF = MIO, enEsp = false; /* REF: lo que se ve ahora (tuyo o del espacio) */
  const G = new THREE.Group(); G.name = 'referencias'; const RS = new THREE.Scene(); RS.add(G); /* escena aparte: se dibuja después, y solo el modelo la tapa (el suelo no) */
  const SOLOZ = new THREE.MeshBasicMaterial({ colorWrite: false });
  const PL = {}; /* malla por vista */
  const geo = new THREE.PlaneGeometry(1, 1);
  function malla(s) { let m = PL[s.k]; const d = REF.s[s.k];
    if (!d || !d.src) { if (m) { G.remove(m); m.material.map && m.material.map.dispose(); m.material.dispose(); delete PL[s.k]; } return null; }
    if (m && m.userData.src === d.src) return m;
    if (m) { G.remove(m); m.material.map && m.material.map.dispose(); m.material.dispose(); }
    const tex = new THREE.TextureLoader().load(d.src, t => { m.userData.asp = t.image.width / Math.max(1, t.image.height); }); tex.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    m.userData = { src: d.src, asp: d.asp || 1 }; m.renderOrder = -5; m.frustumCulled = false; G.add(m); PL[s.k] = m; return m; }
  const _c = V(), _p = V(), _q = new THREE.Quaternion();
  /* cada fotograma: el plano va detrás del modelo, pero escalado para que se vea como si estuviera en su centro */
  function cadaFoto() { A.root.updateMatrixWorld(); A.root.getWorldPosition(G.position); G.rotation.set(0, A.root.rotation.y, 0); G.updateMatrixWorld(true);
    _c.copy(TC.position); G.worldToLocal(_c);
    for (const s of SLOTS) { const d = REF.s[s.k], m = malla(s); if (!m) continue;
      const dc = _c.dot(s.ax), D = 60; let f = REF.siempre ? sst(-.2, .2, dc / Math.max(1, _c.length())) : sst(.62, .9, dc / Math.max(1, _c.length()));
      if (d.on === false || dc < 3) f = 0; m.visible = f > .01; if (!m.visible) continue;
      const k = (dc + D) / dc, Pc = V().addScaledVector(s.rt, d.x || 0).add(V(0, d.y || 0, 0));
      _p.copy(_c).addScaledVector(Pc.sub(_c), k); m.position.copy(_p); m.rotation.set(0, s.ry, 0);
      const h = (d.h || 60) * k; m.scale.set(h * (m.userData.asp || 1) * (d.flip ? -1 : 1), h, 1);
      m.material.opacity = (d.op ?? .6) * f; m.material.depthTest = !d.top; m.renderOrder = d.top ? 90 : -5; } }

  /* medidas del modelo en su propio espacio (lo visible ahora) */
  function cajaModelo() { cadaFoto(); const inv = G.matrixWorld.clone().invert(), b = new THREE.Box3(), v = V();
    for (const o of ALL()) { if (!o.isMesh || !shown(o) || !o.geometry) continue; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(inv); b.expandByPoint(v); } }
    return b; }
  /* lo que no es fondo: se compara cada punto con el color de las esquinas (o con la transparencia) */
  function medirDibujo(img) { const W = 200, H = Math.max(1, Math.round(W * img.height / img.width)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const D = x.getImageData(0, 0, W, H).data, px = (i, j) => (j * W + i) * 4, cs = [px(0, 0), px(W - 1, 0), px(0, H - 1), px(W - 1, H - 1)], bg = [0, 1, 2, 3].map(q => cs.reduce((a, p) => a + D[p + q], 0) / 4);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = px(i, j), a = D[p + 3]; const fondo = bg[3] < 40 ? a < 40 : (a < 40 || Math.abs(D[p] - bg[0]) + Math.abs(D[p + 1] - bg[1]) + Math.abs(D[p + 2] - bg[2]) < 60);
      if (!fondo) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } }
    return x1 < 0 ? { x0: 0, y0: 0, x1: 1, y1: 1 } : { x0: x0 / W, y0: y0 / H, x1: (x1 + 1) / W, y1: (y1 + 1) / H }; }
  function encajar(s) { const d = REF.s[s.k]; if (!d) return; const b = cajaModelo(); if (b.isEmpty()) return toast('No se ve el modelo');
    const cb = d.cb || { x0: 0, y0: 0, x1: 1, y1: 1 }, fh = Math.max(.05, cb.y1 - cb.y0), asp = d.asp || 1, c = b.getCenter(V());
    const h = (b.max.y - b.min.y) / fh, cy = (b.min.y + b.max.y) / 2, u = (cb.x0 + cb.x1) / 2, v = (cb.y0 + cb.y1) / 2, mc = c.dot(s.rt);
    cambia(s.k, { h: +h.toFixed(2), y: +(cy + (v - .5) * h).toFixed(2), x: +(mc - (u - .5) * h * asp * (d.flip ? -1 : 1)).toFixed(2) }); toast('📐 Encajado con la altura del modelo'); }
  function cargarImagen(file) { return new Promise((ok, no) => { const r = new FileReader(); r.onerror = no; r.onload = () => { const img = new Image(); img.onerror = () => no(new Error('no es una imagen'));
    img.onload = () => { const cb = medirDibujo(img), c = document.createElement('canvas'), x = c.getContext('2d');
      let alfa = false; { const t = document.createElement('canvas'); t.width = 64; t.height = 64; const tx = t.getContext('2d'); tx.drawImage(img, 0, 0, 64, 64); const D = tx.getImageData(0, 0, 64, 64).data; for (let i = 3; i < D.length; i += 4) if (D[i] < 250) { alfa = true; break; } }
      const M = alfa ? 768 : 1024, s = Math.min(1, M / Math.max(img.width, img.height)); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); x.drawImage(img, 0, 0, c.width, c.height);
      ok({ src: alfa ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .85), asp: img.width / img.height, cb }); }; img.src = r.result; }; r.readAsDataURL(file); }); }

  /* guardar: lo tuyo en este aparato y en tu cuenta; en un espacio, a los que están dentro (solo lo que cambió) */
  let mioT = 0;
  function guardarMio() { try { localStorage.setItem(RK, JSON.stringify(MIO)); } catch (e) { toast('⚠ La imagen es demasiado grande para guardarla aquí'); }
    clearTimeout(mioT); if (NUBE.cuenta()) mioT = setTimeout(() => NUBE.guardarMio('refs', MIO).catch(() => {}), 3000); }
  const PEND = {}; let espT = 0;
  function cambia(k, parte, conImagen) { const d = REF.s[k] = Object.assign(REF.s[k] || {}, parte);
    if (enEsp) { const E = X.ESP(); if (E && E.canal) { PEND[k] = Object.assign(PEND[k] || {}, parte); clearTimeout(espT); espT = setTimeout(() => { const P = {}; for (const q of Object.keys(PEND)) { P[q] = PEND[q]; delete PEND[q]; } E.canal.enviar({ refs: P }); }, conImagen ? 0 : 250); } }
    else guardarMio(); refrescaRefs(); return d; }
  function quita(k) { delete REF.s[k]; if (enEsp) { const E = X.ESP(); E && E.canal && E.canal.enviar({ refs: { [k]: null } }); } else guardarMio(); refrescaRefs(true); }
  if (NUBE.cuenta() && !localStorage.getItem(RK)) NUBE.mio('refs').then(r => { if (r && r.data && r.data.s && !localStorage.getItem(RK)) { MIO = r.data; if (!enEsp) REF = MIO; try { localStorage.setItem(RK, JSON.stringify(MIO)); } catch (e) {} refrescaRefs(true); } }).catch(() => {});
  /* enganches con el espacio compartido */
  const deEsp = d => { REF = { siempre: MIO.siempre, s: JSON.parse(JSON.stringify(Object.fromEntries(Object.entries((d && d.refs) || {}).filter(([k]) => !k.startsWith('esf:'))))) }; enEsp = true; refrescaRefs(true); };
  HOOK.doc = deEsp;
  HOOK.refs = (P, autor) => { if (!enEsp) return; for (const [k, v] of Object.entries(P)) { if (v === null) delete REF.s[k]; else REF.s[k] = Object.assign(REF.s[k] || {}, v); } refrescaRefs(true); if (autor) toast(`🖼 ${autor} ha cambiado una referencia`); };
  HOOK.cierra = () => { enEsp = false; REF = MIO; refrescaRefs(true); };
  { const E = X.ESP(); if (E && E.doc !== undefined) deEsp(E.doc); }

  let rfTodo = false;
  function refrescaRefs(todo) { const box = $('tlr'); if (box.classList.contains('hide')) return; if (todo || rfTodo) { rfTodo = false; panelRefs(); } }
  function panelRefs() { const box = $('tlr'); if (box.classList.contains('hide')) return;
    box.innerHTML = `<h3>🖼 Referencias</h3><p>Pon un dibujo o una foto detrás del modelo para copiar su forma. Se ve al mirar desde su lado (botón 👁).${enEsp ? ' <b>Son del espacio compartido:</b> las veis todos.' : ''}</p>
      <label class="chk"><input type="checkbox" id="rfs" ${REF.siempre ? 'checked' : ''}> Verlas desde cualquier ángulo</label>
      ${SLOTS.map(s => { const d = REF.s[s.k];
        return `<div class="rf" data-k="${s.k}"><div class="h"><b>${s.n}</b><button data-r="ver">👁 Ir a esta vista</button></div>
        ${!d || !d.src ? `<div class="r"><button data-r="sube">📷 Subir imagen</button></div>` : `
          <div class="r"><img src="${d.src}" alt=""><div><label class="chk"><input type="checkbox" data-c="on" ${d.on !== false ? 'checked' : ''}> Ver</label>
          <label class="chk"><input type="checkbox" data-c="top" ${d.top ? 'checked' : ''}> Encima del modelo</label><label class="chk"><input type="checkbox" data-c="flip" ${d.flip ? 'checked' : ''}> Espejo</label></div></div>
          <div class="row"><span>Opacidad</span><input type="range" data-v="op" min=".1" max="1" step=".01" value="${d.op ?? .6}"></div>
          <div class="row"><span>Tamaño</span><input type="range" data-v="h" min="5" max="400" step=".5" value="${d.h || 60}"></div>
          <div class="row"><span>Altura</span><input type="range" data-v="y" min="-120" max="200" step=".25" value="${d.y || 0}"></div>
          <div class="row"><span>A un lado</span><input type="range" data-v="x" min="-150" max="150" step=".25" value="${d.x || 0}"></div>
          <div class="r"><button data-r="enc" title="Pone el dibujo a la altura del modelo midiendo lo que no es fondo">📐 Encajar con el modelo</button><button data-r="sube">🔄 Cambiar</button><button data-r="del">🗑 Quitar</button></div>`}</div>`; }).join('')}
      <div class="r" style="display:flex;justify-content:flex-end"><button id="rfx">Cerrar</button></div><input type="file" id="rff" accept="image/*" style="display:none">`;
    stopK(box); let slot = null;
    $('rfx').onclick = () => box.classList.add('hide');
    $('rfs').onchange = e => { REF.siempre = MIO.siempre = e.target.checked; guardarMio(); };
    $('rff').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || !slot) return; toast('Preparando la imagen…');
      try { const r = await cargarImagen(f); const s = SLOTS.find(q => q.k === slot), nueva = !REF.s[slot] || !REF.s[slot].src;
        cambia(slot, Object.assign({ on: true, op: .6, top: false, flip: false }, r), true); rfTodo = true; if (nueva) encajar(s); view(slot); refrescaRefs(true); toast('🖼 Referencia puesta: ajústala si hace falta'); }
      catch (err) { toast('⚠ ' + (err.message || 'no se pudo cargar')); } };
    box.querySelectorAll('.rf').forEach(c => { const k = c.dataset.k, s = SLOTS.find(q => q.k === k);
      c.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const a = b.dataset.r;
        if (a === 'ver') view(k); else if (a === 'sube') { slot = k; $('rff').click(); } else if (a === 'enc') { encajar(s); rfTodo = true; refrescaRefs(true); }
        else if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Seguro?'; b.classList.add('warn'); setTimeout(() => { delete b.dataset.sure; b.textContent = '🗑 Quitar'; b.classList.remove('warn'); }, 2500); return; } quita(k); } });
      c.querySelectorAll('[data-c]').forEach(i => i.onchange = () => cambia(k, { [i.dataset.c]: i.checked }));
      c.querySelectorAll('[data-v]').forEach(i => i.oninput = () => cambia(k, { [i.dataset.v]: +i.value })); }); }

  /* ======================= NOTAS PARA CLAUDE ======================= */
  const TIPOS = { forma: '🔧 Forma', color: '🎨 Color', anim: '🏃 Movimiento', idea: '💡 Idea', ref: '🖼️ Referencia' };
  /* imágenes de referencia (nota de Jancel: "enviarte imágenes de referencia para que generes nuevos modelos 3d"):
     se eligen del móvil u ordenador, se achican aquí y al mandar se juntan en una sola lámina (el servidor guarda una imagen por nota) */
  const leeRef = f => new Promise(ok => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const M = 1200, k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); q.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .9)); }; im.onerror = () => ok(''); im.src = r.result; }; r.onerror = () => ok(''); r.readAsDataURL(f); });
  const carga = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  async function lamina(srcs) { const ims = (await Promise.all(srcs.map(carga))).filter(Boolean); if (!ims.length) return '';
    const n = ims.length, cols = n === 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), T = n === 1 ? 1400 : cols === 2 ? 760 : 560, G = 8, c = document.createElement('canvas');
    c.width = cols * T + (cols + 1) * G; c.height = rows * T + (rows + 1) * G; const q = c.getContext('2d'); q.fillStyle = '#26292f'; q.fillRect(0, 0, c.width, c.height);
    ims.forEach((im, i) => { const x = G + (i % cols) * (T + G), y = G + Math.floor(i / cols) * (T + G), k = Math.min(T / im.width, T / im.height), w = im.width * k, h = im.height * k;
      q.fillStyle = '#fff'; q.fillRect(x, y, T, T); q.drawImage(im, x + (T - w) / 2, y + (T - h) / 2, w, h);
      q.fillStyle = 'rgba(0,0,0,.65)'; q.fillRect(x, y, 34, 30); q.fillStyle = '#fff'; q.font = 'bold 20px sans-serif'; q.fillText(String(i + 1), x + 10, y + 22); });
    if (n === 1) { const k = Math.min(1, 1400 / Math.max(ims[0].width, ims[0].height)); c.width = Math.round(ims[0].width * k); c.height = Math.round(ims[0].height * k); const q2 = c.getContext('2d'); q2.fillStyle = '#fff'; q2.fillRect(0, 0, c.width, c.height); q2.drawImage(ims[0], 0, 0, c.width, c.height); }
    for (let ql = .88; ql > .3; ql -= .08) { const d = c.toDataURL('image/jpeg', ql); if (d.length < 580000) return d; }
    const k = .7, c2 = document.createElement('canvas'); c2.width = c.width * k; c2.height = c.height * k; c2.getContext('2d').drawImage(c, 0, 0, c2.width, c2.height); return c2.toDataURL('image/jpeg', .6); }
  let NOTAS = [], FILTRO = 'abierta', NUEVA = null, abiertaFoto = {}, RESP = null, USO = null, PINCEL = false, PIN = null, NV0 = -1;
  /* 🤖 consumo de Claude: semáforo con lo gastado en 5 horas y en la semana, y cuándo se renueva (lo manda Claude al acabar cada nota) */
  async function cargaUso() { try { USO = await NUBE.usoClaude(); } catch (e) {} }
  const enT = t => { const ms = new Date(t) - Date.now(); if (!(ms > 0)) return 'nada'; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h >= 24 ? `${Math.floor(h / 24)} d ${h % 24} h` : h ? `${h} h ${m} min` : `${m} min`; };
  const colU = v => v >= 85 ? '#e05a50' : v >= 60 ? '#f0c23a' : '#8fd47e';
  function barraUso() { if (!USO || USO.h5 == null) return ''; const p = Math.max(USO.h5, USO.sem || 0), col = colU(p);
    const msg = p >= 85 ? 'Mejor parar hasta que se renueve' : p >= 60 ? 'Mejor ir más despacio' : 'Puede seguir';
    const bar = (l, v, r) => `<div class="ub"><span>${l}</span><i><b style="width:${Math.min(100, v)}%;background:${colU(v)}"></b></i><span>${v} %</span></div><div class="m">se renueva en ${enT(r)}</div>`;
    return `<div class="uso" style="border-left:4px solid ${col}"><div><b>🤖 Consumo de Claude</b> · <span style="color:${col}">● ${msg}</span></div>${bar('5 horas', USO.h5, USO.h5r)}${bar('Semana', USO.sem, USO.semr)}<div class="m">Actualizado ${NUBE.hace(USO.ts)}</div></div>`; }
  /* estado de la nota en vivo, preguntas de Claude con opciones, lista de peticiones, variantes A/B */
  const chip = n => { const x = n.extra || {}; if (n.estado === 'trabajando') return '<span class="st w">🛠 Claude trabajando…</span>';
    if (n.estado === 'hecha') return `<span class="st ok">✅ ${x.ver ? 'Publicada en la v' + esc(String(x.ver)) : 'Hecha'}</span>`; return '<span class="st">📥 Recibida</span>'; };
  const extraHtml = (n, mio) => { const x = n.extra || {}; let h = '';
    if (x.lista && x.lista.length) h += `<div class="ls">${x.lista.map(i => `<div class="${i.ok ? 'ok' : ''}">${i.ok ? '☑' : '☐'} ${esc(i.t)}</div>`).join('')}<div class="m">${x.lista.filter(i => i.ok).length} de ${x.lista.length} hechas</div></div>`;
    if (x.preg && x.preg.ops) h += `<div class="pq">❓ <b>Claude pregunta:</b> ${esc(x.preg.q)}<div class="r">${x.preg.ops.map((o, i) => `<button data-op="${i}" class="${x.elegida === o ? 'on' : ''}"${mio ? '' : ' disabled'}>${esc(o)}</button>`).join('')}</div>${x.elegida ? `<div class="m">Elegiste: <b>${esc(x.elegida)}</b></div>` : ''}</div>`;
    if (x.vars && x.vars.length) h += `<div class="pq">🅰🅱 <b>Variantes para comparar</b><div class="r">${x.vars.map((v, i) => `<button data-vv="${i}">👁 ${esc(v.n)}</button>`).join('')}</div><div class="r">${x.vars.map((v, i) => `<button data-vo="${i}" class="${x.voto === v.k ? 'on' : ''}"${mio ? '' : ' disabled'}>👍 Me quedo con ${esc(String(v.n).split(':')[0])}</button>`).join('')}</div>${x.voto ? `<div class="m">Te quedas con: <b>${esc((x.vars.find(v => v.k === x.voto) || {}).n || x.voto)}</b></div>` : ''}</div>`;
    return h; };
  /* 🔔 aviso cuando Claude contesta: aviso en pantalla, el número en la pestaña y, si se ha dado permiso, una notificación del navegador */
  function aviso(nv) { if (NV0 >= 0 && nv > NV0) { toast('🆕 Claude te ha contestado en las notas'); try { if (window.Notification && Notification.permission === 'granted') new Notification('Polvo · Taller', { body: 'Claude te ha contestado en las notas', icon: 'icon-192.png' }); } catch (e) {} }
    NV0 = nv; document.title = (nv ? `(🆕${nv}) ` : '') + document.title.replace(/^\(🆕\d+\) /, ''); }
  /* 🎨 pincel: toca una pieza, prueba colores en vivo y manda el que te guste */
  const tinta = (o, hex) => o.traverse(m => { if (!m.isMesh || !m.material || !m.material.color) return; if (!m.userData.pin0) { const m0 = m.material; m.material = m0.clone(); m.material.onBeforeCompile = m0.onBeforeCompile; m.userData.pin0 = m0; } m.material.color.set(hex); });
  const quitaTinta = o => o && o.traverse(m => { if (m.userData.pin0) { m.material.dispose(); m.material = m.userData.pin0; delete m.userData.pin0; } });
  /* respuestas de Claude que aún no has visto: se recuerda la hora de la última respuesta leída de cada nota */
  const VISTAS = (() => { try { return JSON.parse(localStorage.getItem('polvo-notas-vistas') || '{}'); } catch (e) { return {}; } })();
  const nueva = n => !!(n.resp && n.rts && (VISTAS[n.id] || 0) < n.rts), leida = n => { if (!nueva(n)) return; VISTAS[n.id] = n.rts; try { localStorage.setItem('polvo-notas-vistas', JSON.stringify(VISTAS)); } catch (e) {} };
  const PINS = new THREE.Group(); PINS.name = 'chinchetas'; g.scene.add(PINS); KEEP.add(PINS);
  /* la pieza se guarda por su lugar en la lista del modelo (o el número de la forma añadida), y el punto en su propio espacio */
  const claveDe = o => { if (!o) return ''; if (GAL() && o === GAL()) return 'v:0'; if (o.userData.tlAdd) return 'a:' + o.userData.tlAdd.id; const i = L.indexOf(o); return i >= 0 ? 'p:' + i : X.varClave ? X.varClave(o) : ''; };
  const objDe = c => { if (!c) return null; const [t, v] = c.split(':'); if (t === 'v') return GAL(); if (t === 'p') return L[+v] || null; if (t === 'w') return X.varObj ? X.varObj(c) : null; if (t === 'a') return ALL().find(o => o.userData.tlAdd && String(o.userData.tlAdd.id) === v) || null; return null; };
  function sprite(txt, col) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = col; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 30px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, fog: false, toneMapped: false })); s.scale.setScalar(.042); s.renderOrder = 95; return s; }
  function pinta() { for (const s of [...PINS.children]) { PINS.remove(s); s.material.map.dispose(); s.material.dispose(); }
    /* cada nota puede llevar varias marcas: la primera en pieza/pos y las demás en cam.extra (nota de Jancel: varias cosas a la vez en una nota) */
    const marcas = n => [...(n.pos ? [{ pieza: n.pieza, pos: n.pos }] : []), ...((n.cam && n.cam.extra) || (Array.isArray(n.extra) ? n.extra : []))];
    const vis = NOTAS.filter(n => n.estado !== 'hecha' && n.modelo === MM());
    vis.forEach(n => marcas(n).forEach(m => { const s = sprite(String(numero(n)), '#e05a50'); s.userData = { n, pieza: m.pieza, pos: m.pos }; PINS.add(s); }));
    if (NUEVA) marcas(NUEVA).forEach((m, i) => { const s = sprite(i ? String(i + 1) : '+', '#f0973a'); s.userData = { n: NUEVA, pieza: m.pieza, pos: m.pos }; PINS.add(s); }); }
  const numero = n => { const ab = NOTAS.filter(x => x.modelo === MM()).slice().sort((a, b) => a.ts - b.ts); return ab.indexOf(n) + 1 || '+'; };
  const _w = V();
  function cadaFotoPins() { for (const s of PINS.children) { const U = s.userData, o = objDe(U.pieza); if (!o || !shown(o) || !U.pos) { s.visible = false; continue; } s.visible = true; o.updateMatrixWorld(); s.position.copy(_w.fromArray(U.pos)).applyMatrix4(o.matrixWorld); } }
  async function cargaNotas() { try { const mo = MM(); NOTAS = await NUBE.notas(mo); if (mo !== MM()) return; } catch (e) { return; } await cargaUso(); const ab = NOTAS.filter(n => n.estado !== 'hecha').length, nv = NOTAS.filter(nueva).length; $('tlnb').textContent = nv ? '🆕' + nv : ab ? String(ab) : ''; aviso(nv); pinta(); if (!RESP && !PIN) panelNotas(); /* sin borrar lo que estás escribiendo */ }
  function cargaBadge() { const ab = NOTAS.filter(n => n.estado !== 'hecha').length, nv = NOTAS.filter(nueva).length; $('tlnb').textContent = nv ? '🆕' + nv : ab ? String(ab) : ''; }
  let tick = 0; setInterval(() => { tick++; if (!document.hidden || tick % 2 === 0) cargaNotas(); }, 45000); cargaNotas();   /* también con la pestaña escondida (más despacio), para poder avisar */

  /* foto de lo que se ve ahora (sin los paneles): se dibuja y se copia en el mismo momento */
  function foto() { try { g.renderer.render(g.scene, g.camera); const src = cv, M = 960, s = Math.min(1, M / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.round(src.width * s); c.height = Math.round(src.height * s); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82); } catch (e) { return ''; } }
  const camAhora = () => ({ yaw: +OR.yaw.toFixed(4), pitch: +OR.pitch.toFixed(4), dist: +OR.dist.toFixed(2), tx: +OR.tx.toFixed(2), ty: +OR.ty.toFixed(2), tz: +OR.tz.toFixed(2), vista: X.vista(), anim: X.anim() });
  /* tocar el modelo con la herramienta 📝: chincheta nueva y a escribir */
  HOOK.tap = h => { if (!h) return toast('Toca el modelo donde está lo que hay que arreglar'); const o = h.object, c = claveDe(o); if (!c) return toast('Esa pieza no se puede marcar');
    o.updateMatrixWorld(); const lp = o.worldToLocal(h.point.clone()), pos = lp.toArray().map(v => +v.toFixed(3));
    if (PINCEL) { if (PIN && PIN.o !== o) quitaTinta(PIN.o); const m0 = o.material && (o.userData.pin0 || o.material); PIN = { o, c, pn: nm(o), pos, hex: m0 && m0.color ? '#' + m0.color.getHexString() : '#ffffff', hex0: m0 && m0.color ? '#' + m0.color.getHexString() : '#ffffff', texto: '' }; abrir(); return; }
    /* con una nota a medio escribir, cada toque añade otra marca a la misma nota */
    if (NUEVA && NUEVA.pos) { if (NUEVA.extra.length >= 11) return toast('Como mucho 12 marcas por nota'); NUEVA.extra.push({ pieza: c, pn: nm(o), pos }); toast(`📍 Marca ${NUEVA.extra.length + 1} añadida a la nota`); }
    else if (NUEVA) Object.assign(NUEVA, { pieza: c, pn: nm(o), pos });
    else { NUEVA = { pieza: c, pn: nm(o), pos, tipo: 'forma', texto: '', extra: [] }; TRAZOS = []; }
    pinta(); abrir(); };
  HOOK.frame = () => { cadaFoto(); cadaFotoPins(); };
  /* después de dibujar el juego: se borra la profundidad, se vuelve a marcar solo la del modelo y encima van las referencias */
  HOOK.post = (scene, R0r) => { if (GAL() || !G.children.some(m => m.visible)) return; const r = g.renderer, ac = r.autoClear, mask = TC.layers.mask, bg = scene.background, sa = r.shadowMap.autoUpdate;
    r.autoClear = false; r.shadowMap.autoUpdate = false; r.clearDepth(); TC.layers.set(g.L_ALIEN); scene.overrideMaterial = SOLOZ; scene.background = null; R0r(scene, TC);
    scene.overrideMaterial = null; scene.background = bg; TC.layers.mask = mask; R0r(RS, TC); r.autoClear = ac; r.shadowMap.autoUpdate = sa; };
  /* ✏️ dibujar sobre la foto (para formas difíciles de explicar con palabras): pantalla entera con la foto, se pinta con el dedo o el ratón;
     colores, grosor, deshacer y borrar. Lo pintado se queda guardado como trazos, así «Cambiar el dibujo» parte de la foto limpia y vuelve a pintarlos */
  let TRAZOS = [];
  function dibujar(src, listo) { if (!src) return toast('No se pudo sacar la foto');
    const im = new Image(); im.onload = () => {
      const ov = document.createElement('div'); ov.id = 'tldw';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,14,12,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:10px;touch-action:none;font:14px system-ui,sans-serif;color:#fff';
      const cols = ['#ff3b30', '#ffd60a', '#ffffff', '#30d158', '#0a84ff'], B = (id, t, x = '') => `<button data-d="${id}" style="border:0;border-radius:10px;padding:8px 11px;background:#2c3430;color:#fff;font-size:14px;${x}">${t}</button>`;
      ov.innerHTML = `<div style="font-weight:700">✏️ Dibuja encima: rodea, tacha o marca con flechas lo que hay que cambiar</div>
        <canvas style="max-width:100%;max-height:calc(100vh - 140px);border-radius:10px;background:#fff;touch-action:none;cursor:crosshair"></canvas>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center">${cols.map((c, i) => `<button data-c="${c}" style="width:30px;height:30px;border-radius:15px;border:3px solid ${i ? 'transparent' : '#fff'};background:${c}"></button>`).join('')}
        ${B('g1', 'Fino')}${B('g2', 'Medio', 'outline:2px solid #fff')}${B('g3', 'Gordo')}${B('undo', '↶ Deshacer')}${B('clr', '🗑 Borrar todo')}${B('ok', '✔ Listo', 'background:#3a8f4a')}${B('no', 'Cancelar')}</div>`;
      document.body.appendChild(ov);
      const cv2 = ov.querySelector('canvas'), q = cv2.getContext('2d'); cv2.width = im.width; cv2.height = im.height;
      let col = cols[0], gro = 2, cur = null;
      const W = () => Math.max(cv2.width, cv2.height) / 960 * [0, 3.5, 7, 13][gro];
      const redibuja = () => { q.drawImage(im, 0, 0); q.lineCap = q.lineJoin = 'round';
        for (const t of TRAZOS) { q.strokeStyle = t.c; q.lineWidth = t.w; q.beginPath(); t.p.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); if (t.p.length === 1) q.lineTo(t.p[0][0] + .1, t.p[0][1]); q.stroke(); } };
      const pt = e => { const r = cv2.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv2.width, (e.clientY - r.top) / r.height * cv2.height]; };
      cv2.onpointerdown = e => { e.preventDefault(); cv2.setPointerCapture(e.pointerId); cur = { c: col, w: W(), p: [pt(e)] }; TRAZOS.push(cur); redibuja(); };
      cv2.onpointermove = e => { if (!cur) return; e.preventDefault(); cur.p.push(pt(e)); redibuja(); };
      cv2.onpointerup = cv2.onpointercancel = () => { cur = null; };
      const cerrar = () => { ov.remove(); document.removeEventListener('keydown', tecla, true); };
      const tecla = e => { e.stopPropagation(); if (e.key === 'Escape') cerrar(); if ((e.ctrlKey || e.metaKey) && e.key === 'z') { TRAZOS.pop(); redibuja(); } };
      document.addEventListener('keydown', tecla, true);
      ov.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { col = b.dataset.c; ov.querySelectorAll('[data-c]').forEach(x => x.style.borderColor = x === b ? '#fff' : 'transparent'); });
      ov.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const a = b.dataset.d;
        if (a[0] === 'g') { gro = +a[1]; ov.querySelectorAll('[data-d^="g"]').forEach(x => x.style.outline = x === b ? '2px solid #fff' : ''); }
        else if (a === 'undo') { TRAZOS.pop(); redibuja(); } else if (a === 'clr') { TRAZOS = []; redibuja(); }
        else if (a === 'ok') { const out = TRAZOS.length ? cv2.toDataURL('image/jpeg', .85) : ''; cerrar(); listo(out || src, src); if (TRAZOS.length) toast('✏️ Dibujo guardado: va con la nota'); }
        else cerrar(); });
      redibuja(); };
    im.src = src; }
  function abrir() { const b = $('tln'); b.classList.remove('hide'); $('tlr').classList.add('hide'); $('tlc').classList.add('hide'); panelNotas(); }
  function irA(n) { if (n.cam) { OR.t = { yaw: n.cam.yaw, pitch: n.cam.pitch, dist: n.cam.dist, tx: n.cam.tx, ty: n.cam.ty, tz: n.cam.tz }; OR.follow = false; if (n.cam.vista && n.cam.vista !== X.vista()) X.setVista(n.cam.vista); }
    const o = objDe(n.pieza); if (o) select(o); }
  function panelNotas() { const box = $('tln'); if (box.classList.contains('hide')) return; const yo = NUBE.cuenta() || {};
    if (PIN) { box.innerHTML = `<h3>🎨 Pincel</h3><p>Pieza: <b>${esc(PIN.pn)}</b>. Prueba colores: se ve al momento en el modelo. Si te gusta, mándaselo a Claude y lo dejará fijo.</p>
      <div class="row" style="display:flex;gap:6px;align-items:center"><input type="color" id="pcc" value="${PIN.hex}" style="flex:1"><button id="pcr" title="Volver al color de antes">↺</button></div>
      <div class="r" style="display:flex;gap:4px;flex-wrap:wrap;margin:5px 0">${['#e05a50', '#f2962f', '#f0c23a', '#8fd47e', '#3f86d6', '#8a5cd6', '#f1f3f6', '#aeb4bc', '#5d636b', '#1e2126'].map(c => `<button data-pc="${c}" style="background:${c};width:24px;height:24px;padding:0;border-radius:50%"></button>`).join('')}</div>
      <textarea id="pct" placeholder="Algo más que quieras decir (opcional)">${esc(PIN.texto)}</textarea>
      <div class="r" style="display:flex;gap:5px;margin-top:6px"><button id="pcs" class="on">📨 Mandar a Claude</button><button id="pco">👆 Otra pieza</button><button id="pcx">Salir</button></div><p id="pcm"></p>`;
      stopK(box); const pon = hx => { PIN.hex = hx; tinta(PIN.o, hx); $('pcc').value = hx; };
      $('pcc').oninput = e => pon(e.target.value); box.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => pon(b.dataset.pc));
      $('pcr').onclick = () => { quitaTinta(PIN.o); PIN.hex = PIN.hex0; $('pcc').value = PIN.hex0; };
      $('pct').oninput = e => PIN.texto = e.target.value;
      $('pco').onclick = () => { X.setTool('nota'); toast('🎨 Toca otra pieza'); };
      $('pcx').onclick = () => { quitaTinta(PIN.o); PIN = null; PINCEL = false; X.setTool('pick'); panelNotas(); };
      $('pcs').onclick = async () => { if (PIN.hex === PIN.hex0) { $('pcm').textContent = 'Elige un color distinto primero'; return; } $('pcs').disabled = true; $('pcm').textContent = 'Mandando…'; const E = X.ESP();
        try { await NUBE.crearNota({ modelo: MM(), esp: E ? E.id : '', pieza: PIN.c, pos: PIN.pos, cam: camAhora(), texto: `🎨 Pon «${PIN.pn}» de este color: ${PIN.hex}` + (PIN.texto.trim() ? '\n' + PIN.texto.trim() : ''), tipo: 'color', img: foto() });
          quitaTinta(PIN.o); PIN = null; PINCEL = false; X.setTool('pick'); FILTRO = 'abierta'; toast('📨 Color mandado: Claude lo dejará fijo'); await cargaNotas(); }
        catch (e) { $('pcs').disabled = false; $('pcm').textContent = '⚠ ' + e.message; } };
      return; }
    if (NUEVA) { const MS = [...(NUEVA.pos ? [{ pn: NUEVA.pn }] : []), ...NUEVA.extra];
      box.innerHTML = `<h3>📝 Nota para Claude</h3><p>${MS.length ? (MS.length > 1 ? `<b>${MS.length} marcas</b> (chinchetas naranjas):` : 'Sobre (la chincheta naranja):') : 'Nota general (sin chincheta)'}</p>
      ${MS.map((m, i) => `<div class="m" style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:2px 0"><span>${i ? i + 1 : '+'} · <b>${esc(m.pn || '')}</b></span>${MS.length > 1 ? `<button data-x="${i}" title="Quitar esta marca">✕</button>` : ''}</div>`).join('')}
      <div class="r" style="display:flex;gap:5px;margin:4px 0"><button id="nta">📍 ${MS.length ? 'Añadir otra marca' : 'Marcar en el modelo'}</button></div>
      <div class="tabs">${Object.entries(TIPOS).map(([k, t]) => `<button data-tp="${k}" class="${NUEVA.tipo === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <textarea id="ntt" placeholder="¿Qué hay que cambiar? Por ejemplo: la oreja más fina y un poco hacia atrás. Si son varias cosas, pon una por línea: Claude las irá tachando">${esc(NUEVA.texto)}</textarea>
      <label class="chk"><input type="checkbox" id="ntf" ${NUEVA.sinFoto ? '' : 'checked'}> Mandar una foto de esta vista</label>
      <div class="r" style="display:flex;gap:5px;align-items:center;margin-top:4px"><button id="ntd">✏️ ${NUEVA.img ? 'Cambiar el dibujo' : 'Dibujar sobre la foto'}</button>${NUEVA.img ? `<button id="ntdx" title="Quitar el dibujo">✕</button>` : ''}</div>
      ${NUEVA.img ? `<img src="${NUEVA.img}" alt="" style="max-width:100%;border-radius:8px;margin-top:5px">` : ''}
      <div class="r" style="display:flex;gap:5px;align-items:center;margin-top:6px"><button id="ntr">🖼️ ${NUEVA.refs && NUEVA.refs.length ? 'Añadir más referencias' : 'Imágenes de referencia'}</button><input type="file" id="ntri" accept="image/*" multiple style="display:none"></div>
      ${NUEVA.refs && NUEVA.refs.length ? `<p class="m" style="margin:4px 0">${NUEVA.refs.length} ${NUEVA.refs.length > 1 ? 'imágenes' : 'imagen'} de referencia: le llegan a Claude juntas en una lámina${NUEVA.img || !NUEVA.sinFoto ? ', con la foto de la vista al final' : ''}.</p>
      <div style="display:flex;flex-wrap:wrap;gap:5px">${NUEVA.refs.map((r, i) => `<div style="position:relative"><img src="${r}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:6px;display:block"><button data-rx="${i}" title="Quitar esta imagen" style="position:absolute;top:-6px;right:-6px;padding:0 5px">✕</button></div>`).join('')}</div>` : ''}
      <div class="r" style="display:flex;gap:5px;margin-top:6px"><button id="nts" class="on">📨 Mandar a Claude</button><button id="ntc">Cancelar</button></div><p id="ntm"></p>`;
      stopK(box); const t = $('ntt'); setTimeout(() => t.focus(), 30); t.oninput = () => NUEVA.texto = t.value;
      box.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { NUEVA.tipo = b.dataset.tp; panelNotas(); });
      $('ntc').onclick = () => { NUEVA = null; pinta(); panelNotas(); };
      $('ntf').onchange = e => { NUEVA.sinFoto = !e.target.checked; if (NUEVA.sinFoto) NUEVA.img = ''; panelNotas(); };
      $('ntd').onclick = () => dibujar(NUEVA.img0 || foto(), (img, img0) => { NUEVA.img = img; NUEVA.img0 = img0; NUEVA.sinFoto = false; panelNotas(); });
      if ($('ntdx')) $('ntdx').onclick = () => { NUEVA.img = ''; NUEVA.img0 = ''; TRAZOS = []; panelNotas(); };
      $('ntr').onclick = () => $('ntri').click();
      $('ntri').onchange = async e => { const fs = [...e.target.files].filter(f => f.type.startsWith('image/')); if (!fs.length) return; const yaHay = (NUEVA.refs || []).length, libres = 8 - yaHay;
        if (libres <= 0) return toast('Como mucho 8 imágenes por nota'); toast('🖼️ Preparando las imágenes…');
        const nuevas = (await Promise.all(fs.slice(0, libres).map(leeRef))).filter(Boolean); if (!NUEVA) return;
        NUEVA.refs = [...(NUEVA.refs || []), ...nuevas]; if (!yaHay && (NUEVA.tipo === 'idea' || NUEVA.tipo === 'forma') && !NUEVA.pos) NUEVA.tipo = 'ref';
        if (fs.length > libres) toast('Como mucho 8 imágenes por nota: he cogido las primeras'); panelNotas(); };
      box.querySelectorAll('[data-rx]').forEach(b => b.onclick = () => { NUEVA.refs.splice(+b.dataset.rx, 1); panelNotas(); });
      $('nta').onclick = () => { X.setTool('nota'); toast('📍 Toca el modelo: cada toque añade una marca a esta nota'); };
      box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const i = +b.dataset.x; if (i === 0) { const nx = NUEVA.extra.shift(); Object.assign(NUEVA, { pieza: nx.pieza, pn: nx.pn, pos: nx.pos }); } else NUEVA.extra.splice(i - 1, 1); pinta(); panelNotas(); });
      $('nts').onclick = async () => { if (!NUEVA.texto.trim()) { $('ntm').textContent = 'Escribe qué hay que hacer'; return; } const b = $('nts'); b.disabled = true; $('ntm').textContent = 'Mandando…';
        let img = NUEVA.img || ($('ntf').checked ? foto() : ''); const E = X.ESP();
        if (NUEVA.refs && NUEVA.refs.length) { $('ntm').textContent = 'Juntando las imágenes…'; img = await lamina([...NUEVA.refs, ...(img ? [img] : [])]); $('ntm').textContent = 'Mandando…'; }
        try { await NUBE.crearNota({ modelo: MM(), esp: E ? E.id : '', pieza: NUEVA.pieza || '', pos: NUEVA.pos || null, cam: { ...camAhora(), ...(NUEVA.extra.length ? { extra: NUEVA.extra.map(m => ({ pieza: m.pieza, pn: m.pn, pos: m.pos })) } : {}) }, texto: NUEVA.texto.trim(), tipo: NUEVA.tipo, img }); NUEVA = null; FILTRO = 'abierta'; toast('📨 Nota mandada: Claude la verá'); await cargaNotas(); }
        catch (e) { b.disabled = false; $('ntm').textContent = '⚠ ' + e.message; } };
      return; }
    const L2 = NOTAS.filter(n => n.modelo === MM()), ab = L2.filter(n => n.estado !== 'hecha'), he = L2.filter(n => n.estado === 'hecha'), V2 = FILTRO === 'abierta' ? ab : he;
    const HI = he.filter(n => n.extra && n.extra.ver).sort((a, b) => b.rts - a.rts), avisoBtn = window.Notification && Notification.permission === 'default';
    box.innerHTML = `<h3>📝 Notas para Claude</h3><p>Marca en el modelo lo que hay que arreglar y explícalo. Las ve todo el equipo; Claude las lee, lo arregla y te contesta aquí.</p>
      ${barraUso()}<div class="r" style="display:flex;gap:5px;flex-wrap:wrap"><button id="ntp" class="on">📍 Marcar en el modelo</button><button id="ntg">📝 Nota general</button><button id="ntrf">🖼️ Referencias</button><button id="ntpc">🎨 Pincel</button>${avisoBtn ? '<button id="ntav">🔔 Avisarme</button>' : ''}</div>
      <div class="tabs"><button data-f="abierta" class="${FILTRO === 'abierta' ? 'on' : ''}">Por hacer (${ab.length})</button><button data-f="hecha" class="${FILTRO === 'hecha' ? 'on' : ''}">Hechas (${he.length})${he.some(nueva) ? `<span class="nv">🆕 ${he.filter(nueva).length}</span>` : ''}</button><button data-f="hist" class="${FILTRO === 'hist' ? 'on' : ''}">🕘 Historial</button></div>
      ${FILTRO === 'hist' ? (HI.map(n => `<div class="nt hecha hi" data-id="${n.id}"><div><b>v${esc(String(n.extra.ver))}</b> <span class="m">· ${NUBE.hace(n.rts)} · pidió ${esc(n.autor)}</span></div><div class="tx">${esc(String(n.texto).split('\n')[0].slice(0, 140))}</div><div class="r">${n.foto ? `<button data-n="foto">${abiertaFoto[n.id] ? '🖼 Ocultar foto' : '🖼 Cómo era antes'}</button>` : ''}<button data-n="volver">↩ Volver a como estaba antes de esto</button></div>${abiertaFoto[n.id] ? `<img src="${abiertaFoto[n.id]}" alt="">` : ''}</div>`).join('') || '<p>Aún no hay cambios publicados con número de versión. A partir de ahora cada cambio aparecerá aquí.</p>') : (V2.map(n => `<div class="nt ${n.estado}${nueva(n) ? ' nuevo' : ''}" data-id="${n.id}"><div><span class="num">${numero(n)}</span><b>${TIPOS[n.tipo] || esc(n.tipo)}</b> ${chip(n)}${nueva(n) ? '<span class="nv">🆕 Claude te contestó</span>' : ''} <span class="m">· ${esc(n.autor)} · ${NUBE.hace(n.ts)}${n.pieza ? ' · ' + esc((objDe(n.pieza) && nm(objDe(n.pieza))) || 'pieza que ya cambió') : ''}${n.cam && n.cam.extra && n.cam.extra.length ? ` · 📍 ${n.cam.extra.length + 1} marcas` : ''}</span></div>
        <div class="tx">${esc(n.texto)}</div>${n.resp ? `<div class="rs">🤖 <b>Claude:</b> ${esc(n.resp)}</div>` : ''}${extraHtml(n, n.autor === yo.nick || yo.nivel === 'admin')}${n.estado === 'hecha' && n.quien ? `<div class="m">✔ hecha por ${esc(n.quien)} · ${NUBE.hace(n.rts)}</div>` : ''}
        ${abiertaFoto[n.id] ? `<img src="${abiertaFoto[n.id]}" alt="">` : ''}${RESP && RESP.id === n.id ? `<textarea id="nrt" placeholder="Contesta a Claude: qué falta, qué no te gusta o qué más cambiar…">${esc(RESP.t)}</textarea><div class="r"><button data-n="rsend" class="on">📨 Mandar respuesta</button><button data-n="rno">Cancelar</button></div>` : ''}
        <div class="r">${n.cam || n.pieza ? '<button data-n="ir">👁 Ir</button>' : ''}${n.foto ? `<button data-n="foto">${abiertaFoto[n.id] ? '🖼 Ocultar foto' : '🖼 Foto'}</button>` : ''}
          ${(n.autor === yo.nick || yo.nivel === 'admin') && !(RESP && RESP.id === n.id) ? '<button data-n="resp">💬 Responder</button>' : ''}${n.estado !== 'hecha' ? '<button data-n="ok">✔ Hecha</button>' : '<button data-n="re">↺ Reabrir</button>'}${n.autor === yo.nick || yo.nivel === 'admin' ? '<button data-n="del">🗑</button>' : ''}</div></div>`).join('') || `<p>${FILTRO === 'abierta' ? 'No hay nada pendiente.' : 'Todavía no hay notas hechas.'}</p>`)}
      <div class="r" style="display:flex;justify-content:flex-end"><button id="ntx">Cerrar</button></div>`;
    $('ntx').onclick = () => box.classList.add('hide');
    $('ntp').onclick = () => { PINCEL = false; X.setTool('nota'); toast('📍 Toca el modelo donde está lo que hay que arreglar'); };
    $('ntpc').onclick = () => { PINCEL = true; X.setTool('nota'); toast('🎨 Toca la pieza que quieres pintar'); };
    if ($('ntav')) $('ntav').onclick = async () => { try { await Notification.requestPermission(); } catch (e) {} toast(Notification.permission === 'granted' ? '🔔 Te avisaré cuando Claude conteste' : 'Sin permiso: te avisaré solo dentro del Taller'); panelNotas(); };
    $('ntg').onclick = () => { NUEVA = { pieza: '', pn: '', pos: null, tipo: 'idea', texto: '', extra: [] }; TRAZOS = []; panelNotas(); };
    /* empezar directamente una nota de referencias para un modelo nuevo: abre el selector de imágenes (sin foto de la vista) */
    $('ntrf').onclick = () => { NUEVA = { pieza: '', pn: '', pos: null, tipo: 'ref', texto: '', extra: [], refs: [], sinFoto: true }; TRAZOS = []; panelNotas(); setTimeout(() => $('ntri') && $('ntri').click(), 30); };
    box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { FILTRO = b.dataset.f; panelNotas(); });
    box.querySelectorAll('.nt').forEach(c => { const n = NOTAS.find(x => x.id === c.dataset.id); if (!n) return;
      /* tocar la tarjeta (fuera de los botones): va a la vista de la nota y enseña su foto; la respuesta nueva queda leída */
      c.onclick = async e => { if (e.target.closest('button,textarea')) return; leida(n); irA(n); if (n.foto && !abiertaFoto[n.id]) { try { abiertaFoto[n.id] = (await NUBE.imgNota(n.id)).img; } catch (er) {} } panelNotas(); cargaBadge(); };
      const t = c.querySelector('#nrt'); if (t) { stopK(c); t.oninput = () => RESP.t = t.value; setTimeout(() => t.focus(), 30); }
      const x = n.extra || {};
      c.querySelectorAll('[data-op]').forEach(b => b.onclick = async () => { b.disabled = true; try { await NUBE.cambiarNota(n.id, { elige: x.preg.ops[+b.dataset.op] }); toast('📨 Respuesta mandada a Claude'); leida(n); await cargaNotas(); } catch (er) { b.disabled = false; toast('⚠ ' + er.message); } });
      c.querySelectorAll('[data-vv]').forEach(b => b.onclick = () => { const v = x.vars[+b.dataset.vv], T = window.__taller; if (T && T.VAR) { T.VAR.elegir(v.t || 'mochila', v.k); toast('👁 ' + v.n); } });
      c.querySelectorAll('[data-vo]').forEach(b => b.onclick = async () => { b.disabled = true; try { await NUBE.cambiarNota(n.id, { voto: x.vars[+b.dataset.vo].k }); toast('👍 Voto mandado a Claude'); leida(n); await cargaNotas(); } catch (er) { b.disabled = false; toast('⚠ ' + er.message); } });
      c.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => { const a = b.dataset.n;
      if (a === 'ir') { leida(n); irA(n); cargaBadge(); }
      else if (a === 'resp') { leida(n); RESP = { id: n.id, t: '' }; panelNotas(); cargaBadge(); }
      else if (a === 'rno') { RESP = null; panelNotas(); }
      else if (a === 'volver') { b.disabled = true; const E = X.ESP();
        try { await NUBE.crearNota({ modelo: MM(), esp: E ? E.id : '', pieza: n.pieza || '', pos: n.pos || null, cam: n.cam || null, texto: `↩ Vuelve a dejarlo como estaba antes de la v${n.extra.ver} (deshacer: «${String(n.texto).split('\n')[0].slice(0, 120)}»)`, tipo: 'idea', img: '' }); FILTRO = 'abierta'; toast('📨 Pedido a Claude: volver atrás'); await cargaNotas(); } catch (er) { b.disabled = false; toast('⚠ ' + er.message); } }
      else if (a === 'rsend') { const r = (RESP.t || '').trim(); if (!r) return toast('Escribe tu respuesta'); b.disabled = true;
        /* la respuesta se añade a la nota (con la de Claude delante, para que se lea como una conversación) y la nota vuelve a «Por hacer» */
        const hilo = n.texto + (n.resp ? `\n\n🤖 Claude: ${n.resp}` : '') + `\n\n💬 ${yo.nick || 'Respuesta'}: ${r}`;
        try { await NUBE.cambiarNota(n.id, { texto: hilo.slice(-2000), estado: 'abierta' }); RESP = null; FILTRO = 'abierta'; toast('📨 Respuesta mandada: Claude la verá'); await cargaNotas(); } catch (er) { b.disabled = false; toast('⚠ ' + er.message); } }
      else if (a === 'foto') { if (abiertaFoto[n.id]) delete abiertaFoto[n.id]; else { b.textContent = '…'; try { abiertaFoto[n.id] = (await NUBE.imgNota(n.id)).img; } catch (e) { toast('⚠ ' + e.message); } } panelNotas(); }
      else if (a === 'ok' || a === 're') { try { await NUBE.cambiarNota(n.id, { estado: a === 'ok' ? 'hecha' : 'abierta' }); await cargaNotas(); } catch (e) { toast('⚠ ' + e.message); } }
      else if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '¿Borrar?'; b.classList.add('warn'); setTimeout(() => { delete b.dataset.sure; b.textContent = '🗑'; b.classList.remove('warn'); }, 2500); return; }
        try { await NUBE.borrarNota(n.id); await cargaNotas(); } catch (e) { toast('⚠ ' + e.message); } } }); }); }

  /* al cambiar de modelo (alien ↔ pieza del valle): sus notas y sus chinchetas */
  HOOK.galeria = () => { NUEVA = null; NOTAS = []; $('tlnb').textContent = ''; pinta(); panelNotas(); cargaNotas(); };
  HOOK.panel = k => { const r = $('tlr'), n = $('tln'), c = $('tlc');
    if (k === 'refs') { r.classList.toggle('hide'); n.classList.add('hide'); c.classList.add('hide'); panelRefs(); }
    if (k === 'notas') { n.classList.toggle('hide'); r.classList.add('hide'); c.classList.add('hide'); if (!n.classList.contains('hide')) { panelNotas(); cargaNotas(); } } };
  return { REF: () => REF, NOTAS: () => NOTAS, cargaNotas, encajar, SLOTS, PL, PINS, foto, cajaModelo };
}
