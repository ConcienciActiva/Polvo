// ============================================================
//  MONTAÑAS (mogotes): la roca de verdad y la neblina de las cimas
//   · piel: una pared de caliza por delante del relieve liso del terreno, con contrafuertes, hendiduras, repisas y vientre.
//     Al pie se pega a la pared de siempre (los choques no cambian) y el relieve empieza por encima de la cabeza del alien
//   · matas que asoman en las repisas y cuelgan del borde de la cima
//   · jirones: nubes bajas que se deslizan despacio por delante de las cimas (un solo dibujo)
// ============================================================
const U = 30, CX = 80, CY = 55;
const sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const h3 = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function n3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const f = (a, b, c) => h3(i + a, j + b, k + c); return lerp(lerp(lerp(f(0, 0, 0), f(1, 0, 0), u), lerp(f(0, 1, 0), f(1, 1, 0), u), v), lerp(lerp(f(0, 0, 1), f(1, 0, 1), u), lerp(f(0, 1, 1), f(1, 1, 1), u), v), w); }
/* cuánto sale la roca (m) en un punto de la pared a z metros del pie; c.ao: lo hundido, c.rep: 1 en lo alto de una repisa */
export function relieve(x, y, z, c = {}) {
  const g = n3(x * .035, y * .035, z * .02), A = Math.sqrt(Math.min(1, 1.9 * Math.abs(2 * n3(x * .12 + g * 2, y * .12, z * .024) - 1))), B = Math.sqrt(Math.min(1, 1.8 * Math.abs(2 * n3(x * .33 + 9, y * .33, z * .05 + g) - 1)));
  const v = z / 7.5 + n3(x * .06 + 3, y * .06, 5) * 1.7, fr = v - Math.floor(v), hay = sst(.38, .62, n3(x * .09, y * .09, Math.floor(v) * 3.7)), lab = fr > .9 ? sst(.9, 1, fr) : Math.pow(1 - fr / .9, 1.6);
  c.rep = hay * (fr > .04 && fr < .34 ? 1 : 0); c.ao = sst(.1, .8, A) * .5 + sst(.1, .75, B) * .24 + .26 * (1 - hay * sst(.55, .9, fr) * (fr < .92 ? 1 : 0));
  return (A * 1.9 + B * .62 + lab * hay * 1.15 + g * .7 - .4) * sst(1.6, 5.5, z); }

/* caliza pintada: crema y gris cálido a manchas, chorreras oscuras que nacen a distintas alturas, vetas de óxido y musgo donde la roca mira al cielo.
   La usan la piel y el terreno del valle y del hoyo (necesita gh/gn) */
export const CALIZA = `
float calF(float s,float y,float k){return gn(vec2(s*.062+k,y*.0036+k));}
vec3 caliza(vec3 w,vec3 n){float m=smoothstep(.4,.6,abs(n.x)/(abs(n.x)+abs(n.z)+.001));vec2 q=vec2(mix(w.x,w.z,step(.5,m)),w.y);
 float a=gn(vec2(w.x+w.z*.8,w.y*.6)*.0075),b=gn(vec2(w.x*.9-w.z+300.,w.y*.8)*.016);
 float f=mix(gn(vec2(w.x*.15,w.y*.011+a*2.)),gn(vec2(w.z*.15,w.y*.011+a*2.)),m),t=mix(calF(w.x,w.y,1.),calF(w.z,w.y,5.),m),u=mix(gn(vec2(w.x*.014,w.y*.0075)),gn(vec2(w.z*.014+9.,w.y*.0075)),m);
 vec3 c=mix(vec3(.70,.685,.645),vec3(.905,.865,.775),smoothstep(.25,.72,a*.6+b*.4));
 c=mix(c,vec3(.83,.655,.465),smoothstep(.56,.8,b)*.42);
 c*=.93+.13*f;c*=1.-.1*smoothstep(.62,.7,gn(vec2((w.x+w.z)*.006,w.y*.055+b)));
 c=mix(c,vec3(.375,.395,.435),smoothstep(.52,.78,t)*smoothstep(.34,.66,u)*.62);
 c=mix(c,mix(vec3(.27,.42,.20),vec3(.47,.62,.29),b),max(smoothstep(.3,.62,n.y+(b-.5)*.35),smoothstep(.66,.84,gn(vec2((w.x+w.z)*.03,w.y*.007)+4.))*.45));
 return c;}
`;
const RUIDO = 'float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n';
let MAT = null, MATA = null, GMATA = null;
function material(THREE) { if (MAT) return MAT; MAT = new THREE.MeshLambertMaterial({ color: 0xffffff });
  MAT.onBeforeCompile = s => { s.vertexShader = 'attribute float aAo;attribute vec4 aTin;attribute vec2 aCara;varying vec2 vCara;varying vec4 vTin;varying float vAo;varying vec3 vMw;varying vec3 vMn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=aAo;vTin=aTin;vCara=aCara;vMw=(modelMatrix*vec4(transformed,1.)).xyz;vMn=objectNormal;');
    s.fragmentShader = 'varying float vAo;varying vec2 vCara;varying vec4 vTin;varying vec3 vMw;varying vec3 vMn;\n' + RUIDO + CALIZA + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 n_=normalize(vMn);vec3 c=caliza(vMw,vec3(vCara.x,n_.y,vCara.y));
       /* talla: planos y grietas finas, con un lado al sol y otro en sombra (como tallada a golpes, no derretida) */
       float y_=vMw.y;vec2 q_=vec2(mix(vMw.x,vMw.z,smoothstep(.4,.6,abs(vCara.x)/(abs(vCara.x)+abs(vCara.y)+.001)))*.05,y_*.021);
       float g0=gn(q_)+.5*gn(q_*2.7+3.),g1=gn(q_+vec2(.16,-.13))+.5*gn((q_+vec2(.16,-.13))*2.7+3.),re=clamp((g0-g1)*2.2,-1.,1.);c*=1.+.17*smoothstep(.1,.32,abs(re))*sign(re);
       float gr=abs(gn(q_*vec2(1.5,.7)+vec2(gn(q_*2.)*.6,9.))-.5);c*=1.-.34*(1.-smoothstep(.012,.035,gr))*smoothstep(.4,.6,gn(q_*.8+20.));c=mix(c,vTin.rgb,vTin.a);diffuseColor.rgb=c*mix(vec3(.42,.45,.53),vec3(1.08),smoothstep(.12,.72,vAo));}`).replace('#include <opaque_fragment>', `{float lk=smoothstep(.1,.5,length(reflectedLight.directDiffuse)/max(length(diffuseColor.rgb),.02));outgoingLight*=mix(vec3(.86,.92,1.08),vec3(1.05,1.01,.94),lk);}
      #include <opaque_fragment>`); };
  MAT.customProgramCacheKey = () => 'calizaMonte'; return MAT; }
/* mata: un ramillete de hojas anchas que cae un poco */
function mata(THREE, LOW) { if (GMATA) return GMATA; const P = [], N = [], C = [], n = LOW ? 22 : 40; for (let i = 0; i < n; i++) { const y = 1 - 1.35 * (i + .5) / n, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), d = [Math.cos(a) * r, y, Math.sin(a) * r], s = [-Math.sin(a), 0, Math.cos(a)], l = .3 + .12 * h3(i, 2, 3), o = .55 + .2 * h3(i, 5, 1);
    const p = d.map(v => v * o); [[1, -.35], [-1, -.35], [0, 1]].forEach(([e, f]) => { P.push(p[0] + s[0] * l * .95 * e + d[0] * l * f, p[1] + d[1] * l * f + (f > 0 ? -.1 : .16), p[2] + s[2] * l * .95 * e + d[2] * l * f); N.push(d[0] * .7, .5 + d[1] * .5, d[2] * .7); const k = .62 + .38 * Math.max(0, d[1]) + (f > 0 ? .2 : -.14); C.push(k, k, k * .92); }); }
  GMATA = new THREE.BufferGeometry(); [['position', P], ['normal', N], ['color', C]].forEach(([k, d]) => GMATA.setAttribute(k, new THREE.Float32BufferAttribute(d, 3))); MATA = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); MATA.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; MATA.customProgramCacheKey = () => 'mataRoca';   /* la luz da igual por las dos caras: sin hojas negras */ return GMATA; }

/* piel de roca. cols: tiras de columnas [{x,y,nx,ny,muro}] (n: hacia fuera de la roca; muro: altura de la pared, m); hM: el relieve; quita(x,y,z,suelo): ahí no hay piel; tinte(x,y,z,out): color pintado encima */
export function piel(THREE, G, { cols, hM, LOW, quita, calma, tinte, copas = [] }) { const P = [], CA = [], AO = [], TI = [], SK = [], I = [], M = copas, F = LOW ? 18 : 34, c = {}, ti = [0, 0, 0, 0];
  for (const tira of cols) { const TT = [], sg = tira.reduce((a, k, i) => i ? a - (k.y - tira[i - 1].y) * k.nx + (k.x - tira[i - 1].x) * k.ny : 0, 0) > 0, base = P.length / 3, NC = tira.length, R = F + 3;
    tira.forEach((k, i) => { /* por dónde pasa la pared a cada altura: se avanza desde fuera hacia dentro */
      const T = [], H = []; for (let t = -2.4; t <= 9; t += .2) { T.push(t); H.push(hM(k.x - k.nx * t, k.y - k.ny * t)); } const suelo = H[6], z1 = Math.max(suelo + 2, k.muro), paso = z => { let j = 6; while (j < H.length - 1 && H[j] < z) j++; if (j <= 6) return T[6]; const a = H[j - 1], b = H[j], u = b > a ? Math.max(0, Math.min(1, (z - a) / (b - a))) : 0; return T[j - 1] + (T[j] - T[j - 1]) * u; };
      const ca = calma ? calma(k.x, k.y) : 1; let tp = 0, dp = 0;
      for (let j = 0; j <= F; j++) { const f = j / F, z = lerp(suelo - .5, z1, f), t = paso(Math.min(z, z1 - .15)), x0 = k.x - k.nx * t, y0 = k.y - k.ny * t, zs = z - suelo, d = .1 + .4 * sst(1.4, 4, zs) + Math.max(0, relieve(x0, y0, zs, c)) * lerp(sst(6, 10, zs), 1, ca) - .35 * sst(.86, 1, f) + .9 * Math.sin(Math.PI * Math.min(1, f * 1.1)) * sst(3, 9, zs);
        const x = x0 + k.nx * d, y = y0 + k.ny * d; P.push((x - CX) * U, z * U, (y - CY) * U); AO.push(lerp(.75, c.ao, sst(1, 4, zs))); ti[3] = 0; if (tinte) tinte(x0, y0, z, ti); TI.push(ti[0], ti[1], ti[2], ti[3]); SK.push(quita && quita(x0, y0, z, suelo) ? 1 : 0); TT.push(t); CA.push(k.nx, k.ny); tp = t; dp = d;
        if (c.rep && zs > 6 && f < .93 && h3(i, j, 7) < (LOW ? .1 : .13)) M.push([x + k.nx * .1, y + k.ny * .1, z + .3, .7 + 1.1 * h3(i, j, 1)]); }
      /* la cima: se redondea hacia dentro y se mete bajo la tierra */
      [[-dp * .5 + .5, .55], [1.5, .3], [3.4, -.6]].forEach(([e, s]) => { const x = k.x - k.nx * (tp + e), y = k.y - k.ny * (tp + e); P.push((x - CX) * U, Math.max(z1 + (s > 0 ? s * .6 : -.6), hM(x, y) + s) * U, (y - CY) * U); AO.push(1); TI.push(.33, .5, .24, .8); SK.push(tp > 4 || (quita && quita(x, y, z1, suelo)) ? 1 : 0); TT.push(tp); CA.push(k.nx, k.ny); });
      { const hay = n3(k.x * .16, k.y * .16, 8); if (h3(i, 3, 9) < sst(.42, .7, hay) * .75) { const w = h3(i, 4, 4); M.push([k.x - k.nx * (tp - dp * (.2 + .5 * w)), k.y - k.ny * (tp - dp * (.2 + .5 * w)), z1 + .5 - .9 * h3(i, 6, 6), 1 + 1.9 * w * w]); } } });
    for (let i = 0; i < NC - 1; i++) for (let j = 0; j < R; j++) { const a = base + i * (R + 1) + j, b = a + R + 1; if (SK[a] || SK[a + 1] || SK[b] || SK[b + 1] || Math.abs(TT[a - base] - TT[b - base]) > 2.4 || Math.abs(TT[a + 1 - base] - TT[b + 1 - base]) > 2.4) continue; if (sg) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAo', new THREE.Float32BufferAttribute(AO, 1)); g.setAttribute('aTin', new THREE.Float32BufferAttribute(TI, 4)); g.setAttribute('aCara', new THREE.Float32BufferAttribute(CA, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material(THREE)); m.name = 'piel'; m.receiveShadow = true; G.add(m);
  const mm = new THREE.InstancedMesh(mata(THREE, LOW), MATA, M.length), o = new THREE.Object3D(), cc = new THREE.Color(); M.forEach(([x, y, z, s], i) => { o.position.set((x - CX) * U, z * U, (y - CY) * U); o.rotation.set(0, h3(i, 1, 1) * 6.28, 0); o.scale.set(s * U, s * U * (.7 + .3 * h3(i, 2, 2)), s * U); o.updateMatrix(); mm.setMatrixAt(i, o.matrix); mm.setColorAt(i, cc.setHex([0x8fc25c, 0x74ad50, 0xa6cf66, 0x669c48][i % 4])); }); mm.name = 'matasRoca'; mm.receiveShadow = true; mm.computeBoundingSphere(); G.add(mm);
  return { m, mm, n: P.length / 3, matas: M.length }; }

/* jirones de nube: [x, y (m), z (m), ancho, alto (m)]; siempre de cara a la cámara y un poco hacia ella, para no cortarse con la roca */
export function jirones(THREE, G, L, uT, niebla) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const q = cv.getContext('2d'); let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < 46; i++) { const u = r() * 2 - 1, x = 128 + u * 84, y = 70 + (r() - .5) * 46 * (1 - u * u * .7), R = (14 + r() * 26) * (1 - Math.abs(u) * .45), gr = q.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(255,255,255,.17)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(x - R, y - R, R * 2, R * 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = L.length;
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(l => [(l[0] - CX) * U, l[2] * U, (l[1] - CY) * U])), 3)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l, i) => [l[3] * U, l[4] * U, i * 1.7])), 3));
  const u = { uT, uC: { value: new THREE.Color(1, 1, 1) }, uK: { value: .6 }, uM: { value: new THREE.CanvasTexture(cv) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute vec3 aP;attribute vec3 aW;uniform float uT;varying vec2 vU;varying float vA;void main(){vU=position.xy+.5;if(mod(aW.z,3.4)>1.)vU.x=1.-vU.x;vec3 p=aP;p.x+=sin(uT*.021+aW.z*2.3)*170.;p.y+=sin(uT*.05+aW.z)*14.;vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*aW.xy*(1.+.1*sin(uT*.037+aW.z*3.));vA=(.72+.28*sin(uT*.06+aW.z*1.9))*smoothstep(500.,1200.,-v.z);gl_Position=projectionMatrix*(v+vec4(0.,0.,min(110.,-v.z*.2),0.));}',
    fragmentShader: 'uniform sampler2D uM;uniform vec3 uC;uniform float uK;varying vec2 vU;varying float vA;void main(){float a=texture2D(uM,vU).a*uK*vA;if(a<.006)discard;gl_FragColor=vec4(uC,a);\n#include <colorspace_fragment>\n}' });
  const e = new THREE.Mesh(g, m); e.name = 'jirones'; e.frustumCulled = false; e.renderOrder = 7; e.onBeforeRender = (_, s) => { if (s.fog) u.uC.value.copy(s.fog.color).lerp(BL.setRGB(1, 1, 1), .22 * Math.min(1, s.fog.color.g * 1.4)); u.uK.value = niebla ? niebla() : .7; }; const BL = new THREE.Color(); G.add(e); return e; }

/* losas de la pedrera: bloques de caliza tallados, cada uno con su canto de verdad (lo que se ve es lo que se trepa). h(k) = altura de arriba de la losa k (m) */
export function losas(THREE, G, { ax, ay, bx, by, w, n, h, hondo = 1, sem = 0 }) { const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, px = -uy, py = ux, P = [], AO = [], TI = [], I = [], paso = L / n;
  for (let k = 0; k < n; k++) { const s0 = k * paso, s1 = (k + 1) * paso + (k < n - 1 ? .5 : .2), z = h(k), W0 = w + .02 + .06 * h3(k + sem, 1, 2), W1 = w + .02 + .06 * h3(k + sem, 3, 2), bo = [];
    const lado = (a, b, m) => { for (let i = 0; i < m; i++) { const f = i / m; bo.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }, e = .35; lado([s0 + e, -W0], [s0, -W0 + e], 1); lado([s0, -W0 + e], [s0, W1 - e], 9); lado([s0, W1 - e], [s0 + e, W1], 1); lado([s0 + e, W1], [s1, W1], 5); lado([s1, W1], [s1, -W0], 3); lado([s1, -W0], [s0 + e, -W0], 5);
    const M = bo.length, cs = (s0 + s1) / 2, base = P.length / 3, an = [[.45, 0, 1], [.1, -.01, 1], [0, -.1, .95], [-.05, -.45, .75], [.02, -.85, .5], [-.12, -1.35, .32], [-.1, -2.2, .25]];   /* anillos: metido, altura, sombra */
    an.forEach(([mt, dz, ao], r) => bo.forEach(([s, l], i) => { const ds = s - cs, q = Math.hypot(ds, l) || 1, fr = s < s0 + .1, j = r > 1 ? (n3(s * 1.7 + (k + sem) * 9, l * 1.7, r * .9) - .5) * (fr ? .16 : .2) : 0, m = mt - j, S = s - ds / q * m * (fr ? 1.6 : 1), T = l - l / q * m; P.push((ax + ux * S + px * T - CX) * U, (z + dz * hondo + (r && r < 6 ? (n3(l * 1.3 + k, s * 1.3, r) - .5) * .06 : 0)) * U, (ay + uy * S + py * T - CY) * U); AO.push(ao); const mu = !fr && r < 3 ? .45 * sst(.5, .75, n3(s * .6, l * .6 + k, 2)) : 0; TI.push(.36, .5, .24, mu); }));
    P.push((ax + ux * cs - CX) * U, z * U, (ay + uy * cs - CY) * U); AO.push(1); TI.push(.36, .5, .24, 0); const cen = P.length / 3 - 1;
    for (let i = 0; i < M; i++) { const b = (i + 1) % M; I.push(cen, base + i, base + b); for (let r = 0; r < an.length - 1; r++) { const a0 = base + r * M + i, a1 = base + r * M + b, c0 = a0 + M, c1 = a1 + M; I.push(a0, c0, a1, a1, c0, c1); } } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAo', new THREE.Float32BufferAttribute(AO, 1)); g.setAttribute('aTin', new THREE.Float32BufferAttribute(TI, 4)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
  /* comprueba hacia dónde miran las caras de arriba; si están al revés, se les da la vuelta */
  if (g.attributes.normal.getY(0) < 0) { for (const at of Object.values(g.attributes)) { const z = at.itemSize, d = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < z; c++) { const a = (i + 1) * z + c, b = (i + 2) * z + c, t = d[a]; d[a] = d[b]; d[b] = t; } } g.computeVertexNormals(); }
  { const N = g.attributes.normal, c = new Float32Array(N.count * 2); for (let i = 0; i < N.count; i++) { c[i * 2] = N.getX(i); c[i * 2 + 1] = N.getZ(i); } g.setAttribute('aCara', new THREE.BufferAttribute(c, 2)); }
  const m = new THREE.Mesh(g, material(THREE)); m.name = 'losas'; m.receiveShadow = true; m.castShadow = true; G.add(m); return m; }
