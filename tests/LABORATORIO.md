# Laboratorio — banco de pruebas

Se abre desde el menú principal (🧪 Laboratorio) o con `?lab` en la dirección. Usa el mismo motor que el juego y no guarda partida.

## Estructura (como en los estudios)
| Pieza | En la industria | Qué hay |
|---|---|---|
| Mapa de pruebas | "gym" / "test map" | Llano con cuadrícula de 40 u, rampas de 10°, 20° y 30°, escalones de 5 u y baches |
| Colocar | spawner / "creative" | Cría, hembra, macho, manada, roca, árbol, tronco caído, borrar, vaciar |
| Tiempo | time dilation | Pausa, ¼×, ½×, 1×, 2×, avance de 1 fotograma |
| Rayos X | debug draw | Esqueleto (huesos y articulaciones), objetivos de pezuña (verde apoyo, amarillo vuelo), círculos de choque, cuerpo fantasma |
| Forzar | AI / anim override | Paso (16), trote (42), galope (95), libre; pastar, alerta, huir, pisotón |
| Cámara | debug camera | Seguir al ciervo elegido, vista de perfil |
| Telemetría | stat overlay / anim debugger | fps y ms; marcha (pesos paso/trote/galope), Froude, velocidad/tamaño; fase de cada pata; ángulos de cada articulación; curva de 3 s |
| Medición | automated metrics / capture | Tirón %, error de pezuña apoyada, deslizamiento máximo; "Medir 10 s" y "Copiar informe" (JSON) |

## Código
- `lab.js`: todo el laboratorio.
- Ganchos en `index.html`:
  - `window.__labH`: terreno sustituible;
  - `window.__lab.time` y `.tick`: tiempo y dibujo por fotograma;
  - `h.fv`: velocidad forzada de una manada;
  - `home.loop`: circuito sin paradas;
  - `herdSpawn({path, home, kinds})`;
  - `window.__game`, que expone `camera`, `DNAV`, `herdFlee`, `grazeStart`, `deer` y `deerPose`.
- Cada criatura nueva debe añadir sus botones de "Colocar" y "Forzar" en `lab.js`.

## Tanda 1 (v113)
- Límites: valla con postes, barandas y torres rojas en las esquinas. El alien y los ciervos no pueden salir. Tocar fuera avisa "Fuera de la zona de pruebas".
- Menú por pestañas: Crear · Probar · Ver · Medir · Escenas. La barra de tiempo siempre está visible. Botón ? con los atajos.
- Escenas que se repiten igual (semilla fija):
  - manada en el llano;
  - galope por rampas;
  - bosque cerrado;
  - troncos en el camino;
  - estampida;
  - caja vacía.
- Atajos:
  - P pausa, N un fotograma, 1–4 velocidad;
  - X esqueleto, C choques, G fantasma;
  - F seguir, V perfil;
  - Esc soltar herramienta, Supr borrar la manada elegida, R repetir escena.

## Tanda 2 (v114)
- Aislado de la historia: en el laboratorio no corren ni el cuervo y la vida del mapa, ni los pensamientos, objetos, reparación de la nave o diálogos. Solo los animales.
- La interfaz de la historia (mochila, cuaderno, tutorial, pensamientos, diálogos) queda oculta.
- No se guarda partida y el mundo real no se toca: el laboratorio vacía el mapa solo en esta página.
- Cámara libre: se separa del alien y se mueve arrastrando el suelo (atajo L).
- Ángulos: isométrica, baja (casi a ras de suelo, para ver patas) y cenital.
- Ir a: centro, rampas, escalones o baches.

## Tanda 3 (v115)
- Pruebas automáticas (pestaña Medir → "Pasar todas las pruebas"):
  - cada escena se simula 12 s a máxima velocidad y se puntúa con ✅ o ❌;
  - aprueba con tirón ≤ 3 %, deslizamiento ≤ 3, error de apoyo ≤ 1, 0 choques con obstáculos y 0 salidas de la caja;
  - "Copiar informe" da el resultado en JSON para el probador.
- Primer resultado (v115): llano, bosque y troncos ✅; galope por rampas ❌ (tirón 3,9 %) y estampida ❌ (tirón 3,0 %).

## Arreglo de los suspensos (v116)
- Diagnóstico con el laboratorio: los tirones venían todos del aterrizaje (último 10 % del vuelo y primer 20 % del apoyo).
- Cambios:
  - el cierre del final del vuelo es suave;
  - al empezar el apoyo, la velocidad de cada articulación tiene un límite de cambio que se suelta poco a poco.
- Resultado:

| Escena | Tirón | Desliz. | Resultado |
|---|---|---|---|
| Llano | 0,15 % | 1,8 | ✅ |
| Rampas | 2,4 % | 1,9 | ✅ |
| Bosque | 0,07 % | 0,4 | ✅ |
| Troncos | 0,14 % | 0,5 | ✅ |
| Estampida | 1,6 % | 2,9 | ✅ |

## Tanda 4 (v117): ajustes en vivo
- Pestaña Ajustar: 12 deslizadores que cambian los ciervos al momento.
  - Conducta: distancia de alerta, de huida con el alien quieto y de huida con el alien corriendo.
  - Velocidad: paso, al calmarse, huida y agilidad al girar.
  - Patas: cadencia, altura en el aire, rapidez de hombro/cadera y de tobillo/pezuña, suavidad del aterrizaje.
- Los valores cambiados se marcan en amarillo.
- Botones: restablecer, copiar los valores cambiados y pasar las pruebas automáticas con esos valores.
- Solo afectan al laboratorio. Para llevarlos al juego se copian y se pasan a `DTUNE` en index.html.

## Tanda 5 (v118): tomar el control
- Probar → "🎮 Controlar este ciervo". Si el ciervo elegido no es la guía, pasa a serlo y la manada lo sigue.
- Teclado: WASD o flechas, relativo a la cámara; Mayús para huir.
- Pantalla: joystick y botón "💨 Correr".
- La marcha elegida (paso, trote, galope) marca la velocidad máxima.
- La cámara le sigue y el alien se aparta al rincón.
- Al soltar, la manada vuelve sola a su circuito.

## Tanda 6 (v120): escalar y pies fijos
- Zona nueva **Muros** (Ver → Ir a → Muros), con tres alturas seguidas y caída por detrás:
  - escalón alto (12): sube de una zancada;
  - borde (+28): se encarama, con las manos en el borde, el cuerpo sobre él y las rodillas recogidas;
  - muro (+60): trepa mano sobre mano con los pies en la pared y al llegar arriba se encarama.
- Caída con gravedad y aterrizaje con peso: se agacha y levanta polvo.
- El alien tiene pies fijos al suelo mientras apoyan, así no patinan al frenar ni al parar.
- Los ciervos no suben muros: los rodean.

## Tanda 7 (v121): sigilo
- Se activa con **Z o Ctrl** (antes Q, que también giraba la cámara), con el joystick empujado muy suave en el móvil o con el botón 🤫 de la barra de tiempo.
- El alien se agacha, inclina el cuerpo, lleva las manos delante del pecho y da pasos lentos y altos (velocidad máxima 24).
- Ruido (se ve en Medir: "ruido %"):
  - sube con la velocidad, al aterrizar y al escalar;
  - con sigilo baja a una cuarta parte.
- Los ciervos te notan según tu ruido:
  - andando normal, más o menos a la distancia de siempre;
  - corriendo, desde más lejos;
  - con sigilo, a menos de la mitad de distancia.

## Tanda 8 (v122–v124): pruebas del alien y escalada pulida
- Medir → "👽 Pruebas del alien": 8 situaciones (andar, correr, frenar, girar 180°, sigilo, rampa 30°, bajar en diagonal, escalar). En cada una mide:
  - pie apoyado que patina;
  - salto de pose de codos, manos y pies;
  - salto del cuerpo.
- Arreglos guiados por el informe-alien-2:
  - el bloqueo de pies se apagaba por un resto de "agacharse";
  - el cuerpo ya no atraviesa los muros (choque con el terreno de radio 9);
  - trepa de frente a la pared aunque llegue en diagonal;
  - andando se para al borde de caídas altas y corriendo salta;
  - cae con los brazos abiertos y las piernas recogidas;
  - la cámara sigue la altura real del cuerpo;
  - las transiciones de la escalada son suaves.

## Tanda 9 (v125): hierba alta
- Zona nueva **Hierba alta** (Ver → Ir a → Hierba). Usa la misma hierba del mundo, con viento y apartándose al paso del alien.
- Dentro de la hierba el alien hace menos ruido y se ve menos:
  - agachado con sigilo, casi no se le nota;
  - en Medir aparece "🌾 escondido".

## Tanda 10 (v127): sigilo justo (informe-alien-3)
- **Sospecha que crece poco a poco** según lo cerca que te perciben y si te ven: de espaldas o pastando con la cabeza baja ven menos.
- **Si estás muy cerca, la manada huye** en línea recta (antes se quedaba en alerta para siempre).
- La alerta ya no parpadea.
- Distancias a la manada (alerta / huida):

| Cómo te acercas | Alerta | Huida |
|---|---|---|
| Corriendo | 280 | 218 |
| Andando | 179 | 110 |
| Con sigilo | 99 | 63 |
| Con sigilo en hierba alta | aún menos | aún menos |

- La hierba alta del mundo real también esconde (antes solo la del laboratorio).
- Pasos de sigilo largos y lentos: acecha en vez de corretear.
- Ciervos que no se cuelan en escalones al empujarse.
- Al caer no mueve las piernas.

## Próximas tandas (cómo lo hacen los estudios)
2. Guardar y cargar escenas propias (lo que has colocado), y compartirlas como texto.
3. Grabar y repetir: guardar los últimos 10 s y rebobinar fotograma a fotograma.
5. Gráficas de rendimiento (fps y ms por sistema) y avisos automáticos si algo supera un límite.
7. Enfrentamientos: el alien contra las criaturas (cuando haya criaturas que ataquen o se defiendan).

## v130: Laboratorio libre (sin escenas)

La pestaña **Escenas** ya no existe. En **Crear** se elige todo:

- **✋ Elegir y mover:** toca una pieza, planta u objeto para elegirlo.
  - Arrástralo para moverlo.
  - Estíralo con las barras: largo, ancho, alto (o densidad y altura en las plantas, tamaño en los objetos) y giro.
  - Botones Duplicar, Quitar y Soltar. Supr quita lo elegido.
- **Terreno:** Rampa, Muro, Escalones, Baches. La rampa muestra su inclinación en grados según su alto y largo.
- **Plantas:** las mismas especies del juego, con viento, rastro y manos:
  - hierba alta, corta y fina;
  - espigas, helechos, llantén, trébol y flores;
  - la hierba alta (y algo la fina) esconde al alien.
- **Objetos:**
  - del Laboratorio: roca, tronco y pino;
  - del mundo: árbol grande, arbusto, escombros, muro roto, abedul, costillar, arcos de hueso, cráneo, huesos, coche enterrado, bloque, señal, aro y postes.
- **Criaturas:** cría, hembra, macho y manada.
- **Diseño:** 💾 Guardar y 📂 Cargar (se guarda en el navegador), ↺ Por defecto y Vaciar todo.
  - Al abrir el Laboratorio se carga el diseño guardado.
  - Si no hay ninguno, se carga el de siempre: tres rampas, escalones, baches, muros y hierba alta.
- **Pruebas automáticas:** montan el diseño por defecto, pasan las pruebas y devuelven tu diseño tal como estaba.

## v131: Interfaz de editor, cámara espectador y autoguardado

Inspirado en cómo se organizan los editores profesionales (barra arriba, biblioteca a la izquierda, propiedades a la derecha):

- **Barra de arriba:** 📚 biblioteca y 🔍 propiedades (mostrar u ocultar), tiempo (⏸ ⏭ ¼× ½× 1× 2×), ✋ elegir y 🗑 borrar, ↶ deshacer y ↷ rehacer, cámara 🎥 Espectador o 🎮 Juego, 🤫 sigilo, ? ayuda y Salir.
- **Biblioteca (izquierda):** pestañas Terreno, Plantas, Objetos y Criaturas con fichas e iconos, buscador, y Diseño (copia, por defecto, vaciar).
- **Propiedades (derecha):**
  - lo elegido con sus barras;
  - el ciervo elegido con marcha, conducta y curva;
  - si no hay nada elegido, la lista de la escena (terreno, plantas, objetos, manadas y alien); tocar una línea la elige y la encuadra.
  - Pestaña 🧪 Depurar: rayos X, medir, pruebas automáticas y ajustes de los ciervos.
- **Cámara espectador** (perspectiva, desde cualquier ángulo):
  - arrastrar gira alrededor;
  - Mayús o botón central desplaza; rueda o pellizco acerca;
  - botón derecho + WASD vuela (Q baja, E sube);
  - F encuadra lo elegido; 📌 Seguir sigue al ciervo elegido o al alien;
  - cubo de vistas abajo a la derecha: arriba, de frente al alien, izquierda, derecha, isométrica y a ras de suelo;
  - C cambia entre espectador y la cámara del juego.
  - Un toque sin arrastrar sigue poniendo cosas o mandando al alien.
- **Autoguardado:** cada 2 s y al salir se guardan diseño, manadas, alien, cámara, paneles y ajustes. Al volver todo sigue igual (siempre arranca sin pausa).
- **Deshacer/rehacer:** Ctrl+Z, Ctrl+Y (60 pasos). Ctrl+D duplica. V elegir, B borrar. Ctrl solo sigue siendo sigilo.
- En el Laboratorio el juego ocupa toda la pantalla (sin franjas).

## v132: Revisión a fondo de los controles

- **Mover al alien siempre funciona:**
  - tocar el suelo lo manda en las dos cámaras y en los dos modos de control (antes, en la cámara del juego con Joystick, tocar no hacía nada);
  - el toque en espectador usa el mismo camino del juego, que rodea las rocas;
  - si se pierde un "soltar" (ventana, menú), el siguiente clic empieza de cero.
- **Cámara del juego:** sigue siempre al alien (antes, tras controlar un ciervo o encuadrar, se quedaba quieta). Encuadrar pasa a espectador. ↺ ↻ − + abajo a la derecha.
- **WASD en espectador:** va hacia donde mira la cámara. Al volver a la cámara del juego recupera su ángulo.
- **Controlar un ciervo:** aviso naranja arriba "Controlas: …" con ✕ Dejar; al dejarlo, el alien vuelve a donde estaba.
- **Datos (fps, ms, ciervos, piezas, tiempo, cámara):** arriba a la izquierda. 📊 o H los muestra u oculta.
- **Consejos:** una línea abajo que cambia según la herramienta y la cámara.
- **⚙ Opciones:** datos, consejos, nombres de las piezas, controles del alien (Tocar y ir / Joystick), paneles y sonido. Se guardan.
- Los botones ya no se quedan con el foco del teclado (Espacio no los vuelve a pulsar).
- **Pantallas pequeñas:** barra con solo iconos, un panel lateral cada vez, datos abajo a la izquierda.
- Prueba automática de los 81 botones sin errores. Taps, giros, vuelo, rueda, deshacer y ciervo controlado comprobados en las dos cámaras.

## v133: Hoja de controles (botón ?)

- El botón **?** (o las teclas ? y F1) abre una ventana grande con tres pestañas:
  - **💻 PC:** cada tecla dibujada como una tecla y el ratón en azul. Secciones: mover al alien, cámara espectador, cámara del juego, construir y editar, ciervos, y tiempo y vista.
  - **📱 Táctil:** los mismos apartados con toques y gestos.
  - **🔘 Botones:** qué hace cada icono de la barra, la biblioteca, las propiedades y los botones de abajo a la derecha.
- Se abre en la pestaña PC en ordenador y en Táctil en móvil.
- Se cierra con ✕, Esc o tocando fuera.

## v134: Correas de la mochila y suela de las zapatillas

- **Correas:** el lazo de delante ya no tiene esquinas ni el "piquito" del contorno a media altura.
  - El recorrido se alisa sin encogerse y se coloca a la misma distancia de la piel en toda su longitud, un poco más separado sobre el hombro.
  - Visto de lado es una "D" redonda con el contorno parejo; por delante y por detrás también.
- **Suela unida a la puntera y al talón:**
  - el canto blanco sube en arco en la punta y en el talón y queda al ras de la puntera (sin "diente");
  - la suela es una sola pieza con un solo contorno; la goma gris es una franja pintada encima (antes salían dos rayas negras entre blanco y gris).
- **Contorno negro de abajo:** ya no se estira hacia el suelo, así no se mete en la tierra, la rampa ni las rocas al pisar (antes se veía dentado).
- Pruebas del alien: 7 de 8 como antes (escalar sigue un pelo por encima del límite de pose, 2.66 de 2.5).

## v135: Manos sin bultitos, correas cosidas a la mochila y zapatillas con contorno limpio

- **Manos:** al correr ya no salen los circulitos con contorno en el puño.
  - Causa: los anillos del brazo se repartían por tramo, no por longitud; el último tramo (muñeca → punta) es muy corto y se le amontonaban, acabando en un bultito diminuto con su propio contorno.
  - Ahora se reparten por longitud, con más anillos en la cúpula de la punta (34 anillos de 12 lados, antes 22 de 10).
- **Correas y mochila de una pieza:**
  - la mochila se balancea con inercia al correr y las correas se quedaban quietas, así que la punta de abajo se salía de la mochila; ahora ese tramo acompaña a la mochila y se funde suave con el resto de la correa;
  - entra recta en la mochila (antes se doblaba hacia abajo y hacía un gancho), un poco ensanchada como si estuviera cosida;
  - el contorno se apaga justo al llegar y la correa toma la luz de la mochila: sin escalón, rayitas ni muñón de otro tono.
- **Zapatillas, contorno limpio (simplificado):**
  - la suela vuelve a ser una losa plana que sobresale igual por todo el borde (se quitó la subida por la puntera, que ponía dos superficies blancas en el mismo sitio y dentaba el borde);
  - la lona y la puntera se meten un poco al entrar en la suela, y por abajo la puntera ya no sale del contorno de la lona (antes tapaba la suela en las esquinas de la punta);
  - dentro de la suela no se dibuja el contorno de la lona (antes salía una raya fina a lo largo), y la puntera no lleva contorno propio (el de la lona ya rodea la punta).
- Pruebas del alien: 7 de 8 como antes (escalar sigue un pelo por encima del límite de pose, 2.68 de 2.5). Sin errores en la consola, en el laboratorio ni en el juego.

## v136: Hoja de revisión (🔬 Revisión)

- **Botón nuevo 🔬 Revisión** (junto a las pruebas del alien): en un minuto saca una sola imagen con todo el alien para revisarlo como cirujano.
  - Filas: quieto, andar (2 fotogramas), correr (2 fotogramas), sigilo y escalar.
  - Columnas: frente, 3/4 izq., lado izq., espalda, lado der., 3/4 der. y la vista del juego, más primeros planos de cada mano, cada zapatilla y cada hombro (donde la correa entra en la mochila).
  - 91 fotos de 400×250 hechas con la misma cámara y el mismo sombreado del juego; lo que tapa al alien (hierba alta, la pared al escalar) se recorta para que siempre se vea el modelo.
  - Se ve en grande dentro del laboratorio, se puede bajar con ⬇ Guardar y se cierra con ✕ o Esc.
- Primera pasada con la hoja: manos, correas y zapatillas limpias en todas las poses y ángulos; no salió ningún contorno roto nuevo.

## v137: Mochila revisada como cirujano (correas, tapa, peso)

- **🎒 Mochila** (nuevo, junto a 🔬 Revisión): hoja solo de la mochila, 12 vistas de cerca (pecho, hombros, lados, espalda, arriba y abajo) × 7 poses.
- **🎒 Abrir tapa**: abre y cierra la tapa en el laboratorio para revisar la animación fotograma a fotograma.
- **Tapa que salía abierta:** el primer fotograma podía traer el reloj hacia atrás y el muelle de la tapa estallaba (valía 95 en vez de 0..1); en el laboratorio se quedaba abierta para siempre. Era la "oreja" de arriba y la raya garabateada de las fotos. Ahora el tiempo nunca es negativo y el muelle no avanza con tiempo 0.
- **Tapa nueva, pegada a la mochila:**
  - antes era una placa plana y arriba se despegaba ~3,5 de la espalda curva ("orejas" en las esquinas); ahora es una lámina que sigue la curva, con la bisagra en el borde de arriba y a ras ahí (sin escalón);
  - la U cabe dentro también arriba, donde la mochila se estrecha (antes se salía por las esquinas);
  - abierta queda de pie y algo echada hacia atrás (antes solo llegaba a horizontal y de lado parecía un pico de jarra); al cerrarse da un golpecito y la mochila bota.
- **Correas:**
  - rayitas finas sobre la correa en el hombro: los anillos iban de 0,4 a 1,4 de separación y en la curva hacían esquinas; ahora van repartidos por longitud (96 anillos) y la correa hace puente sobre la esquina del hombro en vez de copiarla;
  - el empujón que la saca de la piel se reparte suave y se recalcula la luz y el contorno (antes la cinta se arrugaba);
  - abajo ya no entra de refilón por la esquina redonda (se veía una cuña con dos rayas que acababan en pico): rodea la esquina y acaba en una lengüeta cosida en el costado, con punta redondeada y contorno entero; el tramo del costado va recto, sin quiebro ni estrechamiento.
- **Contorno en general:** el grosor mínimo en pantalla solo empuja las caras del borde de la silueta (una cara de espaldas ya no asoma como rayita sobre la pieza vista de lejos). Afecta a brazos, piernas, zapatillas y correas.
- **Peso de la mochila:** un muelle amortiguado que sigue la aceleración vertical del cuerpo: al andar bota ±0,3 y se asienta, al correr más (con tope suave), al frenar en seco rebota un par de veces; la parte de abajo se mece al botar.
- Pruebas del alien: 7 de 8 como antes (escalar 2.64 de 2.5, ya estaba).

## v138: Taller de modelos (tu "Blender" dentro del juego)

- **Menú → 🧪 Laboratorio** ahora da dos opciones: **🧪 Probar y armar escenarios** (el laboratorio de siempre) y **🛠 Taller de modelos** (`?taller`). En la ventana de partida guardada también hay botón al Taller.
- **Estudio:** el modelo solo, a pantalla completa, sobre un suelo claro con anillos. Arrastrar gira la cámara, rueda o pellizco acerca, Mayús o botón central desplaza. Vistas: frente, lado, atrás, arriba, abajo y 🎯 encuadrar.
- **Piezas:** lista con nombre de cada una (ojos, párpados, raya, antena, mochila, tapa, correas, brazos, piernas y cada capa de las zapatillas). Tocar el modelo con 👆 Elegir también la elige; ⬆ Grupo sube al conjunto (cabeza, mochila, zapatilla…). Las piezas con cambios llevan un punto verde.
- **Pinceles:** inflar, hundir, suavizar, borrar relieve, pintar (con color) y borrar pintura, con tamaño, fuerza, simetría y "solo esta pieza". Un aro naranja enseña el tamaño del pincel.
  - La pincelada se queda en la pieza donde empezó.
  - Las piezas pegadas encima de otra (ojos, raya azul, tapa, U y botón, puntera, costuras, goma de la suela) siguen el relieve de su base, atadas al triángulo de debajo, y el pincel esculpe la base.
  - La pintura va por vértices: en piezas con pocos puntos sale a manchas grandes.
- **Pieza elegida:** color, contorno (sí o no, y grosor), mover, girar y tamaño (todo, ancho, alto, fondo), y ↺ restaurar.
- **Animación:** quieto, andar, correr, sigilo (camina en círculo y la cámara lo sigue), 🎒 abrir tapa y pausa. Los cambios se ven también en movimiento: se aplican después de que el juego coloca el modelo y se quitan al empezar el fotograma siguiente, así no se acumulan.
- **Deshacer y rehacer** (Ctrl+Z), guardado automático, **⬇ Exportar** y **⬆ Importar** en archivo, **🗑 De cero**, y **Usar en el juego** (activado: lo hecho se ve al jugar).
- Teclas: 1–7 herramientas, [ ] tamaño del pincel, F encuadrar, Espacio pausa, Esc soltar la pieza.
- El modelo del alien no cambia: el juego solo gana el menú nuevo y dos enganches por fotograma, que no hacen nada si no hay cambios del Taller.
- Límite conocido: los discos de los ojos tienen poco detalle por dentro; si se infla mucho la piel justo debajo, el centro del ojo puede quedar tapado.
- Si cambia el código del modelo, lo guardado en el Taller no se aplica y avisa (se puede exportar antes).

## v139: Taller: formas nuevas y accesorios por separado

- **➕ Formas:** elige bola, caja, cilindro, cono o cápsula, el tamaño y el color, y toca el modelo. La forma se pega a la pieza que tocas y se mueve con ella: cabeza, mochila, tapa, zapatilla o cuerpo.
  - Tiene contorno y vértices de sobra para esculpirla con inflar, hundir y suavizar, pintarla, cambiarle el color, moverla, girarla y estirarla.
  - Con simetría sale otra igual en el otro lado.
  - Se guarda, se deshace y se exporta como lo demás.
  - En brazos y piernas no sigue la flexión: queda colgada del cuerpo.
- **❌ Borrar formas:** tocar una forma añadida la quita; también hay un botón 🗑 en su panel. Se puede deshacer. Las piezas originales del modelo no se borran.
- **Accesorios** (selector de arriba):
  - **Alien**: completo.
  - **Alien sin accesorios**: sin mochila ni correas, y sin su sombra.
  - **🎒 Mochila (accesorio)**: la mochila sola, con tapa, boca y correas, para trabajarla aparte. Lo que hagas, incluidas las formas, que aquí se pegan a la mochila, queda enganchado: al volver a "Alien" y en el juego la lleva puesta.
- La lista de piezas solo enseña lo de la vista elegida, y aparte "➕ Formas nuevas".
- Teclas 1–9 para las herramientas.

## v140: Correas nuevas desde las marcas del Taller

- Las correas de antes, que volvían al costado de la mochila, ya no están.
- Las nuevas siguen las cuatro marcas que hizo la usuaria en la cara de la mochila que toca la espalda:
  - salen de los dos bultos de arriba;
  - pasan por encima de los hombros;
  - bajan por delante y rodean la axila;
  - vuelven por la espalda hasta los dos bultos de las esquinas de abajo, donde quedan cosidas.
- El modelo sigue teniendo las mismas piezas, así que lo guardado en el Taller se sigue aplicando.

## v142: Cuentas, niveles y espacios compartidos en vivo

- **Cuentas sin correo:** al abrir el juego aparece:
  - **Crear cuenta:** pide un apodo y da un **código de recuperación** (XXXX-XXXX-XXXX).
  - **Ya tengo un código:** sirve para entrar en otro aparato.
  - **Jugar sin cuenta:** todo se queda solo en ese aparato.
- **👤 Mi cuenta** (en el menú):
  - apodo y nivel, y ver o copiar el código;
  - cerrar sesión, con aviso;
  - el **admin** ve "Cuentas y niveles" y cambia el nivel de cada uno.
- **Niveles:**
  - **Jugador:** solo juega.
  - **Equipo:** además Laboratorio y Taller.
  - **Admin:** además gestiona los niveles.
  - Abrir ?lab o ?taller sin ser del equipo te devuelve al inicio.
- **Partida en la nube:** se sube sola cada 20 s y al salir. En otro aparato, al entrar con el código, se recupera la más nueva. "Nueva partida" no se deshace por culpa de la copia vieja de la nube.
- **Taller:**
  - Tu taller se guarda también en tu cuenta.
  - **☁ Equipo → Espacios compartidos:** crear un espacio da un código de invitación, y con ese código se entra.
  - Dentro, lo que cada uno cambia llega a los demás **en vivo**, pieza a pieza: si dos tocan piezas distintas a la vez, se juntan las dos cosas.
  - Arriba se ve quién está dentro.
  - **📌 Guardar versión** y **🕘 Historial:** se guarda una versión cada 5 minutos o a mano, y cualquiera se puede recuperar.
  - **✔ Llevar a mi taller** copia el modelo del espacio a lo tuyo; lo anterior queda guardado aparte.
  - **🏠 Volver a mi taller.**
  - Nada del espacio llega al juego ni a otros hasta que lo llevas a tu taller.
- **Servidor:** Cloudflare Worker "polvo-nube" con Durable Object y SQLite, del plan gratis. El código está en la carpeta polvo-nube, con su propio git local.
- **Probado con dos cuentas a la vez:**
  - crear, entrar con código y recuperar la partida;
  - niveles y panel de admin;
  - espacio en vivo, cambios cruzados y cambios simultáneos sin perder ninguno;
  - llevar a mi taller y volver;
  - bloqueo del Taller a jugadores.
  - Al terminar se borraron todas las cuentas y espacios de prueba.

## v143: Laboratorio solo o compartido, elegido antes de entrar

- **🧪 Laboratorio** pregunta primero **¿Cómo entras al Laboratorio?**:
  - **🏠 Solo:** tu laboratorio, que nadie más ve.
  - **👥 un espacio tuyo:** compartido y en vivo.
  - **Unirte con un código** o **crear un espacio compartido**.
- Después se elige **Probar y armar escenarios** o **Taller de modelos**. Arriba se recuerda en qué modo estás.
- **Escenarios compartidos:**
  - El terreno, las plantas, los objetos y las manadas del espacio son de todos los que están dentro.
  - Lo que cambia uno le aparece al otro en menos de un segundo, con el aviso «✏️ X ha cambiado el escenario».
  - Arriba a la derecha se ve el nombre del espacio, si está en vivo y cuántos hay dentro.
  - **🏠 Mi laboratorio** vuelve a tu diseño de siempre, que no se toca mientras estás en el compartido.
- **Taller compartido:** se abre directamente en el espacio elegido. Al recargar sigues en el mismo espacio. **🏠 Volver a mi taller** te devuelve al tuyo.
- Si el espacio ya no existe o no hay conexión, entras en lo tuyo y te sale un aviso.
- **Servidor:** cada espacio guarda en el mismo documento el modelo del taller y el escenario (`lab`). El escenario se manda entero porque es pequeño, y gana el último cambio.
- **Probado con dos cuentas en dos orígenes:**
  - entrar al escenario compartido y ver a las dos personas dentro;
  - mover una rampa en uno y una planta en el otro, y que aparezca en los dos;
  - recargar y que el escenario siga;
  - el laboratorio personal sigue intacto;
  - el taller del mismo espacio sigue en vivo y conserva el escenario;
  - un espacio inexistente lleva a lo tuyo;
  - el menú cabe en vertical y, desplazándolo, en horizontal.

## v144: Invitar desde dentro, sin cartel en medio, y los admin entran en todo

- **Taller compartido sin cartel en medio:**
  - el estado va en el botón de arriba: «👥 nombre 🟢 número de personas»;
  - al tocarlo se abre el panel con quién está dentro, el **código de invitación**, **📋 Copiar código**, **📤 Mandar invitación** (WhatsApp y demás, o copia el mensaje entero), el historial y **🏠 Volver a mi taller**.
- **Escenarios compartidos:** el aviso de arriba a la derecha tiene **🔗 Invitar** y **🏠** para volver a tu laboratorio.
- **Menú:** al elegir un espacio compartido se ve su código y el botón **🔗 Mandar invitación**.
- **Copiar:** si el navegador no deja usar el portapapeles moderno, se copia por otro camino.
- **Admin:**
  - ven **todos** los espacios compartidos, con 👑 y de quién son, y entran **sin código**;
  - no se hacen miembros, así que no cuentan como personas del espacio, aunque sí salen en «Dentro» mientras están.
  - El servidor deja entrar a un admin en cualquier espacio que exista; a los demás les sigue diciendo que no (403).
- **Probado:**
  - sin cartel en medio;
  - Copiar código da «✔ Código copiado»;
  - un admin de prueba ve el espacio de otro, entra sin código y los dos se ven dentro, en el taller y en escenarios;
  - una cuenta que no es admin no puede entrar en un espacio ajeno (403) y solo ve los suyos.

## v145: Referencias detrás del modelo y notas para Claude

- **🖼 Referencias** (Taller, arriba):
  - un dibujo o una foto para **Frente**, **Lado** y **Detrás**;
  - se ve al mirar desde su lado y se apaga sola al girar; o, si lo eliges, desde cualquier ángulo;
  - va detrás del modelo, pero se dibuja como si estuviera en su centro, así que la escala coincide aunque acerques o alejes la cámara;
  - el suelo no la tapa: se dibuja en una pasada aparte que solo tapa el modelo;
  - ajustes: Ver, Encima del modelo (para comparar la silueta), Espejo, Opacidad, Tamaño, Altura y A un lado;
  - **📐 Encajar con el modelo** mide lo que no es fondo del dibujo y lo pone a la altura del modelo; se hace solo al subir la primera imagen;
  - las imágenes se guardan reducidas (1024 px; 768 px si tienen transparencia) en el aparato y en tu cuenta (`/mio/refs`);
  - en un espacio compartido son del espacio y van en vivo: se manda la imagen una vez y después solo los ajustes.
- **📝 Notas para Claude** (herramienta 📝 y botón Notas):
  - se toca el modelo donde está lo que hay que arreglar y sale una chincheta naranja;
  - se elige el tipo (🔧 Forma, 🎨 Color, 🏃 Movimiento, 💡 Idea), se escribe qué cambiar y se manda con una foto de esa vista, con la referencia incluida;
  - también hay notas generales, sin chincheta;
  - las notas abiertas salen numeradas en rojo sobre el modelo, siguiendo la pieza aunque se mueva;
  - el panel tiene Por hacer y Hechas, y en cada nota: 👁 Ir (vuelve a esa cámara y elige la pieza), 🖼 Foto, ✔ Hecha / ↺ Reabrir y 🗑 (quien la escribió o un admin);
  - Claude las lee con la llave (`/notas` y `/notas/:id/img`), mira la foto, lo arregla y responde (`resp`); la respuesta sale en verde con «🤖 Claude».
  - El servidor guarda la tabla `notas` y CORS acepta DELETE.
- **Barra de arriba:** por debajo de 1180 px de ancho, Exportar, Importar, De cero, Referencias y Notas van solo con icono, para que todo quepa en una línea.
- **Probado:**
  - dibujo de prueba de frente: se mide su silueta, encaja de la antena a los pies y sigue encajando al acercar la cámara;
  - de lado la referencia de frente se oculta, y la de lado encaja de los pies a la antena;
  - nota con chincheta en la cabeza, mandada con foto; Claude la lee, ve la foto con la chincheta y la referencia, contesta y la marca hecha; la respuesta y la foto se ven en el panel;
  - en un espacio compartido la referencia va al espacio (servidor) sin tocar la tuya, y al volver a tu taller vuelven tus referencias;
  - la barra cabe en 800 px y en el móvil en horizontal.
