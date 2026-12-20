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
  const gl = await new Promise((ok, ko) => new GLTFLoader().load('./modelos/valle/valle.glb?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()), ok, undefined, ko));
  const M = {}; gl.scene.updateMatrixWorld(true);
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
  const v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now()); M.__bichos = (await import('./valle-bichos.js' + v)).bichos; M.__ficha = (await import('./valle-ficha.js' + v)).ficha; M.__eco = (await import('./valle-eco.js' + v)).eco; M.__choques = (await import('./valle-choque.js' + v)).choques; return M; }

export function vida(THREE, g, V, G, MODS = null) {
  const { segD, riverD, riverW, mogQ, marabu, inRect, FUR, DOL, MOG, TALL, WL, MIRA, inPed, SHIP, nz2, sst, polyD, moist, FANS, ARROYO, SINK, SPRING, TRAILS, GULLY } = V._;
  const hM = V.hM, Wd = V.W, GR = g.GRASS, uTime = GR.u.uTime, uGD = GR.u.uGD, uGF = GR.u.uGF, uGA = GR.u.uGA;
  let sd = 9137; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const NIGHT = { value: 0 }, uAl = { value: new THREE.Vector3(0, -1e5, 0) };   // noche · dónde está el alien (para ver a través de las copas)
  /* (ESTUDIO-12, mediciones de cámara) al pie de los mogotes, al girar, la pared de caliza tapaba al alien en ~1 de cada 3 vistas:
     la pared se abre igual que las copas — un hueco con borde de tramado orgánico alrededor del alien, solo en la roca vertical que queda
     entre él y la cámara (estilo Hades/Diablo/Tunic). El suelo llano y las lomas no se abren */
  { const gr = G.children.find(o => o.isMesh && o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey() === 'sueloValle');
    if (gr) { const gm = gr.material, prev = gm.onBeforeCompile;
      gm.onBeforeCompile = (sh, r) => { prev(sh, r); sh.uniforms.uAl = uAl;
        sh.fragmentShader = 'uniform vec3 uAl;\n' + SEE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {float wl=1.-smoothstep(.38,.62,normalize(vGn).y);
   if(uAl.y>-1e4&&((wl>.3&&vGw.y>uAl.y+18.)||vGw.y>uAl.y+60.)){   /* también la cima plana de un mogote que queda muy por encima (el mirador bajo la cumbre) */vec3 dv=normalize(cameraPosition-uAl);vec3 v=vGw-uAl;float a=dot(v,dv);float r=length(v-dv*a);
    if(a>40.&&r<210.){float n=vn3(vGw*.02)*.6+vn3(vGw*.07)*.4;float R=90.*smoothstep(40.,130.,a);float e=r-R+(n-.5)*90.;
     if(e<0.)discard;float f=1.-smoothstep(0.,55.,e);if(f>0.&&h31(floor(vGw*.11))<f*.8)discard;
     diffuseColor.rgb*=1.-f*.15;}}}`); };
      gm.customProgramCacheKey = () => 'sueloValle2'; gm.needsUpdate = true; } }
  const LOW = new URLSearchParams(location.search).has('ligero') || matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;   // móvil: menos de todo
  const OBJS = [];                                              // troncos y rocas que chocan con el alien                                   // 0 de día, 1 de noche (para lo que brilla)

  /* ---------- materiales: dos tonos de luz como el resto del juego, y el viento en el vértice ---------- */
  const GMt = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 232, 232, 232, 255]), 3, 1);   /* ESTUDIO-7 A.0 #3: techo 232, no 255: las hojas finas de canto ya no destellan en blanco */ GMt.minFilter = GMt.magFilter = THREE.NearestFilter; GMt.needsUpdate = true;
  /* amp: cuánto se mueve la punta (en unidades) · H: altura a la que el movimiento es completo · stiff: exponente (2 = se dobla desde la base) */
  const SEE = 'float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' +
    'float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  function windMat(amp, H, stiff = 2, extra = {}, pers = {}) {   /* pers: personalidad con el viento (ESTUDIO-8): gk = cuánto la mueve la ráfaga, fq = ritmo del vaivén, tr = temblor corto de hoja rígida */   /* extra.noSee: la copa NO se abre sobre el alien (palmas: se quedan delante enteras) */
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GMt, side: THREE.DoubleSide, ...extra });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime, uGD, uGF, uGA, uNight: NIGHT, uAl, uAmp: { value: amp }, uH: { value: H }, uGk: { value: pers.gk ?? 1 }, uFq: { value: pers.fq ?? 1 }, uTr: { value: pers.tr ?? 0 } });
      sh.vertexShader = WIND + 'uniform float uTime;uniform vec2 uGD;uniform float uGF;uniform float uGA;uniform float uAmp;uniform float uH;uniform float uGk;uniform float uFq;uniform float uTr;varying vec3 vWp;\n' + sh.vertexShader.replace('#include <project_vertex>', `
#ifdef USE_INSTANCING
  mat4 MI=modelMatrix*instanceMatrix;
#else
  mat4 MI=modelMatrix;
#endif
  vec4 wp=MI*vec4(transformed,1.);vec4 b0=MI*vec4(0.,0.,0.,1.);
  float hk=pow(clamp(position.y/uH,0.,1.),${stiff.toFixed(1)});
  float ph=fract(sin(dot(b0.xz,vec2(12.9898,78.233)))*43758.5453)*6.283;
  float w=windAt(b0.xz,uTime);float gf=dot(b0.xz,uGD)-uGF;float gs=exp(-gf*gf/220000.)*uGA;
  vec2 d=WD*(w*.75+.2)+vec2(-.4,.92)*(sin(uTime*1.6*uFq+ph+position.y*.004)*.22+sin(uTime*2.7*uFq+ph*1.7)*.08)+uGD*gs*.9*uGk;
  d+=vec2(sin(uTime*19.+ph*3.+position.x*.05),cos(uTime*23.+ph*5.+position.z*.05))*uTr*(.4+w+gs*1.5);   /* temblor menudo de hoja dura */
  wp.xz+=d*uAmp*hk;wp.y-=length(d)*uAmp*hk*.18;
  vWp=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);
      /* lo que tapa al alien: troncos, rocas y paredes NO se abren (se ve la SILUETA del alien, index.html render(), y la cámara sube, valle-camara.js);
         solo las hojas que quedan por encima de su cabeza (+70 u) se abren como un claro, para que una copa grande no tape la pantalla entera */
      sh.fragmentShader = 'uniform vec3 uAl;uniform float uTime;varying vec3 vWp;\n' + SEE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {float fr=0.;bool leaf=diffuseColor.g>diffuseColor.r*1.08&&diffuseColor.g>diffuseColor.b*1.1;   /* solo hojas (verdes), nunca troncos ni piedras */
   vec3 dv=normalize(cameraPosition-uAl);vec3 v=vWp-uAl;float a=dot(v,dv);float r=length(v-dv*a);
   /* (ESTUDIO-12 P1.1) además de lo que está sobre su cabeza, se abren las hojas que están entre él y la cámara aunque estén a su altura
      (hondonadas, surco, dolina, al pie de una loma); las de los lados de la pantalla quedan intactas como primer plano */
   if(leaf&&uAl.y>-1e4&&(vWp.y>uAl.y+70.||(a>35.&&vWp.y>uAl.y-10.))){
    if(a>25.&&r<190.){float n=vn3(vWp*.022+vec3(0.,uTime*.12,0.))*.6+vn3(vWp*.075)*.4;
      float R=78.*smoothstep(25.,90.,a);float e=r-R+(n-.5)*95.;
      if(e<0.)discard;
      float f=1.-smoothstep(0.,60.,e);
      if(f>0.&&h31(floor(vWp*.11))<f*.8)discard;
      fr=f;}}
   diffuseColor.rgb*=1.-fr*.12;}`);   /* ESTUDIO-7 A.0 #1: el borde del hueco se oscurece un poco (sombra de copa) en vez de aclararse en halo blanco */
      /* LUZ PINTADA (ESTUDIO-8 D.2; A Short Hike, Tunic, Ghibli): lo que no recibe sol se enfría hacia azul-lavanda y lo soleado se calienta
         a crema, un 10 % cada lado — así la sombra nunca es gris sucio sino color, como en un fondo pintado a mano */
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float litK=length(reflectedLight.directDiffuse)/max(length(diffuseColor.rgb),.02);float lk=smoothstep(.1,.5,litK);
  outgoingLight*=mix(vec3(.86,.92,1.07),vec3(1.05,1.02,.93),lk);
  #include <opaque_fragment>`);
      if (extra.noSee) sh.fragmentShader = sh.fragmentShader.replace('if(leaf&&uAl.y>-1e4&&(vWp.y>uAl.y+70.||(a>35.&&vWp.y>uAl.y-10.)))', 'if(leaf&&uAl.y>-1e4&&a>35.&&vWp.y>uAl.y-10.&&r<70.)').replace('float R=78.*smoothstep(25.,90.,a)', 'float R=40.*smoothstep(25.,90.,a)');   /* (ESTUDIO-12 P1.2) palmas: enteras delante y a los lados (decisión de Conciencia), salvo un hueco pequeño si la copa cae justo sobre el alien */
      if (extra.silver) {   /* (ESTUDIO-9 B.4.4) envés plateado (solo con la cámara por debajo de la hoja: desde arriba, por el hueco de ver a través, salían cristales blancos) -blanquecino de la yagruma solo al verse por detrás o por debajo, sin afectar see-through ni luz pintada */
        sh.vertexShader = 'varying float vWy;\n' + sh.vertexShader.replace('vWp=wp.xyz;', 'vWp=wp.xyz;vWy=normalize(mat3(MI)*normal).y;');
        sh.fragmentShader = 'varying float vWy;\n' + sh.fragmentShader
          .replace('diffuseColor.rgb*=1.-fr*.12;}', 'diffuseColor.rgb*=1.-fr*.12;if(leaf&&cameraPosition.y<vWp.y+25.&&(!gl_FrontFacing||vWy<-.15))diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.88,.82),.78);}')
          .replace('outgoingLight*=mix(vec3(.86,.92,1.07),vec3(1.05,1.02,.93),lk);', 'if(cameraPosition.y<vWp.y+25.&&(!gl_FrontFacing||vWy<-.15)&&diffuseColor.g>diffuseColor.r*.98)outgoingLight=max(outgoingLight,diffuseColor.rgb*.56);outgoingLight*=mix(vec3(.86,.92,1.07),vec3(1.05,1.02,.93),lk);'); }
      if (extra.glow) sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*step(.9,vColor.r-vColor.b)*uNight*1.4;'); };
    m.customProgramCacheKey = () => 'vw' + amp + '_' + H + '_' + stiff + (extra.glow ? 'g' : '') + (extra.noSee ? 'n' : '') + (extra.silver ? 's' : '');   /* stiff va escrito en el sombreador */
    return m; }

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
  /* hoja de palma: cinta doblada en V que sale hacia arriba y cae en arco (len, ancho en la base, cuánto cae) */
  function frond(len, wid, droop, segs = 6, tipCut = false) { const pos = [];
    const pt = t => { const a = .75 - droop * t * t * 1.6; return [Math.cos(a) * len * t * .0 + 0, 0, 0, a]; };
    let px = 0, py = 0; const P0 = [];
    for (let i = 0; i <= segs; i++) { const t = i / segs, a = .8 - droop * t * 1.9; if (i) { px += Math.cos(a) * len / segs; py += Math.sin(a) * len / segs; } P0.push([px, py, tipCut ? wid : wid * (1 - .85 * t) + 1]); }
    for (let i = 0; i < segs; i++) { const [x0, y0, w0] = P0[i], [x1, y1, w1] = P0[i + 1], f0 = w0 * .35, f1 = w1 * .35;
      const L0 = [x0, y0 + f0, -w0], C0 = [x0, y0, 0], R0 = [x0, y0 + f0, w0], L1 = [x1, y1 + f1, -w1], C1 = [x1, y1, 0], R1 = [x1, y1 + f1, w1];
      pos.push(...L0, ...C0, ...C1, ...L0, ...C1, ...L1, ...C0, ...R0, ...R1, ...C0, ...R1, ...C1); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); return gg; }
  /* abanico rígido (guano) y hoja-mano (yagruma) */
  function fan(r, n = 9, spread = 2.4) { const pos = []; for (let i = 0; i < n; i++) { const a0 = -spread / 2 + spread * i / n, a1 = a0 + spread / n, am = (a0 + a1) / 2, rr = r * (.85 + .15 * Math.cos(i * 2.1));
      pos.push(0, 0, 0, Math.cos(a0) * rr * .92, 0, Math.sin(a0) * rr * .92, Math.cos(am) * rr, r * .05, Math.sin(am) * rr, 0, 0, 0, Math.cos(am) * rr, r * .05, Math.sin(am) * rr, Math.cos(a1) * rr * .92, 0, Math.sin(a1) * rr * .92); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals(); return gg; }
  const lathe = (prof, seg = 8) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const blob = (det = 0) => new THREE.IcosahedronGeometry(1, det);

  /* ---------- especies (unidades del juego; 1 m = 30) ---------- */
  const SP = {};
  /* palma real: columna gris cemento, cuello verde liso, penacho de ~14 hojas arqueadas */
  /* RAÍCES (pasada 2 de 5 de los árboles): conos que salen del pie del tronco hacia fuera y se hunden en la tierra, para que ningún árbol
     parezca un palo clavado. n raíces, rT = radio del tronco abajo, len = largo, y0 = altura donde nacen, drop = cuánto bajan (rad, >1.57 = se hunden) */
  function raices(L, n, rT, len, col, y0 = .35 * U, drop = 1.9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.35, .35), l = len * R(.7, 1.2), w = rT * R(.35, .55);
      L.push(part(new THREE.CylinderGeometry(w * .15, w, l, 5).translate(0, l / 2, 0), mt(Math.cos(a) * rT * .6, y0 * R(.8, 1.2), -Math.sin(a) * rT * .6, 0, a, -drop * R(.92, 1.06)), col)); } }
  SP.real = () => { const H = R(17, 22) * U, L = [];
    L.push(part(lathe([[.42 * U, 0], [.46 * U, .06 * H], [.36 * U, .25 * H], [.4 * U, .55 * H], [.3 * U, .92 * H], [.28 * U, H]], 9), M4(), 0xbab6ad));
    raices(L, 9, .46 * U, .55 * U, 0x9a8f7c, .18 * U, 2.05);   /* la palma real tiene un mazo de raíces finas que asoman en el pie */
    L.push(part(new THREE.CylinderGeometry(.27 * U, .3 * U, 1.8 * U, 9), mt(0, H + .9 * U, 0), 0x6fae4c));
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + R(-.2, .2); L.push(part(frond(R(4, 5) * U, .7 * U, R(.55, .9)), mt(0, H + 1.7 * U, 0, 0, a, 0), pick([0x4f8f3a, 0x5b9a40, 0x478434]))); }
    for (let i = 0; i < 3; i++) L.push(part(frond(2.4 * U, .5 * U, 1.4, 4), mt(0, H - .1 * U, 0, 0, i * 2.1, 0), 0xc9b76a));   // hojas secas colgando
    return merge(L); };
  /* palma candelabro (de la palma de sierra): huso blanco muy barrigudo que se parte en 2–3 brazos con copa calva */
  SP.cand = () => { const H = R(7, 10) * U, L = [], arms = rnd() < .5 ? 2 : 3;
    L.push(part(lathe([[.15 * U, -.5 * U], [.75 * U, .1 * H], [.8 * U, .22 * H], [.42 * U, .5 * H], [.2 * U, .8 * H], [.16 * U, H]], 9), M4(), 0xeeeae0));
    for (let k = 0; k < arms; k++) { const a = k / arms * 6.283 + R(0, 1), tilt = R(.35, .6), al = R(2, 3.2) * U, tx = Math.sin(tilt) * al, ty = Math.cos(tilt) * al;
      L.push(part(new THREE.CylinderGeometry(.12 * U, .16 * U, al, 7).translate(0, al / 2, 0), mt(0, H, 0, 0, a, -tilt), 0xe6e1d4));
      const ax = Math.cos(a) * tx, az = -Math.sin(a) * tx;
      for (let i = 0; i < 5; i++) L.push(part(frond(R(2.2, 2.8) * U, .55 * U, R(.5, .8), 5), mt(ax, H + ty, az, 0, i / 5 * 6.283 + R(0, .6), 0), pick([0x5aa548, 0x69b04f])));
      for (let i = 0; i < 4; i++) L.push(part(new THREE.SphereGeometry(.16 * U, 6, 4), mt(ax + R(-.4, .4) * U, H + ty - .3 * U, az + R(-.4, .4) * U), 0xf07a3a)); }
    return merge(L); };
  /* yagruma-paraguas: tronco claro, ramas en candelabro, hojas-mano de envés blanco */
  SP.yag = () => { const H = R(8, 11) * U, L = [];
    L.push(part(new THREE.CylinderGeometry(.18 * U, .3 * U, H, 8).translate(0, H / 2, 0), M4(), 0xcfc8b8));
    raices(L, 5, .3 * U, 1.3 * U, 0xbdb6a5, .9 * U, 2.35);   /* raíces zancudas de la Cecropia: salen altas y bajan en diagonal */
    for (let y = .7 * U; y < H - .5 * U; y += R(.6, .8) * U) { const r = .3 * U - (.12 * U) * (y / H); L.push(part(new THREE.CylinderGeometry(r * 1.06, r * 1.06, .06 * U, 8), mt(0, y, 0), 0x9d9686)); }   /* anillos de los nudos */
    const tips = [[0, H + .2 * U, 0]];
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + R(-.3, .3), bl = R(2, 3) * U, y0 = H - R(1, 2.5) * U, tilt = R(.5, .8);
      L.push(part(new THREE.CylinderGeometry(.08 * U, .13 * U, bl, 6).translate(0, bl / 2, 0), mt(0, y0, 0, 0, a, -tilt), 0xcfc8b8));
      tips.push([Math.cos(a) * Math.sin(tilt) * bl, y0 + Math.cos(tilt) * bl, -Math.sin(a) * Math.sin(tilt) * bl]); }
    for (const [x, y, z] of tips) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + R(0, .5), r = R(.9, 1.3) * U, tl = R(.25, .6);
      const lx = x + Math.cos(a) * r * .6, lz = z - Math.sin(a) * r * .6, ly = y - .2 * U;
      L.push(part(fan(r, 7, 5.6), mt(lx, ly, lz, tl, a, 0), pick([0x3f7a3a, 0x4a8740])));
    }   /* sin la copia blanca pegada debajo: hacía z-fighting y bordes blancos (ESTUDIO-7 A.0 #2) */
    return merge(L); };
  /* ceiba: contrafuertes enormes, ramas maestras y copa en parasol */
  SP.ceiba = () => { const H = 14 * U, L = [];
    L.push(part(new THREE.CylinderGeometry(.9 * U, 1.5 * U, H, 10).translate(0, H / 2, 0), M4(), 0xb3ada0));
    for (let i = 0; i < 6; i++) L.push(part(new THREE.BoxGeometry(3 * U, 3.4 * U, .25 * U).translate(1.5 * U, 1.7 * U, 0), mt(0, 0, 0, 0, i / 6 * 6.283, 0, 1, 1, 1), 0xa9a396));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3, bl = 7 * U; L.push(part(new THREE.CylinderGeometry(.3 * U, .55 * U, bl, 7).translate(0, bl / 2, 0), mt(0, H - 1 * U, 0, 0, a, -1.05), 0xb3ada0));
      L.push(part(blob(1), mt(Math.cos(a) * 6.4 * U, H + 3.2 * U + R(-.5, .5) * U, -Math.sin(a) * 6.4 * U, 0, R(0, 6), 0, 4.2 * U, 1.7 * U, 4.2 * U), pick([0x5e9a46, 0x6aa64c, 0x568f40]))); }
    L.push(part(blob(1), mt(0, H + 4.4 * U, 0, 0, 0, 0, 5 * U, 2 * U, 5 * U), 0x63a049));
    return merge(L); };
  /* ceibón-odre: botella verde que guarda agua; ramitas con pocas hojas */
  SP.odre = () => { const H = R(5, 7) * U, L = [];
    L.push(part(lathe([[.4 * U, 0], [1.3 * U, .25 * H], [1.2 * U, .5 * H], [.45 * U, .82 * H], [.25 * U, H]], 10), M4(), 0x939d6c));
    raices(L, 5, .7 * U, .9 * U, 0x7f9a62, .25 * U, 1.95);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + R(0, .5), cr = R(.65, 1.05) * U; L.push(part(new THREE.CylinderGeometry(.05 * U, .1 * U, 2 * U, 5).translate(0, U, 0), mt(0, H, 0, 0, a, -.7), 0x8a8a70));
      L.push(part(blob(1), mt(Math.cos(a) * 1.3 * U, H + 1.7 * U, -Math.sin(a) * 1.3 * U, R(-.2, .2), R(0, 6), 0, cr, cr * .58, cr), pick([0x72b04e, 0x82be58, 0x67a446]))); }
    return merge(L); };
  /* corcho-colmena (de la palma corcho): tronco de corcho, hojas rígidas cortadas a tijera, conos naranja que dan calor (brillan de noche) */
  SP.corcho = () => { const H = R(1.6, 2.6) * U, L = [];
    L.push(part(new THREE.CylinderGeometry(.42 * U, .5 * U, H, 8, 3).translate(0, H / 2, 0), M4(), 0x8a6e52));
    for (let i = 0; i < 14; i++) L.push(part(frond(R(1.8, 2.3) * U, .35 * U, R(.15, .35), 4, true), mt(0, H, 0, 0, i / 14 * 6.283 + R(0, .3), 0), pick([0x2f6b3a, 0x376f3f])));
    for (let i = 0; i < (rnd() < .5 ? 2 : 3); i++) L.push(part(new THREE.CylinderGeometry(.2 * U, .32 * U, 1 * U, 7).translate(0, .5 * U, 0), mt(R(-.2, .2) * U, H, R(-.2, .2) * U, R(-.3, .3), 0, R(-.3, .3)), 0xff9a2a));
    return merge(L); };
  /* guano-erizo: palmita con barba de fibra y bola de abanicos rígidos plateados */
  SP.guano = () => { const H = R(2.5, 4) * U, L = [];
    L.push(part(new THREE.CylinderGeometry(.13 * U, .16 * U, H, 6).translate(0, H / 2, 0), M4(), 0x8c7f6c));
    L.push(part(new THREE.ConeGeometry(.45 * U, 1.6 * U, 7), mt(0, H - .7 * U, 0, Math.PI), 0x9a7e5a));
    for (let i = 0; i < 16; i++) { const a = i * 2.4, e = R(-.6, 1.1); L.push(part(fan(R(.9, 1.2) * U, 9, 2.6), mt(0, H, 0, 0, a, e).multiply(mt(.5 * U, 0, 0, Math.PI / 2, 0, 0)), pick([0xa6be96, 0x98b28a, 0xb0c69e]))); }
    return merge(L); };
  /* bambú-órgano: macolla en abanico de cañas arqueadas */
  SP.bambu = () => { const L = [];
    for (let i = 0; i < 11; i++) { const a = R(0, 6.283), lean = R(.1, .45), h = R(8, 12) * U, segs = 5; let x = R(-.4, .4) * U, z = R(-.4, .4) * U, y = 0;
      for (let k = 0; k < segs; k++) { const l = h / segs, tl = lean * (1 + k * .45); L.push(part(new THREE.CylinderGeometry(.07 * U, .09 * U, l * 1.06, 5).translate(0, l / 2, 0), mt(x, y, z, 0, a, -tl), pick([0xb9c44c, 0xa9b844])));
        x += Math.cos(a) * Math.sin(tl) * l; z -= Math.sin(a) * Math.sin(tl) * l; y += Math.cos(tl) * l; }
      for (let j = 0; j < 3; j++) L.push(part(frond(1.6 * U, .25 * U, 1.1, 3), mt(x, y, z, 0, a + R(-1, 1), 0), 0x7fae48)); }
    return merge(L); };
  /* mariposa: cañas con hojas en dos filas y flor blanca */
  SP.mari = () => { const L = [];
    for (let i = 0; i < 6; i++) { const x = R(-.6, .6) * U, z = R(-.6, .6) * U, h = R(1.1, 1.7) * U, a = R(0, 6.283);
      L.push(part(new THREE.CylinderGeometry(.03 * U, .04 * U, h, 4).translate(0, h / 2, 0), mt(x, 0, z), 0x5f8f3e));
      for (let k = 0; k < 4; k++) L.push(part(frond(.6 * U, .14 * U, .5, 3), mt(x, h * (.35 + k * .15), z, 0, a + (k % 2) * Math.PI, 0), 0x5a9a44));
      if (rnd() < .7) L.push(part(new THREE.IcosahedronGeometry(.13 * U, 0), mt(x, h + .08 * U, z), 0xfbfaf2)); }
    return merge(L); };
  /* bromelia-cisterna: roseta grande en las cornisas, rojiza por dentro (con charquita) */
  /* florecitas (ESTUDIO-8 B, weenie nº2): mata baja de 3–5 tallos con cabezuela amarilla, blanca o rosa — acentos pequeños y saturados */
  SP.flor = () => { const L = [], c = pick([0xf5d858, 0xf5d858, 0xfff8e6, 0xf5b6c6]);
    for (let i = 0; i < 3 + (rnd() * 3 | 0); i++) { const a = R(0, 6.28), r = R(0, .3) * U, h = R(.35, .65) * U, x = Math.cos(a) * r, z = Math.sin(a) * r;
      L.push(part(new THREE.CylinderGeometry(.02 * U, .03 * U, h, 4).translate(0, h / 2, 0), mt(x, 0, z, R(-.2, .2), 0, R(-.2, .2)), 0x6ca347));
      const fr = R(.1, .16) * U, fh = R(.07, .11) * U;
      L.push(part(blob(0), mt(x, h, z, R(-.35, .35), R(0, 6), R(-.35, .35), fr, fh, fr), c)); L.push(part(blob(0), mt(x, h + fh * .55, z, 0, 0, 0, .045 * U), 0xe8c458)); }
    L.push(part(blob(0), mt(0, .04 * U, 0, 0, 0, 0, .2 * U, .07 * U, .2 * U), 0x6ca347)); return merge(L); };
  SP.brom = () => { const L = [];
    for (let i = 0; i < 11; i++) L.push(part(frond(R(.85, 1.25) * U, .26 * U, R(.4, .85), 4), mt(0, 0, 0, 0, i / 11 * 6.283 + R(0, .3), 0), i % 3 ? 0x64943e : 0xa84b3c));
    L.push(part(new THREE.CircleGeometry(.24 * U, 8).rotateX(-Math.PI / 2), mt(0, .14 * U, 0), 0x5293a0));
    return merge(L); };
  /* marabú-red: maraña oscura y espinosa con espigas lila y amarillo */
  SP.mara = () => { const L = [];
    for (let i = 0; i < 6; i++) { const a = R(0, 6.283), tl = R(.3, .9), l = R(1.8, 2.8) * U; L.push(part(new THREE.CylinderGeometry(.03 * U, .07 * U, l, 3, 1, true).translate(0, l / 2, 0), mt(0, 0, 0, 0, a, -tl), 0x5a4632)); }
    for (let i = 0; i < 5; i++) L.push(part(blob(0), mt(R(-1.3, 1.3) * U, R(1.6, 2.4) * U, R(-1.3, 1.3) * U, 0, R(0, 3), 0, R(1, 1.5) * U, R(.45, .7) * U, R(1, 1.5) * U), pick([0x5d7a3a, 0x67843f, 0x536f34])));
    for (let i = 0; i < 10; i++) L.push(part(new THREE.ConeGeometry(.04 * U, .35 * U, 3, 1, true), mt(R(-1.8, 1.8) * U, R(1, 2.6) * U, R(-1.8, 1.8) * U, R(-1.4, 1.4), 0, R(-1.4, 1.4)), 0x3e3a2c));
    for (let i = 0; i < 7; i++) { const x = R(-1.6, 1.6) * U, z = R(-1.6, 1.6) * U, y = R(1.4, 2.4) * U;
      L.push(part(new THREE.ConeGeometry(.09 * U, .25 * U, 4), mt(x, y + .12 * U, z), 0xc8a0e6)); L.push(part(new THREE.ConeGeometry(.09 * U, .22 * U, 4), mt(x, y - .1 * U, z, Math.PI), 0xf2d24a)); }
    return merge(L); };
  /* copa de bosque (cimas de los mogotes y selva del fondo): masas como nubes */
  SP.bosque = () => { const L = [], H = R(4, 7) * U;
    L.push(part(new THREE.CylinderGeometry(.2 * U, .35 * U, H, 6).translate(0, H / 2, 0), M4(), 0x7d7464));
    raices(L, 4, .35 * U, .9 * U, 0x6e6656, .3 * U, 1.95);
    /* copa en racimos (pasada 1 de 5): 2–3 ramas que salen del tronco y 7–9 matas de hoja más pequeñas, abolladas, con la cara de abajo
       más oscura (sombra propia) y la de arriba más clara (luz del cielo) — en vez de 4 bolas lisas que tapaban media pantalla */
    const nb = 2 + (R(0, 1) < .5 ? 1 : 0), tips = [[0, H + .6 * U, 0]];
    for (let b = 0; b < nb; b++) { const a = b / nb * 6.283 + R(-.4, .4), l = R(1.1, 1.7) * U, y0 = H * R(.62, .8), ex = Math.cos(a) * l, ez = Math.sin(a) * l, ey = y0 + R(.7, 1.1) * U;
      const br = new THREE.CylinderGeometry(.07 * U, .13 * U, 1, 5); br.translate(0, .5, 0); const len = Math.hypot(ex, ey - y0, ez);
      L.push(part(br, M4().compose(new THREE.Vector3(0, y0, 0), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ex, ey - y0, ez).normalize()), new THREE.Vector3(1, len, 1)), 0x6e6656)); tips.push([ex, ey, ez]); }
    const base = pick([0x467f3a, 0x4f8a40, 0x3f7535, 0x4a8a3c]), nc = 7 + (R(0, 1) * 3 | 0);
    for (let i = 0; i < nc; i++) { const t = tips[i % tips.length], r = R(.95, 1.55) * U;
      const gg = part(blob(1), mt(t[0] + R(-.9, .9) * U, t[1] + R(-.2, .9) * U, t[2] + R(-.9, .9) * U, R(-.3, .3), R(0, 6), R(-.3, .3), r * R(1, 1.25), r * R(.7, .9), r * R(1, 1.25)), base);
      const P = gg.attributes.position, C = gg.attributes.color, cy = t[1];
      for (let v = 0; v < P.count; v++) { const x = P.getX(v), y = P.getY(v), z = P.getZ(v), n = Math.sin(x * .09 + z * .07) * Math.cos(y * .11 - x * .05);
        P.setXYZ(v, x + n * 6, y + n * 5, z - n * 6);   /* abolladuras: que no sean esferas perfectas */
        const k = Math.max(.72, Math.min(1.16, .9 + (y - cy) / (r * 2.2) + R(-.04, .04)));   /* abajo oscuro, arriba claro, y un pelín de ruido por cara */
        C.setXYZ(v, C.getX(v) * k, C.getY(v) * k, C.getZ(v) * k * .97); }
      gg.deleteAttribute('normal'); L.push(gg); }
    return merge(L); };
  /* árbol partido por la nave: tronco astillado y la copa tirada en el suelo hacia donde iba la nave (+z local) */
  SP.roto = () => { const L = [], H = R(2.5, 4.5) * U;
    L.push(part(new THREE.CylinderGeometry(.3 * U, .42 * U, H, 7).translate(0, H / 2, 0), M4(), 0x7d6a55));
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; L.push(part(new THREE.ConeGeometry(.1 * U, R(.5, 1.1) * U, 4), mt(Math.cos(a) * .2 * U, H + .2 * U, Math.sin(a) * .2 * U, Math.sin(a) * .4, 0, -Math.cos(a) * .4), 0xe0cda4)); }
    const cl = R(5, 7) * U; L.push(part(new THREE.CylinderGeometry(.2 * U, .3 * U, cl, 6).translate(0, cl / 2, 0), mt(R(-.3, .3) * U, .35 * U, 1 * U, Math.PI / 2 - .08, 0, 0), 0x7d6a55));
    for (let i = 0; i < 4; i++) L.push(part(blob(1), mt(R(-1.6, 1.6) * U, R(1, 1.8) * U, cl + R(-1, 1.5) * U, 0, R(0, 6), 0, R(1.6, 2.4) * U, R(1, 1.5) * U, R(1.6, 2.4) * U), pick([0x5a8a42, 0x6a9248, 0x7f9a50])));   /* hojas ya algo mustias */
    return merge(L); };
  /* tocón quemado del abanico de fuego: negro, con brasas que se ven de noche */
  SP.quemado = () => { const L = [], H = R(.5, 1.4) * U;
    L.push(part(new THREE.CylinderGeometry(.24 * U, .4 * U, H, 7).translate(0, H / 2, 0), M4(), pick([0x4a3d33, 0x54463a])));
    L.push(part(new THREE.CylinderGeometry(.6 * U, .75 * U, .06 * U, 9), M4(), 0x8d877c));   /* ceniza al pie */
    for (let k = 0; k < 4; k++) L.push(part(new THREE.ConeGeometry(.09 * U, R(.3, .7) * U, 4), mt(R(-.15, .15) * U, H + .15 * U, R(-.15, .15) * U, R(-.4, .4), 0, R(-.4, .4)), 0x6b5a48));
    for (let k = 0; k < 5; k++) L.push(part(new THREE.IcosahedronGeometry(.07 * U, 0), mt(R(-.25, .25) * U, R(.2, 1) * H, R(-.25, .25) * U), 0xff6a10));
    return merge(L); };
  /* trozos de la nave: chapas dobladas (claras, con el borde azul) */
  SP.chapa = () => { const L = [], w = R(.5, 1.3) * U, d = R(.4, 1) * U;
    L.push(part(new THREE.BoxGeometry(w, .05 * U, d), mt(0, .1 * U, 0, R(-.5, .5), 0, R(-.5, .5)), pick([0xdfe4ea, 0xcfd6de])));
    L.push(part(new THREE.BoxGeometry(w, .06 * U, .09 * U), mt(0, .15 * U, d / 2, R(-.5, .5), 0, R(-.5, .5)), 0x5fb0d6));
    return merge(L); };
  /* terrones de tierra roja que salieron volando */
  SP.terron = () => { const L = []; for (let i = 0; i < 4; i++) L.push(part(new THREE.DodecahedronGeometry(1, 0), mt(R(-.5, .5) * U, .1 * U, R(-.5, .5) * U, R(0, 3), R(0, 3), 0, R(.15, .4) * U), pick([0x9a5a3c, 0x8c5236, 0xa8653f]))); return merge(L); };
  /* roca con musgo encima */
  SP.roca = () => { const L = [], s = R(.6, 1.4) * U;
    L.push(part(new THREE.DodecahedronGeometry(1, 0), mt(0, s * .35, 0, R(0, 3), R(0, 3), 0, s, s * .7, s), pick([0xcfc6b2, 0xc4baa4, 0xd8cfbb])));
    L.push(part(blob(0), mt(0, s * .78, 0, 0, R(0, 3), 0, s * .85, s * .28, s * .85), pick([0x5f9a44, 0x6aa648, 0x55903e])));
    return merge(L); };

  /* ---------- colocar: cada especie es un InstancedMesh con su viento ---------- */
  const all = [];
  const SPOTS = {};
  const TONO = new Set(['bosque', 'mara', 'guano', 'cand', 'odre', 'yag', 'real', 'bambu', 'corcho', 'mari', 'brom']);
  function plant(key, spots, { amp = 10, H = 300, stiff = 2, vars = 3, shadow = true, glow = false, sink = 0, col = 0, caps = null, see = true, silver = false, gk, fq, tr } = {}) {   /* caps: círculos de choque extra [x, z, r] en el sitio del modelo (antes de girarlo) */
    if (LOW && !['ceiba', 'cand', 'odre'].includes(key)) shadow = false;
    if (!spots.length) return; const geos = Array.from({ length: vars }, () => SP[key]()), mat = windMat(amp, H, stiff, { ...(glow ? { glow: true } : {}), ...(see ? {} : { noSee: true }), ...(silver ? { silver: true } : {}) }, { gk, fq, tr });
    const per = geos.map(() => []); spots.forEach((s, i) => per[i % vars].push(s));
    per.forEach((list, vi) => { if (!list.length) return; const im = new THREE.InstancedMesh(geos[vi], mat, list.length), o = new THREE.Object3D();
      list.forEach(([x, y, sc = 1, rot, tilt = 0], i) => { const [X, Z] = Wd(x, y); o.position.set(X, hM(x, y) * U - sink * U, Z); o.rotation.order = 'YXZ'; o.rotation.set(tilt, rot ?? R(0, 6.283), 0); const k = sc * R(.85, 1.15); o.scale.setScalar(k); (SPOTS[key] = SPOTS[key] || []).push({ x, y, X, Z, Y: o.position.y, k, vi, i }); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (col) OBJS.push({ x: X, y: Z, r: col * k, valle: 1 }); if (caps) for (const [lx, lz, r] of caps) { const a = o.rotation.y; OBJS.push({ x: X + (Math.cos(a) * lx + Math.sin(a) * lz) * k, y: Z + (-Math.sin(a) * lx + Math.cos(a) * lz) * k, r: r * k, valle: 1 }); } });
      /* (ESTUDIO-9 B.4.5) que los grupos grandes no parezcan clones: cada ejemplar un ±6 % de tono (unos más amarillos, otros más azulados) */
      if (TONO.has(key)) { const tc = new THREE.Color(); list.forEach((_, i) => { const v = 1 + R(-.06, .06), w = R(-.03, .03); im.setColorAt(i, tc.setRGB(v + w, v, v - w)); }); im.instanceColor.needsUpdate = true; }
      im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); all.push(im); for (const q of SPOTS[key]) if (q.vi === vi && !q.im) q.im = im; }); }
  const free = (x, y, r = 1.5) => inRect(x, y) && !marabu(x, y) && !V.blockedM(x, y) && !MOG.some(m => mogQ(m, x, y) < 1.04) && !(riverD(x, y).d < riverW(riverD(x, y).x) + r) && !inPed(x, y)
    && Math.hypot(x - SHIP.x, y - SHIP.y) > 8 && Math.hypot(x - MIRA.x, y - MIRA.y) > MIRA.r + 1;
  const inFur = (x, y, k = 3) => { const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by); return s.t > -.1 && s.t < 1.1 && s.d < (2 + 2.2 * Math.max(0, Math.min(1, s.t))) * k; };
  const scatter = (n, fn, tries = 40) => { const out = []; for (let i = 0; i < n * tries && out.length < n; i++) { const p = fn(); if (p) out.push(p); } return out; };
  const onMogTop = m => { const a = R(0, 6.283), q = R(0, .9); return [m.x + Math.cos(a) * m.a * q, m.y + Math.sin(a) * m.b * q]; };

  /* si hay modelos de Blender, la palma real, la ceiba y la yagruma salen de ahí (en metros → ×U) */
  if (MODS) { const use = (key, name) => { const L = MODS[name]; if (!L || !L.length) return; let k = 0;
      SP[key] = () => { const gg = L[k++ % L.length].clone(); gg.scale(U, U, U); gg.deleteAttribute('aW'); gg.deleteAttribute('aD'); return gg; }; };
    use('real', 'palma_real'); use('ceiba', 'ceiba'); use('yag', 'yagruma'); use('roto', 'arbol_partido');
    /* raíces también en los modelos de Blender (pasada 2): mazo de raíces finas en la palma real, raíces zancudas en la yagruma */
    const conRaiz = (key, fn) => { const y0 = SP[key]; if (!y0) return; SP[key] = () => { let gg = y0(); if (gg.index) gg = gg.toNonIndexed(); if (!gg.getAttribute('color')) return gg; const L = [gg]; fn(L); return merge(L); }; };
    conRaiz('real', L => raices(L, 10, .5 * U, .85 * U, 0xa39985, .2 * U, 2.0));
    conRaiz('yag', L => raices(L, 5, .28 * U, 1.3 * U, 0xbdb6a5, .9 * U, 2.35));
    /* copa de la ceiba de Blender (pasada 1 de 5): eran bolas grandes y lisas. Sin tocar el modelo, a lo verde se le dan abolladuras
       (que no sean esferas perfectas) y sombra propia: más oscuro abajo y en el interior, más claro arriba — como las copas del bosque */
    { const c0 = SP.ceiba; if (c0) SP.ceiba = () => { let gg = c0(); if (gg.index) gg = gg.toNonIndexed(); const P = gg.attributes.position, C = gg.getAttribute('color'); if (!C) return gg;
        gg.computeBoundingBox(); const b = gg.boundingBox, y0 = b.min.y + (b.max.y - b.min.y) * .55, y1 = b.max.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, rr = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
        for (let v = 0; v < P.count; v++) { const r = C.getX(v), gc = C.getY(v), bl = C.getZ(v); if (!(gc > r * 1.08 && gc > bl * 1.1)) continue;   /* solo hojas */
          const x = P.getX(v), y = P.getY(v), z = P.getZ(v), n = Math.sin(x * .05 + z * .043) * Math.cos(y * .06 - x * .031) + .5 * Math.sin(x * .11 - z * .09 + y * .07);
          P.setXYZ(v, x + n * 14, y + n * 10, z - n * 14);
          const hy = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), edge = Math.min(1, Math.hypot(x - cx, z - cz) / rr), k = .74 + .36 * hy + .1 * edge;
          C.setXYZ(v, r * k, gc * k, bl * k * .97); }
        gg.deleteAttribute('normal'); gg.computeVertexNormals(); return gg; }; }
    /* la yagruma de Blender pinta el envés casi blanco y desde arriba se ve como hojas grises sueltas: lo pasamos a verde plateado,
       que es como es de verdad (claro, pero verde) */
    if (SP.yag) { const y0 = SP.yag; SP.yag = () => { const gg = y0(), C = gg.getAttribute('color'); if (!C) return gg;
        for (let i = 0; i < C.count; i++) { const r = C.getX(i), g2 = C.getY(i), b = C.getZ(i), mx = Math.max(r, g2, b), mn = Math.min(r, g2, b);
          if (mx > .62 && mx - mn < .14) { const k = mx; C.setXYZ(i, .52 * k + .08, .66 * k + .08, .5 * k + .06); } }
        C.needsUpdate = true; return gg; }; } }
  /* palmas reales: los "testigos" sueltos del fondo del valle (reubicadas ESTUDIO-11 §3: abren vista desde ceiba/loma este y enmarcan vado, bajada del mirador y loma de inicio) */
  plant('real', [[61, 67], [100.5, 92], [138.5, 83], [47, 91], [86.5, 90.5], [30, 58]].map(p => [...p, 1]), { amp: 24, H: 620, stiff: 3.2, vars: 3, col: 14, see: false, gk: .85, fq: .56 });   /* las palmas delante se ven enteras (decisión de Conciencia) */
  /* ceiba sola en la pradera */
  /* (ESTUDIO-9 B.4.2) copas como una sola masa pintada (Ghibli/Ori): las normales de las hojas apuntan sobre todo hacia fuera desde el
     centro de la copa, así la luz la modela como un volumen y no como bolas facetadas pegadas */
  for (const key of ['ceiba', 'bosque']) { const f = SP[key]; if (!f) continue; SP[key] = () => { let gg = f(); if (gg.index) gg = gg.toNonIndexed();
      const P = gg.attributes.position, C = gg.getAttribute('color'); if (!C) return gg; if (!gg.attributes.normal) gg.computeVertexNormals(); const N = gg.attributes.normal;
      const leaf = []; let cx = 0, cy = 0, cz = 0; for (let v = 0; v < P.count; v++) { const r = C.getX(v), g2 = C.getY(v), b = C.getZ(v); if (g2 > r * 1.08 && g2 > b * 1.1) { leaf.push(v); cx += P.getX(v); cy += P.getY(v); cz += P.getZ(v); } }
      if (leaf.length < 9) return gg; cx /= leaf.length; cy /= leaf.length; cz /= leaf.length; const t = new THREE.Vector3(), n = new THREE.Vector3();
      for (const v of leaf) { t.set(P.getX(v) - cx, (P.getY(v) - cy) * 1.6 + 6, P.getZ(v) - cz).normalize(); n.set(N.getX(v), N.getY(v), N.getZ(v)).multiplyScalar(.35).addScaledVector(t, .65).normalize(); N.setXYZ(v, n.x, n.y, n.z); }
      N.needsUpdate = true; return gg; }; }
  plant('ceiba', [[40, 70, MODS ? 1.35 : 1, .4]], { amp: 7, H: 600, stiff: 3.5, vars: 1, col: 52, gk: .45, fq: .7 });
  /* palma candelabro en cimas y cornisas de los mogotes (una en el borde norte del Mirador, fuera del eje de la cámara) */
  plant('cand', [...scatter(9, () => onMogTop(MOG[0])), ...scatter(5, () => onMogTop(MOG[1])), [138.2, 46.2], [101.5, 27], [40, 28]], { amp: 10, H: 320, stiff: 3, vars: 3, col: 22, see: false, gk: .55, tr: .05 });
  /* bosque en las cimas (despeja la repisa del Mirador, ESTUDIO-19 / ESTUDIO-21) */
  plant('bosque', [...scatter(LOW ? 26 : 46, () => onMogTop(MOG[0])), ...scatter(LOW ? 12 : 22, () => { const p = onMogTop(MOG[1]); return p && Math.hypot(p[0] - MIRA.x, p[1] - MIRA.y) > 8.5 ? p : null; })].map(([x, y]) => [x, y, R(.9, 1.4)]), { amp: 6, H: 260, stiff: 2.5, vars: 4, gk: .5, fq: .7 });
  /* yagruma-paraguas: la primera que vuelve tras el choque (despeja el cono del balcón de la ceiba sobre la dolina y marca el rodeo por la Loma Norte) */
  plant('yag', [[24, 84], [33, 88], [26, 72], [22, 74], [47.5, 31], [85, 31.5], [98.5, 31], [64, 43.5]],   /* claros viejos: donde cayó un árbol hace años y hay humedad */ { amp: 18, H: 310, stiff: 2.4, vars: 3, col: 10, silver: true, gk: 1.1 });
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
  plant('brom', scatter(18, () => { const m = pick(MOG), a = R(0, 6.283), x = m.x + Math.cos(a) * m.a * 1.0, y = m.y + Math.sin(a) * m.b * 1.0; return inRect(x, y) && !marabu(x, y) && Math.hypot(x - MIRA.x, y - MIRA.y) > 6.5 ? [x, y] : null; }), { amp: 6, H: 60, vars: 2, shadow: false, gk: .6, tr: .05 });
  /* selva del fondo, al otro lado del río (ESTUDIO-19: despeja orilla sur para que el río y el vado respiren) */
  plant('bosque', Array.from({ length: LOW ? 45 : 90 }, (_, i) => [-10 + i * (LOW ? 4 : 2) + R(-.6, .6), 118.5 + R(0, 7.5), R(1.0, 1.45)]), { amp: 6, H: 260, vars: 3 });
  plant('real', Array.from({ length: 8 }, () => [R(0, 160), R(113, 118), R(1, 1.2)]), { amp: 24, H: 620, stiff: 3.2, vars: 2, see: false, gk: .85, fq: .56 });

  /* ---------- lianas que cuelgan de los bordes de los mogotes ---------- */
  { const pos = [], cols = []; const c1 = new THREE.Color(0x3d6b35), c2 = new THREE.Color(0x5a8f45);
    for (const m of MOG) for (let i = 0; i < (m.n === 'grande' ? 70 : 34); i++) { const a = R(0, 6.283); let x = m.x + Math.cos(a) * m.a * .985, y = m.y + Math.sin(a) * m.b * .985; if (!inRect(x, y)) continue;
      const top = hM(x, y) * U, len = R(.3, .8) * top, [X, Z] = Wd(x, y), nx = Math.cos(a) * 8, nz = Math.sin(a) * 8, w = R(5, 9), seg = 8;
      for (let k = 0; k < seg; k++) { const y0 = top - len * k / seg, y1 = top - len * (k + 1) / seg, ww = w * (1 - k / seg * .6);
        pos.push(X + nx - ww, y0, Z + nz, X + nx + ww, y0, Z + nz, X + nx + ww * .8, y1, Z + nz, X + nx - ww, y0, Z + nz, X + nx + ww * .8, y1, Z + nz, X + nx - ww * .8, y1, Z + nz);
        /* (B.4.3) y otra cinta en cruz: así no desaparece de canto al girar la cámara, en observar o en 1ª persona */
        pos.push(X + nx, y0, Z + nz - ww, X + nx, y0, Z + nz + ww, X + nx, y1, Z + nz + ww * .8, X + nx, y0, Z + nz - ww, X + nx, y1, Z + nz + ww * .8, X + nx, y1, Z + nz - ww * .8);
        for (let j = 0; j < 12; j++) { const cc = k % 2 ? c1 : c2; cols.push(cc.r, cc.g, cc.b); } } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals();
    /* el viento de las lianas va al revés: lo de abajo se mueve más (cuelgan) */
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GMt, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime }); sh.vertexShader = WIND + 'uniform float uTime;\n' + sh.vertexShader.replace('#include <project_vertex>', `
  vec4 wp=modelMatrix*vec4(transformed,1.);float w=windAt(wp.xz,uTime);float k=fract(position.y*.0017);float sw=sin(uTime*1.3+wp.x*.01+wp.z*.013);
  wp.xz+=(WD*(w*.6+.2)+vec2(.3,-.6)*sw*.3)*14.*(.4+k);vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`); };
    const li = new THREE.Mesh(gg, m); li.receiveShadow = true; G.add(li); all.push(li); }

  const GC = [new THREE.Color(0xa9b45e), new THREE.Color(0x6aa846), new THREE.Color(0x9fc761), new THREE.Color(0x86b552), new THREE.Color(0x4f7d46), new THREE.Color(0x9c8a55), new THREE.Color(0xa8673f), new THREE.Color(0x3c7d63), new THREE.Color(0x86a43c)];
  /* ---------- hierba: la del juego (viento, ráfagas, se aparta al pasar el alien y deja rastro) ---------- */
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
      { const td = V.trailD(x, y); if (td < 1) dens *= .12 + .88 * td; }                       // veredas: la manada la tiene pisada
      if (rnd() > dens * (near ? 1.4 : 1)) continue;
      const [X, Z] = Wd(x, y); natG(gC, x, y); add(kind, X, Z, sx, sy, col, gC.getHex()); }
    /* flores y espigas por la pradera, helechos en la dolina y al pie de las paredes */
    for (let i = 0; i < (LOW ? 900 : 2200); i++) { const x = R(30, 130), y = R(60, 98); if (!free(x, y, 1)) continue; if (inFur(x, y, 2.4)) continue; const [X, Z] = Wd(x, y); add('flw', X, Z, R(1.6, 2.6), 0, pick([0xf2efe0, 0xf3d35a, 0xe9e2ff, 0xf6b8c8]), 0); }
    for (let i = 0; i < 1300; i++) { let x, y; const z0 = rnd(); if (z0 < .25) { const F = pick(FANS); const a = R(0, 6.28), r = R(0, F.r * 1.3); x = F.x + Math.cos(a) * r; y = F.y + Math.sin(a) * r; } else if (rnd() < .6) { const a = R(0, 6.28), q = R(0, 1.05); x = DOL.x + Math.cos(a) * DOL.rx * q; y = DOL.y + Math.sin(a) * DOL.ry * q; } else { const m = pick(MOG), a = R(0, 6.283); x = m.x + Math.cos(a) * m.a * R(1.0, 1.08); y = m.y + Math.sin(a) * m.b * R(1.0, 1.08); }
      if (!inRect(x, y) || MOG.some(m => mogQ(m, x, y) < 1) || ceibaCone(x, y)) continue; const [X, Z] = Wd(x, y), k = R(.72, 1.35), dq = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry);   /* (B.3.3) tallas variadas; frescos y azulados en la umbría de la dolina, cálidos al pie soleado de las paredes */
      const fc = gC.setHex(pick([0x4f8a3a, 0x5c9a40, 0x467e36, 0x63a046])).lerp(GC[dq < 1.1 ? 7 : 8], .3).getHex(); add('helecho', X, Z, R(12, 19) * k, R(11, 17) * k, fc, 0); }
    const GEO = { mata: GR.geos.mata, fina: GR.geos.fina, trebol: GR.geos.trebol, flw: GR.flw.geo, helecho: GR.ferns.geometry }, MAT = k => k === 'flw' ? GR.flw.mat : k === 'helecho' ? (GR.ferns.material || GR.mat) : GR.mat;
    const o = new THREE.Object3D(); let total = 0;
    for (const { kind, list } of cells.values()) { const geo = GEO[kind].clone(), im = new THREE.InstancedMesh(geo, MAT(kind), list.length), gr = new Float32Array(list.length * 3);
      list.forEach(([X, Z, sx, sy, col, gcol], i) => { const [x, y] = V.Mm(X, Z); o.position.set(X, hM(x, y) * U - .6 + (kind === 'flw' ? R(5, 11) : 0), Z); o.rotation.set(0, R(0, 6.283), 0);
        if (kind === 'flw') o.scale.setScalar(sx); else o.scale.set(sx, sy, sx); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.setHex(col));
        cc.setHex(gcol || 0x8cb650); gr[i * 3] = cc.r; gr[i * 3 + 1] = cc.g; gr[i * 3 + 2] = cc.b; });
      geo.setAttribute('aGround', new THREE.InstancedBufferAttribute(gr, 3)); im.computeBoundingSphere(); im.boundingSphere.radius += 40; im.receiveShadow = true; if (GM0) im.layers.mask = GM0.layers.mask; G.add(im); all.push(im); total += list.length; }
    G.userData.grass = total; }
  /* la base de cada mata nace del suelo real (ESTUDIO-9 B.3.1): seca al este, jugosa junto al agua, oscura y fresca en la dolina,
     terrosa junto a la vereda y rojiza al borde del surco; antes todas salían del mismo verde aunque el suelo fuera rojo o pisado */
  function natG(c, x, y) { const n = nz2(x, y);
    c.copy(GC[0]).lerp(GC[1], moist(x, y)).lerp(n > .5 ? GC[2] : GC[3], .35);
    const dq = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); if (dq < 1.1) c.lerp(GC[4], .45 * (1 - sst(.6, 1.1, dq)));
    const td = V.trailD(x, y); if (td < 1.6) c.lerp(GC[5], .4 * (1 - td / 1.6));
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
  seeds.frustumCulled = false; G.add(seeds);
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
  G.add(nubes);
  /* ---------- luciérnagas (dolina, pradera, orilla y ~15 esporas sobre la torre de hormigas) y estrellas ---------- */
  const FF = 260, ffPos = new Float32Array(FF * 3), ffBase = [];
  for (let i = 0; i < FF; i++) { const z = rnd(); let x, y, hi = 90; if (z < .4) { const a = R(0, 6.28), q = R(0, 1); x = DOL.x + Math.cos(a) * DOL.rx * q; y = DOL.y + Math.sin(a) * DOL.ry * q; } else if (z < .69) { x = R(40, 95); y = R(72, 96); } else if (z < .94) { x = R(10, 150); const b = bank(x); y = b[1] - R(0, 3); } else { const a = R(0, 6.28), r = R(1.5, 4.5); x = 127.5 + Math.cos(a) * r; y = 84 + Math.sin(a) * r; hi = 165; }
    const [X, Z] = Wd(x, y); ffBase.push([X, hM(x, y) * U + R(18, hi), Z, R(0, 6.28), R(.5, 1.5)]); }
  const ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const ffMat = new THREE.PointsMaterial({ map: dot, color: 0xd8ff7a, size: 12, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const ff = new THREE.Points(ffGeo, ffMat); ff.frustumCulled = false; G.add(ff);
  const stP = []; for (let i = 0; i < 700; i++) { const a = R(0, 6.283), e = Math.asin(R(.08, 1)), r = 12500; stP.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute('position', new THREE.Float32BufferAttribute(stP, 3));
  const stars = new THREE.Points(stGeo, new THREE.PointsMaterial({ map: dot, color: 0xffffff, size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.frustumCulled = false; G.add(stars);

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
    [6.15, C(0xa6a2c8), C(0x585c48), .74, C(0xff9e60), 1.14, C(0xf2baa0), .24],                 // amanecer melocotón-lavanda
    [8, C(0x9fd2ee), C(0x6e9b58), base.ai, C(0xfff4d2), base.si * .96, C(0xcbe4e2), 0],         // mañana crema-verde
    [13, base.sky, base.gnd, base.ai, C(0xfff7e2), base.si, base.fog, 0],                       // mediodía limpio
    [16.5, C(0xb4caf0), C(0x748850), base.ai, C(0xffdfa4), base.si * .95, C(0xd8dec6), 0],      // tarde cálida
    [18.25, C(0xa396c4), C(0x5c5448), .75, C(0xffa35c), 1.24, C(0xeda58e), .2],                 // ocaso melocotón-lavanda
    [18.95, C(0x7c68a4), C(0x3c3e44), .62, C(0xee8a72), .88, C(0x8e6b82), .48],                 // ocaso tardío suave (ESTUDIO-20)
    [19.75, C(0x564a88), C(0x28303e), .53, C(0xd87ea0), .56, C(0x3b3564), .75],                 // crepúsculo violeta-coral
    [21, ...NIGHTK],
    [24, ...NIGHTK]];
  /* el reloj va más despacio en las horas bonitas (amanecer y atardecer) y algo más deprisa al mediodía plano */
  const clockK = h => (h > 5.75 && h < 7.25) || (h > 17.75 && h < 19.5) ? .65 : (h > 11 && h < 15) ? 1.15 : 1;
  const DAY = { h: 9, speed: 24 / 480 };                         // un día entero en 8 minutos
  /* scratch reutilizable (ESTUDIO-9 B.5.2): cero clone/new Color por fotograma */
  const _K = { sky: C(0), gnd: C(0), ai: 1, sc: C(0), si: 1, fog: C(0), n: 0 }, _Z = C(0), _S = C(0), _CL = C(0);
  const _C_HONG = C(0x6ff2d8), _C_NUB1 = C(0xfffaf0), _C_NUB2 = C(0xfff4e4);
  const lerpKey = h => { let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++; const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / Math.max(1e-6, b[0] - a[0]);
    _K.sky.copy(a[1]).lerp(b[1], t); _K.gnd.copy(a[2]).lerp(b[2], t); _K.ai = a[3] + (b[3] - a[3]) * t; _K.sc.copy(a[4]).lerp(b[4], t); _K.si = a[5] + (b[5] - a[5]) * t; _K.fog.copy(a[6]).lerp(b[6], t); _K.n = a[7] + (b[7] - a[7]) * t; return _K; };
  /* ---------- fondo lejano en capas (estudio 4 §4): cielo · cordilleras de mogotes · lomas de monte · selva alrededor ----------
     el horizonte es siempre el color de la niebla, así no hay costura entre el mundo y el cielo */
  const FAR = new THREE.Group(); G.add(FAR);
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
  /* selva alrededor del valle: copas apretadas fuera del marabú y por las lomas cercanas (el valle no es una baldosa) */
  { const NF = LOW ? 520 : 1500, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, LOW ? 0 : 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), NF), o = new THREE.Object3D(), cc = new THREE.Color(); let k = 0;
    for (let tries = 0; tries < NF * 8 && k < NF; tries++) { const a = R(0, 6.283), r = R(2300, 6200), X = Math.cos(a) * r * 1.25, Z = Math.sin(a) * r, [x, y] = V.Mm(X, Z);
      if (inRect(x, y + 0) && y < 119) continue; if (riverD(x, y).d < riverW(riverD(x, y).x) + 2 && x > -30 && x < 190) continue;
      const inPlane = Math.abs(X) < 3900 && Math.abs(Z) < 2900, gy = inPlane ? hM(x, y) * U : ringH(X, Z), sc = (y < 126 && x > -20 && x < 180 ? R(75, 125) : R(90, 190)) * (r > 4500 ? 1.5 : 1);
      o.position.set(X, gy + sc * .45, Z); o.rotation.set(0, R(0, 6), 0); o.scale.set(sc * R(.9, 1.3), sc * R(.55, .75), sc * R(.9, 1.3)); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, cc.setHex(pick([0x4f8a3e, 0x5e9844, 0x467d39, 0x6aa24c]))); k++; }
    im.count = k; im.castShadow = !LOW; im.receiveShadow = true; FAR.add(im); }
  /* tres cordilleras de mogotes (como Viñales): la cercana con caliza y bosque, las lejanas con bruma vertical en la base (Firewatch, ESTUDIO-9 B.5.1) */
  function mogoteGeo(H, r, seed) { const w1 = .86 + .1 * Math.sin(seed * 3.1), w2 = .6 + .15 * Math.sin(seed * 1.7), prof = [[1, 0], [.97, .2], [w1 + .05, .45], [w1, .66], [w2 + .12, .8], [w2, .9], [.3, .98], [0, 1]], g2 = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * r, b * H)), 14).toNonIndexed();
    const p = g2.attributes.position, c = new Float32Array(p.count * 3), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .13 * Math.sin(a * 5 + seed) + .07 * Math.sin(a * 11 + seed * 2);
      p.setX(i, x * k); p.setZ(i, z * k * .8); const top = y / H > .74, veg = Math.sin(a * 9 + seed * 2.3 + y / H * 6) + Math.sin(a * 17 - y / H * 9) > .9 || y / H < .08;
      cc.setHex(top ? pick([0x4f7f3e, 0x5a8a44]) : veg ? 0x5d7d48 : 0xc9bda6); if (!top && !veg && Math.abs(Math.sin(a * 23 + seed)) > .85) cc.setHex(0x6a6f7a);   /* caliza crema y vetas pizarra azulada (ESTUDIO-8 D), no gris cemento */ c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
    g2.setAttribute('color', new THREE.BufferAttribute(c, 3)); g2.deleteAttribute('uv'); g2.computeVertexNormals(); return g2; }
  const ridges = [];
  [[5200, 6400, 800, 2000, 20, true], [7600, 9000, 1400, 2900, 26, false], [10200, 11400, 2000, 3600, 30, false]].forEach(([r0, r1, h0, h1, n, near], li) => {
    const parts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(-.1, .1), r = R(r0, r1), H = R(h0, h1), gg = mogoteGeo(H, H * R(.55, .8), i + li * 7); gg.translate(Math.cos(a) * r * 1.15, ringH(Math.cos(a) * r, Math.sin(a) * r) - 30, Math.sin(a) * r); parts.push(gg); }
    const gm = merge(parts); let mat, ru = null;
    if (near) mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    else { ru = { uSil: { value: new THREE.Color(0x7aa7a3) }, uHor: { value: new THREE.Color(0xc3dcf0) }, uY0: { value: 180 }, uYH: { value: h1 * .9 } };
      mat = new THREE.ShaderMaterial({ uniforms: ru, fog: false,
        vertexShader: 'varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 uSil;uniform vec3 uHor;uniform float uY0;uniform float uYH;varying float vY;void main(){float h=pow(clamp((vY-uY0)/uYH,0.,1.),.65);gl_FragColor=vec4(mix(uHor,uSil,.35+.65*h),1.);\n#include <colorspace_fragment>\n}' }); }
    const m = new THREE.Mesh(gm, mat); m.renderOrder = -5 + li; FAR.add(m); ridges.push({ m, li, near, ru }); });
  /* paleta del cielo y de las siluetas por hora (Sable, ESTUDIO-9 B.5): [hora, cielo alto, silueta lejana] */
  const SKYP = [[0, 0x0d1a34, 0x19354d], [4.8, 0x0f1f3c, 0x1c3a54], [6.2, 0x4a457e, 0x6e5986], [8, 0x64b2e6, 0x72a89c], [12.5, 0x569ce0, 0x709bb6], [16.5, 0x669ad8, 0x7893ae], [18.3, 0x8a4f86, 0x6c5086], [19.6, 0x2c285a, 0x313462], [20.8, 0x0d1a34, 0x19354d], [24, 0x0d1a34, 0x19354d]].map(([h, z, f]) => [h, new THREE.Color(z), new THREE.Color(f)]);
  function skyAt(hh) { let i = 0; while (i < SKYP.length - 2 && SKYP[i + 1][0] <= hh) i++; const A = SKYP[i], B = SKYP[i + 1], t = (hh - A[0]) / (B[0] - A[0] || 1); _Z.copy(A[1]).lerp(B[1], t); _S.copy(A[2]).lerp(B[2], t); }
  function farDay(fogC, sunC, n) { skyAt(DAY.h); skyU.uZen.value.copy(_Z); skyU.uHor.value.copy(fogC);
    skyU.uMid.value.copy(fogC).lerp(sunC, .32 * (1 - n)).lerp(_Z, .28);
    for (const r of ridges) if (r.ru) { r.ru.uSil.value.copy(_S).lerp(fogC, r.li === 2 ? .55 : .25); r.ru.uHor.value.copy(fogC); } }
  /* ---------- la vida pequeña (mariposas, cocuyos, libélulas, chipojos, grillos, bibijaguas) vive en valle-bichos.js ---------- */
  const F = MODS && MODS.__ficha ? MODS.__ficha(V) : null, ECO = F && MODS.__eco ? MODS.__eco({ V, SPOTS, F }) : null;   /* la ficha de vida del escenario y el ecosistema (valle-ficha.js · valle-eco.js) */
  const CH = MODS && MODS.__choques ? MODS.__choques(g.OBJ) : null;   /* g.OBJ: lo mismo contra lo que choca el alien (valle-choque.js) */
  const BI = F && CH && MODS.__bichos ? MODS.__bichos({ THREE, g, V, G, MODS, NIGHT, DAY, uTime, GMt, LOW, U, R: (a, b) => a + Math.random() * (b - a), pick: a => a[Math.floor(Math.random() * a.length)], SPOTS, F, ECO, CH }) : null;
  let t = 0, last = -1; const O3 = new THREE.Object3D();
  function applyDay() { const k = lerpKey(DAY.h); if (hemi) { hemi.color.copy(k.sky); hemi.groundColor.copy(k.gnd); hemi.intensity = k.ai; } if (sun) { sun.color.copy(k.sc); sun.intensity = k.si; }
    if (g.scene.fog) g.scene.fog.color.copy(k.fog); _CL.copy(k.fog); if (k.n <= .5) _CL.lerp(base.clear, 1 - k.n * 2); g.renderer.setClearColor(_CL, 1); if (g.scene.background && g.scene.background.isColor) g.scene.background.copy(k.fog);
    hongM.emissiveIntensity = k.n * (.62 + .18 * (.5 + .5 * Math.sin(t * 1.57))); nubM.color.copy(k.sc).lerp(_C_NUB1, .55); nubM.emissive.copy(k.sc).lerp(_C_NUB2, .5); nubM.emissiveIntensity = .55 * (1 - k.n); nubM.opacity = .92 * (1 - k.n * .85);
    if (V.AGUA_U) { const u = V.AGUA_U.uWSun.value; u[0] = k.sc.r; u[1] = k.sc.g; u[2] = k.sc.b; V.AGUA_U.uWN.value = k.n; }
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

  function tick(dt, focus) { t += dt; sky.position.set(focus.x, 0, focus.z); if (window.__vistaCam) uAl.value.set(0, -1e5, 0); else uAl.value.set(g.P.x, g.hgt(g.P.x, g.P.y) + 22, g.P.y);   /* en 1ª persona no se abre nada: estás dentro */ if (!paused) { DAY.h = (DAY.h + dt * DAY.speed * fast * clockK(DAY.h)) % 24; }
    if (Math.floor(DAY.h * 6) !== last) { last = Math.floor(DAY.h * 6); paint(); } applyDay();
    for (const c of nubes.children) { c.position.x += c.userData.v * dt * .9; c.position.z += c.userData.v * dt * .4; for (const ax of ['x', 'z']) { const d = c.position[ax] - focus[ax]; if (d > 9500) c.position[ax] -= 19000; else if (d < -9500) c.position[ax] += 19000; } }
    /* semillas: van con el viento alrededor de lo que se mira */
    const o = O3, ga = uGA.value, wx = ga > .05 ? uGD.value.x : .917, wz = ga > .05 ? uGD.value.y : .4, ws = 18 + 10 * Math.sin(t * .3) + ga * 110;
    for (let i = 0; i < SEEDS; i++) { const s = sdat[i]; s.x += (wx * ws + Math.sin(t * .9 + s.p) * 14) * dt; s.z += (wz * ws + Math.cos(t * .8 + s.p) * 14) * dt;
      s.y += (-9 + Math.sin(t * 2.2 + s.p) * 10 + ga * 22) * dt; if (s.y < 3) { s.y = R(140, 260); s.x = R(-900, 900); s.z = R(-900, 900); }   /* cae, se posa y otra empieza arriba */
      if (s.x > 900) s.x -= 1800; if (s.z > 900) s.z -= 1800; if (s.x < -900) s.x += 1800; if (s.z < -900) s.z += 1800;
      const X = focus.x + s.x, Z = focus.z + s.z, [x, y] = V.Mm(X, Z); o.position.set(X, hM(x, y) * U + s.y, Z); o.rotation.set(Math.sin(t * 3 + s.p) * 1.1, t * .7 + s.p, Math.cos(t * 2.4 + s.p) * .5); o.scale.setScalar(s.s * (1 - NIGHT.value * .8));   /* vaivén de hoja que cae */ o.updateMatrix(); seeds.setMatrixAt(i, o.matrix); }
    seeds.instanceMatrix.needsUpdate = true;
    if (ffMat.opacity > 0) { for (let i = 0; i < FF; i++) { const [X, Y, Z, p, s] = ffBase[i]; ffPos[i * 3] = X + Math.sin(t * .7 * s + p) * 40; ffPos[i * 3 + 1] = Y + Math.sin(t * 1.3 * s + p * 2) * 18; ffPos[i * 3 + 2] = Z + Math.cos(t * .6 * s + p) * 40; }
      ffGeo.attributes.position.needsUpdate = true; ffMat.size = 11 + 4 * Math.sin(t * 6); }
    if (BI) BI.tick(dt); }
  return { tick, DAY, NIGHT, all, ui, OBJS, LOW, BUGS: BI, SPOTS, ECO, F, CH };
}
