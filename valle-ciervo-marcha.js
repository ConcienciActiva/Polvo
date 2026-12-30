// ============================================================
//  LA MARCHA DEL CIERVO — andar, trotar, galopar y saltar como un cérvido de verdad (Conciencia, 2026-12-30)
//  Unidades «de esqueleto»: la cruz está a 14,6 (≈ 1,2 m) → 1 m ≈ 12,2 unidades. fase 0 = pisa la mano trasera izquierda.
//  · PASO     lateral de cuatro tiempos (trasera, delantera del mismo lado, y al otro lado); siempre 2 o 3 pies en el suelo.
//  · TROTE    pares en diagonal con dos vuelos cortos por ciclo.
//  · GALOPE   rotatorio (trasera izq, trasera der, delantera der, delantera izq): vuelo estirado tras el empuje y vuelo recogido tras las manos.
//  · SALTO    nace del galope: se agacha, empujan las dos traseras, vuelo balístico (la altura fija el tiempo), caen las manos y absorben.
//  Anatomía: al apoyar, la rodilla delantera va bloqueada; detrás, babilla y corvejón se doblan juntos; el casco tiene su propia articulación y sale de punta.
//  El pie que apoya queda clavado en el mundo. Estudio: fondo-ia/ciervo/ESTUDIO-MARCHA.md
// ============================================================
const PI = Math.PI, P2 = 2 * PI, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, fr = v => v - Math.floor(v);
const sm = (c, t, k, dt) => c + (t - c) * (1 - Math.exp(-k * dt));
const bp = (k, p) => k <= 0 || k >= 1 ? 0 : k < p ? sst(0, p, k) : 1 - sst(p, 1, k);
const cur = (K, k) => { if (k <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (k <= K[i][0]) return lerp(K[i - 1][1], K[i][1], sst(K[i - 1][0], K[i][0], k)); return K[K.length - 1][1]; };
/* patas: 0 delantera izq · 1 delantera der · 2 trasera izq · 3 trasera der */
export const MARCHAS = {
  paso: { off: [.23, .73, 0, .5], duty: [.62, .62, .64, .64], L: v => 10 + .55 * v, alza: [1.5, 1.05], rod: .95, casco: 1, carga: .16, alto: -.75, ancho: .8 },
  trote: { off: [.5, 0, 0, .5], duty: [.4, .4, .41, .41], L: v => 13 + .32 * v, alza: [3, 2.1], rod: 1.45, casco: 1.25, carga: .4, alto: -.9, ancho: .72 },
  galope: { off: [.55, .46, 0, .07], duty: [.21, .21, .22, .22], L: v => 27 + .25 * v, alza: [3.6, 2.5], rod: 1.7, casco: 1.45, carga: .6, alto: -1.35, ancho: .62 },
};
const G3 = [MARCHAS.paso, MARCHAS.trote, MARCHAS.galope], DESPEGA = .29, ATERRIZA = .46, GRAV = 125, EMPUJE = .16;
export const CASCO = .53, CUARTILLA = .72;   /* la cuartilla (1,25) se reparte: hueso y casco */

export function marcha(THREE) { const A = new THREE.Vector3(), B = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
  const spr = (a, k, t, w, z, dt) => { if (a[k] === undefined) { a[k] = t; a[k + 'V'] = 0; } const n = Math.ceil(dt * w / .5) || 1, h = dt / n; for (let i = 0; i < n; i++) { a[k + 'V'] += ((t - a[k]) * w * w - 2 * z * w * a[k + 'V']) * h; a[k] += a[k + 'V'] * h; } return a[k]; };
  /* babilla y corvejón van unidos: buscar cuánto se doblan para que la cadena mida d */
  const TRAS = (l, b) => { const c = -cl(1.001 + .95 * (b - 1.784), .3, 2.6), z = -Math.sin(b) * l[1] - Math.sin(b + c) * l[2], y = -l[0] - Math.cos(b) * l[1] - Math.cos(b + c) * l[2]; return [c, z, y]; };
  return function pose(a, dt) { const alt = a.suelo, u = a.u, s = a.s, v = a.sp / s, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), rx = fz, rz = -fx, mv = sst(.4, 5, v), tq = Math.sqrt(4.85 / s), vn = v / tq, gr = GRAV * tq * tq; /* tq: el pequeño da la zancada más deprisa (∝ 1/√tamaño) */ if (!(dt > 0)) return;
    /* ---- qué marcha toca: con histéresis, y el cambio dura medio ciclo ---- */
    const g0 = a.mar || 0; a.mar = vn > (g0 === 2 ? 52 : 62) ? 2 : vn > (g0 >= 1 ? 21 : 26) ? 1 : 0; const W = a.gw; for (let i = 0; i < 3; i++) W[i] = sm(W[i], a.mar === i ? 1 : 0, 6.5, dt); const wt = W[0] + W[1] + W[2]; const mix = f => (W[0] * f(G3[0]) + W[1] * f(G3[1]) + W[2] * f(G3[2])) / wt, wp = W[0] / wt, wq = W[1] / wt, gal = W[2] / wt;
    const Lz = mix(g => g.L(vn)), hz = v / Lz; let ph = a.ph;
    /* desfase de cada pata: por el camino corto del círculo */
    if (!a.of) a.of = G3[a.mar].off.slice(); a.of.forEach((o, i) => { let d = (a.sl && a.sl.f < 2 && i !== 1 ? [.5, 0, 0, .02][i] : G3[a.mar].off[i]) - o; d -= Math.round(d); a.of[i] = o + d * (1 - Math.exp(-7 * dt)); });
    /* ---- salto: se pide con a.salta = altura; espera a que las traseras empujen ---- */
    if (a.salta && !a.sl && gal > .85 && ph > .74 && ph < .9) { a.sl = { H: a.salta, T: 2 * Math.sqrt(2 * a.salta / gr), u: 0, f: 0, hz }; a.salta = 0; }
    const S = a.sl; let dph = hz * dt; if (S && S.f === 1) dph = (ATERRIZA - DESPEGA) / S.T * dt; const p0 = ph; ph = a.ph = fr(ph + dph);
    if (S) { if (!S.f && p0 < DESPEGA && ph >= DESPEGA) S.f = 1; if (S.f === 1) { S.u = cl((ph - DESPEGA) / (ATERRIZA - DESPEGA)); if (ph >= ATERRIZA) { S.f = 2; S.u = 1; a.ldV = -7; a.aterriza = 1; } } if (S.f === 2 && ph > .74) a.sl = null; }
    const vuela = S && S.f === 1, su = vuela ? S.u : 0, v0 = S ? 4 * S.H / S.T : 0, y0 = S ? v0 * EMPUJE / S.hz / 2 : 0, ball = vuela ? 4 * S.H * su * (1 - su) : 0,
      /* empuje y recepción: el cuerpo acelera antes de despegar y frena al caer, sin saltos de velocidad */
      ys = !S ? 0 : vuela ? y0 + ball : S.f ? y0 * (1 - cl((ph - ATERRIZA) / EMPUJE)) ** 2 : ph < DESPEGA ? y0 * cl((ph - DESPEGA + EMPUJE) / EMPUJE) ** 2 : 0, yMano = !S ? 0 : vuela ? ball + y0 * (1 - su) : S.f ? 0 : ys, yPie = !S ? 0 : vuela ? ball + y0 * su : S.f ? ys : 0, prep = S && !S.f ? 1 : 0;

    /* ---- pies ---- */
    const D = i => S && S.f < 2 && i > 1 ? .28 : mix(g => g.duty[i]), ex = 1 - .35 * (1 - mv), anc = lerp(1, mix(g => g.ancho), mv), acel = a.ac = sm(a.ac || 0, (a.sp - (a.sp0 ?? a.sp)) / s / dt, 7, dt); a.sp0 = a.sp;
    const neu = i => { const l = u.legs[i]; return [(i % 2 ? -1 : 1) * Math.abs(l.x0) * .92 * anc, l.front ? lerp(3.7, 4.4, mv) + 1.4 * a.gz + .7 * gal : -4.6 + 1.5 * gal]; };
    const rel = (x, z) => { const X = (x - a.x) / s, Z = (z - a.z) / s; return [X * rx + Z * rz, X * fx + Z * fz]; }, mun = (x, z) => [a.x + (x * rx + z * fx) * s, a.z + (x * rz + z * fz) * s];
    for (const [i, l] of u.legs.entries()) if (l.x0 === undefined) { l.x0 = l.L.position.x; l.b0 = l.L.position.clone(); }
    if (!a.ft) a.ft = u.legs.map((l, i) => { const [x, z] = neu(i), w = mun(x, z); return { x: w[0], z: w[1], sw: 0, k: 0, st: .4, y: 0, r: [x, z] }; });
    let nsw = a.ft.reduce((c, f) => c + f.sw, 0);
    a.ft.forEach((f, i) => { const d = D(i), c = d * Lz * mv, p = fr(ph - a.of[i]), n = neu(i), r = rel(f.x, f.z), mueve = v > 1.2;
      if (!f.sw) { const lejos = r[1] - n[1] < -c / 2 - 2.2, err = Math.hypot(r[0] - n[0], r[1] - n[1]); let va = 0; if (vuela || (prep && i > 1 && ph < DESPEGA && ph > .15 && f.falta > .12)) va = 1; else if (mueve) va = (p >= d && p < d + .5 * (1 - d) && f.t > .05) || (lejos && nsw < 3) || (f.falta > .04 && r[1] < n[1]) /* si la pata ya no llega, despega */; else va = !nsw && err > .9; f.t = (f.t || 0) + dt; if (va) { f.sw = 1; f.k = 0; f.t = 0; f.r0 = r; f.h0 = f.h || 0; f.p0 = f.pa ?? -.42; nsw++; } }
      if (f.sw) { const rate = mueve ? dph / dt / (1 - d) : 0, kp = p >= d ? (p - d) / (1 - d) : 1; f.k += mueve ? Math.max(0, dph / (1 - d) + (vuela ? 0 : (kp - f.k) * 9 * dt * (Math.abs(kp - f.k) < .6 ? 1 : .3))) : dt * 2.7; if (rate < 1.6 && mueve && v < 4) f.k += dt * 1.2;
        const k = cl(f.k), z1 = n[1] + c / 2 * (1 + .06 * gal), x1 = n[0], k2 = k * k, k3 = k2 * k, m = -.5 * c * (1 - .5 * Math.abs(prep)); const e = 3 * k2 - 2 * k3;
        f.r = [lerp(f.r0[0], x1, e), (2 * k3 - 3 * k2 + 1) * f.r0[1] + (k3 - 2 * k2 + k) * m + e * z1 + (k3 - k2) * m]; const w = mun(f.r[0], f.r[1]); f.x = w[0]; f.z = w[1]; f.y = (i < 2 ? mix(g => g.alza[0]) : mix(g => g.alza[1])) * lerp(.55, 1, mv) * bp(k, i < 2 ? .42 : .4); if (k >= 1 && !vuela) { f.sw = 0; f.t = 0; f.y = 0; f.piso = 1; } }
      else { f.r = r; f.y = 0; } const sp = f.sw ? 0 : mueve ? cl(p / d) : .4; f.st = f.sw ? 0 : f.t < .08 ? cl(sp, 0, .3) : sm(f.st, sp, 30, dt); });

    /* ---- cuerpo ---- */
    const gy = a.ft.map(f => alt(f.x, f.z)), yF = (gy[0] + gy[1]) / 2, yH = (gy[2] + gy[3]) / 2; spr(a, 'by', Math.min((yF + yH) / 2, alt(a.x, a.z)), 16, .8, dt); const slope = Math.atan2(yH - yF, 9.3 * s);
    spr(a, 'ld', prep ? -1.3 * sst(.76, 1.2, ph < .5 ? ph + 1 : ph) : 0, 15, .62, dt); spr(a, 'bh', lerp(-.8, mix(g => g.alto), mv), 9, 1, dt);
    const c4 = q => Math.cos(2 * P2 * (ph - q)), yc = mv * (.24 * wp * c4(.04)), yh = mv * (.24 * wp * c4(.31)), quieto = vuela ? Math.sin(PI * su) : 0;
    const yb = a.bh + a.ld + ys + mv * (wq * -.95 * c4(.2) + gal * .75 * c4(.375) * (1 - quieto)) + (yc + yh) / 2;
    spr(a, 'ls', vuela ? lerp(-.4, .34, sst(.05, .95, su)) : prep ? .1 : 0, 17, .9, dt);
    const pit = slope + mv * (gal * -.13 * Math.sin(P2 * (ph - .05)) * (vuela ? .2 : 1)) + (yh - yc) / 9.3 + a.ls + cl(-acel * .0016, -.1, .13) + .08 * a.gz;
    spr(a, 'roll', cl(-a.yr * v * .012, -.24, .24) + (1 - mv) * .015 * Math.sin(a.t * .6 + a.ph0 || 0), 9, .8, dt); const rol = a.roll + mv * wp * .035 * Math.sin(P2 * (ph - .06));
    a.m.position.set(a.x, a.by + ys * 0, a.z); a.m.rotation.y = a.yaw; u.b.rotation.set(pit, 0, rol); u.b.position.set(11.2 * Math.sin(rol) * .8, yb + 11.2 * (1 - Math.cos(pit)), -11.2 * Math.sin(pit));
    /* columna: se arquea al recoger y se estira al empujar; al andar serpentea */
    const fl = mv * gal * (.02 + .19 * Math.cos(P2 * (ph + .08))) * (vuela ? 0 : 1) + (vuela ? lerp(-.17, .15, sst(.25, 1, su)) : 0); spr(a, 'fl', fl, 30, .9, dt); spr(a, 'bd', cl(a.yr * .06, -.14, .14), 10, .8, dt); const ser = mv * wp * .055 * Math.sin(P2 * (ph + .02));
    u.chest.position.y = 11.2 + (yc - yh) * .25; u.chest.rotation.set(a.fl * .55, a.bd - ser * .6, -rol * .35); u.hips.rotation.set(-a.fl, -a.bd + ser, mv * wp * -.05 * Math.sin(P2 * (ph - .06)));
    a.br = (a.br || 0) + dt * (1.5 + 4.5 * (a.fat = sm(a.fat || 0, gal, gal > .5 ? .25 : .08, dt))); const brz = Math.sin(a.br); u.lung.scale.set(1 + .018 * brz * (1 + a.fat), 1 + .028 * brz * (1 + a.fat), 1);
    a.m.updateWorldMatrix(true, false); a.m.updateMatrixWorld(true);

    /* ---- patas ---- */
    const rod = mix(g => g.rod), hm = mix(g => g.casco), car = mix(g => g.carga);
    u.legs.forEach((l, i) => { const f = a.ft[i], del = l.front, k = cl(f.k), n = neu(i), psi = pit + (del ? u.chest : u.hips).rotation.x, [l0, l1, l2] = l.len;
      /* casco y cuartilla: carga, sale de punta, se pliega y vuelve plano */
      const am = lerp(.6, 1, mv), sal = mv * lerp(.45, .75, 1 - wp); let h, pa; if (f.sw) { h = cur([[0, f.h0], [.3, hm * am], [.8, -.1 * mv], [1, 0]], k); pa = cur([[0, f.p0], [.32, (del ? 1.2 : 1.05) * hm * .85 * am], [.82, -.3], [1, -.42]], k); } else { const q = f.st; h = sal * sst(.7, 1, q); pa = -.42 - mv * car * Math.sin(PI * cl(q / .85)) + (.42 + .15) * mv * sst(.7, 1, q); }
      let kap = del ? .1 + (f.sw ? rod * am * bp(cl(k / .94), .44) : .12 * mv * sst(.8, 1, f.st)) : 0, yy = f.y; f.pat = i === 0 && a.stomp > 0 && (a.alT || 0) > 1.8 ? Math.max(0, Math.sin(a.stomp * 9)) : 0; if (f.pat) { yy += 1.8 * f.pat; kap += 1 * f.pat; pa += .7 * f.pat; h += .6 * f.pat; }
      if (vuela && f.sw) { const t = del ? bp(cl(su / .8), .4) : bp(cl((su - .2) / .8), .5); yy += (del ? 4.6 : 3) * t; kap += del ? 1.15 * t : 0; pa += .5 * t; h += .5 * t; if (!del) f.zx = -2.2 * bp(su, .3); } else f.zx = 0;
      f.h = h; f.pa = pa;
      /* escápula: se desliza con la mano */
      const re = cl((f.r[1] - n[1]) / 6, -1.2, 1.2) * mv; if (del) l.L.position.set(l.b0.x, l.b0.y - .3 * Math.abs(re), l.b0.z + lerp(1, 1.5, gal) * re);
      const par = l.L.parent; A.set(f.x + fx * (f.zx || 0) * s, gy[i] + (yy + (f.sw ? (del ? yMano : yPie) : 0)) * s, f.z + fz * (f.zx || 0) * s); par.updateWorldMatrix(false, false); par.worldToLocal(A); const R = l.L.position, dx = A.x - R.x, dy = A.y - R.y; let z = A.z - R.z, y = dy < 0 ? -Math.hypot(dx, dy) : dy; const ab = cl(Math.atan2(dx, -dy), -.35, .35);
      const ox = .4 - .4 * Math.cos(h) + CASCO * Math.sin(h), oy = .4 * Math.sin(h) + CASCO * Math.cos(h), cp = Math.cos(psi), sp = Math.sin(psi); z += ox * cp - oy * sp; y += ox * sp + oy * cp;   /* del suelo a la articulación del casco */
      const pl = pa - psi; z += Math.sin(pl) * CUARTILLA; y += Math.cos(pl) * CUARTILLA;   /* y de ahí al menudillo */
      let d = Math.hypot(z, y), t0 = Math.atan2(-z, -y), p1, p2, p3;
      if (del) { let E = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(kap)); E = cl(E, Math.max(d - l0 + .04, 2), l1 + l2 - .002); d = cl(d, Math.abs(E - l0) + .02, E + l0 - .02); kap = Math.acos(cl((E * E - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)); p1 = t0 + Math.acos(cl((l0 * l0 + d * d - E * E) / (2 * l0 * d), -1, 1)); const e = Math.atan2(-(z * d / Math.hypot(z, y) + Math.sin(p1) * l0), -(y * d / Math.hypot(z, y) + Math.cos(p1) * l0)); p2 = e - Math.atan2(l2 * Math.sin(kap), l1 + l2 * Math.cos(kap)); p3 = p2 + kap; }
      else { let lo = .3, hi = 2.95; for (let q = 0; q < 16; q++) { const m = (lo + hi) / 2, [, Z, Y] = TRAS(l.len, m); Math.hypot(Z, Y) > d ? lo = m : hi = m; } const b = (lo + hi) / 2, [c, Z, Y] = TRAS(l.len, b); p1 = t0 - Math.atan2(-Z, -Y); p2 = p1 + b; p3 = p2 + c; }
      f.falta = Math.abs(d - Math.hypot(z, y)); l.L.rotation.set(p1, 0, ab); l.j2.rotation.x = p2 - p1; l.j3.rotation.x = p3 - p2; l.j4.rotation.x = pl - p3; if (l.j5) l.j5.rotation.x = h - psi - pl; });

    /* ---- cuello y cabeza: el cuello absorbe el vaivén y la mirada va estable ---- */
    a.alT = a.al > 0 ? (a.alT || 0) + dt : 0; const feint = a.alT > .8 && a.alT < 1.7 ? Math.sin(PI * (a.alT - .8) / .9) ** 2 : 0; let nT = a.al > 0 ? .3 : lerp(.78, .86 * wp + .72 * wq + 1.02 * gal, mv) - (S ? .16 : 0); nT += (2.5 - nT) * Math.max(a.gz, feint * .75) + a.gz * (a.mzc = sm(a.mzc || 0, a.mzd || 0, 5, dt)); spr(a, 'nk', nT, a.al > 0 ? 9 : a.gz > .5 ? 4.5 : 6, .85, dt);
    A.copy(u.neck.position).applyMatrix4(u.chest.matrixWorld); const yp = (A.y - a.by) / s - (S ? ys : 0); a.ypm = sm(a.ypm ?? yp, yp, lerp(8, 2.2, mv), dt); const psi = pit - slope + u.chest.rotation.x, th = a.nk + mv * .72 * (yp - a.ypm) / (7.3 * Math.max(.5, Math.sin(a.nk))) + mv * wp * .05 * Math.cos(2 * P2 * (ph - .33));
    u.neck.rotation.x = th - psi * (1 - a.gz); a.look = sm(a.look, a.al > 0 ? a.lookT : 0, a.al > 0 ? 6 : 2.5, dt); a.ant = sm(a.ant || 0, cl((a.dyw || 0) * .45, -.5, .5), 6, dt);
    const mas = a.gz > .8 ? .06 * Math.sin((a.t + a.ph * 12) * 8.5) * cl(1.6 * Math.sin(a.t * .7) + .3) : 0; u.head.rotation.x = .2 + .1 * a.nk + .95 * a.gz + mas - .06 * gal - th; u.neck.rotation.y = a.look * .6 + a.ant * .6 + mv * wp * .4 * ser; u.head.rotation.y = a.look * .45 + a.ant * .4; u.neck.rotation.z = -a.bd * .8 - rol * .6;
    u.neck.updateWorldMatrix(false, true); u.head.getWorldPosition(B); a.hp = [B.x, B.z]; B.set(0, -.05, 4.9); u.head.localToWorld(B); a.mzd = cl(cl((B.y - (alt(B.x, B.z) + .3 * s)) / (7 * s), -.35, .35) + (a.mzc || 0), -.4, .35);
    /* orejas y cola: con inercia; al correr, atrás y en bandera */
    a.earC -= dt; if (a.earC < 0) { a.earC = rnd(.8, 3.5); a.earI = Math.random() * 2 | 0; a.earK = .3; a.earV = rnd(-.7, .5); } a.earK = Math.max(0, a.earK - dt); u.ears.forEach((e, i) => { e.rotation.x = spr(a, 'ea' + i, a.flee ? -.75 : a.al > 0 ? .5 : (a.earK > 0 && a.earI === i ? a.earV : .05 - .25 * wq * mv), a.earK > 0 ? 26 : 14, .38, dt); });
    a.tf -= dt; if (a.tf < 0) a.tf = rnd(1.5, 5); const fq = a.tf < .35 ? Math.sin(a.tf * 40) * .35 : 0; u.tail.rotation.x = spr(a, 'tl', a.flee ? 2.3 : a.al > 0 ? .7 + fq : .15 + fq + .25 * wq * mv + a.gz * .1 * Math.sin(a.t * 3), a.flee ? 11 : 8, .4, dt) + mv * gal * .12 * Math.sin(P2 * (ph - .5));
    if (u.vida) u.vida(a, dt); }; }
