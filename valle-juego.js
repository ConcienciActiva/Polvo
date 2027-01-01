// ============================================================
//  EL VALLE COMO MUNDO: lo que necesita para existir, en un solo sitio
//  Lo usan el juego (juego.js, ?valle) y el Laboratorio (lab.js, ?lab&valle), así nunca se separan.
//    preparar(g)  → (con await, ANTES de enganchar nada al bucle) trae los módulos y los modelos de Blender
//    montar()     → (sin await) construye el valle, sus choques, la vida, la cámara y pone al alien en la loma
//    tick(dt…)    → un paso del valle cada fotograma
//  El mundo viejo del motor (index.html) aún se construye debajo; aquí se esconde (hideWorld) hasta que se quite del todo.
// ============================================================
export async function preparar(g, { gris = false } = {}) {
  const THREE = g.THREE, v = '?v=' + ((document.getElementById('verv') || {}).textContent || Date.now());
  const VLUG = gris ? null : await import('./valle-lugares.js' + v), VPLA = gris ? null : await import('./valle-planos.js' + v); const LUZ = await import('./valle-luz.js' + v), VGES = await import('./valle-gestos.js' + v), VM = await import('./valle.js' + v), VVIDA = await import('./valle-vida.js' + v), VCAMM = await import('./valle-camara.js' + v), VCIELO = await import('./valle-cielo.js' + v), VVISTA = await import('./valle-vista.js' + v), VCAL = await import('./valle-calidad.js' + v), VCREAR = await import('./valle-crear.js' + v), VTOC = await import('./valle-tocar.js' + v);
  /* retoques hechos a mano sobre el valle sembrado: los publicados y, para quien edita, su borrador */
  { const pub = await fetch('./valle-retoques.json' + v).then(r => r.ok ? r.json() : []).catch(() => []), lab = new URLSearchParams(location.search).has('lab'); window.__retoques = Array.isArray(pub) ? pub : []; window.__borrador = VCREAR.admin() && !lab ? VCREAR.leerBorrador() : []; }
  const MODS = gris ? null : await VVIDA.cargar(THREE).catch(e => { console.warn('valle: sin modelos de Blender', e); return null; });
  /* la manada nueva (valle-ciervo.js): más grande y con zancada de verdad, así que también anda más ligera */
  if (!gris) await import('./valle-fauna.js' + v).then(F => F.manada(THREE, g, new URLSearchParams(location.search).has('ligero') || !!window.__LIGERO || matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600, v)).then(c => { window.__ciervos = c; if (g.DTUNE) Object.assign(g.DTUNE, { vWalk: 30, vCalm: 66, vFlee: 175 }); }).catch(e => console.warn('valle: ciervos de antes', e));
  const P = g.P, cam = g.cam, ANI = g.ANI, KEEP = new Set();
  /* esconder lo del mundo viejo (lo que no sea del valle, el alien, las luces o los ciervos) */
  const hideWorld = () => { for (const o of g.scene.children) { if (KEEP.has(o) || o.userData.keep || o === g.AL.root || o.isLight || o.isCamera) continue; if (ANI.list.some(a => a.m === o)) continue; if (o.visible) o.visible = false; } };
  /* el bucle de ciervos: cuatro claros de la pradera y la vega */
  const SPOTS = [[-540, 750], [210, 930], [600, 1050], [-120, 1110]].map(([x, z]) => ({ x, z }));
  const route = (ax, az, bx, bz) => { const out = [], n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 40));
    for (let i = 0; i <= n; i++) { let x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      for (const o of g.OBJ) { const dx = x - o.x, dz = z - o.y, d = Math.hypot(dx, dz), rr = o.r + 30; if (d < rr) { const k = d > .1 ? rr / d : 1; x = o.x + dx * k; z = o.y + dz * k + (d > .1 ? 0 : rr); } }
      out.push([x, z]); } return out; };
  let LEGS = null; const legs = () => LEGS || (LEGS = SPOTS.map((p, i) => { const q = SPOTS[(i + 1) % SPOTS.length]; return route(p.x, p.z, q.x, q.z); }));
  function herd(kinds = window.__ciervos ? window.__ciervos.tipos : ['doe', 'doe', 'fawn', 'buck'], x = -240, z = 900) { let j = 0, bd = 1e9; SPOTS.forEach((p, k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; j = k; } });
    const h = g.aniSpawn({ path: route(x, z, SPOTS[j].x, SPOTS[j].z), home: { spots: SPOTS, legs: legs(), tgt: j, loop: 1, next: rutina }, kinds }); if (h) h.toSpot = true; return h; }
  /* rutina de la manada (ESTUDIO-6 §6.1, Alba / BotW): al alba y al atardecer bajan al vado a beber; a mediodía se echan a la sombra
     de la ceiba; el resto del día pasean el bucle de la pradera. index.html llama a next() cada vez que la guía acaba su camino */
  const AGUA = VM.W(103, 95), SOMBRA = VM.W(43, 73.5);
  const goal = () => { const H = g.__dayH ? g.__dayH() : 9; if ((H >= 6 && H < 9) || (H >= 17.5 && H < 19.5)) return { x: AGUA[0], z: AGUA[1], stay: 'drink' };
    if (H >= 11.5 && H < 15.5) return { x: SOMBRA[0], z: SOMBRA[1], stay: 'rest' }; return null; };
  function rutina(x, z, H) { const G = goal();
    if (G) { if (Math.hypot(G.x - x, G.z - z) < 140) return { path: [[x, z], [x + 4, z + 4]], stay: G.stay }; return { path: route(x, z, G.x, G.z) }; }
    const s = SPOTS[H.tgt]; if (Math.hypot(s.x - x, s.z - z) < 140) { const p = legs()[H.tgt]; H.tgt = (H.tgt + 1) % SPOTS.length; return { path: p }; }
    let j = 0, bd = 1e9; SPOTS.forEach((p, k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; j = k; } }); H.tgt = j; return { path: route(x, z, SPOTS[j].x, SPOTS[j].z) }; }
  const BOX = 2500;

  function montar() {
    /* vaciar lo viejo: ciervos, choques y lo que se ve */
    for (const h of ANI.herds) for (const a of h.list) a.m.parent && a.m.parent.remove(a.m);
    ANI.herds.length = 0; ANI.list.length = 0; ANI.home = []; ANI.cd = 1e9;
    hideWorld(); g.OBJ.splice(0); g.DNAV.b = null; if (g.NAV) g.NAV.ok = false;
    g.camera.far = 26000; g.camera.updateProjectionMatrix();   /* que llegue al cielo y a las cordilleras del fondo */
    window.__zoomLim = [Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches ? .52 : .45, 1.65];   /* ni tan lejos que se vean los bordes ni tan cerca que se pierda el sitio */
    const VB = VM.build(THREE, g.scene, { vivo: !gris }); KEEP.add(VB.group);
    const VIDA = gris ? null : VVIDA.vida(THREE, g, VM, VB.group, MODS);
    window.__curiosos = VIDA && VIDA.BUGS && VIDA.BUGS.curiosos;   /* el alien mira a los bichos cercanos (index.html: curiosidad) */
    g.__dayH = () => VIDA ? VIDA.DAY.h : 9;
    /* para el sonido de fondo (index.html sndStep): cuánto se oye el río y cuánto es de noche */
    window.__ambiente = (X, Z) => { const [x, y] = VM.Mm(X, Z), R = VM._.riverD(x, y), d = Math.max(0, R.d - VM._.riverW(R.x));
      const s = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      return { agua: 1 - s(1.5, 16, d), noche: VIDA ? VIDA.NIGHT.value : 0 }; };
    /* luz: filo de sol en la nave y resplandores de noche (faroles de corcho, tocones con brasa, la cúpula de la nave y la boca de las hormigas) */
    if (VB.ship) VB.ship.traverse(o => [].concat(o.material || []).forEach(LUZ.filo));
    const RES = VIDA ? LUZ.resplandor(THREE, VB.group, [...(VIDA.SPOTS.corcho || []).map(s => [s.X, s.Y + 62 * s.k, s.Z, 0x3fd8c0, 170 * s.k]), ...(VIDA.SPOTS.quemado || []).map(s => [s.X, s.Y + 26 * s.k, s.Z, 0xff7a2e, 95 * s.k]), (([X, Z]) => [X, VM.h(X, Z) + 70, Z, 0xffc070, 420])(VM.SHIPW), (([X, Z]) => [X, VM.h(X, Z) + 40, Z, 0x49dcc4, 330])(VM.W(127.5, 84))]) : null; let resT = 0; if (RES) RES.paso = dt => RES.tick(resT += dt, VIDA.NIGHT.value);
    const GES = VIDA ? VGES.gestos({ THREE, g, G: VIDA.CIE, V: VM, SPOTS: VIDA.SPOTS, LOW: VIDA.LOW, uGA: g.GRASS.u.uGA, uGD: g.GRASS.u.uGD }) : null;
    const VCAM = VIDA ? VCAMM.camara({ g, V: VM, SPOTS: VIDA.SPOTS, COL: VB.COL }) : null;
    g.OBJ.push(...VB.COL); if (VIDA) g.OBJ.push(...VIDA.OBJS); g.DNAV.b = null; if (g.NAV) g.NAV.ok = false;
    window.__labH = (x, z) => VM.h(x, z);
    window.__suelo = VM.suelo; window.__aguaY = (x, z) => VM.aguaY(x, z); setTimeout(() => { const g = window.__game; if (g && g.findPath && g.NAV && !g.NAV.ok) g.findPath(g.P.x, g.P.y, g.P.x + 30, g.P.y); }, 900);   /* la rejilla de caminos se prepara al entrar, no en el primer toque */   /* la lámina de agua (ríos y charcas) está a WL metros */   /* qué se pisa (polvo, salpicaduras, sonido, velocidad): valle.js soilAt */   /* la altura del suelo para el motor (hgt): la del valle (el Laboratorio le suma sus piezas) */
    g.setWalk(3000); window.__walkFix = VM.fix; window.__walkBlocked = VM.blocked; window.__walkProbe = VM.probe; window.__tallGrass = (x, z) => VM.tall(x, z);
    [P.x, P.y] = VM.START; P.tx = P.x; P.ty = P.y; P.path = null; P.act = null; P.freeze = 0; cam.x = P.x; cam.y = P.y;
    const CIELO = VIDA ? VCIELO.cielo({ THREE, g, VM, parent: VB.group }) : null;   /* cotorras de paso */
    const VISTA = !gris ? VVISTA.vista({ THREE, g, VM, VCAM }) : null;   /* 👁 normal · observar · primera persona */
    const CALI = VISTA && VCAM && !new URLSearchParams(location.search).has('lab') ? VCAL.calidad({ g, VCAM, VISTA }) : null;   /* ⚙ cámara y calidad */
    const M = { GES, RES, VB, VIDA, VCAM, CIELO, VISTA, CALI }; M.CREAR = CALI ? VCREAR.crear({ g, VM, M }) : null;   /* 🛠 modo Crear (administradores) */
    M.LUG = VLUG && VIDA && VCAM ? VLUG.lugares({ VPLA, THREE, g, VM, M, LUZ, hideWorld, LOW: VIDA.LOW }) : null;   /* la cueva y el hoyo */
    M.TOC = CALI ? VTOC.tocar({ THREE, g, VM, VIDA, GES, M }) : null;   /* tocar las plantas */
    return M; }

  /* que nada se salga del valle ni se quede dentro de una pared */
  function clamp() { const c = v => Math.max(-BOX, Math.min(BOX, v));
    if (Math.abs(P.x) > BOX || Math.abs(P.y) > BOX) { P.x = c(P.x); P.y = c(P.y); } if (Math.abs(P.tx) > BOX || Math.abs(P.ty) > BOX) { P.tx = c(P.tx); P.ty = c(P.ty); P.path = null; }
    /* ciervos: si pisan donde no se puede, se deslizan por el borde (vuelven sólo en el eje que choca) en vez de saltar con fix() */
    for (const a of ANI.list) { a.x = c(a.x); a.z = c(a.z);
      if (VM.blocked(a.x, a.z)) { const fx = a._fx, fz = a._fz;
        if (fx === undefined || Math.hypot(a.x - fx, a.z - fz) > 60) [a.x, a.z] = VM.fix(a.x, a.z);
        else if (!VM.blocked(a.x, fz)) a.z = fz; else if (!VM.blocked(fx, a.z)) a.x = fx; else { a.x = fx; a.z = fz; } }
      a._fx = a.x; a._fz = a.z; } }

  let sweep = 0;
  /* vida lejana (ESTUDIO-6 §6.2): un pez sube en la poza honda cada 12–22 s y deja su círculo (y a veces un saltito con gotas) */
  const POZA = VM.W(57, 104); let pezT = 8, pez2 = -1;
  function peces(dt) { if (!g.ripple || Math.hypot(P.x - POZA[0], P.y - POZA[1]) > 1800) return;
    if ((pezT -= dt) < 0) { pezT = 12 + Math.random() * 10; const a = Math.random() * 6.283, r = Math.random() * 70, x = POZA[0] + Math.cos(a) * r, z = POZA[1] + Math.sin(a) * r;
      if (VM.suelo(x, z).id !== 'agua') return; g.ripple(x, z, false); pez2 = .35; peces.at = [x, z];
      if (Math.random() < .35 && g.puff) g.puff(x, VM._.WL * 30, z, 1, .45); }
    if (pez2 > 0 && (pez2 -= dt) <= 0) g.ripple(peces.at[0] + 6, peces.at[1] - 4, false); }
  /* un paso del valle. M = lo que devolvió montar(); o.spec: la cámara libre del Laboratorio (foco y distancia) */
  /* (ESTUDIO-11 §2.4 y §2.6) el paseo tiene ritmo: bajo las copas el alien se refresca (un -10 % más frío; sol → sombra → sol),
     y en los 5 balcones del valle, si se para un momento, se vuelve a mirar el paisaje (en el valle el alien no habla: lo dice con la mirada) */
  const BALC = [[26.5, 47.5, 4, 85, 62], [36.5, 73.5, 4, 28, 76], [57.5, 99.5, 4, 57, 105], [66, 39, 4, 70, 25], [134.5, 51.5, 4.6, 102, 72]];   /* (ESTUDIO-13) mismos que valle-vista.js */
  let shT = 0, shK = 0, mats = null; const TINT = new THREE.Color(), RIM = { value: new THREE.Color(0, 0, 0) }, RW = new THREE.Color(0xffb861), RN = new THREE.Color(0x84a6ff); let quieto = 0;
  function paseo(M, dt) {
    const T = M.VCAM && M.VCAM.TALL, AL = g.AL; if (!T || !AL) return;
    if (!mats) { mats = []; AL.root.traverse(o => { for (const m of [].concat(o.material || [])) if (m.type === 'MeshToonMaterial' && m.color && !mats.some(q => q[0] === m)) mats.push([m, m.color.clone()]); });
      /* (ESTUDIO-9 B.6.2) luz de borde: el contorno del alien se enciende cálido en la hora dorada y azulado de noche, así su silueta
         se recorta tierna a cualquier hora (de día casi nada) */
      for (const [m] of mats) { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uRim = RIM;
          sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '{float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRim*smoothstep(.25,.85,fr);}\n#include <opaque_fragment>'); };
        const pk = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ''; m.customProgramCacheKey = () => pk() + 'rim'; m.needsUpdate = true; } }
    shT -= dt; if (shT <= 0) { shT = .2; let k = 0; for (const t of T) { const d = Math.hypot(t.X - P.x, t.Z - P.y); if (d < t.r * .85) k = Math.max(k, 1 - d / (t.r * .85)); } shK = (shK * .5) + Math.min(1, k * 1.6) * .5; }
    const day = M.VIDA ? Math.max(0, Math.min(1, (M.VIDA.DAY.h - 6.5) / 1.5)) * Math.max(0, Math.min(1, (19 - M.VIDA.DAY.h) / 1.5)) : 1, kk = shK * day;
    { const h = M.VIDA ? M.VIDA.DAY.h : 12, gold = Math.max(0, 1 - Math.abs(h - 18.25) / 1.7) + Math.max(0, 1 - Math.abs(h - 6.5) / 1.4), nt = M.VIDA ? M.VIDA.NIGHT.value : 0;
      const a = .32 * Math.min(1, gold), b = .26 * nt; RIM.value.setRGB(RW.r * a + RN.r * b + .025, RW.g * a + RN.g * b + .025, RW.b * a + RN.b * b + .025); }
    for (const [m, c] of mats) { m.color.copy(c); if (kk > .01) m.color.multiply(TINT.setRGB(1 - .12 * kk, 1 - .07 * kk, 1 - .01 * kk)); }
    /* balcones */
    quieto = P.speed < 2 ? quieto + dt : 0;
    if (quieto > 1.5 && !VM.ZONA) for (let i = 0; i < BALC.length; i++) { const [bx, by, r, lx, ly] = BALC[i], [X, Z] = VM.W(bx, by); if (Math.hypot(X - P.x, Z - P.y) < r * 30) {
      const [LX, LZ] = VM.W(lx, ly); if (!P.glance) P.glance = { a: Math.atan2(-(LX - P.x), LZ - P.y), t: 3 }; break; } }
  }
  const ENV = { night: 0, gold: 0, sunC: new THREE.Color(0xfff4d2), ga: 0, gdx: .917, gdz: .4 }; let sunL = null;
  function tick(M, dt, rdt, o = {}) { clamp(); const otro = M.LUG && M.LUG.id !== 'valle'; if (M.LUG && !o.spec) M.LUG.tick(dt, rdt || dt);
    let env = null; if (M.VIDA) { if (!sunL) g.scene.traverse(q => { if (q.isDirectionalLight && q.castShadow && !sunL) sunL = q; });
      const h = M.VIDA.DAY.h; ENV.night = M.VIDA.NIGHT.value; ENV.gold = Math.min(1, Math.max(0, 1 - Math.abs(h - 18.25) / 1.4) + Math.max(0, 1 - Math.abs(h - 6.5) / 1.1)); if (sunL) ENV.sunC.copy(sunL.color);
      const gu = g.GRASS && g.GRASS.u; ENV.ga = gu ? gu.uGA.value : 0; ENV.gdx = ENV.ga > .05 ? gu.uGD.value.x : .917; ENV.gdz = ENV.ga > .05 ? gu.uGD.value.y : .4; env = ENV; }
    if (otro) VM.WATER_T.value += dt; else M.VB.tick(dt, env); const vis = M.VISTA && M.VISTA.activa; const cre = M.CREAR && M.CREAR.on; if (cre) M.CREAR.tick(rdt || dt); else if (M.VCAM && !vis) M.VCAM.tick(rdt || dt, !o.spec); if (M.VISTA && !o.spec) M.VISTA.tick(rdt || dt);
    if (M.VIDA) M.VIDA.tick(dt, o.spec ? o.focus : { x: P.x, z: P.y });
    if (!otro) peces(dt); if (!o.spec) paseo(M, dt); if (M.CALI && rdt) M.CALI.mide(rdt);
    if (M.RES) M.RES.paso(dt); if (M.GES) M.GES.tick(dt); if (M.VIDA && M.VIDA.J) M.VIDA.J.vibra(dt); if (M.TOC && !o.spec) M.TOC.tick(dt);
    if (M.CIELO && !otro) M.CIELO.tick(dt, M.VIDA.DAY.h);
    const f = g.scene.fog; if (f) { const fo = !o.spec && window.__fondoCam && !window.__vistaCam; f.near = o.spec ? Math.max(2600, Math.round(o.dist * .8 + 1500)) : fo ? 1300 + (M.VIDA ? LUZ.neblina(M.VIDA.DAY.h) : 0) : 2600; f.far = o.spec ? f.near + 9000 : fo ? 6800 : 5600; }
    if (f && otro && M.LUG.fog) M.LUG.fog(f);
    if ((sweep -= rdt || dt) < 0) { sweep = .5; hideWorld(); } }

  return { VM, MODS, KEEP, hideWorld, montar, tick, clamp, herd, SPOTS, legs, route, BOX };
}
