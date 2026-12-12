# Informe 17: ciervos (v102)

Pestaña tab-12 (reutilizada; tab-9 sin tocar) a 1100×680, avance con `sim(1/60,1)`. Sin errores de consola ni chrome-error. Registradores propios:
- `__rec`/`__fj`: saltos de articulación > 20° por fotograma, por marcha, pata y décima de fase (`k` en vuelo, `sp` en apoyo).
- `__fe`: error de la pezuña en vuelo en unidades de `s`, separado en horizontal y vertical, contra el objetivo original y contra el objetivo rebajado.
- `__muzY`: vértice más bajo de la cabeza menos `hgt`. Solo cuenta con el pastoreo asentado: `gz > .98` y `|nk − 2.5| < .2`.

Capturas de perfil con `__iso`: paso (despegue de la mano), galope y pastoreo.

## Los 5 cambios de v102

| Cambio | ¿Está? | Efecto medido |
|---|---|---|
| `f.fs` baja al instante y sube suave | **Confirmado** | Ya no hay saltos ligados a caídas de `fs` (0 de 189 saltos del despegue coinciden con una caída). |
| Mano más baja si no llega: `ty -= (1-fs)*.5*lift` | **Confirmado** | El error vertical de la mano es ≈0 (de −0,2 a +0,05·s). Lo que queda es **horizontal** (ver F6). |
| Recogida `pow(sin, 1.8)` | **Confirmado** | Arranque más suave, pero no evita el clic (ver F5). |
| Despegue `kk=dt*15`, `k2=dt*20` si `k < .08` | **Confirmado, contraproducente** | Durante los 2–3 primeros fotogramas la articulación se queda atrás. En k=.08 la ganancia salta a 45 y lo recupera de golpe. El clic se ha movido a **k .10–.20**. Además se aplica también a las **traseras**, que antes no tenían clic al despegar. |
| Caña al final del vuelo `25 − 10·trote` | **Confirmado** | Trote, mano con k ≥ .8: **0 saltos de `j3`** (antes 49–95 por pasada). |
| `neckT` de pastar 2,5 | **Confirmado** | Ver F2. |
| Húmero de la mano en [−0,05, 1,2] | **Confirmado** | `Lmin` medido 0,00–0,05 y `Lmax` 1,20. |

## F1–F6 y N3

| Punto | Estado | Medida en v102 |
|---|---|---|
| **F1** chasquido al final del vuelo (paso) | **Resuelto** | Mano con k ≥ .7 al paso: 0 saltos. |
| **F2** hocico bajo tierra | **Mejorado, sin cerrar** | Pastoreo asentado, 6 manadas: bajo el suelo un **15 %** en hembras (mínimo −0,40·s), 10 % en crías y 0 % en machos. **Problema nuevo en la otra dirección:** en el 11 % de las muestras de hembras el hocico queda **más de 1·s por encima** del suelo (p90 1,03·s, máximo 4,4·s). Con `neckT` fijo en 2,5 no se compensa la pendiente: cuesta abajo se hunde y cuesta arriba pasta en el aire. Un macho en transición se capturó a 1,6–2,1·s del suelo. |
| **F3** pecho que cede | **Sin cambios** (no se tocó en v102) | — |
| **F4** guía en la banda de mezcla | **Resuelto** | En huida, la marcha mezclada ocupa ≈3 % de los fotogramas. |
| **F5** clic de la caña de la mano al despegar | **NO resuelto (empeora)** | **42 saltos de `Fj3` por cada 100 despegues** al paso (189 en 451, 4 manadas). Antes eran ≈33. Por clase: hembras 15–38, crías **74–91**. Están concentrados en k .10–.20, con picos de 21–37°. En la captura de perfil, la mano sale casi recta hacia atrás hasta k≈.17 y en el fotograma siguiente aparece el carpo doblado. Al galope, el **59 %** de los fotogramas de mano en k .1–.2 tienen salto. |
| **F6** error de vuelo de la mano | **Paso: resuelto en lo esencial. Trote: no** | Paso: **10–15 %** de los fotogramas de vuelo con error > 1·s (antes 53 %). Trote: **55–94 %** en k < .3 y k > .7, con una media de 1,3·s (antes 65–70 %). El error es casi todo horizontal (`eh` 1,0–1,4·s, `ev` ≈0): es retraso del suavizado `kk`, no alcance. |
| **N3** caña trasera al apoyar | **Resuelto (medido)** | Primer 20 % del apoyo: 0 saltos al paso, 1 al trote y ≈2 al galope. |

## Fallos nuevos

- **N5 (ALTO): clic de despegue en las traseras, causado por v102.** El tramo `k < .08 → 20/15` se aplica a las cuatro patas.
  - Paso, trasera en k .1–.3: 42 saltos de `j3` y 31 de `j4` en 900 fotogramas (en v101 no se registraban).
  - Galope, trasera en k .1–.2: el **71 %** de los fotogramas con salto de `j3`.
- **N6 (MEDIO): galope, trasera en vuelo.**
  - Error > 1·s en el 88 % de los fotogramas de k < .3 (`eh` 1,6·s y `ev` −1,0·s: la pezuña va por debajo del objetivo y atrasada). En k .3–.7 la tasa es del 35–64 %.
  - La cadera (`L`) salta 24–32° por fotograma en k .7–.8 en el 38 % de los fotogramas.
- **n4 (pisotón):** el húmero se queda **clavado en el tope de 1,2** durante todo el pisotón, que se ve rígido. La pezuña sube 1,1–1,3·s y se adelanta 0,1–2,0·s, con mucha variación. En la alerta rápida (`stT=.8`) el pisotón sigue sin verse, porque exige `alT > 1.8`.
- **Codo adelantado:** el 1,5 % de los fotogramas de mano al paso (antes 12,6 %). Corregido.
- **`__air`:** 0–0,3 % de fotogramas con las cuatro patas en el aire fuera de la huida, 0 % de pares al paso. El salto de posición máximo llegó a **2,24** en una pasada (límite 2; en otras fue de 0,3–1,8). Es esporádico y probablemente viene de la separación entre ciervos, no de la pose.

## Valoración (escala AAA)
**7,5/10** (sin cambios).

**Ha mejorado:**
- La mano al paso sigue su trayectoria.
- Final de vuelo limpio al paso y al trote.
- N3 cerrado.
- Codo corregido.

**Lo que más resta**, y es lo que más se ve:
- El tirón del carpo y el corvejón justo después de despegar, en las cuatro patas y sobre todo en crías y al galope.
- Al trote la mano se queda atrás.
- Al pastar, el hocico flota o se hunde según la pendiente.

## Los 5 cambios más importantes que faltan

1. **Quitar el escalón de ganancia del despegue (F5 y N5).** Es lo más visible: un tic en cada paso.
   - Cambiar por rampas continuas: `kk = dt*(15 + (7+25*k*k)*sst(0, .25, k))` y, en vuelo, `k2 = dt*(20 + 25*sst(0, .25, k))` (con el mismo tope de 25 − 10·trote para k > .6).
   - Mejor aún: anticipar el objetivo de `ca`/`pa` en vez de frenar la articulación. Por ejemplo, partir `cur` de la pose de apoyo (`cur0 = pose de j3/j4 al despegar`) y mezclar con `sst(0, .2, k)`.
   - Objetivo: menos de 2 saltos > 20° por cada 100 despegues en las 4 patas, también en crías.
2. **Que la mano y la trasera no se queden atrás al trote y al galope (F6 y N6).**
   - Escalar la ganancia en vuelo con la marcha: `kk *= 1 + .8*W[1]/ws + 1.2*W[2]/ws`.
   - O sustituir el `sm` por un muelle crítico con velocidad (`spr` con ω ≈ 30 y ζ = 1) que siga la velocidad del objetivo.
   - Objetivo: menos del 20 % de fotogramas de vuelo con error > 1·s al trote y menos del 30 % al galope.
3. **Hocico a la altura de la hierba según la pendiente (F2).**
   - Después de posar la cabeza, corregir `neckT += clamp((muzzleY − (hgt + .25·s))/(7·s), −.35, +.35)`, con tope total en [2,1, 2,85].
   - O inclinar el pitch con la pendiente local entre pecho y hocico.
   - Objetivo: más del 90 % de las muestras en [0, +0,6·s].
4. **Pisotón visible y vivo (n4).**
   - Sacar el pisotón del tope del húmero con un objetivo propio: pezuña +1,0·s y adelantada 0,6·s, húmero ≈ 1,0, y carpo flexionado (`j3` +1,2) en la subida.
   - Duración por golpe ≥ 0,35 s, con 2 golpes.
   - En la alerta rápida, que el pisotón empiece con `alT > .15` (cambiar `stT=.8` a 1,2, o permitir el pisotón con `alT > .15` cuando `stT < 1`).
5. **Cadera al galope (N6).**
   - Limitar la velocidad angular de `L` de la trasera a ≈ 18°/fotograma: `|Δ| ≤ dt*18` rad/s.
   - Bajar la recogida de la trasera al galope (`c2*1.5*m2` → `c2*(1.5 − .4*W[2]/ws)`) para que llegue sin `fs` bajo (hoy `fs` medio 0,71–0,77 en k < .3).
   - Objetivo: menos del 5 % de saltos de cadera y una pezuña trasera a menos de 1·s del objetivo en el 70 % del vuelo.
