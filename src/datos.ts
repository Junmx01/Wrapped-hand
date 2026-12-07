/**
 * Datos de REBOBINA 2026 · v0.3.2
 * Fuentes reales (capturas de Junjie, diciembre 2026):
 *  - Spotify Wrapped 2026 (enero–julio): 12.748 min, rankings de artistas y canciones, edad musical, géneros.
 *  - QQ Music (unos 3 meses): pasaporte musical 137,1 h ≈ 8.226 min, personalidad, horas nocturnas, países.
 * Los rankings son los de Spotify (la plataforma con más meses de uso).
 */
export const DATOS = {
  nombre: 'JUNJIE',
  nombreZh: '俊杰',
  anioDesde: 2026,
  anioHasta: 2027,
  /** Suma de las dos fuentes reales (Spotify + QQ Music). */
  minutosTotales: 12748 + 8226,
  fuentes: [
    { nombre: 'Spotify', periodo: 'ene – jul', minutos: 12748, color: 'lima' },
    { nombre: 'QQ Music', periodo: '3 meses', minutos: 8226, color: 'lila' },
  ],
  /** Spotify: top 26 % de oyentes. */
  percentil: 26,
  /** Ranking de Spotify (la fuente con más meses de uso). */
  artistas: [
    { nombre: 'Aioz', pinyin: '', dato: '844 min · top 0,5 % de fans' },
    { nombre: 'Roxy马瑞欣', pinyin: 'Roxy Ma Ruixin', dato: '' },
    { nombre: '王子明', pinyin: 'Wang Ziming', dato: '' },
    { nombre: 'XMASwu吴骜', pinyin: 'XMASwu (Wu Ao)', dato: 'top 2 %' },
    { nombre: '你的大表哥曲甲', pinyin: 'Qu Jia', dato: 'top 0,8 %' },
  ],
  canciones: [
    // es: traducción libre del título para los compañeros que no leen chino
    { titulo: '0321', artista: 'Roxy马瑞欣', es: 'Escuchada 19 veces' },
    { titulo: '你的世界', artista: '王子明', es: 'Tu mundo' },
    { titulo: '沦陷与心动', artista: '王忻辰, 杨瑜婷', es: 'Rendirse y enamorarse' },
    { titulo: '涙汪汪', artista: 'YangYang, Aioz', es: 'Con lágrimas en los ojos' },
    { titulo: '放你走吧', artista: 'Aioz', es: 'Te dejo ir' },
  ],
  generos: 201,
  generoTop: 'Mandopop',
  canciones_total: 1627,
  artistas_total: 1134,
  personalidad: 'INFP',
  edadMusical: 23,
  edadReal: 20,
  paises: 21,
  hora: '12:58 am',
  fuente: 'Datos: Spotify (ene–jul) + QQ Music',
  web: 'https://junmx01.github.io/Wrapped-hand/',
  /** Insignias de la tarjeta: salen de los datos de arriba. */
  insignias: [
    { titulo: 'Noctámbulo', valor: '12:58 am' },
    { titulo: 'Viajero', valor: '21 países' },
    { titulo: 'Fiel', valor: 'Top 0,5 %' },
  ],
};
