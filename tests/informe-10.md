# Informe QA 10 — v94 (restos sepultados, manada de ciervos)

Probado en http://localhost:8769/, vista 1100×680, pestaña propia. Medido con `__game.sim`, `__herd` y un medidor propio (cuerpos de ciervo como cápsulas, alturas reales de las mallas de las piezas).
- Consola: sin errores, solo el aviso de siempre `flatShading is not a property of MeshToonMaterial`.
- Rendimiento: ~209 draw calls, ~500 k triángulos, 5,5–6,9 ms por render a 2200×942 en todas las zonas (centro, casa, coche, arcos, vista alejada). Sin problemas.

## GRAVE

### G1. Los taludes y montículos no tienen colisión: el alien se hunde en la tierra hasta la cabeza
Los taludes de `buryAll()` (casa, coche, mural, máquina, carteles tumbados) son solo decorado. Los montículos laterales de los coches sepultados (`carMound`) sobresalen mucho de sus círculos de colisión. En total hay 1657 vértices de talud de más de 10 de alto fuera de cualquier colisión.

Cómo reproducirlo:
- **Casa:** `T.place(-364,-180)`. El talud mide 39 de alto y del alien solo asoma la cabeza (comprobado en captura). El círculo de la casa (r=99) no llega a los taludes de las esquinas, que alcanzan unos 150 desde el centro.
- **Mural:** `T.place(52,-536)` (talud de 27). Se ve medio alien.
- **Coches sepultados:** `T.place(712,-40)`, junto al coche (640,−19). Talud de 25, con el alien metido hasta la cintura (captura). Lo mismo pasa en (294,222) junto al coche (300,169), con 16 de alto, y en (−46,116) junto a (−120,131), con 23.
- **Cartel tumbado (400,−170):** `T.place(312,-128)` (talud de 16).
- **Ciervos:** también se meten en estos taludes. Ejemplo: talud del mural en (−188,−503) y (48,−568), con 24 de alto.

### G2. Los ciervos se atraviesan entre ellos casi todo el tiempo
La separación solo usa un círculo de r=3,3·s (8,3 en una cierva), pero el cuerpo mide unos 36 de largo y la cabeza llega a unos 40 por delante del centro. La distancia en la fila es de 30 para las adultas y 20 para las crías. Al huir es 38·1,25 ≈ 47, menos que los ~59 que ocupan cabeza más grupa.

Resultados:
- En las 19 manadas medidas, los cuerpos se solapan más de 4 unidades en la mayoría de los fotogramas al andar, pastar y huir.
- El solape máximo es de 11–15 unidades, es decir, la cabeza de una metida en la grupa de la de delante.
- Comprobado en capturas: una cría con la cabeza dentro de la grupa de la cierva, dos ciervas cruzadas al pastar y una cierva con la cabeza en la cola de otra al galope.

Cómo reproducirlo: `T.place(600,-250)`, cámara en (0,60), `aniSpawn()` y simular unos 9 s. En (−32,−304) se ve una cierva y su cría, separadas 24 entre centros. Ocurre en cualquier manada.

## MEDIO

### M1. Faltan 5 de las 39 piezas, entre ellas las más llamativas
`put()` las descarta porque `busy()` encuentra otro objeto, o porque quedan a más de 730 del centro:
- **Autobús (x=−700):** lo bloquean el árbol (−754,230), la farola (−700,124) y los coches; las posiciones libres quedan a más de 730.
- **Costillar de 9 (x=−330):** lo bloquean la casa (−427,−270,r99) y los barriles.
- **Costillar de 6 (x=560):** lo bloquea la nave (504,279,r94).
- **Arcos de x=180:** los bloquean el árbol (211,201) y el coche (256..343).
- **Cráneo de x=640:** lo bloquea el coche (640,−19).

Consecuencia: **no hay ningún costillar ni autobús en el mapa** y solo hay un grupo de arcos, en (−680,−58).

Además, `find(o=>o.wall)` está vacío: no se coloca ninguno de los 12 trozos de muro, así que los taludes de los muros no existen.

### M2. Lo humano sigue muy a la vista para "15.000 años después"
Con la cámara alejada (`cam.z=0.45` en (0,0)) siguen en pie y enteros:
- postes de la luz con los cables tensos;
- el semáforo;
- la máquina expendedora;
- las farolas, que se ven casi enteras;
- el cartel azul en alto;
- la casa con tejado y chimenea;
- torres en el horizonte.

La senda conserva dos rodadas paralelas, como de neumáticos. Las piezas nuevas son pequeñas y apenas se notan al lado de todo esto. No hay ningún resto humano: solo cráneos de ciervo, arcos de costillas, huesos y una pelvis tórica.

### M3. Partes de piezas sin colisión
Fuera de los círculos de colisión quedan:
- las cuernas de los cráneos, de unos 18–20 de alto;
- los huesos sueltos más alejados (~9);
- los postes del quitamiedos (10–20).

Cómo reproducirlo:
- El alien llega a (22,101), dentro de las cuernas del cráneo (40,91).
- También llega a (458,163), en el cráneo (480,162).

Los bloques de hormigón, las señales sepultadas y los anillos están bien cubiertos: 0 vértices fuera.

En los arcos (−680,−58) el alien pasa por debajo, por el centro (llega a 1 del centro, bajo un arco de 50 de alto). Es aceptable si se quiere así.

### M4. Al pastar, las acompañantes casi no bajan la cabeza y "andan en el sitio"
En 5 manadas, la guía tuvo la cabeza abajo el 55–62 % del tiempo de pastar. Las demás solo el 1–73 %, y muchas por debajo del 10 %. Estuvieron moviéndose a velocidad 7 el 50–87 % del tiempo de pastar.

En una manada, dos acompañantes estuvieron en cinta de correr (patas andando sin avanzar) el 45–55 % del pasto. Su punto de pasto queda hasta a 117 de distancia, se elige de nuevo cada 2,5–6 s y la separación las empuja.

Cómo reproducirlo: cámara en (−300,60), `aniSpawn()`, simular hasta `h.st==='graze'` y mirar `a.gz` y `a.sp`.

## MENOR

- **m1. Pezuñas en el aire en laderas de través.** El cuerpo no se ladea con la pendiente. Paradas, las patas del lado de abajo quedan de 2 a 4,7 unidades sobre el suelo.
  - Reproducir: cierva quieta en (−540,140) con yaw 4,71 (un casco a 4,7) o en (440,−560) con yaw 1,57 (3,5).
- **m2. Galope con "golpes".** En cada zancada la pata delantera llega a la extensión máxima del IK: `lo.rotation.x` se queda fijo en 0,15 unos 5 fotogramas y luego salta al límite de velocidad (0,27–0,35 rad por fotograma a 60 fps).
  - En la toma de contacto hay además un pequeño retroceso: 0,12 → 0,04 en la parte alta.
  - Son 400–500 fotogramas de pata en el límite en cada huida. Al paso y al trote no pasa.
  - La rodilla delantera (hacia delante) y el corvejón (hacia atrás) sí están bien orientados.
- **m3. Alerta corta o sin pisotón.** Con el alien quieto a 198, la alerta duró 0,6–1,6 s antes de huir. En una de 3 pruebas la guía no llegó a golpear el suelo (`stomp` siempre 0).
  - Reproducir: manada con cámara en (0,60); a los 8 s, `T.place` a 200 de la guía.
- **m4. Cría que se queda atrás al huir.** La distancia entre vecinos llega a 122–143 con 4–5 ciervos, aunque se van juntos y ninguna se queda atascada (`maxStuck` 0–1 en todas las pruebas).
- **m5. El cuerpo del ciervo entra en árboles y rocas.** Pecho y grupa se meten hasta 14 unidades en los círculos de obstáculos, porque el empuje solo usa el círculo central.
  - Ejemplos: (−730,−456) en el obstáculo (−722,−445,r24); (−266,561) en (−271,568,r19).
- **m6. Colisión invisible en los quitamiedos.** `railStubs` puede saltarse postes (`q()<.25`), pero sus círculos de colisión se añaden siempre.
  - Además, los postes son tan pequeños que casi no se ven: se notan como puntos óxido en (580,183).
- **m7. Barriles hundidos que parecen baldosas.** Desde arriba se ven como cuadrados rojos planos sobre la hierba (−252,−129).
- **m8. Piezas en mitad de la senda.** El cráneo (40,91), el anillo (80,96) y el anillo (500,63) quedan dentro del camino.

## Lo que funciona bien
- Ruta de huida: 0 atascos en las 19 manadas, todas se van. No desaparecen a la vista: al borrarse ningún ciervo está en pantalla.
- El alien nunca se metió en un ciervo: distancia mínima a sus círculos de 27 a 81 al perseguirlos.
- Ningún NaN.
- Las capturas de cola blanca en alto al galope y de las crías con manchas están bien.
