// ============================================================
//  TEXTURAS DEL TALLER — materiales para la piel del alien y para la tela del traje (nota de Jancel w9fe9wrx)
//  Regla de la casa: el color base y los contornos no se tocan. Cada textura solo aclara u oscurece un poco el color que
//  ya tiene la pieza (de media queda igual), se dibuja en la forma de reposo —así va pegada a la piel al andar o girar la
//  cabeza— y se apaga sola de lejos, para que no haga ruido en la pantalla. «Lisa» deja el material de siempre, sin tocarlo.
// ============================================================
export const PIEL = [['p-lisa', 'Lisa (la de ahora)'], ['p-lunares', 'Lunares de rana'], ['p-escamas', 'Escamas suaves'], ['p-humeda', 'Húmeda, con brillo de gelatina'], ['p-melocoton', 'Aterciopelada, de melocotón'], ['p-acuarela', 'Acuarela sobre papel']];
export const TELA = [['t-lisa', 'Liso (el de ahora)'], ['t-lona', 'Lona tejida'], ['t-punto', 'Punto de lana'], ['t-acolchado', 'Acolchado en rombos'], ['t-pana', 'Pana de canales'], ['t-cuero', 'Cuero gastado'], ['t-neopreno', 'Neopreno con brillo']];

/* c = color ya iluminado · q = punto en la forma de reposo · u = tela extendida (vuelta, alto) · e = tamaño de un píxel en esas medidas
   n, v = normal y vista · l = de dónde viene la luz · r = 0 en las puntas, donde la tela se junta */
const COMUN = `
  varying vec3 vQ; uniform float uTR; uniform float uTZ;
  float txh(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  vec3 txh3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
  float txn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(txh(i),txh(i+vec3(1,0,0)),f.x),mix(txh(i+vec3(0,1,0)),txh(i+vec3(1,1,0)),f.x),f.y),mix(mix(txh(i+vec3(0,0,1)),txh(i+vec3(1,0,1)),f.x),mix(txh(i+vec3(0,1,1)),txh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  /* celdas: x = distancia al centro, y = a la celda vecina; d = hacia el centro, k = número de la celda */
  vec2 txw(vec3 p, out vec3 d, out vec3 k){ vec3 i = floor(p), f = fract(p); vec2 F = vec2(9.); d = vec3(0.); k = i;
    for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++) { vec3 o = vec3(float(x),float(y),float(z)), s = o + .15 + .7*txh3(i+o) - f; float m = dot(s,s);
      if (m < F.x) { F.y = F.x; F.x = m; d = s; k = i+o; } else if (m < F.y) F.y = m; }
    return sqrt(F); }
  float txf(float celda, float e){ return 1. - smoothstep(.2, .55, e/celda); }`;
const FN = {
  /* metal cepillado (nota de Jancel 9wgtbea3): un brillo alargado que resbala por la pieza según de dónde viene la luz y desde dónde se mira. Las caras planas se tratan como un pelín abombadas, si no se encenderían enteras de golpe */
  'm-cepillado': `vec3 tx1 = normalize(vTX), ty1 = normalize(vTY), m = normalize(n + tx1*q.x*.042 + ty1*(q.y-uTZ)*.036), h = normalize(l+v), X = normalize(cross(ty1,m) + tx1*.002), B = cross(m, X);
    float hx = dot(h,X)/.17, hb = dot(h,B)/.36, k = exp(-(hx*hx+hb*hb))*step(0., dot(m,h)), on = smoothstep(-.1, .3, dot(n,l)), pelo = mix(1., .72+.56*txn(vec3(q.x*.5, q.y*9., q.z*.5)), txf(.22, e));
    /* el cielo en el metal: una franja clara en el horizonte y oscuro debajo; se inclina hacia el lado de la luz, así también se ve con la luz al otro lado de la pieza */
    vec3 up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), rf = reflect(-v, m); float o = dot(rf, up) + .45*dot(rf, l - up*dot(l,up)), z = exp(-pow((o-.02)/.19, 2.));
    c *= .88 + .16*smoothstep(-.7, .9, o) + .58*z*pelo; c += (mix(vec3(1.), lc, .4)-c*.85)*on*pelo*(.62*k + .2*smoothstep(.62, .7, k));`,
  'p-lunares': `float s = 0.; vec3 d, k; for (int i=0;i<2;i++) { float cel = i==0 ? 4.6 : 2.5; vec2 w = txw(q/cel + float(i)*7.3, d, k); float h = txh(k+3.7), R = .16 + .2*txh(k+9.1), a = .05 + e/cel;
      if (h > .42) s += (h > .86 ? -.55 : 1.) * (1.-smoothstep(R-a, R+a, w.x)) * txf(cel*.6, e); }
    c *= 1.024 - .21*clamp(s, -.55, 1.);`,
  'p-escamas': `vec3 d, k; vec2 w = txw(q/2.2, d, k); float f = txf(2.2, e), g = 1.-smoothstep(.0, .2 + e/2.2, w.y-w.x);
    c *= 1.012 + f*(.035 - .15*g - .07*clamp(d.y*1.6, -1., 1.) + .05*(txh(k)-.5));`,
  'p-humeda': `float b = pow(1.-max(dot(n,v),0.), 3.), s = dot(n, normalize(l+v)); float a = fwidth(s)+.004;
    c *= .985 + .12*b; c += (vec3(1.)-c)*(.42*smoothstep(.986-a, .986+a, s) + .1*smoothstep(.88, .985, s));`,
  'p-melocoton': `float b = pow(1.-max(dot(n,v),0.), 2.); c *= .93 + .36*b + .13*(txn(q*3.4)-.5)*txf(.35, e) + .07*(txn(q*1.3)-.5);`,
  'p-acuarela': `float m = txn(q*.13+3.1)*.6 + txn(q*.31)*.28 + txn(q*.8)*.12, z = abs(m-.5);
    c *= 1. + .3*(m-.5) - .085*(1.-smoothstep(.0, .018 + e*.02, z)) + .1*(txn(q*2.6)-.5)*txf(.45, e);`,
  't-lona': `vec2 g = vec2(u.x*rep(.95), u.y/.95), i = floor(g), f = fract(g); float par = mod(i.x+i.y, 2.), s = par < .5 ? sin(PI*f.x)*(.72+.28*sin(PI*f.y)) : sin(PI*f.y)*(.72+.28*sin(PI*f.x));
    c *= 1. + r*txf(.95, e)*(.24*(s-.56) + .05*(txh(vec3(i, 1.))-.5));`,
  't-punto': `vec2 g = vec2(u.x*rep(1.7), u.y/1.25); float x = fract(g.x)-.5, y = fract(g.y + abs(x)*1.15), s = sin(PI*y)*smoothstep(.5, .36, abs(x))*smoothstep(.0, .1, abs(x));
    c *= 1. + r*txf(1.25, e)*.27*(s-.46);`,
  't-acolchado': `vec2 g = vec2(u.x*rep(5.4), u.y/5.4); vec2 f = fract(vec2(g.x+g.y, g.x-g.y)); vec2 z = min(f, 1.-f); float b = min(z.x, z.y), p = pow(sin(PI*f.x)*sin(PI*f.y), .5), a = e/5.4;
    c *= 1.01 + r*(.13*(p-.6) + .09*((f.x-f.y)*.5) - .2*(1.-smoothstep(.012, .03+a, b))*txf(2.7, e));`,
  't-pana': `float x = fract(u.x*rep(1.25)), s = sin(PI*x); c *= 1. + r*txf(1.25, e)*(.27*(s-.64) + .06*(txn(vec3(floor(u.x*rep(1.25))*3., u.y*2.4, 0.))-.5));`,
  't-cuero': `vec3 d, k; vec2 w = txw(q/1.25, d, k); float f = txf(1.25, e), s = dot(n, normalize(l+v));
    c *= 1. + f*(.03 - .13*(1.-smoothstep(.0, .16+e, w.y-w.x))) + .16*(txn(q*.22)-.5); c += (vec3(1.)-c)*.08*smoothstep(.88, .995, s);`,
  't-neopreno': `float b = pow(1.-max(dot(n,v),0.), 2.5), s = dot(n, normalize(l+v)); float a = fwidth(s)+.006;
    c *= .97 + .16*b; c += (vec3(1.)-c)*(.3*smoothstep(.955-a, .955+a, s) + .1*smoothstep(.8, .95, s));` };
const EJES = 'varying vec3 vTX; varying vec3 vTY;\n';
const codigo = id => COMUN + (id === 'm-cepillado' ? EJES : '') + `
  float rep(float celda){ return max(1., floor(6.2831853*uTR/celda + .5)); }   /* repeticiones enteras: la tela cierra sin costura */
  vec3 textura(vec3 c, vec3 n, vec3 v, vec3 l, vec3 lc){ vec3 q = vQ; float e = max(length(dFdx(q)), length(dFdy(q))), rr = length(vec2(q.x, q.z-uTZ)); vec2 u = vec2(atan(q.x, q.z-uTZ)/6.2831853, q.y); float r = smoothstep(.25, .6, rr/uTR);
    ${FN[id]} return c; }`;

/* un material de siempre + la textura: se añade al final, con la luz, la sombra y la pintura ya puestas */
export function mete(sh, id, U, cond = '') { if (!FN[id]) return; Object.assign(sh.uniforms, U);
  const ej = id === 'm-cepillado'; sh.vertexShader = 'attribute vec3 aQ; varying vec3 vQ;\n' + (ej ? EJES : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = aQ;' + (ej ? ' vTX = normalMatrix*vec3(1.,0.,0.); vTY = normalMatrix*vec3(0.,1.,0.);' : ''));
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', codigo(id) + '\nvoid main() {').replace('#include <opaque_fragment>', `
    { vec3 lz = vec3(-.4,.7,.6), lc = vec3(1.);
      #if NUM_DIR_LIGHTS > 0
        lz = directionalLights[0].direction; lc = directionalLights[0].color/max(.001, max(directionalLights[0].color.r, max(directionalLights[0].color.g, directionalLights[0].color.b)));
      #endif
      vec3 tx = textura(outgoingLight, normalize(normal), normalize(vViewPosition), normalize(lz), lc); ${cond ? `if (${cond})` : ''} outgoingLight = tx; }
    #include <opaque_fragment>`); }

/* punto de reposo de cada vértice (aQ): el cuerpo usa su forma de reposo; brazos, piernas y antena se estiran en un cilindro
   con sus medidas reales, porque el juego los rehace en cada fotograma */
export function reposo({ THREE, A }, mesh) { const G = mesh.geometry, P = G.attributes.position, n = P.count, ud = G.userData; if (G.attributes.aQ) return;
  if (mesh === A.body) { const B = A.base0 || A.base; if (B && B.length === n * 3) { G.setAttribute('aQ', new THREE.BufferAttribute(B, 3)); return; } }
  const q = new Float32Array(n * 3), p = P.array;
  if (!ud || !ud.nSeg) q.set(p.subarray(0, n * 3));
  else { const { nSeg, nRad } = ud, c = []; let s = 0;
    for (let i = 0; i <= nSeg; i++) { const m = [0, 0, 0]; for (let j = 0; j < nRad; j++) for (let k = 0; k < 3; k++) m[k] += p[(i * nRad + j) * 3 + k] / nRad; let R = 0; for (let j = 0; j < nRad; j++) R += Math.hypot(...m.map((x, k) => p[(i * nRad + j) * 3 + k] - x)) / nRad;
      if (i) s += Math.hypot(...m.map((x, k) => x - c[i - 1].m[k])); c.push({ m, R, s }); }
    for (let v = 0; v < n; v++) { const i = Math.floor(v / nRad), a = (v % nRad) / nRad * Math.PI * 2; if (i > nSeg) { const d = k => Math.hypot(...c[k].m.map((x, t) => p[v * 3 + t] - x)); q[v * 3 + 1] = -c[d(0) < d(nSeg) ? 0 : nSeg].s; continue; }
      q[v * 3] = Math.sin(a) * c[i].R; q[v * 3 + 1] = -c[i].s; q[v * 3 + 2] = Math.cos(a) * c[i].R; } }
  G.setAttribute('aQ', new THREE.BufferAttribute(q, 3)); }
/* radio y centro con los que se extiende la tela en cada pieza */
export function medida({ A }, mesh) { return mesh === A.body ? { uTR: { value: 9 }, uTZ: { value: .85 } } : { uTR: { value: A.legs.includes(mesh.geometry) ? 3.2 : 2.4 }, uTZ: { value: 0 } }; }

/* la piel: cuerpo y cabeza, brazos, piernas, antena y párpados. «activa» es la textura puesta */
export function crear({ THREE, g }) { const A = g.AL, C = g.C, hechas = []; let id = 'p-lisa';
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function prepara() { A.root.traverse(o => { const u = o.userData, m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !m.isMeshToonMaterial || m.side === THREE.BackSide || u.tlVar || u.tlOv || u.tlAdd || u.trPiel || u.txPiel) return;
      if ((u.tlC0 ?? m.color.getHex()) !== C.skin) return; let t = m;
      if (!u.tlMat) { t = m.clone(); if (own(m, 'onBeforeCompile')) t.onBeforeCompile = m.onBeforeCompile; if (own(m, 'customProgramCacheKey')) t.customProgramCacheKey = m.customProgramCacheKey; Object.assign(u, { tlM0: m, tlMat: 1, tlC0: m.color.getHex() }); o.material = t; }
      reposo({ THREE, A }, o); const U = medida({ A }, o), ob = own(t, 'onBeforeCompile') ? t.onBeforeCompile : null, kf = own(t, 'customProgramCacheKey') ? t.customProgramCacheKey : null, k0 = kf ? '' : t.customProgramCacheKey();
      t.onBeforeCompile = (sh, r) => { if (ob) ob.call(t, sh, r); if (!SIN.on) mete(sh, id, U); };
      t.customProgramCacheKey = () => (kf ? kf.call(t) : k0) + '|tx:' + id; u.txPiel = 1; hechas.push(o); }); }
  return { pon(k) { k = FN[k] ? k : 'p-lisa'; if (k === id) return; id = k; if (k !== 'p-lisa') prepara(); for (const o of hechas) o.material.needsUpdate = true; }, actual: () => id, hechas }; }
/* el traje aprovecha el código de la pieza de debajo: mientras lo hace, la textura de la piel no entra */
export const SIN = { on: false };
