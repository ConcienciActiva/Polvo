// ============================================================
//  TRAJES DEL TALLER — trajes puestos encima del alien para probarlos (solo el Taller; el juego no se toca)
//  Cada traje es una "piel" que usa la MISMA geometría del alien (brazos y piernas se rehacen cada fotograma),
//  empujada un poco hacia fuera en el shader y pintada zona a zona con una función de la posición.
//  1 · Buzo del polvo (elegido por Conciencia): lona mostaza acolchada, peto de metal con remaches, collarín de latón,
//      cinturón de cuero con plomos, reloj de presión azul, puños de metal y botas; sin casco, sin guantes y sin manguera.
//  2 · Rojo de la mochila (Conciencia, 2026-12-18): los materiales de la mochila magnética en el traje — rojo con grano, metal gris
//      cepillado, fibra de carbono negra, ranura naranja, un dial cian pequeño — y aros grises finos que flotan en las muñecas.
// ============================================================
import * as TX from './taller-texturas.js';
export const LISTA = [['ninguno', 'Sin traje'], ['buzo', 'Buzo del polvo (lona mostaza y peto de metal)'], ['rojo', 'Rojo de la mochila (metal, carbono y aros que flotan)']];

export function crear({ THREE, g }) {
  const A = g.AL, LAY = A.body.layers.mask;
  const C = h => new THREE.Color(h), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const v3 = h => { const c = C(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
  const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: A.body.material.gradientMap });
  const brillo = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
  const mallas = qué => { const out = []; A.root.traverse(o => { if (o.isMesh && qué.includes(o.geometry) && o.material.type !== 'MeshBasicMaterial' && !o.userData.trPiel) out.push(o); }); return out; };
  const torso = A.body, brazos = mallas(A.arms), piernas = mallas(A.legs);
  const NECK = 57.5;

  let puesto = [], tela = 't-lisa';
  /* como el resto del alien (markAlien del juego): marca el stencil, así la silueta azul de "alien detrás de algo" no sale encima del traje */
  const marca = m => { m.renderOrder = 10; Object.assign(m.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); };
  const pon = (o, par) => { o.traverse(m => { m.layers.mask = LAY; if (m.isMesh) { marca(m); if (!m.userData.trHull) m.userData.tlVar = 1; } }); par.add(o); puesto.push(o); return o; };
  const quita = () => { for (const o of puesto) o.parent && o.parent.remove(o); puesto = []; };

  /* la piel: glsl recibe p (posición en la pieza) y t (0 abajo, 1 arriba); a<.5 = ahí no hay traje.
     zona(y, t) dice lo mismo en JavaScript para que al tocar la cabeza o las manos no se elija el traje */
  /* brazos y piernas son tubos (anillo a anillo desde el hombro o la cadera hasta la mano o el pie): aL = 1 arriba, 0 en la punta.
     Así puños, manos y botas siguen al brazo aunque se levante (nota de Jancel 65wumlws: con los brazos arriba la mano salía gris) */
  function largo(G) { if (G.attributes.aL) return G.attributes.aL.array; const { nSeg, nRad } = G.userData, n = G.attributes.position.count, P = G.attributes.position.array, a = new Float32Array(n), an = new Float32Array(n);
    for (let v = 0; v < n; v++) an[v] = (v % nRad) / nRad;   /* aA: vuelta alrededor del tubo (0..1), para rayas a lo largo del brazo */
    G.setAttribute('aA', new THREE.BufferAttribute(an, 1));
    const ring = (i, j) => (i * nRad + j) * 3;
    for (let v = 0; v < n; v++) { const i = Math.floor(v / nRad); if (i <= nSeg) { a[v] = 1 - i / nSeg; continue; }
      const d0 = Math.hypot(P[v * 3] - P[ring(0, 0)], P[v * 3 + 1] - P[ring(0, 0) + 1], P[v * 3 + 2] - P[ring(0, 0) + 2]), d1 = Math.hypot(P[v * 3] - P[ring(nSeg, 0)], P[v * 3 + 1] - P[ring(nSeg, 0) + 1], P[v * 3 + 2] - P[ring(nSeg, 0) + 2]); a[v] = d0 < d1 ? 1 : 0; }
    G.setAttribute('aL', new THREE.BufferAttribute(a, 1)); return a; }
  function piel(mesh, glsl, off, zona, base) {   /* base: color de la tela; la textura del material solo va donde el traje es de tela */
    mesh.geometry.computeBoundingBox(); const B = mesh.geometry.boundingBox, m0 = mesh.material;
    const tubo = !!(mesh.geometry.userData && mesh.geometry.userData.nSeg), AL = tubo ? largo(mesh.geometry) : null;
    /* el cuerpo se deforma cada fotograma (la cabeza se inclina y tuerce el cuello): el traje se pinta con la forma de reposo (A.base),
       si no, al bajar la cabeza la barbilla bajaba de la línea del cuello y salía pintada de metal (nota de Jancel sjutujuc) */
    const reposo = !tubo && mesh === torso && A.base && A.base.length === mesh.geometry.attributes.position.array.length, B0 = A.base0 || A.base;   /* base0: la cabeza antes de la forma de Jancel, para que la línea del cuello no suba por la barbilla */
    const aR = () => { const G = mesh.geometry; if (!G.attributes.aR || G.attributes.aR.array !== B0) G.setAttribute('aR', new THREE.BufferAttribute(B0, 3)); };
    if (reposo) aR();
    const U = { uOff: { value: off }, uB0: { value: B.min.clone() }, uB1: { value: B.max.clone() } };
    const fn = `uniform vec3 uB0; uniform vec3 uB1; varying vec3 vP; varying float vL; varying float vA;
      float fr(float v){ return fract(v); }
      float h1(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      vec4 pinta(vec3 p){ float t = ${tubo ? 'vL' : 'clamp((p.y-uB0.y)/(uB1.y-uB0.y),0.,1.)'}; float cx = (uB0.x+uB1.x)*.5; float w = (uB1.x-uB0.x); ${glsl} }`;
    const vs = s => 'uniform float uOff; varying vec3 vP; varying float vL; varying float vA;' + (tubo ? ' attribute float aL; attribute float aA;' : '') + (reposo ? ' attribute vec3 aR;' : '') + '\n' + s.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = ' + (reposo ? 'aR' : 'position') + '; vL = ' + (tubo ? 'aL; vA = aA' : '0.; vA = 0.') + '; transformed += normal * uOff;');
    const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: m0.gradientMap });
    TX.reposo({ THREE, A }, mesh); const UT = TX.medida({ A }, mesh), id = tela;
    m.onBeforeCompile = (sh, r) => { if (m0.onBeforeCompile) { TX.SIN.on = true; try { m0.onBeforeCompile(sh, r); } finally { TX.SIN.on = false; } } Object.assign(sh.uniforms, U); sh.vertexShader = vs(sh.vertexShader);
      sh.fragmentShader = fn + '\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 pc = pinta(vP); if (pc.a < .5) discard; vec4 diffuseColor = vec4( pc.rgb, opacity );'); if (base) TX.mete(sh, id, UT, `distance(normalize(pc.rgb), normalize(${base})) < .13`); };
    /* clave por el contenido del código, no por su largo: con dos trajes, si sus códigos medían lo mismo, compartían programa y salían con los colores del otro */
    const hk = [...glsl].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
    m.customProgramCacheKey = () => 'traje:' + hk + ':' + off + '|tx:' + id;
    const S = new THREE.Mesh(mesh.geometry, m); S.userData.trPiel = 1; S.frustumCulled = false;
    /* las pasadas con material único (la silueta azul del alien detrás de las cosas, la profundidad del Taller) no saben que el traje va
       por fuera: dibujarían el cuerpo debajo y la silueta salía encima del traje (nota de Jancel xun6dxu5). Ahí el traje no se dibuja */
    const salta = (o, sc, G) => { if (sc && sc.overrideMaterial) { o.userData.trDR = G.drawRange.count; G.drawRange.count = 0; } };
    const vuelve = (o, G) => { if (o.userData.trDR != null) { G.drawRange.count = o.userData.trDR; o.userData.trDR = null; } };
    S.onAfterRender = (r, sc, cam, G) => vuelve(S, G);
    S.onBeforeRender = (r, sc, cam, G0) => { salta(S, sc, G0); if (reposo) aR(); const G = mesh.geometry; G.computeBoundingBox(); U.uB0.value.copy(G.boundingBox.min); U.uB1.value.copy(G.boundingBox.max); };
    const r0 = THREE.Mesh.prototype.raycast;
    S.raycast = function (rc, hits) { const L = []; r0.call(this, rc, L); const G = mesh.geometry; G.computeBoundingBox(); const b = G.boundingBox, inv = this.matrixWorld.clone().invert();
      for (const h of L) { const p = h.point.clone().applyMatrix4(inv); if (reposo && h.face) p.y = (B0[h.face.a * 3 + 1] + B0[h.face.b * 3 + 1] + B0[h.face.c * 3 + 1]) / 3; const t = AL && h.face ? (AL[h.face.a] + AL[h.face.b] + AL[h.face.c]) / 3 : (p.y - b.min.y) / Math.max(1e-6, b.max.y - b.min.y); if (zona(p.y, t)) { h.distance -= off; h.object = this; hits.push(h); } } };   /* el traje va por fuera: gana al cuerpo que tiene debajo */
    /* contorno negro propio, solo donde hay traje */
    const h = new THREE.MeshBasicMaterial({ color: 0x1c201c, side: THREE.BackSide });
    h.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, { uOff: { value: off + .32 } }); sh.vertexShader = vs(sh.vertexShader);
      sh.fragmentShader = fn + '\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 pc = pinta(vP); if (pc.a < .5) discard; vec4 diffuseColor = vec4( diffuse, opacity );'); };
    h.customProgramCacheKey = () => 'trajeH:' + hk + ':' + off;
    const H = new THREE.Mesh(mesh.geometry, h); H.onBeforeRender = (r, sc, cam, G) => salta(H, sc, G); H.onAfterRender = (r, sc, cam, G) => vuelve(H, G); H.userData.trHull = 1; H.userData.trPiel = 1; H.frustumCulled = false; H.raycast = () => {}; S.add(H);
    return pon(S, mesh); }
  const anillo = (R, t, y, c, sy = 1, borde = 0) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, t, 14, 48).rotateX(Math.PI / 2), toon(c)); m.position.set(0, y, 1); m.scale.set(1, sy, 1);
    /* contorno negro como el del alien: el mismo aro un poco más grueso, por dentro (cara de atrás) */
    if (borde) { const h = new THREE.Mesh(new THREE.TorusGeometry(R, t + borde, 14, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1c201c, side: THREE.BackSide })); h.userData.trHull = 1; h.raycast = () => {}; m.add(h); }
    return pon(m, torso); };
  const reloj = (pos, ry, R, aro) => { const d = new THREE.Group(); d.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, .6, 32).rotateX(Math.PI / 2), toon(aro)));
    const f = new THREE.Mesh(new THREE.CylinderGeometry(R * .76, R * .76, .65, 32).rotateX(Math.PI / 2), brillo(0x4fc7ff)); f.position.z = .1; d.add(f);
    const n = new THREE.Mesh(new THREE.BoxGeometry(.22, R * .65, .2), brillo(0xffffff)); n.position.set(.25, .25, .5); n.rotation.z = -.6; d.add(n);
    d.position.copy(pos); if (ry && ry.isVector3) d.lookAt(pos.clone().add(ry)); else d.rotation.y = ry; return pon(d, torso); };

  /* ======== BUZO DEL POLVO ======== */
  /* naranja vivo de la referencia de Jancel (nota 7ccjqbuf); antes mostaza 0xd6a548 / 0xb98a35 */
  /* segunda nota: más saturada y más clara, y el collarín del mismo color que la lona */
  const LONA_HEX = 0xffbd44, LONA_K = 1.3, LONA = `(${v3(LONA_HEX)}*${LONA_K})`, COSTURA = `(${v3(0xf3a62e)}*1.12)`,   /* 7ª vuelta: más amarillo y más luminoso */ METAL = v3(0xa7aeb7), METAL2 = v3(0x8c939c);
  function buzo() {
    piel(torso, `
      if (p.y > ${NECK + 1.3}) return vec4(0.);
      float a = atan(p.x, p.z);
      if (p.y > 44.) return vec4(fr(a*4.) < .5 ? ${METAL} : ${METAL2}, 1.);   // peto de metal
      if (p.y > 43.) return vec4(${v3(0x5d6168)},1.);
      if (p.y > 26. && p.y < 29.5) return vec4(${v3(0x5a3a26)},1.);   // cinturón de cuero
      if (abs(p.x) < .35 && p.z > 0.) return vec4(${v3(0xeb9a1e)},1.);   // costura
      return vec4(fr(p.y/4.5) < .07 ? ${COSTURA} : ${LONA}, 1.);`, .6, y => y <= NECK + 1.3, LONA);
    for (const b of brazos) piel(b, `
      if (t < .15) return vec4(0.);   // sin guantes: la mano verde al aire (la muñeca está en t≈.15)
      if (t < .22) return vec4(fr(atan(p.x-cx, p.z)*4.) < .5 ? ${METAL} : ${METAL2},1.);   // puño de metal
      if (t > .8) return vec4(fr(vA*7.) < .5 ? ${METAL} : ${METAL2},1.);   // hombro con las mismas rayas que el peto (nota de Jancel ehq3ujmt)
      return vec4(fr(t*7.) < .1 ? ${COSTURA} : ${LONA},1.);`, .75, (y, t) => t >= .15, LONA);
    for (const l of piernas) piel(l, `
      if (t < .39) return vec4(${v3(0x2c2f35)},1.);   // bota (t a lo largo de la pierna: .39 ≈ media espinilla)
      if (t < .45) return vec4(${METAL},1.);
      return vec4(fr(t*6.) < .1 ? ${COSTURA} : ${LONA},1.);`, .75, () => true, LONA);
    for (let k = 0; k < 16; k++) { if ([3, 4, 5, 11, 12, 13].includes(k)) continue;   /* sin los tres remaches de cada lado (nota de Jancel pczex7r2) */ const a = k / 16 * Math.PI * 2, R = 8.95; const m = new THREE.Mesh(new THREE.SphereGeometry(.45, 10, 8), toon(0xd8b25a)); m.position.set(Math.sin(a) * R, 44.6, Math.cos(a) * R * .93 + .2); pon(m, torso); }
    { const co = anillo(6.6, 2.2, NECK - .7, 0xffffff, .8, .32), id = tela, UT = { uTR: { value: 8 }, uTZ: { value: 0 } }; co.material.color.set(LONA_HEX).multiplyScalar(LONA_K); TX.reposo({ THREE, A }, co);
      co.material.onBeforeCompile = sh => TX.mete(sh, id, UT); co.material.customProgramCacheKey = () => 'collarin|tx:' + id; }   // collarín, del color de la lona
    reloj(V(4.6, 49.6, 8.4), V(.51, .14, .85), 2.6, 0x1c201c);   // reloj de presión; aro negro (nota de Jancel veze7zqp), arriba en el peto (nota de Jancel 284teqdj)
    for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(3, 2.3, 1.3), toon(0x5d6168)); w.position.set(s * 6.4, 27.8, 7.9); w.rotation.y = s * .6; pon(w, torso); }   // plomos
  }


  /* ======== ROJO DE LA MOCHILA ========
     el mismo rojo con grano de la mochila; hombros y parte alta del pecho de metal cepillado con un filo oscuro; cintura, puños y botas altas
     de fibra de carbono (como el faldón de la mochila); franja negra con rejilla delante y detrás (como su columna); ranura naranja y un dial cian
     pequeño en el pecho (el de la mochila, en chico); collarín de metal; aros grises finos que flotan en las muñecas (firma magnética) */
  const RJ = `(${v3(0xe05a50)}*1.12)`, GR = v3(0xb7bcc4), GR2 = v3(0x8d939b), GRO = v3(0x5d636b), NE = v3(0x2c3036), NE2 = v3(0x3d434c), NAR = v3(0xf2962f);
  const CARB = `((mod(floor(q.x*1.6)+floor(q.y*1.6),4.) < 2.) ? ${NE2} : ${NE})`, GRANO = `(h1(floor(p*3.)) < .5 ? 1.03 : .97)`,
    CEPI = `(fr(p.y*1.1 + h1(vec3(floor(p.y*1.1)))*.3) < .5 ? ${GR} : mix(${GR},${GR2},.55))`;
  /* aro gris con contorno negro; quieto = sin animación */
  const aroG = (R, T = .4, TH = .68) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.TorusGeometry(R, T, 10, 72), toon(0xb7bcc4)); g.add(m);
    const h = new THREE.Mesh(new THREE.TorusGeometry(R, TH, 10, 72), new THREE.MeshBasicMaterial({ color: 0x1c201c, side: THREE.BackSide })); h.userData.trHull = 1; h.raycast = () => {}; g.add(h); return g; };
  function rojo() {
    piel(torso, `
      if (p.y > ${NECK + .2}) return vec4(0.);
      float th = atan(p.x, p.z - .85); vec2 q = vec2(th*9., p.y);
      vec3 c = ${RJ} * ${GRANO};
      if (p.y > 46.) c = ${CEPI};                                               // metal cepillado arriba
      if (abs(p.y - 46.) < .45) c = ${GRO};                                     // filo oscuro del metal
      if (p.y > 25. && p.y < 29.5) c = ${CARB};                                 // cintura de carbono
      if (abs(p.y - 29.6) < .2 || abs(p.y - 24.9) < .2) c = ${GR};
      if (p.z > 2. && abs(p.x) < 1.6 && p.y > 29.5 && p.y < 45.) c = fr(p.y*.7) < .14 ? ${GR2} : ${NE};   // franja negra con rejilla, como la columna de la mochila
      if (p.z < -2. && abs(p.x) < 2.2 && p.y > 29.5 && p.y < 46.) c = ${NE};
      if (p.x > 4. && p.x < 5.6 && p.y > 36. && p.y < 41.5 && p.z > 3.) c = ${NAR};   // ranura naranja
      return vec4(c, 1.);`, .6, y => y <= NECK + .2, RJ);
    for (const b of brazos) piel(b, `
      if (t < .17) return vec4(0.);   // mano verde al aire
      vec2 q = vec2(vA*30., t*40.); vec3 c = ${RJ} * ${GRANO};
      if (t > .8) c = ${CEPI};
      if (abs(t - .8) < .012) c = ${GRO};
      if (t < .27) c = ${CARB};                                                 // puño de carbono
      if (abs(t - .27) < .01) c = ${GR};
      if (abs(t - .55) < .012) c = ${GR2};                                      // costura de metal en el codo
      return vec4(c,1.);`, .75, (y, t) => t >= .17, RJ);
    for (const l of piernas) piel(l, `
      vec2 q = vec2(vA*30., t*40.); vec3 c = ${RJ} * ${GRANO};
      if (t < .4) c = ${CARB};                                                  // bota alta de carbono
      if (abs(t - .4) < .012) c = ${GR};
      if (abs(t - .62) < .02) c = ${CEPI};                                      // rodillera de metal
      return vec4(c,1.);`, .75, () => true, RJ);
    /* collarín de metal */
    { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 1.5, 14, 56).rotateX(Math.PI / 2).scale(1, .75, 1), toon(0xb7bcc4)));
      const h = new THREE.Mesh(new THREE.TorusGeometry(6.4, 1.82, 14, 56).rotateX(Math.PI / 2).scale(1, .75, 1), new THREE.MeshBasicMaterial({ color: 0x1c201c, side: THREE.BackSide })); h.userData.trHull = 1; h.raycast = () => {}; g.add(h);
      g.position.set(0, NECK - .8, .9); pon(g, torso); }
    /* dial cian pequeño en el pecho */
    { const d = new THREE.Group(); d.add(new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, .6, 32).rotateX(Math.PI / 2), toon(0x2c3036)));
      d.add(new THREE.Mesh(new THREE.TorusGeometry(1.75, .32, 10, 40), toon(0xd5d9df)));
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .3, 28).rotateX(Math.PI / 2), brillo(0x6ff3ff)); gl.position.z = .25; d.add(gl);
      d.position.set(-4.4, 41.5, 8.9); d.lookAt(V(-4.4, 41.5, 8.9).add(V(-.45, .05, .9))); pon(d, torso); }
    /* (el aro fino que flotaba sobre el cuello se quitó: nota de Jancel qwejwax2) */
    /* aros de las muñecas: siguen el anillo 27 del tubo del brazo (algo por encima de la muñeca), a su medida;
       más ceñidos y más finos (nota de Jancel 893nnalm: antes separados 1,1 del brazo y de 0,4 de grosor) */
    for (const b of brazos) { const { nRad } = b.geometry.userData, P = b.geometry.attributes.position, c = V(), c2 = V(), w = V(), g = aroG(2.3, .24, .42); pon(g, b);
      const anillo = (i, out) => { out.set(0, 0, 0); for (let j = 0; j < nRad; j++) out.add(w.fromBufferAttribute(P, i * nRad + j)); return out.multiplyScalar(1 / nRad); };
      for (const m of g.children) m.frustumCulled = false;
      g.children[0].onBeforeRender = g.children[1].onBeforeRender = () => { anillo(27, c); anillo(25, c2); let rad = 0; for (let j = 0; j < nRad; j++) rad += w.fromBufferAttribute(P, 27 * nRad + j).distanceTo(c);
        g.scale.setScalar((rad / nRad + .75) / 2.3); g.position.copy(c); g.lookAt(c2.applyMatrix4(b.matrixWorld)); g.updateMatrixWorld(true); /* sin esto el aro iba un dibujo por detrás de la mano */ }; }
  }

  const TRAJES = { buzo, rojo };
  let actual = 'ninguno';
  function poner(k) { if (k === actual && (k === 'ninguno' || puesto.length)) return; quita(); actual = TRAJES[k] ? k : 'ninguno'; if (TRAJES[k]) TRAJES[k](); }
  /* las piezas del traje puesto (para aislar, el alambre y las notas con chincheta); vacío si se pide otro traje */
  const piezas = k => (k == null || k === actual) ? puesto.slice() : [];
  /* cambiar el material de la tela: se vuelve a vestir con él */
  function ponTela(k) { if (k === tela) return; tela = k; if (actual !== 'ninguno') { quita(); TRAJES[actual](); } }
  return { poner, ponTela, piezas, actual: () => actual };
}
