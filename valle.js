// ============================================================
//  VALLE DEL SURCO — maqueta en gris (blockout) del Escenario 1
//  Se abre con ?lab&valle. Diseño: fondo-ia/ESCENARIO-1.md y escenario-1-mapa.svg
//  Coordenadas del diseño en metros: x de 0 (oeste) a 160 (este), y de 0 (norte) a 110 (sur).
//  En el mundo: 1 m = 30 unidades, el centro del valle (80, 55) es el origen.
// ============================================================
const NAVE = await import('./valle-nave.js' + new URL(import.meta.url).search);   /* misma versión que este archivo */
const MON = await import('./valle-montes.js' + new URL(import.meta.url).search);
const U = 30, CX = 80, CY = 55;
export const W = (x, y) => [(x - CX) * U, (y - CY) * U];        // metros del mapa → mundo (x, z)
export const Mm = (X, Z) => [X / U + CX, Z / U + CY];           // mundo → metros del mapa
const sst = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- piezas del relieve (en metros) ---------- */
const FUR = { ax: 28, ay: 42, bx: 88, by: 62 };                 // surco: de la entrada a la nave
const SHIP = { x: 95, y: 66 }, SHIP_DY = -5;
const RIVER = [[-20, 104], [0, 106], [20, 101.5], [40, 107], [60, 107.5], [80, 102], [100, 99.5], [120, 103.5], [140, 103], [160, 100], [185, 101]];
const WL = -0.8;                                                 // nivel del agua (m)
const ISLET = { x: 120, y: 105.6, rx: 5.5, ry: 1.9 };
const MOG = [ { n: 'grande', x: 70, y: 4, a: 47, b: 19, p: 4, H: 35, s: 1 },
              { n: 'pequeño', x: 147, y: 38, a: 16, b: 27, p: 3, H: 20, s: 7 } ];
const PED = { ax: 122.5, ay: 64.5, bx: 135, by: 52, w: 3.4, n: 6, st: 1.1 };   // pedrera: 6 piedras de 1,1 m talladas en la roca
const MIRA = { x: 137, y: 50, r: 4.6, h: 1 + 6 * 1.1 };
/* (#4 ESTUDIO-10) bajada en bucle del Mirador: cornisa natural por la cara sur del mogote pequeño hacia la torre de hormigas */
const BAJ = { pts: [[137.5, 53.2], [140.8, 59], [140.2, 66.2], [134.2, 73.8]], w: 2.2 };
const BAJ_L = (() => { const L = [0]; for (let i = 1; i < BAJ.pts.length; i++) L.push(L[i - 1] + Math.hypot(BAJ.pts[i][0] - BAJ.pts[i - 1][0], BAJ.pts[i][1] - BAJ.pts[i - 1][1])); return L; })();
const inPed = (x, y) => { const s = segD(x, y, PED.ax, PED.ay, PED.bx, PED.by); return s.t >= 0 && s.t <= 1 && s.d < PED.w ? s : null; };
function bajAt(x, y) { let best = null;
  for (let i = 0; i < BAJ.pts.length - 1; i++) { const [ax, ay] = BAJ.pts[i], [bx, by] = BAJ.pts[i + 1], s = segD(x, y, ax, ay, bx, by);
    const tc = Math.max(0, Math.min(1, s.t)); if (!best || s.d < best.d) best = { d: s.d, t: (BAJ_L[i] + tc * (BAJ_L[i + 1] - BAJ_L[i])) / BAJ_L[BAJ_L.length - 1] }; }
  return best; }
const inBaj = (x, y) => { const b = bajAt(x, y); return b && b.d < BAJ.w ? b : null; };
const DOL = { x: 29, y: 80, rx: 14, ry: 16, d: 4 };
/* ---- lo que explica el terreno (ver fondo-ia/ESCENARIO-1-POR-QUE.md) ---- */
const GULLY = [46, 84, 97];                                       // cañadas en la cara sur del mogote grande: por ahí baja el agua cuando llueve
const FANS = GULLY.map(x => ({ x, y: 25.5, r: 4.2 }));           // y deja abanicos de tierra y piedra al pie (más húmedos: helechos y bambú)
const ARROYO = [[33.5, 99.4], [36, 101.6], [38.6, 104.2]];       // resurgencia: el agua que se traga la dolina vuelve a salir aquí y baja al río
const SINK = { x: 29.5, y: 83.5, r: 2.6 };                        // sumidero en el fondo de la dolina: la charca se va por aquí
const SPRING = { x: 27, y: 66.4 };                                // manantial en la pared norte de la dolina (cascadita)
const TRAILS = [ [[60, 82], [70, 87], [82, 92.5], [94, 96], [104, 97.5]],   // vereda de la manada: de la pradera al vado a beber
                 [[56, 80], [48, 76], [41.5, 72]],                           // de la pradera a la sombra de la ceiba
                 [[62, 84], [52, 86], [44, 84]] ];                           // a la rampa suave de la dolina (agua y hierba tierna)
/* SENDEROS entre lugares (ESTUDIO-24, tanda 3): solo tierra pisada, sin cavar. No entran en trailD a propósito: el sembrado
   de plantas depende de él y cambiaría de sitio todo el valle */
const SENDAS = [ [[100, 68], [105.5, 67], [111, 68.2], [117, 67.6], [122, 65.2]],                       // de la nave a la pedrera del mirador
                 [[92.5, 70.5], [89, 75], [84, 78.5], [78.5, 82.5], [73, 87.6]],                          // de la nave a la pradera
                 [[104, 96.5], [108.5, 91.5], [115, 89.6], [121.5, 88], [124.6, 82], [124.2, 74], [122.6, 66]],   // del vado a las hormigas y a la pedrera
                 [[65.4, 52.2], [66.9, 49.2], [69.4, 45], [70.2, 39], [71, 33], [70, 27.5]] ];                        // del surco a la cueva
const ANTS = [[127.5, 84], [122, 80], [116, 76.5], [112.5, 74.5]];   // las hormigas van al cráter: allí hay metal caliente y tornillos
const TALL = [ { x: 60, y: 80, rx: 8.75, ry: 3.75 }, { x: 82.5, y: 88.75, rx: 7.5, ry: 3.25 }, { x: 48.75, y: 92.5, rx: 6.25, ry: 2.75 } ];

function segD(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = Math.max(-.2, Math.min(1.2, ((px - ax) * dx + (py - ay) * dy) / L2));
  const qx = ax + dx * Math.max(0, Math.min(1, t)), qy = ay + dy * Math.max(0, Math.min(1, t)); return { d: Math.hypot(px - qx, py - qy), t }; }
function riverD(x, y) { let best = 1e9, bx = 0; for (let i = 0; i < RIVER.length - 1; i++) { const [ax, ay] = RIVER[i], [cx, cy] = RIVER[i + 1], s = segD(x, y, ax, ay, cx, cy);
  if (s.d < best) { best = s.d; bx = lerp(ax, cx, Math.max(0, Math.min(1, s.t))); } } return { d: best, x: bx }; }
const riverW = x => 4.5 + 3.2 * Math.exp(-(((x - 116) / 9) ** 2));
/* altura (y del mapa) de la línea central del río en x: para saber de qué orilla es un punto */
const riverY = x => { for (let i = 0; i < RIVER.length - 1; i++) { const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1]; if (x >= ax && x <= bx) return lerp(ay, by, (x - ax) / (bx - ax)); } return 103; };
const riverDepth = x => { let d = 2.4; d = lerp(d, .45, sst(97, 102, x) * (1 - sst(121, 127, x)));   /* el vado llega hasta el islote: antes se quedaba corto y no se podía subir */ d = lerp(d, 4, sst(46, 52, x) * (1 - sst(64, 70, x))); return d; };
/* cumbres redondas (como en Viñales): por detrás del borde de la pared la montaña sigue subiendo en dos o tres domos */
function cumbre(m, x, y, q) { const p = Math.max(0, Math.min(1, (.97 - q) / .8)), u = Math.pow(1 - (1 - p) ** 2.2, .8); if (u <= 0) return 0; const G2 = m.n === 'grande'; let k = G2 ? .62 + .38 * Math.sin(x * .085 + 1.9) : .8 + .2 * Math.sin(y * .16 + .6); if (G2) for (const gx of GULLY) k *= 1 - .45 * Math.exp(-(((x - gx) / 6) ** 2)); return m.H * (G2 ? .8 : .95) * u * k * (.92 + .1 * Math.sin(x * .5 + y * .3) * Math.sin(y * .43)); }
function mogQ(m, x, y) { const dx = (x - m.x) / m.a, dy = (y - m.y) / m.b, ang = Math.atan2(dy, dx);
  let q = Math.pow(Math.abs(dx) ** m.p + Math.abs(dy) ** m.p, 1 / m.p) * (1 + .035 * Math.sin(ang * 7 + m.s) + .025 * Math.sin(ang * 13 + 1 + m.s));
  if (m.n === 'grande' && y > m.y) for (const gx of GULLY) q *= 1 + .3 * Math.exp(-(((x - gx) / 2.4) ** 2)) * sst(m.y, m.y + m.b * .55, y);   // cañadas: la pared se abre en V y entra hacia dentro (se puede asomar uno)
  return q; }
function polyD(x, y, P) { let b = 1e9, tt = 0; for (let i = 0; i < P.length - 1; i++) { const s = segD(x, y, ...P[i], ...P[i + 1]); if (s.d < b) { b = s.d; tt = s.t; } } return b; }
/* humedad 0..1: cerca del río, del arroyo, en la dolina y en los abanicos de las cañadas; el prado del este es el más seco */
function moist(x, y) { const R = riverD(x, y); let m = Math.exp(-Math.max(0, R.d - riverW(R.x)) / 7);
  m = Math.max(m, Math.exp(-polyD(x, y, ARROYO) / 4) * .9); const dq = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); m = Math.max(m, (1 - sst(.8, 1.25, dq)) * .95);
  for (const F of FANS) m = Math.max(m, Math.exp(-((Math.hypot(x - F.x, y - F.y) / (F.r * 1.6)) ** 2)) * .8);
  m = Math.max(m, .3 * (1 - x / 160)); return Math.min(1, m); }
const inRect = (x, y) => x > 0 && x < 160 && y > 0 && y < 112;
const marabu = (x, y) => { if (!inRect(x, y)) return 1; const w = 8 + 1.2 * Math.sin(y * .7) + .8 * Math.sin(y * 1.9);
  if (x < w) return 1; if (x > 160 - w + 1 && y < 98) return 1; if (y < 6 + Math.sin(x * .9) && (x < 22 || x > 116)) return 1; if (x > 116 && x < 133 && y < 15) return 1; return 0; };
/* cuánto se adentra un punto en el marabú (m, 0 fuera, hasta 6): el borde se espesa y oscurece hacia fuera (ESTUDIO-6 §3.1) */
/* lo mismo pero continuo (m, negativo fuera): para que la ladera del borde suba lisa, sin escalones */
const maraD = (x, y) => { const w = 8 + 1.2 * Math.sin(y * .7) + .8 * Math.sin(y * 1.9); let d = Math.max(w - x, -y, x - 160, y - 112);
  if (y < 98) d = Math.max(d, x - (161 - w)); else d = Math.max(d, Math.min(x - (161 - w), 98 - y));
  if (x < 22 || x > 116) d = Math.max(d, Math.min(6 + Math.sin(x * .9) - y, x < 22 ? 22 - x : x - 116));
  d = Math.max(d, Math.min(15 - y, x - 116, 133 - x)); return d; };
const maraDepth = (x, y) => { if (!marabu(x, y)) return 0; for (let r = 1; r <= 6; r++) for (let a = 0; a < 8; a++) if (!marabu(x + Math.cos(a * .785) * r, y + Math.sin(a * .785) * r)) return r - .5; return 6; };

/* altura del suelo, en metros, sin el agua */
/* OTROS LUGARES (valle-lugares.js): mientras el alien está en la cueva o en el hoyo, el relieve, los choques y el suelo son los de allí */
export let ZONA = null; export const zona = z => { ZONA = z || null; };
export function hM(x, y) { if (ZONA) return ZONA.hM(x, y);
  let h = 2 * (1 - x / 160) + .35 * Math.sin(x * .21) * Math.cos(y * .17) + .2 * Math.sin(x * .5 + y * .3);
  /* llegada (ESTUDIO-10 #1): naces en una hondonada suave y delante, al este, un hombro alargado tapa el valle; al coronarlo
     (5–6 pasos) se abre de golpe: el surco rojo, la nave humeando, la ceiba y el mogote grande */
  h += 1.6 * Math.exp(-((x - 18) ** 2 + (y - 45) ** 2) / (2 * 9 ** 2));
  h += 2.4 * Math.exp(-(((x - 25.5) / 2.6) ** 2 + ((y - 47) / 5) ** 2) / 2);
  /* el valle en cuenco (#8): el marabú sube en ladera suave hacia la selva, sin bordillo; ya empieza a subir 2 m antes del borde */
  { const md = maraD(x, y); if (md > -2) h += 2.4 * sst(-2, 6, md); }
  /* surco: se hunde poco a poco; a los lados, alas de tierra levantada; delante de la nave, el montón que empujó */
  { const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by), t = Math.max(0, Math.min(1, s.t)), w = 2 + 2.2 * t, dep = 1.5 * sst(0, .6, t) + .25;
    if (s.t > -.05 && s.t < 1.05) { h -= dep * (1 - sst(0, w * 1.9, s.d));                  /* bordes suaves (~23°): se entra y se sale andando */
      if (s.d > w * 1.5 && s.d < w * 3.2) h += .6 * Math.sin(Math.PI * (s.d - w * 1.5) / (1.7 * w)) * sst(.15, .5, t); } }
  { const dx = FUR.bx - FUR.ax, dy = FUR.by - FUR.ay, L = Math.hypot(dx, dy), cx = FUR.bx + dx / L * 9, cy = FUR.by + dy / L * 9; h += 2.2 * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * 3.2 ** 2)); }
  { const r = Math.hypot(x - 112, y - 74); if (r < 3) h -= 1.5 * (1 - (r / 3) ** 2); h += .5 * Math.exp(-((r - 3.3) ** 2) / .6); }   // cráter pequeño
  /* (ESTUDIO-10 #2) dos lomas medianas que rompen la vista (regla del triángulo): hay que subirlas o rodearlas para ver qué esconden.
     La del norte, entre el surco y el mogote, tapa a medias la boca de la cueva; la del este tapa la base de la torre de hormigas
     y deja asomar solo las chimeneas. Suaves (<15°), se caminan enteras */
  { const g = (cx, cy, rx, ry, A) => A * Math.exp(-2 * (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) / 1.21);
    h += g(66, 40, 10, 6, 2.4) + g(108, 86, 9, 6, 2.1); }
  /* (#3) la ceiba sobre un zócalo ancho y llano arriba (un nido con vista a tres lados) y una lengua al borde de la dolina:
     el balcón natural para asomarse a la cascadita antes de bajar por la rampa */
  { const r = Math.hypot(x - 40, y - 70); h += 1.5 * (1 - sst(6, 11, r));
    const q = Math.hypot((x - 35.5) / 4.5, (y - 73.5) / 3.2); h += 1.2 * (1 - sst(.6, 1.2, q)); }
  /* (#7) terraza de vega: antes del río el suelo baja un escalón suave; arriba la pradera seca, abajo la vega húmeda del río */
  if (x > 46) h -= .75 * sst(87, 92, y) * sst(46, 52, x);
  /* dolina: cuenco hundido, pared empinada al oeste y rampa suave al este */
  { const dx = (x - DOL.x) / DOL.rx, dy = (y - DOL.y) / DOL.ry, q = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), rim = .1 + .68 * Math.max(0, Math.cos(ang - .35)) ** 2 + .6 * Math.max(0, Math.cos(ang - 2.05)) ** 5, qs = Math.max(0, Math.min(1, (q - 1 + rim) / rim)), ks = sst(.2, .5, rim);   /* dos rampas: al este, ancha, y al sur, hacia el río */
    if (q < 1.05) h -= DOL.d * (1 - lerp(sst(0, 1, qs), .75 * qs + .25 * sst(0, 1, qs), ks)); }
  { const d = polyD(x, y, ARROYO); if (d < 1.6) h -= .45 * (1 - (d / 1.6) ** 2); }                                          // arroyo de la resurgencia
  { const r = Math.hypot(x - SINK.x, y - SINK.y); if (r < SINK.r) h -= 1.1 * (1 - (r / SINK.r) ** 2); }                     // sumidero
  for (const T of TRAILS) { const d = polyD(x, y, T); if (d < .9) h -= .1 * (1 - d / .9); }                                // veredas pisadas
  const hBase = h;   /* altura del valle antes de mogotes (para la bajada en bucle del Mirador) */
  /* mogotes: paredes casi verticales y cima redondeada; pedrera al pie del grande, junto a la cueva */
  for (const m of MOG) { const q = mogQ(m, x, y); if (q < 1) { let top = m.H * (.82 + .18 * Math.sqrt(Math.max(0, 1 - q * q)));
      if (m.n === 'grande' && y > m.y) for (const gx of GULLY) top *= 1 - .45 * Math.exp(-(((x - gx) / 4.5) ** 2)) * sst(m.y - 4, m.y + m.b * .9, y);   /* la cañada baja desde la cima en V */ top += cumbre(m, x, y, q); h = lerp(h, top, sst(1.0, .975, q)); }
    /* talud: la pared se desmorona y al pie queda una rampa de piedras (más grande junto a la cueva) */
    if (q >= 1) { const d = (q - 1) * Math.min(m.a, m.b), W0 = m.n === 'grande' && x > 54 && x < 88 ? 6.5 : 4.5, H0 = m.n === 'grande' && x > 54 && x < 88 ? 2.2 : 1.4;
      if (d < W0) h += H0 * (1 - d / W0) ** 1.7 * (.7 + .3 * Math.sin(x * 2.1) * Math.sin(y * 1.7)); } }
  /* (#6 ESTUDIO-10) abanicos de las cañadas: cauce seco excavado (-0,5 m) entre dos hombros de piedra (+0,8 m) — compresión al pie del paredón */
  for (const F of FANS) { const ax = Math.abs(x - F.x), dy = Math.abs(y - (F.y + .8));
    if (ax < 7.5 && dy < 6.2) { const ly = 1 - sst(1.4, 6.2, dy);
      h += (-.5 * (1 - sst(0, 2.5, ax)) + .8 * Math.exp(-(((ax - 3.8) / 1.75) ** 2))) * ly; } }
  /* pedrera del mirador: repisas que se trepan (cada una ~1,8 m), la repisa del mirador y su bajada en bucle por la cornisa sur */
  { const s = inPed(x, y); if (s) h = 1 + Math.min(PED.n - 1, Math.floor(s.t * PED.n)) * PED.st; }
  { const b = bajAt(x, y); if (b && b.d < BAJ.w + 2.4 && !inPed(x, y)) {
      const u = Math.max(0, Math.min(1, (b.t - .06) / .92)), ramp = lerp(MIRA.h, hBase, u);
      h = b.d < BAJ.w ? ramp : lerp(ramp, h, sst(BAJ.w, BAJ.w + 2.4, b.d)); } }
  { const r = Math.hypot(x - MIRA.x, y - MIRA.y); if (r < MIRA.r) h = MIRA.h; }
  /* río: cauce con orillas, vado poco hondo, poza muy honda e islote de grava */
  { const R = riverD(x, y), w = riverW(R.x); if (R.d < w + 9) { const norte = y < riverY(R.x), rep = norte ? sst(43, 47, R.x) * (1 - sst(69, 73, R.x)) : 0;   /* repisa bajo el agua: por la orilla de la poza se camina con el agua a la rodilla */
      let hondo = riverDepth(R.x) * Math.max(0, 1 - (R.d / w) ** 2) ** .72; if (rep > 0) hondo = lerp(hondo, Math.min(hondo, .3 * sst(w, w - .9, R.d) + 5 * sst(w - 2, w - 3.1, R.d)), rep); const bed = WL - hondo;   /* entra tendido en el agua: hay orilla llana donde se ve el fondo */
      /* (#5) el terreno explica el río: en el vado la orilla baja en playa tendida y somera (invita a cruzar al islote);
         en la poza honda, la orilla norte es un barranco de caliza de ~2 m sobre el agua: frena y regala un balcón para mirar los peces */
      const kv = sst(97, 101, R.x) * (1 - sst(114, 118, R.x)), north = norte, kp = north ? sst(51.5, 53, R.x) * (1 - sst(61, 62.5, R.x)) : 0, kb = north ? Math.max(sst(38, 44, R.x) * (1 - sst(51, 52.5, R.x)), sst(61.5, 63, R.x) * (1 - sst(74, 80, R.x))) : 0;   /* el barranco queda en el medio, como balcón; a cada lado, una playa para bajar */
      let hb = lerp(Math.min(h, WL + .4), h, sst(w - .4, w + 3.5, R.d));
      if (kv > 0) hb = lerp(hb, lerp(Math.min(h, WL + .15), h, sst(w - .6, w + 7, R.d) ** 1.4), kv);
      if (kb > 0) hb = lerp(hb, lerp(Math.min(h, WL + .12), h, sst(w - .6, w + 7.5, R.d)), kb);
      if (kp > 0 && R.d >= w - .2) { const top = Math.max(h, WL + 2.3), hc = R.d < w + .7 ? lerp(WL + .1, top, sst(w - .2, w + .7, R.d)) : lerp(top, h, sst(w + 5, w + 9, R.d)); hb = lerp(hb, hc, kp); }
      h = hb; if (R.d < w) h = Math.min(h, bed); else if (kp < 1) h = Math.min(h, lerp(WL + .01 + (R.d - w) * .5, 99, kp ** 3)); } }   /* la tierra nace a ras de agua, sin escalón: el escalón salía en dientes de sierra */
  { const q = Math.hypot((x - ISLET.x) / ISLET.rx, (y - ISLET.y) / ISLET.ry); if (q < 1) h = Math.max(h, WL + .25 * (1 - q * q) + .05); }
  if (y > 110) h += sst(110, 118, y) * 1.2;                                                     // otra orilla (selva de fondo)
  return h;
}
/* 0 = fuera, 1 = centro del sendero; el borde ondula para que no parezca una cinta */
export const senda = (x, y) => { let d = 9; for (const T of SENDAS) d = Math.min(d, polyD(x, y, T)); if (d > 2.4) return 0; d += (nz2(x * 2.3, y * 2.3) - .5) * .9; return 1 - sst(.55, 1.45, d); };
export const trailD = (x, y) => Math.min(...TRAILS.map(T => polyD(x, y, T)));
export const h = (X, Z) => { const [x, y] = Mm(X, Z); return hM(x, y) * U; };
/* lámina de agua en un punto (unidades), o -1e9 si ahí no hay: el río con sus orillas, el arroyo y la charca del fondo de la dolina.
   Antes era el nivel del río en todas partes: la dolina, que está más baja y seca, contaba como 1,8 m de agua y se caminaba a rastras */
let CHY = null;
export function aguaY(X, Z) { const [x, y] = Mm(X, Z), dx = x - SINK.x, dy = y - (SINK.y - .6); if (dx * dx + dy * dy * 1.56 < 14) return (CHY ??= hM(SINK.x, SINK.y - 3.4) + .1) * U; const R = riverD(x, y); return R.d < riverW(R.x) + 7 || polyD(x, y, ARROYO) < 2 ? WL * U : -1e9; }
export function waterDepth(x, y) { return Math.max(0, WL - hM(x, y)); }
/* ¿se puede pisar? no: fuera del valle, marabú, dentro del mogote, agua honda (más de 0,9 m) */
export function blockedM(x, y) { if (ZONA) return ZONA.blockedM(x, y); if (!inRect(x, y) || marabu(x, y)) return true;
  for (const m of MOG) if (mogQ(m, x, y) < 1 + .42 / Math.min(m.a, m.b)) {   /* 1.005 y no .985: la pared ya sube entre 1 y .985 y se trepaba (ESTUDIO-5 §3.6) */
    const r = Math.hypot(x - MIRA.x, y - MIRA.y); if (!(m.n === 'pequeño' && (r < MIRA.r || inPed(x, y) || inBaj(x, y)))) return true; }
  if (Math.hypot(x - SINK.x, y - SINK.y) < SINK.r + .4) return true;   /* la boca del sumidero */
  const R = riverD(x, y); if (R.d < riverW(R.x) + .5 && waterDepth(x, y) > .9) return true;
  if (R.x > 51.7 && R.x < 62.3 && y < riverY(R.x) && R.d > riverW(R.x) - .3 && R.d < riverW(R.x) + .8) return true;   /* el borde del barranco de la poza: no se baja de un salto */
  return false; }
export const blocked = (X, Z) => { const [x, y] = Mm(X, Z); return blockedM(x, y); };
export const tall = (X, Z) => { const [x, y] = Mm(X, Z); if (ZONA) return ZONA.tall ? ZONA.tall(x, y) : 0; let b = 0; for (const t of TALL) { const q = Math.hypot((x - t.x) / t.rx, (y - t.y) / t.ry); if (q < 1) b = Math.max(b, Math.min(1, (1 - q) * 3)); } return b; };

/* ---------- tipos de suelo (ESTUDIO-5 §1): una sola función que dice qué se pisa en cada punto ----------
   la usan el polvo y las salpicaduras de las pisadas, el sonido de los pasos y la velocidad del alien (index.html: soil()).
   snd: sonido del paso · dust: color del polvo que levanta (null = no levanta, salen hojitas) · k: velocidad · wet: salpica */
export const SOILS = {
  agua:    { id: 'agua',    snd: 'water', dust: 0xd9f4f2, k: .78, wet: 1 },
  barro:   { id: 'barro',   snd: 'mud',   dust: 0x6a5540, k: .84, wet: 1, dirt: 1 },
  arena:   { id: 'arena',   snd: 'dirt',  dust: 0xd2be94, k: .94, dirt: 1 },
  caliza:  { id: 'caliza',  snd: 'stone', dust: 0xd4cab2, k: 1 },
  piedras: { id: 'piedras', snd: 'stone', dust: 0xb2ab96, k: .95 },
  tierra:  { id: 'tierra',  snd: 'dirt',  dust: 0xc47a52, k: .97, dirt: 1 },
  vereda:  { id: 'vereda',  snd: 'dirt',  dust: 0xb8a37a, k: 1.06, dirt: 1 },
  ceniza:  { id: 'ceniza',  snd: 'dirt',  dust: 0x7a7268, k: .95, dirt: 1 },
  musgo:   { id: 'musgo',   snd: 'grass', dust: null,     k: .96 },
  alta:    { id: 'alta',    snd: 'tall',  dust: null,     k: .9 },
  hierba:  { id: 'hierba',  snd: 'grass', dust: null,     k: 1 } };
export function soilAt(x, y) {   /* x, y en metros; el orden es la prioridad (lo de arriba gana) */
  if (ZONA) return SOILS[ZONA.suelo(x, y)];
  const hh = hM(x, y), R = riverD(x, y), rw = riverW(R.x);
  if (WL - hh > .05 && R.d < rw + 2) return SOILS.agua;
  if (polyD(x, y, ARROYO) < .7) return SOILS.agua;
  if (Math.hypot(x - MIRA.x, y - MIRA.y) < MIRA.r || inPed(x, y) || inBaj(x, y)) return SOILS.caliza;
  for (const m of MOG) { const q = mogQ(m, x, y); if (q < 1) return q > .975 ? SOILS.caliza : SOILS.musgo; if (q < 1.06) return SOILS.musgo; }
  if (Math.hypot(x - SINK.x, y - SINK.y) < SINK.r + 2.2) return SOILS.barro;
  if (R.d < rw + 2.2 && R.d >= rw - .3) return (x > 96 && x < 118) || (x > 114 && y > 102) ? SOILS.arena : moist(x, y) > .72 ? SOILS.barro : SOILS.arena;
  if (polyD(x, y, ARROYO) < 1.8) return SOILS.barro;
  const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by), t = Math.max(0, Math.min(1, s.t)), w = 2 + 2.2 * t, inF = s.t > -.05 && s.t < 1.05;
  if (inF && s.d < w * 1.15) return SOILS.tierra;
  if (Math.hypot(x - 112, y - 74) < 3.3 || polyD(x, y, ANTS) < .45) return SOILS.tierra;
  if (s.t > .2 && s.t < 1.15 && s.d < 1.5 + 7 * Math.max(0, s.t - .2) && s.d >= w) return SOILS.ceniza;
  if (trailD(x, y) < .95 || senda(x, y) > .5) return SOILS.vereda;
  for (const F of FANS) if (Math.hypot(x - F.x, y - F.y) < F.r * 1.2) return SOILS.piedras;
  if (Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry) < .85) return SOILS.musgo;
  if (TALL.some(T => Math.hypot((x - T.x) / T.rx, (y - T.y) / T.ry) < 1)) return SOILS.alta;
  return SOILS.hierba; }
export const suelo = (X, Z) => { const [x, y] = Mm(X, Z); return soilAt(x, y); };   /* en coordenadas del mundo */

/* ---------- puntos de interés ---------- */
export const START = W(20, 46), SHIPW = W(SHIP.x, SHIP.y);
export const SCREWS = [[36.25, 45.5], [53.75, 50.75], [72.5, 56.5], [112.5, 72.5], [82.5, 26.25], [26.25, 67.5], [120, 105], [120, 90], [138.75, 49], [65, 81.5]];
export const HERD = [W(62, 84), W(75, 90), W(52, 88)];
export const NAMES = [ ['Empieza aquí', 20, 44], ['Surco', 55, 48], ['Nave', 95, 62], ['Cráter pequeño', 112, 70], ['Cueva', 70, 25], ['Franja de roca extraña', 47, 22],
  ['Dolina', 29, 76], ['Manantial', 27, 64.5], ['Pradera', 66, 76], ['Torre de hormigas', 127.5, 80], ['Mirador', 137, 47], ['Vado', 107, 97], ['Islote', 120, 103], ['Poza honda', 57, 104], ['El río entra en la roca', 156, 98], ['Marabú', 4, 55] ];

export const WATER_T = { value: 0 }; let AGUA_M = null; const FOAM = [];
/* el agua según la hora (ESTUDIO-9 B.2.2): valle-vida.js applyDay() pone el color del sol y la noche; [r,g,b] sin THREE aquí */
export const AGUA_U = { uWSun: { value: [1, .95, .83] }, uWN: { value: 0 }, uWSky: { value: [.6, .75, .85] }, uWZen: { value: [.3, .5, .8] }, uWDir: { value: [-.45, .8, .35] } };   /* espuma al pie de la cascadita */   /* reloj del agua (lo avanza el tick de la maqueta) */
/* ---------- construir la maqueta ---------- */
/* colores de verdad (modo vivo): suelo rojo cubano, caliza con rayas negras de escurrimiento y musgo al pie, hierba con manchas */
const nz2 = (x, y) => .5 + .25 * Math.sin(x * .37 + Math.sin(y * .23) * 2) + .25 * Math.sin(y * .41 - Math.cos(x * .19) * 2);
function natCol(c, x, y, hh) {
  const n = nz2(x, y), mix = (a, b, t) => c.setHex(a).lerp(new THREE_C().setHex(b), t);
  const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by), t = Math.max(0, Math.min(1, s.t)), w = 2 + 2.2 * t, inF = s.t > -.05 && s.t < 1.05;
  { const mo = moist(x, y); c.setHex(0xa9b45e).lerp(new THREE_C().setHex(0x6aa846), mo).lerp(new THREE_C().setHex(n > .5 ? 0x9fc761 : 0x86b552), .35); }   // hierba: seca al este, jugosa junto al agua
  if (TALL.some(T => Math.hypot((x - T.x) / T.rx, (y - T.y) / T.ry) < 1)) mix(0xa9bf5c, 0xbcc46a, n);
  { const q = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); if (q < 1) mix(0x4f8a45, 0x5f9a4c, n); }  // dolina: sombra y humedad
  if (inF && s.d < w * 3.2) { const k = 1 - sst(w * 1.2, w * 3.2, s.d); c.lerp(new THREE_C().setHex(0xa0714e), k * .5 * sst(.1, .4, t)); }   // tierra levantada
  if (s.t > .2 && s.t < 1.15 && s.d < 1.5 + 7 * Math.max(0, s.t - .2) && s.d >= w) c.lerp(new THREE_C().setHex(0x5b5046), .55);              // abanico quemado
  { const fd = s.d + (nz2(x * .7, y * .7) - .5) * .95; if (inF && fd < w * 1.35) c.lerp(new THREE_C().setHex(0xb86544).lerp(new THREE_C().setHex(0xa35a3e), n), 1 - sst(w * .85, w * 1.35, fd)); }   /* ESTUDIO-8 D / ESTUDIO-19: borde orgánico de tierra roja sin dientes de sierra */
  if (Math.hypot(x - 112, y - 74) < 3.3) mix(0xb05f40, 0x9a5238, n);
  if (marabu(x, y) && inRect(x, y)) { mix(0x5f6a3c, 0x6f7845, n); c.lerp(new THREE_C().setHex(0x324024), Math.min(1, maraDepth(x, y) / 5) * .8); }   // más hondo, más oscuro
  { const d = trailD(x, y); if (d < 1) c.lerp(new THREE_C().setHex(0x9a8a60), (1 - d) * .65); }                              // veredas
  { const k = senda(x, y); if (k > 0) c.lerp(new THREE_C().setHex(n > .5 ? 0xc0a172 : 0xb08f60), k * .9); }
  { const d = polyD(x, y, ANTS); if (d < .3) c.lerp(new THREE_C().setHex(0x6e5236), (1 - d / .3) * .7); }                     // camino de las hormigas
  for (const F of FANS) { const r = Math.hypot(x - F.x, y - F.y); if (r < F.r * 1.4) c.lerp(new THREE_C().setHex(0x8f8a62), (1 - r / (F.r * 1.4)) * .45); }
  for (const m of MOG) { const q = mogQ(m, x, y); if (q >= 1) { const d = (q - 1) * Math.min(m.a, m.b); if (d < 4) c.lerp(new THREE_C().setHex(0xb9b19c), (1 - d / 4) * .55 * (.6 + .4 * n)); } }   // talud de piedras
  { const r = Math.hypot(x - SINK.x, y - SINK.y); if (r < SINK.r + .6) c.lerp(new THREE_C().setHex(0x3c4a36), 1 - r / (SINK.r + .6)); }
  for (const m of MOG) { const q = mogQ(m, x, y); if (q < 1.0) { if (q > .975) { const st = Math.abs(Math.sin(x * 1.7 + Math.sin(y * 2.3) * 1.5)) ** 6; mix(0xe2d7c0, 0x5d626e, st * .8);   /* caliza crema-rosada con vetas pizarra azulada (no gris cemento) */
        if (m.n === 'grande') { const gd = Math.min(...GULLY.map(gx => Math.abs(x - gx))); if (gd < 5.5) c.lerp(new THREE_C().setHex(gd < 2.6 ? 0x46603a : 0x6d6f5c), (1 - gd / 5.5) * .75);
          if (x >= 38 && x <= 58 && y > m.y) { const fd = Math.abs(hh - (6.8 + .6 * Math.sin(x * .5))); if (fd < 1.6) c.lerp(new THREE_C().setHex(Math.sin(x * 3.1 + hh * 2.3) > .35 ? 0x7c463e : 0xa15d52), (1 - fd / 1.6) * .92); } } }   // cañada + franja fósil pintada en la roca (ESTUDIO-19)
      else mix(0x4c7f3d, 0x5d8f45, n); } else if (q < 1.06) c.lerp(new THREE_C().setHex(0x55803f), .6); }      // caliza con rayas; cima de bosque; musgo al pie
  { const R = riverD(x, y), rw = riverW(R.x); if (R.d < rw + 2.2 && R.d >= rw - .3) mix(0xcbb994, 0xb9a882, n); if (hh < WL + .05 && R.d < rw + 1.5) mix(0x5f8578, 0x6e9284, n); }
  if (Math.hypot(x - MIRA.x, y - MIRA.y) < MIRA.r || inPed(x, y) || inBaj(x, y)) mix(0xd2c7ae, 0xbfb398, n);
  if (!inRect(x, y)) mix(0x6f9f4c, 0x7aa852, n);
  /* AO falso horneado (ESTUDIO-9 B.1.1): oscurece hacia verde-azulado donde la luz del cielo llega menos — pie de los mogotes,
     fondo de la dolina, fondo del surco y bajo la ceiba. Da volumen de estudio sin coste */
  { let ao = 0; for (const m of MOG) { const q = mogQ(m, x, y); if (q >= 1 && q < 1.07) ao = Math.max(ao, (1 - (q - 1) / .07) * .2); }
    const qd = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); if (qd < .75) ao = Math.max(ao, (1 - qd / .75) * .16);
    if (inF && s.d < w * .7) ao = Math.max(ao, (1 - s.d / (w * .7)) * .14);
    const rc = Math.hypot(x - 40, y - 70); if (rc < 9) ao = Math.max(ao, (1 - rc / 9) * .18);
    if (ao > 0) c.lerp(new THREE_C().setHex(0x2c4a3e), ao); }
  /* orilla mojada (B.1.2): una franja oscura justo por encima del agua, para que el agua no parezca pegada encima del suelo */
  { const R = riverD(x, y), rw = riverW(R.x); if (hh > WL - .05 && hh < WL + .32 && R.d < rw + 2) c.lerp(new THREE_C().setHex(0x3e5752), .3 * (1 - (hh - WL) / .32)); }
  return c; }
let THREE_C = null;
export const _ = { maraDepth, polyD, moist, GULLY, FANS, ARROYO, SINK, SPRING, TRAILS, SENDAS, ANTS, segD, riverD, riverW, mogQ, marabu, inRect, relieve: MON.relieve, FUR, DOL, MOG, TALL, WL, MIRA, PED, inPed, SHIP, RIVER, ISLET, sst, nz2 };
export function build(THREE, scene, opts = {}) { THREE_C = THREE.Color; const VIVO = !!opts.vivo;
  /* COL: lo sólido que se construye aquí (nave, tocones, troncos tumbados, torre de hormigas), en círculos {x:X, y:Z, r} como g.OBJ */
  const COL = [], solid = (X, Z, r) => COL.push({ x: X, y: Z, r, valle: 1 });
  const G = new THREE.Group(); G.userData.keep = true; G.name = 'valle';
  const LM = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  /* suelo: rejilla de 0,66 m, colores lisos por zona, rayas cada 5 m para medir */
  const LOW = new URLSearchParams(location.search).has('ligero') || !!window.__LIGERO || matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const X0 = -3900, X1 = 3900, Z0 = -2900, Z1 = 2900, ST = LOW ? 30 : 20, nx = (X1 - X0) / ST, nz = (Z1 - Z0) / ST;
  const geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  /* debajo de las losas de la pedrera el suelo se hunde un poco: el canto que se ve es el que se trepa */
  const bs = ST / U, hSuelo = (x, y) => { const h0 = hM(x, y); if (!VIVO) return h0; const s = segD(x, y, PED.ax, PED.ay, PED.bx, PED.by); const rd = Math.abs(x - 56) < 4.2 ? riverY(x) - riverW(x) - y : 9; if ((s.d > PED.w - .1 || s.t < -.03 || s.t > .99) && !(rd > -1.1 && rd < 1.5)) return h0; let m = h0; for (const [a, b] of [[bs, 0], [-bs, 0], [0, bs], [0, -bs], [bs, bs], [-bs, -bs], [bs, -bs], [-bs, bs]]) m = Math.min(m, hM(x + a, y + b)); return m - .15; };
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const X = pos.getX(i), Z = pos.getZ(i), [x, y] = Mm(X, Z), hh = hSuelo(x, y); pos.setY(i, hh * U);
    if (VIVO) { natCol(c, x, y, hh); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; continue; }
    let k = 0xb9bdb2;
    const s = segD(x, y, FUR.ax, FUR.ay, FUR.bx, FUR.by), t = Math.max(0, Math.min(1, s.t)), w = 2 + 2.2 * t;
    if (s.t > -.05 && s.t < 1.05 && s.d < w * 2.6 && s.d >= w) k = 0xc4b0a6;
    { const ex = x - FUR.ax, ey = y - FUR.ay; const along = s.t, half = 1.5 + 7 * Math.max(0, along - .2); if (along > .2 && along < 1.15 && s.d < half && s.d >= w) k = 0xa29c96; }   // abanico quemado
    if (s.t > -.05 && s.t < 1.05 && s.d < w) k = 0xb59486;                                                                                        // tierra roja abierta
    if (Math.hypot(x - 112, y - 74) < 3.3) k = 0xb59486;
    for (const m of MOG) { const q = mogQ(m, x, y); if (q < 1.0) k = q > .975 ? 0x8a8d94 : 0xa3ab9c; }
    { const q = Math.hypot((x - DOL.x) / DOL.rx, (y - DOL.y) / DOL.ry); if (q < 1) k = 0xa6ae9f; }
    if (tall(X, Z) > 0) k = 0xcac8a4;
    if (marabu(x, y) && inRect(x, y)) k = 0x8f8b7c;
    { const R = riverD(x, y); if (hh < WL + .05 && R.d < riverW(R.x) + 1.5) k = 0x93a4a8; }
    if (Math.hypot(x - MIRA.x, y - MIRA.y) < MIRA.r || inPed(x, y)) k = 0xa9a49a;
    c.setHex(k); const grid = (Math.abs(((x % 5) + 5) % 5) < .12 || Math.abs(((y % 5) + 5) % 5) < .12) && inRect(x, y) ? .9 : 1; col[i * 3] = c.r * grid; col[i * 3 + 1] = c.g * grid; col[i * 3 + 2] = c.b * grid; }
  { const L = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) { const [x, y] = Mm(pos.getX(i), pos.getZ(i)), R = riverD(x, y); L[i] = R.d < riverW(R.x) + 3.2 ? WL - pos.getY(i) / U : -9; } geo.setAttribute('aLe', new THREE.BufferAttribute(L, 1)); }   /* hondura del lecho del río (m); fuera del río, -9 */
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  /* SUELO PULIDO (ESTUDIO-9 B.1): (a) las paredes casi verticales de los mogotes y la dolina se pintan de caliza crema con regueros
     de pizarra azulada que bajan (antes mezclaban el verde de arriba y el de abajo y salían grises-verdosas); (b) luz pintada: sombra
     fría, luz cálida, como las plantas y la hierba */
  const gm = new THREE.MeshLambertMaterial({ vertexColors: true });
  gm.onBeforeCompile = sh => {
    sh.uniforms.uT = WATER_T; sh.uniforms.uWN = AGUA_U.uWN;
    sh.vertexShader = 'attribute float aLe;varying float vLe;varying vec3 vGw;varying vec3 vGn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLe=aLe;vGw=(modelMatrix*vec4(transformed,1.)).xyz;vGn=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = 'uniform float uT;uniform float uWN;varying float vLe;varying vec3 vGw;varying vec3 vGn;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n' + MON.CALIZA + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {float kpz=1.-smoothstep(.75,1.08,length((vGw.xz-vec2(-660.,1385.))/vec2(270.,95.)));   /* el barranco de la poza también es caliza, sin esquinas a 90° (ESTUDIO-20) */
   float wall=(1.-smoothstep(mix(.38,.16,smoothstep(480.,620.,vGw.y)),mix(.62,.3+.3*gn(vGw.xz*.013),smoothstep(480.,620.,vGw.y)),normalize(vGn).y))*max(smoothstep(10.,75.,vGw.y),kpz);   /* abajo (orillas del río, pie de las paredes) sigue la hierba/musgo: sin escalones de roca en las orillas */
   if(wall>0.){vec3 cal=caliza(vGw,normalize(vGn));
     diffuseColor.rgb=mix(diffuseColor.rgb,cal,wall);}
   /* suelo pintado: manchas suaves de luz y de humedad, y pinceladas cortas de hierba; en lo alto de los mogotes, hojarasca */
   if(wall<1.){vec2 q=vGw.xz;float a=gn(q*.006),b=gn(q*.021+a*2.),c=gn(vec2(q.x*.16+q.y*.05,q.y*.055)+b*2.),verde=smoothstep(.0,.06,diffuseColor.g-diffuseColor.r);
     float alto=smoothstep(150.,260.,vGw.y);vec3 k=mix(vec3(.88,.95,.93),vec3(1.1,1.06,.93),smoothstep(.3,.7,a*.55+b*.45));k*=1.+(smoothstep(.45,.62,c)-.5)*mix(.05,.11,verde);
     k=mix(k,k*mix(vec3(.82,.86,.8),vec3(1.28,1.2,.95),smoothstep(.42,.66,b*.6+c*.4)),alto);diffuseColor.rgb*=mix(k,vec3(1.),wall);}
   /* LECHO DEL RÍO: arena con ondas, cantos redondos, matas de hierba de agua y luz que baila; tiembla un poco como visto a través del agua */
   if(vLe>-.45){float d=max(vLe,0.);vec2 q=vGw.xz;q+=vec2(sin(uT*1.3+q.y*.06),cos(uT*1.1+q.x*.05))*min(d,1.)*1.7;
     float a=gn(q*.012),b=gn(q*.045);vec3 are=mix(vec3(.62,.50,.31),vec3(.74,.63,.43),b);are*=.93+.14*smoothstep(.35,.65,sin(q.x*.1+q.y*.21+a*9.)*.5+.5);
     vec2 cq=q/15.,ci=floor(cq),cf=fract(cq);float d1=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),h=vec2(gh(ci+o),gh(ci+o+37.));float r=length((o+.18+.64*h-cf)*vec2(1.,1.25))/(.42+.4*gh(ci+o+11.));if(r<d1){d1=r;id=gh(ci+o+5.);}}
     float hay=step(id,smoothstep(.28,.72,a)*.95+.12),can=hay*(1.-smoothstep(.78,.92,d1));vec3 pie=id<.3?vec3(.50,.47,.40):id<.55?vec3(.36,.37,.35):id<.8?vec3(.60,.52,.40):vec3(.42,.33,.25);
     are*=1.-.28*hay*(1.-smoothstep(.85,1.25,d1))*(1.-can);are=mix(are,pie*(1.12-.45*d1),can);
     float hie=smoothstep(.6,.7,gn(q*.017+9.))*smoothstep(.5,.85,d);are=mix(are,mix(vec3(.10,.24,.10),vec3(.20,.38,.14),smoothstep(.3,.7,gn(vec2(q.x*.22+sin(uT*.9+q.y*.05)*.5,q.y*.05)))),hie*.85);
     are*=mix(vec3(1.),vec3(.34,.66,.60),1.-exp(-d*.95));
     vec2 cw=q*.05;float c1=abs(gn(cw+vec2(uT*.22,uT*.13))-.5),c2=abs(gn(cw*1.35+vec2(-uT*.17,uT*.2)+4.)-.5);float ca=smoothstep(.09,.0,c1+c2*.55);
     are+=vec3(.34,.33,.22)*ca*smoothstep(.03,.25,d)*exp(-d*.9)*(1.-uWN);
     float moj=smoothstep(-.42,-.02,vLe);diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(.62,.6,.56),moj*(1.-smoothstep(-.02,.02,vLe))),are,smoothstep(-.03,.05,vLe));}}`).replace('#include <opaque_fragment>', `{float litK=length(reflectedLight.directDiffuse)/max(length(diffuseColor.rgb),.02);float lk=smoothstep(.1,.5,litK);
  outgoingLight*=mix(vec3(.86,.91,1.05),vec3(1.04,1.01,.95),lk);}
  #include <opaque_fragment>`); };
  gm.customProgramCacheKey = () => 'sueloValle';
  const ground = new THREE.Mesh(geo, gm); ground.receiveShadow = true; G.add(ground);
  /* agua: una cinta a lo largo del río (y una charca en la dolina) */
  { const P = [], I = []; const pts = []; for (let i = 0; i < RIVER.length - 1; i++) for (let k = 0; k < 20; k++) { const u = k / 20; pts.push([lerp(RIVER[i][0], RIVER[i + 1][0], u), lerp(RIVER[i][1], RIVER[i + 1][1], u)]); }
    pts.push(RIVER[RIVER.length - 1]);
    /* la cinta lleva 9 puntos a lo ancho, cada uno con la hondura del agua (aD, m) y lo recorrido río abajo (aS, m):
       el sombreador pinta tres bandas de color por hondura, espuma donde se hace somero y hebras de corriente (ESTUDIO-6 §1.1–1.2) */
    const CW = LOW ? 11 : 19, D = [], S = []; let run = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx2 = -dy / L, ny2 = dx / L, w = riverW(pts[i][0]) + 1.2;
      if (i) run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      for (let c = 0; c < CW; c++) { const sg = -1 + 2 * c / (CW - 1), qx = pts[i][0] + nx2 * w * sg, qy = pts[i][1] + ny2 * w * sg, [X, Z] = W(qx, qy); P.push(X, WL * U, Z); D.push(WL - hM(qx, qy)); S.push(run); }
      if (i) for (let c = 0; c < CW - 1; c++) { const o = (i - 1) * CW + c; I.push(o, o + 1, o + CW, o + 1, o + CW + 1, o + CW); } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); wg.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); wg.setIndex(I); wg.computeVertexNormals();
    const wm = new THREE.MeshLambertMaterial({ color: 0x4fb3d1, transparent: true, opacity: .72, side: THREE.DoubleSide, depthWrite: false });
    /* AGUA (ESTUDIO-24, tanda 4): transparente en la orilla y cada vez más densa con la hondura de verdad; refleja el cielo y la arboleda
       según desde dónde se mira, destella hacia el sol y lleva una espuma fina e irregular */
    const rm = wm.clone(); rm.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uT: WATER_T }, AGUA_U);
      sh.vertexShader = 'attribute float aD;attribute float aS;varying float vD;varying float vS;varying vec3 vWw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=aD;vS=aS;vWw=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = `uniform float uT;uniform vec3 uWSun;uniform vec3 uWSky;uniform vec3 uWZen;uniform vec3 uWDir;uniform float uWN;varying float vD;varying float vS;varying vec3 vWw;
        float ah(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float an(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ah(i),ah(i+vec2(1,0)),f.x),mix(ah(i+vec2(0,1)),ah(i+vec2(1,1)),f.x),f.y);}
        float ola(vec2 q){return an(q*.028+vec2(-uT*.5,uT*.09))*.62+an(q*vec2(.06,.085)+vec2(-uT*.72,-uT*.16))*.38;}
        vec3 aRef;float aFr,aFo,aDe;\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {vec2 q=vWw.xz;float o0=ola(q);vec3 N=normalize(vec3((o0-ola(q+vec2(5.,0.)))*.62,1.,(o0-ola(q+vec2(0.,5.)))*.62));
        vec3 Vv=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):normalize(cameraPosition-vWw);
        float d=max(vD,0.),den=1.-exp(-d*.95);
        vec3 cu=mix(vec3(.24,.74,.68),vec3(.07,.48,.54),smoothstep(.15,.9,d));cu=mix(cu,vec3(.02,.24,.34),smoothstep(.9,2.6,d));
        cu*=.92+.18*smoothstep(.35,.7,o0);
        vec3 r=reflect(-Vv,N);float arb=1.-smoothstep(.2,.36,r.y+(an(vec2(q.x*.02,3.))-.5)*.16);
        vec3 cie=mix(uWSky,uWZen,smoothstep(.0,.5,r.y));aRef=mix(cie,vec3(.05,.13,.07)*(.35+.65*uWSun),arb*.72);
        aFr=min(.42,.03+.8*pow(1.-max(dot(N,Vv),0.),4.2))*smoothstep(.0,.4,d);
        /* destellos: puntitos de sol que saltan en las crestas */
        vec3 H=normalize(normalize(uWDir)+Vv);float es=pow(max(dot(normalize(vec3(N.x*2.4,1.,N.z*2.4)),H),0.),110.);aDe=smoothstep(.70,.80,an(q*vec2(.30,.42)+vec2(uT*1.1,-uT*.7)))*smoothstep(.25,.8,es*(.4+.9*an(q*.09-uT*.5)))*.8*(1.-uWN*.6);
        /* espuma: orla fina y rota en la orilla, una segunda línea que va y viene, y rizos donde el vado es somero */
        float n1=an(q*.075+vec2(-uT*.25,0.)),n2=an(q*.16+vec2(uT*.2,uT*.1)),vai=sin(uT*.9+q.x*.02)*.018;
        float fo=smoothstep(.055+.07*n1,.02+.05*n1,vD+vai);fo=max(fo,(1.-smoothstep(.0,.02,abs(vD-.15-n1*.06-vai*1.6)))*smoothstep(.45,.62,n2)*.75);
        float riz=an(vec2(vS*.8-uT*1.1,q.x*.045+q.y*.05)+n1);fo=max(fo,smoothstep(.70,.80,riz)*smoothstep(.42,.6,n2)*smoothstep(.1,.25,d)*(1.-smoothstep(.45,.7,d))*.8);
        /* hebras de corriente en lo hondo, muy suaves */
        float heb=smoothstep(.66,.8,an(vec2(vS*.16-uT*.2,(q.x*.35+q.y)*.05)));cu+=vec3(.03,.06,.06)*heb*smoothstep(.4,1.,d);
        aFo=fo*smoothstep(-.02,.015,vD);
        diffuseColor.rgb=mix(cu,vec3(.93,.95,.92),aFo);
        diffuseColor.a=max(mix(.1,.94,den),aFo*.88)*smoothstep(-.02,.02,vD);}`).replace('#include <opaque_fragment>', `{vec3 so=uWSun/max(max(uWSun.r,uWSun.g),max(uWSun.b,.01));float k=aFr*(1.-aFo),lz=dot(outgoingLight,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333)),.01);outgoingLight=mix(outgoingLight,diffuseColor.rgb*lz,.6);   /* el agua conserva su color aunque el sol sea dorado */
        outgoingLight=mix(outgoingLight,aRef,k)+so*aDe*.9*(1.-aFo);diffuseColor.a=max(diffuseColor.a,max(k,aDe));}
        #include <opaque_fragment>`); };
    rm.customProgramCacheKey = () => 'aguaValle4'; AGUA_M = rm;
    const water = new THREE.Mesh(wg, rm); water.renderOrder = 2; G.add(water);
    const pg = new THREE.CircleGeometry(3.4 * U, 28).rotateX(-Math.PI / 2); { const n = pg.attributes.position.count, D = new Float32Array(n), S = new Float32Array(n);
      for (let i = 0; i < n; i++) { const r = Math.hypot(pg.attributes.position.getX(i), pg.attributes.position.getZ(i)) / (3.4 * U); D[i] = .78 - .7 * r; S[i] = r * 3.4; }
      pg.setAttribute('aD', new THREE.BufferAttribute(D, 1)); pg.setAttribute('aS', new THREE.BufferAttribute(S, 1)); }   /* ESTUDIO-7 C.1: la charca con el mismo agua del río (honda en medio, espuma en la orilla) */
    const pond = new THREE.Mesh(pg, rm); pond.renderOrder = 2; const [px, pz] = W(SINK.x, SINK.y - .6); pond.position.set(px, (hM(SINK.x, SINK.y - 3.4) + .1) * U, pz); pond.scale.set(1, 1, .8); G.add(pond);   /* charca del fondo: se va por el sumidero */
    /* hilos de agua: del manantial a la charca, y de la resurgencia al río */
    const ribbon = (pts, w) => { const P2 = [], I2 = [], N = 40, sp = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < N; k++) sp.push([lerp(pts[i][0], pts[i + 1][0], k / N), lerp(pts[i][1], pts[i + 1][1], k / N)]); sp.push(pts[pts.length - 1]);
      /* 3 puntos a lo ancho (orilla, centro, orilla) con hondura y recorrido, para usar el agua del río: espuma en las orillas y corriente que baja */
      const D2 = [], S2 = []; let run = 0;
      sp.forEach((p, i) => { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ww = w * (.8 + .2 * Math.sin(i * .7));
        if (i) run += Math.hypot(p[0] - sp[i - 1][0], p[1] - sp[i - 1][1]);
        for (const sg of [-1, 0, 1]) { const qx = p[0] - dy / L * ww * sg, qy = p[1] + dx / L * ww * sg, [X, Z] = W(qx, qy); P2.push(X, (hM(p[0], p[1]) + .06) * U, Z); D2.push(sg ? .05 : .4 + .08 * Math.sin(i * .9)); S2.push(run); }
        if (i) { const o = (i - 1) * 3; I2.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } });
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('aD', new THREE.Float32BufferAttribute(D2, 1)); g2.setAttribute('aS', new THREE.Float32BufferAttribute(S2, 1)); g2.setIndex(I2); g2.computeVertexNormals(); const m2 = new THREE.Mesh(g2, rm); m2.renderOrder = 2; G.add(m2); };
    ribbon([[SPRING.x, SPRING.y + .6], [27.6, 72], [28.6, 77.5], [SINK.x, SINK.y - 3.4]], .35);
    /* cascadita del manantial (ESTUDIO-6 §1.4): una cinta que baja pegada a la pared de la dolina con franjas blancas y turquesa
       que corren hacia abajo, y espuma que late al pie */
    { const N = 14, P3 = [], UV = [], I3 = [], y0 = SPRING.y - 2.3, y1 = SPRING.y - .45, hw = .45;
      for (let i = 0; i <= N; i++) { const t = i / N, y = y0 + (y1 - y0) * t, h = Math.max(hM(SPRING.x, y), WL - 1) + .12 + .12 * Math.sin(t * Math.PI);
        for (const sg of [-1, 1]) { const [X, Z] = W(SPRING.x + sg * hw * (1 - .25 * t), y); P3.push(X, h * U, Z); UV.push(sg < 0 ? 0 : 1, t); }
        if (i) { const o = (i - 1) * 2; I3.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); cg.setIndex(I3); cg.computeVertexNormals();
      const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false });
      cm.onBeforeCompile = sh => { sh.uniforms.uT = WATER_T; sh.uniforms.uWSun = AGUA_U.uWSun; sh.uniforms.uWN = AGUA_U.uWN; sh.vertexShader = 'varying vec2 vU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;');
        sh.fragmentShader = 'uniform float uT;uniform vec3 uWSun;uniform float uWN;varying vec2 vU;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float b=fract(vU.y*5.-uT*2.2+sin(vU.x*9.)*.15);vec3 c=b<.45?vec3(.94,.98,.97):b<.75?vec3(.55,.86,.88):vec3(.36,.72,.80);
          vec3 wm=uWSun/max(max(uWSun.r,uWSun.g),max(uWSun.b,.01));c*=mix(vec3(1.),wm,.22);c=mix(c,c*vec3(.32,.42,.62),uWN*.82);
          float e=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x);diffuseColor=vec4(c,.92*e*(1.-uWN*.2));`); };
      const casc = new THREE.Mesh(cg, cm); casc.renderOrder = 3; G.add(casc);
      for (let k = 0; k < 2; k++) { const f = new THREE.Mesh(new THREE.CircleGeometry(.5 * U, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2f8f4, transparent: true, opacity: .8, depthWrite: false }));
        const [X, Z] = W(SPRING.x + (k ? .35 : -.3), y1 + .15 + k * .2); f.position.set(X, (hM(SPRING.x, y1 + .2) + .15) * U, Z); f.renderOrder = 3; f.userData.k = k; G.add(f); FOAM.push(f); } }
    ribbon(ARROYO, .55); }
  const add = (m, x, y, dy = 0) => { const [X, Z] = W(x, y); m.position.set(X, hM(x, y) * U + dy, Z); m.castShadow = true; m.receiveShadow = true; G.add(m); return m; };
  /* nave: medio enterrada, inclinada, con humo (ESTUDIO-17 Paso 1: casco pintado por vértice con roce sutil en panza, cúpula con latido tenue de hogar) */
  const _uAntN = { value: 0 };
  /* (2026-12-29, pedida por Conciencia) nave nueva, modelada en valle-nave.js: redonda, con los colores y la raya del alien, su asiento, la escotilla abierta y la chapa rota por donde sale el humo */
  const NV = NAVE.nave(THREE), ship = NV.g; ship.rotation.set(.1, -.33, -.23, 'YXZ');
  { const [X, Z] = W(SHIP.x, SHIP.y); ship.position.set(X, hM(SHIP.x, SHIP.y) * U + SHIP_DY, Z); G.add(ship); ship.updateMatrixWorld(true); }
  const HUMO = ship.localToWorld(NV.humo.clone());
  { const [X, Z] = W(SHIP.x, SHIP.y), c = Math.cos(-.33), s = Math.sin(-.33); for (const [t, r] of [[0, 98], [-72, 66], [72, 66], [-140, 27]]) solid(X + c * t, Z - s * t, r); const e = ship.localToWorld(new THREE.Vector3(-32, 0, 113)); solid(e.x, e.z, 9); /* la escalerilla */ }                                   /* medio enterrada en el montón que empujó */
  /* humo cozy (ESTUDIO-8 B, weenie nº1; ESTUDIO-17: acoplado al viento real GUST y teñido por hora) */
  /* humo (tanda 4): bocanadas pintadas, redondas y blandas, con luz arriba y sombra abajo; antes eran bolas de caras planas */
  const smT = [0, 1, 2].map(v => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), rz = i => { const w = Math.sin((i + 1) * 91.7 + v * 47.3) * 43758.5; return w - Math.floor(w); }, B = [[64, 66, 30]];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rz(i) * .5, d = 22 + rz(i + 20) * 9; B.push([64 + Math.cos(a) * d, 66 + Math.sin(a) * d * .8, 15 + rz(i + 40) * 9]); }
    const pinta = (dx, dy, k, col, bl) => { for (const [x, y, r] of B) { const g = q.createRadialGradient(x + dx, y + dy, r * k * bl, x + dx, y + dy, r * k); g.addColorStop(0, col + ',1)'); g.addColorStop(1, col + ',0)'); q.fillStyle = g; q.beginPath(); q.arc(x + dx, y + dy, r * k, 0, 7); q.fill(); } };
    pinta(0, 0, 1, 'rgba(186,186,190', .62); q.globalCompositeOperation = 'source-atop'; pinta(-3, -6, .86, 'rgba(226,224,218', .55); pinta(-6, -11, .6, 'rgba(255,253,246', .3);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const smoke = [], NSM = LOW ? 14 : 26; for (let i = 0; i < NSM; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smT[i % 3], transparent: true, opacity: 0, depthWrite: false })); s.userData.k = i / NSM; s.userData.r = .75 + ((i * 7) % 10) * .05; s.userData.sp = i * 2.4; s.userData.ox = Math.sin(i * 5.1) * 34; s.userData.oz = Math.cos(i * 3.7) * 34; s.renderOrder = 5; G.add(s); smoke.push(s); }
  /* tornillos: rombos amarillos que flotan y giran con guiño suave de tesoro */
  const screwM = new THREE.MeshLambertMaterial({ color: 0xffd400, emissive: 0xffb820, emissiveIntensity: .14, flatShading: true });
  const screws = SCREWS.map(([x, y], i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.45 * U), screwM); add(m, x, y, 1 * U); m.userData.base = m.position.y; m.userData.i = i; return m; });
  /* copas cortadas a la entrada y árboles sanos detrás; troncos tumbados a los lados del surco apuntando a la nave */
  const trunkM = LM(VIVO ? 0x8a7660 : 0x9b958c), crownM = LM(0x8f9a86);
  for (const [x, y, hh] of [[13.75, 36.9, 6], [18.1, 39, 5], [22.5, 41, 4]]) { solid(...W(x, y), 16); const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.35 * U, .45 * U, hh * U, 8).translate(0, hh * U / 2, 0), trunkM), x, y);
    if (VIVO) for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.12 * U, (.6 + .5 * Math.abs(Math.sin(k * 3 + x))) * U, 4), LM(0xd8c29a)); const a = k / 5 * 6.283; sp.position.set(Math.cos(a) * .22 * U, hh * U + .25 * U, Math.sin(a) * .22 * U); sp.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); t.add(sp); } }   /* astillas: la nave las partió */
  if (!VIVO) for (const [x, y] of [[9, 30], [12, 26], [16, 31], [10.5, 36]]) { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.3 * U, .45 * U, 10 * U, 8).translate(0, 5 * U, 0), trunkM), x, y); const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(3 * U, 0), crownM); cr.position.y = 10.5 * U; t.add(cr); }
  const dir = Math.atan2(FUR.by - FUR.ay, FUR.bx - FUR.ax);
  for (const [x, y] of [[43, 39.2], [66, 63.5], [77, 50.5], [58, 41.8]]) {
    const ry = -dir + (Math.random() - .5) * .3, c = Math.cos(ry), s = Math.sin(ry), h1 = hM(x - c * 3.2, y + s * 3.2), h2 = hM(x + c * 3.2, y - s * 3.2);
    const l = add(new THREE.Mesh(new THREE.CylinderGeometry(.38 * U, .38 * U, 6.5 * U, 8).rotateZ(Math.PI / 2), trunkM), x, y, ((h1 + h2) / 2 - hM(x, y) + .24) * U);
    l.rotation.order = 'YXZ'; l.rotation.set(0, ry, Math.atan2(h2 - h1, 6.4));
    { const [X, Z] = W(x, y); for (let t = -84; t <= 84; t += 42) solid(X + c * t, Z - s * t, 15); }
    const root = new THREE.Mesh(new THREE.CylinderGeometry(.42 * U, .88 * U, .75 * U, 7).rotateZ(-Math.PI / 2), LM(0x7c6552)); root.position.set(-3.2 * U, 0, 0); l.add(root); }
  if (!VIVO) {
  /* palmas reales (columna y penacho), palmas de sierra en los mogotes, yagrumas en la dolina, bambú en la orilla */
  const palm = (x, y, H, r, crown) => { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(r * .8 * U, r * U, H * U, 8).translate(0, H * U / 2, 0), trunkM), x, y); const cr = new THREE.Mesh(new THREE.ConeGeometry(crown * U, crown * .7 * U, 7), crownM); cr.position.y = H * U; cr.rotation.x = Math.PI; t.add(cr); return t; };
  for (const [x, y] of [[52.5, 62.5], [107.5, 85], [130, 72.5]]) palm(x, y, 20, .35, 3.2);
  for (const [x, y] of [[45, 6], [62, 0], [90, 2], [100, 9], [150, 30], [143, 44]]) { const [X, Z] = W(x, y); palm(x, y, 12, .3, 2.4); }
  for (const [x, y] of [[24, 84], [33, 88], [28, 76], [36, 79]]) { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.25 * U, .3 * U, 9 * U, 7).translate(0, 4.5 * U, 0), trunkM), x, y); const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4 * U, 0), crownM); cr.position.y = 9 * U; cr.scale.y = .5; t.add(cr); }
  for (const [x, y] of [[15, 99], [17, 100.5], [131, 97.5], [134, 97], [70, 99.5]]) for (let k = 0; k < 5; k++) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.08 * U, .1 * U, 11 * U, 5).translate(0, 5.5 * U, 0), crownM), x + (Math.random() - .5) * 1.5, y + (Math.random() - .5) * 1.5); b.rotation.set((Math.random() - .5) * .5, 0, (Math.random() - .5) * .5); }
  }
  /* torre de hormigas */
  /* torre de hormigas (ESTUDIO-8 B, weenie nº4; ESTUDIO-17: barro estratificado, boca hueca y halo cian nocturno sin PointLight) */
  { const prof = (h, r) => { const p = []; for (let i = 0; i <= 10; i++) { const u = i / 10;
        if (i === 9) p.push(new THREE.Vector2(r * .24, h));
        else if (i === 10) p.push(new THREE.Vector2(r * .12, h * .92));
        else p.push(new THREE.Vector2(Math.max(.05 * U, r * (1 - u * .82) * (1 + .1 * Math.sin(u * 19))), u * h)); } return p; };
    const tm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    tm.onBeforeCompile = sh => { sh.uniforms.uAntN = _uAntN;
      sh.vertexShader = 'varying float vLy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy=position.y;');
      sh.fragmentShader = 'uniform float uAntN;\nvarying float vLy;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.03,.11,.10)*uAntN*(1.-smoothstep(0.,40.,vLy));\n#include <opaque_fragment>'); };
    tm.customProgramCacheKey = () => 'antTw';
    const tw = new THREE.Group(), cBase = new THREE.Color(0x6b4632), cMouth = new THREE.Color(0x2f1e16), cTmp = new THREE.Color();
    for (const [dx, dz, h, r, hex] of [[0, 0, 5 * U, 1.9 * U, 0xb07a58], [1.3 * U, .7 * U, 3.4 * U, 1.1 * U, 0x9a6648], [-1.1 * U, .9 * U, 2.6 * U, .9 * U, 0xb07a58]]) {
      const gg = new THREE.LatheGeometry(prof(h, r), 9), gp = gg.attributes.position, gc = new Float32Array(gp.count * 3);
      for (let i = 0; i < gp.count; i++) { const y = gp.getY(i), u = Math.max(0, Math.min(1, y / h)), rx = Math.hypot(gp.getX(i), gp.getZ(i));
        cTmp.setHex(hex).multiplyScalar(.94 + .08 * Math.sin(u * 26));
        if (u < .24) cTmp.lerp(cBase, (1 - u / .24) * .72);
        if (u > .86) cTmp.lerp(cMouth, Math.min(1, (u - .86) / .14) * (rx < r * .2 ? 1 : .68));
        gc[i * 3] = cTmp.r; gc[i * 3 + 1] = cTmp.g; gc[i * 3 + 2] = cTmp.b; }
      gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
      const ms = new THREE.Mesh(gg, tm); ms.position.set(dx, -.15 * U, dz); ms.rotation.y = dx; ms.castShadow = ms.receiveShadow = true; tw.add(ms); }
    add(tw, 127.5, 84);
    solid(...W(127.5, 84), 52); }
  /* marabú: matas grises enmarañadas por todo el borde */
  if (!VIVO) { const geoM = new THREE.DodecahedronGeometry(1, 0), mm = LM(0x7d786a), list = [];
    for (let x = 1; x < 160; x += 2.4) for (let y = 1; y < 111; y += 2.4) { const jx = x + Math.sin(y * 3.1) * .9, jy = y + Math.cos(x * 2.7) * .9; if (marabu(jx, jy) && !MOG.some(m => mogQ(m, jx, jy) < 1)) list.push([jx, jy]); }
    const im = new THREE.InstancedMesh(geoM, mm, list.length), o = new THREE.Object3D();
    list.forEach(([x, y], i) => { const [X, Z] = W(x, y), s = (1.3 + .7 * Math.abs(Math.sin(x * 7.3 + y))) * U; o.position.set(X, hM(x, y) * U + s * .5, Z); o.scale.set(s, s * .8, s); o.rotation.set(x, y, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = true; G.add(im); }
  /* cueva y franja de roca: en la cara sur del mogote grande */
  const wallY = x => { for (let y = 40; y > 0; y -= .1) if (hM(x, y) > 8) return y; return 20; };
  if (!VIVO) { const cave = new THREE.Mesh(new THREE.CircleGeometry(2.2 * U, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x111111 })); const y = wallY(70); const [X, Z] = W(70, y + .15); cave.position.set(X, hM(70, y + 1.2) * U, Z); cave.scale.y = 1.4; G.add(cave); }
  /* boca de la cueva: un arco de caliza que sale de la pared, con el hueco cada vez más oscuro. Antes era un disco negro que quedaba dentro de la roca y no se veía */
  else { const cx = 70, wy = wallY(cx) + .1, y0 = hM(cx, wy + 2.4) - .5, N = 22, h = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    /* perfil del arco: [cuánto se abre, a lo que sale de la pared, tono]. Los tres últimos son el hueco */
    const PF = [[2.9, -.9, .8], [2.1, 1.1, .92], [1.35, 2.2, 1], [.45, 2.55, 1.04], [0, 2.1, .62], [-.25, 1.1, .24], [-.5, .1, .05]], ps = [], cs = [], ix = [], cc = new THREE.Color(), mus = new THREE.Color(0x74a254);
    for (let k = 0; k < PF.length; k++) for (let i = 0; i <= N; i++) { const a = Math.PI * (i / N * 1.12 - .06), [o, z, t] = PF[k], hue = k > 3, b = hue ? .12 : .75, n = (h(i * 3.7 + k * 11.3) - .5) * b + (h(Math.floor(i / 3) + k * 5.1) - .5) * b * .8, W0 = 2.5 + o + n, H0 = 3.7 + o * .85 + n;
      const px = Math.cos(a) * W0, py = Math.sin(a) * H0 + (Math.sin(a) < 0 ? -.8 : 0), [X, Z] = W(cx + px, wy + z + (hue ? 0 : (h(i * 5.3 + k) - .5) * .5)); ps.push(X, (y0 + py) * U, Z);
      cc.setHex(h(i * 1.9 + k * 2.3) > .5 ? 0xe0dccf : 0xcfcdc6).multiplyScalar(t); if (k < 4 && Math.sin(a) > .55) cc.lerp(mus, (.2 + .45 * h(i * 2.1 + k * 7.7)) * (k < 2 ? 1 : .55)); cs.push(cc.r, cc.g, cc.b); }
    for (let k = 0; k < PF.length - 1; k++) for (let i = 0; i < N; i++) { const p = k * (N + 1) + i, q = p + N + 1; ix.push(p, p + 1, q, p + 1, q + 1, q); }
    let bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); bg.setIndex(ix); bg = bg.toNonIndexed(); bg.computeVertexNormals();
    const bm = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })); bm.name = 'cueva'; bm.castShadow = bm.receiveShadow = true; G.add(bm);
    const fo = new THREE.Mesh(new THREE.PlaneGeometry(7 * U, 6 * U), new THREE.MeshBasicMaterial({ color: 0x0b1110 })), fs = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; fs[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 2.35 * U, Math.sin(a) * 3.55 * U); } fs.lineTo(-2.35 * U, -1 * U); fs.lineTo(2.35 * U, -1 * U);
    fo.geometry = new THREE.ShapeGeometry(fs); { const [X, Z] = W(cx, wy + (LOW ? 1.55 : .35)); fo.position.set(X, y0 * U, Z); } G.add(fo);
    for (const sx of [-3.6, 3.6]) solid(...W(cx + sx, wy + 1.2), 38); }
  if (!VIVO) for (let x = 38; x < 58; x += 1) { const y = wallY(x); const b = new THREE.Mesh(new THREE.BoxGeometry(1.05 * U, .45 * U, .2 * U), LM(0x9a5a52)); const [X, Z] = W(x, y + .1); b.position.set(X, (hM(x, y + 2) + 4.5 + .6 * Math.sin(x * .5)) * U, Z); G.add(b); }
  /* cascadita del manantial (pared norte de la dolina) */
  { const sk = new THREE.Mesh(new THREE.CircleGeometry(.9 * U, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x141a16 })); const [sx, sz] = W(SINK.x, SINK.y + .4); sk.position.set(sx, (hM(SINK.x, SINK.y + .4) + .08) * U, sz); G.add(sk); }   /* boca del sumidero */
  if (!VIVO) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * U, 3.2 * U), new THREE.MeshLambertMaterial({ color: 0x9fe3f0, transparent: true, opacity: .75, side: THREE.DoubleSide })); const [X, Z] = W(27, 66.2); f.position.set(X, (hM(27, 67) + 1.6) * U, Z); G.add(f); }
  /* bandera del mirador (solo maqueta gris) */
  if (!VIVO) add(new THREE.Mesh(new THREE.ConeGeometry(.5 * U, 1.2 * U, 4).translate(0, 2 * U, 0), LM(0xf2c14e)), MIRA.x + 1.5, MIRA.y + 1.5);
  /* fondo: mogotes lejanos azulados y la selva al otro lado del río */
  { const far = new THREE.MeshLambertMaterial({ color: VIVO ? 0x8fae9c : 0xa8b8c8, flatShading: true });
    for (let i = 0; i < (VIVO ? 0 : 26); i++)   /* en vivo el fondo lo pinta valle-vida (capas con niebla y cielo) */ { const a = i / 26 * Math.PI * 2 + Math.sin(i * 5) * .1, R = 4600 + 1400 * Math.abs(Math.sin(i * 3.7)), Hh = 1400 + 1900 * Math.abs(Math.sin(i * 2.3)), rr = 500 + 500 * Math.abs(Math.cos(i * 1.7));
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rr * .8, rr, Hh, 12), far); m.position.set(Math.cos(a) * R * 1.15, Hh / 2 - 60, Math.sin(a) * R * .95); const cap = new THREE.Mesh(new THREE.SphereGeometry(rr * .8, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), far); cap.position.y = Hh / 2; cap.scale.y = .5; m.add(cap); G.add(m); }
    if (!VIVO) { const jung = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), LM(0x8c9a86), 140), o = new THREE.Object3D();
    for (let i = 0; i < 140; i++) { const x = -10 + i * 1.3 + Math.sin(i) * .6, y = 113 + 4 * Math.abs(Math.sin(i * 1.9)), s = (3 + 2 * Math.abs(Math.sin(i * 2.7))) * U; const [X, Z] = W(x, y); o.position.set(X, hM(x, y) * U + s * .7, Z); o.scale.set(s, s * 1.1, s); o.updateMatrix(); jung.setMatrixAt(i, o.matrix); }
    jung.castShadow = true; G.add(jung); } }
  /* la piel de roca de los dos mogotes (valle-montes.js) */
  if (VIVO) { const cols = MOG.map(m => { const t = [], paso = LOW ? 1.3 : .8, ok = (x, y) => m.n === 'grande' ? y > -4 : x < 156; let ux = 1e9, uy = 1e9; const a0 = m.n === 'grande' ? -Math.PI / 2 : 0;   /* se empieza por detrás, donde no se ve */
      for (let i = 0; i <= 3000; i++) { const a = a0 + i / 3000 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); let r = 1 / Math.hypot(ca / m.a, sa / m.b); for (let v = 0; v < 6; v++) r /= mogQ(m, m.x + ca * r, m.y + sa * r); const x = m.x + ca * r, y = m.y + sa * r; if (!ok(x, y) || Math.hypot(x - ux, y - uy) < paso) continue; ux = x; uy = y;
        const e = .8, gx = mogQ(m, x + e, y) - mogQ(m, x - e, y), gy = mogQ(m, x, y + e) - mogQ(m, x, y - e), l = Math.hypot(gx, gy) || 1; let muro = m.H * .855; if (m.n === 'grande' && y > m.y) for (const q of GULLY) muro *= 1 - .45 * Math.exp(-(((x - q) / 4.5) ** 2)) * sst(m.y - 4, m.y + m.b * .9, y); t.push({ x, y, nx: gx / l, ny: gy / l, muro }); } return t; });
    /* las normales, suavizadas: en las cañadas giran de golpe y la roca se cruzaría consigo misma */
    for (const t of cols) for (let v = 0; v < 3; v++) { const N = t.map(k => [k.nx, k.ny]); t.forEach((k, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(t.length - 1, i + 1)], x = N[i][0] * 2 + a[0] + b[0], y = N[i][1] * 2 + a[1] + b[1], l = Math.hypot(x, y) || 1; k.nx = x / l; k.ny = y / l; }); }
    const bocas = [[70, wallY(70), 1, 0], [MOG[1].x - MOG[1].a, 28, 0, 1]], cb = (x, y) => Math.min(...bocas.map(([a, b, p, q]) => Math.abs(p * (x - a) + q * (y - b)) + (Math.abs(q * (x - a) + p * (y - b)) > 5 ? 99 : 0)));
    const tc = new THREE.Color(), pie = (x, y) => Math.hypot(x - MIRA.x, y - MIRA.y) < MIRA.r + 1.2 || !!inPed(x, y) || !!((b => b && b.d < BAJ.w + 1.4)(bajAt(x, y)));
    /* monte apretado en las cumbres: ramilletes grandes, baratos, entre los árboles de verdad */
    const copas = []; MOG.forEach((m, k) => { const n = LOW ? [70, 34][k] : [170, 80][k]; for (let i = 0, j = 0; i < n * 6 && j < n; i++) { const h = v => { const s = Math.sin(i * 91.7 + v * 37.3 + k * 11) * 43758.5; return s - Math.floor(s); }, x = m.x + (h(1) * 2 - 1) * m.a, y = m.y + (h(2) * 2 - 1) * m.b, q = mogQ(m, x, y); if (q > .955 || y < -9 || x > 160 || Math.hypot(x - MIRA.x, y - MIRA.y) < 8 || inPed(x, y) || (b => b && b.d < 5)(bajAt(x, y))) continue; const s = 1.5 + 2.4 * h(3) * h(4); copas.push([x, y, hM(x, y) + s * .3, s]); j++; } });
    const PI = MON.piel(THREE, G, { copas, cols, hM, LOW, calma: (x, y) => sst(3.4, 8, cb(x, y)), quita: (x, y, z, s) => (cb(x, y) < 2.5 && z < s + 3.7) || (pie(x, y) && z < MIRA.h + 1.2),
      tinte: (x, y, z, o) => { if (y > 4 && x >= 38 && x <= 58 && x < 100) { const fd = Math.abs(z - (6.8 + .6 * Math.sin(x * .5))); if (fd < 1.6) { tc.setHex(Math.sin(x * 3.1 + z * 2.3) > .35 ? 0x7c463e : 0xa15d52); o[0] = tc.r; o[1] = tc.g; o[2] = tc.b; o[3] = (1 - fd / 1.6) * .8; } } } });
    /* neblina que se engancha en las cimas */
    const J = []; cols.forEach((t, k) => { const n = k ? 7 : 12; for (let i = 0; i < n; i++) { const c = t[Math.floor((i + .5) / n * t.length)], s = Math.sin(i * 5.3 + k), dentro = i % 3 === 1; J.push([c.x + c.nx * (dentro ? -7 : 3.5), c.y + c.ny * (dentro ? -7 : 3.5), c.muro * (dentro ? 1.3 : .84 + .12 * s), 26 + 10 * s, 7.5 + 2.5 * Math.sin(i * 2.1)]); } });
    MON.jirones(THREE, G, J, WATER_T, () => .62 + .3 * (1 - AGUA_U.uWN.value) ); G.userData.piel = PI; }
    MON.losas(THREE, G, { ax: PED.ax, ay: PED.ay, bx: PED.bx, by: PED.by, w: PED.w, n: PED.n, h: k => 1 + k * PED.st });
    /* el balcón de la poza: tres peñas de caliza que asoman sobre el agua */
    [[52.8, 1, 3], [55.6, 2.1, 7], [58.75, 1.35, 12]].forEach(([x, w, sem]) => { const yb = riverY(x) - riverW(x) - .1 + .25 * Math.sin(x * 2); MON.losas(THREE, G, { ax: x, ay: yb, bx: x + .3 * Math.sin(sem * 2.3), by: yb - 1.7 - .5 * Math.abs(Math.sin(sem)), w, n: 1, h: () => hM(x, yb - 1.3) + .03, hondo: 1.25, sem }); });
  /* carteles con los nombres de cada sitio */
  const labels = []; for (const [txt, x, y] of NAMES) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const q = cv.getContext('2d'); q.font = '600 44px Fredoka, sans-serif'; const w = Math.min(500, q.measureText(txt).width + 40);
    q.fillStyle = 'rgba(30,30,50,.6)'; q.beginPath(); q.roundRect((512 - w) / 2, 10, w, 76, 24); q.fill(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.fillText(txt, 256, 64);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true, sizeAttenuation: false })); const [X, Z] = W(x, y); sp.position.set(X, (Math.min(12, Math.max(hM(x, y), 0)) + 4) * U, Z); sp.scale.set(.16, .03, 1); sp.renderOrder = 40; G.add(sp); labels.push(sp); }
  scene.add(G);
  let t = 0;
  const _smC = new THREE.Color(), _smDay = new THREE.Color(0xece7dc), _smNgt = new THREE.Color(0x4e6478), _smWarm = new THREE.Color(0x7c5c3e), _fmDay = new THREE.Color(0xf2f8f4), _fmNgt = new THREE.Color(0x526b82);
  const tick = (dt, env) => { t += dt; WATER_T.value = t; if (rio) rio(t);
    const night = env ? env.night : 0, gold = env ? env.gold || 0 : 0, ga = env ? env.ga : 0, wx = env ? env.gdx : .854, wz = env ? env.gdz : -.52, sunC = env && env.sunC ? env.sunC : null;
    _uAntN.value = night;
    NV.paso(t, night, gold);   /* 0,4 Hz, pulso tenue de hogar + brillo cálido en ocaso */
    screwM.emissiveIntensity = .12 + night * .22 + .08 * (.5 + .5 * Math.sin(t * 3.1));
    FOAM.forEach(f => { const q = 1 + .14 * Math.sin(t * 7 + f.userData.k * 2.1); f.scale.set(q, 1, q); f.material.color.copy(_fmDay).lerp(_fmNgt, night * .75); f.material.opacity = (.65 + .2 * Math.sin(t * 5 + f.userData.k)) * (1 - night * .32); });
    screws.forEach(m => { m.rotation.y += dt * 2; m.position.y = m.userData.base + Math.sin(t * 2 + m.userData.i) * 8; const sc = 1 + .04 * Math.sin(t * 3.1 + m.userData.i); m.scale.setScalar(sc); });
    _smC.copy(_smDay); if (sunC) _smC.lerp(sunC, .38 * (1 - night)); _smC.lerp(_smNgt, night * .82);
    const wSp = env ? 210 + ga * 230 : 269, opBase = .7 - .18 * night;
    smoke.forEach(s => { const u = s.userData; u.k = (u.k + dt * (.055 + ga * .032)) % 1; const k = u.k, r = (2.4 + 11.5 * Math.pow(k, .8)) * U * u.r; s.scale.set(r, r * .94, 1); s.material.opacity = opBase * Math.min(1, k * 9) * Math.pow(1 - k, 1.25) * (s.userData.fc ?? 1);
      s.material.color.copy(_smC).lerp(_smWarm, night > .05 && k < .28 ? night * (1 - k / .28) * .4 : 0);
      const sw = Math.sin(k * 5 + u.sp * .2) * 70 * k; s.position.set(HUMO.x + k * wx * wSp + sw * .5 + u.ox * (.3 + k), HUMO.y + 6 + k * 900, HUMO.z + k * wz * wSp + sw + u.oz * (.3 + k));   /* cada bocanada se abre hacia un lado: humo suelto, no una pila */ s.material.rotation = Math.sin(u.sp) * .5 + k * .5 * (u.sp % 2 < 1 ? 1 : -1);
      /* (pulido) humo entre la cámara y el alien: se desvanece para no tapar el juego con manchas blancas, como las hojas que se abren */
      const gm = window.__game, cm = window.__vistaCam || window.__fondoCam || (gm && gm.camera), pl = gm && gm.P; let fc = 1;
      if (cm && pl) { const c = cm.position, ax = pl.x - c.x, ay = (gm.hgt ? gm.hgt(pl.x, pl.y) : 0) + 30 - c.y, az = pl.y - c.z,
          bx = s.position.x - c.x, by = s.position.y - c.y, bz = s.position.z - c.z, dA = Math.sqrt(ax * ax + ay * ay + az * az) || 1, q = (bx * ax + by * ay + bz * az) / dA / dA;
        if (q > 0) { const k2 = Math.max(0, Math.min(1, (q - .5) / .3)); fc = Math.max(.04, k2 * k2 * (3 - 2 * k2)); } }   /* más cerca de la cámara que el alien (en su dirección de mirada): se aparta */
      u.fc = u.fc == null ? fc : u.fc + (fc - u.fc) * Math.min(1, dt * 4); }); };
  /* hojas que baja la corriente y siluetas de peces bajo el agua: siguen el cauce y son dos dibujos en total */
  const NHO = LOW ? 8 : 18, NPE = LOW ? 6 : 14, _o = new THREE.Object3D(); let rio = null;
  if (VIVO) { const hs = new THREE.Shape(); hs.moveTo(0, -5); hs.quadraticCurveTo(3.6, 0, 0, 5.5); hs.quadraticCurveTo(-3.6, 0, 0, -5); const hg = new THREE.ShapeGeometry(hs, 5).rotateX(-Math.PI / 2);
    const hojas = new THREE.InstancedMesh(hg, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), NHO), cc = new THREE.Color(); for (let i = 0; i < NHO; i++) hojas.setColorAt(i, cc.setHex([0xc9a13c, 0x8fae3f, 0xb8743a][i % 3]));
    const ps = new THREE.Shape(); ps.moveTo(0, -11); ps.quadraticCurveTo(4.4, -5, 2.4, 4); ps.lineTo(.8, 8); ps.lineTo(3.6, 13); ps.lineTo(0, 11.4); ps.lineTo(-3.6, 13); ps.lineTo(-.8, 8); ps.lineTo(-2.4, 4); ps.quadraticCurveTo(-4.4, -5, 0, -11);
    const pg = new THREE.ShapeGeometry(ps, 6).rotateX(-Math.PI / 2), pm = new THREE.MeshBasicMaterial({ color: 0x173238, transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide }), peces = new THREE.InstancedMesh(pg, pm, NPE);
    for (const m of [hojas, peces]) { m.frustumCulled = false; G.add(m); } peces.renderOrder = 3; hojas.renderOrder = 4;   /* se dibujan tras el agua, translúcidos: así se leen como sombras sumergidas */
    const cauce = (x, lat) => { const a = [x - .6, riverY(x - .6)], b = [x + .6, riverY(x + .6)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return [x - dy / L * lat, riverY(x) + dx / L * lat, Math.atan2(dx, dy)]; };
    rio = t => { for (let i = 0; i < NHO; i++) { const x = 2 + ((i * 41.7 + t * (.5 + (i % 5) * .06)) % 150), w = riverW(x), [mx, my] = cauce(x, Math.sin(i * 2.7 + x * .06) * w * .55), [X, Z] = W(mx, my); _o.position.set(X, WL * U + .7, Z); _o.rotation.set(0, i + t * .12 * (i % 2 ? 1 : -1), 0); _o.scale.setScalar(waterDepth(mx, my) > .12 ? .8 + (i % 4) * .14 : 0); _o.updateMatrix(); hojas.setMatrixAt(i, _o.matrix); } hojas.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NPE; i++) { const po = i % 2, c0 = po ? 57 : [18, 34, 78, 88, 124, 138, 148][(i >> 1) % 7], v = .16 + (i % 3) * .05, f = t * v + i * 1.9, x = c0 + Math.sin(f) * (po ? 6 : 5), lat = Math.sin(f * 1.7 + i) * 2.1, dxs = Math.cos(f) * (po ? 6 : 5), dls = Math.cos(f * 1.7 + i) * 2.1 * 1.7, [mx, my, an] = cauce(x, lat), [X, Z] = W(mx, my), hz = waterDepth(mx, my);
        _o.position.set(X, (WL - Math.min(.5, hz * .45)) * U, Z); _o.rotation.set(0, an - Math.atan2(dls, dxs) + Math.sin(t * 5 + i * 2) * .16, 0); _o.scale.setScalar(hz > .5 ? .8 + (i % 4) * .13 : 0); _o.updateMatrix(); peces.setMatrixAt(i, _o.matrix); } peces.instanceMatrix.needsUpdate = true; }; }
  if (VIVO) labels.forEach(l => l.visible = false);
  return { ship, MON, sueloM: gm, aguaM: AGUA_M, group: G, ground, labels, screws, tick, COL };
}

/* ---------- empuje fuera de lo que no se pisa (para el alien y los ciervos) ---------- */
/* hacia dónde queda lo libre desde este punto (la normal de la pared), mirando alrededor */
export function normal(X, Z, r = 9, bl = blocked) { let nx = 0, nz = 0; for (let a = 0; a < 16; a++) { const c = Math.cos(a * .3927), s = Math.sin(a * .3927); if (!bl(X + c * r, Z + s * r)) { nx += c; nz += s; } } const l = Math.hypot(nx, nz); return l > .3 ? [nx / l, nz / l] : null; }
export function fix(X, Z, bl = blocked) { const blocked = bl; if (!blocked(X, Z)) return [X, Z];
  /* lo normal es haber entrado un poco: se sale recto por la normal, a pasitos, y así se resbala pegado a la pared sin saltos */
  for (const r of [9, 22]) { const n = normal(X, Z, r, blocked); if (n) for (let d = 1.5; d <= r + 6; d += 1.5) if (!blocked(X + n[0] * d, Z + n[1] * d)) return [X + n[0] * d, Z + n[1] * d]; }
  for (let r = 6; r <= 120; r += 6) { let best = null, bd = 1e9; for (let a = 0; a < 16; a++) { const x = X + Math.cos(a / 16 * Math.PI * 2) * r, z = Z + Math.sin(a / 16 * Math.PI * 2) * r; if (!blocked(x, z)) { const d = r; if (d < bd) { bd = d; best = [x, z]; } } } if (best) return best; }
  return [X, Z]; }
/* sensor: distancia a lo que no se pisa en una dirección */
export function probe(X, Z, ux, uz, maxD, blocked_ = blocked) { for (let d = 4; d <= maxD; d += 4) if (blocked_(X + ux * d, Z + uz * d)) { const n = normal(X + ux * d, Z + uz * d, 12, blocked_), ok = n && n[0] * ux + n[1] * uz < -.05; return { d: d - 4, nx: ok ? n[0] : -ux, ny: ok ? n[1] : -uz, edge: 1 }; } return null; }   /* con la inclinación de verdad de la pared: al sesgo se roza y se sigue */
