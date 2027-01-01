// ============================================================
//  EL VALLE · VIDA PEQUEÑA CON CABEZA (?lab&valle)
//  Cada bicho tiene horario (entra y sale despacio con la luz), sitio donde vive, cosas que hace
//  cuando nadie lo molesta y una forma de asustarse que depende de cómo se acerca el alien:
//  andando despacio casi nadie huye; corriendo, salen todos (y los vecinos les siguen un instante después).
//  Cifras: fondo-ia/ESTUDIO-4-VIDA-PEQUENA.md (estudio de Antigravity) · modelos: fondo-ia/blender-valle/valle_modelos.py
//   mariposas (3 especies) · cocuyos · libélulas · chipojos (lagartijas) · grillos (cantan de noche) · bibijaguas
// ============================================================
/* ---------- especies: tamaño en el valle y cómo baten las alas. El Taller (taller-bichos.js) usa esta misma tabla: lo que se cambie aquí cambia en los dos sitios ---------- */
const MARIP = [2.4, { rate: 15, a0: .1, a1: 1.25 }];
export const ESPECIES = { mariposa_azufre: MARIP, mariposa_naranja: MARIP, mariposa_cebra: MARIP,
  cocuyo: [3, { rate: 38, a0: -.1, a1: .9, glow: true }], libelula: [2.4, { rate: 55, a0: -.25, a1: .5, restRate: 55, restA: .05, restAmp: .25 }],
  lagartija: [2, { rate: 0, a0: 0, a1: 0, wiggle: [.5, 22, 1.4, 7.8], piv: [0, .004, -.044] }], grillo: [4, { rate: 0, a0: 0, a1: 0 }], bibijagua: [5, { rate: 0, a0: 0, a1: 0 }] };
/* ---------- material: alas que baten (aW), papada que se abre (aD), y dos valores por bicho: aS (estado) y aE (extra) ---------- */
export function vertices(sh, o) { sh.vertexShader = 'uniform float uTime;uniform vec3 uPiv;attribute float aW;attribute float aD;attribute float aS;attribute float aE;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float id=float(gl_InstanceID);
  if(aW>.5){float s=sign(position.x),ax=abs(position.x);float ph=sin(uTime*mix(${o.rate.toFixed(1)},${(o.restRate || 1.6).toFixed(1)},aS)+id*2.17);
    float a=mix(${o.a0.toFixed(2)}+${o.a1.toFixed(2)}*(ph*.5+.5),${(o.restA ?? 1.15).toFixed(2)}+${(o.restAmp ?? .3).toFixed(2)}*ph,aS);transformed.x=s*ax*cos(a);transformed.y=position.y+ax*sin(a);}
  ${o.wiggle ? `transformed.x+=sin(position.z*${o.wiggle[0].toFixed(3)}-uTime*${o.wiggle[1].toFixed(1)}-id)*${o.wiggle[2].toFixed(2)}*aS*smoothstep(${(-o.wiggle[3]).toFixed(2)},${o.wiggle[3].toFixed(2)},position.z+${(o.wiggle[3] * .3).toFixed(2)});` : ''}
  if(aD>.5){transformed=uPiv+(transformed-uPiv)*(.08+.92*aE);}`); }
export function materialBicho({ THREE, GMt, uTime, NIGHT }, o) { const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GMt, side: THREE.DoubleSide }), un = { uPiv: { value: new THREE.Vector3() } };
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime, uNight: NIGHT }, un);
      vertices(sh, o);
      if (o.glow) sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*step(.8,max(vColor.r,vColor.g))*step(vColor.b,.4)*(.4+uNight*2.6)*vGlow;')
        .replace('void main() {', 'varying float vGlow;\nvoid main() {');
      if (o.glow) sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vGlow;\nvoid main() {\n vGlow=1.-aS;'); };
    m.customProgramCacheKey = () => 'bicho:' + JSON.stringify(o); m.userData.un = un; return m; }

export function bichos(C) {
  const { THREE, g, V, G, MODS, NIGHT, DAY, uTime, GMt, LOW, U, R, pick, SPOTS, F, ECO } = C;
  const { hM, Mm } = V, { moist, riverD, riverW, inRect, MOG, mogQ } = V._, WL = F.agua.nivel;
  const P = g.P, TAU = Math.PI * 2, WIND = [.917, .4];
  const gy = (X, Z) => { const [x, y] = Mm(X, Z); return hM(x, y) * U; };
  const CH = C.CH;   /* choques compartidos (valle-choque.js): troncos, rocas, nave, torre… */
  const free = (X, Z) => { const [x, y] = Mm(X, Z); return inRect(x, y) && !V.blockedM(x, y) && !CH.hit(X, Z, 3); };
  const lerp = (a, b, t) => a + (b - a) * t, clamp01 = v => Math.max(0, Math.min(1, v));
  /* horario con entrada y salida suaves: 1 h de juego = 20 s, así que .9 h ≈ 18 s de transición */
  function act(h, a, b, f = .9) { const da = ((h - a) % 24 + 24) % 24, len = ((b - a) % 24 + 24) % 24; if (da >= len) return 0; return clamp01(Math.min(da, len - da) / f); }

  /* ---------- lo que saben del alien ---------- */
  const pl = { x: 0, z: 0, y: 0, v: 0, still: 0, px: 0, pz: 0 };
  function sense(dt) { pl.v = dt > 0 ? Math.hypot(P.x - pl.px, P.y - pl.pz) / dt : 0; pl.v = Math.min(pl.v, 400); pl.px = P.x; pl.pz = P.y; pl.x = P.x; pl.z = P.y; pl.y = g.hgt ? g.hgt(P.x, P.y) : gy(P.x, P.y); pl.still = pl.v < 4 ? pl.still + dt : 0; }
  /* susto 0..1 según la distancia y la prisa: rRun si corre (> 55 u/s), rSlow si anda despacio (< 25 u/s), a medias entre los dos; quieto, la mitad de rSlow */
  function fear(x, z, rRun, rSlow) { const d = Math.hypot(x - pl.x, z - pl.z), r = pl.v > 55 ? rRun : pl.v > 25 ? lerp(rSlow, rRun, (pl.v - 25) / 30) : pl.v > 4 ? rSlow : rSlow * .5; return d < r ? 1 - d / r : 0; }

  const mat = o => materialBicho(C, o);
  /* un grupo de bichos de una especie (una sola malla con instancias) */
  function kind(name, n, sc, o) { const L = MODS[name]; if (!L) return null; const gg = L[0].clone().scale(U * sc, U * sc, U * sc);
    const aS = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aE = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    gg.setAttribute('aS', aS); gg.setAttribute('aE', aE); if (!gg.attributes.aD) gg.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count), 1));
    const m = mat(o), im = new THREE.InstancedMesh(gg, m, n); im.frustumCulled = false; im.castShadow = false; G.add(im);
    if (o.piv) m.userData.un.uPiv.value.set(o.piv[0], o.piv[1], o.piv[2]).multiplyScalar(U * sc);
    const a = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: -1e5, z: 0, yaw: R(0, TAU), pitch: 0, roll: 0, st: 'off', tm: R(0, 3), vis: 0, s: 0, e: 0, sp: R(.8, 1.2), ph: R(0, TAU), tx: 0, ty: 0, tz: 0 }));
    const K2 = { im, aS, aE, a, n, sc, name }; if (C.FA) C.FA.alta(K2); return K2; }
  const o3 = new THREE.Object3D(); o3.rotation.order = 'YXZ'; const mB = new THREE.Matrix4(), qB = new THREE.Quaternion(), vS = new THREE.Vector3();
  function put(K2, b, mtx) { if (b.vv && mtx && C.FA.pon(K2, b, mtx)) return; if (mtx) K2.im.setMatrixAt(b.i, mtx); else { o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.pitch, b.yaw, b.roll); o3.scale.setScalar(Math.max(.0001, b.vis * (b.k || 1))); o3.updateMatrix(); if (b.vv && C.FA.pon(K2, b, o3.matrix)) return; K2.im.setMatrixAt(b.i, o3.matrix); }
    K2.aS.array[b.i] = b.s; K2.aE.array[b.i] = b.e; }
  function flush(K2) { K2.im.instanceMatrix.needsUpdate = true; K2.aS.needsUpdate = true; K2.aE.needsUpdate = true; }
  /* contagio: cuando uno se asusta, los vecinos se asustan también al poco (0,15–0,4 s) */
  const LATER = []; function spread(K2, b, rad, cb) { for (const c of K2.a) if (c !== b && c.st !== 'off' && c.st !== 'flee' && Math.hypot(c.x - b.x, c.z - b.z) < rad) LATER.push([R(.15, .4), cb, c]); }
  function later(dt) { for (let i = LATER.length - 1; i >= 0; i--) if ((LATER[i][0] -= dt) <= 0) { const [, cb, c] = LATER[i]; LATER.splice(i, 1); cb(c); } }
  const faceTo = (b, vx, vz, k = 1) => { if (vx * vx + vz * vz > .01) { const t = Math.atan2(vx, vz) + Math.PI; if (k >= 1) b.yaw = t; else { let d = t - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * k; } } };
  const angLerp = (a, t, k) => a + Math.atan2(Math.sin(t - a), Math.cos(t - a)) * k;
  const _kn = new THREE.Vector3();
  const knobPos = () => { if (g.AL && g.AL.knob) { g.AL.knob.getWorldPosition(_kn); return _kn; } return _kn.set(pl.x, pl.y + 47, pl.z); };
  const near = (fx, fz, test, r0, r1, tries = 30) => { for (let k = 0; k < tries; k++) { const a = R(0, TAU), r = R(r0, r1), X = fx + Math.cos(a) * r, Z = fz + Math.sin(a) * r, [x, y] = Mm(X, Z); if (inRect(x, y) && !V.blockedM(x, y) && !CH.hit(X, Z, 6) && test(x, y, X, Z)) return [X, Z]; } return null; };

  /* ================= MARIPOSAS =================
     de 7:00 a 17:30 · posadas 3–8 s en una flor, vuelo en arco y zigzag (18–32 u/s) a la siguiente flor (60–220 u)
     susto: 105 u si el alien corre, 40 u si anda despacio → sube en espiral 35–60 u a favor del viento y se va lejos
     si el alien se queda quieto más de 4 s, alguna se le puede posar en la antena */
  const FLW = (SPOTS.mari || []).map(s => [s.X, s.Z, 30 * s.k]);   // flores de mariposa (altas)
  const BUT = [['mariposa_azufre', (x, y) => moist(x, y) < .45 && V.trailD(x, y) > 1, 1.18], ['mariposa_naranja', (x, y) => moist(x, y) > .55, 1.0], ['mariposa_cebra', (x, y) => MOG.some(m => mogQ(m, x, y) < 1.35) || moist(x, y) > .7, .78]]
    .map(([k, hab, spd]) => { const K2 = kind(k, LOW ? 4 : 7, ...ESPECIES[k]); if (K2) { K2.hab = hab; K2.spd = spd; } return K2; }).filter(Boolean);
  let antennaBy = null;
  function flower(K2, fx, fz, r0, r1) { if (FLW.length && Math.random() < .3) { const c = FLW.filter(f => { const d = Math.hypot(f[0] - fx, f[1] - fz); return d > r0 && d < r1; }); if (c.length) return pick(c); }
    const p = near(fx, fz, K2.hab, r0, r1); return p ? [p[0], p[1], 12] : null; }
  /* llamadas por una flor (valle-tocar.js): las dos más cercanas vienen a posarse; si no hay, llega una de fuera */
  function atrae(x, z, alto) { if (DAY.h < 6.5 || DAY.h > 18.3) return 0; const C = BUT.flatMap(K => K.a.map(b => ({ b, K, d: b.st === 'off' ? 1e6 + Math.random() : Math.hypot(b.x - x, b.z - z) }))).filter(q => q.b.st === 'perch' || q.b.st === 'fly' || q.b.st === 'off').sort((a, b) => a.d - b.d).slice(0, 2);
    C.forEach(({ b, K, d }, i) => { if (d > 260) { const a = R(0, TAU), r = R(120, 170); b.x = x + Math.cos(a) * r; b.z = z + Math.sin(a) * r; b.y = gy(b.x, b.z) + 46; if (b.st === 'off' || d > 1e5) b.vis = .05; } b.st = 'fly'; b.tm = 20; b.tx = x + (i ? 5 : -3); b.tz = z + (i ? -4 : 3); b.ty = alto; }); return C.length; }
  function butterflies(dt, on) { for (const K2 of BUT) { for (const b of K2.a) {
      if (b.st === 'off') { if (!on) { b.vis = 0; put(K2, b); continue; } const f = flower(K2, pl.x, pl.z, 150, 900); if (!f) continue; b.x = f[0]; b.z = f[1]; b.y = gy(b.x, b.z) + f[2]; b.st = 'perch'; b.tm = R(1, 6); }
      if (Math.hypot(b.x - pl.x, b.z - pl.z) > 1500) { if (antennaBy === b) antennaBy = null; b.st = 'off'; continue; }
      b.vis = lerp(b.vis, on, Math.min(1, dt * .8)); if (!on && b.vis < .02) { if (antennaBy === b) antennaBy = null; b.st = 'off'; b.vis = 0; put(K2, b); continue; }
      const scared = b.st !== 'flee' && b.st !== 'ant' && fear(b.x, b.z, 105, 40) > 0;
      if (scared) { const go = c => { if (c.st === 'off' || c.st === 'ant') return; c.st = 'flee'; c.tm = R(1.2, 1.8); const a = Math.atan2(c.z - pl.z, c.x - pl.x); c.tx = Math.cos(a) * .7 + WIND[0] * .5; c.tz = Math.sin(a) * .7 + WIND[1] * .5; c.ty = gy(c.x, c.z) + R(35, 60) + 30; };
        go(b); spread(K2, b, 160, go); }
      b.tm -= dt; const gY = gy(b.x, b.z);
      if (b.st === 'perch') { b.s = lerp(b.s, 1, Math.min(1, dt * 4)); b.pitch = lerp(b.pitch, 0, Math.min(1, dt * 8)); b.roll = lerp(b.roll, 0, Math.min(1, dt * 8)); b.yaw += Math.sin(uTime.value * .7 + b.ph) * .22 * dt;
        if (b.tm < 0 && on > .5) { const f = flower(K2, b.x, b.z, 60, 220); if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; b.st = 'fly'; } else b.tm = 2; }
        if (on < .5) b.tm = 9; }
      else if (b.st === 'fly' || b.st === 'toAnt' || b.st === 'pair') {
        /* planeo breve en vuelo y espiral de cortejo entre dos de la misma especie (vida privada Alba) */
        b.glT = (b.glT ?? R(.9, 1.5)) - dt; if (b.glT < 0) { b.gl = !b.gl; b.glT = b.gl ? R(.25, .45) : R(.9, 1.6); }
        b.s = lerp(b.s, b.gl && b.st === 'fly' ? .55 : 0, Math.min(1, dt * 6));
        if (b.st === 'pair') { const a = uTime.value * 3.8 + b.ph; b.x += Math.cos(a) * 26 * dt; b.z += Math.sin(a) * 26 * dt; b.y = lerp(b.y, gY + 34 + (1.8 - b.tm) * 8, Math.min(1, dt * 3)); faceTo(b, -Math.sin(a), Math.cos(a), Math.min(1, dt * 8)); b.roll = .3; b.pitch = -.1; if (b.tm < 0) b.st = 'fly'; }
        else {
          let tx = b.tx, tz = b.tz, ty = b.ty;
          if (b.st === 'toAnt') { const kn = knobPos(); b.lt = (b.lt || 0) + dt; const rr = Math.max(0, 32 * (1 - b.lt / 3.2)), a = (b.oa || 0) + b.lt * 2.2; tx = kn.x + Math.sin(a) * rr; tz = kn.z + Math.cos(a) * rr; ty = kn.y + 1.4 + rr * .28; }
          const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz), sp = 25 * b.sp * (K2.spd || 1), k = Math.min(1, sp * dt / Math.max(d, .01));
          const zig = b.st === 'toAnt' ? 0 : Math.sin(uTime.value * 7 * b.sp + b.ph) * 14 * dt; b.x += dx * k - dz / (d || 1) * zig; b.z += dz * k + dx / (d || 1) * zig;
          const want = b.st === 'toAnt' ? ty : d < 30 ? gy(b.tx, b.tz) + b.ty : gY + 22 + 18 * Math.sin(uTime.value * 1.7 * b.sp + b.ph) - (b.gl ? 4 : 0);
          b.y = lerp(b.y, want + Math.sin(uTime.value * 5.3 + b.ph) * 3.5, Math.min(1, dt * 3)); faceTo(b, dx, dz, Math.min(1, dt * 7)); b.pitch = Math.sin(uTime.value * 5.3 + b.ph) * .18; b.roll = Math.sin(uTime.value * 2.3 + b.ph) * .25;
          if (b.st === 'fly' && b.tm < 0) { const mate = K2.a.find(c => c !== b && c.st === 'fly' && Math.hypot(c.x - b.x, c.z - b.z) < 35); if (mate) { b.st = mate.st = 'pair'; b.tm = mate.tm = R(1.4, 2.1); } }
          if (b.st === 'toAnt' && b.lt > 2.9 && Math.hypot(knobPos().x - b.x, knobPos().z - b.z) < 8) { b.st = 'ant'; }
          else if (b.st === 'fly' && d < 4) { b.st = 'perch'; b.tm = R(3, 8); b.y = gy(b.x, b.z) + b.ty; }
          if (b.st === 'toAnt' && pl.v > 5) { b.st = 'fly'; const f = flower(K2, b.x, b.z, 150, 300); if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; } antennaBy = null; } } }
      else if (b.st === 'ant') { const kn = knobPos(); b.s = lerp(b.s, 1, Math.min(1, dt * 4)); b.x = kn.x; b.z = kn.z; b.y = kn.y + 1.4; b.pitch = 0; b.roll = 0;
        if (pl.v > 5) { antennaBy = null; if (pl.v < 25) { const f = flower(K2, b.x, b.z, 120, 240); b.st = 'fly'; if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; } } else { b.st = 'flee'; b.tm = 1.4; b.tx = WIND[0]; b.tz = WIND[1]; b.ty = b.y + 50; } } }
      else if (b.st === 'flee') { b.s = 0; const sp = 60 * b.sp, fl = Math.hypot(b.tx, b.tz) || 1, zig = Math.sin(uTime.value * 11 + b.ph) * 24 * dt;
        b.x += b.tx * sp * dt - b.tz / fl * zig; b.z += b.tz * sp * dt + b.tx / fl * zig; b.y = lerp(b.y, b.ty, Math.min(1, dt * 2)) + Math.sin(uTime.value * 9) * .8;
        faceTo(b, b.tx, b.tz, Math.min(1, dt * 8)); b.roll = lerp(b.roll, Math.cos(uTime.value * 11 + b.ph) * .35, Math.min(1, dt * 10));
        if (b.tm < 0) { const a = Math.atan2(b.z - pl.z, b.x - pl.x), f = flower(K2, b.x + Math.cos(a) * 250, b.z + Math.sin(a) * 250, 0, 160); if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; b.st = 'fly'; } else { b.tm = .5; } } }
      if (CH && (b.st === 'flee' || b.st === 'pair' || (b.st === 'fly' && !CH.hit(b.tx, b.tz, 4)))) [b.x, b.z] = CH.out(b.x, b.z, 4);   /* rodea troncos, rocas y la nave */
      if (!free(b.x, b.z) && b.st !== 'flee' && b.st !== 'ant' && b.st !== 'toAnt') { b.st = 'off'; }
      put(K2, b); }
    flush(K2); }
  /* curiosa: con el alien quieto más de 4 s, una (de una especie al azar) viene a posarse en su antena */
    if (on > .8 && pl.still > 4 && !antennaBy && Math.random() < dt * .08) { const K2 = pick(BUT), b = K2.a.find(c => c.st === 'perch' && Math.hypot(c.x - pl.x, c.z - pl.z) < 400); if (b) { b.st = 'toAnt'; b.lt = 0; b.oa = Math.atan2(b.x - pl.x, b.z - pl.z); antennaBy = b; } }
  }

  /* ================= COCUYOS =================
     de 18:30 a 5:30 (aparecen poco a poco) · flotan despacio (6–14 u/s) por lo húmedo con sus dos faroles verdes
     si el alien pasa corriendo cerca (66 u) apagan los faroles 0,6 s y suben 20–40 u · si se queda quieto, 2–3 vienen a darle vueltas */
  const COC = kind('cocuyo', LOW ? 12 : 24, ...ESPECIES.cocuyo);
  const cgN = COC ? COC.n : 0, cgPos = new Float32Array(cgN * 3), cgCol = new Float32Array(cgN * 3), cgGeo = new THREE.BufferGeometry();
  cgGeo.setAttribute('position', new THREE.BufferAttribute(cgPos, 3)); cgGeo.setAttribute('color', new THREE.BufferAttribute(cgCol, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const cgMat = new THREE.PointsMaterial({ map: dot, size: 34, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const cg = new THREE.Points(cgGeo, cgMat); cg.frustumCulled = false; G.add(cg);
  const humid = (x, y) => moist(x, y) > .45 || F.humedas.some(([hx, hy, hr]) => Math.hypot(x - hx, y - hy) < hr);
  function cocuyos(dt, on) { if (!COC) return; let orbiting = COC.a.filter(c => c.st === 'orbit').length;
    for (const b of COC.a) {
      if (b.st === 'off') { if (on < .05) { b.vis = 0; put(COC, b); cgCol.fill(0, b.i * 3, b.i * 3 + 3); continue; } const p = near(pl.x, pl.z, humid, 100, 1100); if (!p) continue; b.hx = p[0]; b.hz = p[1]; b.x = p[0]; b.z = p[1]; b.y = gy(b.x, b.z) + R(15, 60); b.st = 'drift'; b.vis = 0; }
      if (Math.hypot(b.x - pl.x, b.z - pl.z) > 1500) { b.st = 'off'; continue; }
      b.vis = lerp(b.vis, on, Math.min(1, dt * .25)); b.tm -= dt;
      if (b.st !== 'dim' && fear(b.x, b.z, 66, 0) > 0 && pl.v > 55) { b.st = 'dim'; b.tm = .6; b.ty = b.y + R(20, 40); }
      if (b.st === 'drift') { b.s = lerp(b.s, 0, Math.min(1, dt * 3)); const tt = uTime.value * .45 * b.sp + b.ph, nx = b.hx + Math.sin(tt * .9) * 90 + Math.sin(tt * 2.3) * 25, nz = b.hz + Math.cos(tt * .7) * 90 + Math.sin(tt * 1.9 + 1) * 25;
        faceTo(b, nx - b.x, nz - b.z, Math.min(1, dt * 5)); b.x = lerp(b.x, nx, Math.min(1, dt * 2.2)); b.z = lerp(b.z, nz, Math.min(1, dt * 2.2)); b.y = lerp(b.y, gy(b.x, b.z) + 18 + 30 * (.5 + .5 * Math.sin(tt * .8)), Math.min(1, dt));
        if (b.tm < -16 && Math.random() < dt * .15) { b.st = 'rest'; b.tm = R(2.5, 4.2); }   /* posado breve en la hierba */
        else if (pl.still > 4 && orbiting < 3 && Math.hypot(b.x - pl.x, b.z - pl.z) < 400 && Math.random() < dt * .3) { b.st = 'orbit'; b.rr = R(40, 70); b.ry = R(20, 50); orbiting++; } }
      else if (b.st === 'rest') { b.s = lerp(b.s, .92, Math.min(1, dt * 3)); b.pitch = lerp(b.pitch, 0, Math.min(1, dt * 6)); b.y = lerp(b.y, gy(b.x, b.z) + 7, Math.min(1, dt * 2)); if (b.tm < 0) { b.st = 'drift'; b.tm = R(4, 10); } }
      else if (b.st === 'dim') { b.s = lerp(b.s, 1, Math.min(1, dt * 10)); b.y = lerp(b.y, b.ty, Math.min(1, dt * 2)); if (b.tm < 0) { b.st = 'drift'; b.hx = b.x; b.hz = b.z; } }
      else if (b.st === 'orbit') { b.s = lerp(b.s, 0, Math.min(1, dt * 3)); const a = uTime.value * .7 * b.sp + b.ph, nx = pl.x + Math.cos(a) * b.rr, nz = pl.z + Math.sin(a) * b.rr;
        { const ex = (nx - b.x) * Math.min(1, dt * 1.5), ez = (nz - b.z) * Math.min(1, dt * 1.5), el = Math.hypot(ex, ez), cap = 150 * dt; const kc = el > cap ? cap / el : 1; b.x += ex * kc; b.z += ez * kc; }   /* llega flotando (tope 5 m/s), no cruzando el valle de golpe */ b.y = lerp(b.y, pl.y + b.ry + Math.sin(a * 2) * 8, Math.min(1, dt * 1.5)); faceTo(b, -Math.sin(a), Math.cos(a), Math.min(1, dt * 6));
        if (pl.v > 5) { b.st = 'drift'; b.hx = b.x; b.hz = b.z; } }
      if (on < .02) b.st = 'off';
      if (CH) [b.x, b.z] = CH.out(b.x, b.z, 3.5);   /* rodean troncos también al orbitar */
      /* parpadeo orgánico de faroles + destello de saludo si hay otro cocuyo cerca */
      const mate = COC.a.some(c => c !== b && c.st !== 'off' && Math.hypot(c.x - b.x, c.z - b.z) < 55);
      const pulse = (.68 + .32 * Math.sin(uTime.value * 1.9 * b.sp + b.ph)) * (mate ? 1.25 : 1);
      put(COC, b); const gl = Math.min(1.2, (1 - b.s) * b.vis * NIGHT.value * pulse); cgPos[b.i * 3] = b.x; cgPos[b.i * 3 + 1] = b.y + 1; cgPos[b.i * 3 + 2] = b.z; cgCol[b.i * 3] = .72 * gl; cgCol[b.i * 3 + 1] = gl; cgCol[b.i * 3 + 2] = .35 * gl; }
    flush(COC); cgGeo.attributes.position.needsUpdate = true; cgGeo.attributes.color.needsUpdate = true; cgMat.size = 30 + 4 * Math.sin(uTime.value * 2.1); }

  /* ================= LIBÉLULAS =================
     de 10:00 a 18:00 sobre el agua (río, charca de la dolina, arroyo) · patrulla: carrera recta 55–85 u/s durante 0,8–1,5 s
     y parada en seco suspendida 1,2–3 s · susto (120 u corriendo / 60 despacio): salto lateral seco de 60–110 u */
  const WATER = []; for (const Ln of F.agua.lineas) for (let i = 0; i < Ln.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6; WATER.push(V.W(lerp(Ln[i][0], Ln[i + 1][0], t), lerp(Ln[i][1], Ln[i + 1][1], t))); }
  for (const [x, y] of F.agua.charcas) WATER.push(V.W(x, y));
  const waterY = (X, Z) => Math.max(WL * U, gy(X, Z));
  const LIB = kind('libelula', LOW ? 3 : 6, ...ESPECIES.libelula);
  function dragonflies(dt, on) { if (!LIB) return; for (const b of LIB.a) {
      if (b.st === 'off') { if (on < .05) { b.vis = 0; put(LIB, b); continue; } const c = WATER.filter(w => Math.hypot(w[0] - pl.x, w[1] - pl.z) < 1300); if (!c.length) { b.vis = 0; put(LIB, b); continue; } const w = pick(c); b.x = w[0] + R(-40, 40); b.z = w[1] + R(-40, 40); b.fh = R(22, 38); b.y = waterY(b.x, b.z) + b.fh; b.st = 'hover'; b.tm = R(1.2, 3); }
      if (Math.hypot(b.x - pl.x, b.z - pl.z) > 1500 || on < .02) { b.st = 'off'; continue; }
      b.vis = lerp(b.vis, on, Math.min(1, dt * .5)); b.tm -= dt; b.s = 0;
      if (b.st !== 'jump' && fear(b.x, b.z, 120, 60) > 0) { let a = Math.atan2(b.z - pl.z, b.x - pl.x) + (Math.random() < .5 ? 1.57 : -1.57); const d = R(60, 110);
        const ok = an => { const tx = b.x + Math.cos(an) * d, tz = b.z + Math.sin(an) * d, [mx, my] = Mm(tx, tz); return inRect(mx, my) && !V.marabu?.(mx, my) && (!CH || CH.linea(b.x, b.z, tx, tz, 4)); };
        if (!ok(a)) a += Math.PI; b.tx = b.x + Math.cos(a) * d; b.tz = b.z + Math.sin(a) * d; b.jSide = Math.sin(a - b.yaw) >= 0 ? 1 : -1; b.st = 'jump'; b.tm = .35; }
      if (b.st === 'hover') { b.y = lerp(b.y, waterY(b.x, b.z) + b.fh + Math.sin(uTime.value * 3.2 + b.ph) * 2.5, Math.min(1, dt * 5)); b.brake = Math.max(0, (b.brake || 0) - dt);
        b.pitch = lerp(b.pitch, b.brake > 0 ? -.16 : 0, Math.min(1, dt * 12)); b.roll = lerp(b.roll, 0, Math.min(1, dt * 10));
        /* giros rápidos de escaneo en hover (suavizados, no 1 frame) + persecución territorial breve */
        b.scT = (b.scT ?? R(.6, 1.1)) - dt; if (b.scT < 0) { b.scT = R(.7, 1.3); b.tyaw = b.yaw + (Math.random() < .5 ? 1 : -1) * R(.55, 1.05); }
        if (b.tyaw !== undefined) b.yaw = angLerp(b.yaw, b.tyaw, Math.min(1, dt * 22));
        const rival = LIB.a.find(c => c !== b && c.st === 'hover' && Math.hypot(c.x - b.x, c.z - b.z) < 55);
        if (rival) { b.tx = rival.x + R(-20, 20); b.tz = rival.z + R(-20, 20); b.st = 'dash'; b.tm = .65; b.tyaw = Math.atan2(b.tx - b.x, b.tz - b.z) + Math.PI; }
        else if (b.tm < 0) { const c = WATER.filter(w => { const d = Math.hypot(w[0] - b.x, w[1] - b.z); return d > 60 && d < 260 && (!CH || CH.linea(b.x, b.z, w[0], w[1], 6)); }); const w = c.length ? pick(c) : [b.x + R(-80, 80), b.z + R(-80, 80)]; b.tx = w[0] + R(-30, 30); b.tz = w[1] + R(-30, 30); b.st = 'dash'; b.tm = R(.8, 1.5); b.tyaw = Math.atan2(b.tx - b.x, b.tz - b.z) + Math.PI; } }
      else { const k = Math.min(1, dt / Math.max(b.tm, .05)); b.x = lerp(b.x, b.tx, k); b.z = lerp(b.z, b.tz, k); b.y = lerp(b.y, waterY(b.x, b.z) + b.fh, Math.min(1, dt * 3));
        b.pitch = lerp(b.pitch, .2, Math.min(1, dt * 8)); b.roll = lerp(b.roll, b.st === 'jump' ? (b.jSide || 1) * .38 : 0, Math.min(1, dt * 16));
        if (b.st === 'dash' && b.tyaw !== undefined) b.yaw = angLerp(b.yaw, b.tyaw, Math.min(1, dt * 22));
        if (CH) [b.x, b.z] = CH.out(b.x, b.z, 4);
        if (b.tm < 0) { b.st = 'hover'; b.tm = R(1.2, 3); b.brake = .18; b.tyaw = b.yaw; } }
      put(LIB, b); } flush(LIB); }

  /* ================= CHIPOJOS (lagartijas) =================
     de 7:00 a 18:00 en los troncos que dice la ficha (palma real, yagruma, ceiba, tocones…)
     cuántos hay en cada zona lo dice el ecosistema (valle-eco.js); las crías son más pequeñas (×0,6)
     mañana (7–10:30): al sol, del lado del este y más arriba · mediodía (11:30–15): a la sombra, del lado del oeste y más abajo
     sin molestias: quieto, cabecea y abre la papada rosada, o cambia de sitio en el tronco
     con hambre: si ve un grillo a menos de 160 u del tronco, baja, corre por el suelo y lo caza (a veces el grillo salta a tiempo); luego vuelve a subir
     susto (120 u corriendo / 60 despacio): se queda tieso 0,3 s y corre al otro lado del tronco y más arriba; vuelve a asomar a los 10–20 s */
  const PERCH = []; for (const [key, [rad, h0, h1]] of Object.entries(F.troncos))
    for (const s of (SPOTS[key] || [])) PERCH.push({ X: s.X, Z: s.Z, r: rad * U * s.k, h0: h0 * U * s.k, h1: h1 * U * s.k, y0: s.Y, used: null, im: s.im, ii: s.i, cell: ECO ? ECO.cellAt(s.x, s.y) : null });
  /* el tronco de verdad: un rayo desde fuera hacia el eje a esa altura dice dónde está la corteza (vale para la palma abombada y las aletas de la ceiba) */
  const ray = new THREE.Raycaster(), tmpM = new THREE.Mesh(), rayD = new THREE.Vector3(); tmpM.matrixAutoUpdate = false;
  function bark(p, th, hh) { if (!p.im) return p.r; tmpM.geometry = p.im.corteza || p.im.geometry; p.im.getMatrixAt(p.ii, tmpM.matrixWorld); tmpM.material = p.im.material;
    const c = Math.cos(th), s = Math.sin(th); ray.set(vS.set(p.X + c * 400, p.y0 + hh, p.Z + s * 400), rayD.set(-c, 0, -s)); ray.far = 420;
    const h = ray.intersectObject(tmpM, false).find(q => Math.hypot(q.point.x - p.X, q.point.z - p.Z) < p.r * 3.5); return h ? Math.hypot(h.point.x - p.X, h.point.z - p.Z) : -1; }
  const LAG = kind('lagartija', LOW ? 6 : 12, ...ESPECIES.lagartija);
  const sunAz = () => (DAY.h < 12 ? 0 : Math.PI);   // el sol sale por el este (+X) y se pone por el oeste
  const _n = new THREE.Vector3(), _u0 = new THREE.Vector3(), _u = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _sc = new THREE.Vector3(), qB2 = new THREE.Quaternion();
  function lizPose(b) { const sc = Math.max(.0001, b.vis * (b.k || 1)), gk = b.gK || 0;
    const p = b.p; _n.set(Math.cos(b.th), 0, Math.sin(b.th)); const X = p.X + _n.x * (b.rr + 1.6), Z = p.Z + _n.z * (b.rr + 1.6), Y = p.y0 + b.hh;
    /* en el tronco: cabeza hacia donde se mueve, barriga contra la corteza; al lucirse separa la cabeza */
    _u0.set(Math.sin(b.tilt) * Math.cos(b.th + 1.57), Math.cos(b.tilt), Math.sin(b.tilt) * Math.sin(b.th + 1.57)); const la = (b.lift || 0) * .5;
    _u.copy(_u0).multiplyScalar(Math.cos(la)).addScaledVector(_n, Math.sin(la)); _z.copy(_u).negate(); _y.copy(_n).multiplyScalar(Math.cos(la)).addScaledVector(_u0, -Math.sin(la)); _x.crossVectors(_y, _z).normalize();
    mB.makeBasis(_x, _y, _z); qB.setFromRotationMatrix(mB); const bob = b.bob || 0; _p.set(X + _n.x * bob, Y, Z + _n.z * bob);
    if (gk > .005) {   /* transición suave tronco ↔ suelo (ESTUDIO-18 §4, 0 GC) */
      _z.set(-Math.cos(b.ga || 0), 0, -Math.sin(b.ga || 0)); _y.set(0, 1, 0); _x.crossVectors(_y, _z).normalize(); mB.makeBasis(_x, _y, _z); qB2.setFromRotationMatrix(mB);
      _p2.set(b.gx, gy(b.gx, b.gz) + 1.2 * (b.k || 1) + (b.st === 'eat' ? bob : 0), b.gz);
      qB.slerp(qB2, gk); _p.lerp(_p2, gk); }
    b.x = _p.x; b.y = _p.y; b.z = _p.z; mB.compose(_p, qB, _sc.setScalar(sc)); return mB; }
  /* elige un sitio del tronco donde haya corteza (si el rayo no da, prueba otro ángulo) */
  function spot(b, th, hh) { for (let k = 0; k < 6; k++) { const r = bark(b.p, th + k * .9, hh); if (r > 0) { b.tth = th + k * .9; b.thh = hh; b.trr = r; return true; } } return false; }
  const inCell = new Map(), wantLiz = c => c ? Math.round(c.L) : 1, foot = (b, k = 3) => [b.p.X + Math.cos(b.th) * (b.rr + k), b.p.Z + Math.sin(b.th) * (b.rr + k)];
  function dropPrey(b) { if (b.prey) { b.prey.hunted = null; b.prey = null; } }
  function lizards(dt, on) { if (!LAG) return; const h = DAY.h, morning = h > 6.8 && h < 10.5, noon = h > 11.5 && h < 15;
    inCell.clear(); for (const b of LAG.a) if (b.st !== 'off' && b.p && b.p.cell) inCell.set(b.p.cell, (inCell.get(b.p.cell) || 0) + 1);
    for (const b of LAG.a) {
      if (b.st === 'off') { if (on < .05) { b.vis = 0; put(LAG, b); continue; }
        const c = PERCH.filter(p => { if (p.used) return false; const d = Math.hypot(p.X - pl.x, p.Z - pl.z); return d < 1000 && d > 150 && (!p.cell || (inCell.get(p.cell) || 0) < wantLiz(p.cell)); });
        if (!c.length) { b.vis = 0; put(LAG, b); continue; }
        b.p = pick(c); if (!spot(b, R(0, TAU), R(b.p.h0, b.p.h1))) { b.vis = 0; put(LAG, b); continue; }
        const cl = b.p.cell; b.k = cl && Math.random() < cl.Ln / Math.max(.01, cl.L) ? .6 : R(.92, 1.08); b.hun = R(0, .8); b.ground = 0; b.prey = null;
        b.p.used = b; if (cl) inCell.set(cl, (inCell.get(cl) || 0) + 1); b.th = b.tth; b.hh = b.thh; b.rr = b.trr; b.tilt = R(-.3, .3); b.gK = 0; b.st = 'idle'; b.tm = R(1, 4); b.vis = 0; }
      const p = b.p; if (Math.hypot(p.X - pl.x, p.Z - pl.z) > 1500 || on < .02) { dropPrey(b); p.used = null; b.ground = 0; b.st = 'off'; continue; }
      /* si en la zona ya hay más de los que la cuenta dice (se murieron o se fueron), el que sobra se marcha cuando el alien no está cerca */
      if (p.cell && b.st === 'idle' && (inCell.get(p.cell) || 0) > wantLiz(p.cell) && Math.hypot(p.X - pl.x, p.Z - pl.z) > 450) { b.st = 'leave'; inCell.set(p.cell, inCell.get(p.cell) - 1); }
      b.vis = lerp(b.vis, b.st === 'leave' ? 0 : on, Math.min(1, dt * 1.2)); if (b.st === 'leave') { if (b.vis < .02) { p.used = null; b.st = 'off'; } put(LAG, b, lizPose(b)); continue; }
      b.tm -= dt; b.hun = (b.hun || 0) + dt / (b.k < .8 ? 30 : 50);   /* las crías comen más a menudo */
      const dA = Math.atan2(pl.z - p.Z, pl.x - p.X);
      if (b.ground) { if (b.st !== 'back' && fear(b.gx, b.gz, 120, 60) > 0) { dropPrey(b); b.st = 'back'; b.fast = 1; } }
      else if ((b.st === 'idle' || b.st === 'move' || b.st === 'show' || b.st === 'up' || b.st === 'down') && fear(p.X, p.Z, 120, 60) > 0) { dropPrey(b); b.st = 'freeze'; b.tm = .3; b.e = 0; b.lift = 0; b.bob = 0; }
      if (b.st === 'idle') { b.s = lerp(b.s, 0, Math.min(1, dt * 8)); b.bob = 0; b.e = lerp(b.e, 0, Math.min(1, dt * 6)); b.lift = lerp(b.lift || 0, 0, Math.min(1, dt * 6));
        /* ¿hay un grillo a tiro? (con hambre, de pleno día, y con el alien lejos) */
        if (b.hun > 1 && on > .8 && GRI && Math.random() < dt * 2) { const q = GRI.a.find(c => c.st === 'sit' && c.vis > .6 && !c.hunted && Math.hypot(c.x - p.X, c.z - p.Z) < 160 && Math.hypot(c.x - pl.x, c.z - pl.z) > 70);
          if (q && CH.linea(p.X, p.Z, q.x, q.z, 2, (p.r || 14) + 8) && spot(b, Math.atan2(q.z - p.Z, q.x - p.X), 9 * b.k)) {   /* camino despejado hasta el grillo */ b.prey = q; q.hunted = b; q.warned = 0; b.st = 'down'; b.tm = 2.5; } }
        if (b.st === 'idle' && b.tm < 0) { const rival = LAG.a.find(c => c !== b && c.st === 'idle' && !c.ground && c.p && Math.hypot(c.p.X - p.X, c.p.Z - p.Z) < 220);
          if (rival) { b.st = rival.st = 'show'; b.tm = rival.tm = 1.6; }   /* duelo territorial de papada entre troncos */
          else if (Math.random() < .45) { b.st = 'show'; b.tm = 1.6; }
          else { b.st = 'move'; b.tm = R(.3, .7); const want = morning ? sunAz() : noon ? sunAz() + Math.PI : b.th + R(-1.2, 1.2); spot(b, want + R(-.6, .6), Math.max(p.h0, Math.min(p.h1, (morning ? lerp(p.h0, p.h1, .75) : noon ? lerp(p.h0, p.h1, .25) : b.hh) + R(-15, 15)))); b.ttilt = R(-.35, .35); } } }
      else if (b.st === 'show') { const k = 1 - b.tm / 1.6; b.lift = Math.sin(Math.min(1, k * 1.15) * Math.PI); b.e = Math.sin(Math.min(1, k * 1.4) * Math.PI); b.bob = Math.max(0, Math.sin(k * Math.PI * 6)) * 3; if (b.tm < 0) { b.st = 'idle'; b.tm = R(3, 9); b.e = 0; b.bob = 0; b.lift = 0; } }
      else if (b.st === 'move' || b.st === 'run' || b.st === 'up' || b.st === 'down') { b.s = 1; const k = Math.min(1, dt * (b.st === 'run' ? 9 : b.st === 'down' ? 4 : 5));
        const dth = (b.tth - b.th) * (b.rr || 14), dhh = b.thh - b.hh; if (dth * dth + dhh * dhh > 1) b.ttilt = Math.atan2(dth, dhh);
        b.th += (b.tth - b.th) * k; b.hh += (b.thh - b.hh) * k; b.rr += (b.trr - b.rr) * k; b.tilt = angLerp(b.tilt, b.ttilt || 0, Math.min(1, dt * 10));
        if (b.st === 'down' && (Math.abs(b.hh - b.thh) < 2 || b.tm < 0)) { if (!b.prey) { b.st = 'up'; b.tm = 1; spot(b, b.th, R(p.h0, p.h1)); } else { [b.gx, b.gz] = foot(b); b.ga = b.th; b.ground = 1; b.st = 'dash'; b.tm = 2.2; } }
        else if (b.tm < 0 && b.st !== 'down') { b.st = b.st === 'run' ? 'hide' : 'idle'; b.tm = b.st === 'hide' ? R(10, 20) : R(2, 6); if (b.st === 'idle') b.ttilt = R(-.3, .3); } }
      else if (b.st === 'dash') { b.s = 1; const q = b.prey;
        if (!q || q.st === 'off' || q.st === 'gone') { dropPrey(b); b.st = 'back'; }
        else { const dx = q.x - b.gx, dz = q.z - b.gz, d = Math.hypot(dx, dz) || 1; b.ga = angLerp(b.ga, Math.atan2(dz, dx), Math.min(1, dt * 12));
          if (d < 25 && !q.warned) { q.warned = 1; if (Math.random() < .3) hopFrom(q, b.gx, b.gz); }   /* el grillo lo ve venir… o no */
          if (d < 4 && q.st === 'sit') { q.st = 'off'; q.vis = 0; put(GRI, q); q.hunted = null; b.prey = null; if (ECO) ECO.take(ECO.cellAt(...Mm(q.x, q.z)), 'C'); b.hun = 0; b.st = 'eat'; b.tm = .9; b.eaten = (b.eaten || 0) + 1; EATEN.n++; }
          else { const st = Math.min(85 * dt, d); b.gx += dx / d * st; b.gz += dz / d * st; if (CH) [b.gx, b.gz] = CH.out(b.gx, b.gz, 3); if (b.tm < 0) { dropPrey(b); b.st = 'back'; } } } }
      else if (b.st === 'eat') { b.s = 0; b.bob = Math.abs(Math.sin(b.tm * 18)) * 1.4; if (b.tm < 0) { b.bob = 0; b.st = 'back'; } }
      else if (b.st === 'back') { b.s = 1; const [fx, fz] = foot(b), dx = fx - b.gx, dz = fz - b.gz, d = Math.hypot(dx, dz) || 1; b.ga = angLerp(b.ga, Math.atan2(dz, dx), Math.min(1, dt * 12)); const st = Math.min((b.fast ? 120 : 60) * dt, d); b.gx += dx / d * st; b.gz += dz / d * st; if (CH) [b.gx, b.gz] = CH.out(b.gx, b.gz, 3);
        if (d < 3) { b.ground = 0; b.hh = 9 * b.k; spot(b, b.th, b.fast ? p.h1 : R(p.h0, p.h1)); b.st = b.fast ? 'run' : 'up'; b.tm = b.fast ? .6 : 1.2; b.fast = 0; } }
      else if (b.st === 'freeze') { b.s = 0; if (b.tm < 0) { b.st = 'run'; b.tm = .5; spot(b, dA + Math.PI, Math.min(p.h1, b.hh + R(15, 30))); b.ttilt = 0; spread(LAG, b, 200, c => { if (c.st === 'idle' || c.st === 'show') { c.st = 'freeze'; c.tm = .2; } }); } }
      else if (b.st === 'hide') { b.s = 0; if (b.tm < 0 && fear(p.X, p.Z, 150, 80) === 0) { b.st = 'peek'; b.tm = 1.2; spot(b, dA + Math.PI + (Math.random() < .5 ? .55 : -.55), b.hh); } else if (b.tm < 0) b.tm = 2; }
      else if (b.st === 'peek') { b.s = Math.abs(b.tth - b.th) > .05 ? .45 : 0; b.th += (b.tth - b.th) * Math.min(1, dt * 4); b.rr += (b.trr - b.rr) * Math.min(1, dt * 4); if (b.tm < 0) { b.st = 'idle'; b.tm = R(1.5, 4); } }
      b.gK = lerp(b.gK || 0, b.ground ? 1 : 0, Math.min(1, dt * 10));
      put(LAG, b, lizPose(b)); }
    flush(LAG); }
  const EATEN = { n: 0 };

  /* ================= GRILLOS =================
     en la hierba alrededor del alien; cuántos se dejan ver lo dice el ecosistema (uno visible por cada ~8 de la cuenta de las zonas de alrededor)
     las ninfas (recién nacidas) son más pequeñas · si el alien pasa a menos de 45 u saltan 20–36 u (y los vecinos también)
     de noche cantan (chirrido de 3 pulsos a ~4,6 kHz); se callan si el alien está a menos de 90 u y tardan 3–6 s en volver a cantar */
  const GRI = kind('grillo', LOW ? 10 : 20, ...ESPECIES.grillo);
  const grassy = ECO ? ECO.grassy : (x, y) => !V.blockedM(x, y) && V.trailD(x, y) > 1.2 && riverD(x, y).d > riverW(riverD(x, y).x) + 1.5 && !MOG.some(m => mogQ(m, x, y) < 1.05);
  function hopFrom(c, fx, fz) { if (c.st !== 'sit') return; const a0 = Math.atan2(c.z - fz, c.x - fx), L = R(20, 36) * (c.k || 1); let a = null;
    for (const da of [R(-.5, .5), .9, -.9, 1.6, -1.6]) { const t = a0 + da, X = c.x + Math.cos(t) * L, Z = c.z + Math.sin(t) * L; if (free(X, Z) && V.waterDepth(...Mm(X, Z)) < .05 && CH.linea(c.x, c.z, X, Z, 2)) { a = t; break; } }
    if (a === null) return;   /* sin salida libre ni agua: se queda quieto */
    c.sx = c.x; c.sz = c.z; c.tx = c.x + Math.cos(a) * L; c.tz = c.z + Math.sin(a) * L; c.st = 'prep'; c.tm = .12; c.hp = R(12, 20) * (c.k || 1); }
  let wantG = GRI ? GRI.n : 0, wantT = 0;
  function crickets(dt) { if (!GRI) return; const night = NIGHT.value;
    if (ECO && (wantT -= dt) < 0) { wantT = 1; let sum = 0; const [mx, my] = Mm(pl.x, pl.z), r = 420 / U; for (const c of ECO.cells) if (Math.hypot(c.x - mx, c.y - my) < r) sum += c.C; wantG = Math.min(GRI.n, Math.round(sum / 8)); }
    let active = 0; for (const b of GRI.a) if (b.st !== 'off') active++;
    for (const b of GRI.a) {
      if (b.st !== 'off' && !b.hunted && Math.hypot(b.x - pl.x, b.z - pl.z) > 480) { b.st = 'off'; active--; }
      if (b.st === 'off') { if (active >= wantG) { b.vis = 0; put(GRI, b); continue; }
        const p = near(pl.x, pl.z, (x, y) => grassy(x, y) && (!ECO || Math.random() < ((ECO.cellAt(x, y) || {}).C || 0) / 40), 150, 420); if (!p) { b.vis = 0; put(GRI, b); continue; }
        const cl = ECO && ECO.cellAt(...Mm(p[0], p[1])); b.k = cl && Math.random() < cl.Cn / Math.max(.01, cl.C) ? .55 : R(.9, 1.1);
        b.x = p[0]; b.z = p[1]; b.y = gy(b.x, b.z) + 2; b.st = 'sit'; b.vis = 0; b.quiet = 0; b.next = R(0, 2); b.hunted = null; b.warned = 0; b.yaw = R(0, TAU); active++; }
      const d = Math.hypot(b.x - pl.x, b.z - pl.z);
      /* si sobran (la cuenta ha bajado), los que están lejos del alien se van metiendo en la hierba */
      if (b.st === 'sit' && active > wantG && d > 300 && !b.hunted) { b.st = 'gone'; active--; }
      b.vis = lerp(b.vis, b.st === 'gone' ? 0 : 1, Math.min(1, dt * 2)); if (b.st === 'gone') { if (b.vis < .02) b.st = 'off'; put(GRI, b); continue; }
      b.tm -= dt;
      if (b.st === 'sit') { b.pitch = lerp(b.pitch, 0, Math.min(1, dt * 14)); b.chirpT = Math.max(0, (b.chirpT || 0) - dt); b.roll = b.chirpT > 0 ? Math.sin(uTime.value * 85) * .09 : lerp(b.roll, 0, Math.min(1, dt * 12));
        if (d < (pl.v > 4 ? 45 : 22)) { hopFrom(b, pl.x, pl.z); spread(GRI, b, 70, c => hopFrom(c, pl.x, pl.z)); }
        else if (!b.hunted && (b.wlk = (b.wlk ?? R(6, 14)) - dt) < 0) { b.wlk = R(8, 16); const a = b.yaw + R(-1.2, 1.2), nx = b.x + Math.sin(a) * 5, nz = b.z + Math.cos(a) * 5; if (free(nx, nz) && V.waterDepth(...Mm(nx, nz)) < .05) { b.sx = b.x; b.sz = b.z; b.tx = nx; b.tz = nz; b.st = 'step'; b.tm = .22; } } }
      if (b.st === 'step') { const k = 1 - Math.max(0, b.tm) / .22; b.x = lerp(b.sx, b.tx, k); b.z = lerp(b.sz, b.tz, k); b.y = gy(b.x, b.z) + 2 + Math.sin(k * Math.PI) * 2.2; faceTo(b, b.tx - b.sx, b.tz - b.sz, Math.min(1, dt * 16)); if (b.tm < 0) { b.st = 'sit'; b.y = gy(b.x, b.z) + 2; } }
      if (b.st === 'prep') { b.y = lerp(b.y, gy(b.x, b.z) + 1.2, Math.min(1, dt * 24)); b.pitch = lerp(b.pitch, .35, Math.min(1, dt * 24)); faceTo(b, b.tx - b.x, b.tz - b.z, Math.min(1, dt * 20)); if (b.tm < 0) { b.st = 'hop'; b.tm = .4; } }   /* anticipación Kirby antes de despegar */
      if (b.st === 'hop') { const k = 1 - Math.max(0, b.tm) / .4; b.x = lerp(b.sx, b.tx, k); b.z = lerp(b.sz, b.tz, k); b.y = gy(b.x, b.z) + 2 + Math.sin(k * Math.PI) * b.hp; b.pitch = .4 - .8 * k;   /* despega con el morro arriba y cae con él abajo (estaba al revés) */
        if (b.tm < 0) { b.st = 'sit'; b.y = gy(b.x, b.z) + 2; if (!grassy(...Mm(b.x, b.z)) && !b.hunted) b.st = 'gone'; } }
      if (d < 90) { if (b.quiet <= 0) spread(GRI, b, 140, c => { c.quiet = Math.max(c.quiet || 0, R(2.5, 5)); }); b.quiet = R(3, 6); } else b.quiet -= dt;
      if (night > .5 && b.st === 'sit' && b.quiet <= 0 && (b.next -= dt) < 0) { b.next = R(.9, 1.6); b.chirpT = .22; chirp(b, d); }
      put(GRI, b); }
    flush(GRI); }
  /* el canto: tres pulsitos muy agudos, más bajos cuanto más lejos, a la izquierda o a la derecha según dónde esté */
  let voices = 0, lastChirp = 0; function chirp(b, d) { const S = g.SND && g.SND(); if (!S || !S.ctx || S.ctx.state !== 'running' || !S.on || d > 700 || voices >= 4 || S.ctx.currentTime - lastChirp < .12) return; voices++; lastChirp = S.ctx.currentTime;
    const c = S.ctx, t0 = c.currentTime + R(0, .05), vol = .028 / (1 + d / 160), f = 4400 + (b.i % 5) * 90, pan = c.createStereoPanner ? c.createStereoPanner() : null, gn = c.createGain();
    gn.gain.value = 0; if (pan) { const cm = window.__vistaCam || window.__fondoCam || (window.__game && window.__game.camera), e = cm && cm.matrixWorld.elements, rx = e ? e[0] : 1, rz = e ? e[2] : 0, rl = Math.hypot(rx, rz) || 1;   /* (ESTUDIO-16) el lado de la PANTALLA (gira con la cámara y en 1ª persona con la cabeza), no un eje fijo */
      pan.pan.value = Math.max(-1, Math.min(1, ((b.x - pl.x) * rx + (b.z - pl.z) * rz) / rl / 350)); gn.connect(pan); pan.connect(S.master); } else gn.connect(S.master);
    const os = c.createOscillator(); os.type = 'sine'; os.frequency.value = f; os.connect(gn);
    for (let k = 0; k < 3; k++) { const t = t0 + k * .055; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + .006); gn.gain.linearRampToValueAtTime(0, t + .032); }
    os.start(t0); os.stop(t0 + .2); os.onended = () => { voices--; os.disconnect(); gn.disconnect(); if (pan) pan.disconnect(); }; }

  /* ================= BIBIJAGUAS =================
     dos filas entre el hormiguero y el cráter (donde está el metal caliente): van y vuelven a 8–12 u/s, separadas 12–22 u;
     si el alien pisa la fila, las de al lado lo rodean en un arco de 25 u y retoman el camino; de noche van a medio ritmo */
  const ANT = kind('bibijagua', LOW ? 14 : 26, ...ESPECIES.bibijagua);
  const AP = (F.hormigueros[0] ? F.hormigueros[0].camino : []).map(([x, y]) => V.W(x, y)), segL = []; let AL = 0; for (let i = 0; i < AP.length - 1; i++) { const l = Math.hypot(AP[i + 1][0] - AP[i][0], AP[i + 1][1] - AP[i][1]); segL.push(l); AL += l; }
  function along(s) { s = Math.max(0, Math.min(AL, s)); for (let i = 0; i < segL.length; i++) { if (s <= segL[i]) { const k = s / segL[i], x = lerp(AP[i][0], AP[i + 1][0], k), z = lerp(AP[i][1], AP[i + 1][1], k); return [x, z, AP[i + 1][0] - AP[i][0], AP[i + 1][1] - AP[i][1]]; } s -= segL[i]; } const n = AP.length - 1; return [AP[n][0], AP[n][1], AP[n][0] - AP[n - 1][0], AP[n][1] - AP[n - 1][1]]; }
  if (ANT) ANT.a.forEach((b, i) => { b.lane = i % 2; b.k = b.lane ? 1.14 : .92; b.off = (b.lane ? 1 : -1) * 3; b.s0 = AL ? ((i >> 1) * R(12, 22) * 2.2) % AL : 0; b.pos = b.s0; });
  function ants(dt) { if (!ANT || !AL) return; const mid = along(AL / 2), far = Math.hypot(mid[0] - pl.x, mid[1] - pl.z) > 1100, spd = NIGHT.value > .5 ? .5 : 1;
    for (const b of ANT.a) { if (far) { b.vis = 0; put(ANT, b); continue; }
      if ((b.pause = (b.pause || 0) - dt) <= 0) {
        const step = (b.lane ? -.88 : 1.08) * (9 + 2 * Math.sin(uTime.value * 3 + b.ph)) * spd * dt;
        b.pos += step;
        if (b.pos >= AL) { b.pos = AL; b.lane = 1; b.pause = R(1, 1.5); }   /* llega al cráter: pausa, gira suave y vuelve cargada a la torre (ESTUDIO-18 §2) */
        else if (b.pos <= 0) { b.pos = 0; b.lane = 0; b.pause = R(1, 1.5); }
        else if (Math.random() < dt * .25 && ANT.a.some(c => c !== b && c.lane !== b.lane && Math.hypot(c.x - b.x, c.z - b.z) < 5)) b.pause = .22; }   /* saludo de antenas */
      const [x, z, dx, dz] = along(b.pos), L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      b.vis = Math.min(1, b.pos / 14);   /* entran suavemente al agujero de la torre */
      b.k = lerp(b.k || 1, b.lane ? 1.14 : .92, Math.min(1, dt * 4));
      let off = (b.lane ? 1 : -1) * 3; const dd = Math.hypot(x - pl.x, z - pl.z); if (dd < 25) { const sd = (pl.x - x) * nx + (pl.z - z) * nz; off -= Math.sign(sd || 1) * (25 - dd) * 1.2; if (CH.hit(x + nx * off, z + nz * off, 2)) off = (b.lane ? 1 : -1) * 3; }   /* si al rodear se metería en una roca, sigue por su carril */
      b.off = lerp(b.off ?? off, off, Math.min(1, dt * 8));
      b.x = x + nx * b.off; b.z = z + nz * b.off; b.y = gy(b.x, b.z) + .6; faceTo(b, dx * (b.lane ? -1 : 1), dz * (b.lane ? -1 : 1), Math.min(1, dt * (b.pause > 0 ? 5.5 : 10))); b.pitch = lerp(b.pitch, b.lane ? -.07 : .03, Math.min(1, dt * 8)); b.roll = b.pause > 0 ? 0 : Math.sin(uTime.value * 16 + b.ph) * .12; put(ANT, b); }
    flush(ANT); }

  let lastH = DAY.h, saveT = 0;
  function tick(dt) { dt = Math.min(dt, .1); sense(dt); const h = DAY.h; later(dt);
    if (ECO) { const dh = ((h - lastH) % 24 + 24) % 24; lastH = h; if (dh > 0 && dh < 12) ECO.step(dh, (h - dh + 24) % 24); if ((saveT += dt) > 20) { saveT = 0; ECO.save(); } }
    butterflies(dt, act(h, 7, 17.5)); cocuyos(dt, act(h, 18.5, 5.5)); dragonflies(dt, act(h, 10, 18)); lizards(dt, act(h, 7, 18)); crickets(dt); ants(dt); }
  /* ---------- panel del ecosistema (botón 🌿 junto al reloj): cuentas, gráfica de los últimos días y adelantar el tiempo ---------- */
  function panel(ui) { if (!ECO) return; const bt = document.createElement('button'); bt.textContent = '🌿'; bt.title = 'Ecosistema'; bt.dataset.a = 'eco'; ui.appendChild(bt);
    const pn = document.createElement('div'); pn.id = 'veco'; const isLab = document.body.classList.contains('lab');
    pn.style.cssText = `position:absolute;left:${isLab ? '12px;bottom:140px' : '1em;top:4.1em'};z-index:40;background:rgba(24,30,24,.86);color:#fff7ea;border:1.5px solid rgba(255,247,234,.22);border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.28);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:8px 10px;font:600 12px/1.45 Fredoka,system-ui,sans-serif;display:none;width:260px`;
    const B = 'style="background:rgba(255,255,255,.14);color:#eef5e0;border:0;border-radius:8px;min-height:36px;padding:6px 10px;font:inherit;cursor:pointer"';
    pn.innerHTML = `<div data-t></div><canvas width="520" height="150" style="width:260px;height:75px;display:block;margin:6px 0;background:rgba(0,0,0,.18);border-radius:6px"></canvas>
      <div style="font-size:11px;opacity:.85;margin-bottom:5px"><span style="color:#e6c35a">━ grillos</span> · <span style="color:#5fc4e8">━ chipojos</span> · <span style="color:#8fd16a">━ hierba</span></div>
      <div style="display:flex;gap:6px"><button data-b="d" ${B}>⏩ 1 día</button><button data-b="s" ${B}>⏩ 10 días</button><button data-b="r" ${B}>↺ empezar</button></div>`;
    (document.getElementById('game') || document.body).appendChild(pn);
    bt.addEventListener('click', e => { e.stopPropagation(); pn.style.display = pn.style.display === 'none' ? 'block' : 'none'; draw(); });
    pn.addEventListener('click', e => { const k = e.target.dataset.b; if (!k) return; if (k === 'd') ECO.step(24, DAY.h); if (k === 's') ECO.step(240, DAY.h); if (k === 'r') ECO.reset(); ECO.save(); draw(); });
    function draw() { if (pn.style.display === 'none') return; const t = ECO.tot();
      pn.querySelector('[data-t]').innerHTML = `🦗 grillos <b>${Math.round(t.C)}</b> <span style="opacity:.75">(${Math.round(t.Cn)} ninfas · ${Math.round(t.Ce)} huevos)</span><br>🦎 chipojos <b>${Math.round(t.L)}</b> <span style="opacity:.75">(${Math.round(t.Ln)} crías · ${t.Le.toFixed(1)} huevos)</span><br>🌱 hierba ${Math.round(t.G * 100)} % · día ${Math.floor(ECO.clock / 24) + 1} · cazados a la vista: ${EATEN.n}`;
      const cv = pn.querySelector('canvas'), q = cv.getContext('2d'), H = ECO.hist; q.clearRect(0, 0, 520, 150); if (H.length < 2) return;
      const line = (i, col, mx) => { q.strokeStyle = col; q.lineWidth = 3; q.beginPath(); H.forEach((r, k) => { const x = k / (H.length - 1) * 520, y = 146 - r[i] / mx * 140; k ? q.lineTo(x, y) : q.moveTo(x, y); }); q.stroke(); };
      line(3, '#8fd16a', 1); line(1, '#e6c35a', Math.max(1, ...H.map(r => r[1]))); line(2, '#5fc4e8', Math.max(1, ...H.map(r => r[2]))); }
    setInterval(draw, 1000); }

  /* al cargar una partida la hora salta: que el ecosistema no lo cuente como horas vividas */
  const syncHour = () => { lastH = DAY.h; };
  /* lo que el alien puede mirar con curiosidad (ESTUDIO-6 §5.2): bichos visibles cerca, con su peso (lo que se mueve llama más) */
  function curiosos(x, z, r) { const out = [], add = (K2, w, ok) => { if (!K2) return; for (const b of K2.a) { if (b.st === 'off' || (b.vis !== undefined && b.vis < .3) || (ok && !ok(b))) continue;
        const d = Math.hypot(b.x - x, b.z - z); if (d < 25 || d > r) continue; out.push({ w: w * (1.2 - d / r), t: { get x() { return b.x; }, get y() { return b.z; }, get h() { return b.y; } } }); } };
    for (const K2 of BUT) add(K2, 2.4, b => b.st !== 'ant');
    add(COC, 2.2); add(LIB, 2.6); add(LAG, 2, b => b.st === 'dash' || b.st === 'run' || b.st === 'eat' || Math.random() < .3); add(GRI, 1.6, b => b.st !== 'gone' && (b.st === 'hop' || Math.random() < .25)); add(ANT, 1.5, b => b.vis > .5);
    return out; }
  return { tick, atrae, pl, BUT, COC, LIB, LAG, GRI, ANT, PERCH, ECO, panel, EATEN, syncHour, curiosos };
}
