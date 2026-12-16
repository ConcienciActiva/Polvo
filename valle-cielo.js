// ============================================================
//  EL CIELO DEL VALLE: vida que pasa lejos (ESTUDIO-6 §6.2, A Short Hike / Alba)
//  Una bandada de 5–7 cotorras cruza alta sobre el valle cada 45–80 s de día (6:30–18:30), en cuña suelta, batiendo
//  las alas a destiempo y con un par de graznidos lejanos. Cada pájaro es un cuerpecito y dos alas planas (3 mallas).
// ============================================================
export function cielo({ THREE, g, VM, parent }) {
  const U = 30, P = g.P, R = (a, b) => a + Math.random() * (b - a);
  const mBody = new THREE.MeshLambertMaterial({ color: 0x3f9e4a }), mWing = new THREE.MeshLambertMaterial({ color: 0x2c7f3c, side: THREE.DoubleSide }),
    mHead = new THREE.MeshLambertMaterial({ color: 0xd9574a });   /* la cotorra cubana: verde, alas más oscuras y la cara roja */
  const gBody = new THREE.CapsuleGeometry(.09 * U, .26 * U, 3, 6).rotateX(Math.PI / 2), gHead = new THREE.SphereGeometry(.085 * U, 6, 5),
    gWing = (() => { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.12 * U, 0, 0, .14 * U, .46 * U, 0, -.06 * U], 3)); w.computeVertexNormals(); return w; })();
  const N = 7, birds = [];
  for (let i = 0; i < N; i++) { const b = new THREE.Group(); b.add(new THREE.Mesh(gBody, mBody)); const hd = new THREE.Mesh(gHead, mHead); hd.position.z = .2 * U; b.add(hd);
    const L = new THREE.Mesh(gWing, mWing), Rw = new THREE.Mesh(gWing, mWing); Rw.scale.x = -1; b.add(L, Rw); b.userData = { L, R: Rw, ph: Math.random() * 6.3, off: [0, 0, 0] };
    b.scale.setScalar(1.6); b.visible = false; b.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); parent.add(b); birds.push(b); }
  let next = R(12, 25), fly = null;
  const day = h => h > 6.5 && h < 18.5;
  const cd = new THREE.Vector3();
  function start() { const n = 5 + (Math.random() * 3 | 0), a = Math.random() * Math.PI * 2, D = 4200, side = R(-250, 250), H = R(380, 520);
    /* lo alto se ve corrido hacia arriba en la pantalla: para que la bandada pase *por encima* del alien, su camino va adelantado
       hacia la cámara lo que sube (H / tan de la elevación de la cámara) */
    g.camera.getWorldDirection(cd); const hl = Math.hypot(cd.x, cd.z) || 1, el = Math.atan2(-cd.y, hl), k = H / Math.max(.3, Math.tan(el));
    const dx = Math.cos(a), dz = Math.sin(a), cx = P.x - cd.x / hl * k - dz * side, cz = P.y - cd.z / hl * k + dx * side;
    fly = { x: cx - dx * D, z: cz - dz * D, dx, dz, t: 0, T: 2 * D / 300, n, y: VM.hM(...VM.Mm(P.x, P.y)) * U + H };
    birds.forEach((b, i) => { b.visible = i < n; b.userData.off = [-(i % 2 ? 1 : -1) * Math.ceil(i / 2) * R(40, 60), R(-25, 25), -Math.ceil(i / 2) * R(45, 70)]; });
    if (g.squawk) { g.squawk(); setTimeout(() => g.squawk && g.squawk(), R(1500, 3200)); } }
  function tick(dt, h) {
    if (!fly) { if (day(h) && (next -= dt) < 0) { next = R(45, 80); start(); } return; }
    fly.t += dt; const s = fly.t * 300, x0 = fly.x + fly.dx * s, z0 = fly.z + fly.dz * s, yaw = Math.atan2(fly.dx, fly.dz);
    birds.forEach((b, i) => { if (!b.visible) return; const o = b.userData.off, sx = Math.cos(yaw), sz = -Math.sin(yaw);
      b.position.set(x0 + o[0] * sx + o[2] * fly.dx + Math.sin(fly.t * 1.3 + i) * 6, fly.y + o[1] + Math.sin(fly.t * 2 + i) * 8, z0 + o[0] * sz + o[2] * fly.dz);
      b.rotation.set(0, yaw, Math.sin(fly.t * 1.1 + i) * .12); const f = Math.sin(fly.t * 14 + b.userData.ph) * .9; b.userData.L.rotation.z = f; b.userData.R.rotation.z = -f; });
    if (fly.t > fly.T) { fly = null; birds.forEach(b => b.visible = false); } }
  return { tick, start, get volando() { return !!fly; } };
}
