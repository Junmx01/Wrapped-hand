/**
 * Mano en pantalla, movida por los 21 puntos de MediaPipe (v0.3.1).
 * Estilos: «contorno» (por defecto, solo líneas: no tapa el contenido), «rellena» (la mano grande de v0.3.0) u «oculta».
 * Rendimiento: el lienzo solo se redimensiona si cambia de tamaño, a resolución CSS (sin devicePixelRatio)
 * y sin shadowBlur (era lo que hacía caer los FPS al aparecer la mano).
 */
import type { EstadoMano } from './gestos';
import { REGION } from './gestos';

const DEDOS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const PALMA = [0, 1, 5, 9, 13, 17];
export type EstiloMano = 'contorno' | 'rellena' | 'oculta';

export class ManoGrande {
  private x: CanvasRenderingContext2D;
  private alfa = 0;
  private opacidadCSS = -1;
  escala = 1;
  alfaMax = 0.85;
  estilo: EstiloMano = 'contorno';
  visible = true;

  constructor(private c: HTMLCanvasElement) { this.x = c.getContext('2d')!; }

  pintar(e: EstadoMano) {
    const c = this.c, x = this.x;
    const W = c.clientWidth, H = c.clientHeight;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } else x.clearRect(0, 0, W, H);
    const hay = !!e.mano && this.visible && this.estilo !== 'oculta';
    this.alfa += ((hay ? 1 : 0) - this.alfa) * 0.25;
    const op = Math.round(this.alfa * this.alfaMax * 100) / 100;
    if (op !== this.opacidadCSS) { c.style.opacity = String(op); this.opacidadCSS = op; }
    if (this.alfa < 0.02 || !e.mano) return;

    const lm = e.mano.landmarks;
    const sx = (v: number) => ((v - REGION.x0) / (REGION.x1 - REGION.x0)) * W;
    const sy = (v: number) => ((v - REGION.y0) / (REGION.y1 - REGION.y0)) * H;
    const cx = PALMA.reduce((a, i) => a + sx(lm[i].x), 0) / PALMA.length;
    const cy = PALMA.reduce((a, i) => a + sy(lm[i].y), 0) / PALMA.length;
    const P = lm.map((p) => ({ x: cx + (sx(p.x) - cx) * this.escala, y: cy + (sy(p.y) - cy) * this.escala }));
    const largo = Math.hypot(P[9].x - P[0].x, P[9].y - P[0].y) || 1;
    const cerrada = e.apertura < 0.35;
    x.lineCap = 'round'; x.lineJoin = 'round';

    const trazo = () => {
      x.beginPath(); PALMA.forEach((i, k) => (k ? x.lineTo(P[i].x, P[i].y) : x.moveTo(P[i].x, P[i].y))); x.closePath();
      for (const d of DEDOS) { x.moveTo(P[d[0]].x, P[d[0]].y); for (const i of d.slice(1)) x.lineTo(P[i].x, P[i].y); }
    };

    if (this.estilo === 'rellena') {
      const g = largo * 0.26;
      x.strokeStyle = '#12081F'; x.lineWidth = g * 1.35; trazo(); x.stroke();
      x.strokeStyle = cerrada ? '#FF5A4E' : '#FFF4E0'; x.lineWidth = g; trazo(); x.stroke();
    } else {
      // contorno: halo ancho y suave + línea fina; las yemas como puntos
      const g = Math.max(2, largo * 0.05);
      x.strokeStyle = 'rgba(198,255,61,.22)'; x.lineWidth = g * 4; trazo(); x.stroke();
      x.strokeStyle = cerrada ? '#FF5A4E' : '#C6FF3D'; x.lineWidth = g; trazo(); x.stroke();
      x.fillStyle = '#FFF4E0';
      for (const d of DEDOS) { const p = P[d[3]]; x.beginPath(); x.arc(p.x, p.y, g * 1.4, 0, 7); x.fill(); }
    }

    // anillo del pulgar arriba
    if (e.pulgar > 0) {
      const r = largo * 1.15, g = Math.max(4, largo * 0.09);
      x.lineWidth = g; x.strokeStyle = 'rgba(255,244,224,.2)';
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = '#C6FF3D';
      x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + e.pulgar * Math.PI * 2); x.stroke();
    }
  }
}
