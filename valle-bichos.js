// ============================================================
//  EL VALLE · VIDA PEQUEÑA CON CABEZA (?lab&valle)
//  Cada bicho tiene horario (entra y sale despacio con la luz), sitio donde vive, cosas que hace
//  cuando nadie lo molesta y una forma de asustarse que depende de cómo se acerca el alien:
//  andando despacio casi nadie huye; corriendo, salen todos (y los vecinos les siguen un instante después).
//  Cifras: fondo-ia/ESTUDIO-4-VIDA-PEQUENA.md (estudio de Antigravity) · modelos: fondo-ia/blender-valle/valle_modelos.py
//   mariposas (3 especies) · cocuyos · libélulas · chipojos (lagartijas) · grillos (cantan de noche) · bibijaguas
// ============================================================
export function bichos(C) {
  const { THREE, g, V, G, MODS, NIGHT, DAY, uTime, GMt, LOW, U, R, pick, SPOTS } = C;
  const { hM, Mm } = V, { moist, riverD, riverW, inRect, MOG, mogQ, ARROYO, SINK, SPRING, RIVER, WL, ANTS, polyD } = V._;
  const P = g.P, TAU = Math.PI * 2, WIND = [.917, .4];
  const gy = (X, Z) => { const [x, y] = Mm(X, Z); return hM(x, y) * U; };
  const free = (X, Z) => { const [x, y] = Mm(X, Z); return inRect(x, y) && !V.blockedM(x, y); };
  const lerp = (a, b, t) => a + (b - a) * t, clamp01 = v => Math.max(0, Math.min(1, v));
  /* horario con entrada y salida suaves: 1 h de juego = 20 s, así que .9 h ≈ 18 s de transición */
  function act(h, a, b, f = .9) { const da = ((h - a) % 24 + 24) % 24, len = ((b - a) % 24 + 24) % 24; if (da >= len) return 0; return clamp01(Math.min(da, len - da) / f); }

  /* ---------- lo que saben del alien ---------- */
  const pl = { x: 0, z: 0, y: 0, v: 0, still: 0, px: 0, pz: 0 };
  function sense(dt) { pl.v = dt > 0 ? Math.hypot(P.x - pl.px, P.y - pl.pz) / dt : 0; pl.v = Math.min(pl.v, 400); pl.px = P.x; pl.pz = P.y; pl.x = P.x; pl.z = P.y; pl.y = g.hgt ? g.hgt(P.x, P.y) : gy(P.x, P.y); pl.still = pl.v < 4 ? pl.still + dt : 0; }
  /* susto 0..1 según la distancia y la prisa: rRun si corre (> 55 u/s), rSlow si anda despacio (< 25 u/s), a medias entre los dos; quieto, la mitad de rSlow */
  function fear(x, z, rRun, rSlow) { const d = Math.hypot(x - pl.x, z - pl.z), r = pl.v > 55 ? rRun : pl.v > 25 ? lerp(rSlow, rRun, (pl.v - 25) / 30) : pl.v > 4 ? rSlow : rSlow * .5; return d < r ? 1 - d / r : 0; }

  /* ---------- material: alas que baten (aW), papada que se abre (aD), y dos valores por bicho: aS (estado) y aE (extra) ---------- */
  function mat(o) { const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GMt, side: THREE.DoubleSide }), un = { uPiv: { value: new THREE.Vector3() } };
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime, uNight: NIGHT }, un);
      sh.vertexShader = 'uniform float uTime;uniform vec3 uPiv;attribute float aW;attribute float aD;attribute float aS;attribute float aE;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float id=float(gl_InstanceID);
  if(aW>.5){float s=sign(position.x),ax=abs(position.x);float ph=sin(uTime*mix(${o.rate.toFixed(1)},${(o.restRate || 1.6).toFixed(1)},aS)+id*2.17);
    float a=mix(${o.a0.toFixed(2)}+${o.a1.toFixed(2)}*(ph*.5+.5),${(o.restA ?? 1.15).toFixed(2)}+${(o.restAmp ?? .3).toFixed(2)}*ph,aS);transformed.x=s*ax*cos(a);transformed.y=position.y+ax*sin(a);}
  ${o.wiggle ? `transformed.x+=sin(position.z*${o.wiggle[0].toFixed(3)}-uTime*${o.wiggle[1].toFixed(1)}-id)*${o.wiggle[2].toFixed(2)}*aS*smoothstep(${(-o.wiggle[3]).toFixed(2)},${o.wiggle[3].toFixed(2)},position.z+${(o.wiggle[3] * .3).toFixed(2)});` : ''}
  if(aD>.5){transformed=uPiv+(transformed-uPiv)*(.08+.92*aE);}`);
      if (o.glow) sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*step(.8,max(vColor.r,vColor.g))*step(vColor.b,.4)*(.4+uNight*2.6)*vGlow;')
        .replace('void main() {', 'varying float vGlow;\nvoid main() {');
      if (o.glow) sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vGlow;\nvoid main() {\n vGlow=1.-aS;'); };
    m.customProgramCacheKey = () => 'bicho:' + JSON.stringify(o); m.userData.un = un; return m; }
  /* un grupo de bichos de una especie (una sola malla con instancias) */
  function kind(name, n, sc, o) { const L = MODS[name]; if (!L) return null; const gg = L[0].clone().scale(U * sc, U * sc, U * sc);
    const aS = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), aE = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    gg.setAttribute('aS', aS); gg.setAttribute('aE', aE); if (!gg.attributes.aD) gg.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count), 1));
    const m = mat(o), im = new THREE.InstancedMesh(gg, m, n); im.frustumCulled = false; im.castShadow = false; G.add(im);
    if (o.piv) m.userData.un.uPiv.value.set(o.piv[0], o.piv[1], o.piv[2]).multiplyScalar(U * sc);
    const a = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: -1e5, z: 0, yaw: R(0, TAU), pitch: 0, roll: 0, st: 'off', tm: R(0, 3), vis: 0, s: 0, e: 0, sp: R(.8, 1.2), ph: R(0, TAU), tx: 0, ty: 0, tz: 0 }));
    return { im, aS, aE, a, n, sc, name }; }
  const o3 = new THREE.Object3D(); o3.rotation.order = 'YXZ'; const mB = new THREE.Matrix4(), qB = new THREE.Quaternion(), vS = new THREE.Vector3();
  function put(K2, b, mtx) { if (mtx) K2.im.setMatrixAt(b.i, mtx); else { o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.pitch, b.yaw, b.roll); o3.scale.setScalar(Math.max(.0001, b.vis)); o3.updateMatrix(); K2.im.setMatrixAt(b.i, o3.matrix); }
    K2.aS.array[b.i] = b.s; K2.aE.array[b.i] = b.e; }
  function flush(K2) { K2.im.instanceMatrix.needsUpdate = true; K2.aS.needsUpdate = true; K2.aE.needsUpdate = true; }
  /* contagio: cuando uno se asusta, los vecinos se asustan también al poco (0,15–0,4 s) */
  function spread(K2, b, rad, cb) { for (const c of K2.a) if (c !== b && c.st !== 'flee' && Math.hypot(c.x - b.x, c.z - b.z) < rad) setTimeout(() => cb(c), R(150, 400)); }
  const faceTo = (b, vx, vz) => { if (vx * vx + vz * vz > .01) b.yaw = Math.atan2(vx, vz) + Math.PI; };
  const near = (fx, fz, test, r0, r1, tries = 30) => { for (let k = 0; k < tries; k++) { const a = R(0, TAU), r = R(r0, r1), X = fx + Math.cos(a) * r, Z = fz + Math.sin(a) * r, [x, y] = Mm(X, Z); if (inRect(x, y) && !V.blockedM(x, y) && test(x, y, X, Z)) return [X, Z]; } return null; };

  /* ================= MARIPOSAS =================
     de 7:00 a 17:30 · posadas 3–8 s en una flor, vuelo en arco y zigzag (18–32 u/s) a la siguiente flor (60–220 u)
     susto: 105 u si el alien corre, 40 u si anda despacio → sube en espiral 35–60 u a favor del viento y se va lejos
     si el alien se queda quieto más de 4 s, alguna se le puede posar en la antena */
  const FLW = (SPOTS.mari || []).map(s => [s.X, s.Z, 30 * s.k]);   // flores de mariposa (altas)
  const BUT = [['mariposa_azufre', (x, y) => moist(x, y) < .45 && V.trailD(x, y) > 1], ['mariposa_naranja', (x, y) => moist(x, y) > .55], ['mariposa_cebra', (x, y) => MOG.some(m => mogQ(m, x, y) < 1.35) || moist(x, y) > .7]]
    .map(([k, hab]) => { const K2 = kind(k, LOW ? 4 : 7, 2.4, { rate: 15, a0: .1, a1: 1.25 }); if (K2) K2.hab = hab; return K2; }).filter(Boolean);
  let antennaBy = null;
  function flower(K2, fx, fz, r0, r1) { if (FLW.length && Math.random() < .3) { const c = FLW.filter(f => { const d = Math.hypot(f[0] - fx, f[1] - fz); return d > r0 && d < r1; }); if (c.length) return pick(c); }
    const p = near(fx, fz, K2.hab, r0, r1); return p ? [p[0], p[1], 12] : null; }
  function butterflies(dt, on) { for (const K2 of BUT) { for (const b of K2.a) {
      if (b.st === 'off') { if (!on) { b.vis = 0; put(K2, b); continue; } const f = flower(K2, pl.x, pl.z, 150, 900); if (!f) continue; b.x = f[0]; b.z = f[1]; b.y = gy(b.x, b.z) + f[2]; b.st = 'perch'; b.tm = R(1, 6); }
      if (Math.hypot(b.x - pl.x, b.z - pl.z) > 1500) { b.st = 'off'; continue; }
      b.vis = lerp(b.vis, on, Math.min(1, dt * .8)); if (!on && b.vis < .02) { b.st = 'off'; b.vis = 0; put(K2, b); continue; }
      const scared = b.st !== 'flee' && b.st !== 'ant' && fear(b.x, b.z, 105, 40) > 0;
      if (scared) { const go = c => { if (c.st === 'off' || c.st === 'ant') return; c.st = 'flee'; c.tm = R(1.2, 1.8); const a = Math.atan2(c.z - pl.z, c.x - pl.x); c.tx = Math.cos(a) * .7 + WIND[0] * .5; c.tz = Math.sin(a) * .7 + WIND[1] * .5; c.ty = gy(c.x, c.z) + R(35, 60) + 30; };
        go(b); spread(K2, b, 160, go); }
      b.tm -= dt; const gY = gy(b.x, b.z);
      if (b.st === 'perch') { b.s = lerp(b.s, 1, Math.min(1, dt * 4)); b.pitch = 0; b.roll = 0;
        if (b.tm < 0 && on > .5) { const f = flower(K2, b.x, b.z, 60, 220); if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; b.st = 'fly'; } else b.tm = 2; }
        if (on < .5) b.tm = 9; }
      else if (b.st === 'fly' || b.st === 'toAnt') { b.s = lerp(b.s, 0, Math.min(1, dt * 6));
        if (b.st === 'toAnt') { b.tx = pl.x; b.tz = pl.z; } const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz), sp = 25 * b.sp, k = Math.min(1, sp * dt / Math.max(d, .01));
        const zig = Math.sin(uTime.value * 7 * b.sp + b.ph) * 14 * dt; b.x += dx * k - dz / (d || 1) * zig; b.z += dz * k + dx / (d || 1) * zig;
        const want = b.st === 'toAnt' ? pl.y + 47 : d < 30 ? gy(b.tx, b.tz) + b.ty : gY + 22 + 18 * Math.sin(uTime.value * 1.7 * b.sp + b.ph);
        b.y = lerp(b.y, want + Math.sin(uTime.value * 5.3 + b.ph) * 4, Math.min(1, dt * 3)); faceTo(b, dx, dz); b.pitch = Math.sin(uTime.value * 5.3 + b.ph) * .2; b.roll = Math.sin(uTime.value * 2.3 + b.ph) * .25;
        if (d < 4) { if (b.st === 'toAnt') { b.st = 'ant'; } else { b.st = 'perch'; b.tm = R(3, 8); b.y = gy(b.x, b.z) + b.ty; } }
        if (b.st === 'toAnt' && pl.v > 5) { b.st = 'fly'; const f = flower(K2, b.x, b.z, 150, 300); if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; } antennaBy = null; } }
      else if (b.st === 'ant') { b.s = lerp(b.s, 1, Math.min(1, dt * 4)); b.x = pl.x; b.z = pl.z; b.y = pl.y + 47; b.pitch = 0; b.roll = 0;
        if (pl.v > 5) { antennaBy = null; b.st = 'flee'; b.tm = 1.4; b.tx = WIND[0]; b.tz = WIND[1]; b.ty = b.y + 50; } }
      else if (b.st === 'flee') { b.s = 0; const sp = 60 * b.sp; b.x += b.tx * sp * dt; b.z += b.tz * sp * dt; b.y = lerp(b.y, b.ty, Math.min(1, dt * 2)) + Math.sin(uTime.value * 9) * .8;
        b.yaw += dt * 4; b.roll = .4;
        if (b.tm < 0) { const a = Math.atan2(b.z - pl.z, b.x - pl.x), f = flower(K2, b.x + Math.cos(a) * 250, b.z + Math.sin(a) * 250, 0, 160); if (f) { b.tx = f[0]; b.tz = f[1]; b.ty = f[2]; b.st = 'fly'; } else { b.tm = .5; } } }
      if (!free(b.x, b.z) && b.st !== 'flee' && b.st !== 'ant') { b.st = 'off'; }
      put(K2, b); }
    /* curiosa: con el alien quieto más de 4 s, una (de una especie al azar) viene a posarse en su antena */
    if (on > .8 && pl.still > 4 && !antennaBy && Math.random() < dt * .08) { const K2 = pick(BUT), b = K2.a.find(c => c.st === 'perch' && Math.hypot(c.x - pl.x, c.z - pl.z) < 400); if (b) { b.st = 'toAnt'; antennaBy = b; } }
    flush(K2); } }

  /* ================= COCUYOS =================
     de 18:30 a 5:30 (aparecen poco a poco) · flotan despacio (6–14 u/s) por lo húmedo con sus dos faroles verdes
     si el alien pasa corriendo cerca (66 u) apagan los faroles 0,6 s y suben 20–40 u · si se queda quieto, 2–3 vienen a darle vueltas */
  const COC = kind('cocuyo', LOW ? 12 : 24, 3, { rate: 38, a0: -.1, a1: .9, glow: true });
  const cgN = COC ? COC.n : 0, cgPos = new Float32Array(cgN * 3), cgCol = new Float32Array(cgN * 3), cgGeo = new THREE.BufferGeometry();
  cgGeo.setAttribute('position', new THREE.BufferAttribute(cgPos, 3)); cgGeo.setAttribute('color', new THREE.BufferAttribute(cgCol, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const cgMat = new THREE.PointsMaterial({ map: dot, size: 34, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const cg = new THREE.Points(cgGeo, cgMat); cg.frustumCulled = false; G.add(cg);
  const humid = (x, y) => moist(x, y) > .45 || Math.hypot(x - 60, y - 82) < 22;
  function cocuyos(dt, on) { if (!COC) return; let orbiting = COC.a.filter(c => c.st === 'orbit').length;
    for (const b of COC.a) {
      if (b.st === 'off') { if (on < .05) { b.vis = 0; put(COC, b); cgCol.fill(0, b.i * 3, b.i * 3 + 3); continue; } const p = near(pl.x, pl.z, humid, 100, 1100); if (!p) continue; b.hx = p[0]; b.hz = p[1]; b.x = p[0]; b.z = p[1]; b.y = gy(b.x, b.z) + R(15, 60); b.st = 'drift'; b.vis = 0; }
      if (Math.hypot(b.x - pl.x, b.z - pl.z) > 1500) { b.st = 'off'; continue; }
      b.vis = lerp(b.vis, on, Math.min(1, dt * .25)); b.tm -= dt;
      if (b.st !== 'dim' && fear(b.x, b.z, 66, 0) > 0 && pl.v > 55) { b.st = 'dim'; b.tm = .6; b.ty = b.y + R(20, 40); }
      if (b.st === 'drift') { b.s = lerp(b.s, 0, Math.min(1, dt * 3)); const tt = uTime.value * .45 * b.sp + b.ph, nx = b.hx + Math.sin(tt * .9) * 90 + Math.sin(tt * 2.3) * 25, nz = b.hz + Math.cos(tt * .7) * 90 + Math.sin(tt * 1.9 + 1) * 25;
        faceTo(b, nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y = lerp(b.y, gy(b.x, b.z) + 18 + 30 * (.5 + .5 * Math.sin(tt * .8)), Math.min(1, dt));
        if (pl.still > 4 && orbiting < 3 && Math.hypot(b.x - pl.x, b.z - pl.z) < 400 && Math.random() < dt * .3) { b.st = 'orbit'; b.rr = R(40, 70); b.ry = R(20, 50); orbiting++; } }
      else if (b.st === 'dim') { b.s = lerp(b.s, 1, Math.min(1, dt * 10)); b.y = lerp(b.y, b.ty, Math.min(1, dt * 2)); if (b.tm < 0) { b.st = 'drift'; b.hx = b.x; b.hz = b.z; } }
      else if (b.st === 'orbit') { b.s = lerp(b.s, 0, Math.min(1, dt * 3)); const a = uTime.value * .7 * b.sp + b.ph, nx = pl.x + Math.cos(a) * b.rr, nz = pl.z + Math.sin(a) * b.rr;
        b.x = lerp(b.x, nx, Math.min(1, dt * 1.5)); b.z = lerp(b.z, nz, Math.min(1, dt * 1.5)); b.y = lerp(b.y, pl.y + b.ry + Math.sin(a * 2) * 8, Math.min(1, dt * 1.5)); faceTo(b, -Math.sin(a), Math.cos(a));
        if (pl.v > 5) { b.st = 'drift'; b.hx = b.x; b.hz = b.z; } }
      if (on < .02) b.st = 'off';
      put(COC, b); const gl = (1 - b.s) * b.vis * NIGHT.value; cgPos[b.i * 3] = b.x; cgPos[b.i * 3 + 1] = b.y + 1; cgPos[b.i * 3 + 2] = b.z; cgCol[b.i * 3] = .72 * gl; cgCol[b.i * 3 + 1] = gl; cgCol[b.i * 3 + 2] = .35 * gl; }
    flush(COC); cgGeo.attributes.position.needsUpdate = true; cgGeo.attributes.color.needsUpdate = true; cgMat.size = 30 + 4 * Math.sin(uTime.value * 2.1); }

  /* ================= LIBÉLULAS =================
     de 10:00 a 18:00 sobre el agua (río, charca de la dolina, arroyo) · patrulla: carrera recta 55–85 u/s durante 0,8–1,5 s
     y parada en seco suspendida 1,2–3 s · susto (120 u corriendo / 60 despacio): salto lateral seco de 60–110 u */
  const WATER = []; { for (let i = 0; i < RIVER.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6, x = lerp(RIVER[i][0], RIVER[i + 1][0], t), y = lerp(RIVER[i][1], RIVER[i + 1][1], t); if (x > 2 && x < 158) WATER.push(V.W(x, y)); }
    for (const [x, y] of ARROYO) WATER.push(V.W(x, y)); WATER.push(V.W(SINK.x, SINK.y - 3)); }
  const waterY = (X, Z) => Math.max(WL * U, gy(X, Z));
  const LIB = kind('libelula', LOW ? 3 : 6, 2.4, { rate: 55, a0: -.25, a1: .5, restRate: 55, restA: .05, restAmp: .25 });
  function dragonflies(dt, on) { if (!LIB) return; for (const b of LIB.a) {
      if (b.st === 'off') { if (on < .05) { b.vis = 0; put(LIB, b); continue; } const c = WATER.filter(w => Math.hypot(w[0] - pl.x, w[1] - pl.z) < 1300); if (!c.length) { b.vis = 0; put(LIB, b); continue; } const w = pick(c); b.x = w[0] + R(-40, 40); b.z = w[1] + R(-40, 40); b.fh = R(22, 38); b.y = waterY(b.x, b.z) + b.fh; b.st = 'hover'; b.tm = R(1.2, 3); }
      if (Math.hypot(b.x - pl.x, b.z - pl.z) > 1500 || on < .02) { b.st = 'off'; continue; }
      b.vis = lerp(b.vis, on, Math.min(1, dt * .5)); b.tm -= dt; b.s = 0;
      if (b.st !== 'jump' && fear(b.x, b.z, 120, 60) > 0) { const a = Math.atan2(b.z - pl.z, b.x - pl.x) + (Math.random() < .5 ? 1.57 : -1.57), d = R(60, 110); b.tx = b.x + Math.cos(a) * d; b.tz = b.z + Math.sin(a) * d; b.st = 'jump'; b.tm = .35; }
      if (b.st === 'hover') { b.y += Math.sin(uTime.value * 3 + b.ph) * .15; b.pitch = 0; if (b.tm < 0) { const c = WATER.filter(w => { const d = Math.hypot(w[0] - b.x, w[1] - b.z); return d > 60 && d < 260; }); const w = c.length ? pick(c) : [b.x + R(-80, 80), b.z + R(-80, 80)]; b.tx = w[0] + R(-30, 30); b.tz = w[1] + R(-30, 30); b.st = 'dash'; b.tm = R(.8, 1.5); faceTo(b, b.tx - b.x, b.tz - b.z); } }
      else { const k = Math.min(1, dt / Math.max(b.tm, .05)); b.x = lerp(b.x, b.tx, k); b.z = lerp(b.z, b.tz, k); b.y = lerp(b.y, waterY(b.x, b.z) + b.fh, Math.min(1, dt * 3)); b.pitch = .15;
        if (b.tm < 0) { b.st = 'hover'; b.tm = R(1.2, 3); } }
      put(LIB, b); } flush(LIB); }

  /* ================= CHIPOJOS (lagartijas) =================
     de 7:00 a 18:00 en troncos (palma real, yagruma, ceiba, tocones) y piedras
     mañana (7–10:30): al sol, del lado del este y más arriba · mediodía (11:30–15): a la sombra, del lado del oeste y más abajo
     sin molestias: quieta, de vez en cuando cabecea (3 flexiones) y abre la papada rosada, o cambia de sitio en el tronco
     susto (120 u corriendo / 60 despacio): se queda tiesa 0,3 s y corre al otro lado del tronco y más arriba; vuelve a asomar a los 10–20 s */
  const PERCH = []; for (const [key, rad, h0, h1] of [['real', .42, 1, 2.6], ['yag', .22, 1, 2.4], ['ceiba', 1.25, 1.2, 3], ['roto', .38, .6, 2], ['quemado', .3, .3, .9], ['cand', .5, 1, 2]])
    for (const s of (SPOTS[key] || [])) PERCH.push({ X: s.X, Z: s.Z, r: rad * U * s.k, h0: h0 * U * s.k, h1: h1 * U * s.k, y0: s.Y, used: null, im: s.im, ii: s.i });
  /* el tronco de verdad: un rayo desde fuera hacia el eje a esa altura dice dónde está la corteza (vale para la palma abombada y las aletas de la ceiba) */
  const ray = new THREE.Raycaster(), tmpM = new THREE.Mesh(); tmpM.matrixAutoUpdate = false;
  function bark(p, th, hh) { if (!p.im) return p.r; tmpM.geometry = p.im.geometry; p.im.getMatrixAt(p.ii, tmpM.matrixWorld); tmpM.material = p.im.material;
    const c = Math.cos(th), s = Math.sin(th); ray.set(vS.set(p.X + c * 400, p.y0 + hh, p.Z + s * 400), new THREE.Vector3(-c, 0, -s)); ray.far = 420;
    const h = ray.intersectObject(tmpM, false).find(q => Math.hypot(q.point.x - p.X, q.point.z - p.Z) < p.r * 3.5); return h ? Math.hypot(h.point.x - p.X, h.point.z - p.Z) : -1; }
  const LAG = kind('lagartija', LOW ? 6 : 12, 2, { rate: 0, a0: 0, a1: 0, wiggle: [.5, 22, 1.4, 7.8], piv: [0, .004, -.044] });
  const sunAz = () => (DAY.h < 12 ? 0 : Math.PI);   // el sol sale por el este (+X) y se pone por el oeste
  function lizPose(b) { const p = b.p, n = new THREE.Vector3(Math.cos(b.th), 0, Math.sin(b.th)), X = p.X + n.x * (b.rr + 1.6), Z = p.Z + n.z * (b.rr + 1.6), Y = p.y0 + b.hh;
    /* cabeza hacia arriba (a veces de lado), barriga contra el tronco */
    const up0 = new THREE.Vector3(Math.sin(b.tilt) * Math.cos(b.th + 1.57), Math.cos(b.tilt), Math.sin(b.tilt) * Math.sin(b.th + 1.57)), la = (b.lift || 0) * .5,   /* al lucirse separa la cabeza del tronco */
      up = up0.clone().multiplyScalar(Math.cos(la)).addScaledVector(n, Math.sin(la)), zA = up.clone().negate(), yA = n.clone().multiplyScalar(Math.cos(la)).addScaledVector(up0, -Math.sin(la)), xA = new THREE.Vector3().crossVectors(yA, zA).normalize();
    mB.makeBasis(xA, yA, zA); qB.setFromRotationMatrix(mB); const bob = b.bob || 0; mB.compose(new THREE.Vector3(X + n.x * bob, Y, Z + n.z * bob), qB, new THREE.Vector3(1, 1, 1).multiplyScalar(Math.max(.0001, b.vis))); return mB; }
  /* elige un sitio del tronco donde haya corteza (si el rayo no da, prueba otro ángulo) */
  function spot(b, th, hh) { for (let k = 0; k < 6; k++) { const r = bark(b.p, th + k * .9, hh); if (r > 0) { b.tth = th + k * .9; b.thh = hh; b.trr = r; return true; } } return false; }
  function lizards(dt, on) { if (!LAG) return; const h = DAY.h, morning = h > 6.8 && h < 10.5, noon = h > 11.5 && h < 15;
    for (const b of LAG.a) {
      if (b.st === 'off') { if (on < .05) { b.vis = 0; put(LAG, b); continue; } const c = PERCH.filter(p => !p.used && Math.hypot(p.X - pl.x, p.Z - pl.z) < 1000 && Math.hypot(p.X - pl.x, p.Z - pl.z) > 150); if (!c.length) { b.vis = 0; put(LAG, b); continue; }
        b.p = pick(c); if (!spot(b, R(0, TAU), R(b.p.h0, b.p.h1))) { b.vis = 0; put(LAG, b); continue; } b.p.used = b; b.th = b.tth; b.hh = b.thh; b.rr = b.trr; b.tilt = R(-.3, .3); b.st = 'idle'; b.tm = R(1, 4); b.vis = 0; }
      const p = b.p; if (Math.hypot(p.X - pl.x, p.Z - pl.z) > 1500 || on < .02) { p.used = null; b.st = 'off'; continue; }
      b.vis = lerp(b.vis, b.st === 'hide' ? 0 : on, Math.min(1, dt * (b.st === 'hide' ? 6 : 1.2))); b.tm -= dt;
      const dA = Math.atan2(pl.z - p.Z, pl.x - p.X);
      if ((b.st === 'idle' || b.st === 'move' || b.st === 'show') && fear(p.X, p.Z, 120, 60) > 0) { b.st = 'freeze'; b.tm = .3; b.e = 0; b.lift = 0; b.bob = 0; }
      if (b.st === 'idle') { b.s = lerp(b.s, 0, Math.min(1, dt * 8)); b.bob = 0; b.e = lerp(b.e, 0, Math.min(1, dt * 6)); b.lift = lerp(b.lift || 0, 0, Math.min(1, dt * 6));
        if (b.tm < 0) { const r = Math.random(); if (r < .45) { b.st = 'show'; b.tm = 1.6; }
          else { b.st = 'move'; b.tm = R(.3, .7); const want = morning ? sunAz() : noon ? sunAz() + Math.PI : b.th + R(-1.2, 1.2); spot(b, want + R(-.6, .6), Math.max(p.h0, Math.min(p.h1, (morning ? lerp(p.h0, p.h1, .75) : noon ? lerp(p.h0, p.h1, .25) : b.hh) + R(-15, 15)))); b.ttilt = R(-.35, .35); } } }
      else if (b.st === 'show') { const k = 1 - b.tm / 1.6; b.lift = Math.sin(Math.min(1, k * 1.15) * Math.PI); b.e = Math.sin(Math.min(1, k * 1.4) * Math.PI); b.bob = Math.max(0, Math.sin(k * Math.PI * 6)) * 3; if (b.tm < 0) { b.st = 'idle'; b.tm = R(3, 9); b.e = 0; b.bob = 0; b.lift = 0; } }
      else if (b.st === 'move' || b.st === 'run') { b.s = 1; const k = Math.min(1, dt * (b.st === 'run' ? 9 : 5)); b.th += (b.tth - b.th) * k; b.hh += (b.thh - b.hh) * k; b.rr += (b.trr - b.rr) * k; b.tilt += ((b.ttilt || 0) - b.tilt) * k;
        if (b.tm < 0) { b.st = b.st === 'run' ? 'hide' : 'idle'; b.tm = b.st === 'hide' ? R(10, 20) : R(2, 6); } }
      else if (b.st === 'freeze') { b.s = 0; if (b.tm < 0) { b.st = 'run'; b.tm = .5; spot(b, dA + Math.PI, Math.min(p.h1 * 1.3, b.hh + R(15, 30))); b.ttilt = 0; spread(LAG, b, 200, c => { if (c.st === 'idle' || c.st === 'show') { c.st = 'freeze'; c.tm = .2; } }); } }
      else if (b.st === 'hide') { b.s = 0; if (b.tm < 0 && fear(p.X, p.Z, 150, 80) === 0) { b.st = 'idle'; b.tm = R(1, 3); if (spot(b, dA + Math.PI + R(-.8, .8), b.hh)) { b.th = b.tth; b.rr = b.trr; } } else if (b.tm < 0) b.tm = 2; }
      put(LAG, b, lizPose(b)); }
    flush(LAG); }

  /* ================= GRILLOS =================
     escondidos en la hierba alrededor del alien (aparecen delante de él según camina) · si pasa a menos de 45 u saltan 20–36 u
     de noche cantan (chirrido de 3 pulsos a ~4,6 kHz); los que tienen al alien a menos de 90 u se callan y no vuelven a cantar hasta 3–6 s después */
  const GRI = kind('grillo', LOW ? 10 : 20, 4, { rate: 0, a0: 0, a1: 0 });
  const grassy = (x, y) => !V.blockedM(x, y) && V.trailD(x, y) > 1.2 && riverD(x, y).d > riverW(riverD(x, y).x) + 1.5 && !MOG.some(m => mogQ(m, x, y) < 1.05);
  function crickets(dt) { if (!GRI) return; const night = NIGHT.value;
    for (const b of GRI.a) {
      if (b.st === 'off' || Math.hypot(b.x - pl.x, b.z - pl.z) > 480) { const p = near(pl.x, pl.z, grassy, 150, 420); if (!p) continue; b.x = p[0]; b.z = p[1]; b.y = gy(b.x, b.z) + 2; b.st = 'sit'; b.vis = 0; b.quiet = 0; b.next = R(0, 2); }
      b.vis = lerp(b.vis, 1, Math.min(1, dt * 2)); b.tm -= dt; const d = Math.hypot(b.x - pl.x, b.z - pl.z);
      if (b.st === 'sit' && d < (pl.v > 4 ? 45 : 22)) { const hop = c => { if (c.st !== 'sit') return; const a = Math.atan2(c.z - pl.z, c.x - pl.x) + R(-.5, .5), L = R(20, 36); c.sx = c.x; c.sz = c.z; c.tx = c.x + Math.cos(a) * L; c.tz = c.z + Math.sin(a) * L; c.st = 'hop'; c.tm = .4; c.hp = R(12, 20); faceTo(c, c.tx - c.x, c.tz - c.z); };
        hop(b); spread(GRI, b, 70, hop); }
      if (b.st === 'hop') { const k = 1 - Math.max(0, b.tm) / .4; b.x = lerp(b.sx, b.tx, k); b.z = lerp(b.sz, b.tz, k); b.y = gy(b.x, b.z) + 2 + Math.sin(k * Math.PI) * b.hp; b.pitch = -.4 + .8 * k; if (b.tm < 0) { b.st = 'sit'; b.pitch = 0; b.y = gy(b.x, b.z) + 2; if (!grassy(...Mm(b.x, b.z))) b.st = 'off'; } }
      if (d < 90) b.quiet = R(3, 6); else b.quiet -= dt;
      if (night > .5 && b.quiet <= 0 && (b.next -= dt) < 0) { b.next = R(.9, 1.6); chirp(b, d); }
      put(GRI, b); }
    flush(GRI); }
  /* el canto: tres pulsitos muy agudos, más bajos cuanto más lejos, a la izquierda o a la derecha según dónde esté */
  function chirp(b, d) { const S = g.SND && g.SND(); if (!S || !S.ctx || S.ctx.state !== 'running' || !S.on || d > 700) return;
    const c = S.ctx, t0 = c.currentTime + R(0, .05), vol = .028 / (1 + d / 160), f = 4400 + (b.i % 5) * 90, pan = c.createStereoPanner ? c.createStereoPanner() : null, gn = c.createGain();
    gn.gain.value = 0; if (pan) { pan.pan.value = Math.max(-1, Math.min(1, ((b.x - pl.x) - (b.z - pl.z)) / 500)); gn.connect(pan); pan.connect(S.master); } else gn.connect(S.master);
    const os = c.createOscillator(); os.type = 'sine'; os.frequency.value = f; os.connect(gn);
    for (let k = 0; k < 3; k++) { const t = t0 + k * .055; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + .006); gn.gain.linearRampToValueAtTime(0, t + .032); }
    os.start(t0); os.stop(t0 + .2); os.onended = () => { os.disconnect(); gn.disconnect(); if (pan) pan.disconnect(); }; }

  /* ================= BIBIJAGUAS =================
     dos filas entre el hormiguero y el cráter (donde está el metal caliente): van y vuelven a 8–12 u/s, separadas 12–22 u;
     si el alien pisa la fila, las de al lado lo rodean en un arco de 25 u y retoman el camino; de noche van a medio ritmo */
  const ANT = kind('bibijagua', LOW ? 14 : 26, 5, { rate: 0, a0: 0, a1: 0 });
  const AP = ANTS.map(([x, y]) => V.W(x, y)), segL = []; let AL = 0; for (let i = 0; i < AP.length - 1; i++) { const l = Math.hypot(AP[i + 1][0] - AP[i][0], AP[i + 1][1] - AP[i][1]); segL.push(l); AL += l; }
  function along(s) { s = ((s % AL) + AL) % AL; for (let i = 0; i < segL.length; i++) { if (s <= segL[i]) { const k = s / segL[i], x = lerp(AP[i][0], AP[i + 1][0], k), z = lerp(AP[i][1], AP[i + 1][1], k); return [x, z, AP[i + 1][0] - AP[i][0], AP[i + 1][1] - AP[i][1]]; } s -= segL[i]; } return [...AP[AP.length - 1], 1, 0]; }
  if (ANT) ANT.a.forEach((b, i) => { b.lane = i % 2; b.s0 = (i >> 1) * R(12, 22) * 2.2; b.pos = b.s0; });
  function ants(dt) { if (!ANT) return; const mid = along(AL / 2), far = Math.hypot(mid[0] - pl.x, mid[1] - pl.z) > 1100, spd = NIGHT.value > .5 ? .5 : 1;
    for (const b of ANT.a) { if (far) { b.vis = 0; put(ANT, b); continue; } b.vis = 1;
      b.pos += (b.lane ? -1 : 1) * R(8, 12) * spd * dt; const [x, z, dx, dz] = along(b.pos), L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      let off = (b.lane ? 1 : -1) * 3; const dd = Math.hypot(x - pl.x, z - pl.z); if (dd < 25) off += (b.lane ? 1 : -1) * (25 - dd) * 1.2;   /* rodean las zapatillas */
      b.x = x + nx * off; b.z = z + nz * off; b.y = gy(b.x, b.z) + .6; faceTo(b, dx * (b.lane ? -1 : 1), dz * (b.lane ? -1 : 1)); b.pitch = 0; put(ANT, b); }
    flush(ANT); }

  function tick(dt) { dt = Math.min(dt, .1); sense(dt); const h = DAY.h;
    butterflies(dt, act(h, 7, 17.5)); cocuyos(dt, act(h, 18.5, 5.5)); dragonflies(dt, act(h, 10, 18)); lizards(dt, act(h, 7, 18)); crickets(dt); ants(dt); }
  return { tick, pl, BUT, COC, LIB, LAG, GRI, ANT, PERCH };
}
