# Informe 16: ciervos (v101)

Pestaña propia (tab-12, la del probador anterior; no he tocado tab-9) a 1100×680, avance con `sim(1/60,1)`. Mediciones con `__legm`, `__air` y registradores propios:
- `__rec`: saltos de articulación de más de 20° por marcha, pata y fase; error de pezuña en vuelo en unidades de `s`; codo respecto al hombro.
- `__ph`: lo mismo por tramos de `k` (al paso, solo adultas).
- `__muz`: vértice más bajo de la cabeza menos `hgt`.

Las capturas de perfil las hice con `__iso` a pixelRatio 1. Al ocultar el terreno, en ellas no se ve el suelo.

## F1–F4 del informe 15

| Punto | Estado | Medida en v101 |
|---|---|---|
| **F1** chasquido al final del vuelo de la mano | **Casi resuelto** | Al paso, en 900 fotogramas (10 manos), hay **0 saltos de `Fj3`** de más de 20° con k ≥ .8 (antes 103) y 20 de `FL` (antes 70). Entre k=.7 y .8, `L` sube de media de 29° a 52° en unos 4 fotogramas, sin chasquido. El recorte funciona: `fs` baja a 0,54 de media en k=.5 y el húmero toca −0,2 en el 30 % de los fotogramas de k .5–.6. **Pero** el error de vuelo sigue alto: en k .2–.4 la pezuña va 1,3–1,7·s desviada y 0,7–1,0·s por encima del objetivo. Pasa de 1·s en el **53 %** de los fotogramas de vuelo de la mano (antes 46 %), con un máximo de 3,0·s. Ver F5 y F6. |
| **F2** hocico bajo tierra al pastar | **Mejorado, sin cerrar** | En 4 manadas, ninguna muestra queda por debajo de −0,5·s (antes un 34 %). El mínimo es **−0,45·s** (antes −1,37·s). Aun así, el hocico queda bajo el suelo en el 28 %, 53 %, 57 % y 83 % de las muestras, con medianas de +0,25, −0,13, −0,21 y −0,23·s. No hay corrección de altura de `neckT`; solo se ha bajado el pitch. |
| **F3** el pecho que cede no se ve | **Parcial** | `cl` va de −0,20 a +0,15 al paso (±0,14·s en el mundo) y vale 0,45–0,50 al pastar, así que el código hace lo pedido. Sin embargo, el hombro sobre el suelo está a 22,9–23,2 al pastar y a 21,6–26,1 al paso: la bajada no se nota frente a la variación del paso (pendiente y escápula). |
| **F4** la guía en la banda de mezcla | **Resuelto en lo esencial** | En 6 huidas, la mediana de vF de la guía está entre 28 y 40. El 5–23 % de los fotogramas de la manada son de marcha mezclada (antes hasta el 32 %). Con un macho de guía, vF se queda en 26–28 durante el 64 % de la huida, pero eso ya cae dentro del galope gracias a la histéresis `o2`. Sin solapes, el vecino más cercano llega a 84–159 y la manada se extiende hasta 85–324. |

## Los 5 cambios de v101

| Cambio | ¿Está? | Comentario |
|---|---|---|
| Recogida recortada si el húmero quedaría < −0.2 y tope del húmero en [−0.2, 1.4] | **Confirmado** | `leg()` devuelve `false` si `t < −.2`. El `Lmin` medido es −0,20. **Efecto secundario:** en k .3–.6 el codo va por delante del hombro en el 85–90 % de los fotogramas (más de 0,4·s en el 55 %, con un máximo de 1,37·s). En total, el codo va adelantado en el 12,6 % de los fotogramas al paso (en v100 era el 0,24 %). En perfil no queda feo, pero es la N1 al revés. |
| Suavizado en vuelo `dt*(22+25k²)` y caña/cuartilla `dt*25` con k > .6 | **Confirmado** | Al paso el final del vuelo está limpio. **Al trote no basta:** hay 49–95 saltos de `Fj3` con k ≥ .8 por pasada de 600 fotogramas, con un máximo de 33°. |
| Pitch `+.08·gz` al pastar | **Confirmado** | Ver F2. |
| Pecho `cl = .55·(load−.35)·mv + .5·gz` | **Confirmado** (con muelle 20 y .6, no 14 y .55) | Ver F3. |
| Huida `wait ≥ .72` y tope de seguidoras `L.sp*1.6+20` solo al huir | **Confirmado** | En `calm` (guía a 37–40), las seguidoras llegan como mucho a 45–56, que es el tope `L.sp*1.4`. La cría llega a vF 24–25,6, pero no galopa (peso de galope por debajo de .5 el 100 % del tiempo). Ver F4. |
| Balanceo con amortiguación .8 | **Confirmado** | El máximo es de 14,9–15,1° en 6 huidas (antes 17,1°). n2 queda cerrado. |

## Fallos nuevos y pendientes

- **F5 (MEDIO): chasquido de la caña de la mano al despegar.**
  - Al paso, en el primer 10 % del vuelo hay 41 saltos de `Fj3` de más de 20° en 187 fotogramas (≈1 de cada 3 despegues), con un máximo de 33°.
  - En k .1–.2 hay además 28 saltos de `j2` y 14 de `L`.
  - El clic se ha pasado del final del vuelo al principio.
- **F6 (MEDIO): error de vuelo de la mano.**
  - Al trote, el 65–70 % de los fotogramas de vuelo de la mano tienen un error de más de 1·s, con una media de 1,1–1,2·s.
  - Al paso, el 53 %.
  - Las traseras van bien: un 10–16 % de los fotogramas con error, y una media de 0,4–0,6·s.
  - Causa probable: `f.fs` se suaviza con `sm(…,14)`, así que va por detrás de `fsT`. Mientras tanto, `leg(f.fs)` sigue siendo inalcanzable y el tope suelta la pezuña. A eso se suma el retraso de `kk`.
- **N3 (pendiente): golpe de la caña trasera al apoyar.**
  - El 100 % de los saltos de `Hj3` caen en el primer 15 % del apoyo: 44 en 900 fotogramas al paso y 48–108 por pasada al trote (≈2,7 % de los fotogramas).
  - `k2` sigue en `dt*70` en el apoyo. No se aplicó `dt*25` con `st < .1`.
- **Al galope:** las traseras en vuelo tienen un error de más de 1·s en el 54 % de los fotogramas, con un máximo de 3,4·s. Sin cambios.
- **n4 sigue igual:** en el pisotón, el húmero llega a 80° (el tope de 1,4). La pezuña sube 1,2–1,6·s y la alerta dura 3,0 s.
- **Alerta rápida:** `stT=.8` con un pisotón que solo empieza a alT 1,8, así que el pisotón sigue sin verse (comprobado leyendo el código).
- **Comprobaciones sin problema:**
  - `__air`: 0 % de fotogramas con las cuatro patas en el aire, 0 % de pares al paso, salto máximo 0,94 (por debajo del límite de 2).
  - Sin errores de chrome.
- **Incidencia de la prueba:** en 1 de cada 5 llamadas, `__fresh` no hizo aparecer ninguna manada. Es un fallo de `aniSpawn` o de la ruta, no del ciervo.

## Valoración (escala AAA)
**7,5/10**, frente a 7 en v100.

**Ha mejorado:**
- Se acabó el pataleo al final del vuelo al paso.
- El hocico ya no se hunde a fondo al pastar.
- La huida va en una marcha limpia.
- El balanceo respeta su tope.
- Las seguidoras van tranquilas en `calm`.

**Lo que más resta:**
- La mano no sigue su trayectoria en vuelo (F6).
- El clic de la caña al despegar (F5) y el de la trasera al apoyar (N3).
- El hocico sigue rozando bajo el suelo la mitad del tiempo.

## Los 5 cambios más importantes que faltan
1. **Que la mano siga su trayectoria en vuelo (F6).**
   - Que `f.fs` baje al instante y solo suba suavizado: `f.fs = fsT < f.fs ? fsT : sm(f.fs, fsT, 14, dt)`.
   - En lugar de recortar solo la recogida, bajar también el objetivo `lift` de la mano: `ty -= (1-fs)*.5*lift*s`.
   - Objetivo: menos del 15 % de los fotogramas de vuelo de la mano con un error de más de 1·s, al paso y al trote.
2. **Despegue de la mano sin clic (F5).** Durante los primeros 3 fotogramas de vuelo (o k < .12):
   - `k2 = dt*20` para `j3`/`j4`.
   - `kk = dt*15` para `L`/`j2`.
   - Arrancar `cur` con `Math.pow(sin(...), 1.8)` para que la recogida empiece más suave.
   - Objetivo: menos de 2 saltos de `Fj3` de más de 20° por cada 100 despegues.
3. **Caña de la trasera al apoyar (N3) y caña de la mano al trote.**
   - `k2 = min(1, dt*25)` mientras `f.st < .12`.
   - En vuelo, `k2 = dt*(f.k > .6 ? 25 - 10*W[1]/ws : 45)`.
   - Objetivo: menos del 1 % de saltos de más de 20° al trote en las cuatro patas.
4. **Hocico sobre la hierba (F2).**
   - Corregir la altura tras posar la cabeza: si `muzzleY < hgt + .25·s`, restar `(hgt + .25·s − muzzleY)/(7·s)` a `neckT`.
   - O, como mínimo, `neckT = min(neckT, 2.5)` cuando `gz > .5`.
   - Objetivo: menos del 10 % de muestras bajo el suelo.
5. **Codo y pisotón.**
   - Que el tope del codo no lo adelante: subir el mínimo del húmero a −0,05 y suavizarlo con `softplus` (ancho .1), compensando con el punto 1. Objetivo: el codo por delante del hombro en menos del 3 % de los fotogramas al paso.
   - En el pisotón, húmero ≤ 1,2 con la pezuña adelantada 0,8·s (n4).
   - En la alerta rápida, que el pisotón empiece en `alT > .2`.
