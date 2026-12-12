# Informe 15: ciervos (v100)

Pestaña propia (tab-12) a 1100×680, avance con `sim(1/60,1)`. Mediciones con `__legm`, `__air` y un registrador propio (`__rec`): despegues por pata, codo respecto al hombro, saltos de articulación por fase, error de pezuña en unidades de `s`, marchas por ciervo. Para las capturas de perfil uso un render propio con `__iso`, a pixelRatio 1.

## Puntos del informe 14

| Punto | Estado | Medida en v100 |
|---|---|---|
| **N1** latigazo del codo | **Confirmado (con efecto secundario)** | El codo va por delante del hombro en el 0,24 % de los fotogramas al paso, con un máximo de +0,05·s. Antes era el 23 %, con un máximo de 1,29·s. Al galope pasa en el 1,9 %, con un máximo de 0,16·s. **Pero** el tope del húmero crea un chasquido nuevo, ver F1. |
| **N2** secuencia lateral | **Confirmado** | Despegues de la cierva al paso: TD@84 → DD@96 → TI@108 → DI@120 → TD@132 → DD@144. Cada trasera va seguida de la mano del mismo lado (LH→LF→RH→RF) a intervalos regulares de 12 fotogramas. |
| **N3** caña al trote | **Parcial** | Traseras: 0–2 saltos de más de 20° en 330 fotogramas. Antes había ~26 en el TD. Manos: 26–47 saltos (un 8–10 %), con un máximo de 31–35°. No se aplicó `k2 = dt*25` en el primer 10 % del apoyo. |
| **N4** crías trotonas | **Mejorado** | En 1500 fotogramas de paso con 2 crías, trotan un 19 % del tiempo (antes un 90 %). Cambian de marcha unas 5 veces por minuto cada una (antes 10). Con la manada a v16, la cría va a vF 8,1 y camina. |
| **N5** rezagados en la huida | **Mejorado** | En 5 huidas, el vecino más cercano llega a 93–171 (antes 216–239) y no hay solapes (holgura mínima +4,5). La manada se extiende hasta 229–379, que es casi la longitud nominal de la fila (4 × 66 × 1,25 ≈ 330). **Pero** en 1 de cada 5 huidas, la guía pasa el 70 % del tiempo en vF 20–25 y el 32 % de los fotogramas son de marcha mezclada (F4). |

## Los 5 cambios de v100

| Cambio | ¿Está? | Comentario |
|---|---|---|
| `GAIT[0].off=[.75,.25,0,.5]` | **Confirmado** | Ver N2. |
| Húmero de la mano limitado a [.15, 1.4], `cur` acabado en k=.85, `kk=dt*(22+45k²)` | **Confirmado, con efecto secundario (F1)** | El húmero se queda clavado en el tope (9°) entre k=.35 y k=.70. |
| Marchas por vF, trote `sst(10,13)`, galope `sst(22,28)`, paso a 1,5 Hz | **Confirmado** | Con la guía a v16, la zancada dura 48 fotogramas (1,25 Hz). Los 1,5 Hz solo se alcanzan con vF ≥ 10. Las bandas tienen margen (o1/o2). |
| Huida: `wait ≥ .6` y seguidoras hasta `L.sp*1.6+20` | **Confirmado** | **Ojo:** el tope de las seguidoras se aplica en todos los estados, no solo en la huida. En `calm` (guía a 40), las seguidoras van a 46–54 durante 2 s y la cría galopa (vF 27). |
| Pecho que cede, ondulación lateral, pitch +.17·gz | **Confirmado en código, poco visible y con un efecto secundario (F2 y F3)** | `cl` va de 0,08 a 0,15 (±0,04·s), así que el pecho cede ≈0,17 u en el mundo y no se ve. `bd` va de −0,07 a 0,03. El pitch al pastar es de 0,07–0,25. |
| La cabeza anticipa el giro | **Confirmado** | `ant` tiene siempre el signo del giro (363 de 363 casos con `|ant|>.1` y `|yr|>.2`), con un tope de 0,5 rad. |
| Alerta: quieto → cabeceo de engaño → pisotón | **Confirmado** | Con `sp=0`, el cuello sube de 0,3 a 1,76 entre alT 0,8 y 1,7 y luego baja a 0,3. Desde alT 1,8, `stomp` decrece. La pezuña sube 1,0·s en dos golpes, a alT ≈ 2,2 y 2,9. La alerta dura entre 3,7 y 3,9 s. |

## Fallos nuevos

### F1 (GRAVE): la mano se queda colgada en el tope y luego chasquea
Al paso, cada vuelo de mano dura 17 fotogramas:
- **k .35–.70:** `L` se queda clavado en 9–11° (el tope de 0,15 rad). La IK ya no llega, así que la pezuña va **2·s por detrás y 1·s por encima** de su objetivo. El 46 % de los fotogramas de vuelo de la mano tienen un error de más de 1·s.
- **k .70 → .87:** `L` pasa de 10° a 55° (+45° en 3 fotogramas) y `j3` pasa de 96° a 48° (−48°).

En 900 fotogramas al paso hay 103 saltos de `Fj3` de más de 20° en k ≥ .8, y 70 de `FL`. Se ve como un "pataleo" al final del vuelo. Es el clic de N1, que se ha movido del despegue a la llegada.

### F2 (MEDIO): el hocico se hunde en el suelo al pastar
Comparo el vértice más bajo de la cabeza con `hgt` en ese mismo punto. En 3 manadas, el hocico está bajo tierra en el **64 %** de las muestras de pastoreo. En el 34 % está más de 0,5·s por debajo, y llega a −1,37·s (≈ −3,4 u).

En v99 quedaba entre 0,8 y 3,2 u por encima del suelo. Es una regresión: el `pitch +.17·gz` baja el arranque del cuello, y `hT` corrige el ángulo de la cabeza pero no su altura.

### F3 (MENOR): el pecho que "cede" no se ve
Al paso casi siempre apoyan las dos manos, así que la media de `load` apenas cambia y `cl` se queda en 0,08–0,15. Además, el pecho no baja al pastar: el hombro está a 22–24,8 u al pastar y a 21,4–24,4 u al paso.

### F4 (MENOR): la guía se queda en la banda de mezcla
Con `wait = .6`, la velocidad máxima es 60, que para la cierva da vF 24, justo dentro de `sst(22,28)`. En una de las 5 huidas, la guía va a vF 20–25 durante 293 de 421 fotogramas, y el 32 % de los fotogramas de la manada son de marcha mezclada (ningún peso pasa de 0,8). El punto 2 de N5 (que la guía no se quede en la mezcla) no se aplicó.

### Otros
- Al galope, la trasera en vuelo tiene un error de más de 1·s en el 46 % de los fotogramas, con un máximo de 3,6·s. No es nuevo, pero no se había medido.
- **n2 sigue igual:** el balanceo llega a 17,1° con un tope de 15°.
- **n4 sigue igual:** en el pisotón, el húmero se queda en el tope de 80°.
- **n1 no se reproduce:** las orejas llegan a −0,80.
- La alerta rápida (`dA < 115` sin ruta de huida) pone `stT = .8` y `stomp = .7`, pero el pisotón solo empieza a alT 1,8, así que nunca se ve.
- En los primeros ~10 fotogramas tras aparecer, las pezuñas en apoyo tienen un error de hasta 4·s. Seguramente pasa fuera de cámara.
- **G3:** en `__air`, el salto máximo es 2,09, rozando el límite de 2.

## Valoración (escala AAA)
**7/10**, frente a 6,5 en v99.

**Ha mejorado:**
- La secuencia de paso es correcta.
- El codo ya no adelanta al hombro.
- Las crías caminan.
- La huida es compacta y sin solapes.
- La alerta tiene una buena coreografía, y la cabeza anticipa los giros.

**Lo que más resta:**
- El pataleo al final de cada vuelo de mano (F1).
- El hocico que atraviesa el suelo (F2).

## Los 5 cambios más importantes que faltan
1. **Que el tope del húmero recorte el pliegue en vez de soltar la pezuña (F1).** Dentro de `leg(fs)`, comprobar también la IK:
   - Calcular `t0` y `be` y devolver `false` si `l.front && t0+be < .15`. Así el bucle `fsT` reduce el pliegue hasta que la pezuña sea alcanzable con el codo detrás.
   - Suavizar el tope: `p1 = .15 + .12*Math.log1p(Math.exp((t0+be-.15)/.12))`.
   - En vuelo de la mano con k > .6, usar `kk = dt*18` para `L` y `j2`, y `k2 = dt*25` para `j3`.
   - Objetivo: ningún salto de `Fj3` o `FL` de más de 20° al paso y un error de vuelo de menos de 0,5·s.
2. **Hocico sobre la hierba (F2).**
   - Bajar el pitch al pastar a `+.08·gz`.
   - Tras posar la cabeza, si `muzzleY < hgt + .3·s`, restar `(hgt + .3·s - muzzleY)/(7·s)` a `neckT` (que el cuello suba lo que falte), o limitar `neckT ≤ 2.45` con gz.
3. **La guía, fuera de la banda de mezcla (F4).** En la huida, usar `vMax = wait<1 ? Math.max(72, 100*wait) : 100` (vF ≥ 28,8 para la cierva) o subir el mínimo de `wait` a 0,72. Aplicar el tope `L.sp*1.6+20` solo en `flee` y dejar `max(L.sp*1.4,30)` en `walk` y `calm`.
4. **Caña de la mano al trote (N3, lo que queda).** `k2 = min(1, dt*25)` mientras `f.st < .1`, y en el LO de la mano `k2 = dt*30` durante los primeros 2 fotogramas de vuelo. Objetivo: `trotFj3` con menos del 2 % de saltos de más de 20°.
5. **Peso visible del tronco (F3).**
   - `spr(a,'cl', .55*(load-.35)*mv + .5*a.gz, 14, .55)`, para que ceda ±0,1·s al paso y baje 0,5·s al pastar.
   - Al galope, un golpe de 0,25·s en el TD de cada mano.
   - De paso, balanceo con `z` 0,8 (n2) y húmero del pisotón ≤ 1,2 con la pezuña adelantada 0,8·s (n4).
