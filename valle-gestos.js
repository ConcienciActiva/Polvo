// ============================================================
//  EL VALLE CONTESTA: al pasar corriendo entre flores saltan pétalos; al pasar bajo un árbol caen hojas; con la ráfaga se
//  sueltan de las copas y bajan meciéndose hasta posarse en el suelo o en el agua (el río se las lleva).
//  Todo es un solo dibujo (InstancedMesh). SPOTS puede cambiar al entrar en otro lugar (lugar()).
// ============================================================
const FLOR = { mari: [30, [0xfbf6ea, 0xf3ead2, 0xf7e7a2]], flor: [9, [0xf6d25c, 0xf4efe2, 0xeec0d2]], brom: [12, [0xe0693c, 0xe8894a]] };
const COPA = { bosque: [150, 95, [0x7fae45, 0x8fbb4e, 0xc9a94a]], yag: [220, 120, [0xa9b98a, 0xc7cbb4, 0x8a9a5a]], ceiba: [330, 230, [0x7fae45, 0xd2b04c, 0x9cbc58]], bambu: [230, 90, [0xc3cf62, 0xa9c050]], odre: [170, 90, [0x86a84c, 0xb9a34a]] };
export function gestos({ THREE, g, G, V, SPOTS, LOW, uGA, uGD }) {
  const N = LOW ? 40 : 110, U = 30, P = g.P, geo = new THREE.BufferGeometry(), o = new THREE.Object3D(), cc = new THREE.Color(), pick = a => a[Math.random() * a.length | 0], R = (a, b) => a + Math.random() * (b - a);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, .5, .16, -.1, 0, 0, 1, -.5, .16, -.1, 0, .05, 0], 3)); geo.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]); geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x24241a }), N), A = []; im.frustumCulled = false; im.receiveShadow = true; G.add(im);
  for (let i = 0; i < N; i++) { A.push({ v: 0, t: 0 }); o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cc.setHex(0xffffff)); }
  let k = 0, T = 0, Tg = 0, vivas = 0, t = 0, D = [];
  function lugar(S) { D = []; for (const key in S) { const f = FLOR[key], c = COPA[key]; if (!f && !c) continue; for (const s of S[key]) D.push({ s, key, f, c, r: f ? (key === 'flor' ? 15 : 22) * s.k : c[1] * s.k, q: 0 }); } for (const a of A) a.v = 0; }
  function suelta(x, y, z, col, r, vx, vy, vz) { const i = k++ % N, a = A[i]; Object.assign(a, { v: 1, t: 0, x, y, z, vx, vy, vz, r, p: Math.random() * 6.28, w: R(.8, 1.5), s: 0, yaw: Math.random() * 6.28 }); im.setColorAt(i, cc.setHex(col)); im.instanceColor.needsUpdate = true; }
  function deCopa(d, n) { const { s, c } = d; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * c[1] * s.k * .7; suelta(s.X + Math.cos(a) * r, s.Y + c[0] * s.k * R(.75, 1.05), s.Z + Math.sin(a) * r, pick(c[2]), R(3.2, 5), 0, -6, 0); } }
  function tick(dt) { t += dt; const ga = uGA.value;
    if ((T -= dt) < 0) { T = .1; if (P.speed > 22) for (const d of D) { const dx = d.s.X - P.x, dz = d.s.Z - P.y; if (Math.abs(dx) > d.r || Math.abs(dz) > d.r || dx * dx + dz * dz > d.r * d.r || t < d.q) continue;
        if (d.f) { d.q = t + 1.6; const n = P.speed > 70 ? 5 : 2, fx = -Math.sin(P.yaw), fz = Math.cos(P.yaw); for (let i = 0; i < n; i++) suelta(d.s.X + R(-7, 7), d.s.Y + d.f[0] * d.s.k * R(.7, 1.1), d.s.Z + R(-7, 7), pick(d.f[1]), d.key === 'flor' ? 1.7 : 2.6, fx * P.speed * R(.2, .5) + R(-14, 14), R(16, 38), fz * P.speed * R(.2, .5) + R(-14, 14)); }
        else if (P.speed > 60) { d.q = t + 2.4; deCopa(d, 2); } } }
    if (ga > .45 && (Tg -= dt) < 0) { Tg = LOW ? .5 : .22; for (let v = 0; v < 12; v++) { const d = pick(D); if (d && d.c && Math.hypot(d.s.X - P.x, d.s.Z - P.y) < 1100) { deCopa(d, 1); break; } } }
    vivas = 0; const wx = uGD.value.x * ga * 62 + 9, wz = uGD.value.y * ga * 62 + 4;
    for (let i = 0; i < N; i++) { const a = A[i]; if (!a.v) continue; a.t += dt; vivas++;
      if (!a.s) { const e = Math.min(1, dt * 1.7); a.vx += (wx + Math.sin(a.t * 2.3 * a.w + a.p) * 20 - a.vx) * e; a.vz += (wz + Math.cos(a.t * 2 * a.w + a.p) * 20 - a.vz) * e; a.vy += (-24 - 9 * Math.cos(a.t * 4.6 * a.w + a.p) - a.vy) * e; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
        const h = g.hgt(a.x, a.z), agua = window.__suelo && a.y < h + 60 && window.__suelo(a.x, a.z).id === 'agua', y = agua ? window.__aguaY(a.x, a.z) : h; if (a.y < y + .8) { a.y = y + .8; a.s = a.t; a.agua = agua; if (agua && g.ripple) g.ripple(a.x, a.z, false); } }
      else if (a.agua) a.x += 15 * dt;
      const fin = a.s ? Math.max(0, 1 - Math.max(0, a.t - a.s - 4) / 1.5) : Math.min(1, a.t * 5); if (a.s && fin <= 0 || a.t > 24) { a.v = 0; }
      o.position.set(a.x, a.y, a.z); if (a.s) o.rotation.set(.12, a.yaw, .1); else { a.yaw += dt * a.w * 1.4; o.rotation.set(Math.sin(a.t * 4.6 * a.w + a.p) * .9, a.yaw, Math.cos(a.t * 3.7 * a.w + a.p) * .7); } o.scale.setScalar(a.v ? a.r * fin : 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.visible = vivas > 0; if (vivas) im.instanceMatrix.needsUpdate = true; }
  lugar(SPOTS); return { tick, lugar, suelta, deCopa: (s, n) => { const d = D.find(q => q.s === s && q.c); if (d) deCopa(d, n); }, im, get vivas() { return vivas; } };
}
