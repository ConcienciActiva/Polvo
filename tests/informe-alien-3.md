# Informe alien 3 (v126): sigilo, hierba alta y ciervos

Probado en el Laboratorio (`?lab`, v126). Para las medidas usé `__game.sim(1/60, n)` y `herdStep(h, 1/60)` fotograma a fotograma, con el laboratorio en pausa.
- Unidades: "u" son unidades del mundo. El alien mide ≈41 u.
- Distancia: la que hay al ciervo más cercano.
- Montaje: la manada pasta (`grazeStart(h, 999)`) y el alien se acerca en línea recta.
  - Llano: manada en (0, 100); el alien sale de (0, −330).
  - Hierba: manada en (−270, 165), fuera de la hierba; el alien sale de (−270, −75), dentro.
  - Ciervos dentro de la hierba: manada en (−270, 40).

## Nota: 6 / 10

- **El sigilo funciona demasiado bien.** Agachado se llega a tocar a los ciervos (18–25 u) y no huyen nunca. Se quedan en alerta para siempre (fallo S1).
- **La hierba alta casi no cuenta con sigilo,** y en el juego real no cuenta nada (S2).
- **Sin teclado no hay forma de activar el sigilo.** La tecla Q, además, gira la cámara (S3).
- **No se ve ninguna señal de sospecha en el juego.**
- **Lo que está bien:**
  - Las transiciones de pose.
  - Los pies fijos en sigilo (0,06 u).
  - Los ciervos rodean muros.
  - Todas las pruebas automáticas de ciervos pasan.

## 1. Distancias de alerta y huida (manada pastando)

| Cómo se acerca | Ruido | Alerta a | Huye a | Lo más cerca que llega |
|---|---|---|---|---|
| Corriendo (105) | 1,00 | 305 | 218 (0,9 s después) | 218 |
| Andando (40) | 0,38 | 218 | 146 (1,8 s) | 146 |
| Andando dentro de la hierba (`hid` 0,35) | 0,30 | 184 | 101 | 101 |
| Corriendo dentro de la hierba | 0,59 | 197 | 177 | 177 |
| **Sigilo (24)** | 0,06 | **86** | **nunca** | **20–25 (choca con ellos)** |
| **Sigilo dentro de la hierba (`hid` 1)** | 0,03 | **73** | **nunca** | **18** |
| Sigilo, parar a 100 | — | no se alerta | — | 96 |
| Sigilo, parar a 80 | — | 86 | se va al trote (calm) a los 2 s | 79 |
| Sigilo, parar a 60 | — | 86 | huye a los 2,1 s | 60 |

¿Se puede ver a los ciervos de cerca? Sí, de sobra. Y ese es el problema:
- La zona útil para mirarlos sin que se alerten es de 86 a 100 u, más o menos 2 alturas del alien. Es una franja estrecha que el jugador no ve.
- Por debajo de 80 u el sistema se rompe (S1).
- Quedarse quieto para que se calmen no sirve: tras la alerta se van siempre, aunque el jugador no se mueva.

¿Es justo? Andando y corriendo, sí, y se entiende: el pisotón avisa. En sigilo no es justo, porque es demasiado fácil. Tampoco se lee bien, porque no hay ninguna señal de lo cerca que estás de que te detecten.

**¿Hace falta un indicador de sospecha? Sí.** El ruido solo se ve en el panel del laboratorio. En el juego la única señal es el pisotón de la guía, y llega cuando ya es tarde.

## Fallos priorizados

### ALTO

**S1. Por debajo de 80 u la manada no puede huir y se queda en alerta para siempre.**
- Medida: en sigilo, el alien llega a 20–25 u y la manada sigue en `alert` más de 11 s. `herdFlee(h)` devuelve `false` en todos los intentos.
- Causa: `herdFlee` descarta cada ruta con `if(path.slice(0,3).some(p=>Math.hypot(p[0]-P.x,p[1]-P.y)<80))continue;`. Pero `path[0]` es la posición de la propia guía. Si el alien está a menos de 80 u de todas las posibles guías, se descartan las 8 direcciones. Entonces la rama `dA<DTUNE.flee` pone `h.st='alert'; h.stT=.8` en cada fotograma.
- Arreglo: comprobar solo `path.slice(1,3)`, o comprobar que el punto se aleja del alien (`d(p) > d(lead) + 10`). Si aun así no hay ruta, huir en línea recta 120 u en la dirección contraria al alien con `moveDeer`.

**S2. En el juego real, la hierba alta no esconde.**
- Causa: `sneakStep` usa `window.__tallGrass`, que solo existe en `lab.js`. Fuera del laboratorio `P.hid` siempre vale 0. El juego ya tiene `tallAt(x,z)`, la misma fórmula con la que se planta la hierba.
- Arreglo: `const tg=window.__tallGrass||((x,z)=>Math.min(1,tallAt(x,z)/.5));`.

**S3. Sin teclado no hay sigilo, y la tecla Q también gira la cámara.**
- Medida: un toque de Q cambió `P.sneak` (true → false) y además `cam.taz` (−2,356 → −3,927, un giro de 90°).
- Causa: hay dos `keydown` con `q`: el que cambia `P.sneak` y el de `SPIN.keys` / `spinKeyUp`.
- Táctil: ningún botón ni gesto pone `P.sneak` fuera del laboratorio.
- Arreglo:
  - Mover el sigilo a `C`, o a `Ctrl` mantenido.
  - En táctil: botón 🤫 junto al joystick, o sigilo automático si el joystick va por debajo del 35 % durante más de 0,4 s.

### MEDIO

**S4. Con sigilo, la hierba casi no ayuda.**
- Medida: la alerta pasa de 86 a 73 u, un 15 % menos. Andando por la hierba baja de 218 a 184.
- Causa: en `herdStep`, `k=Math.max(.3, .55+.9*noise-.25*snk-.2*hid)`. Con sigilo, k ya vale 0,354, así que el suelo de 0,3 se come casi todo el efecto de la hierba.

**S5. La alerta parpadea porque no tiene memoria.**
- Medida: andando hasta 200 u y parando: alerta a 5,7 s → vuelven a pastar a 6,8 s → echan a andar a 7,8 s → otra alerta a 8,4 s → otra vez andando a 8,9 s.
- Causa 1: el umbral depende del ruido de cada momento. Al parar, `noise` baja de 0,38 a 0,13 y la distancia escalada pasa de 300.
- Causa 2: al volver a `graze`, se queda con el `h.stT` ya vencido de la alerta, así que dejan de pastar enseguida.

**S6. Los ciervos se cuelan en el escalón de 12 u al huir junto a los muros.**
- Medida: con la manada huyendo desde (170, 0) hacia los muros:
  - Una cierva entra en el bloque hasta 40 u y sube a y = 11,2 durante 6,3 s.
  - En el fotograma en que entra se mueve 1,64 u, cuando su velocidad solo da para 0,10.
  - En 1 de cada 4 repeticiones.
- Causa probable: las separaciones de `herdStep` (empuje entre ciervos) y de `moveDeer` (empuje de `OBJ` y del alien) mueven `a.x` / `a.z` sin la comprobación `ok()` de desnivel.
- Arreglo: después de cada empuje, si `hgt(nuevo)-hgt(viejo)>7`, deshacer el empuje.

**S7. Los pasos en sigilo son cortos y rápidos: corretea en vez de acechar.**
- Medida: en sigilo, 2,40 ciclos/s a 24 de velocidad (zancada de 10 u). Andando, 2,11 ciclos/s a 40 (zancada de 19 u).
- Causa: `LsW(24)=max(5, −1,9+0,285·24)=5`, que es el mínimo.
- Comentario: el código dice "pasos lentos y largos", pero el resultado es el contrario.

**S8. La alerta no tiene en cuenta hacia dónde miran los ciervos ni si te ven.** La detección es un radio puro:
- Da igual que el ciervo mire hacia otro lado o que tenga la cabeza metida en la hierba.
- Da igual que el alien esté detrás de un muro o de un árbol.

### BAJO

- **B1.** Pastando dentro de la hierba, el ciervo se ve como un bulto marrón: la cabeza baja desaparece. La hierba no se aparta alrededor de su cuerpo. Las patas no se ven, y al moverse parece que flota.
- **B2.** Cuando el alien está en la hierba, solo asoma la cabeza (cuerpo en U 18,2 frente a 24,8 de pie). Se entiende que está escondido, pero falta un contorno o silueta para no perderlo de vista.
- **B3.** Huyendo, la manada se queda corriendo contra la valla de 430 en estado `flee` más de 10 s. La ruta de huida apunta a 560 u, fuera de la caja. Esto solo pasa en el laboratorio.

## 2. Animación del sigilo

Medidas por fotograma con el mismo método que `atests`: "pose" es el salto de codos, manos y pies (límite 2,5); "pie" es lo que patina el pie apoyado.

| Tramo | Pose | Pie | ΔU.y | ΔU.rot.x |
|---|---|---|---|---|
| Andar estable | 2,23 | 0,28 | 0,65 | 0,030 |
| Activar sigilo andando | 2,46 | 0,06 | 0,71 | 0,027 |
| Sigilo estable | 2,47–2,49 | **0,06** | 0,23 | 0,000 |
| Desactivar andando | 2,47 | 0,06 | 0,49 | 0,027 |
| Activar o desactivar quieto | 0,65–0,68 | 0,00 | 0,54 | 0,027 |

- **No hay saltos de pose al activar o desactivar el sigilo.** `snk` se suaviza a 5/s.
- **Los pies no patinan.** El fallo A1 (`P.duck` atascado) está resuelto, aunque `P.duck` sigue valiendo 5e-324: la condición `>.05` lo esquiva.
- **Pero el sigilo estable roza el límite de pose (2,49 de 2,5)** por los pasos rápidos (S7).
- **Postura:**
  - La cadera baja 6,6 u (un 27 %) y el torso se inclina 0,32 rad.
  - Las manos van recogidas delante del pecho, en `T=(±10,5, 41, 13,5)`.
  - De perfil se lee bien. Desde la cámara isométrica por detrás apenas se distingue de andar: la cabeza grande tapa el cuerpo agachado.
- **Dentro de la hierba** (captura a cam.z 2,4) solo se ve la cabeza y la antena. Queda bonito, pero no se ven los pasos.

## 3. Ciervos

- **Todas las pruebas automáticas de `tests` pasan** (llano, rampas, bosque, troncos, estampida).
  - En rampas y estampida, el deslizamiento es de 2,15–2,19, cerca del límite de 3.
- **Rodear muros andando:** con una ruta que atraviesa los muros, la guía no se mete. Bordea la cara x = 194 durante 65 u a velocidad reducida (0,8) y dobla la esquina en z = −80. No se atasca, pero tarda unos 7 s en esa cara, y se nota que va pegada al muro.
- **Reacciones:**
  - El paso alerta → pisotón → huida se lee bien al andar y al correr.
  - En sigilo se rompe (S1).
  - Al quedarte cerca y quieto también se rompe (S5).
- **Huida junto a los muros:** se cuelan en el escalón de 12 (S6).

## 4. Escalada y borde (repaso del informe 2)

| Fallo del informe 2 | Ahora |
|---|---|
| A1 `P.duck` desnormal | Esquivado con `>.05` (el valor sigue siendo 5e-324). **Arreglado.** |
| A2 cuerpo dentro del bloque andando de lado (z = 72) | Penetración 1,0 (antes 8,1). **Arreglado.** |
| Recorrido 12 → 40 → 100 | Llega en ≈8,5 s y no se atasca. **Bien.** |
| A4 saltos de pose al escalar | `atests` escalar: pose **2,63 > 2,5** (no pasa); pie 0,54; cuerpo 1,17. **Pendiente.** |
| Duda al borde | Andando (y en sigilo) se para en x = 362 ante la caída de 100 y abre los brazos (`edge`). Corriendo, cae. **Bien.** |
| M1 caída con pose | Hay brazos arriba y `+7` de elevación con `fallK`, pero `P.w` se queda en 1,0 toda la caída: **sigue "andando en el aire"**. Aterriza a −340 y la velocidad solo baja de 96 a 43, por la llegada al destino y no por el golpe. **A medias.** |

## 5. Lo que falta para un nivel profesional

Comparado con Zelda BotW/TotK, Alba, A Short Hike, Firewatch y Ghost of Tsushima en su parte de fauna:
1. **Medidor de sospecha por animal,** que sube y baja con el tiempo, en lugar de umbrales de distancia de cada momento. Así se puede jugar a quedarse inmóvil.
2. **Señal visible de esa sospecha:** cabeza que se levanta, orejas que se giran, el pisotón como último aviso. Como ayuda opcional, un arco o una "!" sobre la guía.
3. **Visión:** un cono de unos 250° delante del ciervo; los obstáculos tapan la vista; la cabeza baja al pastar ve poco y oye más.
4. **Recompensa por acercarse:** una entrada en el cuaderno o una foto si se llega a menos de 60 u sin que la manada se alerte. Un "momento de contacto": la cría se acerca a olfatear si el alien está quieto más de 6 s.
5. **Sigilo con controles propios en móvil,** y lectura clara del estado: silueta en la hierba y huellas o sonido más suaves.
6. **Reacción en cadena:** pájaros que salen volando y otras manadas que se alertan al ver huir a una.

## Los 8 cambios con más impacto

1. **Arreglar S1 (la manada no puede huir de cerca).**
   - En `herdFlee`: `if(path.slice(1,3).some(p=>Math.hypot(p[0]-P.x,p[1]-P.y)<Math.hypot(lead.x-P.x,lead.z-P.y)+10))continue;`.
   - Respaldo si no hay ruta: `h.path=[[lead.x,lead.z],[lead.x+dx*120,lead.z+dz*120]]` con la dirección contraria al alien.
   - Distancia mínima absoluta en sigilo: si `dA_real<45`, huir siempre.
2. **Sospecha acumulada `h.sus` (0..1), en lugar de alertar por umbral:**
   - `h.sus += dt*(lin(dA_escalada, 245→0, 115→1)*1.2*vis)`; `h.sus -= dt*.25` si `dA_escalada>245`.
   - `vis` = 1 si el alien está en el cono de 250° y no hay obstáculo; 0,4 si no.
   - Con `sus>.35`, alerta (cabeza arriba). Con `sus>1`, huida. Con `sus<.15` durante 2 s, vuelven a pastar con `grazeStart(h,AQ(8,15))` (corrige el `stT` vencido de S5).
3. **Recalibrar el sigilo para que llegar de cerca cueste:**
   - `k=Math.max(.2, .55+.9*noise-.15*snk-.25*hid)`.
   - Objetivo: alerta en sigilo a 130 u en llano y a 75 u dentro de la hierba, y ≤ 50 u si además los ciervos pastan con la cabeza baja (×0,7 con `a.gz>.5`).
   - Andando, que siga en 218.
4. **Hierba en el juego real (S2):** `P.hid=(window.__tallGrass||((x,z)=>Math.min(1,tallAt(x,z)/.5)))(P.x,P.y)*(.35+.65*P.snk)`.
5. **Controles de sigilo (S3):**
   - Quitar Q del sigilo y usar `C` (cambiar) o `Ctrl` (mantener).
   - En móvil, botón 🤫 de 56 px abajo a la derecha, y sigilo automático con el joystick al < 35 % durante 0,4 s.
6. **Indicador de sospecha en el juego:**
   - Sobre la guía, un arco de 14 px que se llena con `h.sus`: blanco → ámbar a 0,35 → rojo a 0,8.
   - Las orejas del ciervo se giran hacia el alien con `sus>.2`.
   - Viñeta suave del 8 % y la antena del alien baja al estar escondido (`hid>.6`).
7. **Pasos de sigilo largos y lentos (S7):**
   - En la fase de pasos: `Ls = LsW(v)*(1+.9*P.snk)`. Objetivo: zancada de unos 19 u y 1,2–1,3 ciclos/s a 24 de velocidad.
   - Subir la altura del pie `×1,45`, como ahora, con una pausa del 15 % en el apoyo.
   - Con esto la pose baja de 2,49 a < 2.
8. **Empujes que respetan el terreno (S6), y caída sin andar en el aire (M1):**
   - Separación de ciervos y empuje de `OBJ`/alien: `if(hgt(nx,nz)-hgt(ox,oz)>7){nx=ox;nz=oz;}`.
   - Caída: con `A.vy<-60`, `P.w→0` en 0,1 s y fase de pasos congelada. Al aterrizar con `vy<-250`, `P.speed*=.15`.
