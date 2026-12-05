/**
 * Gramática de gestos de REBOBINA 2026 (v0.3.0)
 *  - Pulgar arriba mantenido ~0,6 s  → «siguiente» (con anillo de progreso visible)
 *  - Puño y luego mano abierta       → «revelar»
 *  - Mano abierta moviéndose         → posición continua para interactuar
 * Sirve cualquier mano (izquierda o derecha): se sigue la más grande del encuadre
 * y se ignoran las manos demasiado pequeñas (gente al fondo, reflejos).
 * Sin deslizamientos: eran poco fiables con el puño (motions.ts los descarta).
 */
import { toScreen, type GestureFrame, type HandResult, type Region } from './hand-gesture-kit';

export const REGION: Region = { x0: 0.1, x1: 0.9, y0: 0.06, y1: 0.82 };

export interface EstadoMano {
  mano: HandResult | null;
  /** Centro de la palma en pantalla 0..1 (suavizado). */
  pos: { x: number; y: number };
  /** 0 = puño … 1 = mano abierta. */
  apertura: number;
  /** Progreso del pulgar arriba 0..1. */
  pulgar: number;
  /** Tamaño aparente de la mano (más grande = más cerca). */
  tam: number;
  /** +1 palma hacia la cámara … −1 dorso (suavizado): sirve para dar la vuelta al disco. */
  cara: number;
}

export interface OpcionesGestos {
  pulgarMs: number;       // tiempo de pulgar arriba para avanzar
  enfriamientoMs: number; // pausa mínima entre dos avances
  tamMin: number;         // manos más pequeñas se ignoran
  onSiguiente: () => void;
  onRevelar: () => void;
}

export class Gestos {
  estado: EstadoMano = { mano: null, pos: { x: 0.5, y: 0.5 }, apertura: 1, pulgar: 0, tam: 0, cara: 1 };
  /** Registro para pruebas: cuántas veces se disparó cada acción. */
  cuenta = { siguiente: 0, revelar: 0 };
  private pulgarDesde = -1;
  private pulgarArmado = true;
  private ultimoAvance = -Infinity;
  private punoHasta = -Infinity;
  private punoDesde = -1;

  constructor(public o: OpcionesGestos) {}

  /** Elige la mano principal: la más grande que supere el tamaño mínimo. */
  private elegir(f: GestureFrame): HandResult | null {
    let mejor: HandResult | null = null;
    for (const h of f.hands) if (h.features.size >= this.o.tamMin && (!mejor || h.features.size > mejor.features.size)) mejor = h;
    return mejor;
  }

  actualizar(f: GestureFrame) {
    const t = f.t, h = this.elegir(f), e = this.estado;
    e.mano = h;
    if (!h) { this.pulgarDesde = -1; e.pulgar = 0; this.pulgarArmado = true; return; }

    const p = toScreen(h.features.center, REGION);
    const k = e.tam === 0 ? 1 : 0.45; // suavizado extra para el cursor
    e.pos.x += (p.x - e.pos.x) * k; e.pos.y += (p.y - e.pos.y) * k;
    e.apertura = h.features.openness;
    e.tam = h.features.size;
    e.cara += (h.features.facing - e.cara) * 0.3;

    // Pulgar arriba mantenido → siguiente. Hay que soltarlo para volver a armarlo.
    if (h.pose === 'thumbs-up') {
      this.punoHasta = -Infinity; // un puño que acaba en pulgar no es un «revelar»
      if (this.pulgarDesde < 0) this.pulgarDesde = t;
      e.pulgar = this.pulgarArmado ? Math.min(1, (t - this.pulgarDesde) / this.o.pulgarMs) : 0;
      if (this.pulgarArmado && e.pulgar >= 1 && t - this.ultimoAvance > this.o.enfriamientoMs) {
        this.pulgarArmado = false; this.ultimoAvance = t; this.cuenta.siguiente++;
        this.o.onSiguiente();
      }
    } else {
      this.pulgarDesde = -1; e.pulgar = 0; this.pulgarArmado = true;
    }

    // Puño (≥150 ms) y después mano abierta antes de 1,2 s → revelar.
    if (h.pose === 'fist') {
      if (this.punoDesde < 0) this.punoDesde = t;
      if (t - this.punoDesde >= 150) this.punoHasta = t;
    } else {
      this.punoDesde = -1;
      if (h.pose === 'open' && t - this.punoHasta < 1200) {
        this.punoHasta = -Infinity; this.cuenta.revelar++;
        this.o.onRevelar();
      }
    }
  }
}
