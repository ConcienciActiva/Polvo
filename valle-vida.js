// ============================================================
//  VIDA DEL VALLE — vegetación, musgo, viento constante y día y noche
//  Va encima de valle.js (?lab&valle). Diseño: fondo-ia/ESTUDIO-3-PLANTAS-Y-MOVIMIENTOS.md
//  - Hierba: la misma del juego (viento, ráfagas, se aparta al paso del alien y deja rastro)
//  - Plantas de Viñales muchísimo tiempo después: palma real, palma candelabro, yagruma-paraguas, ceiba, ceibón-odre,
//    corcho-colmena, guano-erizo, marabú-red, bromelia-cisterna, bambú-órgano, mariposa, helechos, lianas, musgo
//  - Un solo viento para todo (el mismo ruido que la hierba) · reloj de día y noche con luciérnagas y estrellas
// ============================================================
const U = 30;
/* el mismo viento que la hierba del juego (copiado de WIND_GLSL para que todo se mueva a la vez) */
const WIND = `float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
const vec2 WD=vec2(.917,.4);
float windAt(vec2 xz,float t){vec2 p=xz*.0042-WD*t*.32;return (wn(p)*.62+wn(p*2.35+vec2(7.3,1.9)-WD*t*.25)*.38)*1.55-.3;}
`;

/* modelos hechos en Blender (fondo-ia/blender-valle/valle_modelos.py → modelos/valle/valle.glb):
   se cargan antes de montar el valle; cada uno queda como geometría con color por vértice (y 'aW' = 1 en las alas) */
export async function cargar(THREE) {
  const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()), M = {}; M.__flora = await import('./valle-flora.js' + v);
  const gl = await new Promise((ok, ko) => new GLTFLoader().load('./modelos/valle/valle.glb?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()), ok, undefined, ko));
  gl.scene.updateMatrixWorld(true);
  /* copia directa de cada atributo por el índice (toNonIndexed de three hace lo mismo con un bucle genérico, más lento al cargar) */
  const flat = src => { const ix = src.index.array, n = ix.length, out = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(src.attributes)) { if (a.isInterleavedBufferAttribute) return src.toNonIndexed(); const s = a.array, w = a.itemSize, d = new s.constructor(n * w);
      for (let i = 0, o = 0; i < n; i++) { const j = ix[i] * w; for (let c = 0; c < w; c++) d[o++] = s[j + c]; } out.setAttribute(k, new THREE.BufferAttribute(d, w, a.normalized)); }
    return out; };
  gl.scene.traverse(o => { if (!o.isMesh) return; const src = o.geometry, gg = src.index ? flat(src) : src.clone(); gg.applyMatrix4(o.matrixWorld);
    const ca = gg.attributes.color, n = gg.attributes.position.count, C = new Float32Array(n * 3), A = new Float32Array(n), D = new Float32Array(n);
    for (let i = 0; i < n; i++) { C[i * 3] = ca ? ca.getX(i) : 1; C[i * 3 + 1] = ca ? ca.getY(i) : 1; C[i * 3 + 2] = ca ? ca.getZ(i) : 1; const w = ca && ca.itemSize === 4 ? ca.getW(i) : 1; A[i] = w < .25 ? 1 : 0; D[i] = w > .25 && w < .75 ? 1 : 0; }
    for (const k of Object.keys(gg.attributes)) if (!['position', 'normal'].includes(k)) gg.deleteAttribute(k);
    gg.setAttribute('color', new THREE.BufferAttribute(C, 3)); gg.setAttribute('aW', new THREE.BufferAttribute(A, 1)); gg.setAttribute('aD', new THREE.BufferAttribute(D, 1)); if (!gg.attributes.normal) gg.computeVertexNormals();
    const key = o.name.replace(/_\d+$/, ''); (M[key] = M[key] || []).push(gg); });
  await Promise.all([['__fauna', 'fauna'], ['__ins', 'insectos'], ['__chi', 'chipojo'], ['__cue', 'cuervo'], ['__cot', 'cotorra']].map(async ([k, f]) => { M[k] = await import(`./valle-${f}.js` + v); }));
  M.__bichos = (await import('./valle-bichos.js' + v)).bichos; M.__ficha = (await import('./valle-ficha.js' + v)).ficha; M.__eco = (await import('./valle-eco.js' + v)).eco; M.__choques = (await import('./valle-choque.js' + v)).choques; return M; }

export function vida(THREE, g, V, G, MODS = null) {
  const { segD, riverD, riverW, mogQ, marabu, inRect, FUR, DOL, MOG, TALL, WL, MIRA, inPed, SHIP, nz2, sst, polyD, moist, FANS, ARROYO, SINK, SPRING, TRAILS, GULLY } = V._;
  const hM = V.hM, Wd = V.W, GR = g.GRASS, uTime = GR.u.uTime, uGD = GR.u.uGD, uGF = GR.u.uGF, uGA = GR.u.uGA;
  let sd = 9137; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const NIGHT = { value: 0 }, YO = { pos: new THREE.Vector3(0, -1e5, 0), paso: { value: 0 } };   // noche · dónde está el alien y si anda (las plantas bajas se apartan). Nada se vuelve transparente: decisión de Conciencia
  const LOW = new URLSearchParams(location.search).has('ligero') || !!window.__LIGERO || matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;   // móvil: menos de todo
  const OBJS = [];                                              // troncos y rocas que chocan con el alien                                   // 0 de día, 1 de noche (para lo que brilla)

  /* ---------- materiales: dos tonos de luz como el resto del juego, y el viento en el vértice ---------- */
  const GMt = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 232, 232, 232, 255]), 3, 1);   /* ESTUDIO-7 A.0 #3: techo 232, no 255: las hojas finas de canto ya no destellan en blanco */ GMt.minFilter = GMt.magFilter = THREE.NearestFilter; GMt.needsUpdate = true;
  /* ---------- piezas: se juntan en una sola geometría por especie (con color por vértice) ---------- */
  const tmpC = new THREE.Color();
  /* carga (2026-12-20): toNonIndexed de three copia también las uv (que part borra justo después) con un bucle genérico; montar el valle
     se llevaba ~1,5 s solo en eso. Esta copia directa de posición y normal hace lo mismo más deprisa */
  function flat(geo) { const ix = geo.index.array, n = ix.length, out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal']) { const a = geo.attributes[k]; if (!a || a.itemSize !== 3 || a.isInterleavedBufferAttribute) continue; const s = a.array, d = new Float32Array(n * 3);
      for (let i = 0, o = 0; i < n; i++, o += 3) { const j = ix[i] * 3; d[o] = s[j]; d[o + 1] = s[j + 1]; d[o + 2] = s[j + 2]; }
      out.setAttribute(k, new THREE.BufferAttribute(d, 3)); }
    return out.attributes.position ? out : geo.toNonIndexed(); }
  function part(geo, mtx, col) { const gg = geo.index ? flat(geo) : geo.clone(); gg.applyMatrix4(mtx); const n = gg.attributes.position.count, c = new Float32Array(n * 3);
    tmpC.setHex(col); for (let i = 0; i < n; i++) { c[i * 3] = tmpC.r; c[i * 3 + 1] = tmpC.g; c[i * 3 + 2] = tmpC.b; } gg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'color'].includes(k)) gg.deleteAttribute(k); return gg; }
  function merge(list) { let n = 0; for (const p of list) n += p.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const p of list) { if (!p.attributes.normal) p.computeVertexNormals(); P.set(p.attributes.position.array, o * 3); N.set(p.attributes.normal.array, o * 3); C.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); return out; }
  const M4 = () => new THREE.Matrix4(), mt = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  const blob = (det = 0) => new THREE.IcosahedronGeometry(1, det);

  /* ---------- colocar: cada especie es un InstancedMesh con su viento ---------- */
  const all = [], CIE = new THREE.Group(); CIE.userData.keep = true; CIE.name = 'cielo'; g.scene.add(CIE); let LUG = null;   /* LUG: el lugar donde está el alien si no es el valle (valle-lugares.js) */
  const SPOTS = {};
  const TONO = new Set(['bosque', 'mara', 'guano', 'cand', 'odre', 'yag', 'real', 'bambu', 'corcho', 'mari', 'brom']);
  /* las plantas y los elementos son los de valle-flora.js (los mismos del Taller). Cada llamada pide unos sitios; aquí se asientan bien:
     nada flota en una cuesta, lo tendido sigue la inclinación del suelo y dos plantas no nacen una dentro de otra.
     SUERTE: la semilla que había tras montar cada geometría antigua, para que ninguna planta cambie de sitio respecto al valle de siempre */
  const J = MODS && MODS.__flora ? MODS.__flora.jardin(THREE, { G, scene: g.scene, renderer: g.renderer, u: { uTime, uGD, uGF, uGA }, NIGHT, YO, LOW }) : null; let nP = 0;
  const SUERTE = (LOW ? 'real:1197087261 ceiba:17544252 cand:1596859573 bosque:2039758158 yag:438780552 roto:581653446 quemado:1199871608 chapa:416103807 terron:752458135 bosque:1612276473 odre:1144397677 corcho:1225408350 guano:1719077254 bambu:1897487625 mari:2128310455 bambu:1924253141 mara:829196804 roca:692305922 flor:632816640 flor:47758527 brom:1872634639 bosque:1045098664 real:327367421'
    : 'real:1197087261 ceiba:17544252 cand:1596859573 bosque:1421365625 yag:98494080 roto:978065080 quemado:1585076875 chapa:996671206 terron:177197699 bosque:2030177757 odre:2101648557 corcho:374242318 guano:289856197 bambu:1836666608 mari:644041634 bambu:1155517890 mara:255073464 roca:1676752362 flor:843731212 flor:455705629 brom:475053747 bosque:1975720246 real:861833664').split(' ').map(q => q.split(':'));
  const PIE = { ceiba: 80, real: 15, yag: 26, bosque: 22, cand: 15, odre: 32, corcho: 20, guano: 8, bambu: 26, mari: 13, brom: 12, flor: 3, mara: 10, roca: 24, roto: 16, quemado: 14, chapa: 12, terron: 13, hormigas: 58 }, TUMBA = { roca: .5, chapa: .9, terron: .8, brom: .8, quemado: .4, flor: .4 }, HUELLA = [];
  const alt = (X, Z) => { const [x, y] = V.Mm(X, Z); return hM(x, y) * U; }, _up = new THREE.Vector3(0, 1, 0), _no = new THREE.Vector3(), _qi = new THREE.Quaternion();
  function asienta(key, X, Z, k, o) { const r = PIE[key] * k, a = alt(X + r, Z), b = alt(X - r, Z), c = alt(X, Z + r), d = alt(X, Z - r), y = alt(X, Z), t = TUMBA[key] || 0; const mi = Math.min(y, a, b, c, d); o.position.set(X, y + (mi - y) * Math.max((1 - t) * .8, y - mi > r * .7 ? .95 : 0), Z);   /* en lo muy empinado se hunde hasta el lado bajo */
    if (t) { _no.set((b - a) / (2 * r), 1, (d - c) / (2 * r)).normalize(); _qi.setFromUnitVectors(_up, _no); o.quaternion.premultiply(_qi.slerp(new THREE.Quaternion(), 1 - t)); } }
  function hueco(key, x, y, k) { let [X, Z] = Wd(x, y); const r = PIE[key] * k; for (let v = 0; v < 4; v++) { let choca = 0; for (const h of HUELLA) { const dx = X - h[0], dz = Z - h[1], d = Math.hypot(dx, dz), f = (r + h[2]) * .92 - d; if (f > 0) { const q = f / Math.max(d, .5); X += dx * q; Z += dz * q; choca = 1; } } if (!choca) break; } const m = V.Mm(X, Z); if ((V.blockedM(...m) && !V.blockedM(x, y)) || Math.hypot(m[0] - x, m[1] - y) > 4) [X, Z] = Wd(x, y); HUELLA.push([X, Z, r]); return [X, Z]; }
  /* cada planta recuerda su receta (s): dónde está, giro, tamaño y sus choques; así el modo Crear puede recolocarla igual que se sembró */
  const TODOS = [], POR = new Map(), OBR = new THREE.Object3D(); OBR.rotation.order = 'YXZ';
  function matriz(s) { let tx = s.tilt; const { key, X, Z, ry, k } = s; if (key === 'roto') tx = Math.max(-.22, Math.min(.22, Math.atan2(alt(X, Z) - alt(X + Math.sin(ry) * 200, Z + Math.cos(ry) * 200), 200)));
    OBR.rotation.set(tx, ry, 0); asienta(key, X, Z, k, OBR); OBR.position.y -= s.sink * U * k; OBR.scale.setScalar(k * J.escala(key)); OBR.updateMatrix(); const m = V.Mm(X, Z); s.x = m[0]; s.y = m[1]; s.Y = OBR.position.y; return OBR.matrix; }
  function choca(s) { if (s.key === 'bosque' && !s.col && !V.blockedM(s.x, s.y)) s.col = 10; const { X, Z, ry, k, col, caps, obs } = s; let j = 0; const p = (x, y, r) => { const o = obs[j++] || (obs.push({}), OBJS.push(obs[j - 1]), window.__game && s.vivo && g.OBJ.push(obs[j - 1]), obs[j - 1]); if (s.q) { x = 1e8; r = 0; } o.x = x; o.y = y; o.r = r; };
    if (col) p(X, Z, col * (key_k(s))); if (caps) for (const [cx, cz, r] of caps) p(X + (cx * Math.cos(ry) + cz * Math.sin(ry)) * k, Z + (-cx * Math.sin(ry) + cz * Math.cos(ry)) * k, r * k); }
  const key_k = s => s.key === 'roca' ? s.k * .9 : s.e0 ? s.k / s.e0 : 1;   /* si se agranda en el modo Crear, su choque también */
  function apunta(s) { s.id = s.id || `${s.key}:${Math.round(s.X)}:${Math.round(s.Z)}`; while (POR.has(s.id)) s.id += '+'; s.e0 = s.k; s.base = { x: s.X, z: s.Z, r: s.ry, e: s.k }; TODOS.push(s); POR.set(s.id, s); }
  function plant(key, spots, { sink = 0, col = 0, caps = null } = {}) {   /* caps: círculos de choque extra [x, z, r] en el sitio del modelo (antes de girarlo) */
    const su = SUERTE[nP++]; if (!spots.length || !J) return; if (su && su[0] === key) sd = +su[1];
    const nv = LOW ? 1 : key === 'roca' ? 3 : ['bosque', 'mara', 'quemado', 'terron'].includes(key) ? 2 : 1, per = Array.from({ length: nv }, () => []), tc = new THREE.Color();
    spots.forEach(([x, y, sc = 1, rot, tilt = 0], i) => { const ry = rot ?? R(0, 6.283), k = sc * R(.85, 1.15), [X, Z] = hueco(key, x, y, k); const s = { key, X, Z, k, ry, tilt, sink, col, caps, obs: [], vi: i % nv, i: per[i % nv].length }; per[i % nv].push([matriz(s).clone(), s]); (SPOTS[key] = SPOTS[key] || []).push(s); choca(s); apunta(s); });
    per.forEach((L, vi) => { if (!L.length) return; let C = null; if (TONO.has(key)) { C = new Float32Array(L.length * 3); L.forEach((_, i) => { const a = key === 'bosque' ? 2 : 1, v = 1 + R(-.06, .06) * a - (a - 1) * .04, w = R(-.03, .03) * a; tc.setRGB(v + w, v, v - w).toArray(C, i * 3); }); }   /* (ESTUDIO-9 B.4.5) cada ejemplar un ±6 % de tono */
      const im = J.pon(key, vi, L.map(q => q[0]), C, !LOW || ['ceiba', 'cand', 'odre'].includes(key)); for (const q of L) q[1].im = im; }); }
  const free = (x, y, r = 1.5) => inRect(x, y) && !marabu(x, y) && !V.blockedM(x, y) && !MOG.some(m => mogQ(m, x, y) < 1.04) && !(riverD(x, y).d < riverW(riverD(x, y).x) + r) && !inPed(x, y)
    && Math.hypot(x - SHIP.x, y - SHIP.y) > 8 && Math.hypot(x - MIRA.x, y - MIRA.y) > MIRA.r + 1;
  const inFur = (x, y, k = 3) => { const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by); return s.t > -.1 && s.t < 1.1 && s.d < (2 + 2.2 * Math.max(0, Math.min(1, s.t))) * k; };
  const scatter = (n, fn, tries = 40) => { const out = []; for (let i = 0; i < n * tries && out.length < n; i++) { const p = fn(); if (p) out.push(p); } return out; };
  const onMogTop = m => { const a = R(0, 6.283), q = R(0, .9); return [m.x + Math.cos(a) * m.a * q, m.y + Math.sin(a) * m.b * q]; };

  /* palmas reales: los "testigos" sueltos del fondo del valle (reubicadas ESTUDIO-11 §3: abren vista desde ceiba/loma este y enmarcan vado, bajada del mirador y loma de inicio) */
  plant('real', [[61, 67], [100.5, 92], [138.5, 83], [47, 91], [86.5, 90.5], [30, 58]].map(p => [...p, 1]), { amp: 24, H: 620, stiff: 3.2, vars: 3, col: 14, see: false, gk: .85, fq: .56 });   /* las palmas delante se ven enteras (decisión de Conciencia) */
  /* ceiba sola en la pradera */
  plant('ceiba', [[40, 70, 1.35, .4]], { amp: 7, H: 600, stiff: 3.5, vars: 1, col: 52, gk: .45, fq: .7 });
  /* palma candelabro en cimas y cornisas de los mogotes (una en el borde norte del Mirador, fuera del eje de la cámara) */
  plant('cand', [...scatter(9, () => onMogTop(MOG[0])), ...scatter(5, () => onMogTop(MOG[1])), [138.2, 46.2], [101.5, 27], [40, 28]], { amp: 10, H: 320, stiff: 3, vars: 3, col: 22, see: false, gk: .55, tr: .05 });
  /* bosque en las cimas (despeja la repisa del Mirador, ESTUDIO-19 / ESTUDIO-21) */
  plant('bosque', [...scatter(LOW ? 26 : 46, () => onMogTop(MOG[0])), ...scatter(LOW ? 12 : 22, () => { const p = onMogTop(MOG[1]); return p && Math.hypot(p[0] - MIRA.x, p[1] - MIRA.y) > 8.5 ? p : null; })].map(([x, y]) => [x, y, R(.9, 1.4)]), { amp: 6, H: 260, stiff: 2.5, vars: 4, gk: .5, fq: .7 });
  /* yagruma-paraguas: la primera que vuelve tras el choque (despeja el cono del balcón de la ceiba sobre la dolina y marca el rodeo por la Loma Norte) */
  plant('yag', [[24, 84], [33, 88], [26, 72], [22, 74], [47.5, 31], [85, 31.5], [98.5, 31], [64, 43.5]],   /* claros viejos: donde cayó un árbol hace años y hay humedad */ { amp: 18, H: 310, stiff: 2.4, vars: 3, col: 21, silver: true, gk: 1.1 });
  /* ---- el choque (es reciente: nada ha vuelto a crecer todavía) ---- */
  { const dx = FUR.bx - FUR.ax, dy = FUR.by - FUR.ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, travel = Math.atan2(ux, uy);
    const along = (t, side) => { const w = 2 + 2.2 * t; return [FUR.ax + dx * t - uy * side * w * R(2.2, 3.2), FUR.ay + dy * t + ux * side * w * R(2.2, 3.2)]; };
    /* árboles partidos a los dos lados del surco: la copa cayó hacia donde iba la nave */
    plant('roto', [[.12, 1], [.18, -1], [.33, 1], [.47, -1], [.62, 1]].map(([t, sd]) => [...along(t, sd), 1, travel + R(-.35, .35)]), { amp: 4, H: 200, vars: 3, col: 12, caps: [[0, 45, 11], [0, 90, 10], [0, 135, 9], [0, 180, 40]] });   /* el tronco caído y la copa en el suelo, hacia +z */
    /* tocones quemados en el abanico de fuego */
    plant('quemado', scatter(12, () => { const t = R(.3, 1), sd = rnd() < .5 ? 1 : -1, w = 2 + 2.2 * t, off = R(1.3, 1.5 + 6 * (t - .2)); const p = [FUR.ax + dx * t - uy * sd * (w + off), FUR.ay + dy * t + ux * sd * (w + off)]; return free(...p, 1) ? p : null; }), { amp: 0, H: 60, vars: 3, glow: true, col: 9 });
    /* chapas de la nave: más cuanto más cerca de la nave */
    plant('chapa', scatter(30, () => { const t = Math.sqrt(rnd()) * .6 + .45, sd = R(-1, 1), w = 2 + 2.2 * Math.min(1, t); const p = [FUR.ax + dx * t - uy * sd * w * 2.2 + R(-2, 2), FUR.ay + dy * t + ux * sd * w * 2.2 + R(-2, 2)]; return inRect(...p) && Math.hypot(p[0] - SHIP.x, p[1] - SHIP.y) > 5 ? p : null; }), { amp: 0, H: 50, vars: 4, shadow: false });
    /* terrones en las alas del surco */
    plant('terron', scatter(40, () => { const t = R(.15, 1), sd = rnd() < .5 ? 1 : -1, w = 2 + 2.2 * t; const p = [FUR.ax + dx * t - uy * sd * w * R(1.6, 3.4), FUR.ay + dy * t + ux * sd * w * R(1.6, 3.4)]; return free(...p, 1) ? p : null; }), { amp: 0, H: 50, vars: 3, shadow: false });
    /* la onda del golpe tumbó un poco los árboles cercanos a la nave, hacia fuera */
    plant('bosque', [[103, 57], [106.5, 74.5], [87, 75], [100, 79]].map(([x, y]) => [x, y, 1, Math.atan2(x - SHIP.x, y - SHIP.y), .38]), { amp: 4, H: 260, vars: 2, col: 10 }); }
  /* ceibón-odre al pie de los mogotes (despeja la cañada central y la subida/bajada del mirador; guía hacia la cueva y la pedrera) */
  plant('odre', [[95, 28], [118, 27], [56, 26], [118, 52], [79, 22.8]], { amp: 4, H: 220, stiff: 3.5, vars: 2, col: 36, see: false, gk: .45 });
  /* cono de vista del balcón de la ceiba ([38.5,71.5] → [29,80], ±25°, 3–12 m): aparta cícadas y helechos que tapan la dolina */
  const ceibaCone = (x, y) => { const dx = x - 38.5, dy = y - 71.5, d = Math.hypot(dx, dy);
    if (d < 3 || d > 12) return false; return (dx * -9.5 + dy * 8.5) / (d * 12.7475) > .906; };
  /* corcho-colmena: grupo en la dolina (fuera del cono de la ceiba) y faroles naturales al pie de la pedrera y a la salida de la bajada del Mirador */
  plant('corcho', [...scatter(9, () => { const a = R(0, 6.28), q = R(.2, .8), x = DOL.x + Math.cos(a) * DOL.rx * q, y = DOL.y + Math.sin(a) * DOL.ry * q; return Math.hypot(x - 27, y - 70) > 3.5 && !ceibaCone(x, y) ? [x, y] : null; }), [121, 65.5], [117, 70], [131.5, 73.5]], { amp: 6, H: 120, vars: 3, glow: true, col: 15 });
  /* guano-erizo en el prado seco de la torre de hormigas */
  plant('guano', scatter(12, () => { const x = R(112, 140), y = R(70, 94); return free(x, y) && Math.hypot(x - 127.5, y - 84) > 3.5 ? [x, y] : null; }), { amp: 9, H: 130, stiff: 2.2, vars: 3, col: 7, gk: .55, tr: .06 });
  /* bambú-órgano y mariposa en las orillas (repartidos a lo largo de arroyo, poza honda y vado para dar ritmo al paseo junto al río) */
  const bank = (x, side = -1) => { const R0 = riverD(x, 100); let y = 100; for (let k = 0; k < 40; k++) { const r = riverD(x, y); if (Math.abs(r.d - riverW(r.x) - 2) < .4) break; y += side * .3; } return [x, y]; };
  plant('bambu', [[15, 0], [41, 0], [70, 0], [92, 0], [114, 0], [131, 0]].map(([x]) => bank(x)).filter(([x, y]) => free(x, y, .5)), { amp: 38, H: 320, stiff: 2.1, vars: 3, col: 22, see: false, gk: 1.3 });
  plant('mari', [...scatter(10, () => { const P = rnd() < .5 ? ARROYO : [[SPRING.x, SPRING.y + .6], [28.6, 77.5], [SINK.x, SINK.y - 3.4]], i = Math.floor(rnd() * (P.length - 1)), t = rnd(); const p = [P[i][0] + (P[i + 1][0] - P[i][0]) * t + R(-1.4, 1.4), P[i][1] + (P[i + 1][1] - P[i][1]) * t + R(-1.4, 1.4)]; return polyD(...p, P) > .7 ? p : null; }), ...scatter(26, () => { const x = R(10, 155); const [bx, by] = bank(x); const p = [bx + R(-1, 1), by - R(0, 1.5)]; return free(...p, .3) ? p : null; })], { amp: 12, H: 55, stiff: 1.7, vars: 3, shadow: false, gk: .9, fq: 1.15 });
  /* bambú también en los abanicos húmedos de las cañadas */
  plant('bambu', FANS.slice(1).map(F => [F.x + 2.5, F.y + 1.5]), { amp: 38, H: 320, stiff: 2.1, vars: 2, col: 22, see: false, gk: 1.3 });
  /* marabú-red por todo el borde (es el límite) */
  { const list = []; const MS = LOW ? 3.4 : 2.6; for (let x = 1; x < 160; x += MS) for (let y = 1; y < 111; y += MS) { const jx = x + Math.sin(y * 3.1) * 1, jy = y + Math.cos(x * 2.7) * 1; if (marabu(jx, jy) && !MOG.some(m => mogQ(m, jx, jy) < 1)) list.push([jx, jy, R(.9, 1.15) * (.85 + .12 * Math.min(5, V._.maraDepth(jx, jy))) * (LOW ? 1.2 : 1)]); }   /* más alto cuanto más hondo */
    plant('mara', list, { amp: 4, H: 80, stiff: 2.4, vars: 4, gk: .4, tr: .04 }); }
  /* rocas con musgo: pie de los mogotes, alrededor de la dolina y del manantial, y en la pedrera */
  { const rocks = scatter(60, () => { const m = pick(MOG), a = R(0, 6.283); let q = 1.03; const x = m.x + Math.cos(a) * m.a * q * 1.02, y = m.y + Math.sin(a) * m.b * q * 1.02; return inRect(x, y) && !marabu(x, y) && hM(x, y) < 6 ? [x, y, R(.7, 1.6)] : null; });
    for (let i = 0; i < 14; i++) { const a = R(0, 6.283); rocks.push([DOL.x + Math.cos(a) * DOL.rx * R(.9, 1.1), DOL.y + Math.sin(a) * DOL.ry * R(.9, 1.1), R(.8, 1.8)]); }
    const nearPed = (x, y) => { const q = segD(x, y, V._.PED.ax, V._.PED.ay, V._.PED.bx, V._.PED.by); return q.t > -.3 && q.t < 1.2 && q.d < V._.PED.w + 3; };
    plant('roca', rocks.filter(([x, y]) => !inFur(x, y, 1.2) && !nearPed(x, y) && Math.hypot(x - 40, y - 70) > 5.5), { amp: 0, H: 100, vars: 4, sink: .2, col: 28 }); }
  /* bromelias en las cornisas (pie de las paredes) */
  /* anillo de flores alrededor de la ceiba (r 7–11 m) y una piedra plana soleada junto a una raíz para sentarse a mirar la manada */
  plant('flor', scatter(LOW ? 40 : 70, () => { const a = R(0, 6.283), r = R(7, 11); const x = 40 + Math.cos(a) * r, y = 70 + Math.sin(a) * r; return free(x, y, .4) ? [x, y, R(.9, 1.4)] : null; }), { amp: 12, H: 15, stiff: 1.7, vars: 4, shadow: false, gk: .9, fq: 1.15 });
  plant('flor', scatter(LOW ? 30 : 60, () => { const x = R(10, 150), y = R(40, 100); return free(x, y, .4) && !marabu(x, y) ? [x, y, R(.8, 1.2)] : null; }), { amp: 12, H: 15, stiff: 1.7, vars: 3, shadow: false, gk: .9, fq: 1.15 });
  /* las ocho primeras, junto al camino y a la sombra: casi todas caían dentro de la pared del mogote y nadie podía llegar a beber (valle-tocar.js). Se cambian de sitio, no de número: el sorteo de las demás plantas sigue igual */
  const BEBE = [[28, 39], [36, 74], [44, 82.5], [74.5, 86.5], [101.5, 93.5], [91, 73], [130.5, 58.5], [87, 31.5]];
  plant('brom', scatter(18, () => { const m = pick(MOG), a = R(0, 6.283), x = m.x + Math.cos(a) * m.a * 1.0, y = m.y + Math.sin(a) * m.b * 1.0; return inRect(x, y) && !marabu(x, y) && Math.hypot(x - MIRA.x, y - MIRA.y) > 6.5 ? [x, y] : null; }).map((q, i) => BEBE[i] || q), { amp: 6, H: 60, vars: 2, shadow: false, gk: .6, tr: .05 });
  /* selva del fondo, al otro lado del río (ESTUDIO-19: despeja orilla sur para que el río y el vado respiren) */
  plant('bosque', Array.from({ length: LOW ? 45 : 90 }, (_, i) => [-10 + i * (LOW ? 4 : 2) + R(-.6, .6), 118.5 + R(0, 7.5), R(1.0, 1.45)]), { amp: 6, H: 260, vars: 3 });
  plant('real', Array.from({ length: 8 }, () => [R(0, 160), R(113, 118), R(1, 1.2)]), { amp: 24, H: 620, stiff: 3.2, vars: 2, see: false, gk: .85, fq: .56 });

  /* ---------- retoques del modo Crear ---------- lista publicada (valle-retoques.json) y, encima, el borrador de quien edita: se aplican antes de que nadie mire SPOTS */
  const TRONCO = { real: 14, ceiba: 52, cand: 22, yag: 21, roto: 12, quemado: 9, odre: 36, corcho: 15, guano: 7, bambu: 22, roca: 28, bosque: 10 }, HUERTO = {};
  const _box = new THREE.Box3(), _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _ry = new THREE.Ray(), _p = new THREE.Vector3(), MOL = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ED = J && {
    todos: () => TODOS, busca: id => POR.get(id), puede: k => k in PIE && k !== 'hormigas', radio: s => PIE[s.key] * s.k,
    pon(s, r) { s.X = r.x; s.Z = r.z; s.ry = r.r; s.k = r.e; s.q = !!r.q; choca(s); if (s.q) s.im.quita(s.i); else s.im.pone(s.i, matriz(s)); },
    nuevo(r) { const key = r.t; if (!ED.puede(key)) return null; const s = { key, id: r.id, nueva: 1, vivo: ED.vivo, X: r.x, Z: r.z, k: r.e, ry: r.r, tilt: 0, sink: key === 'roca' ? .2 : 0, col: TRONCO[key] || 0, caps: key === 'roto' ? [[0, 45, 11], [0, 90, 10], [0, 135, 9], [0, 180, 40]] : null, obs: [], vi: 0, q: !!r.q };
      let h = HUERTO[key]; if (!h || h.n >= h.cap) h = HUERTO[key] = J.pon(key, 0, [], TONO.has(key) ? new Float32Array(40 * 3).fill(1) : null, !LOW || ['ceiba', 'cand', 'odre'].includes(key), 40);
      s.im = h; s.i = h.n; matriz(s); apunta(s); s.base.q = 1; (SPOTS[key] = SPOTS[key] || []).push(s); h.pone(s.i, OBR.matrix); if (s.q) h.quita(s.i); choca(s); return s; },
    /* a qué distancia corta el rayo esta planta (la malla ligera, triángulo a triángulo) */
    corta(s, rc, max, cam) { const gm = s.im.geometry; if (!gm.boundingBox) gm.computeBoundingBox(); s.im.getMatrixAt(s.i, _m); _box.copy(gm.boundingBox).applyMatrix4(_m); if (!rc.ray.intersectBox(_box, _p) || _p.distanceTo(rc.ray.origin) > max || s.im.tapa(s.i, cam)) return Infinity; MOL.geometry = gm; MOL.matrixWorld.copy(_m); const L = []; MOL.raycast(rc, L); return L.reduce((a, q) => Math.min(a, q.distance), Infinity); },
    choques() { for (const k in SPOTS) SPOTS[k] = TODOS.filter(s => s.key === k && !s.q); if (g.DNAV) g.DNAV.b = null; if (g.NAV) g.NAV.ok = false; },
    vivo: false };
  /* base = a lo que vuelve «Como estaba» o deshacer: lo publicado; lo nuevo sin publicar vuelve a no estar */
  if (ED) { const pasa = (L, pub) => { for (const r of L || []) { let s = POR.get(r.id); if (s) ED.pon(s, r); else if (r.n) s = ED.nuevo(r); if (s && pub) s.base = { x: r.x, z: r.z, r: r.r, e: r.e, q: r.q }; } }; pasa(window.__retoques, 1); pasa(window.__borrador, 0); ED.choques(); ED.vivo = true; }

  /* la torre de hormigas nueva ocupa el sitio de la de valle.js */
  if (J) { const [X, Z] = Wd(127.5, 84), vieja = G.children.find(c => c.isGroup && Math.hypot(c.position.x - X, c.position.z - Z) < 2); if (vieja) G.remove(vieja); const o = new THREE.Object3D(); o.rotation.y = -2.2; asienta('hormigas', X, Z, 1, o); o.updateMatrix(); J.pon('hormigas', 0, [o.matrix.clone()], null, true); }

  /* ---------- lianas que cuelgan de los bordes de los mogotes ---------- */
  { const pos = [], cols = []; const c1 = new THREE.Color(0x3d6b35), c2 = new THREE.Color(0x5a8f45);
    for (const m of MOG) for (let i = 0; i < (m.n === 'grande' ? 70 : 34); i++) { const a = R(0, 6.283); let x = m.x + Math.cos(a) * m.a * .985, y = m.y + Math.sin(a) * m.b * .985; if (!inRect(x, y) || Math.hypot(x - MIRA.x, y - MIRA.y) < 9.5) continue;
      const top = m.H * .85 * U, len = R(.3, .8) * top, [X, Z] = Wd(x, y), w = R(5, 9), seg = 8, sal = yy => (V._.relieve(x, y, yy / U) + 1.6) * U; 
      for (let k = 0; k < seg; k++) { const y0 = top - len * k / seg, y1 = top - len * (k + 1) / seg, ww = w * (1 - k / seg * .6), s0 = sal(y0), s1 = sal(y1), nx = Math.cos(a) * s0, nz = Math.sin(a) * s0, mx = Math.cos(a) * s1, mz = Math.sin(a) * s1;
        pos.push(X + nx - ww, y0, Z + nz, X + nx + ww, y0, Z + nz, X + mx + ww * .8, y1, Z + mz, X + nx - ww, y0, Z + nz, X + mx + ww * .8, y1, Z + mz, X + mx - ww * .8, y1, Z + mz);
        /* (B.4.3) y otra cinta en cruz: así no desaparece de canto al girar la cámara, en observar o en 1ª persona */
        pos.push(X + nx, y0, Z + nz - ww, X + nx, y0, Z + nz + ww, X + mx, y1, Z + mz + ww * .8, X + nx, y0, Z + nz - ww, X + mx, y1, Z + mz + ww * .8, X + mx, y1, Z + mz - ww * .8);
        for (let j = 0; j < 12; j++) { const cc = i % 3 ? c1 : c2; cols.push(cc.r, cc.g, cc.b); } } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals();
    /* el viento de las lianas va al revés: lo de abajo se mueve más (cuelgan) */
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GMt, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime }); sh.vertexShader = WIND + 'uniform float uTime;\n' + sh.vertexShader.replace('#include <project_vertex>', `
  vec4 wp=modelMatrix*vec4(transformed,1.);float w=windAt(wp.xz,uTime);float k=fract(position.y*.0017);float sw=sin(uTime*1.3+wp.x*.01+wp.z*.013);
  wp.xz+=(WD*(w*.6+.2)+vec2(.3,-.6)*sw*.3)*14.*(.4+k);vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`); };
    const li = new THREE.Mesh(gg, m); li.receiveShadow = true; G.add(li); all.push(li); }

  const GC = [new THREE.Color(0xa9b45e), new THREE.Color(0x6aa846), new THREE.Color(0x9fc761), new THREE.Color(0x86b552), new THREE.Color(0x4f7d46), new THREE.Color(0x9c8a55), new THREE.Color(0xa8673f), new THREE.Color(0x3c7d63), new THREE.Color(0x86a43c)];
  /* ---------- hierba: la del juego (viento, ráfagas, se aparta al pasar el alien y deja rastro) ---------- */
  const PASTO = [];
  if (GR.u && GR.u.uBase) GR.u.uBase.value = .9;   /* en el valle se mira desde arriba: la base oscura hacía motas */
  const GM0 = (GR.chunks && GR.chunks[0]) || GR.stalks   /* para copiar la capa del suelo (L_FLOOR) */;
  { const CH = 600, X0 = -2400, Z0 = -1650, cells = new Map(), key = (X, Z) => Math.floor((X - X0) / CH) + ',' + Math.floor((Z - Z0) / CH);
    const add = (kind, X, Z, sx, sy, col, gcol) => { const k = kind + '|' + key(X, Z); if (!cells.has(k)) cells.set(k, { kind, list: [] }); cells.get(k).list.push([X, Z, sx, sy, col, gcol]); };
    const gC = new THREE.Color(), cc = new THREE.Color();
    for (let i = 0, NG = LOW ? 120000 : 260000; i < NG; i++) { const x = R(0, 160), y = R(0, 112);
      if (!inRect(x, y) || MOG.some(m => mogQ(m, x, y) < 1.0) || inPed(x, y)) continue;
      const r = riverD(x, y), rw = riverW(r.x); if (r.d < rw + .2) continue;
      const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by), ft = Math.max(0, Math.min(1, s.t)), fw = 2 + 2.2 * ft, inF = s.t > -.05 && s.t < 1.05;
      let dens = .17, kind = 'mata', sy = R(6, 13), sx = R(3, 5.5), col = pick([0x8fc150, 0x9ccb5a, 0x82b648, 0xadd468, 0x7fb04a]);
      if (inF && s.d < fw * 1.3) dens = .004;                                                    // tierra abierta: casi nada
      else if (inF && s.d < fw * 2.4) { dens = .06; col = pick([0xb8b46a, 0xa9a85c]); }           // hierba aplastada y polvorienta
      if (s.t > .2 && s.t < 1.15 && s.d < 1.5 + 7 * Math.max(0, s.t - .2) && s.d >= fw) { dens = .05; col = pick([0x8a7d52, 0x9d8f5c, 0x6d6a48]); }   // quemado
      if (Math.hypot(x - SHIP.x, y - SHIP.y) < 7 || Math.hypot(x - 112, y - 74) < 4) dens = .01;
      if (marabu(x, y)) dens = .05;
      if (r.d < rw + 3) { kind = 'fina'; sx = R(1.6, 2.4); sy = R(18, 30); dens = .3; col = pick([0xa9d061, 0xbcd975, 0x9cc858]); }
      if (TALL.some(T => Math.hypot((x - T.x) / T.rx, (y - T.y) / T.ry) < 1)) { kind = 'mata'; dens = .55; sx = R(9, 15); sy = R(22, 36); col = pick([0x9fba58, 0xa9c060, 0x93b052, 0xb3c46a]); }
      { const q = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); if (q < 1.1) { dens = .35; col = pick([0x5f9a44, 0x6aa648, 0x4f8a3d]); if (rnd() < .2) { kind = 'trebol'; sx = sy = R(2.4, 3.4); } } }
      const near = Math.hypot(x - 20, y - 46) < 30 || Math.hypot(x - 60, y - 80) < 26;         // más densa donde más se juega
      const mo = moist(x, y); if (kind === 'mata' && dens > .1 && dens < .5) { dens *= .55 + .8 * mo; if (mo < .35 && rnd() < .5) col = pick([0xb5b862, 0xa9ad58, 0xc2bf6e]); }   // seco al este: más rala y amarillenta
      { const td = V.trailD(x, y); if (td < 1) dens *= .12 + .88 * td; const sk = V.senda(x, y); if (sk > 0) dens *= 1 - .96 * Math.min(1, sk * 1.6); }                       // veredas: la manada la tiene pisada
      { const c = .5 + .5 * Math.sin(x * .9 + 2.1 * Math.sin(y * .37)) * Math.sin(y * 1.1 + 1.7 * Math.sin(x * .29)); if (kind === 'mata' && dens > .1 && dens < .5) { dens *= .35 + 1.5 * c * c; const g = .75 + .6 * c; sx *= g; sy *= g; } }   /* en matorrales y claros, no repartida como confeti */
      if (rnd() > dens * (near ? 1.4 : 1)) continue;
      const [X, Z] = Wd(x, y); natG(gC, x, y); add(kind, X, Z, sx, sy, col, gC.getHex()); }
    /* flores y espigas por la pradera, helechos en la dolina y al pie de las paredes */
    for (let i = 0; i < 0; i++) { const x = R(30, 130), y = R(60, 98); if (!free(x, y, 1)) continue; if (inFur(x, y, 2.4)) continue; const [X, Z] = Wd(x, y); add('flw', X, Z, R(1.6, 2.6), 0, pick([0xf2efe0, 0xf3d35a, 0xe9e2ff, 0xf6b8c8]), 0); }
    for (let i = 0; i < 1300; i++) { let x, y; const z0 = rnd(); if (z0 < .25) { const F = pick(FANS); const a = R(0, 6.28), r = R(0, F.r * 1.3); x = F.x + Math.cos(a) * r; y = F.y + Math.sin(a) * r; } else if (rnd() < .6) { const a = R(0, 6.28), q = R(0, 1.05); x = DOL.x + Math.cos(a) * DOL.rx * q; y = DOL.y + Math.sin(a) * DOL.ry * q; } else { const m = pick(MOG), a = R(0, 6.283); x = m.x + Math.cos(a) * m.a * R(1.0, 1.08); y = m.y + Math.sin(a) * m.b * R(1.0, 1.08); }
      if (!inRect(x, y) || MOG.some(m => mogQ(m, x, y) < 1) || ceibaCone(x, y)) continue; const [X, Z] = Wd(x, y), k = R(.72, 1.35), dq = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry);   /* (B.3.3) tallas variadas; frescos y azulados en la umbría de la dolina, cálidos al pie soleado de las paredes */
      const fc = gC.setHex(pick([0x4f8a3a, 0x5c9a40, 0x467e36, 0x63a046])).lerp(GC[dq < 1.1 ? 7 : 8], .3).getHex(); add('helecho', X, Z, R(12, 19) * k, R(11, 17) * k, fc, 0); }
    const GEO = { mata: GR.geos.mata, fina: GR.geos.fina, trebol: GR.geos.trebol, flw: GR.flw.geo, helecho: GR.ferns.geometry }, MAT = k => k === 'flw' ? GR.flw.mat : k === 'helecho' ? (GR.ferns.material || GR.mat) : GR.mat;
    const o = new THREE.Object3D(); let total = 0;
    for (const { kind, list } of cells.values()) { for (let i = list.length - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1), t = list[i]; list[i] = list[j]; list[j] = t; }   /* mezclada: al dibujar solo una parte, clarea por igual */ const geo = GEO[kind].clone(), im = new THREE.InstancedMesh(geo, MAT(kind), list.length), gr = new Float32Array(list.length * 3);
      list.forEach(([X, Z, sx, sy, col, gcol], i) => { const [x, y] = V.Mm(X, Z); o.position.set(X, hM(x, y) * U - .6 + (kind === 'flw' ? R(5, 11) : 0), Z); o.rotation.set(0, R(0, 6.283), 0);
        if (kind === 'flw') o.scale.setScalar(sx); else o.scale.set(sx, sy, sx); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.setHex(col));
        cc.setHex(gcol || 0x8cb650); gr[i * 3] = cc.r; gr[i * 3 + 1] = cc.g; gr[i * 3 + 2] = cc.b; });
      geo.setAttribute('aGround', new THREE.InstancedBufferAttribute(gr, 3)); im.computeBoundingSphere(); im.boundingSphere.radius += 40; im.receiveShadow = true; if (GM0) im.layers.mask = GM0.layers.mask; G.add(im); all.push(im); PASTO.push({ im, n: list.length, c: im.boundingSphere.center }); total += list.length; }
    G.userData.grass = total; }
  /* la base de cada mata nace del suelo real (ESTUDIO-9 B.3.1): seca al este, jugosa junto al agua, oscura y fresca en la dolina,
     terrosa junto a la vereda y rojiza al borde del surco; antes todas salían del mismo verde aunque el suelo fuera rojo o pisado */
  function natG(c, x, y) { const n = nz2(x, y);
    c.copy(GC[0]).lerp(GC[1], moist(x, y)).lerp(n > .5 ? GC[2] : GC[3], .35);
    const dq = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); if (dq < 1.1) c.lerp(GC[4], .45 * (1 - sst(.6, 1.1, dq)));
    const td = V.trailD(x, y); if (td < 1.6) c.lerp(GC[5], .4 * (1 - td / 1.6)); const sk = V.senda(x, y); if (sk > 0) c.lerp(GC[5], .45 * sk);
    const f = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by); if (f.t > -.05 && f.t < 1.05) { const w = 2 + 2.2 * Math.max(0, Math.min(1, f.t)); if (f.d < w * 2.2) c.lerp(GC[6], .35 * (1 - sst(w * 1.2, w * 2.2, f.d))); }
    return c; }

  /* ---------- semillas y hojitas que lleva el viento (alrededor de la cámara) ---------- */
  /* hojitas y semillas en el aire (ESTUDIO-8 A.2): antes eran 140 papelitos blancos (confeti); ahora pocas hojas en rombo curvado de colores
     naturales que caen meciéndose como una hoja de verdad, y solo corren cuando pasa una ráfaga */
  const SEEDS = LOW ? 22 : 40, seedGeo = new THREE.BufferGeometry();
  seedGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -3.6, 1.8, .5, 0, 0, 0, 3.6, -1.8, .5, 0, 0, .25, 0], 3)); seedGeo.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]); seedGeo.computeVertexNormals();
  const seeds = new THREE.InstancedMesh(seedGeo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x2a2a18 }), SEEDS), sdat = [];
  const SCOL = [0x8cc456, 0x8cc456, 0x9fcf62, 0x7db64c, 0x8cc456, 0xe5c85c, 0xe5c85c, 0xd9b04e, 0xf2a8b8, 0xf7e8a4];
  for (let i = 0; i < SEEDS; i++) { sdat.push({ x: R(-900, 900), y: R(20, 260), z: R(-900, 900), p: R(0, 6.28), s: R(1.3, 2) }); seeds.setColorAt(i, new THREE.Color(SCOL[i % SCOL.length])); }
  seeds.frustumCulled = false; CIE.add(seeds);
  /* honguitos de la torre de hormigas (ESTUDIO-17 Paso 2): volumen diurno con 3 tonos y respiración cian orgánica de noche */
  const hongM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x4ae8ce, emissiveIntensity: 0, flatShading: true }), hongG = merge([part(new THREE.SphereGeometry(1, 8, 4, 0, 6.283, 0, 1.4), M4(), 0xffffff), part(new THREE.CylinderGeometry(.25, .35, 1.2, 5).translate(0, -.6, 0), M4(), 0xffffff)]);
  hongG.deleteAttribute('color'); const hong = new THREE.InstancedMesh(hongG, hongM, 14), O3h = new THREE.Object3D(), _hc = new THREE.Color(), HCOL = [0x4b8d84, 0x5aa396, 0x3f7c76];
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + R(-.2, .2), r = R(2.1, 2.9), x = 127.5 + Math.cos(a) * r, y = 84 + Math.sin(a) * r, [X, Z] = Wd(x, y), k = R(4, 8);
    O3h.position.set(X, hM(x, y) * U + k * 1.1, Z); O3h.rotation.set(R(-.2, .2), 0, R(-.2, .2)); O3h.scale.set(k, k * .7, k); O3h.updateMatrix(); hong.setMatrixAt(i, O3h.matrix); hong.setColorAt(i, _hc.setHex(HCOL[i % 3])); }
  G.add(hong);
  /* nubes cozy (ESTUDIO-8 B.2): grupos de bolas aplastadas crema que derivan despacio, teñidas por el sol; de noche se apagan */
  const nubM = new THREE.MeshLambertMaterial({ color: 0xfffaf0, emissive: 0xfff4e4, emissiveIntensity: .55, flatShading: true, transparent: true, opacity: .92, fog: false }), nubes = new THREE.Group(); nubes.frustumCulled = false;
  for (let i = 0; i < (LOW ? 7 : 11); i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(blob(1), nubM); b.position.set(R(-300, 300) * (k ? 1 : 0), R(0, 60), R(-120, 120) * (k ? 1 : 0)); b.scale.set(R(260, 420), R(90, 140), R(200, 300)); c.add(b); }
    c.position.set(R(-9000, 9000), R(4500, 5500), R(-9000, 9000)); c.userData.v = R(14, 22); nubes.add(c); }
  CIE.add(nubes);
  /* ---------- luciérnagas (dolina, pradera, orilla y ~15 esporas sobre la torre de hormigas) y estrellas ---------- */
  const FF = 260, ffPos = new Float32Array(FF * 3), ffBase = [];
  for (let i = 0; i < FF; i++) { const z = rnd(); let x, y, hi = 90; if (z < .4) { const a = R(0, 6.28), q = R(0, 1); x = DOL.x + Math.cos(a) * DOL.rx * q; y = DOL.y + Math.sin(a) * DOL.ry * q; } else if (z < .69) { x = R(40, 95); y = R(72, 96); } else if (z < .94) { x = R(10, 150); const b = bank(x); y = b[1] - R(0, 3); } else { const a = R(0, 6.28), r = R(1.5, 4.5); x = 127.5 + Math.cos(a) * r; y = 84 + Math.sin(a) * r; hi = 165; }
    const [X, Z] = Wd(x, y); ffBase.push([X, hM(x, y) * U + R(18, hi), Z, R(0, 6.28), R(.5, 1.5)]); }
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const ffMat = new THREE.PointsMaterial({ map: dot, color: 0xd8ff7a, size: 12, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const ff = new THREE.Points(ffGeo, ffMat); ff.frustumCulled = false; G.add(ff);
  const stP = []; for (let i = 0; i < 700; i++) { const a = R(0, 6.283), e = Math.asin(R(.08, 1)), r = 12500; stP.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute('position', new THREE.Float32BufferAttribute(stP, 3));
  const stars = new THREE.Points(stGeo, new THREE.PointsMaterial({ map: dot, color: 0xffffff, size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.frustumCulled = false; CIE.add(stars);

  /* ---------- reloj de día y noche ---------- */
  let hemi = null, sun = null; g.scene.traverse(o => { if (o.isHemisphereLight && !hemi) hemi = o; if (o.isDirectionalLight && o.castShadow && !sun) sun = o; });
  const C = h => new THREE.Color(h);
  const base = { sky: hemi ? hemi.color.clone() : C(0xa9cbf2), gnd: hemi ? hemi.groundColor.clone() : C(0x6f8f62), ai: hemi ? hemi.intensity : 1.05, sc: sun ? sun.color.clone() : C(0xfff0cf), si: sun ? sun.intensity : 1.55,
    fog: g.scene.fog ? g.scene.fog.color.clone() : C(0xc3dcf0), clear: g.renderer.getClearColor(new THREE.Color()) };
  /* hora → [cielo, suelo, intensidad ambiente, color sol, intensidad sol, niebla/fondo, noche 0..1] */
  /* familias de color por hora estilo Sable (ESTUDIO-9 A y B.5): mañana crema-verde, ocaso melocotón-lavanda, noche índigo-turquesa.
     hemi.color (cielo) va siempre frío para no agrisar las sombras de la hierba; el calor lo aporta el sol (k.sc) */
  const NIGHTK = [C(0x223b6c), C(0x182f36), .47, C(0x7ec2d8), .36, C(0x102138), 1];
  const KEYS = [
    [0, ...NIGHTK],
    [4.5, C(0x243f70), C(0x193138), .47, C(0x84c6dc), .35, C(0x132640), 1],                    // madrugada índigo-turquesa
    [5.35, C(0x525d8e), C(0x2c3c40), .57, C(0xd9927c), .68, C(0x7c7084), .62],                  // pre-alba suave (ESTUDIO-20)
    [6.15, C(0xb4b4dc), C(0x74805a), .84, C(0xffbf80), 1.6, C(0xf6c8a8), .2],                 // amanecer melocotón-lavanda
    [7.2, C(0xa9cdf0), C(0x7c9c5c), base.ai * .96, C(0xffe0a4), base.si * 1.35, C(0xeadcc0), 0],             // sol bajo y dorado
    [8.6, C(0x9fd2f4), C(0x74a45a), base.ai, C(0xffefc4), base.si * 1.1, C(0xcfe6e4), 0],         // mañana crema-verde
    [13, base.sky, base.gnd, base.ai, C(0xfff7e2), base.si, base.fog, 0],                       // mediodía limpio
    [16.5, C(0xb0cdf4), C(0x7f9a58), base.ai, C(0xffe6ac), base.si * 1.08, C(0xdfe2c8), 0],      // tarde cálida
    [17.5, C(0xb4bfea), C(0x86935a), base.ai * .95, C(0xffd58c), base.si * 1.5, C(0xf3d2a4), .02],          // hora dorada: amarilla, no naranja, para que el verde siga verde
    [18.3, C(0xb0a2d4), C(0x72745a), .86, C(0xffb778), 1.8, C(0xf2b496), .16],                 // ocaso melocotón-lavanda
    [18.95, C(0x7c68a4), C(0x3c3e44), .62, C(0xee8a72), .88, C(0x8e6b82), .48],                 // ocaso tardío suave (ESTUDIO-20)
    [19.75, C(0x564a88), C(0x28303e), .53, C(0xd87ea0), .56, C(0x3b3564), .75],                 // crepúsculo violeta-coral
    [21, ...NIGHTK],
    [24, ...NIGHTK]];
  /* el reloj va más despacio en las horas bonitas (amanecer y atardecer) y algo más deprisa al mediodía plano */
  const clockK = h => (h > 5.75 && h < 7.25) || (h > 17.75 && h < 19.5) ? .65 : (h > 11 && h < 15) ? 1.15 : 1;
  const DAY = { h: 8, speed: 24 / 480 };                         // un día entero en 8 minutos
  /* scratch reutilizable (ESTUDIO-9 B.5.2): cero clone/new Color por fotograma */
  const _K = { sky: C(0), gnd: C(0), ai: 1, sc: C(0), si: 1, fog: C(0), n: 0 }, _Z = C(0), _S = C(0), _CL = C(0);
  const _C_HONG = C(0x6ff2d8), _C_NUB1 = C(0xfffaf0), _C_NUB2 = C(0xfff4e4);
  const lerpKey = h => { let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++; const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / Math.max(1e-6, b[0] - a[0]);
    _K.sky.copy(a[1]).lerp(b[1], t); _K.gnd.copy(a[2]).lerp(b[2], t); _K.ai = a[3] + (b[3] - a[3]) * t; _K.sc.copy(a[4]).lerp(b[4], t); _K.si = a[5] + (b[5] - a[5]) * t; _K.fog.copy(a[6]).lerp(b[6], t); _K.n = a[7] + (b[7] - a[7]) * t; return _K; };
  /* ---------- fondo lejano en capas (estudio 4 §4): cielo · cordilleras de mogotes · lomas de monte · selva alrededor ----------
     el horizonte es siempre el color de la niebla, así no hay costura entre el mundo y el cielo */
  /* lo que se ve desde cualquier lugar (cielo, cordilleras, nubes, estrellas, semillas) va aparte: sigue ahí cuando el valle se esconde */
  const FAR = new THREE.Group(); CIE.add(FAR);
  const skyU = { uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(15000, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uZen;uniform vec3 uMid;uniform vec3 uHor;varying vec3 vD;void main(){float t=clamp(vD.y,0.,1.);vec3 c=mix(uHor,uMid,smoothstep(0.,.22,t));c=mix(c,uZen,smoothstep(.16,.78,pow(t,.7)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  sky.renderOrder = -10; sky.frustumCulled = false; FAR.add(sky);
  /* lomas: anillo de monte ondulado que se va alejando (bajo el borde del valle no se ve) */
  const ringH = (X, Z) => { const r = Math.hypot(X, Z), a = Math.atan2(Z, X); return -40 + sst(4000, 7000, r) * (260 + 230 * Math.sin(a * 5 + 1.3) + 160 * Math.sin(a * 11 + r * .0011) + 90 * Math.sin(r * .003 + a * 3)); };
  { const NA = LOW ? 72 : 128, NR = LOW ? 14 : 24, P = [], C = [], I = [], cc = new THREE.Color();
    for (let j = 0; j <= NR; j++) { const r = 2400 + (12500 - 2400) * (j / NR) ** 1.4; for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2, X = Math.cos(a) * r, Z = Math.sin(a) * r;
      P.push(X, ringH(X, Z), Z); cc.setHex(0x4f8a3e).lerp(new THREE.Color(0x6a9a48), .5 + .5 * Math.sin(a * 17 + r * .004)).lerp(new THREE.Color(0x3f7136), .5 + .5 * Math.sin(a * 7 - r * .002)); C.push(cc.r, cc.g, cc.b); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); gg.setIndex(I); gg.computeVertexNormals();
    FAR.add(new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true }))); }
  /* copa de lejos: un bulto oscuro con ramilletes que rompen la silueta, claros arriba y hondos abajo */
  function copaLejos() { const P = [], N = [], C = [], b = new THREE.IcosahedronGeometry(.86, 0).toNonIndexed().getAttribute('position'), c = new THREE.Color(), lo = new THREE.Color(0x6f8f78), hi = new THREE.Color(0xf4ffd8), v = new THREE.Vector3(), s = new THREE.Vector3(), t = new THREE.Vector3();
    const pon = (q, n, k) => { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); c.copy(lo).lerp(hi, k); C.push(c.r, c.g, c.b); };
    for (let i = 0; i < b.count; i++) { v.fromBufferAttribute(b, i); pon(v, v.clone().normalize(), .05); }
    for (let i = 0, n = LOW ? 34 : 62; i < n; i++) { const y = 1 - 1.25 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), f = .5 + .5 * Math.sin(i * 7.3), nn = v.set(Math.cos(a) * r, y, Math.sin(a) * r).clone(); s.set(-Math.sin(a + f), .2 * f, Math.cos(a + f)).normalize(); t.crossVectors(nn, s).normalize(); const p = nn.clone().multiplyScalar(.84 + .1 * f), l = .3 + .12 * f, g = Math.min(1, .3 + .55 * y + .25 * f);
      pon(p.clone().addScaledVector(s, -l * .62).addScaledVector(t, -l * .3), nn, g * .7); pon(p.clone().addScaledVector(s, l * .62).addScaledVector(t, -l * .3), nn, g * .8); pon(p.clone().addScaledVector(t, l * .95).addScaledVector(nn, .13), nn, g); }
    const gg = new THREE.BufferGeometry(); [['position', P], ['normal', N], ['color', C]].forEach(([k, d]) => gg.setAttribute(k, new THREE.Float32BufferAttribute(d, 3))); return gg; }
  /* selva alrededor del valle: copas apretadas fuera del marabú y por las lomas cercanas (el valle no es una baldosa) */
  { const NF = LOW ? 520 : 1500, im = new THREE.InstancedMesh(copaLejos(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), NF), o = new THREE.Object3D(), cc = new THREE.Color(); let k = 0;
    for (let tries = 0; tries < NF * 8 && k < NF; tries++) { const a = R(0, 6.283), r = R(2300, 6200), X = Math.cos(a) * r * 1.25, Z = Math.sin(a) * r, [x, y] = V.Mm(X, Z);
      if (inRect(x, y + 0) && y < 119) continue; if (riverD(x, y).d < riverW(riverD(x, y).x) + 2 && x > -30 && x < 190) continue;
      const inPlane = Math.abs(X) < 3900 && Math.abs(Z) < 2900, gy = inPlane ? hM(x, y) * U : ringH(X, Z), sc = (y < 126 && x > -20 && x < 180 ? R(75, 125) : R(90, 190)) * (r > 4500 ? 1.5 : 1);
      o.position.set(X, gy + sc * .45, Z); o.rotation.set(0, R(0, 6), 0); o.scale.set(sc * R(.9, 1.3), sc * R(.55, .75), sc * R(.9, 1.3)); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, cc.setHex(pick([0x5c9a48, 0x6ea852, 0x4f8a42, 0x7fb25a, 0x8fae58]))); k++; }
    /* por gajos alrededor del valle: solo se dibujan los que mira la cámara */
    const NG = 14, GJ = Array.from({ length: NG }, () => []), mm = new THREE.Matrix4(); for (let i = 0; i < k; i++) { im.getMatrixAt(i, mm); const e = mm.elements; GJ[Math.floor((Math.atan2(e[14], e[12] / 1.25) / 6.2832 + .5) * NG) % NG].push(i); }
    for (const L of GJ) { if (!L.length) continue; const q = new THREE.InstancedMesh(im.geometry, im.material, L.length); L.forEach((i, j) => { im.getMatrixAt(i, mm); q.setMatrixAt(j, mm); im.getColorAt(i, cc); q.setColorAt(j, cc); }); q.computeBoundingSphere(); q.receiveShadow = true; FAR.add(q); } }
  /* tres cordilleras de mogotes (como Viñales): la cercana con caliza y bosque, las lejanas con bruma vertical en la base (Firewatch, ESTUDIO-9 B.5.1) */
  function mogoteGeo(H, r, seed) { const w1 = .86 + .1 * Math.sin(seed * 3.1), w2 = .6 + .15 * Math.sin(seed * 1.7), prof = [[1, 0], [.97, .2], [w1 + .05, .45], [w1, .66], [w2 + .12, .8], [w2, .9], [.3, .98], [0, 1]], g2 = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * H)), LOW ? 18 : 30).toNonIndexed();
    const p = g2.attributes.position, c = new Float32Array(p.count * 3), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .13 * Math.sin(a * 5 + seed) + .07 * Math.sin(a * 11 + seed * 2) + .035 * Math.sin(a * 23 + y / H * 7 + seed); if (y / H > .7) p.setY(i, y + H * .035 * Math.sin(a * 9 + seed * 3 + y / H * 20));
      p.setX(i, x * k); p.setZ(i, z * k * .8); const top = y / H > .74, veg = Math.sin(a * 9 + seed * 2.3 + y / H * 6) + Math.sin(a * 17 - y / H * 9) > .9 || y / H < .08;
      cc.setHex(top ? pick([0x4f7f3e, 0x5a8a44]) : veg ? 0x5d7d48 : 0xc9bda6); if (!top && !veg && Math.abs(Math.sin(a * 23 + seed)) > .85) cc.setHex(0x6a6f7a);   /* caliza crema y vetas pizarra azulada (ESTUDIO-8 D), no gris cemento */ c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    g2.setAttribute('color', new THREE.BufferAttribute(c, 3)); g2.deleteAttribute('uv'); g2.computeVertexNormals(); return g2; }
  const ridges = [];
  [[5200, 6400, 800, 2000, 20, true], [7600, 9000, 1400, 2900, 26, false], [10200, 11400, 2000, 3600, 30, false]].forEach(([r0, r1, h0, h1, n, near], li) => {
    const parts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(-.1, .1), r = R(r0, r1), H = R(h0, h1), gg = mogoteGeo(H, H * R(.55, .8), i + li * 7); gg.translate(Math.cos(a) * r * 1.15, ringH(Math.cos(a) * r, Math.sin(a) * r) - 30, Math.sin(a) * r); parts.push(gg); }
    const gm = merge(parts); let mat, ru = null;
    { ru = { uSil: { value: new THREE.Color(0x7aa7a3) }, uHor: { value: new THREE.Color(0xc3dcf0) }, uY0: { value: 180 }, uYH: { value: h1 * .9 }, uCe: { value: near ? 1 : 0 } };
      mat = new THREE.ShaderMaterial({ uniforms: ru, fog: false,
        vertexShader: 'attribute vec3 color;varying vec3 vC;varying float vY;varying vec3 vN;varying vec3 vP;void main(){vC=color;vY=position.y;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 uSil;uniform vec3 uHor;uniform float uY0;uniform float uYH;uniform float uCe;varying vec3 vC;varying float vY;varying vec3 vN;varying vec3 vP;void main(){float h=pow(clamp((vY-uY0)/uYH,0.,1.),.65);float l=dot(normalize(vN),vec3(-.55,.55,.62)),an=atan(vP.z,vP.x);vec3 c=uSil*(1.+.16*l+.05*sin(an*190.+vP.y*.004)*(1.-abs(normalize(vN).y)));c=mix(c,c*(.55+1.05*vC),uCe*.75);/* bandas de bruma entre las lomas: cada una sube y baja por su sitio */float br=.5+.5*sin(an*7.+vY*.0016+sin(an*13.)*1.4);gl_FragColor=vec4(mix(uHor,c,clamp((.2+.8*h)*(1.-.45*br*smoothstep(1.,.35,h)),0.,1.)),1.);\n#include <colorspace_fragment>\n}' }); }
    const m = new THREE.Mesh(gm, mat); m.renderOrder = -5 + li; FAR.add(m); ridges.push({ m, li, near, ru }); });
  /* paleta del cielo y de las siluetas por hora (Sable, ESTUDIO-9 B.5): [hora, cielo alto, silueta lejana] */
  const SKYP = [[0, 0x0d1a34, 0x19354d], [4.8, 0x0f1f3c, 0x1c3a54], [6.2, 0x4a457e, 0x6e5986], [8, 0x64b2e6, 0x72a89c], [12.5, 0x569ce0, 0x709bb6], [16.5, 0x669ad8, 0x7893ae], [18.3, 0x8a4f86, 0x6c5086], [19.6, 0x2c285a, 0x313462], [20.8, 0x0d1a34, 0x19354d], [24, 0x0d1a34, 0x19354d]].map(([h, z, f]) => [h, new THREE.Color(z), new THREE.Color(f)]);
  function skyAt(hh) { let i = 0; while (i < SKYP.length - 2 && SKYP[i + 1][0] <= hh) i++; const A = SKYP[i], B = SKYP[i + 1], t = (hh - A[0]) / (B[0] - A[0] || 1); _Z.copy(A[1]).lerp(B[1], t); _S.copy(A[2]).lerp(B[2], t); }
  function farDay(fogC, sunC, n) { skyAt(DAY.h); skyU.uZen.value.copy(_Z); skyU.uHor.value.copy(fogC);
    skyU.uMid.value.copy(fogC).lerp(sunC, .32 * (1 - n)).lerp(_Z, .28);
    for (const r of ridges) if (r.ru) { r.ru.uSil.value.copy(_S).lerp(fogC, [.08, .34, .6][r.li]); r.ru.uHor.value.copy(fogC); } }
  /* ---------- la vida pequeña (mariposas, cocuyos, libélulas, chipojos, grillos, bibijaguas) vive en valle-bichos.js ---------- */
  const F = MODS && MODS.__ficha ? MODS.__ficha(V) : null, ECO = F && MODS.__eco ? MODS.__eco({ V, SPOTS, F }) : null;   /* la ficha de vida del escenario y el ecosistema (valle-ficha.js · valle-eco.js) */
  const CH = MODS && MODS.__choques ? MODS.__choques(g.OBJ) : null;   /* g.OBJ: lo mismo contra lo que choca el alien (valle-choque.js) */
  const FA = CH && MODS && MODS.__fauna ? MODS.__fauna.fauna({ THREE, g, G, V, U, LOW, NIGHT, DAY, uTime, INS: MODS.__ins, CHI: MODS.__chi, CUE: MODS.__cue, COT: MODS.__cot, R: (a, b) => a + Math.random() * (b - a), pick: a => a[Math.floor(Math.random() * a.length)], CH }) : null;   /* los cuerpos nuevos de los animales */
  const BI = F && CH && MODS.__bichos ? MODS.__bichos({ FA, THREE, g, V, G, MODS, NIGHT, DAY, uTime, GMt, LOW, U, R: (a, b) => a + Math.random() * (b - a), pick: a => a[Math.floor(Math.random() * a.length)], SPOTS, F, ECO, CH }) : null;
  let t = 0, last = -1; const O3 = new THREE.Object3D();
  /* el sol recorre el cielo: bajo y con sombras largas al amanecer y al atardecer, alto al mediodía; de noche la luna se queda donde siempre.
     Va a pasos de un tercio de grado para que los bordes de las sombras no hiervan */
  const SOLK = [[0, 50, 52], [4.6, 50, 52], [6.2, 23, 36], [9, 40, 42], [12.5, 58, 52], [16, 42, 64], [18.4, 21, 76], [19.4, 24, 74], [21, 50, 52], [24, 50, 52]]; let solQ = '';
  function sol(h) { let i = 0; while (i < SOLK.length - 2 && SOLK[i + 1][0] <= h) i++; const a = SOLK[i], b = SOLK[i + 1], t = sst(0, 1, (h - a[0]) / (b[0] - a[0])), q = v => Math.round(v * 3) / 3, e = q(a[1] + (b[1] - a[1]) * t), f = q(a[2] + (b[2] - a[2]) * t), id = e + ' ' + f; if (id === solQ) return; solQ = id;
    const E = e * Math.PI / 180, F = f * Math.PI / 180, d = [-Math.sin(F) * Math.cos(E), Math.sin(E), Math.cos(F) * Math.cos(E)]; window.__solDir = d; window.__solNuevo = 1; if (V.AGUA_U) V.AGUA_U.uWDir.value = d; }
  function applyDay() { if (!LUG || !LUG.sol) sol(DAY.h); else if (solQ !== LUG.id) { solQ = LUG.id; window.__solDir = LUG.sol; window.__solNuevo = 1; } const k = lerpKey(DAY.h); if (hemi) { hemi.color.copy(k.sky); hemi.groundColor.copy(k.gnd); hemi.intensity = k.ai; } if (sun) { sun.color.copy(k.sc); sun.intensity = k.si * (1 + .16 * (1 - k.n)); }
    if (g.scene.fog) g.scene.fog.color.copy(k.fog); _CL.copy(k.fog); if (k.n <= .5) _CL.lerp(base.clear, 1 - k.n * 2); g.renderer.setClearColor(_CL, 1); if (g.scene.background && g.scene.background.isColor) g.scene.background.copy(k.fog);
    hongM.emissiveIntensity = k.n * (.62 + .18 * (.5 + .5 * Math.sin(t * 1.57))); nubM.color.copy(k.sc).lerp(_C_NUB1, .55); nubM.emissive.copy(k.sc).lerp(_C_NUB2, .5); nubM.emissiveIntensity = .55 * (1 - k.n); nubM.opacity = .92 * (1 - k.n * .85);
    if (V.AGUA_U) { const u = V.AGUA_U.uWSun.value; u[0] = k.sc.r; u[1] = k.sc.g; u[2] = k.sc.b; V.AGUA_U.uWN.value = k.n; skyAt(DAY.h); const q = (o, c, m) => { o.value[0] = c.r * m; o.value[1] = c.g * m; o.value[2] = c.b * m; }; q(V.AGUA_U.uWSky, k.fog, .92); q(V.AGUA_U.uWZen, _Z, .95); }
    farDay(k.fog, k.sc, k.n); NIGHT.value = k.n; ffMat.opacity = Math.max(0, k.n - .25) * 1.2; stars.material.opacity = Math.max(0, k.n - .35) * 1.4; }
  /* relojito en pantalla (ESTUDIO-22): dentro de #game arriba-izquierda; primer toque despliega ⏸ 1× 🌿 y se pliega solo tras 4 s */
  const ui = document.createElement('div'); ui.id = 'vclock'; ui.innerHTML = '<button data-a="t"></button><button data-a="p">⏸</button><button data-a="f">1×</button>';
  const st = document.createElement('style'); st.textContent = '#vclock{position:absolute;left:1em;top:.85em;z-index:40;display:flex;gap:5px;align-items:center;font:600 13px Fredoka,system-ui,sans-serif}#vclock button{background:rgba(24,30,24,.74);color:#fff7ea;border:1.5px solid rgba(255,247,234,.22);border-radius:13px;box-shadow:0 2px 8px rgba(0,0,0,.24);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);min-width:40px;min-height:40px;padding:6px 11px;cursor:pointer;display:grid;place-items:center}body:not(.lab) #vclock:not(.open) button:not([data-a="t"]){display:none}body.lab #vclock{left:12px;top:auto;bottom:92px}@media(pointer:coarse){#vclock button{min-width:44px;min-height:44px}}';
  document.head.appendChild(st); (document.getElementById('game') || document.body).appendChild(ui); let paused = false, fast = 1, foldT = 0;
  const rearm = () => { clearTimeout(foldT); ui.classList.add('open'); foldT = setTimeout(() => { const p = document.getElementById('veco'); if (!p || p.style.display === 'none') ui.classList.remove('open'); }, 4000); };
  ui.addEventListener('click', e => { const a = e.target.dataset.a; if (!a) return; const wasOpen = ui.classList.contains('open') || document.body.classList.contains('lab');
    if (a === 't') { if (wasOpen) DAY.h = (DAY.h + 3) % 24; rearm(); }
    else { if (a === 'p') { paused = !paused; e.target.textContent = paused ? '▶' : '⏸'; } if (a === 'f') { fast = fast === 1 ? 10 : fast === 10 ? 60 : 1; e.target.textContent = fast + '×'; } rearm(); }
    applyDay(); paint(); });
  const paint = () => { const h = Math.floor(DAY.h), m = Math.floor((DAY.h - h) * 60); ui.firstChild.textContent = (DAY.h > 6.5 && DAY.h < 19.5 ? '☀ ' : '🌙 ') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
  applyDay(); paint(); if (BI) BI.panel(ui);

  function tick(dt, focus) { t += dt; sky.position.set(focus.x, 0, focus.z); YO.pos.set(g.P.x, g.hgt(g.P.x, g.P.y) + 22, g.P.y); YO.paso.value += (Math.min(1, (g.P.speed || 0) / 60) - YO.paso.value) * Math.min(1, dt * 4); if (J) J.paso(t); if (!paused) { DAY.h = (DAY.h + dt * DAY.speed * fast * clockK(DAY.h)) % 24; }
    if (Math.floor(DAY.h * 6) !== last) { last = Math.floor(DAY.h * 6); paint(); } applyDay(); if (LUG && LUG.luz) LUG.luz({ hemi, sun, NIGHT, DAY, dt });
    for (const c of nubes.children) { c.position.x += c.userData.v * dt * .9; c.position.z += c.userData.v * dt * .4; for (const ax of ['x', 'z']) { const d = c.position[ax] - focus[ax]; if (d > 9500) c.position[ax] -= 19000; else if (d < -9500) c.position[ax] += 19000; } }
    /* semillas: van con el viento alrededor de lo que se mira */
    const o = O3, ga = uGA.value, wx = ga > .05 ? uGD.value.x : .917, wz = ga > .05 ? uGD.value.y : .4, ws = 18 + 10 * Math.sin(t * .3) + ga * 110;
    for (let i = 0; i < SEEDS; i++) { const s = sdat[i]; s.x += (wx * ws + Math.sin(t * .9 + s.p) * 14) * dt; s.z += (wz * ws + Math.cos(t * .8 + s.p) * 14) * dt;
      s.y += (-9 + Math.sin(t * 2.2 + s.p) * 10 + ga * 22) * dt; if (s.y < 3) { s.y = R(140, 260); s.x = R(-900, 900); s.z = R(-900, 900); }   /* cae, se posa y otra empieza arriba */
      if (s.x > 900) s.x -= 1800; if (s.z > 900) s.z -= 1800; if (s.x < -900) s.x += 1800; if (s.z < -900) s.z += 1800;
      const X = focus.x + s.x, Z = focus.z + s.z, [x, y] = V.Mm(X, Z); o.position.set(X, hM(x, y) * U + s.y, Z); o.rotation.set(Math.sin(t * 3 + s.p) * 1.1, t * .7 + s.p, Math.cos(t * 2.4 + s.p) * .5); o.scale.setScalar(s.s * (1 - NIGHT.value * .8));   /* vaivén de hoja que cae */ o.updateMatrix(); seeds.setMatrixAt(i, o.matrix); }
    seeds.instanceMatrix.needsUpdate = true;
    if (LUG) return;   /* fuera del valle, sus bichos y su hierba descansan */
    if (ffMat.opacity > 0) { for (let i = 0; i < FF; i++) { const [X, Y, Z, p, s] = ffBase[i]; ffPos[i * 3] = X + Math.sin(t * .7 * s + p) * 40; ffPos[i * 3 + 1] = Y + Math.sin(t * 1.3 * s + p * 2) * 18; ffPos[i * 3 + 2] = Z + Math.cos(t * .6 * s + p) * 40; }
      ffGeo.attributes.position.needsUpdate = true; ffMat.size = 11 + 4 * Math.sin(t * 6); }
    if (BI) BI.tick(dt); if (FA) FA.tick(dt);
    { const q = (window.__cal || {}).pasto ?? 1, cm = window.__vistaCam || window.__fondoCam; for (const h of PASTO) { const k = cm ? Math.max(.1, Math.min(1, 1.55 - cm.position.distanceTo(h.c) / 1400)) : 1; h.im.count = Math.ceil(h.n * q * k); } } }   /* de lejos y en calidad baja, hierba más clara */
  return { CIE, lugar: z => { LUG = z || null; solQ = ''; }, ED, pausa: b => { paused = b; }, J, FA, tick, DAY, NIGHT, all, ui, OBJS, LOW, BUGS: BI, SPOTS, ECO, F, CH };
}
