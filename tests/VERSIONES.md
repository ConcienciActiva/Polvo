# Registro de versiones

Cada versión tiene su etiqueta git (vNNN). Para volver atrás, pide "vuelve a la vNNN" o, a mano: `git checkout vNNN -- index.html lab.js sw.js` y súbelo como versión nueva.

| Versión | Commit | Cambios |
|---|---|---|
| v135 | 2295d2d | v135: manos sin bultitos, correas que acompañan a la mochila, zapatillas con contorno limpio |
| v134 | dca5afe | Registro de versiones |
| v134 | 0b608f8 | v134: correas con curva suave y suela unida a puntera y talón, contorno de la suela sin meterse en el suelo |
| v133 | 8dfb2fc | Registro de versiones |
| v133 | 774fe18 | v133: hoja de controles del laboratorio con pestañas PC, táctil y botones |
| v132 | fc60cf1 | Registro de versiones |
| v132 | 448bf7c | v132: laboratorio revisado: mover al alien en las dos cámaras, cámara del juego que no se queda fija, datos ocultables, opciones, aviso al controlar ciervo, diseño para móvil |
| v131 | 0153ba2 | Registro de versiones |
| v131 | a2fb1cd | v131: laboratorio con interfaz de editor, cámara espectador, autoguardado y deshacer |
| v130 | 53cce94 | Registro de versiones |
| v130 | 057d12d | Laboratorio libre: terreno editable (rampas, muros, escalones, baches que se ponen, arrastran, estiran y giran), todas las plantas del juego y los objetos del mundo, guardar/cargar diseño |
| v129 | 4e3e8dc | Registro de versiones |
| v129 | 2e2edc1 | Alien: piel sin ondas (interpolación cúbica monótona del perfil), cuello más largo (+3,2), correas con orientación suavizada y más redondas, puntera más baja y corta que apoya dentro de una suela plana |
| v128 | ea34cbf | Registro de versiones |
| v128 | b888566 | Ciervos: indicador de sospecha sobre la guía (un ? que crece con la sospecha y se vuelve ! al alertarse) |
| v127 | 6ccf88d | Registro de versiones |
| v127 | b5275f0 | Sigilo (informe alien 3): sospecha que crece con la distancia percibida y la visión de la guía, huida posible aunque el alien esté muy cerca, alerta sin parpadeos, calibración (sigilo ~100 de alerta), hierba alta del mundo real esconde, tecla Z o Ctrl (Q giraba la cámara), joystick suave = sigilo, pasos de sigilo largos |
| v126 | 23e35e0 | Registro de versiones |
| v126 | 6d420f4 | Alien: al borde de una caída alta se echa atrás y abre los brazos un momento (duda) |
| v125 | b37ff5a | Registro de versiones |
| v125 | 9354bde | Laboratorio: zona de hierba alta con la hierba del mundo |
| v124 | 51980cc | Registro de versiones |
| v124 | 394899b | Alien (informe alien 2): el cuerpo no atraviesa muros, trepa de frente aunque llegue en diagonal, se para al borde de caídas altas andando, pose de caída, cámara a la altura real del cuerpo, transiciones de escalada más suaves |
| v123 | ffd619e | Registro de versiones |
| v123 | 0f758a1 | Alien: pruebas automáticas en el laboratorio (pie, pose y cuerpo en andar, correr, frenar, girar, sigilo, rampa, bajada en diagonal y escalar) |
| v122 | 1d98479 | Registro de versiones |
| v122 | 78a2249 | Alien: mira a los ciervos (más si se mueven), aplastar y estirar al aterrizar, frenar y encaramarse, respiración más visible y cambio de peso en reposo antes y más marcado |
| v121 | 67da720 | Registro de versiones |
| v121 | 88a10fd | Alien: sigilo (Q o botón 🤫): agachado, manos al pecho, pasos lentos y altos |
| v120 | a820279 | Alien: escalar (escalón alto, encaramarse a bordes, trepar muros mano sobre mano, caída con gravedad y aterrizaje), pies fijos al suelo mientras apoyan |
| v119 | 6b1012a | Registro de versiones (tests/VERSIONES.md) y etiquetas git por versión para poder volver atrás |
| v119 | 2bab42f | Alien, tanda 1 (informe alien 1): freno con peso (deceleración gradual ~0,4 s y el cuerpo se echa atrás), altura del cuerpo suavizada en escalones y bordes (máx. 1,2 por fotograma), pie que se inclina hasta 0,55 rad y sube hasta 5 en pendientes fuertes, cadera limitada para que la rodilla no se invierta en bajadas |
| v118 | 8154361 | Laboratorio, tanda 5: tomar el control de un ciervo (teclado WASD/flechas relativo a la cámara, Mayús para huir, joystick y botón Correr en pantalla) |
| v117 | ba22db0 | Laboratorio, tanda 4: ajustes en vivo de los ciervos (distancias de alerta y huida, velocidades, giro, cadencia, altura de pata, rapidez de articulaciones y suavidad del aterrizaje) con restablecer, copiar valores y pasar pruebas |
| v116 | 8913ac8 | Ciervos: aterrizaje sin tirones (cierre suave al final del vuelo y límite de aceleración al empezar el apoyo) |
| v115 | 93d480b | Laboratorio, tanda 3: pruebas automáticas por escena con aprobado/suspenso (tirón, deslizamiento, error de apoyo, choques con obstáculos y salidas de la caja) e informe copiable |
| v114 | 6a17443 | Laboratorio, tanda 2: aislado de la historia (sin cuervo, pensamientos, objetos, reparación ni diálogos, interfaz de historia oculta) y cámara libre de depuración (arrastrar para moverse, ángulo isométrico/bajo/cenital, ir a centro/rampas/escalones/baches, atajo L) |
| v113 | eb8b713 | Laboratorio, tanda 1: valla con esquinas marcadas y nadie puede salir de la caja, menú por pestañas (Crear, Probar, Ver, Medir, Escenas) con barra de tiempo fija y ayuda, escenas repetibles (llano, rampas, bosque, troncos, estampida, vacía) y atajos de teclado |
| v112 | 741ea94 | Menú en móvil horizontal compacto y desplazable si no cabe |
| v111 | 1a7fb41 | Menú en móvil: ocupa toda la pantalla en vertical (choque de nombres de clase que lo encogía y dejaba ver el juego detrás), sin aviso de girar mientras está el menú |
| v110 | af5244f | Arranque como juego profesional: logo con la cabeza del alien (flota y parpadea), barra de carga con porcentaje, mensajes y el alien corriendo encima |
| v109 | 85a47b8 | Pantalla de título con intro y barra de carga, y menú principal: Continuar, Nueva partida, Laboratorio y Ajustes (sonido y música) |
| v108 | 2ab0372 | Laboratorio (?lab o desde el menú): mapa de pruebas con rampas 10/20/30°, escalones y baches |
| v107 | 10748d1 | Ciervos: la pata cierra sobre su objetivo al final del vuelo (aterriza en su sitio), anticipación reiniciada en cada despegue, hombro con tope más blando, recogida de la mano más amplia al empezar, hocico pegado a la hierba al pastar |
| v106 | 1e0291c | Ciervos que viven en el mundo: tres manadas fijas con territorio propio (querencia de descanso y comederos unidos por trochas que rodean los obstáculos y cruzan la senda) |
| v105 | cb85474 | Ciervos: articulaciones con masa e inercia en el vuelo (muelle implícito con anticipación de velocidad: sin latigazos ni temblores), apoyo sin pulso al aterrizar, topes blandos del hombro, mano menos lanzada al galope, crías con recogida más amplia y huida limitada, hocico con más margen |
| v104 | 9c89957 | Ciervos: mano al galope con más recorrido de hombro y carpo plegado, curva de recogida suave al despegar y al aterrizar, cuartilla sin rebote al apoyar, crías con zancada proporcionada a su tamaño, hocico con más margen sobre la hierba |
| v103 | c86e577 | Ciervos: despegue sin escalón (rampa continua), suavizado en vuelo según la marcha (trote y galope siguen mejor la pezuña), hocico que se ajusta a la pendiente al pastar, trasera menos recogida al galope |
| v102 | ca77157 | Ciervos: la mano recorta la recogida al instante y vuela más baja si no llega, despegue suave (sin golpe de caña), caña más suave al final del vuelo al trote, hocico siempre sobre la hierba, codo nunca por delante del hombro, húmero del pisotón limitado |
| v101 | f5265aa | Ciervos: la recogida de la mano se recorta si el codo no puede quedar detrás (sin pataleo al final del vuelo), hocico sobre la hierba al pastar, pecho que baja al pastar y cede visible con cada apoyo, guía al galope franco al huir, seguidoras solo aceleran de más en la huida, balanceo más amortiguado |
| v100 | dbc4f5e | Ciervos: paso lateral real, codo siempre detrás del hombro y recogida que termina antes de apoyar (sin latigazo), marchas según velocidad relativa al tamaño (las crías ya no trotan sin parar) con margen, manada más unida al huir, pecho que cede con cada apoyo, columna que ondula al paso, cabeza que anticipa el giro, alerta con cabeceo de engaño y pisotón |
| v99 | 0fea1c7 | Ciervos: escápula que rota y se desliza, proporciones de la mano según estudio, frecuencia real por marcha (1,05/2/2,45 Hz), menudillo que cede al apoyar, progreso de apoyo por pata (sin chasquidos), como mucho dos patas en el aire al paso, empujes de obstáculos y separación graduales (sin saltos), hocico al suelo al pastar, orejas con muelle, más inclinación en curvas |
| v98 | 5a7a73a | Ciervos: esqueleto nuevo (columna en dos piezas, patas de tres huesos con cuartilla y pezuña, masas musculares), pezuñas clavadas al suelo sin patinar con pasos de recolocación, cinemática inversa de tres huesos, músculos con muelles de inercia, cabeza estabilizada, columna que se flexiona al galope y se curva al girar, respiración que se acelera tras correr |
| v97 | 44bf2df | Losas de edificios caídos sólidas (el repaso de colisión ya no deja huecos), ninguna pieza tapa los puntos de mirar, ciervos que no dan media vuelta dentro de la fila, animación con paso de tiempo limitado |
| v96 | ded6131 | Postes y farolas sólidos donde salen del suelo, cabeza de los ciervos sólida y fila más larga, taludes cubiertos del todo, repaso de colisión de todo lo sólido, piezas colocadas cerca de su sitio, galope sin tirones, alerta más larga, música con reintentos limitados |
| v95 | 0390800 | Taludes sólidos, ciervos que no se atraviesan (cuerpo de tres círculos), pasto real, casa y postes más sepultados, sin cables ni chimenea, huellas en vez de rodadas, colisiones de cuernas y huesos |
| v94 | 94d50f4 | 15.000 años después: restos humanos sepultados en montículos, huesos de animales, taludes de tierra sobre casa y muros |
| v93 | b9e4f5e | Ciervos: sin atascos, orejas y corvejón bien |
| v92 | 8334ce2 | Carretera apocalíptica (asfalto roto, coches, quitamiedos, señales, conos), ciervos que cruzan y huyen, tres especies de hierba nuevas y viento más suave |
| v91 | 662fdcd | Ronda QA 8: agachado en cuesta la rodilla se doblaba al revés (salto de 26): la cadera sube lo que sobra del pie de arriba y el tobillo nunca queda por encima de la cadera |
| v90 | 1ec5ab9 | Tanda 4: la punta, los lados y el talón de la suela no entran en el suelo al despegar o en terreno irregular (de 25-40 % de fotogramas a 0-3 %) |
| v89 | 4c3cb4d | Ronda QA 7: la inclinación al correr era NaN en partidas cargadas (y con menos ganancia ya no se queda en el tope) |
| v88 | 1999bfc | Sentado, al reírse sube las manos delante del pecho como de pie (antes los brazos se quedaban en el regazo) |
| v87 | 2eb90af | Tanda 2 (sombra y rendimiento): en cuesta la suela se inclina con el terreno (antes un pie se hundía 0,8 y el otro flotaba 1,2) |
| v86 | 775f546 | Tanda 1 (dibujo y simetría): línea fina en la base del cuerpo entre las piernas |
| v85 | ad77193 | Cámara cercana: sigue al personaje sin retraso y apunta a la mitad del cuerpo, así queda centrado al moverse. Zapatillas: sin cordones ni ojales, talón liso sin pestaña ni etiqueta, puntera más baja y discreta |
| v84 | 95ae897 | Coherencia de animación (informe del probador): los gestos se desvanecen en ~0,2 s al interrumpirlos (antes la mano saltaba 42-54 u en un fotograma) |
| v83 | 1b79894 | Rascarse: la mano se apoya en el lado de la cabeza (antes flotaba a 2 u con el brazo casi recto), el codo se dobla, el hombro se encoge y la cabeza se inclina hacia la mano. Los brazos ya nunca se alargan: tras cada pose se recoloca el codo con las longitudes reales. Estirarse: objetivo al alcance y la cabeza mira al frente para que el brazo no la roce. Test de contacto mano-piel en tests/mano.js |
| v82 | 5f85d6d | Correas como al principio: lazo corto que sale de la mochila, pasa por encima del hombro, baja por el pecho, rodea el brazo por la axila y vuelve a la mochila |
| v81 | ae0d89f | Correas como el dibujo: asas anchas y planas que salen de la mochila, pasan por encima del hombro entre el cuello y el brazo y bajan por el pecho hasta media altura. La cinta se orienta con la normal real del cuerpo (antes quedaba de canto) y se separa del brazo |
| v80 | bc1f219 | Zapatillas detalladas: malla mucho más densa, lengüeta negra acolchada que asoma, ojales metálicos, cordones cruzados con lazo, ribetes del ojalillo, costuras laterales y del talón, puntera con raya, suela de dos capas y etiqueta en el talón. Banco: muestreo más ligero de la distancia entre zapatillas |
| v79 | aac3339 | Según el probador: correas en arco vertical sobre el hombro que bajan por el pecho |
| v78 | 616e280 | Proporciones como los dibujos: hombros más bajos y brazos más largos (la mano llega a medio muslo), IK con las nuevas longitudes |
| v77 | 228069e | Zapatillas como el dibujo: lona azul, lengüeta negra arriba, puntera blanca grande, suela blanca y pestaña azul en el talón. Correas sin picos en el contorno (la cinta ya no se retuerce y pasa por debajo del brazo). Sin barbilla ni pulgares |
| v76 | bc94360 | Párpados de verdad: el ojo ya no se aplasta al parpadear o entornar (se despegaba de la cabeza y el borde se rompía) |
| v75 | 7c49c69 | Contorno más fino al alejar la cámara (mínimo en pantalla reducido a la mitad) |
| v74 | 2bc1824 | Personaje fiel a los dibujos de referencia: colores claros y planos (verde, rojo coral, naranja), contorno casi negro que ya no se pierde con la niebla y con grosor mínimo en pantalla |
| v73 | 80f0a52 | Cámara: giro continuo manteniendo Q/E o manteniendo el dedo y arrastrando a un lado |
| v72 | 256e99a | Mochila: balanceo hacia atrás al arrancar (antes iba hacia el cuerpo), impulso proporcional a la velocidad, vaivén con cada paso |
| v71 | b099ff7 | Animación más viva: mochila con inercia (arranca, frena, gira, pasos), la cabeza acompaña cada paso |
| v70 | c1c5021 | Gestos sin parpadeos: el empuje anti-choque se suaviza en el tiempo |
| v69 | dc74d5f | Hierba y flores: viento con ruido que avanza en la dirección del viento (manchas que ruedan por el prado) en vez de ondas senoidales |
| v68 | 3b72b5b | Gestos: el choque brazo-cabeza sigue el giro de la cabeza, evita los ojos y la barbilla (también con el grosor del brazo) |
| v67 | 923e540 | Alien: ladea la cabeza hacia la mano al rascarse y la apoya en la mano al pensar (el cuello se dobla suave) |
| v66 | 707a414 | Alien: al sentarse una espinilla descansa sobre la otra (sin atravesarse) |
| v65 | 179ad15 | Hierba: matas en abanico con hojas anchas que se afinan |
| v64 | 73ed3dd | Fuera el botón de música y la música generada: solo suenan el ambiente y la canción «Polvo» (al llegar a la nave y luego al azar cada 4-10 min) |
| v63 | 8d78fab | Canción «Polvo»: empieza la primera vez que el alien llega a la nave y vuelve sola cada 4-10 min |
| v62 | 81f81dc | Objetivo: reparar la nave con 10 tornillos. Junto a la nave aparece 🔧 Reparar |
| v61 | 2e8053a | Guardado otra vez activo (incluye el cuaderno): al abrir, pantalla con Continuar o Nueva partida (con tiempo, % explorado y cosas en la mochila) |
| v60 | 2340226 | Cuaderno de campo 📓: apunta los lugares vistos y visitados, cada detalle tocado con la frase que dijo, y los objetos encontrados |
| v59 | ec5e189 | Rutas inteligentes: busca el camino más corto rodeando casas, rocas y postes (A* + suavizado), corre sin frenar en las esquinas y recalcula si se atasca |
| v58 | 2217412 | Joystick invisible otra vez |
| v57 | e8f1c84 | Dos modos de control a elegir (se recuerda): Tocar y ir (toca el suelo y va, lejos corre |
| v56 | 8ea0cda | Guardado desactivado de momento (borra la partida vieja, cada apertura empieza de cero) |
|  | cf9f42b | Recoger con telequinesis: la antena brilla y lanza chispas, el objeto flota |
|  | 726dfca | Botón de acción y mochila: 54 objetos para recoger (piedritas, semillas, tornillos, plumas) con destello, botón Recoger (o tecla E/espacio), animación, panel de mochila (botón o tecla I) y guardado de lo recogido |
|  | f6250c8 | Partida guardada: se guarda sola cada 30 s y al salir |
|  | a4b4ac9 | Pupilas en forma de rectángulo horizontal con esquinas redondeadas, siempre dibujadas por encima del ojo |
|  | 27d194e | Contorno negro completo también en la parte baja del torso, con grosor constante en pantalla (línea fina, sin manchas entre los muslos) |
|  | 6a02315 | Sin manchas negras bajo el cuerpo: el contorno de la parte baja y del arranque de los muslos queda oculto por dentro, y el cuerpo se ve por ambas caras |
|  | b2d9435 | Trasero: sin manchas al agacharse (agachado más natural, el pie ya no sube tras el culete), sin estirón al pararse (sigue solo el vaivén del muslo) y parte baja con luz uniforme |
|  | 5306ef7 | Alien con luz suave (degradado continuo, sombra más clara) y parte baja de la espalda recogida, sin bulto ni bandas marcadas |
|  | 8111296 | Trasero y pelvis pulidos: curva baja más suave, sombreado sin franja oscura, contorno fino abajo y sin aro en los muslos, sin autosombras |
|  | 798311b | Trasero liso sin forma de glúteo |
|  | 581f335 | Glúteos más suaves, piernas algo más largas con rodilla y alcance de pie más naturales |
|  | 0dacd77 | Unión piernas-trasero sin estirones: cada nalga gira suave con su muslo alrededor de la cadera en vez de arrastrarse |
|  | e60c4de | Bocadillo blanco con piquito y fuente Chocolate Classical Sans incluida |
|  | d2c7387 | Culete redondeado: el cuerpo se cierra en cúpula bajo las caderas en vez de colgar como un faldón |
|  | 0753f07 | Sonido generado en el juego: viento con las ráfagas, pájaros, pasos según el suelo, voz del alien, gestos, ronquidos, cuervo y música suave |
|  | 3577267 | Saltito al subir corriendo a una piedra, equilibrio con los brazos encima, flores de trébol y cartel en alto para pasar agachado |
|  | 04329f0 | Piedras planas a las que se sube, helechos junto a árboles y muros, tréboles en la orilla del camino |
|  | d55df09 | Flores que se cierran cuando el alien pasa muy cerca |
|  | b20464a | Esconderse en la hierba alta: se agacha, la hierba se cierra sobre él y asoma la antena |
|  | 0da33bb | Espigas: 1100 tallos altos con semilla dorada, sobre todo en la hierba alta |
|  | eb618cf | Agotado y con algo sólido cerca: va, se gira de espaldas y se apoya a recuperar el aliento |
|  | 6447904 | Semillas de diente de león: las flores blancas sueltan pelusas al pasar corriendo o con las ráfagas |
|  | 3017392 | A ratos, andando por la hierba, deja caer una mano abierta y roza las puntas |
|  | 09021c5 | Hierba en 52 trozos con recorte por cámara (solo se dibuja lo visible) y calidad automática que la aclara si el móvil va lento |
|  | 5f031f4 | Rodeo: de frente a propósito frena con las manos |
|  | c75c4c4 | Objetos pequeños: los rodea sin frenar por el lado corto, apoyando la mano del lado del objeto y manteniendo el ritmo |
|  | 1f47249 | Hierba: más densa (21000 matas) con zonas de hierba alta |
|  | b880d7c | Se queda dormido tras cabecear: respiración honda, antena caída, Zzz |
|  | 7740f8c | Hierba: flores que se mecen y se apartan al pasar |
|  | b24c30c | Obstáculos: sensor delante |
|  | 4801451 | Toques: si el dedo roza al alien pero hay un objeto detrás, gana el objeto |
|  | 4601570 | Hierba: base del color del suelo, manchas secas y frescas, brillo en las olas de viento, puntas a contraluz, rastro aplastado que se recupera y briznas al correr |
|  | 97066c0 | Escudo anticosquillas: al tercer toque la antena suelta un destello y una onda de luz lo cubre |
|  | 51202c8 | Tocar al alien le hace cosquillas: se ríe, se retuerce y cierra los ojos |
|  | 893906d | Se agacha a mirar y oler flores cercanas |
|  | a143030 | Mira atrás al pararse tras correr, tropezón ocasional corriendo, hipo tras correr mucho |
|  | 984aa83 | Gestos nuevos: estornudo, mirarse la mano abriendo y cerrando, despedir a la mariposa con la mano |
|  | 2cbb586 | Reacciones: se sujeta la antena y entorna los ojos con las ráfagas, se sacude el polvo al levantarse, mira al cielo de vez en cuando |
|  | 69785c4 | Manos que se cierran en puño al correr y se abren con el susto o al tocar |
|  | e70adb1 | Ojos expresivos: pupilas que se dilatan con interés y se encogen con el susto, ojos que se abren de sorpresa, microsaltos al fijar la vista |
|  | e0625ca | Respiración visible (más rápida y honda tras correr) y cambios de peso de un pie a otro al estar de pie |
|  | 2525ed6 | Pulido: pies que se adaptan a las cuestas, cabeza y torso sin tirones, pasitos al girar en el sitio, no gira sentado |
|  | 65cec11 | Mariposas: vuelo tranquilo con planeos |
|  | 9cabbd2 | Polvo solo al pisar tierra, no en la hierba |
|  | e627b88 | Sentarse con piernas cruzadas: agacharse, cruzar y levantarse por fases |
|  | 2ef83b7 | Alien: rascarse, estirarse, sentarse al estar quieto |
|  | 8a67775 | Vida: cuervo en el coche que huye y vuelve, mariposas que se posan en la antena, sobresalto y mirada que sigue |
|  | 6b30c0d | Cada objeto tiene varias partes con sus propios pensamientos |
|  | bc29e3e | Ojos vivos (párpado, pupilas, sin falsos parpadeos al correr), curiosidad al pasar e interacción en el sitio |
|  | 0104140 | La antena apunta al lugar importante cercano |
|  | d9186e1 | Deslizar en la derecha cambia de vista |
|  | 50e1a9e | Pantalla dividida (izquierda mueve, derecha gira la vista), giros con inercia, brazos con muelle y balanceo |
|  | 56288c2 | Joystick invisible al arrastrar, cautela junto a lugares importantes, sin zoom del navegador |
|  | 5a37000 | Carrera nueva: pisadas apoyadas, zancadas largas con vuelo, caminar o correr según la distancia |
|  | 2dd4761 | Polvo de otro cielo: primera versión de la app web |
