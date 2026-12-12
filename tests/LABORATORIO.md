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

## Próxima tanda
- Tomar el control de una criatura.
- Enfrentamientos con el alien.
- Repetir la misma prueba con una semilla fija.
