# Informe 18: ciervos (v103)

Pestaña tab-12 (reutilizada; tab-9 sin tocar) a 1100×680, avance con `sim(1/60,1)`. Sin errores de consola ni chrome-error.

Muestras:
- 6 manadas al paso (1500 fotogramas cada una).
- 6 manadas en huida (900 fotogramas).
- 8 manadas para el pastoreo.

Capturas de perfil (`__iso`, cámara lateral propia) del galope y del paso de una cría, y dos capturas en la vista normal del juego: manada en alerta y manada en huida.

**Métrica nueva.** Este informe usa **dos métricas**:
- **Velocidad**: saltos de más de 20° por fotograma, como en el informe 17.
- **Tirón**: cambio de velocidad angular de más de 15° entre dos fotogramas seguidos, es decir, la segunda diferencia.

La métrica de velocidad ya no distingue un fallo de un movimiento rápido legítimo. Al galope (2,7 Hz, 22 fotogramas por zancada) la cadera recorre 90° en 9 fotogramas, y eso son más de 20° por fotograma de forma natural. Lo que el ojo ve como «clic» es el **tirón**: la articulación cambia de velocidad o de sentido de golpe.

## Los 5 cambios de v103

| Cambio | ¿Está? | Efecto medido |
|---|---|---|
| Rampa continua `kk`/`k2` en el despegue | **Confirmado** | El despegue por velocidad no cambia: 43 saltos por cada 100 despegues en la mano al paso (v102: 42). Por tirón, al paso: mano de adultos 12/100 (`j2`/`j3`), mano de crías 25/100, trasera 0–2/100. El cuello de botella ya no es la ganancia sino la forma del objetivo `cur`: en la cría, `k` avanza 0,07 por fotograma y `ca` sube más de 20° por fotograma entre k 0,07 y 0,2. |
| `gm = 1+.8·trote+1.2·galope` | **Confirmado** | Ver F6 y N6. Al trote, en k > 0,6, `kk` ya satura a 1. |
| Hocico corregido por la pendiente (integrador ±0,35) | **Confirmado** | Ver F2. `nk` se mueve en [2,44, 2,84]. |
| Trasera recogida `c2·(1.5−.4·galope)` | **Confirmado** | El error de vuelo de la trasera al galope baja mucho (N6). La cadera al final del vuelo no mejora. |
| Pisotón sin cambios | **Confirmado** (código: `alT > 1.8`, húmero en [−0,05, 1,2]) | n4 sigue igual. |

## N5, N6, F2, F5 y F6

| Punto | Estado | Medida en v103 |
|---|---|---|
| **N5** clic de despegue en las traseras | **Resuelto al paso** | Tirón en la trasera con k < 0,3 al paso: 0–2/100 en todas las clases. Por velocidad aún da 48/100, pero es plegado rápido y continuo, no un clic. Al galope: 84–97/100 (tirón máximo 36°). |
| **N6** trasera en vuelo al galope | **Error resuelto; cadera no** | Error de más de 1·s con k < 0,3: **20–29 %** (antes 88 %), con `eh` +0,65·s; en k 0,3–0,7: 15–28 %. La cadera (`L`) con k > 0,7 tiene tirón en 61/100 zancadas en hembras y 98/100 en crías (máximo 31–45°). |
| **F2** hocico | **Mejorado; ya no flota** | Hocico a más de 1·s sobre el suelo: 0–1 % (antes 11 %). Mediana de −0,02 a 0,00·s y p10 de −0,12 a −0,24·s. El mínimo es −0,98·s (una hembra en una ladera). Pero solo el 33–49 % está en [0, +0,6·s]: el vértice más bajo de la cabeza queda **justo al ras o ligeramente enterrado** en el 51–66 % de las muestras. El integrador apunta a que el punto (0, −0,05, 4,9) quede +0,25·s sobre el suelo, pero la mandíbula está ≈0,25·s más abajo de ese punto, así que el margen efectivo es 0. |
| **F5** clic de la caña de la mano al despegar | **Mejorado en adultos; sigue en crías** | Por tirón, al paso: hembras 12/100 y crías 25/100 (máximo 42°). Al trote: 130–200/100 en `j3` y `j2`. Al galope: 125–200/100. |
| **F6** error de vuelo de la mano al trote | **Mejorado, sin cerrar** | Error de más de 1·s: k < 0,3 **18–31 %**; k 0,3–0,7 6–14 %; k > 0,7 **28–45 %** (`eh` de −0,7 a −0,97·s: la mano llega atrasada). Antes era 55–94 %. Lo que frena el final ya no es `kk` (satura) sino `k2 = (25 − 10·trote)·gm`, que da 0,45 por fotograma. |

## Fallos nuevos

- **N7 (ALTO): la mano vibra en mitad del vuelo al galope.** Es lo más visible en la huida.
  - El húmero se queda **clavado en el tope de 1,2 (69°)** durante todo el apoyo y el primer 15 % del vuelo. Después cae 69 → 45 → 12° en 2 fotogramas.
  - Hombro y codo oscilan ±10–25° fotograma a fotograma, con un tirón de `L`/`j2` de **2–3 por zancada y máximo de 55–90°**.
  - A la vez `fs` baja a 0,5. La mano va estirada, baja (`ev` −0,7·s) y sin plegar el carpo. La captura de perfil lo muestra: la mano adelantada y tiesa al ras del suelo, cuando en un galope real se pliega bajo el pecho.
- **N8 (MEDIO): rebote de la cuartilla al apoyar.**
  - Tirón de `j4` en el primer 25 % del apoyo: 27–60 de cada 100 pisadas al paso, con máximo de 38–46°. Tirón de `j3` en la trasera: 61–74/100, con máximo de 25–29°.
  - Patrón: la cuartilla va a −20°/fotograma y en el fotograma siguiente a +18°.
  - Causa: en apoyo `k2 = dt*70`, que copia el objetivo al instante.
- **N9 (MEDIO): las crías huyen demasiado rápido para su tamaño.**
  - Velocidad en huida: mediana de 65·s/s (máximo 95) en crías, frente a 40·s/s en hembras y 38 en machos.
  - Con la misma cadencia, su zancada es 1,6 veces más larga en proporción al cuerpo. Por eso todas sus articulaciones dan más tirón: la caña de la mano llega a 103°.
- `__air`: 0 % de fotogramas con las cuatro patas en el aire y 0 % de pares al paso. Salto de posición máximo: 0,18 y 1,51 (bien).

## Valoración (escala AAA)
**7,5/10** (sin cambios).

**Ha mejorado:**
- El hocico ya no flota.
- La trasera al galope y la mano al trote siguen mucho mejor su trayectoria.
- El clic de despegue de las traseras al paso ha desaparecido.

**Lo que más resta:**
- La mano al galope, rígida y temblorosa. Se ve en cada huida, que es el momento más visto.
- El rebote de la cuartilla al apoyar.
- Las crías, bruscas en todo.

## Los 5 cambios más importantes que faltan

1. **Mano al galope (N7).**
   - Abrir el tope del húmero al galope: `p1 ≤ 1.2 + .3*gal`.
   - Que `fs` no baje de 0,75 en la mano al galope: si no llega, reducir `reachA` en vez de la recogida.
   - Mover `L` y `j2` de la mano con `spr` (ω 35, ζ 0,9) en lugar de `sm`, para que no puedan invertir el sentido en un fotograma.
   - Objetivo: tirón de `L`/`j2` por debajo de 10/100 zancadas y la pezuña al menos 1,5·s por encima del suelo en k 0,3–0,7.
2. **Apoyo sin rebote (N8).**
   - En apoyo, `k2 = dt*(25 + 45*sst(0, .15, f.sp))` en lugar de 70.
   - O usar `spr` en `j4` (ω 40, ζ 0,8).
   - Objetivo: tirón de `j3`/`j4` por debajo de 5 de cada 100 pisadas.
3. **Forma de la recogida (F5, mano).**
   - Sustituir `pow(sin(π·min(1, k/.85)), 1.8)` por `sst(.02, .38, k)*(1 - sst(.6, .92, k))`, que tiene curvatura finita al despegar.
   - Objetivo: tirón de `j2`/`j3` por debajo de 5/100 al paso y por debajo de 30/100 al trote.
4. **Cadencia de las crías (N9).**
   - `hz *= Math.min(1.3, Math.sqrt(2.5/s))`. Así su zancada en proporción al cuerpo queda como la de los adultos, y el seguidor puede mantener los 100 de velocidad absoluta.
   - O limitar la velocidad de huida de las crías a ≈75 unidades.
   - Objetivo: las crías con las mismas tasas de tirón que las hembras.
5. **Mano al trote, final del vuelo (F6), y margen del hocico (F2).**
   - Trote: subir el final de `k2` a `(25 − 6·trote)·gm` solo para `j2`/`L`, o adelantar el objetivo `lead` 0,4·s al trote.
   - Hocico: subir el margen de +0,25·s a +0,5·s.
   - Objetivos: error de más de 1·s por debajo del 20 % con k > 0,7, y más del 90 % del hocico en [0, +0,6·s].

*Pendiente (menos visible):* pisotón (n4) sin cambios. El húmero sigue clavado en 1,2 y no se ve en la alerta rápida.
