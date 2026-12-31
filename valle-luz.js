// ============================================================
//  LUZ DEL VALLE: lo que une el aire, las hojas y los personajes con el sol
//   · neblina baja por capas: vive en el trozo «fog» de todos los sombreadores (index.html la activa). Su fuerza viaja en los
//     decimales de fog.near (0 → nada, .49 → máxima), así llega a todos los materiales sin tocar ninguno
//   · filo: borde de sol en los personajes y la nave cuando el sol está bajo
//   · resplandores pintados de lo que brilla de noche (un solo dibujo de puntos)
// ============================================================
const sst = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const NEB = [[0, .16], [4.8, .22], [6.3, .46], [8, .34], [9.6, .12], [11.5, .04], [16, .04], [17.8, .1], [19, .26], [21, .16], [24, .16]];
export function neblina(h) { let i = 0; while (i < NEB.length - 2 && NEB[i + 1][0] <= h) i++; const a = NEB[i], b = NEB[i + 1]; return a[1] + (b[1] - a[1]) * sst(a[0], b[0], h); }

export const FILO = `
#if NUM_DIR_LIGHTS > 0
 { vec3 L_=directionalLights[0].direction;float bajo=1.-smoothstep(.42,.72,dot(L_,viewMatrix[1].xyz)),fz=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.4);
   outgoingLight+=directionalLights[0].color*bajo*.3*smoothstep(.3,.75,fz)*smoothstep(-.35,.35,dot(normalize(normal),L_)); }
#endif
`;
/* pone el filo a un material ya hecho */
export function filo(m) { if (!m || m.userData.filo || !(m.isMeshToonMaterial || m.isMeshLambertMaterial) || m.transparent) return; m.userData.filo = 1; const a = m.onBeforeCompile, k = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { if (a) a.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', FILO + '#include <opaque_fragment>'); }; m.customProgramCacheKey = () => k() + 'filo'; m.needsUpdate = true; }

export function resplandor(THREE, G, puntos) {   /* puntos: [X, Y, Z, color, tamaño] */
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, .75], [.18, .42], [.45, .14], [1, 0]].forEach(([s, a]) => gr.addColorStop(s, `rgba(255,255,255,${a})`)); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
  const g = new THREE.BufferGeometry(), C = [], cc = new THREE.Color(); for (const p of puntos) { cc.setHex(p[3]); C.push(cc.r, cc.g, cc.b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(puntos.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(puntos.map(p => p[4]), 1));
  const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, size: 1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute float aS;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = aS;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position=projectionMatrix*(mvPosition+vec4(0.,0.,min(90.,-mvPosition.z*.3),0.));'); };
  const p = new THREE.Points(g, m); p.renderOrder = 6; G.add(p); return { p, tick(t, n) { m.opacity = n * (.8 + .12 * Math.sin(t * 1.7) + .06 * Math.sin(t * 4.3)); p.visible = m.opacity > .02; } }; }
