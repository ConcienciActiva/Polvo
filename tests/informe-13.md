# Informe 13: ciervos (v98, esqueleto nuevo)

Probado en una pestaña propia a 1100×680, avanzando con `sim(1/60,1)`. Todo lo medido sale de `__legm`, de los helpers `__fresh`, `__iso` y `__strip2`, y de scripts propios. Los propios están descritos en cada punto y no hace falta ningún archivo nuevo.

Para leer las patas usé `__angs(a,i)`: el ángulo de cada segmento en el plano sagital, en grados. 0 es vertical hacia abajo y el signo + apunta hacia delante.

## Lo que funciona bien
- **Apoyo clavado al paso y al trote.** La pezuña está a 0,1–0,2 de su objetivo de media y el deslizamiento medio es menor de 0,05 por fotograma. Ya no patina en llano.
- **Trote limpio.** Hacia v40 aparecen pares diagonales (0+3, 1+2) simultáneos con un periodo de unos 50 fotogramas.
- **Galope de perfil.** Se lee bien: manos recogidas en la suspensión, corvejón atrás, babilla delante y columna con ±9° en el pecho y ±7° en la cadera. Tiene fase aérea.
- **Pastar sin ruido.** Al pastar quieto no se ven pasos espurios.
- **Pisotón de alerta.** La mano sube unas 2,6·s y baja de forma creíble.
- **Cola y orejas.** La cola en bandera al huir y las orejas atrás funcionan.
- **Sin cuerpo bajo el suelo.** Pecho, cadera y cabeza quedan siempre a más de 9 del suelo, también en cuestas.
- **En el juego.** Con la vista isométrica de juego (cam.z 2,6) la fila de la manada se ve natural.

---

## GRAVE

### G1. Tres chasquidos de 50° en cada paso de cada pata
`__legm` da `j30` (saltos de articulación de más de 0,3 rad entre fotogramas) en el **45–55 % de los fotogramas** y `jmax` de 1,45 rad. Al clasificar los saltos de más de 20° por fotograma salen tres momentos, cada uno de unos 51° en la cuartilla y 20–40° en húmero y fémur:
- **TD, al apoyar:** el apoyo empieza con `ft.sp = 1,00` en 25 de 30 apoyos.
- **WRAP, a mitad del apoyo:** ocurre cuando la fase global pasa de 1 a 0, con la pata todavía en el suelo.
- **LO, al despegar.**

Pasa al paso, en la huida y en calma: el 74–82 % de los cambios apoyo↔vuelo llevan chasquido. A 60 fps se ve como un "clic" de la rodilla y la cuartilla en cada pisada. De perfil, la mano pasa de un frame a otro de "Z" a recta. La pezuña no se mueve, pero la articulación salta 4–7 unidades.

**Causa, en `deerPose`:**
1. El vuelo termina por tiempo: `f.f += max(dph/(1-duty), dt*2.8)`. Por eso aterriza mientras la fase `p` sigue en la ventana de vuelo (`p ≥ duty`).
2. `f.sp = p<duty ? p/duty : 1` vale 1 justo al aterrizar. Eso hace saltar `push = sst(.65,1,f.sp)*mv` de 0 a `mv`, lo que suma 0,35 rad a la caña y 0,9 rad a la cuartilla.
3. Cuando `p` da la vuelta a 0, `push` cae a 0 de golpe.
4. En el apoyo, `kk = 1`, sin suavizado.

**Cómo reproducirlo:**
```js
__fresh(-600,500); g.sim(1/60,90)
// registrar __angs(a,0) cada fotograma: saltos de unos 50° cuando ft[0].sw cambia y cuando ft[0].sp pasa de 1 a 0
```

**Arreglo propuesto:**
- Llevar un progreso de apoyo propio por pata. Al apoyar, poner `f.st = 0`. En el apoyo, `f.st = min(1, f.st + dph/duty)`. Usar `push = sst(.65,1,f.st)*mv` y `sin(π·f.st)`, y no usar `f.sp` para la pose.
- Como mínimo, `f.sp = p<duty ? p/duty : 0` cuando la pata ya está apoyada.
- Al despegar, desvanecer el empuje: `push *= 1 - sst(0,.35,k)` durante los primeros 35 % del vuelo, en vez de cortarlo a 0.
- Suavizado ligero también en el apoyo, solo para la caña y la cuartilla: `kk = min(1, dt*30)`. El fémur y el húmero que resuelve la IK se quedan sin filtrar para no despegar la pezuña.

### G2. Las cuatro patas en el aire a la vez caminando o pastando ("pronking" al paso)
Midiendo fotogramas con las cuatro pezuñas en vuelo, descartando los 90 primeros:

| Grupo y estado | Fotogramas con las cuatro en el aire |
|---|---|
| Ciervas al paso | 3,9 % |
| Crías al paso | 5,7 % |
| Macho al paso | **9,7 %** |
| Macho pastando | 5,7 % |

Son rachas de 7–20 fotogramas a v 3–28. De perfil se ve un macho a v9 con las dos manos dobladas a la vez, a 6 y 3 del suelo, y las traseras acabando el vuelo. Parece que salta en lugar de caminar.

El caso más claro es el **arranque desde parado**. Durante unos 5 s, cuando la manada vuelve de pastar a andar (v 4–20), los pies despegan por pares: 0+1 juntos y 2+3 juntos. En el fotograma 1623 lo hacen los cuatro a la vez. Después se ordena en un paso de cuatro tiempos. En la huida también hay un fotograma con las cuatro patas despegando juntas a v79 (fotograma 289).

**Causa:** la condición forzada `err > (lead/s+2.4)*s*1.6 || lateral > 1.3*s` levanta cualquier pata sin mirar cuántas hay ya en el aire. Al arrancar o girar, todas superan el umbral a la vez.

**Cómo reproducirlo:**
```js
__fresh(500,400); g.sim(1/60,120)
// contar a.ft.every(f=>f.sw) mientras h.st es 'walk' o 'graze'
```

**Arreglo propuesto:**
- Al paso (`W[0] > .5`), el despegue forzado solo se permite si `swn < 2` y la pata del mismo par (0↔1, 2↔3) está apoyada.
- Al salir de quieto, reiniciar `a.ph` para que la primera pata en despegar sea la de mayor error, o una trasera.
- Al trote, el límite es `swn ≤ 2`, con la pareja diagonal.

### G3. Teletransportes de 2–19 unidades por empuje de colisión
Durante la huida, el `x,z` del ciervo y su malla saltan **3–7 unidades en un fotograma**, y una vez hasta 19, con velocidades de 2–25. Pasa unas 7 veces cada 450 fotogramas en una manada de 5. Con las pezuñas clavadas, las patas se estiran de golpe.

**Causa:** en `moveDeer` el empuje contra `OBJ` corrige la penetración entera en cada fotograma y en cada círculo de `dC(a)`, también el de la cabeza (`a.hp`): `a.x += ox*f`. Al girar o levantar la cabeza, ese círculo entra en el obstáculo y empuja el cuerpo entero.

**Cómo reproducirlo:** `__fresh(-600,500); sim(60); T.place(a.x+140,a.z+30)` y guardar `a.x,a.z` por objeto. No sirve por índice, porque `h.list` se reordena al huir.

**Arreglo propuesto:**
- Limitar la corrección por fotograma a `min(pen, 0.5*s + a.sp*dt)`.
- Que el círculo de la cabeza no empuje el cuerpo: si choca, girar el cuello o el `yaw` en su lugar.
- Mejor aún, evitar el obstáculo de antemano en la dirección de marcha.

---

## MEDIO

### M1. Pezuñas hundidas y flotando en cuestas
Medido a partir del fotograma 60:

| Trayecto | Hundida (máximo) | Flotando en apoyo (máximo) |
|---|---|---|
| De través en (360,−500), pendiente 0,45 | 34 casos, hasta −3,9 | — |
| Subida en x de −880 a −700 | hasta −1,1 | 2,8 |
| Llano | 1 caso | hasta 1,5 |

En la travesía de (224,−399), una mano de cierva a v28 se hunde 2,6 al final del vuelo y al apoyar. El error contra su objetivo es de 2,3–3,9, así que la IK no alcanza la pose: la pata no se puede comprimir más.

**Arreglo propuesto:**
- Cuando `Math.hypot(Cz,Cy)` quede por debajo de `|l0-l1|+0.5`, flexionar más: permitir `fsT` hasta 1,4 en el apoyo.
- Subir el cuerpo con `baseT += max(0, compresión)`.
- Bajar el peso lateral de `lr*.45` a `lr*.3`.

### M2. Al pastar, el hocico no llega al suelo
Con `gz = 1`, el punto más bajo de la cabeza queda a **5–9 unidades del suelo**, con una pata de 29,4. De perfil se ve el cuello bajo, pero la boca en el aire. Un ciervo real apoya el hocico en la hierba, abre un poco las manos y baja el pecho.

**Arreglo propuesto:**
- Subir `neckT` de pastar de 2,45 a unos 2,65.
- Añadir `-0.6*s*a.gz` a `baseT` del pecho, o un `pitch` de +0,12·gz en lugar de +0,07.
- Adelantar las manos con `4.7 + 1.2*a.gz`, frente al 0,7 actual.

### M3. Solapes y rezagados en la huida
La distancia entre los círculos de dos ciervos baja hasta **−8**, con la cabeza metida en la grupa del de delante, también en el juego. En las manadas de 4, el vecino más cercano llega a quedar a 93–136 unidades (4–5 cuerpos), y la manada se extiende a 228–243.

**Arreglo propuesto:**
- Incluir la cabeza en la separación de cabeza contra cuerpo y de cabeza contra cabeza, con un radio de `s*2`.
- Que los rezagados aceleren un 10–15 % por encima de la guía si `nn > 60`.

### M4. Al paso, secuencia diagonal en vez de lateral
Orden de despegue al paso estable: H(+) → F(−) → H(−) → F(+), cada 20 fotogramas. Los ungulados caminan en **secuencia lateral**: la trasera y luego la mano del mismo lado (LH, LF, RH, RF).

**Arreglo propuesto:** en `GAIT[0].off`, desfases de 0 / 0,25 / 0,5 / 0,75 para LH / LF / RH / RF. Ahora la mano va emparejada con la trasera del lado contrario.

---

## MENOR
- **m1. Húmero por encima del hombro en el pisotón.** El segmento hombro→codo llega a −130° (el codo por encima y detrás del hombro). Queda dentro del pecho y no se ve, pero conviene limitar `p1` a [−100°, +40°].
- **m2. Hundimientos leves en llano al paso.** 11 de 720 muestras, hasta −0,8, al final del vuelo. Se arregla junto con G1, porque `lift` y `k` dejan de llegar tarde.
- **m3. Galope algo lento y rígido.** Medí unos 33 fotogramas por zancada (1,8 Hz) a v110. Un ciervo real va a 2,2–2,5 Hz y estira más el cuerpo en la suspensión. Propongo `GAIT[2].hz` +20 % y `flex` de 0,17 a 0,22.
- **m4. Frenada brusca.** De v102 a v40 en unos 60 fotogramas sin cambio de postura. Propongo bajar la grupa y adelantar las manos al frenar: `pitch += .1*sst(0,40,-dv)`.

## Orden recomendado
1. G1 (chasquidos): es lo que más se nota y arreglarlo mejora también m2.
2. G2 (cuatro patas en el aire).
3. G3 (teletransportes).
4. M1 a M4.
