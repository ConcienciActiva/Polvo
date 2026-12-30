// ============================================================
//  Taller · 🔵 Esfera: esculpir un modelo desde cero partiendo de una bola (nota de Jancel ej9kx9g3)
//  Se elige en la lista de modelos de arriba. El alien se esconde y queda una esfera lisa y muy fina de malla,
//  que se trabaja con los mismos pinceles (inflar, hundir, mover, estirar, cambiar tamaño, suavizar, borrar relieve, pintar) y con las formas.
//  Cada pincelada se fija en la malla al soltar: así se puede seguir sacando forma sin tope.
//  Se guarda sola en este aparato y, dentro de un espacio compartido, también en el espacio (así Claude puede usarla: nota de Jancel fyr8mkyn); ⬇ .obj la descarga para abrirla en Blender u otro programa.
// ============================================================
export function crear({ THREE, g, CORE, A, toast, guardada }) {
  const KEY = 'polvo-taller-esfera', R = 18, SEG = [160, 120], COL = 0x8fd47e;
  const root = new THREE.Group(); root.visible = false; g.scene.add(root);
  let m = null, on = false, saveT = 0; const UNDO = [], REDO = [];

  const geo = () => m.geometry, pos = () => geo().attributes.position;
  function nueva() { if (m) CORE.removeShape(m);
    m = CORE.makeShape({ id: CORE.nextShapeId(), t: 'bola', r: R, c: COL, p: [0, 0, 0], q: [0, 0, 0, 1], seg: SEG }, root);
    m.userData.tlEsfera = 1; CORE.ensureSd(geo()); CORE.markDirty(geo()); return m; }
  /* fija el relieve de la pincelada en la malla: la próxima parte de aquí y las normales nuevas */
  function fijar() { if (!m) return; const G = geo(), S = G.userData.tls; if (!S || !S.sd) return; CORE.post();
    CORE.clearSculpt(G); G.computeVertexNormals(); pos().needsUpdate = true; S.dirty = 1; CORE.post(); }
  const pc = () => geo().attributes.pc;
  const snap = () => ({ p: Float32Array.from(pos().array), c: pc() ? Float32Array.from(pc().array) : null });
  function poner(s) { const G = geo(), S = CORE.geoState(G); CORE.clearSculpt(G); pos().array.set(s.p); pos().needsUpdate = true; G.computeVertexNormals();
    if (s.c) { const a = CORE.ensurePc(G, [m]); a.array.set(s.c); a.needsUpdate = true; } else if (pc()) { pc().array.fill(0); pc().needsUpdate = true; }
    G.computeBoundingSphere(); S.dirty = 1; CORE.markDirty(G); }

  /* guardado en el aparato: posiciones en float32 y pintura en bytes, en base64 */
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const un64 = t => Uint8Array.from(atob(t), ch => ch.charCodeAt(0));
  function guardar() { if (!m) return; clearTimeout(saveT); saveT = setTimeout(() => { try {
    const c = pc() ? Uint8Array.from(pc().array, v => Math.round(Math.max(0, Math.min(1, v)) * 255)) : null;
    localStorage.setItem(KEY, JSON.stringify({ n: pos().count, p: b64(new Uint8Array(Float32Array.from(pos().array).buffer)), c: c ? b64(c) : null })); guardada && guardada();
  } catch (e) { toast('⚠ No cabe en el aparato: descárgala con ⬇ .obj'); } }, 400); }
  function cargar() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || d.n !== pos().count) return false;
    const p = new Float32Array(un64(d.p).buffer), c = d.c ? Float32Array.from(un64(d.c), v => v / 255) : null; poner({ p, c }); return true; } catch (e) { return false; } }

  /* lo guardado, más ligero para mandarlo: posiciones en int16 (×400) y la pintura; h dice si ya es el mismo. Vale aunque la esfera no esté abierta */
  function paquete() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return null; const p = new Float32Array(un64(d.p).buffer), q = Int16Array.from(p, v => Math.round(Math.max(-81, Math.min(81, v)) * 400));
    const s = b64(new Uint8Array(q.buffer)); let h = 7; for (const t of [s, d.c || '']) for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return { esfera: 1, n: d.n, seg: SEG, q: s, c: d.c || '', h }; } catch (e) { return null; } }

  /* .obj con color por vértice (lo leen Blender, MeshLab…) */
  function obj() { if (!m) return; const G = geo(), P = pos(), ix = G.index.array, C = pc(), base = new THREE.Color(COL), col = new THREE.Color(); let s = '# Polvo de otro cielo · esfera esculpida en el Taller\no esfera\n';
    for (let i = 0; i < P.count; i++) { col.copy(base); if (C) { const a = C.getW(i); col.r += (C.getX(i) - col.r) * a; col.g += (C.getY(i) - col.g) * a; col.b += (C.getZ(i) - col.b) * a; }
      s += `v ${P.getX(i).toFixed(4)} ${P.getY(i).toFixed(4)} ${P.getZ(i).toFixed(4)} ${col.r.toFixed(3)} ${col.g.toFixed(3)} ${col.b.toFixed(3)}\n`; }
    for (let t = 0; t < ix.length; t += 3) s += `f ${ix[t] + 1} ${ix[t + 1] + 1} ${ix[t + 2] + 1}\n`;
    const u = URL.createObjectURL(new Blob([s], { type: 'text/plain' })), l = document.createElement('a'); l.href = u; l.download = 'polvo-esfera.obj'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }

  /* la bola se pone donde está el alien, apoyada un poco por encima del suelo; el plano de simetría del pincel (x del alien) la parte por la mitad */
  function colocar() { A.root.updateMatrixWorld(true); const c = A.root.getWorldPosition(new THREE.Vector3()); root.position.set(c.x, (A.ry ?? c.y) + R + 3, c.z); root.quaternion.copy(A.root.getWorldQuaternion(new THREE.Quaternion())); }
  return {
    get on() { return on; },
    list: () => on && m ? CORE.addList(root) : [],
    encender() { if (!m) { nueva(); cargar(); } colocar(); on = true; root.visible = true; A.root.visible = false; return root.position.clone(); },
    junto(dx) { colocar(); root.position.x += dx; root.updateMatrixWorld(true); },   /* 👽 Al lado: se aparta para que quepa el alien */
    apagar() { if (!on) return; on = false; root.visible = false; A.root.visible = true; },
    /* pincelada: antes se guarda cómo estaba (para deshacer); al soltar se fija y se guarda */
    antes() { UNDO.push(snap()); if (UNDO.length > 30) UNDO.shift(); REDO.length = 0; },
    despues() { fijar(); guardar(); },
    deshacer() { if (!UNDO.length) return toast('Nada que deshacer'); fijar(); REDO.push(snap()); poner(UNDO.pop()); guardar(); toast('Deshecho'); },
    rehacer() { if (!REDO.length) return toast('Nada que rehacer'); fijar(); UNDO.push(snap()); poner(REDO.pop()); guardar(); toast('Rehecho'); },
    otra() { UNDO.push(snap()); nueva(); colocar(); try { localStorage.removeItem(KEY); } catch (e) {} toast('🔵 Esfera nueva'); },
    nombre: '🔵 Esfera', que: 'la esfera', vista: 'esfera', prefijo: 'esf:', obj, paquete, R, get nv() { return m ? pos().count : 0; }, get nu() { return UNDO.length; }, get nr() { return REDO.length; },
  };
}
