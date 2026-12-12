# Informe alien 2 (v120 a v122): escalada, pies fijos y lo que falta

Probado en el Laboratorio (`?lab`) con `__game.sim(1/60, n)` y medido fotograma a fotograma.
- Versión: empecé en v120. Durante la sesión el service worker recargó la página varias veces y acabé en **v122**. Las medidas de escalada son de v120–v121; las de pies, rampa y cámara, de v122.
- Unidades: "m" = unidades del mundo (el alien mide ≈41 m y su zapatilla ≈7 m); "u" = unidades internas del alien (×0,41).
- "Salto de pose" = segunda diferencia máxima de los vértices, en m/fotograma². Referencia: al andar en llano es 0,3–1,4.
- "Dentro" = profundidad de un vértice dentro del bloque, medida con `hgt` y la distancia a la cara más cercana.

## Nota: 7 / 10 (antes 6,5)

Avances claros:
- El frenado ya no patina: de 13,6 m a 0,49 m.
- El pie se adapta a la rampa de 30°: la punta se hunde 0,41 m (antes 1,37).
- La raíz ya no salta en los escalones.
- La escalada funciona y nunca se queda atascada en el recorrido recto: escalón 12 → borde 40 → muro 100 → caída, andando y corriendo.

Lo que la aleja del nivel profesional:
- El cuerpo y las manos atraviesan los bloques.
- Las manos flotan en la última parte del tirón.
- Hay saltos de pose al cambiar de fase.
- La cámara da saltos de 60 a 100 m.
- La caída de 100 m se hace andando en el aire.

## Medidas comparadas con el informe 1

| Prueba | Informe 1 | Ahora |
|---|---|---|
| Andar estable, deslizamiento por pisada | 0,1–0,2 m | 0,25–0,34 m (otro método; igual a simple vista) |
| Correr estable | 0,72–0,84 m | 0,74–0,84 m (sin cambio: el bloqueo tarda 3 fotogramas en llegar a k = 1 y el apoyo dura 11) |
| Frenar desde 105 (`tx = x+8`) | 13,6 / 5,7 m | **0,49 / 0,18 m**. De 101 a 0 en ≈24 fotogramas (0,4 s), recorre 7,7 m. El torso se echa atrás hasta −0,09 rad. |
| Andar y frenar | 7,3 m | **0,65 m** |
| Giro de 180° en el sitio | 9,0 / 16,5 m | 5,1 / **10,6 m**: ya da pasos (el pie sube hasta 4,1 u), pero ver el fallo M3 |
| Giro de 90° | 6,5 / 8,8 m | 2,5 / 2,05 m |
| Sigilo (`P.sneak = 1`) | — | 0,23–0,31 m con `P.duck = 0`; **2,05–2,28 m** con `P.duck` atascado (fallo A1) |
| Rodilla, bajada diagonal andando (340,200 → 160,290) | 27 fotogramas invertida | 0 fotogramas fuera de lo normal en llano. Arreglado. |
| Rodilla, diagonal corriendo por la rampa de 30° | — | 7 fotogramas de 250 con la rodilla −8 a −11 u por detrás de la línea cadera-tobillo (pie en el aire, fh 4–8, gd ±5–7) |
| Punta o talón bajo el suelo: 30° / 20° corriendo | −1,37 / −0,58 m | **−0,41 / −0,26 m** |
| Saltos de pose en la rampa | 16,8–20,6 | 2,8 (30° andando), 3,5 (30° corriendo), 5,3 (20° corriendo) |

## Fallos

### ALTO

**A1. El bloqueo de pies se apaga para siempre: `P.duck` se queda en un número desnormalizado.**
- Medida: tras un rato en el laboratorio, `P.duck = 2e-323`. Como `!P.duck` es falso, `AL.fl[*].on` se queda en 0 (también quieto y en sigilo). El sigilo patina 2,05–2,28 m por pisada; con `P.duck = 0`, 0,23–0,31.
- Causa: `P.duck += (dT-P.duck)*k` decae de forma exponencial. Con valores desnormales el redondeo deja 4 ulp × 0,883 → 4 ulp, y nunca llega a 0. La condición `pl=...&&!P.duck&&...` (en `poseAlien`, bloqueo de pies) lo trata como agachado.
- Arreglo: `P.duck>.02` en la condición y `if(P.duck<1e-3)P.duck=0;` tras el filtro. Revisa también otros `!P.x` con decaimiento exponencial (`P.hop`, `P.sitK`…).

**A2. El cuerpo atraviesa los bloques al acercarse, en los lados y durante el muro.**
- Medidas:
  - Fase A (aproximación): zapato 5,5 m dentro del escalón; cuerpo 8,3 m (borde) y **9,8 m** (muro).
  - Muro, fase B (todo el ascenso): cabeza 5,8 m y cuerpo 5,5 m dentro de la pared. La captura de lado lo confirma: medio cuerpo cortado por la cara del muro.
  - Corriendo, hasta 14 m.
  - Andando junto al bloque sin escalar (z = 72): cuerpo **8,1 m** dentro de la cara lateral (5,1 a z = 75; 2,1 a z = 78). Contra el muro de 100 desde atrás (no escalable), se para con el centro en la cara (x = 370), con medio cuerpo dentro.
- Cómo reproducirlo: `P.x=170,P.y=0 → P.tx=420`; o `P.x=220,P.y=72 → P.tx=360`.
- Causa:
  - `move()` solo detecta el escalón en el centro: `if(hgt(P.x,P.y)-hgt(ox,oy)>6)`. El cuerpo, de radio ≈9 m, ya está dentro cuando salta.
  - `climbTry` lleva el cuerpo a `D = 6.5` de la cara, con `lean .1` hacia la pared.
  - `collide()` solo tiene en cuenta objetos y ciervos, no el terreno.

**A3. Las manos no se apoyan en el borde en la segunda mitad del tirón, y entran en la pared.**
- Medidas (distancia de la punta de la mano al bloque; negativo = dentro):
  - Escalón (fase C): de 1,4 a **13 m** por encima del borde. Las manos suben con el cuerpo y nunca empujan.
  - Borde: 1,2–1,4 m mientras la raíz sube de 12 a 25. Después suben hasta 13,9 m mientras el cuerpo sigue subiendo de 26 a 40.
  - Muro (fase C): bien hasta y ≈ 87; luego, 13,8 m en el aire.
  - En la fase A, la mano derecha está **6,3 m** (borde) y **7,0 m** (muro) dentro del bloque. En la fase B, a −0,5 m (dentro). Al empezar la B, −3,3 m.
- Causa: en `poseAlien` la mano sigue a `C.reach`, en el espacio de `AL.UB`. No hay un objetivo de IK fijo en el mundo `(C.ex ± lateral, C.top)` durante C.

**A4. Saltos de pose al cambiar de fase.**

| Momento | Salto | Causa |
|---|---|---|
| Inicio de la escalada | zapato 5,4–6,6 | `P.w=Math.min(P.w,.4)` y `P.speed=0` de golpe: w pasa de 1 a 0,37 en un fotograma |
| Inicio de D (los 3 tipos) | cabeza 5,5–5,9 | `C.lean` acaba C en 0 (`.55*sin(π·a)`) y D empieza en `.15*(1-u)`: `U.rotation.x` salta de 0,00 a 0,15 |
| Fin de la escalada | cabeza 5,0–5,2 | `P.land=.6` instantáneo: `U.position.y` pasa de 27,1 a 22,9 u en un fotograma, sin haber caído |
| Inicio de B en el muro | pierna/brazo 8,8–10,8 | la pose de pierna `cw` entra sin mezcla |
| Inicio de C en el muro | pierna 8,8 | ídem |
| Aterrizaje tras caer 100 m | cabeza 8–9 | aplastado instantáneo (`U.position.y` de 24,8 a 18 en 2 fotogramas) |

En una primera pasada también vi un pico aislado de 32 en la fase C del escalón (fotogramas 81–82), que no se repitió.

**A5. La cámara salta 60 m y 100 m en un fotograma.**
- Medida: con seguimiento, `camera.position.y` pasa de 1504 a 1564 al coronar el muro (cam.x = 310,3) y de 1564 a 1464 al caer por detrás (cam.x = 370,4), con el cuerpo aún arriba.
- Causa: `placeCam()` mira a `hgt(cam.x,cam.y)+L`, que es escalonado, y no a la altura real del cuerpo `AL.ry`.

### MEDIO

**M1. Cae 100 m andando.**
- Medida: durante los ≈32 fotogramas de caída sigue el ciclo de andar (`P.w = 1`, `fh` alterna de 0 a 4,1 u, `speed = 40`, `U.rotation.x = −0,01`). Aterriza a vy −331 y sigue andando a 40 sin pararse.
- Tampoco duda en el borde: sale de la cara de 100 m sin frenar.
- Causa: la rama de caída de `A.ry` (gravedad 620) no cambia la pose ni la marcha.

**M2. La escalada en diagonal se orienta con la dirección de marcha, no con la normal de la pared.**
- Medida: llegando en diagonal, `P.clm.nx,nz` es (0,87; 0,50) o (0,71; 0,71). El alien trepa de lado al muro, con la mano 5,8–8 m dentro y el cuerpo 10,8 m dentro.
- Causa: `climbTry(mx,my)` usa el vector de movimiento como normal.

**M3. Tirón al soltar el bloqueo en giros grandes.**
- Medida: en el giro de 180°, el pie 1 se suelta con error > 11 u (zl 10,6 / xl 8,7) cuando aún apoya (fh = 0). Resbala **6 m en 6–9 fotogramas** hasta su sitio (unos 0,7–1 m por fotograma).
- Además, al acabar el giro los pies quedan abiertos (zl 9,3 / −1,0 u) y no se cierran.
- Causa: con `F.rel=1` el pie vuelve a la pose procedural sin levantarse. No hay paso de cierre cuando `w → 0`.

**M4. `P.stuck` no se pone a 0 al escalar.**
- Medida: con `P.stuck` arrastrado (≥0,4), la escalada del escalón en z = −66 acabó con el destino borrado (`P.tx = 215`) y el alien parado arriba del escalón. Con `P.stuck = 0`, las 10 combinaciones (z = ±62, ±66, 68; andando y corriendo) terminan bien.
- Causa: `climbTry` pone `P.mv=0`. Solo `go()` pone `P.stuck=0`.

**M5. Rodilla hacia atrás corriendo en diagonal por la rampa de 30°.**
- Medida: −8 a −11 u durante 7 fotogramas (fotogramas 42–59), con el pie en el aire y `A.gd` de ±5 a 7.
- Andando está arreglado.

### BAJO

- **B1.** La escalada no se puede cancelar. Si das la vuelta a mitad del muro (t = 0,5 s), sigue subiendo 1,3 s más y luego baja dejándose caer. No es grave, pero en BotW o A Short Hike soltarse es instantáneo.
- **B2.** No reacciona ante un muro no escalable (> 80): se para con la cara en la pared, sin mirar arriba ni encogerse de hombros.
- **B3.** De espaldas en la fase B no se ven los brazos (quedan a la altura de la cabeza). La pose se lee como "pegado a la pared", no como "trepando". Faltan brazos alternos por encima de la cabeza y las piernas abiertas.
- **B4.** El correr no mejoró con el bloqueo: 0,8 m por pisada. Una rampa de `k` de 20/s es lenta para un apoyo de 11 fotogramas.

Bien: no hay NaN, nunca se queda atascado en el recorrido recto, el control responde al acabar (sigue al destino a 16→40) y el frenado tiene peso (−0,09 rad hacia atrás).

## Los 8 cambios con más impacto visible

1. **Radio de choque contra el terreno (arregla A2 y M2).**
   - En `move()`, muestrear `hgt` en 5 puntos a **r = 9 m**: delante, ±45° y ±90°.
     - Delante sube más de 6: parar o llamar a `climbTry` con el centro a 9 m de la cara.
     - En un lado sube más de 6: proyectar el movimiento sobre la tangente (deslizar a lo largo del muro).
   - En `climbTry`, calcular la normal con el gradiente en el borde: `n = -(h(x+2,z)-h(x-2,z), h(x,z+2)-h(x,z-2))` normalizado, y orientar `P.yaw` con ella.
   - Objetivo: penetración < 0,5 m.
2. **Pared a distancia y torso separado en el muro.**
   - `D` de 6,5 a **9** para `wall` y `mantle`.
   - `C.lean` en la fase B de +0,1 a **−0,12** (la cabeza se aparta de la pared).
   - Brazos alternos: mano alta a `top-30+hk·…`, a 0,3 m de la cara.
   - Objetivo: cabeza y cuerpo dentro < 0,5 m (ahora 5,8).
3. **IK de manos fijas en el mundo durante C (arregla A3).**
   - Al entrar en C, fijar `hL/hR = (C.ex + C.nx·0.5 ± C.nz·4.5, C.top + 0.4, C.ez ± …)`.
   - Mientras la cadera esté por debajo de `top`, el codo se dobla. Después la mano se queda y el brazo se estira ("empujar").
   - Soltar en D con mezcla de 0,15 s.
   - Objetivo: hueco mano-borde < 1 m en toda la fase C.
4. **Quitar los saltos de pose de la escalada (A4).**
   - Al entrar: `P.w` hacia 0,4 en 0,12 s (`P.w += (0.4-P.w)*dt*12`), no de golpe.
   - D: `C.lean = Cfin + (0-Cfin)*u`, con `Cfin` = valor al acabar C (0), en lugar de 0,15.
   - Fin: no poner `P.land=.6`; si se quiere asentar, `P.land` objetivo 0,3 con subida en 0,08 s.
   - Pose `cw` de piernas: mezcla de 0,15 s al entrar y al salir de B.
   - Objetivo: salto < 3 en todas las fases.
5. **Cámara a la altura real del cuerpo (A5).**
   - En `placeCam`: `cam.fy += (AL.ry - cam.fy)*min(1, dt*5)` y usar `cam.fy + L` en lugar de `hgt(tx,tz) + L`.
   - Objetivo: < 3 m por fotograma.
6. **Caída y aterrizaje con pose (M1).**
   - Si `A.vy < -60`, congelar `P.ph`, `P.w → 0` en 0,1 s, brazos arriba (hombro +1,1 rad, codos 0,5), rodillas recogidas 0,35 rad y antena hacia arriba.
   - Al aterrizar con `vy < -250`: `P.speed *= .15`, 0,35 s de recuperación (aplastado `land = 1` con subida de 2 fotogramas), polvo de 8 partículas.
   - En el borde: si la caída es > 30, frenar a 0 en el borde y tambalearse 0,6 s, salvo que se insista con un segundo toque.
7. **Bloqueo de pies robusto (A1, M3, B4).**
   - `!P.duck` → `P.duck<.02` (y `P.duck=0` si < 1e-3).
   - La rampa de `F.k` de 20/s a **45/s** al correr.
   - Si el error pasa de 11 u con el pie apoyado, forzar un paso de 0,18 s levantando 3 u, en vez de deslizarlo.
   - Paso de cierre cuando `w < .1` y `|zl| > 4 u`.
   - Objetivo: correr ≤ 0,4 m; girar 180° ≤ 1 m por pie.
8. **Reposo vivo y "no puedo subir".**
   - Rodillas a 0,1 rad y contrapposto cada 4–7 s (ahora `U.x` oscila ±2,2 u, `U.y` solo 0,26 u).
   - Respiración `U.position.y ±0,5 u` a 0,25 Hz.
   - Ante un muro > 80: mirar arriba 0,6 s (`hyaw` y cabeza −0,4 rad) y un pequeño encogimiento de hombros.

## Lo que más falta para un nivel profesional (A Short Hike, Alba, Tunic, BotW pequeño)

Por orden:
1. Caída y aterrizaje con pose (cambio 6).
2. Choque lateral con el terreno (cambio 1).
3. Salto voluntario o salto de hueco: ahora solo existen `hop` (gestos) y `sHop` (piedras).
4. Equilibrio en bordes: tambalearse al asomarse a un borde de más de 30 m. Ya existe el equilibrio en piedras (`P.bal`), así que se puede reutilizar.
5. Empujar o apoyarse en paredes al chocar andando: manos a la pared y paso corto.
6. Reposo con más vida (cambio 8).
7. Deslizarse por pendientes > 35°.

El sigilo ya existe y, con el bloqueo arreglado, apoya bien (0,23–0,31 m).
