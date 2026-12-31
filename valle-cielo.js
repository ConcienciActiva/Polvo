// ============================================================
//  EL CIELO DEL VALLE: vida que pasa lejos (ESTUDIO-6 §6.2, A Short Hike / Alba)
//  Una bandada de 5–7 cotorras cruza alta sobre el valle cada 45–80 s de día (6:30–18:30), en cuña suelta, batiendo
//  las alas a destiempo y con un par de graznidos lejanos. Cada pájaro es un cuerpecito y dos alas planas (3 mallas).
// ============================================================
/* una cotorra (también la enseña el Taller): cuerpo, cabeza y dos alas que giran en userData.L y userData.R */
export function cotorra(THREE) { const U = 30;
  const mBody = new THREE.MeshLambertMaterial({ color: 0x3f9e4a }), mWing = new THREE.MeshLambertMaterial({ color: 0x2c7f3c, side: THREE.DoubleSide }),
    mHead = new THREE.MeshLambertMaterial({ color: 0xd9574a });   /* la cotorra cubana: verde, alas más oscuras y la cara roja */
  const gBody = new THREE.CapsuleGeometry(.09 * U, .26 * U, 3, 6).rotateX(Math.PI / 2), gHead = new THREE.SphereGeometry(.085 * U, 6, 5),
    gWing = (() => { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.12 * U, 0, 0, .14 * U, .46 * U, 0, -.06 * U], 3)); w.computeVertexNormals(); return w; })();
  return () => { const b = new THREE.Group(); b.add(new THREE.Mesh(gBody, mBody)); const hd = new THREE.Mesh(gHead, mHead); hd.position.z = .2 * U; b.add(hd);
    const L = new THREE.Mesh(gWing, mWing), Rw = new THREE.Mesh(gWing, mWing); Rw.scale.x = -1; b.add(L, Rw); b.userData = { L, R: Rw };
    b.scale.setScalar(1.6); b.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); return b; }; }

export function cielo({ THREE, g, VM, parent }) {
  const U = 30, P = g.P, R = (a, b) => a + Math.random() * (b - a), nueva = cotorra(THREE);
  const N = 7, birds = [];
  for (let i = 0; i < N; i++) { const b = nueva(); Object.assign(b.userData, { ph: Math.random() * 6.3, off: [0, 0, 0] }); b.visible = false; parent.add(b); birds.push(b); }
  let next = R(12, 25), fly = null;
  const day = h => h > 6.5 && h < 18.5;
  const cd = new THREE.Vector3();
  function start() { const pair = Math.random() < .33, n = pair ? 2 : 5 + (Math.random() * 3 | 0), a = Math.random() * Math.PI * 2, D = 4200, side = R(-250, 250), H = pair ? R(260, 340) : R(380, 520);
    /* lo alto se ve corrido hacia arriba en la pantalla: para que la bandada pase *por encima* del alien, su camino va adelantado
       hacia la cámara lo que sube (H / tan de la elevación de la cámara) */
    (window.__fondoCam || g.camera).getWorldDirection(cd); const hl = Math.hypot(cd.x, cd.z) || 1, el = Math.atan2(-cd.y, hl), k = H / Math.max(.3, Math.tan(el));
    const dx = Math.cos(a), dz = Math.sin(a), cx = P.x - cd.x / hl * k - dz * side, cz = P.y - cd.z / hl * k + dx * side;
    fly = { x: cx - dx * D, z: cz - dz * D, a, w: R(-.018, .018), sp: pair ? 270 : 300, t: 0, T: 2 * D / (pair ? 270 : 300), n, y: VM.hM(...VM.Mm(P.x, P.y)) * U + H };
    birds.forEach((b, i) => { b.visible = i < n; b.userData.off = [-(i % 2 ? 1 : -1) * Math.ceil(i / 2) * R(40, 60), R(-25, 25), -Math.ceil(i / 2) * R(45, 70)]; b.userData.gp = R(0, 2.2); b.userData.g = 0; b.userData.y = null; });
    /* llamada y respuesta entre cotorras (ESTUDIO-9 B.7) */
    if (g.squawk) { g.squawk(); setTimeout(() => g.squawk && g.squawk(), R(400, 750)); if (!pair) setTimeout(() => g.squawk && g.squawk(), R(1800, 3200)); } }
  function tick(dt, h) {
    if (!fly) { if (day(h) && (next -= dt) < 0) { const peak = h < 8.5 || h > 16.5; next = peak ? R(34, 55) : R(62, 92); start(); } return; }
    fly.t += dt; fly.a += fly.w * dt; const dx = Math.cos(fly.a), dz = Math.sin(fly.a);
    fly.x += dx * fly.sp * dt; fly.z += dz * fly.sp * dt; const yaw = Math.atan2(dx, dz), bank = -fly.w * 11;
    birds.forEach((b, i) => { if (!b.visible) return; const o = b.userData.off, sx = Math.cos(yaw), sz = -Math.sin(yaw);
      const bx = fly.x + o[0] * sx + o[2] * dx + Math.sin(fly.t * 1.3 + i) * 6, bz = fly.z + o[0] * sz + o[2] * dz;
      const gy = VM.hM(...VM.Mm(bx, bz)) * U + 120, tgtY = Math.max(gy, fly.y + o[1] + Math.sin(fly.t * 2 + i) * 8);
      const py = b.userData.y ?? tgtY, by = py + (tgtY - py) * Math.min(1, dt * 3), vy = dt > 1e-4 ? (by - py) / dt : 0; b.userData.y = by;
      /* alterna aleteo rápido (1,3 s) y planeo suave en V (0,7 s), desfasado y suavizado por pájaro (ESTUDIO-18 §5) */
      const cyc = (fly.t + b.userData.gp) % 2, glide = cyc > 1.3;
      const gK = (b.userData.g = (b.userData.g || 0) + ((glide ? 1 : 0) - (b.userData.g || 0)) * Math.min(1, dt * 8));
      const f = Math.sin(fly.t * 14 + b.userData.ph) * .9 * (1 - gK) + (.18 + Math.sin(fly.t * 3 + i) * .04) * gK;
      const pitch = .05 * (1 - gK) - .04 * gK + Math.max(-.25, Math.min(.25, vy * .0025));
      b.position.set(bx, by, bz); b.rotation.set(pitch, yaw, bank + Math.sin(fly.t * 1.1 + i) * .1); b.userData.L.rotation.z = f; b.userData.R.rotation.z = -f; });
    if (fly.t > fly.T) { fly = null; birds.forEach(b => b.visible = false); } }
  return { tick, start, get volando() { return !!fly; } };
}
