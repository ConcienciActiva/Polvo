// ============================================================
//  FICHA DE VIDA DEL VALLE
//  Lo que los animales no pueden deducir solos del terreno. Todo lo demás (humedad, hierba, caminos,
//  rocas, troncos plantados) lo leen del propio escenario, así que si el valle cambia, ellos se adaptan.
//  Si se hace otro escenario, se le escribe su propia ficha con esta misma forma.
//  Coordenadas en metros del mapa (x 0–160, y 0–110).
// ============================================================
export function ficha(V) {
  const { RIVER, ARROYO, SINK, ANTS, WL } = V._;
  return {
    nombre: 'valle-1',
    /* agua donde patrullan las libélulas: líneas (río, arroyo) y charcas [x, y, radio] */
    agua: { lineas: [RIVER.filter(([x]) => x > 2 && x < 158), ARROYO], charcas: [[SINK.x, SINK.y - 3, 3.4]], nivel: WL },
    /* hormigueros y el camino que siguen sus filas */
    hormigueros: [{ que: 'bibijagua', camino: ANTS }],
    /* sitios húmedos que el mapa de humedad no ve (el fondo de la dolina) [x, y, radio] */
    humedas: [[60, 82, 22]],
    /* troncos donde se posan los chipojos: [radio del tronco, altura mínima, altura máxima] en m (×tamaño de cada árbol) */
    troncos: { real: [.42, 1, 2.6], yag: [.22, 1, 2.4], ceiba: [1.25, 1.2, 3], roto: [.38, .6, 2], quemado: [.3, .3, .9], cand: [.5, 1, 2] },
    /* tamaño de cada zona del ecosistema (m) */
    celda: 8,
  };
}
