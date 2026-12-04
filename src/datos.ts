/**
 * REBOBINA 2026 · Datos
 * Todo lo que se ve en las pantallas sale de aquí. Cambia los valores entre corchetes por los reales.
 * No hace falta tocar nada más del código.
 */
export const DATOS = {
  anioDesde: 2026,
  anioHasta: 2027,

  // Pantalla 2: minutos de música y reparto por meses (ENE..DIC, en minutos)
  minutosTotales: '[XX.XXX]',
  diasSeguidos: '[XX]',
  minutosPorMes: [2100, 1800, 2400, 2700, 2900, 2600, 3900, 3400, 2500, 2800, 3100, 2300],
  mesPico: '[MES]', // si se deja entre corchetes, se calcula solo a partir de minutosPorMes

  // Pantalla 3: artistas (horas escuchadas: se usan para la longitud de las barras)
  artistas: [
    { nombre: '[Artista]', horas: 120 },
    { nombre: '[Artista]', horas: 95 },
    { nombre: '[Artista]', horas: 80 },
    { nombre: '[Artista]', horas: 66 },
    { nombre: '[Artista]', horas: 54 },
  ],
  generoEstrella: '[Género]',

  // Pantalla final (tarjeta resumen): top 5 canciones
  canciones: ['[Canción]', '[Canción]', '[Canción]', '[Canción]', '[Canción]'],

  // Pantalla 6
  personalidad: '[El automatizador]',

  // Fotos del túnel de la portada: rutas dentro de public/fotos (p. ej. 'fotos/01.jpg').
  // Vacío = tarjetas de muestra generadas.
  fotos: [] as string[],
};

/** Cifras de la pantalla 4 y 5. 2026 no es bisiesto: 365 días. Las de la 5 son estimaciones medias. */
export const CUERPO = {
  dias: 365,
  horas: 365 * 24,              // 8.760
  minutos: 365 * 24 * 60,       // 525.600
  latidos: 70 * 525_600,        // ~36.800.000 (70 lpm de media)
  horasSueno: 8 * 365,          // ~2.920 (8 h por noche)
  respiraciones: 16 * 525_600,  // ~8.400.000 (16 por minuto)
};
