# Informe 14: ciervos (v99)

Pestaña propia a 1100×680, avance con `sim(1/60,1)`. Mediciones con `__legm` y `__air`, más scripts propios descritos en cada punto. `__strip2` sale mal recortada, así que las fotos de perfil son capturas propias: cámara lateral centrada en `a.x + 8 adelante`, `__iso`, pixelRatio 1.

## Estado de los puntos del informe 13

| Punto | Estado | Medida en v99 |
|---|---|---|
| **G1** chasquidos en TD, WRAP y LO | **Casi resuelto** | En apoyo, el salto máximo es 0,31 rad/fotograma y no hay ninguno de más de 20° (antes, 51° en WRAP). Al paso en TD, máximo 0,47 rad. Queda un chasquido nuevo en el **inicio del vuelo de la mano** (ver N1) y la caña salta 20–30° en el TD del trote (ver N3). `jmax` pasa de 1,45 a 0,99. |
| **G2** cuatro patas en el aire | **Confirmado** | Al paso: 0 % de fotogramas con 3 o 4 patas en el aire y 0 % con la pareja en el aire, también al arrancar desde pastar. Solo al trote lento hay un 4,9 % de suspensión, que es correcta. |
| **G3** teletransportes | **Confirmado** | En 5 huidas de 450 fotogramas, el exceso de desplazamiento sobre `sp·dt` es como mucho 1,77 y nunca pasa de 2 (antes, 3–19). El giro máximo es de 4°/fotograma. La cabeza ya no empuja contra `OBJ` (`dC(a).slice(0,3)`). |
| **M1** pezuñas en cuestas | **Mejorado** | En 6 recorridos (48 000 muestras) hay 49 casos con error de más de 4 o hundimiento de más de 1,5. La mayoría son el pisotón, que es intencionado. Llegué a pendiente 0,3, pero no reproduje la travesía a 0,45. |
| **M2** hocico al pastar | **Confirmado (parcial)** | La boca queda a 0,8–3,2 del suelo (antes 5–9) y `nk` ≈ 2,62. El pecho no baja: 27–29, igual que de pie. |
| **M3** solapes y rezagados | **No resuelto** | La cabeza llega a −4,7 dentro del otro (antes −8). El vecino más cercano está a 216–239 y la manada se extiende hasta 321 (antes 228–243): **peor**. |
| **M4** secuencia lateral al paso | **NO resuelto (fallo de signo)** | Ver N2. |
| m1 húmero en el pisotón | Confirmado | Va de −44° a +88°. Ya no llega a −130°. |
| m2 hundimiento en llano | Confirmado | Prácticamente desaparece. |
| m3 galope | Confirmado | Cicla cada 23 fotogramas (2,6 Hz) a v91. Es transverso (TI→TD→DI→DD), con 4 fotogramas de suspensión extendida y 1 de recogida, y duty ≈ 0,30. De perfil se lee bien. |
| m4 frenada | No probado a fondo | No hay código nuevo. |

Otros cambios de v99 comprobados:
- Patas: mano 2,6/4/3,9/1,25 y frecuencias 1,05/2/2,45 Hz. Al paso, la zancada dura 57 fotogramas (1,05 Hz).
- Escápula: se desliza ±0,6 (≈4,6 % de la cruz).
- Pisotón: la pezuña sube 1,3–1,6·s (antes 2,6·s).
- Inclinación en curvas: máximo 17°, con algo de sobreoscilación sobre el tope de 15°. Se inclina hacia dentro de la curva, que es lo correcto.

---

## GRAVE

### N1. Latigazo del codo al despegar la mano: el codo pasa por delante del hombro
Al inicio del vuelo de cada mano, en `k` entre 0,05 y 0,19, el húmero gira **66° en 3 fotogramas**: `L.rotation.x` pasa de +49° a −17°. A la vez, el codo (`j2`) se abre 73°. Medido en el mundo, el codo pasa de 1,9·s **detrás** del hombro a 0,75·s **delante** en unos 4 fotogramas, y se queda hasta 1,29·s por delante durante la mitad del vuelo. Pasa en el 23 % de los fotogramas de la mano.

`__big` lo marca a mitad de vuelo con `k = 0,15` fijo: 39 + 15 saltos de más de 30° en `F0` y `F1` en 900 fotogramas al paso. Es el clic que queda: G1 se ha movido del TD al despegue. Además, anatómicamente el codo nunca adelanta al hombro al paso, porque el húmero va dentro del tronco.

**Causa:** en vuelo, `ca` suma `c2*1.75` y la caña se pliega muy rápido (`cur = sin(πk)`). Eso acerca el carpo al hombro, y la IK de dos huesos (`p1 = t0+be`) resuelve con el húmero hacia delante. El suavizado `kk = dt*45` no basta.

**Cómo reproducirlo:**
```js
h=__fresh(-600,500);g.sim(1/60,90);a=h.list[0];l=a.u.legs[1];ft=a.ft[1];
// cada fotograma: proyectar l.j2.getWorldPosition − l.L.getWorldPosition sobre (sin yaw, cos yaw); > 0 = codo delante
```

**Arreglo propuesto:**
- Limitar el húmero de la mano a `p1 ∈ [+0,15, +1,4]` rad (el codo siempre detrás) y dejar que el antebrazo absorba el resto.
- Plegar la caña más tarde: `cur = sin(π·min(1, k/0,85))^1,3`.
- En vuelo, `kk = min(1, dt*22)` para `L` y `j2`.

### N2. M4 sigue en secuencia diagonal: los desfases están invertidos
Con `off: [.25,.75,0,.5]` (DI, DD, TI, TD), la pata con mayor desfase despega antes, porque despega cuando `ph + off` llega a `duty`. La secuencia de despegues medida (cierva, v16) es **TI@94 → DD@108 → TD@122 → DI@137**, es decir LH → RF → RH → LF. Cada trasera va seguida de la mano contraria, que es la secuencia diagonal.

Comprobé que la pata 0 (x = +1,55) es la izquierda.

**Arreglo propuesto:** `GAIT[0].off = [.75, .25, 0, .5]`. Da LH → LF → RH → RF.

En el galope, el orden real (TI→TD→DI→DD, transverso, con suspensión extendida) ya es correcto y **no hay que tocarlo**.

---

## MEDIO

### N3. Al trote, la caña salta en el TD y en el LO
En el TD de la trasera, `j3` salta 20–30° en un fotograma (p. ej. de −63° a −35°), en unos 26 casos por manada y por 900 fotogramas. En el LO de la mano, `j3` salta en unos 28 casos. Pasa porque el pliegue de vuelo no ha terminado cuando la pata apoya y en el apoyo `k2 = dt*70`.

**Arreglo propuesto:**
- El mismo `cur` acabado en `k = 0,85` de N1.
- `k2 = min(1, dt*25)` durante el primer 10 % del apoyo (`f.st < .1`).

### N4. Las crías trotan el 90 % del tiempo al paso, y el umbral de trote es demasiado bajo
- El trote empieza en `vn = 6,5`, que para la cierva son ≈ 16 u/s ≈ 1,1 m/s. El cambio real de paso a trote está en Froude ≈ 0,5, unos 2 m/s, es decir `vn ≈ 11–12`.
- Con `vn = sp/s`, la cría (s 1,55) a la velocidad de la manada (16) va a `vn` 10,3 y trota a 2 Hz casi todo el rato: 90 % de los fotogramas y 10 cambios de marcha por minuto. Las ciervas que siguen a otra trotan un 7 % del tiempo y cambian de marcha unas 6 veces por minuto.
- Se ve nervioso.

**Arreglo propuesto:**
- Usar una velocidad de Froude: `vF = a.sp/Math.sqrt(s*2.5)` (para la cierva sale el mismo valor que ahora).
- Trote con `sst(10,13,vF)` y galope con `sst(22,28,vF)`.
- Que la frecuencia del paso suba de 1,05 a 1,5 Hz con `vF`.

### N5. Rezagados en la huida (M3 empeora)
- Con `wait` a 0,42, la guía se queda clavada a v42, justo en la mezcla entre trote y galope. Ejemplo: la huida 3, `bffd`, va toda a 42–59.
- Las seguidoras tienen un tope de `max(L.sp*1.4,30)`.
- El vecino más cercano llega a 239 y la manada se extiende a 321.

**Arreglo propuesto:**
- En la huida, tope de las seguidoras `L.sp*1.6+20` y `wait` mínimo de 0,6.
- Evitar que la guía se quede en `vn` 17–24: si `wait < 1`, bajar a trote (`vn < 15`) o subir a galope pleno.

---

## MENOR
- **n1. Las orejas sobreoscilan al huir.** Llegan a −1,13 rad cuando el objetivo es −0,8 (un 40 % de más), con `z = .38`. Propongo `z = .55`, o un tope de −0,95.
- **n2. El balanceo en curvas pasa del tope.** Llega a 17° con un tope de 15°. Propongo `z` de 0,6 a 0,8 en `spr(a,'roll')`.
- **n3. El pecho no baja al pastar.** Queda a 27–29, igual que de pie. Propongo `baseT -= .6*s*a.gz` solo en la parte delantera (`pitch += .1*a.gz`).
- **n4. En el pisotón el húmero va muy atrás.** Llega a +86° y el gesto sale "de codo". En un ciervo real el antebrazo sube adelantado. Propongo limitar `p1 ≤ 1,2` y adelantar la pezuña `+0,8·s` mientras dura `stomp`.

---

## Valoración (escala de un juego AAA)
**6,5/10**, frente a 5/10 en v98.

**Lo bueno:**
- Pezuñas clavadas.
- Sin teletransportes.
- Galope transverso con suspensión extendida, que de perfil se lee bien.
- Pastar con el hocico en la hierba.

**Lo que lo delata:**
- El latigazo del codo en cada paso (N1).
- La secuencia de paso equivocada (N2), que un ojo entrenado nota enseguida.
- Las crías trotando como juguetes de cuerda (N4).
- La manada deshilachada en la huida (N5).
- Le falta peso: el pecho no "flota" entre las escápulas y la columna no se mueve al paso.

## Los 5 cambios más importantes
1. **Secuencia lateral real:** `GAIT[0].off = [.75,.25,0,.5]` (N2). Es una línea.
2. **Codo siempre detrás del hombro:** front `p1 ∈ [.15, 1.4]`, `cur = sin(π·min(1,k/.85))^1.3` y en vuelo `kk = dt*22` (N1 y N3).
3. **Marchas por Froude:** `vF = sp/√(2,5·s)`, trote `sst(10,13)`, galope `sst(22,28)` y paso de 1,05 a 1,5 Hz (N4).
4. **Cohesión en la huida:** seguidoras hasta `L.sp*1.6+20`, `wait ≥ .6` y que la guía no se quede en la banda `vn` 17–24 (N5).
5. **Peso del tronco:**
   - El pecho baja 0,3·s cuando apoya una mano y sube en el vuelo de las dos.
   - Ondulación lateral de la columna al paso: `bd += .04*sin(2π·ph)`.
   - Al pastar, `pitch +.1·gz`.
