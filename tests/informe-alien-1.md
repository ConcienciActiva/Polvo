# Informe alien 1 (v118): animación y dibujo del protagonista

Probado en el Laboratorio (`?lab`: llano, rampas de 10/20/30°, escalones y baches) y en el juego normal (tras pulsar #tcont). Todo se simuló con `__game.sim(1/60, n)` y se midió fotograma a fotograma. Las capturas están hechas con `__lab.paused`, la cámara a z 5–5,5 y elevaciones de 0,08 a 0,61 rad.
Unidades: "m" son unidades del mundo. El alien mide unas 41 m de alto (escala 0,41) y su zapatilla, unas 7 m. "u" son unidades internas del alien.

## Nota: 6,5 / 10

En llano y con los gestos está a buen nivel:
- el ciclo de andar y correr es limpio, los pies apenas resbalan en marcha estable y hay anticipación al arrancar;
- la mochila, la antena y el parpadeo tienen inercia, se inclina en las curvas y la mirada está viva;
- no hay NaN y los brazos no atraviesan ni la cabeza ni el cuerpo.

Lo que lo aleja de un juego profesional son las **transiciones**: frenar, girar en el sitio y pisar terreno con cambios bruscos. Ahí los pies patinan mucho, el cuerpo frena "en seco" sin peso y la raíz da saltos.

## Medidas de referencia (lo que está bien)

| Prueba | Resultado |
|---|---|
| `T.suite()` en llano | Brazo dentro de la cabeza ≤ 0,027 (rascarse). Mano-ojo ≥ 11,8 u. Separación zapatos/piernas al andar 1,5 / 5,1 u. NaN = 0. |
| `T.jumps()` en llano | Gestos 1,4–2,9 u por fotograma, sentarse 2,3, correr 7,5. Son coherentes con la velocidad del pie: no hay saltos de pose. |
| Brazo dentro del torso (medida nueva: perfil de `A.base`, 30 % distal del tubo) | 0 en reposo, al andar, al correr y sentado. |
| Deslizamiento del pie apoyado, marcha estable | Andar 0,1–0,2 m por pisada. Correr 0,72–0,84 m por pisada (≈10 % de la zapatilla: aceptable). |
| Anticipación al arrancar | `P.antic` 0,17 s, agachado `P.bo` −2,9, brazos `A.aw` 1,0. Bien. |
| Inclinación en curva corriendo | `P.bank` hasta 0,17 rad. Bien. |
| Sobrepaso al girar en el sitio | 0,11 rad. Bien. |

## Fallos

### ALTO

1. **Los pies patinan al frenar.**
   - Cómo reproducirlo: correr a 105 y poner el destino 6–8 m delante (`g.go(P.x, P.y+8)`).
   - Medida: un pie recorre **13,6 m apoyado** en el suelo (casi dos zapatillas); el otro, 5,7 m. Al andar y frenar: 7,3 m. La primera y la última pisada de una carrera resbalan 3,0 y 3,15 m (las demás, 0,75).
   - Causa:
     - La velocidad cae casi en seco: `P.speed += (want-P.speed)*dt*8` en `move()`, ~l.1588. Baja de 105 a 32 en 10 fotogramas y a 8 en 20.
     - Después, el peso de la marcha `P.w` tarda ~1,3 s en llegar a 0 (`dt*4.5`, l.1603). La zancada `foot(u)*w` se encoge con los pies en el suelo y los arrastra hasta la posición de reposo, en lugar de dar un paso para cerrar.

2. **Girar en el sitio es un patinaje.**
   - Cómo reproducirlo: quieto, `P.tyaw = P.yaw + π`.
   - Medida: en un giro de 180° (≈1 s) los pies se arrastran **9,0 y 16,5 m**; en uno de 90°, 6,5 y 8,8 m. El pie se levanta como mucho 0,6 m.
   - Causa:
     - `spin` (l.1603) solo hace avanzar `P.ph`, así que hay un "paso" adelante-atrás en el eje del cuerpo.
     - Los pies van pegados a la raíz, que gira (`A.root.rotation.y = -P.yaw`, l.1370). No hay pies fijos en el mundo mientras el cuerpo rota.

3. **El frenado no tiene peso.**
   - Medida: al parar desde 105, la inclinación del torso `A.U.rotation.x` pasa de 0,25 a 0,06 en 10 fotogramas y a 0 sin rebote. La mochila `A.pr.x` llega como mucho a −0,05 y el agachado `P.bo` a −0,8.
   - Falta: echarse atrás al frenar (anticipación), el sobrepaso hacia delante al parar, el polvo y el "derrape" de la última pisada.
   - Causa: el término de la inclinación en l.1248 solo depende de `P.lean` y `w`. Al frenar solo actúa `P.bv -= 24` (l.1589) cuando `P.fast` y la velocidad baja de 25.

### MEDIO

4. **La raíz salta de golpe en escalones y bordes.**
   - Cómo reproducirlo: Laboratorio, de (−355,−245) a (−65,−245).
   - Medida: `A.root.position.y` salta **5 m en un fotograma** en cada escalón (8 veces en el recorrido). El pie apoyado queda hasta 5,06 m por debajo de la superficie (se mete en la contrahuella) o 3,1 m por encima. Saltos de vértice de 9,9 a 15,5 u por fotograma (andar o correr).
   - Causa: `A.root.position.set(P.x, hgt(P.x,P.y)+A.sh, P.y)` (l.1370) no suaviza `hgt`; solo `A.sh` (piedras) se suaviza.
   - Impacto: en el mapa normal el suelo es suave (no lo vi saltar), pero cualquier borde, roca o puente que cambie `hgt` de golpe lo hará.

5. **Rodilla invertida en bajada diagonal pronunciada.**
   - Cómo reproducirlo: Laboratorio, de (340,200) a (160,290) por la rampa de 30°, andando.
   - Medida: **27 fotogramas** con la rodilla hacia atrás (desviación −2,26 u respecto a la línea cadera-tobillo), con el pie de arriba `A.gd` = +5,1. También algún fotograma suelto corriendo (−0,9 u en la fase alta del vuelo, `fh` = 11). Es intermitente: depende del cambio de peso aleatorio.
   - Causa: en `poseAlien` ~l.1228–1231 el IK de dos huesos usa `a = al + ca` sin restringir el plano. Cuando `dY` se acerca a −0,5 (el pie alto de la pendiente) y `z` es negativo, `al` gira más de 90° y la rodilla cruza la línea. La corrección de `drop` (l.1228) solo sube la cadera hasta `ANK+8`.

6. **Pies que se hunden en pendientes de 30°.**
   - Medida: la suela apoyada queda hasta −0,34 m (≈0,8 u) bajo el suelo. La punta o el talón, hasta **−1,37 m (3,3 u)**. En la de 20° corriendo, −0,58 m. En baches corriendo, −0,83 m.
   - Causa:
     - El ajuste de suela (l.1243–1245) limita la subida a `Math.min(3.2, lift)`.
     - La inclinación del pie `gF`/`gS` está limitada a ±0,35 rad (20°), menos que la rampa de 30° (0,52 rad).

7. **Saltos de pose corriendo sobre cambios de pendiente.**
   - Medida (segunda diferencia de los vértices, en u por fotograma²): **16,8** en la cresta de la rampa de 20° (x≈49) y **20,6** en baches (x≈193). En llano corriendo es 5–6.
   - Causa: `A.gd` se filtra con `dt*14` (l.1226), pero el `GD` objetivo salta cuando el pie muestreado `foot(u)` cruza la cresta. Además, `drop` usa `min(gd)` sin filtrar aparte.

### BAJO

8. **Pose de reposo rígida.** Brazos rectos colgando y piernas rectas y paralelas. El cambio de peso (`A.ws`) solo aparece tras 3 s quieto y es pequeño: `U.position.x = ws*1.4`, 0,035 rad. Respiración: escala 0,9 %/0,6 %/1,2 % (l.1252); no se lee a la distancia de juego.
9. **Sentado flota un poco y los pies se hunden.** La base del cuerpo queda 0,23 m (0,56 u) sobre el suelo y las zapatillas −0,09 m (con el contorno). Falta aplastar la base contra el suelo.
10. **Poco contraste a la distancia normal.** El alien es verde sobre hierba verde. A z 1,6 la silueta solo se sostiene por el contorno de 0,7 px (`OUTU.uPX`) y la mochila roja.
11. **Antena con reposo torcido.** Quieta, `ANT.x` ≈ 4,2 de forma permanente (`P.wind` ≈ 0, así que el viento no lo explica). Revisa el término `vx*.9` y `idle` en `antennaStep` (l.1492): la antena no vuelve al centro.
12. **Velocidad de arranque.** Tras la anticipación, la aceleración es exponencial (`dt*3.2` corriendo): el primer paso resbala 1,5 m (andar) y 3,0 m (correr).

No encontré:
- z-fighting en ojos o raya (`polygonOffset` −6/−10);
- piezas que desaparezcan según el ángulo (probé con la cámara a ras de suelo, isométrica, de espalda y de lado);
- contornos rotos.

No pude medir el parpadeo temporal del contorno (el panel va a pocos fps).

## Los 8 cambios más importantes (ordenados por impacto visible)

1. **Bloqueo de pies (foot-lock) en mundo durante el apoyo.**
   - Al entrar en apoyo (`fh < 1e-3`), guardar la posición del tobillo en el mundo. Mientras dure el apoyo, usar esa posición en el IK (pasada a espacio raíz) y mezclarla con la procedural según `w`.
   - Soltarla cuando el pie despegue o cuando el error pase de 4 u; en ese caso se fuerza un paso.
   - Arregla los fallos 1, 2 y 12. Objetivo: ≤ 0,5 m por pisada en frenar y girar.

2. **Pasos de cierre al frenar y pasos de giro en el sitio.**
   - Al frenar, en vez de encoger la zancada con `w`: si `P.speed < 15` y algún pie está a más de 3 u de su sitio de reposo, completar medio ciclo con `ph` avanzando a ritmo fijo (≈ 2,2 ciclos/s), con la altura de pie a 0,6× y `w` mantenido a 1 hasta que acabe.
   - Al girar en el sitio: un paso alterno cada 35–40° de giro (pie levantado 3 u, 0,22 s por paso).

3. **Freno con peso** (en `move()` y en el término de inclinación de l.1248):
   - deceleración con un tope lineal: `P.speed -= min(P.speed, 260*dt)`, para que tarde ≈0,4 s desde 105 en vez de 0,17 s;
   - `A.U.rotation.x += -0.18*brk` mientras frena (echarse atrás), con `brk = clamp(-acc/600, 0, 1)`;
   - al parar, un muelle de sobrepaso: impulso `+0.22` rad, k = 120, amortiguación 9;
   - mochila: `tx` hasta `+lim` (ya existe; subir `acc*.0016` a `.003`);
   - un `puff(...)` de 3–4 partículas en la última pisada si `P.speed > 70`.

4. **Suavizar la altura de la raíz.**
   - `A.ry += (hgt + A.sh - A.ry) * min(1, dt*(sube ? 18 : 12))` y usar `A.ry` en l.1370.
   - Limitar `|Δy|` a 1,2 m por fotograma. La diferencia se compensa en las piernas (GD ya lo hace) para que los pies no se separen del suelo.

5. **Rodilla siempre hacia delante.**
   - Tras calcular `a` y `kb` (l.1230–1231), si `L.k.z < 0.5` (rodilla por detrás), reflejar: `a = al - ca` y `kb = -(ca+cb)`, con una mezcla suave de 0,1 s. También se puede limitar `al` a [−1,2, 1,2] rad.
   - Además, subir el margen de `drop` de `ANK+8` a `ANK+5` en pendiente.

6. **Adaptar el pie a pendientes fuertes.**
   - Subir el tope de `gF`/`gS` de ±0,35 a **±0,55 rad** (l.1241).
   - Tope de `lift` de 3,2 a **5** (l.1245).
   - Filtrar `GD` por pie con 2 muestras (talón y punta) en vez del centro, para evitar el salto en crestas (fallo 7).

7. **Reposo vivo (idle con contrapposto).**
   - De pie, rodillas a 0,08–0,1 rad (la cadera `hs0` baja 0,6 u).
   - Brazos con codo a 0,3 (ahora 0,22) y algo separados (`ab` +0,08).
   - Cambio de peso desde 1,5 s (no 3), con amplitud `ws` 1,2 → `U.position.x = ws*2.2` y `U.rotation.z = -ws*.06`.
   - Respiración: escala Y 0,6 % → **1,5 %** y hombros +0,9 u.
   - Cada 6–10 s, un "mirar alrededor" con la cabeza (±0,6 rad) y la antena siguiendo con retraso.

8. **Squash & stretch y follow-through de la cabeza.**
   - Al aterrizar cada pisada de carrera y al frenar, escala `A.UB` (1+0,04, 1−0,05, 1+0,04) durante 0,1 s.
   - En el despegue, estiramiento inverso del 3 %.
   - La cabeza, con un muelle de cabeceo propio (k 90, amortiguación 10) excitado por la aceleración, para el retraso al arrancar y el sobrepaso al frenar.
   - Al sentarse: aplastar la base 6 % en Y al tocar el suelo (`sitK > .86`, donde ya sale el `puff`) y bajar 0,5 u para que no flote (fallo 9).

**Extra (barato):** para el contraste en hierba, subir `OUTU.uPX` a 1,0 px a la distancia de juego, o añadir un borde de luz (rim) cálido de 0,15 en `amat`.
