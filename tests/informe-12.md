# Informe QA 12 — v96 (colisión a lo largo de los palos, cabeza de ciervo, repaso final)

Probado en http://localhost:8769/ (v96) con una pestaña propia y vista de 1100×680. Medido con `__game.sim`, `__herd` y medidores propios:
- **Barrido de colisión:** rejilla de 5 u en todo el área andable (≈45.000 puntos libres para el alien). En cada punto, un rayo hacia abajo desde 48 en el centro y a ±5, contra todas las mallas visibles de la capa 1.
- **Pezuñas:** vértice más bajo de cada pata inferior frente a `hgt()`.
- **Solapes entre ciervos:** 3 círculos del cuerpo más la cabeza (`a.hp`, r=2·s).
- Saltos de articulación a 60 fps.
- Pruebas de acercamiento andando y corriendo.
- 207 trayectos aleatorios con `go(...,user)`.
- Relleno por inundación de `NAV`.

## Estado de lo corregido (informe 11)

| Fallo del informe 11 | Estado en v96 |
|---|---|
| **G1. Postes y farolas inclinados** | **Corregido.** Los 3 postes tienen colisión donde el palo cruza el suelo: (275,−72), (−233,214) y (722,−212) quedan 2,6–5 dentro de un círculo. Las farolas y el semáforo también: al recorrer cada cilindro entre el suelo y 45 de alto, ningún tramo queda fuera de la colisión. |
| **G2. Cabeza de los ciervos** | **Mejorado, no del todo.** `dC()` ya incluye `a.hp` y el alien choca con ella (0 fotogramas con el alien en la cabeza). La fila separa a 60–72 los adultos y a 49–52 las crías. Quedan casos (ver M1). |
| **M1. Flancos de talud y coches** | **Corregido en lo principal.** De los 18 puntos del informe 11, 14 ya no son pisables. Entre los que se pueden pisar, (702,6), (45,−471), (147,−663) y (83,−468) dan 0 de tierra en el centro. En 207 trayectos, el alien pisó algo >10 en 9 muestras, y todas eran el techo del cartel alto, que es lo esperado. |
| **M2. Piezas** | **38 de 39** colocadas (en `ROADP`). Una de ellas queda encima de un punto de la historia (ver G2). |
| **M3. Galope a saltos** | **Mejorado.** Durante la carrera, el salto máximo es de 0,30 rad por fotograma (antes 0,87), pero ese tope se alcanza en cada zancada. Quedan saltos de 0,5–0,8 al empezar la huida (ver M2). |
| m1. Semáforo | No lo he vuelto a probar con clic. Se llega a su `st` desde 4 orígenes. |
| m2. Quitamiedos (380,13) | **Corregido:** (380,13) ya no es pisable. |
| m4. Música | **Corregido en el código:** `trkLoad` corta a los 3 fallos y espera 15 s entre intentos. Con el panel oculto no salió ninguna petición, así que no pude verlo en la red. |

**Sin atascos ni encierros.** 207 trayectos aleatorios (74.145 fotogramas): 0 fallos de `go` y 0 atascos. El relleno de `NAV` da una sola zona de 17.753 celdas y 14 bolsas sueltas de 1 o 2 celdas, por ejemplo en (728,−172) y (−204,−56).

**Recogibles:** los 54 `ITEMS` se alcanzan andando desde (−310,90).

**Historia:** el mural, la máquina, el semáforo y la nave se alcanzan con `go(st,user)` desde 4 orígenes, en 4–15 s y con distancia final de 0–1. **El coche falla** (ver G2).

**Pezuñas:** no hay hundimientos (ninguna pezuña por debajo de −2,5 en ~4.000 muestras de ciervo). Las pezuñas despegadas (hasta 4) solo aparecen en el estado `calm`, cuando aún van al galope (vel. 59–93) y están en la fase de vuelo. Es correcto.

## GRAVE

### G1. Losas de los edificios caídos sin colisión: el alien entra entero en ellas
El repaso final (`solidify`) lanza el rayo desde `gy+40`. Si una pieza tiene su cara de arriba por encima de 40, el rayo nace dentro de la malla y no la detecta. Las losas caídas (`fallen()`, con `rad:120`) miden 40–48 de alto, y nadie les pone colisión.

| Pieza | Zona andable sin colisión | Alto |
|---|---|---|
| Edificio caído en (871,−440) | x 630–705, z −300…−255 (39 puntos de rejilla) | 37–48 |
| Edificio caído en (385,839) | x 345–405, z 610–675 | 42–48 |
| Pieza en (116,365) | (145–155, 400–415) | 45–47 |

En la captura no se ve al alien: queda dentro de la losa blanca y solo asoma su bocadillo de texto.

**Cómo reproducirlo:** `T.place(600,-180); go(675,-282)` y simular 6 s. El alien llega a (674,−282). También `T.place(300,600); go(375,635)`.

**Arreglo sugerido:** lanzar el rayo en `solidify` desde `gy+60` o más, o desde arriba del todo, y quedarse con el impacto más bajo que esté entre 10 y 50. Otra opción es dar a `fallen()` círculos propios a lo largo de la losa.

### G2. Una pieza colocada en espiral tapa el punto de parada del coche: «no puedo» al tocar el coche
La pieza `OBJ[351]`, un montón con musgo de color hueso o piedra y `cs` de 3 bultos, ha caído en **(−72,46)**. Ese es justo el `st` del coche (−72,45). Sus círculos (−86,50,r12), (−72,46,r13) y (−59,42,r12) dejan el `st` dentro de la colisión, así que `navBlocked` devuelve `'dentro'`.

En modo `tap`, desde más de 160 de distancia, tocar el coche llama a `go(st,…,user=1)`. Esa llamada devuelve `false`: el alien dice «no puedo» y no va. Pasa con los 5 orígenes probados. Desde menos de 160, el coche se examina sin moverse.

El repaso de `solidify` respeta los `st`, pero la colocación en espiral de las piezas de `ROADP` no lo hace.

**Cómo reproducirlo:** `__game.go(-72,45,null,null,true)` → `false`. También `T.place(-280,160)`, modo `tap` y tocar el coche.

**Arreglo sugerido:** en la colocación en espiral, descartar los sitios a menos de r+30 de cualquier `st`. Es la misma regla que ya usan los taludes.

## MEDIO

### M1. Ciervos: cabeza de una dentro del cuerpo o la cabeza de otra cuando se dan la vuelta o se apelotonan
Al andar en línea recta ya no se solapan: 0 casos en 4 de 6 manadas. Pero en manadas de 4–5:
- **ddffd:** hay solape en 222 de 581 fotogramas, con hasta 12,6 de penetración, al paso. Ejemplo: (8,−432) con (21,−402).
- **dddfd:** 16 fotogramas, hasta 8,2.
- **ddddb:** en el fotograma 123 (paso), el macho del final se ha dado la vuelta (yaw 6,12 frente a ~2,5 del resto) y queda cara a cara con la cierva de delante. En la captura, la cabeza de la cierva entra en el pecho y cuello del macho.
- En la manada `dfd`, las distancias en fila bajan hasta 21 (p5=29) al paso.

**Cómo reproducirlo:** `__herd(-500,300,300,300,…)` con la cámara en (300,300), repitiendo hasta que salga una manada de 5. Hacia los 4 s de paso aparecen la cierva en (180,632) y el macho en (162,588).

**Arreglo sugerido:**
- Incluir la cabeza **contra la cabeza** en la separación, no solo cabeza contra cuerpo.
- Impedir que el último de la fila gire más de unos 90° respecto a la dirección de la manada mientras va al paso.

### M2. Salto de patas al empezar la huida
En el fotograma en que la manada pasa de `walk`/`alert` a `flee`, todas las articulaciones saltan **0,45–0,8 rad de golpe**. Ejemplos: el muslo de 0,06 a −0,51 y la pata inferior de 0,89 a 1,48. El tope de 0,3 rad no se aplica en el cambio de estado.

Durante el galope ya estable, la pata inferior toca el tope de 0,30 rad en cada zancada (por ejemplo de 0,88 a 0,58), una vez cada ~23 fotogramas. Es decir, el objetivo sigue dando un salto y el tope solo lo recorta.

Con `__herd(600,-250,-300,60,25,10)`, `legJ` da 0,86–1,24 a 30 fps.

## MENOR

- **m1. Placas de musgo colgando bajo el cartel alto (130,230).** Hay cajas verdes finas (`5f9a3c`, `4f8a36`) a 13–25 del suelo bajo el techo del cartel, en (163,235) y (180,272), sin colisión. El alien, agachado (alto 44,8), las atraviesa con el pecho. El techo, en cambio, queda a 41–48 y el alien pasa agachado sin problema.
  Cómo reproducirlo: `T.place(160,200); go(180,320)`.
- **m2. Cabeza de los ciervos sobre taludes.** En la huida, la cabeza entra hasta 13 en el círculo de talud (−444,491,r33) y en el árbol (296,609,r27), durante unos 190 fotogramas, cerca de (−400,520). Puede que vaya por encima del montículo, pero conviene mirarlo.
- **m3. La alerta sigue siendo corta.** Al acercarse andando, la alerta dura 0,7–1,2 s, y corriendo 0,3 s. Siempre hay pisotón (1,2–2,4 s acumulados).
- **m4. Crías en la huida.** Llegan a quedar a 88–156 de la guía en manadas de 3–5. No se pierden.
- **m5. Roce del cuerpo del alien.** Con la colisión r+7 y un alien de ~24 de ancho, quedan unos 170 puntos donde el borde del cuerpo (a ±5) roza mallas de más de 10. Sobre todo en montículos: (690,0) junto al coche sepultado, (−225,−345) y (−165,190). No se ve hundido.

## Rendimiento
Medido con `placeCam` a 1100×471 y relación de píxeles 2:

| Vista | Draw calls | Triángulos | ms por render |
|---|---|---|---|
| Centro (z 1,2) | 458 | 823 k | 8,7 |
| Casa | 408 | 716 k | 8,0 |
| Coche | 452 | 794 k | 9,4 |
| Nave | 456 | 698 k | 5,8 |
| Lejos (z 0,45) | **1675** | 1,12 M | 10,5 |

La simulación cuesta 0,24 ms por fotograma. Va bien, pero la vista alejada sigue pasando de 1.600 draw calls.

## Lo que funciona bien
- Los palos inclinados ya no se atraviesan.
- Los taludes del 95 % casi no dejan flancos pisables.
- No hay encierros.
- Ningún NaN.
- Las pezuñas no se hunden.
- La cría al galope se ve bien de perfil: patas estiradas y cola alta.
