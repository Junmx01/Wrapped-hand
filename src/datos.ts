/**
 * Datos de REBOBINA 2026 · v0.3.0
 * Fuente: QQ Music (capturas de Junjie, diciembre 2026). Las cifras anuales son estimaciones
 * a partir de una muestra de ~6 días (2 h 17 min) y del pasaporte musical (137,1 h).
 * Los meses son un reparto ilustrativo del total, no un registro mes a mes.
 */
export const DATOS = {
  nombre: 'JUNJIE',
  nombreZh: '俊杰',
  anioDesde: 2026,
  anioHasta: 2027,
  minutosTotales: 9400,
  /** Reparto ilustrativo: suma exactamente minutosTotales. */
  minutosPorMes: [610, 520, 690, 780, 830, 750, 1120, 980, 720, 810, 890, 700],
  artistas: [
    { nombre: '苏星婕', veces: 61 },
    { nombre: '徐靖雯', veces: 55 },
    { nombre: '王忻辰', veces: 49 },
    { nombre: '蓝心羽', veces: 42 },
    { nombre: 'Joysaaaa', veces: 42 },
  ],
  canciones: [
    { titulo: '等一场大雨', artista: '苏星婕' },
    { titulo: '遗落的行李', artista: '徐靖雯' },
    { titulo: '云层记忆', artista: '王忻辰' },
    { titulo: '阿拉斯加海湾', artista: '蓝心羽' },
    { titulo: '偷听对白', artista: 'Joysaaaa' },
  ],
  personalidad: 'INFP',
  edadMusical: 21.8,
  edadReal: 20,
  paises: 21,
  hora: '12:58 am',
  fuente: 'Datos: QQ Music · estimación anual',
  web: 'https://junmx01.github.io/Wrapped-hand/',
  /** Insignias de la tarjeta: salen de los datos de arriba. */
  insignias: [
    { titulo: 'Noctámbulo', valor: '12:58 am' },
    { titulo: 'Viajero', valor: '21 países' },
    { titulo: 'Fiel', valor: '61 veces' },
  ],
};
