# Estudio: animación procedural del ciervo

Unidades del modelo: cruz = 13 y cadera (h) ≈ 13. Para el ciervo de cola blanca (CB), 1 u ≈ 7 cm, con cruz real de 0,9 a 1,0 m y unos 60 kg. El corzo mide de 0,65 a 0,75 m de cruz y pesa entre 20 y 30 kg. El ciervo rojo mide de 1,1 a 1,3 m y pesa entre 100 y 200 kg.

Fiabilidad de los datos:
- **[F]** = tomado de una fuente consultada.
- **[E]** = estimación de anatomía o biomecánica general de ungulados. Es razonable, pero no la he comprobado en una fuente sobre ciervos.

---

## 1. Morfofisiología

### Proporciones de los huesos
Las proporciones están normalizadas: húmero = 1 en la pata delantera, fémur = 1 en la trasera.

| Pata delantera | Proporción | Pata trasera | Proporción |
|---|---|---|---|
| Escápula | ~1,05 [E] | Pelvis (ilion-isquion) | ~0,9 [E] |
| Húmero | 1,0 | Fémur | 1,0 |
| Radio-cúbito | ~1,1 [E] | Tibia | 1,1–1,25 [F: gamo ≈1,085; ciervo almizclero ≈1,24] |
| Metacarpo (caña) | ~1,05–1,1 [E] | Metatarso (caña) | 0,85–0,95 × tibia [F: gamo ≈0,83] |
| Falanges + pezuña | ~0,4 [E] | Falanges + pezuña | ~0,35 [E] |

Puntos clave:
- En los rumiantes, el húmero y el fémur son relativamente cortos [F]. El húmero queda casi entero dentro del tronco, y lo que se ve como "pata" empieza en el codo.
- **Delante, la caña es casi tan larga como el antebrazo.**
  - En el ciervo real, el carpo ("rodilla" delantera) queda a un 0,38–0,42 de la altura de la cruz [E].
  - En nuestro rig: caña 3,4 + cuartilla 1,25 = 4,65, o sea 0,36 de la cruz. Es algo baja, y el antebrazo de 4,4 resulta largo frente a la caña.
- Atrás, la punta del corvejón está a ~0,42–0,45 de la cruz [E]. En nuestro rig: 4,2 + 1,25 = 5,45, o sea 0,42, lo cual está bien.
- Proporciones del cuerpo:
  - El largo del tronco (punta del hombro a punta de la nalga) es 1,0–1,1 × la cruz [E], lo que encaja con el 13 × 13 del rig.
  - En CB y corzo, la grupa queda a la altura de la cruz o 0–5 % más alta [E].
  - El ciervo rojo macho tiene la cruz algo más alta que la grupa [E].

### Ángulos articulares
Valores de ungulado típico (caballo y rumiante) [E]. El ángulo se mide como ángulo interno de la articulación.

| Articulación | En pie | Apoyo en carrera | Vuelo (máxima flexión) |
|---|---|---|---|
| Escápula (eje vs. horizontal) | 55–65° | Oscila ±8–12° al paso y ±20–25° al galope | — |
| Hombro (escápula–húmero) | 110–125° | 100–130° | ~95° |
| Codo | 135–150° | 130–150° | 90–100° |
| Carpo | 180° (recto, bloqueado) | ~180° | **70–90°** (la caña se pliega hacia atrás y la pezuña sube hacia el codo) |
| Menudillo delantero | Cuartilla a 50–60° del suelo | Al trote o galope la cuartilla baja a 25–35° | Se flexiona 120–140° |
| Cadera | 90–105° | 80–120° | — |
| Babilla (rodilla) | 130–145° | 120–150° | ~100° |
| Corvejón | 140–155° | Cede 10–20° al apoyar y se extiende al empujar | 80–100° |
| Menudillo trasero | Cuartilla a 55–65° | Baja a 30–40° | Flexión amplia |

- En los ungulados, el corvejón y el menudillo se extienden activamente para soportar el peso [F: PeerJ 2025].
- La rodilla se mantiene casi constante durante el apoyo [F].
- **Aparato recíproco** (en caballos y rumiantes) [E]: la babilla y el corvejón se flexionan juntos.
  - Regla práctica: ángulo del corvejón ≈ ángulo de la babilla + 10°.
  - Una IK que los deje independientes produce poses "de pájaro".

### Escápula deslizante
Los ungulados no tienen clavícula. El tronco cuelga entre las escápulas por una cincha muscular (serrato y pectorales) [E]. Consecuencias:
1. La escápula **rota** sobre un pivote situado a 1/3 de su altura desde arriba, y **se desliza** hacia delante y atrás unos ~5–8 % de la cruz.
   - Al adelantar la pata, el húmero y la escápula se inclinan hacia delante.
   - Al empujar, se verticalizan.
2. El pecho "flota": baja entre las escápulas cuando se apoya una delantera y sube cuando las delanteras están en vuelo.
3. El alcance de la mano no lo da solo el hombro: lo da la escápula rotando. Sin esta pieza, el paso delantero se ve corto y de "mesa".

### Cuello
Rangos aproximados de ungulado [E]:
- Neutro al paso: el cuello va a 30–45° sobre la horizontal y la cabeza casi a la altura de la cruz.
- Pastando: el cuello baja de 60 a 80° por debajo de la horizontal hasta que el hocico toca el suelo.
- Alerta: el cuello sube a 60–75°, con la cabeza por encima de la cruz entre un 30 y un 40 % de la altura de la cruz.
- Giro lateral: unos ±90° con la cabeza recta, y hasta ~150° doblando cuello y tronco para acicalarse el flanco o mirar atrás.

---

## 2. La marcha real

### Patrones de pisada
| Marcha | Duty factor | Desfases [DI, DD, TI, TD] | Notas |
|---|---|---|---|
| Paso lento | 0,70–0,75 | [.25, .75, 0, .5] (secuencia lateral) | Siempre 2–3 patas apoyadas |
| Paso rápido | 0,60–0,65 | Igual | |
| Trote | 0,40–0,45 lento, 0,30–0,35 rápido | [0, .5, .5, 0] | Por debajo de 0,5 en carrera [F]. CB trota poco, sobre todo al ir o venir con desconfianza |
| Galope (transverso, mano izquierda) | 0,30 medio, **0,20–0,25** a fondo | [.52, .42, .10, 0] es correcto | Secuencia: TD → TI → DD → DI |
| Bote / stott (mulo, cola negra) | 0,25–0,35 | Las 4 patas casi a la vez (desfase ≤ 0,03–0,05) | Patas rígidas y ~"pogo" |

- El duty factor baja al subir la velocidad y la frecuencia sube [F].
- **Galope del CB:** usa sobre todo la **suspensión extendida** [F: tesis de Pecora en UWSpace]. Es en esa fase cuando salta troncos y matas.
  - Tras despegar la delantera de mano, todo el cuerpo vuela estirado, con las delanteras hacia delante y las traseras atrás.
  - La suspensión recogida (todas las patas bajo el cuerpo) es corta o no existe.
  - Esto lo distingue del perro.
- El galope rotatorio (TD → TI → DI → DD) es de perro y guepardo. Para el ciervo, el **transverso** que ya tenemos es el correcto.
- **Stotting:** se da en el ciervo mulo, el de cola negra y el berrendo ante un depredador muy amenazante [F: Wikipedia].
  - Las 4 patas se extienden a la vez y el animal sale despedido [F: modelo RSOS 2023].
  - El híbrido CB × mulo usa una marcha intermedia entre galope y stott [F: Lingle 1992].
  - El CB **no** hace stott: corre con saltos largos de galope.
  - Modelo balístico [F]: alcance = v₀²/g con despegue a 45°, y altura máxima = alcance/2 con despegue vertical. Con muchos obstáculos conviene un despegue de ~60°.
  - Cifras de divulgación [E]: el salto del CB llega a ~2,4 m de alto y ~8–9 m de largo, y su velocidad punta a 48–56 km/h.

### Frecuencia y largo de zancada
- **Heglund y Taylor 1988** [F], con 16 especies de 30 g a 200 kg y M en kg:
  - Trote preferido: v = 1,09·M^0,222 m/s y f = 3,35·M^−0,130 Hz.
  - Para 60 kg (CB) da **v ≈ 2,7 m/s y f ≈ 2,0 Hz**.
  - Transición trote→galope: f ∝ M^−0,15, con unos **2,4–2,5 Hz** para 60 kg [E: coeficiente no verificado].
  - Desde el trote más lento hasta la transición, la frecuencia sube ×1,55.
  - **Al galope, la frecuencia sube solo ~10 % al doblar la velocidad.** Se acelera alargando la zancada, no pisando más rápido.
- **Alexander y Jayes** (similitud dinámica) [E]:
  - Largo relativo de zancada: λ/h ≈ 2,3·Fr^0,3, con Fr = v²/(g·h) y h = altura de cadera.
  - Transición paso→trote a Fr ≈ 0,5 y trote→galope a Fr ≈ 2–3.

| Marcha | Fr | Largo de zancada (en h) | En unidades del modelo (h ≈ 13) | Frecuencia del CB |
|---|---|---|---|---|
| Paso | 0,1–0,4 | 1,2–1,7 | 16–22 | 0,9–1,2 Hz |
| Trote | 0,6–2 | 2,0–2,8 | 26–36 | 1,8–2,3 Hz |
| Galope medio | 3–9 | 3,2–4,4 | 42–57 | 2,3–2,6 Hz |
| Galope a fondo | 20–25 | 5–6 | 65–80 | 2,6–2,8 Hz |

Para escalas más pequeñas, la frecuencia escala ∝ M^−0,14 [F]. El corzo va un ~15 % más rápido de pasos que el CB, y el ciervo rojo un ~10 % más lento.

### Cabeza, cuello y cola en cada marcha
- **Paso:**
  - La cabeza y la cruz hacen **dos ciclos verticales por zancada** [F: caballo].
  - El punto más bajo de la cruz cae en el solape de apoyos delanteros [F].
  - La cabeza cabecea adelante y abajo con cada mano que pisa. Al paso, el cabeceo en altura y en pitch van **en fase** [F].
  - El cuello y la cabeza suman ~10 % de la masa corporal (caballo), y el ligamento nucal aporta el 55 % del trabajo al paso [F].
  - Amplitud sugerida [E]: 3–6° de pitch y un 2–3 % de la cruz en altura.
- **Trote:**
  - La cabeza se estabiliza y casi no se mueve. Pitch y altura van más **en contrafase** [F].
  - Amplitud [E]: 1–2°. El cuerpo bota 2 veces por zancada.
- **Galope:**
  - El cuello hace de balancín, con un ciclo por zancada.
  - La cabeza baja y adelanta al aterrizar las delanteras y sube cuando empujan las traseras.
  - Amplitud [E]: 10–20° de pitch en el cuello, con la cabeza contrarrotando para que la mirada siga estable.
- **Cola:**
  - Relajada: caída con algún latigazo lateral.
  - Tranquila: 1–2 meneos laterales sueltos son la señal de "todo bien" [F].
  - En la huida del CB: **bandera**, la cola levantada en vertical mostrando la parte blanca de abajo y el parche de la grupa, y agitada de lado a lado [F].
  - Corzo y ciervo rojo: casi sin cola. Lo que se ve es el escudo anal blanco que se **eriza o expande** al alarmarse [E].

### Arranque, frenado y giro
- **Arranque** de huida [E]:
  - Primero hay una anticipación de 0,10–0,20 s en la que el tren trasero se agacha un 5–10 % de h y la cabeza baja.
  - Después viene un primer bote con despegue de las dos traseras.
  - Los primeros 2–3 trancos son botes más cortos y verticales, que se van alargando.
- **Frenado** [E]:
  - Las delanteras se clavan por delante del cuerpo, inclinadas unos 15–25° respecto a la vertical, y el tronco cabecea hacia abajo.
  - Las traseras se meten bajo el cuerpo y la grupa baja.
  - Hacen falta 1–2 zancadas de transición antes de quedar parado.
- **Giro:**
  - En RDR2, el giro sobre el sitio **no pivota en el centro del cuerpo**: la raíz de la rotación va alineada con las **patas delanteras** [F]. Las traseras dan la vuelta alrededor.
  - En carrera, el cuerpo se inclina hacia dentro: tan θ = v²/(g·r), con un tope de 15–25° [E].
  - La cabeza y el cuello giran primero, con unos 0,15–0,25 s de adelanto [E].

### Alerta (CB)
Secuencia típica [F: TPWD, MDC Missouri, Realtree]:
1. Se queda inmóvil con la cabeza alta, las orejas giradas hacia delante y la mirada fija en el estímulo.
2. **Cabeceo de engaño (head bob):** baja la cabeza como si fuera a pastar y la sube de golpe para pillar movimiento. También puede balancear la cabeza de lado a lado.
3. **Pisotón:** levanta despacio una mano y la baja con mucha fuerza. Además del aviso, deja olor de la glándula interdigital.
4. **Bufido** soplado, que con más amenaza pasa a un silbido explosivo justo antes de huir.
5. Gira, levanta la cola en bandera y huye a saltos.

Tiempos sugeridos [E]:
- Pisotón: subida de 0,4–0,6 s, golpe en 0,08 s, y 1–4 golpes separados por 0,6–1,2 s.
- Head bob: bajar en 0,5 s, pausa de 0,3–1 s y subir en 0,15 s.

---

## 3. Técnicas de juegos y estudios aplicables sin captura de movimiento

- **RDR2** (Tobias Kleanthous, GDC, caballos) [F]:
  - En vez de clips largos por marcha, usan miles de clips cortos ensamblados en tiempo real según la velocidad lineal, angular y lateral.
  - El giro sobre el sitio pivota en las manos.
  - El jinete se sincroniza con el caballo mediante etiquetas de ritmo y fase.
  - Los bordes de acantilado los marcaron a mano.
  - Lo aplicable para nosotros: **una sola fase global** que mandan todas las capas secundarias (cabeza, cola, jinete, sonido).
- **The Flame in the Flood** (Gwen Frey, GDC 2017) [F]:
  - Cuadrúpedos sin animaciones de transición: un jabalí de columna rígida y un lobo con **columna procedural**.
  - Lo aplicable: que la columna se calcule a partir de las pezuñas y no al revés.
- **Overgrowth** (David Rosen, GDC 2014) [F]:
  - Muy pocas poses clave, interpoladas por fase, más muelles físicos para dar vida.
  - Las poses de paso y carrera son 2 a 4 poses por marcha con mezcla según la velocidad.
- **MANN** (Zhang, Starke, Komura y Saito, SIGGRAPH 2018) [F]:
  - Cubre paso, ambladura, trote, medio galope, salto, sentarse y giros, usando una red de gating que mezcla "expertos".
  - Se entrena con captura sin etiquetas de fase ni de marcha.
  - Lo aplicable sin red: las **marchas son puntos de un espacio continuo**. Conviene interpolar los desfases y el duty de forma continua por velocidad en vez de cambiar de marcha de golpe.
- **IK de pies y ajuste de cadera** (ozz-animation, tutorial Vulkan glTF) [F]:
  - Bajar la pelvis lo necesario para que llegue el pie más bajo, con la altura **filtrada con paso bajo**.
  - Mezclar la IK con la pose base mediante un **peso de plantado**.
- **Prácticas habituales** [E]:
  - Foot locking con un pequeño "roll" de la pezuña al despegar.
  - Trayectoria del pie con despegue rápido, avance con ease-out y bajada final casi vertical, para que no resbale.
  - Ruido Perlin en la respiración y las orejas.
  - Overshoot y settle de 1–2 fotogramas para dar estilo.

---

## 4. Diez cambios priorizados para nuestro rig

1. **Añadir la escápula como hueso propio** delante del húmero.
   - Pivote a 1/3 de su altura desde arriba, largo ~3,0 u e inclinación en reposo de 60° respecto a la horizontal.
   - Que rote con la fase de su pata: ±10° al paso, ±15° al trote y ±22° al galope. Máximo adelante al final del vuelo y máximo atrás al despegar.
   - Que se deslice ±0,6 u en el eje del cuerpo. El pecho baja 0,2–0,4 u cuando apoya su mano.
2. **Rebalancear la pata delantera** manteniendo el total aproximado de 11,75.
   - Húmero 2,6, antebrazo 4,0, caña 3,9 y cuartilla 1,25.
   - Así el carpo queda a ~0,40 de la cruz. Detrás está bien; como mucho, tibia 4,3 y caña 4,3.
3. **Flexión del carpo en el vuelo** de 70–90° (la caña casi horizontal al trote o galope), con el pico de flexión al 40 % del vuelo.
   - Elevación de la pezuña delantera: 0,10 h al paso, 0,22 h al trote y 0,30 h al galope.
   - Para las traseras: 0,08, 0,15 y 0,22 h.
4. **Acoplar babilla y corvejón** (aparato recíproco): corvejón = babilla + 10° ± 5°.
   - El menudillo cede 15–25° en el pico de carga del apoyo, a mitad del apoyo, al trote o galope.
5. **Frecuencias y zancadas según el CB**, escalando por Fr.
   - Paso: 1,0 Hz y λ ≈ 1,4 h ≈ 18 u.
   - Trote: 2,0 Hz y λ ≈ 2,4 h ≈ 31 u.
   - Galope: de 2,4 Hz a 2,7 Hz a fondo, con λ de 3,5 h a 6 h.
   - Al galope, que la velocidad crezca casi solo por el largo de zancada: f ∝ v^0,15.
6. **Duty continuo por velocidad:** el paso va de 0,72 a 0,60, el trote de 0,45 a 0,33 y el galope de 0,32 a 0,22.
   - Transiciones mezclando desfases durante 0,5–1 zancada, y conmutando solo cuando la fase global pasa por 0 (contacto de TD).
   - Histéresis del 10 % en los umbrales de Fr: paso→trote a 0,5 y de vuelta a 0,45; trote→galope a 2,5 y de vuelta a 2,2.
7. **Fase de suspensión extendida en el galope:**
   - Tras despegar DI, el tronco se estira (flexión pecho-cadera de +8 a 12° en extensión) y las patas se abren.
   - En apoyo trasero, el tronco se recoge con −10 a −15°.
   - La raíz describe un arco balístico con apogeo de +0,05 a 0,08 h.
   - Para los obstáculos, un salto con despegue a 30–45° y la altura sacada de v₀²·sin²θ/(2g).
8. **Cadera y pecho a partir de las pezuñas:**
   - Altura del pecho = media de las delanteras plantadas + altura nominal, con paso bajo de τ ≈ 0,12 s (y lo mismo para la cadera con las traseras).
   - El pitch del tronco sale de esa diferencia, con tope de ±20°.
   - Bajada extra en apoyo: 2 veces por zancada al paso y al trote, con amplitud de 0,02 h al paso y 0,03 h al trote.
9. **Cabeza y cuello con dinámica:**
   - Al paso, 2 ciclos por zancada con 4° de pitch y 0,25 u en altura, con el mínimo en el apoyo de cada mano.
   - Al trote, estabilizada: pitch ≤ 1,5°.
   - Al galope, 1 ciclo de 15° en el cuello, con la cabeza contrarrotando el 60 % para mantener la mirada.
   - El yaw del cuello adelanta al del cuerpo en 0,2 s en los giros. El cuerpo se inclina hasta 20° hacia dentro y el giro sobre el sitio pivota entre las manos.
10. **Secundarios y alerta:**
    - Orejas con muelle de 4 Hz y amortiguación de 0,4, una sacudida aleatoria cada 2–6 s y orientación hacia el estímulo en 0,15 s.
    - Cola con muelle de 3 Hz que hace 1–2 meneos en reposo; en huida, bandera a +80–100° agitada a 2–3 Hz con ±25°.
    - Máquina de alerta: inmóvil → head bob (0,5 / 0,5 / 0,15 s) → pisotón (subida de 0,5 s, golpe en 0,08 s, 1–3 veces) → bufido → arranque con anticipación de 0,15 s (grupa −0,08 h) y primer bote.
    - Para estilo animado: mantener 2–3 fotogramas en el contacto y en el apogeo, con overshoot del 5–10 % al aterrizar.

---

## Fuentes
- Heglund y Taylor 1988, JEB 138:301: https://www.originalwisdom.com/wp-content/uploads/bsk-pdf-manager/2019/10/Heglund-and-Taylor_1988_Speed-and-stride-frequency-and-energy-cost-per-stride-how-do-they-change-with-body-size-and-gait.pdf
- Lingle 1992, The Biology of Deer: https://link.springer.com/chapter/10.1007/978-1-4612-2782-3_113
- Gaits in Pecora (tesis): https://uwspace.uwaterloo.ca/handle/10012/14529
- Pronking y bounding (RSOS 2023): https://pmc.ncbi.nlm.nih.gov/articles/PMC10498029/
- Stotting: https://en.wikipedia.org/wiki/Stotting
- Proporciones de las patas traseras (Murie, OCR): https://collections.lib.utah.edu/details?id=246571
- Cabeza y cuello del caballo: https://pmc.ncbi.nlm.nih.gov/articles/PMC2768006 y https://cob.silverchair.com/jeb/article-split/211/24/3889/18018/Stabilization-and-mobility-of-the-head-neck-and
- Extensión del tobillo en ungulados: https://peerj.com/articles/20056 y ángulo de la rodilla: https://peerj.com/articles/15379
- Lenguaje corporal del CB: https://tpwd.texas.gov/publications/nonpwdpubs/young_naturalist/animals/whitetail_body_language/ y https://mdc.mo.gov/magazines/conservationist/2014-11/deer-dialogue y https://realtree.com/deer-hunting/galleries/20-things-to-know-about-deer-body-language-and-behavior
- Caballos de RDR2: https://www.pcgamer.com/the-mind-boggling-work-that-went-into-red-dead-2s-incredibly-lifelike-horses y https://gamedeveloper.com/design/rockstar-s-quest-for-the-ultimate-video-game-horse
- The Flame in the Flood (Frey, GDC 2017): https://gdcvault.com/play/1023209/contactUs
- Rosen, GDC 2014: https://gdcvault.com/play/1020049/Animation-Bootcamp-An-Indie-Approach
- MANN (Zhang et al. 2018): https://repository.hku.hk/handle/10722/288761
- Foot IK: https://guillaumeblanc.github.io/ozz-animation/samples/foot_ik y https://docs.vulkan.org/tutorial/latest/Advanced_glTF/Procedural_Animation_IK/04_foot_placement.html

Sin verificar: no encontré sobre Ghost of Tsushima, theHunter, Horizon, Far Cry, motion matching de Ubisoft para animales, Rain World ni Spore. No se citan.
