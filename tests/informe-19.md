# Informe 19: ciervos (v104)

Pestaña tab-12 (reutilizada; tab-9 sin tocar) a 1100×680, `sim(1/60,1)`. Sin errores de consola ni chrome-error.
Muestras: 8 manadas al paso (1500 f), 8 en huida (900 f), 3 + 2 extra para tasas por zancada y trazas fotograma a fotograma.
Capturas: tira de perfil del galope (hembra guía) y del paso de una cría (`__iso`, cámara lateral propia), y vista normal del juego en alerta y en huida.

**Métrica.** Tirón = |segunda diferencia| > 15° por fotograma, contado en eventos por cada 100 zancadas de esa pata y por fase:
- `k0` (k < 0,3), `k1` (0,3–0,7), `k2` (> 0,7);
- `s0` (primer 25 % del apoyo).

Además, «% de zancadas con al menos un tirón» al paso puro (gw₀ > 0,9) para comparar con el informe 18.
*Aviso:* mis contadores pueden no ser idénticos a los del informe 18. Las cifras de causa (trazas) son las fiables.

## Los 5 cambios de v104

| Cambio | ¿Está? | Efecto |
|---|---|---|
| Húmero hasta `1.2+.3·gal` | **Confirmado** (código) | El tope sube a 86°, pero se sigue tocando: en el 7–19 % de los fotogramas de galope (al final del apoyo y en el primer 10 % del vuelo). Ahora además se toca el **suelo −0,05** en el 17–29 % (todo el vuelo medio). |
| `fs` de la mano ≥ 0,75·gal | **Confirmado** | Al galope `fs` tiene media de 0,80 y mínimo de 0,34 (cuando gal ≈ 0,5). El carpo se pliega 108–127° en el vuelo. |
| `cur = sst(.02,.38,k)·(1−sst(.6,.92,k))` | **Confirmado** | Al principio es casi igual que la curva antigua (0,05 / 0,26 / 0,53 en k 0,07 / 0,14 / 0,21). No baja el tirón de despegue (ver F5). |
| Apoyo `k2 = dt·(25+45·sst(0,.15,sp))` | **Confirmado, pero anulado por un fallo** | Ver N8: en el fotograma del aterrizaje `f.sp` vale todavía 0,98. |
| `hz` de crías ×min(1,3, √(2,5/s)) | **Confirmado** | Crías ×1,27. Efecto secundario: el macho queda ×0,97 (inocuo). |
| Margen del hocico +0,5·s | **Confirmado** | Ver F2. |

## N7, N8, N9, F5, F6 y F2

| Punto | Estado | Medida en v104 |
|---|---|---|
| **N7** mano al galope | **Parcial: la forma está resuelta, el movimiento no** | La pezuña va **3,6–3,9·s** sobre el suelo en k 0,3–0,7 (antes 0 a −0,7). El carpo se pliega y el perfil ya parece un galope real. Pero el húmero va de tope a tope: 86° → 46° → 9° → −3° en 3 fotogramas (k 0,11–0,28), se queda clavado en −3° todo el vuelo medio y vuelve a subir de golpe (6 → 31 → 52°, k 0,74–0,85). Son 2 «latigazos» de más de 29°/fotograma por zancada y 0,9–2 inversiones de sentido de `L`/`j2` por zancada. Tirón `L`+`j2` de la mano: ≈9 por zancada (k0 y k2 sobre todo), con máximo de 57–76°. En el vuelo medio la vibración casi ha desaparecido (k1 `L` 48/100 en hembras). |
| **N8** rebote de la cuartilla | **No; peor** | Tirón de `j3`/`j4` en los 4 primeros fotogramas del apoyo al paso: trasera **96–98 %** de las pisadas, mano 16–34 %. **Causa (fallo):** `f.sp = min(1, f.st)` se calcula antes de la rama de vuelo, que al aterrizar pone `st = 0`. En el fotograma del aterrizaje `sp` sigue en 0,98 (se ve en la traza: «s0.98» justo tras «w0.98»). Eso hace dos cosas: `k2` vale `dt·70` (copia instantánea) y `push` recibe `sst(.65,1,.98)·mv ≈ mv` durante un fotograma. Resultado: `j3` trasero −54° → −35° → −37° → −40° (+19° y luego hacia atrás), y al fotograma siguiente la ganancia cae a 0,42. |
| **N9** crías demasiado rápidas | **Parcial** | Velocidad en huida igual que antes: crías 60·s/s (92 u), hembras 39, machos 36. La zancada en proporción al cuerpo baja de ×1,6 a **×1,19** respecto a las hembras. Aun así, el tirón de la cría al galope sigue por encima del de la hembra: `k1 L` 131 frente a 48/100, `k1 j2` 171 frente a 94, `k2 j3` trasero 168 frente a 9. |
| **F5** clic de la caña al despegar | **No** | Zancadas al paso con tirón de `j2`/`j3` en k < 0,3: hembras **49 %**, machos 30 %, crías **89 %** (informe 18: 12 % y 25 %). Solo 38 de 214 tirones coinciden con la bajada instantánea de `fs`. El resto vienen del objetivo: en la cría (k avanza 0,07 por fotograma) el objetivo `ca` sube 5°, 21° y 27° por fotograma, y el seguidor de primer orden (`k2` = 0,33–0,75) traslada ese salto a la velocidad. |
| **F6** mano al trote, final del vuelo | **No** (no se tocó) | Error de más de 1·s con k > 0,7: hembras 31–48 %, machos 32 %, crías 45–71 %. |
| **F2** hocico | **Mejorado; no llega al objetivo** | Pastando, hocico en [0, +0,6·s]: hembras 63 %, machos 80 %, crías 67 % (antes 33–49 %). Enterrado: 11–19 %, con p01 de −0,23 a −0,71·s y mínimo −0,84·s (crías). |

## Fallos nuevos

- **N10 (ALTO): `f.sp` atrasado un fotograma al aterrizar.** Es la causa de N8: da `k2` máximo y un pulso de `push` justo en el contacto. Afecta a las 4 patas, en todas las marchas.
- **N11 (MEDIO-ALTO): el húmero de la mano rebota entre sus dos topes al galope.** La protracción entera ocurre en unos 4 fotogramas de un ciclo de ≈22. Se ve como un «latigazo» del brazo hacia delante en cada zancada de la huida.
- **N12 (BAJO):** al galope, el cuello va muy erguido (silueta de jirafa en la tira de perfil). El ciervo real adelanta más la cabeza en carrera.
- Sin problemas en: `__air` (0 % de fotogramas con las cuatro patas en el aire, 0 % de pares al paso, salto de posición máximo 1,22), la alerta con el amago de pastar y la bandera de la cola en la huida. No hay solapes visibles en la vista normal.

## Valoración (escala AAA)

**7,5/10** (sin cambios).

- **Gana:** el galope estático tiene buena silueta (mano plegada y alta) y el hocico ya casi no se entierra.
- **Pierde:** a velocidad real, el brazo da latigazos, la pezuña rebota al pisar en casi todas las pisadas traseras y las crías siguen muy bruscas.

## Los 5 cambios más importantes que faltan

1. **Arreglar `f.sp` al aterrizar (N8/N10). Es una línea.**
   - En la rama de vuelo, cuando `k >= 1`, poner también `f.sp = 0` (o calcular `f.sp` después de esa rama).
   - Objetivo: tirón de `j3`/`j4` en el primer 25 % del apoyo por debajo de 10 de cada 100 pisadas.
   - Si con eso no basta, bajar `25+45·sst(0,.15,sp)` a `20+50·sst(.05,.3,sp)`.
2. **Seguidor de segundo orden en las articulaciones durante el vuelo (N7/N11/F5/N9).**
   - Con `f.sw` activo, sustituir `J(...,kk)` y `J(...,k2)` por `spr` por articulación.
   - Valores: ω 32 (galope 40), ζ 1,0 en `L`/`j2`; ω 40, ζ 0,9 en `j3`/`j4`.
   - Al aterrizar, copiar el ángulo y poner la velocidad a 0.
   - Así la velocidad angular no puede cambiar de golpe: elimina los clics de despegue y los latigazos sin tocar la forma.
   - Objetivo: tirón por debajo de 10/100 zancadas al paso y por debajo de 50/100 al galope.
3. **Topes blandos del húmero (N11).**
   - Cambiar `Math.max(-.05, Math.min(1.2+.3·gal, t0+be))` por una saturación suave: `lo + (hi−lo)·sst(−.25, 1.25, (x−lo)/(hi−lo))`, con lo = −0,05 y hi = 1,5.
   - Al galope, reducir `reachA` de la mano a `·(.55−.15·gal)` para que el objetivo no exija pasar de −3°.
   - Objetivo: menos del 3 % de fotogramas en un tope y ningún cambio de más de 25° por fotograma en `L`.
4. **Cadencia y despegue de las crías (F5/N9).**
   - Ensanchar la recogida de la mano solo cuando el paso de k por fotograma sea grande: `cur = sst(.0, .45+.1·kid, k)·(1−sst(.6, .92, k))`.
   - Limitar la velocidad de huida de las crías a `min(…, 75)` u.
   - Objetivo: crías con las tasas de tirón de las hembras (menos de ×1,2).
5. **Mano al trote (F6) e hocico (F2).**
   - Trote: subir el `k2` final a `(25 − 6·trote)·gm` solo en `j2`/`L`, o `lead` +0,4·s al trote. Objetivo: error de más de 1·s con k > 0,7 por debajo del 20 %.
   - Hocico: margen de +0,5·s a +0,7·s y ganancia de `mzc` de 3 a 5 pastando. Objetivo: más del 90 % en [0, +0,6·s] y p01 por encima de −0,2·s.
