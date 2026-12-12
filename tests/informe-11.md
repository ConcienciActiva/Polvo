# Informe QA 11 — v95 (taludes con colisión, ciervos de 3 círculos)

Probado en http://localhost:8769/ con vista de 1100×680 y una pestaña propia. Medido con `__game.sim`, `__herd` y con varios medidores propios:
- rasterizado de las mallas de los taludes (`buryAll`) y de las piezas `put()` frente a `hgt()`;
- huella real de las mallas de los ciervos;
- cruce de las mallas de postes y farolas con el suelo;
- clics reales sobre los objetos de la historia (modo `tap`).

## Estado de lo corregido (informe 10)

| Fallo del informe 10 | Estado en v95 |
|---|---|
| **G1. Taludes sin colisión** | **Corregido en lo principal.** Los 8 puntos del informe 10 ya se rechazan (casa, mural, coches, cartel tumbado). Siguen quedando flancos de talud fuera de la colisión (ver M1). |
| **G2. Ciervos que se atraviesan** | **Corregido a medias.** El cuerpo (3 círculos) ya no se cruza, pero el cuello y la cabeza quedan fuera de los círculos (ver G2). |
| **M1. Faltan piezas** | **Corregido a medias.** Hay 35 de 39 piezas y 7 muros con talud (antes 0). Ver M2. |
| **M2. Lo humano muy a la vista** | **Corregido.** La casa está hundida hasta el tejado y sin chimenea. Los postes no tienen cables y están torcidos. Las farolas están casi enterradas. El cartel azul está descolorido y con liquen. La máquina tiene vegetación. La senda tiene huellas en lugar de rodadas. |
| **M3. Partes sin colisión** | **Corregido** en cráneos, huesos y bloques: 0 vértices fuera. Quedan los quitamiedos de (380,13), con 39 vértices de hasta 10,5 de alto a 11 de su círculo. |
| **M4. Pasto** | **Corregido.** La guía tiene la cabeza abajo el 57–64 % del tiempo y las acompañantes el 78–94 %, con movimiento de 0–13 %. Hay una excepción, ver m3. |
| **m1. Pezuñas en el aire** | **Corregido.** En 134 muestras de ciervos parados, la pezuña más alta queda a 1,6. |
| **m2. Galope a golpes** | **Sigue.** Ver m1. |
| **m3. Alerta sin pisotón** | **Bien** cuando el alien se acerca andando o corriendo: hay pisotón en 3 de 4 pruebas. Solo falla si la manada entra en `calm`. |
| **m5. Cuerpo en árboles** | **Corregido para el cuerpo.** La cabeza sigue entrando (ver G2). |

**Historia, accesible:** mural, máquina, semáforo, coche y nave se alcanzan con `findPath` desde 5 orígenes distintos y con clic real (modo `tap`). En los cinco el alien llega a su punto `st` (distancia 0–1) y examina el objeto. Los 54 objetos recogibles (`ITEMS`) son alcanzables y ninguno queda bajo un talud.

**Sin atascos:** en 242 trayectos aleatorios (84.564 fotogramas) el alien no se quedó atascado ni encerrado ninguna vez. Hay 10 bolsas de navegación diminutas (de 1 a 5 celdas), pero se entra y se sale de ellas sin problema.

**Nada flota:** ningún objeto queda entero por encima del suelo (0 de 328 comprobados).

## GRAVE

### G1. Postes de la luz y farolas: el tramo visible sale del suelo lejos de su colisión y se atraviesa (nuevo en v95)
Al hundir y torcer los postes (60–110 hacia abajo, ±0,5–0,6 rad) y las farolas (150 hacia abajo), el palo cruza el suelo a 17–120 unidades de su círculo de colisión, que sigue en la base enterrada. El alien y los ciervos pasan por dentro del palo; en la captura se ve el poste atravesando al alien.

Cruces con el suelo sin colisión (distancia mínima del alien al pasar en línea recta):

| Pieza | Base (colisión) | Cruce con el suelo | Distancia mínima del alien |
|---|---|---|---|
| Poste | (234,27) | (275,−72) | 0,4 |
| Poste | (−234,243) | (−233,214) | 0,4 |
| Poste | (702,−189) | (722,−212) | 11,8 (roza) |
| Farola | (683,170) | (686,290) | 6,6 (el alien queda bajo el arco, pegado al palo) |
| Farola | (−727,127) | (−734,155) | 2,1 |

Cómo reproducirlo: `T.place(225,-77)`, `go(325,-67)` y simular 4 s. También `T.place(275,-72)` y hacer una captura.

Arreglo sugerido: poner la colisión en el punto donde el palo cruza el suelo, no en `o.x,o.y`.

### G2. La cabeza y el cuello de los ciervos siguen sin colisión: se meten en la grupa de la de delante
`dC()` pone los círculos en ±4,3·s con r=3·s. Para s=2,5 cubre de −18 a +18 respecto al centro, pero la malla llega de −19 a **+43**: el cuello va de +25 a +35 y la cabeza llega a +45 con 52 de alto. Al andar en fila, los centros quedan a 29–48 unidades y la cabeza de la que sigue se mete en la grupa de la de delante.

Mediciones:
- **Paso:** hay solape de huellas en 29 de 30, 34 de 44 y 31 de 37 muestras (en tres manadas). En el peor caso se solapan unos 280 u² con los centros a 33.
- **Huida:** hay solape en 4 de 26 y 11 de 15 muestras.
- **Pasto:** casi nunca (1 de 41).
- **Obstáculos:** la cabeza entra en ellos en el 1,8 % de las muestras, hasta 16,7 unidades. Ejemplo: árbol (−271,568,r19).
- **Alien:** `collide()` del alien usa los mismos 3 círculos, así que también puede meterse en la cabeza de un ciervo.

Capturas: de lado, al paso, se ve claramente una cierva con la cabeza dentro de la grupa de otra, y la siguiente igual. Pasa en las dos fotos de paso.

Cómo reproducirlo: `__herd`/`aniSpawn` con el alien en (600,−250) y la cámara en (0,60). Simular unos 26 s; en (63,−402) y (14,−380) aparece una cierva y un macho cruzados. También con la cámara en (−300,60): al paso, hacia (−370,−521).

Arreglo sugerido: un cuarto círculo en la cabeza, en +6,5·s a +7·s y con r≈2·s, en la separación, en los obstáculos y en `collide()`. Además, una distancia en fila de al menos 62·s/2,5.

## MEDIO

### M1. Quedan flancos de talud y de los coches sepultados fuera de la colisión: el alien se hunde hasta 25
La colisión de cada montículo es r·0,72, pero el montículo sigue teniendo altura más allá. En los taludes altos de la casa (h hasta 56, r hasta 39), a 0,72r+7 aún quedan unos 24 de tierra. En los coches sepultados (`carMound`), los círculos `carCs` no cubren los extremos.

En 242 trayectos aleatorios, el alien pisó más de 10 de tierra en el 0,7 % de los fotogramas.

Peores sitios (todos alcanzables andando):
- **Casa, esquina oeste:** (−558,−252), 24–25 de alto; también (−549,−285), 17,5. Se le ven solo el cuerpo y la cabeza.
- **Coche sepultado (640,−19):** (622,−82) con 19, (733,−43) con 20, (702,6) con 27 y (678,−76) con 21. En la captura el alien está metido en el montículo marrón hasta el pecho.
- **Coche (−120,131):** (−130,68) con 15; también (−209,164) con 25, en el borde.
- **Coche (300,169):** (324,220) con 13.
- **Otros taludes:** (−462,−384) con 20, (−312,−348) con 15, (−399,−153) con 22, (45,−471) con 15 (mural, extremo este) y (147,−663) con 13.
- **Junto a los puntos de parada:** los montículos sin colisión, a propósito, dejan 11–12 de tierra en (−57,24), junto al coche de la historia, y en (−33,−492), junto al mural. Es aceptable, pero se nota.

Cómo reproducirlo: `T.place(600,-130)`, `go(622,-82)` y hacer una captura con la cámara en (640,−40).

Arreglo sugerido: un radio de colisión de unos 0,85r en los montículos de h>20, y añadir círculos en las puntas de `carCs`, en ±75.

### M2. Faltan 4 piezas y el costillar grande queda muy lejos de su sitio
Se colocan 35 de 39 piezas. **No están:**
- el autobús;
- el costillar de 6 (x=560);
- los **dos** grupos de arcos (x=180 y x=−620). En v94 había uno en (−680,−58); ahora no hay ninguno.

El costillar de 9, pensado para x=−330, acaba en **(−715,−91)** (385 más allá), en el sitio donde antes estaban los arcos. Se ve bien.

### M3. Galope: la pata inferior se queda clavada y luego salta (sigue el m2 del informe 10, peor)
Medido a 60 fps durante la huida: el 65 % de los fotogramas tiene alguna articulación que salta más de 0,2 rad, y el máximo es de **0,87 rad en un fotograma**.

En el trazado:
- **Pata trasera inferior:** se queda fija en −0,15 unos 10 fotogramas y luego hace −0,15 → −0,50 → −0,84 (0,35 rad por fotograma).
- **Pata delantera inferior:** hace 0,30 → 0,15 → 0,50 (un retroceso brusco).
- **Al paso:** máximo 0,29 rad por fotograma en 26 de 534 fotogramas.

Cómo reproducirlo: `__herd(600,-250,-300,60,25,10)`; `legJ` da 1,0–1,3 a 30 fps.

## MENOR

- **m1. Semáforo difícil de clicar.** Al hundirlo y ladearlo solo queda el palo fino. Un clic en su parte baja cae en el suelo y el alien camina hasta (199,−231), detrás del semáforo, sin examinarlo. Hay que clicar justo en la cabeza de luces.
- **m2. Quitamiedos (380,13):** hay postes de hasta 10,5 de alto a 11 de su círculo de colisión, y se pueden atravesar.
- **m3. Cierva en cinta de correr al pastar (raro).** En 1 de 16 manadas, una cierva estuvo el 99 % del pasto moviéndose y el 79 % andando sin avanzar, con la cabeza nunca abajo. No pude repetirlo con la misma manada; apareció con el alien en (600,500) y la cámara en (0,−400).
- **m4. La música se vuelve a pedir sin fin si falla.** Si `decodeAudioData` falla, `trkLoad()` pone `loading=0` y se vuelve a intentar sin espera. En esta copia el servidor devuelve HTML en lugar de `audio/polvo.mp3`, y salieron 244 peticiones de 4,5 MB y unos 9.900 errores en la consola. Sería mejor limitarlo a 1–2 reintentos.
- **m5. Ciervos en flancos de talud:** pasa en muy pocas muestras (3 de 12.000), hasta 16,8 de alto. Ejemplo: (83,−468), extremo del mural.

## Rendimiento
Medido con la cámara colocada (`placeCam`) a 2200×942 px, con relación de píxeles 2:

| Vista | Draw calls | Triángulos | ms por render |
|---|---|---|---|
| Centro (zoom 1,2) | 451 | 820 k | 7,8 |
| Casa | 381 | 708 k | 3,0 |
| Coche | 312 | 629 k | 2,6 |
| Vista alejada (z 0,45) | 1607 | 1,1 M | 7,4 |

- La simulación cuesta 0,23 ms por fotograma.
- Va bien, pero los 1607 draw calls de la vista alejada son muchos. El informe 10 daba 209, aunque probablemente sin colocar la cámara, porque daba la misma cifra en todas las zonas.

## Lo que funciona bien
- Las manadas no se quedan atascadas: `maxStuck` fue 0 en las 8 pruebas de huida y todas se van.
- Ningún NaN.
- La separación máxima en la fila es de 64–168, porque las crías se quedan algo atrás.
- El pasto se ve bien en la captura: cabeza abajo y patas delanteras abiertas.
- El galope tiene la cola blanca en alto.
- Las piezas tienen buen aspecto: costillar (−715,−91), casa sepultada, barriles torcidos (ya no parecen baldosas) y cartel con liquen.
