# Informe 20: ciervos (v105)

Pestaña tab-12 (reutilizada; tab-9 sin tocar) a 1100×680, `sim(1/60,1)`. Sin errores ni chrome-error.
**Aviso:** a mitad de la sesión la página se recargó sola y pasó a **v106** (el código de patas de ciervo de `index.html` es idéntico). Todas las cifras son de v105; solo las capturas de la vista normal son de v106.

Muestras:
- Paso: 4 manadas × 1500 f.
- Huida: 6 manadas × 900 f.
- Hocico y F6: 4 + 4 manadas más.
- Trazas fotograma a fotograma de una hembra al galope y al paso.

Capturas de perfil (`__iso`, cámara lateral propia con pixelRatio 1): galope de una hembra, galope de una cría y hocico pastando. También la vista normal del juego en huida.

**Métrica:** la misma que en el informe 19. Tirón = |segunda diferencia| > 15° por fotograma, contado por cada 100 zancadas de esa pata y por fase:
- `k0` (k < 0,3), `k1` (0,3–0,7), `k2` (> 0,7);
- `s0` (sp < 0,25 del apoyo) y `s` (resto del apoyo).

**Medidas nuevas:**
- `lag`: |ángulo − objetivo| con k > 0,85.
- `land`: error de la pezuña en el fotograma de aterrizaje, en unidades de s (horizontal y altura).
- `drag`: cuánto se desplaza la pezuña en los 4 primeros fotogramas del apoyo.

## Cambios de v105

| Cambio | ¿Está? | Efecto |
|---|---|---|
| Muelle implícito en vuelo (L/j2 ω 55+15·g ζ1; j3/j4 ω 62 ζ0,9) | Confirmado | Al paso y al trote, muy bueno. Al galope llega tarde (ver N13). |
| Anticipación con la velocidad del objetivo | Confirmado, pero **floja** | `tvs` se filtra con `sm(…,12)` (unos 5 fotogramas de retraso) y se recorta a ±16 rad/s. Al galope el objetivo de j3 trasero va a 17–25 rad/s. |
| `f.sp=0` al aterrizar | Confirmado | En la traza, el primer fotograma del apoyo da `s0.00`. N10 está resuelto. |
| Húmero `sat(…,-0.05, 1.5+.2·g)` con tanh | Confirmado | Sigue rozando los topes en el 24–25 % de los fotogramas de galope (antes 7–19 % arriba y 17–29 % abajo, sumados). |
| `reachA` de la mano ·(.55−.15·g) | Confirmado | — |
| Crías: recogida `sst(.02,.5,k)`; huida ≤ 75 | Confirmado | La cría llega a 48·s/s = 75 u. |
| Hocico: margen +0,7·s, `mzc` 5 | Confirmado | Ver F2: ya no se entierra, pero ahora **flota**. |

## Puntos pendientes

| Punto | Estado | v105 |
|---|---|---|
| **N8** rebote de la cuartilla | **Confirmado (resuelto)** | `j4 s0` trasero al paso: **9/100** zancadas (antes 96–98 %); mano 0–2. |
| **N10** `f.sp` atrasado | **Confirmado** | — |
| **F5** clic al despegar (paso) | **Confirmado** | j2/j3 con k0: hembras 3–4/100, crías 4–7/100 (antes 49 % y 89 %). |
| **F6** mano al trote, final del vuelo | **Confirmado** | Error de más de 1·s con k > 0,7: hembras 4 %, crías 5 % (antes 31–71 %). |
| **N7/N11** latigazo del húmero al galope | **Parcial** | Tirón de la mano: `Lk0` 69 y `j2k0` 117 /100 zancadas (antes unos 900 /100 en total). Siguen ahí: salto máximo de `L` de **31°/fotograma**, 0,7 saltos de más de 25° por zancada, 1,2 inversiones por zancada y 24 % del tiempo en los topes. En la traza, el objetivo de `L` pasa de 95° a 6° en 3 fotogramas y el muelle va 25–43° por detrás. |
| **N9** crías | **No** | Galope de la cría: mano `Lk0` 98, `j2k1` 92; trasera `Ls0` **191**, `j2s0` 104, `j3s` 73 /100. Error al aterrizar: 0,67·s horizontal (mediana), lag de 22–36°. Es entre ×3 y ×5 el de la hembra. |
| **F2** hocico | **No (se ha pasado de largo)** | Enterrado: 0–5 % (p01 −0,19·s, mínimo −0,26·s): esto ya está bien. Pero la mediana pastando está a **+0,69·s** y solo el 9–15 % cae en [0, 0,6·s]. En el perfil, la nariz queda un palmo por encima del plano de las pezuñas, sin tocar la hierba. |

## ¿El muelle llega tarde o arrastra?

- **Paso y trote: no.**
  - Lag con k > 0,85 de 4–10°.
  - Pezuña al aterrizar a 0,1–0,4·s del suelo; se asienta en 2 fotogramas.
  - `drag` (mediana) 0,12–0,28·s.
  - No se ve blanda; se ve mejor que la v104.
- **Galope: sí. Es el fallo principal (N13).**
  - **Trasera: aterriza alta.** Con k = 0,96 la pezuña va a 1,6·s del suelo y en el fotograma de contacto a **1,14·s** (p10–p90 entre 0,87 y 1,23·s). Al fotograma siguiente, como `sp` salta a 0,15 y `k2` vale 1, se copia el objetivo de golpe: `L` −64 → −44°, **`j2` 120 → 87° (33° en un fotograma)**. Se ve como una pezuña que «cae a plomo» y da un golpe seco en cada zancada. De ahí salen `Ls0` 82, `j2s0` 88 y `j2s` 145 /100, y el error de más de 1·s con k > 0,7 en el **62 %** de esos fotogramas (crías 63–68 %).
  - **Lag en el vuelo:** `j3` trasero −116 frente a −86° (30°) con k = 0,84; `j2` 142 frente a 126°.
  - **Despegue trasero:** con k 0,12–0,18 la pezuña va 1,3–1,45·s por detrás del objetivo (lag de `j2`/`j3` de unos 20°). El `tvs` de la zancada anterior no se reinicia al despegar (patada `kick` trasera: 41/100).
  - **Mano:** llega casi a tiempo (contacto a 0,2·s; con k > 0,7 está fuera en el 23 %), pero con k 0,8–0,85 va 20–26° por detrás en `L` y `j2`, y luego cierra deprisa.

## Fallos nuevos

- **N13 (ALTO):** retraso del muelle al galope y aterrizaje trasero a 1,1·s del suelo, con chasquido de 33° en el primer fotograma del apoyo. Las causas están arriba: el filtro de `tvs` a 12, el recorte a ±16 y la ω fija aunque cambie la cadencia.
- **N14 (MEDIO):** el hocico flota a unos 0,7·s del suelo al pastar (ver F2).
- **N15 (BAJO):** `ud.tvs` arrastra el valor de la zancada anterior al despegar (no se recalcula durante el apoyo).
- **N12 (BAJO, sigue):** el cuello va erguido al galope.
- Sin problemas en: errores de consola, apoyo al paso (pezuña clavada, error medio de 0,2 u) y la bandera de la cola en la huida (vista normal correcta).

## Valoración (escala AAA)

**7,8/10** (sube desde 7,5).

- **Gana:** el paso y el trote están limpios; desaparecen el rebote de la cuartilla, el clic de despegue y el error de la mano al trote.
- **Pierde:** en la huida, que es lo más vistoso, las traseras aterrizan altas y chasquean. La cría al galope sigue brusca y el hocico pastando no toca la hierba.

## Los 5 cambios más importantes que faltan

1. **Captura del aterrizaje en el vuelo (N13).** Tras el muelle, si `f.sw`, mezclar hacia el objetivo con `q = sst(.7, 1, f.k)^2`: `o.rotation.x += wr(v − o.rotation.x)·q` (y `ud.v` igual). Así la pezuña llega siempre sin tocar el inicio del vuelo. Objetivo: altura al contacto por debajo de 0,15·s y salto de `j2` en el primer fotograma del apoyo por debajo de 12°.
2. **Anticipación de verdad (N13/N7).**
   - `tvs`: de `sm(…,12)` a `sm(…,40)` (o sin filtro).
   - Recorte: de ±16 a ±30 rad/s.
   - Al despegar (`f.sw && f.k` del primer fotograma), poner `ud.tvs` igual a la velocidad actual del objetivo (N15).
   - Objetivo: lag con k > 0,85 por debajo de 6° al galope y `kick` trasero por debajo de 15/100.
3. **ω proporcional a la cadencia (N9 y galope).** `ω = max(55+15·g, 14·hz·2π)` en L/j2 y `max(62, 16·hz·2π)` en j3/j4 (las crías tienen hz ×1,27). Objetivo: crías con lag y tirón menores de ×1,3 los de la hembra.
4. **Húmero sin topes (N11).** El objetivo de `L` en k 0,1–0,3 baja 90° en 3 fotogramas.
   - Suavizar esa entrada con `cur = sst(.02,.5,k)` también en la mano adulta al galope.
   - O bajar el techo a `1.35+.15·g` con margen tanh `m = .35`.
   - Objetivo: menos del 8 % del tiempo en los topes y salto máximo de `L` por debajo de 20°/fotograma.
5. **Hocico (F2/N14).** Margen de +0,7·s a **+0,3·s**, manteniendo `mzc` 5 y el límite inferior. Objetivo: mediana de 0,2–0,35·s, más del 80 % en [0, 0,6·s] y p01 por encima de −0,2·s.
