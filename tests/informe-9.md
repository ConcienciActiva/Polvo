# Informe QA 9 — v92 (carretera vieja, ciervos, hierba nueva)

Probado en http://localhost:8769/, vista 1100×680, pestaña propia. Simulación avanzada con `__game.sim`.
Aviso: el panel del navegador renderiza a ~3 fps (está limitado por el entorno, no por el juego), así que la fluidez se ha juzgado con datos y no a ojo. Coste GPU medido con `render + readPixels`.

## GRAVE

### G1. Los ciervos se quedan atascados andando o galopando en el sitio
- En 13 manadas forzadas, 10 tenían algún ciervo "en cinta de correr" (velocidad 16–110, posición fija) entre 6 y 28 s seguidos. Solo 3 manadas llegaron a su destino en 67 s.
- Causa probable (`animalStep`): cuando un obstáculo queda casi justo delante, el signo de esquiva `sd` cambia de lado cada fotograma y el empuje `R0=o.r+14` lo devuelve atrás. Otra forma de atascarse: queda encajado entre dos obstáculos.
- Consecuencia: mientras ese ciervo no desaparezca, `ANI.list` no se vacía y **no sale ninguna manada más**. Solo se libera si la cámara se aleja más de 900.
- Cómo reproducirlo: `T.place(0,500); ANI.cd=0;` y simular unos 100 s. El ciervo se queda andando en el sitio en (147,−102), encajado entre los obstáculos (114,−108,r19) y (142,−68,r20). Luego acerca el alien a (147,−30): huye, pero vuelve a quedarse galopando en el sitio en (204,−293), contra el obstáculo (202,−323,r16).

## MEDIO

### M1. Cabeza del ciervo que se tuerce sola
- El código de las orejas selecciona `c.scale.y===1.5`, y eso también coincide con la esfera del cráneo (`hm.scale=(1.5,1.5,2.7)`).
- Cada 1,5–5 s el cráneo gira de golpe hasta ±0,5 rad en X, mientras el hocico y los ojos se quedan quietos.
- Medido: `head.children[0].rotation.x` pasa de 0,48 a −0,09 sin transición.
- Cómo reproducirlo: cualquier ciervo; observa `ANI.list[0].m.userData.head.children[0].rotation.x`.

### M2. Solo hay 3 coches, no 4, y faltan 5 de las 23 piezas
- `busy()` descarta estas piezas:
  - el coche de x=760: lo bloquea un objeto en (804,−70);
  - el quitamiedos de x=560: lo bloquea la nave;
  - la señal de x=−180: la bloquea (−126,−49);
  - la barrera de x=−445: la bloquea **la propia barrera de −470**;
  - el neumático de x=240: lo bloquea (234,27).
- `ROADP` tiene 18 entradas.

### M3. Señal caída flotando en el aire
- La placa del triángulo de x=−720 (−720,106) queda entre 19 y 31 unidades por encima del terreno, con la sombra separada. Ocurre por la pendiente: el poste tumbado sale hacia la ladera que baja.
- La señal de 420 y la de 960 están bien.
- Cómo reproducirlo: `T.place(-690,170)`, cámara en (−720,110) con zoom 2.

### M4. El alien atraviesa quitamiedos, conos, señales y neumáticos
- Todas estas piezas tienen `r:0`, así que no tienen colisión.
- Cómo reproducirlo: `T.place(200,-40); go(200,60)`. El alien cruza el quitamiedos de x=130 (z≈1) por el medio.
- Los conos están en el centro del camino (60,64), (72,89), (−420,49), (−410,16) y (650,99), y se atraviesan al andar por la carretera.
- Los ciervos tampoco los esquivan: uno pasó a menos de 30 del quitamiedos (130,1) y del cono (72,89).

### M5. Coste de la hierba nueva
- Las 3 especies nuevas añaden 96 trozos instanciados y unos 435 k triángulos: de 871 k a 1,31 M en la vista de prado.
- GPU (2200×942, dpr 2):
  - sin hierba: 7,7 ms;
  - hierba antigua: 10,2 ms;
  - con las especies nuevas: 12,4 ms por fotograma (+2,2 a 3,2 ms, cerca del límite de 16,6 ms).
- Reparto: la hierba fina 7000×30 tri ≈ 210 k; el llantén 2600×42 ≈ 109 k; el trébol 3200×40 ≈ 128 k. El llantén y el trébol casi no se distinguen a zoom normal, así que se pueden reducir (menos instancias o menos segmentos).

## MENOR

- **m1. Colisión circular de los coches (r=46+7=53).** Por los lados queda un muro invisible de unas 20 unidades; por delante y por detrás el alien se mete un poco en el morro (largo 113 → semilargo 56 > 53). Reproducir: `T.place(300+0.989*130,159+0.149*130); go(300+0.989*35,159+0.149*35)`.
- **m2. Las barreras de hormigón (r=9,2) se atraviesan por los extremos** (largo de unas 50). Están en (−470,−23) y (880,29).
- **m3. Piezas medio enterradas o flotando en pendiente.** `add()` las apoya en la altura mínima del radio:
  - quitamiedos de −330: un poste queda enterrado 15 de 19;
  - quitamiedos de −1040: el último poste flota unas 5 unidades;
  - neumático de −600: enterrado unas 7 de 8;
  - coche volcado de −560: un lado hundido 15.
- **m4. Piezas fuera del círculo jugable (radio ~760, el alien no pasa de ahí):** coche de −880, quitamiedos de −1040, barrera de 880 y señal de 960. No se llegan a ver de cerca.
- **m5. Ciervo y obstáculos.** El empuje `o.r+14` es menor que el semilargo del adulto (unos 18 más cuello y cabeza), así que cabeza y cuello se meten en troncos y coches. El cervatillo se quedó pegado a un tronco en (−238,−254) (árbol en (−235,−226), r14).
- **m6. La manada se dispersa.** Cada ciervo lleva su propio `tx` (±60) y pasta por su cuenta; dos ciervos acabaron a 130 unidades uno del otro.
- **m7. Las patas traseras doblan la rodilla igual que las delanteras** (pezuña hacia atrás). En un ciervo real el corvejón dobla al revés.
- **m8. Avisos de consola** `'flatShading' is not a property of THREE.MeshToonMaterial` (66 veces). Las piezas con `{flat:1}` (enredaderas, escombros) no salen facetadas. No hay errores.
- **m9. Banco del alien (`T.suite`).** En el gesto `flor` el brazo entra un 10,8 % en la cabeza (ojo a 8,5). Al sentarse, la distancia entre zapatos es de 0,38. El resto está bien y no hay NaN.

## Sin fallos

- Ciervos:
  - sin NaN;
  - pezuñas a entre −2,7 y +2,2 del suelo en todas las pendientes probadas (no flotan);
  - aparecen fuera de pantalla (proyección y≈−2,8);
  - la huida se activa a <120 y alcanzan 110 de velocidad;
  - las geometrías se liberan con `dispose` al desaparecer.
- Hierba: no hay parches negros. El conteo de píxeles oscuros es idéntico con y sin las especies nuevas en 6 sitios. La ráfaga (`uGA`/`uGF`) varía de forma suave, sin saltos.
- Recorrido de la carretera de −700 a 700, andando y corriendo: sin atascos del alien y sin NaN.
- Placas de asfalto (grietas, línea amarilla, neumático encima): se ven bien.
