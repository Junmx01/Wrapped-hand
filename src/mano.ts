/**
 * «Mano grande»: avatar plano de la mano, movido por los 21 puntos de MediaPipe.
 * Se dibuja ampliado alrededor de la palma para que se lea bien en el proyector.
 * Incluye el anillo de progreso del pulgar arriba (feedback del gesto «siguiente»).
 */
import type { EstadoMano } from './gestos';
import { REGION } from './gestos';

const DEDOS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const PALMA = [0, 1, 5, 9, 13, 17];

export class ManoGrande {
  private x: CanvasRenderingContext2D;
  private alfa = 0;
  escala = 1.25;
  /** Opacidad máxima: más baja en el clímax para no tapar el disco. */
  alfaMax = 0.8;
  visible = true;
  /** Color principal (cambia según la pantalla). */
  color = '#FFF4E0';

  constructor(private c: HTMLCanvasElement) { this.x = c.getContext('2d')!; }

  pintar(e: EstadoMano) {
    const c = this.c, x = this.x, dpr = Math.min(2, devicePixelRatio);
    const W = (c.width = c.clientWidth * dpr), H = (c.height = c.clientHeight * dpr);
    const hay = !!e.mano && this.visible;
    this.alfa += ((hay ? 1 : 0) - this.alfa) * 0.25;
    c.style.opacity = String(this.alfa * this.alfaMax);
    if (this.alfa < 0.02 || !e.mano) return;

    const lm = e.mano.landmarks;
    const sx = (v: number) => ((v - REGION.x0) / (REGION.x1 - REGION.x0)) * W;
    const sy = (v: number) => ((v - REGION.y0) / (REGION.y1 - REGION.y0)) * H;
    // centro de la palma y puntos ampliados a su alrededor
    const cx = PALMA.reduce((a, i) => a + sx(lm[i].x), 0) / PALMA.length;
    const cy = PALMA.reduce((a, i) => a + sy(lm[i].y), 0) / PALMA.length;
    const P = lm.map((p) => ({ x: cx + (sx(p.x) - cx) * this.escala, y: cy + (sy(p.y) - cy) * this.escala }));
    const largo = Math.hypot(P[9].x - P[0].x, P[9].y - P[0].y) || 1;
    const grosor = largo * 0.26;

    x.lineCap = 'round'; x.lineJoin = 'round';
    const cerrada = e.apertura < 0.35;
    const relleno = cerrada ? '#FF5A4E' : this.color;

    // dos pasadas: contorno oscuro y relleno
    for (const [col, extra] of [['#12081F', grosor * 0.35], [relleno, 0]] as const) {
      x.strokeStyle = col; x.fillStyle = col; x.lineWidth = grosor + extra;
      x.shadowColor = extra ? 'rgba(198,255,61,.55)' : 'transparent'; x.shadowBlur = extra ? grosor * 0.9 : 0;
      x.beginPath(); PALMA.forEach((i, k) => (k ? x.lineTo(P[i].x, P[i].y) : x.moveTo(P[i].x, P[i].y))); x.closePath();
      x.fill(); x.stroke();
      for (const d of DEDOS) {
        x.beginPath(); x.moveTo(P[d[0]].x, P[d[0]].y);
        for (const i of d.slice(1)) x.lineTo(P[i].x, P[i].y);
        x.stroke();
      }
    }
    // articulaciones: puntos pequeños para dar textura
    x.shadowBlur = 0; x.fillStyle = 'rgba(18,8,31,.25)';
    for (const d of DEDOS) for (const i of d.slice(1, 3)) { x.beginPath(); x.arc(P[i].x, P[i].y, grosor * 0.12, 0, 7); x.fill(); }

    // anillo del pulgar arriba
    if (e.pulgar > 0) {
      const r = largo * 1.25;
      x.lineWidth = grosor * 0.32; x.strokeStyle = 'rgba(255,244,224,.18)';
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = '#C6FF3D'; x.shadowColor = '#C6FF3D'; x.shadowBlur = grosor;
      x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + e.pulgar * Math.PI * 2); x.stroke();
    }
    x.shadowBlur = 0;
  }

  /** Posición de la palma en píxeles CSS del lienzo (para colocar cosas encima de la mano). */
  palmaCSS(e: EstadoMano) {
    return { x: e.pos.x * this.c.clientWidth, y: e.pos.y * this.c.clientHeight };
  }
}
