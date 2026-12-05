/**
 * Música del clímax (v0.3.1): dos caras del disco.
 *  - Cara B: la canción para la clase (empieza al llegar a «Mi disco»).
 *  - Cara A: opcional, p. ej. tu n.º 1 en chino; suena al dar la vuelta al disco con la mano.
 * Los ficheros se cargan en Ajustes (no van al repo). Un AnalyserNode común da el nivel de graves.
 */
type Cara = 'A' | 'B';

export class Musica {
  private pistas: Record<Cara, HTMLAudioElement> = { A: new Audio(), B: new Audio() };
  private hay: Record<Cara, boolean> = { A: false, B: false };
  private ctx: AudioContext | null = null;
  private analizador: AnalyserNode | null = null;
  private datos = new Uint8Array(0);
  private fundidos: Record<Cara, number> = { A: 0, B: 0 };
  cara: Cara = 'B';

  usar(cara: Cara, blob: Blob) {
    const a = this.pistas[cara];
    if (a.src) URL.revokeObjectURL(a.src);
    a.src = URL.createObjectURL(blob); a.loop = true; this.hay[cara] = true;
  }
  cargada(cara: Cara) { return this.hay[cara]; }

  private conectar() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.analizador = this.ctx.createAnalyser();
    this.analizador.fftSize = 512; this.analizador.smoothingTimeConstant = 0.75;
    this.analizador.connect(this.ctx.destination);
    for (const c of ['A', 'B'] as Cara[]) this.ctx.createMediaElementSource(this.pistas[c]).connect(this.analizador);
    this.datos = new Uint8Array(this.analizador.frequencyBinCount);
  }

  private fundir(c: Cara, hasta: number, pausarAlFinal: boolean) {
    const a = this.pistas[c];
    clearInterval(this.fundidos[c]);
    this.fundidos[c] = window.setInterval(() => {
      a.volume = Math.max(0, Math.min(1, a.volume + (hasta > a.volume ? 0.05 : -0.06)));
      if (Math.abs(a.volume - hasta) < 0.06) { a.volume = hasta; clearInterval(this.fundidos[c]); if (pausarAlFinal) a.pause(); }
    }, 70);
  }

  /** Empieza a sonar la cara indicada (con fundido). */
  async tocar(c: Cara = this.cara) {
    if (!this.hay[c]) return;
    try {
      this.conectar(); await this.ctx!.resume();
      const a = this.pistas[c];
      if (a.paused) { a.volume = 0; await a.play(); }
      this.fundir(c, 1, false);
    } catch (e) { console.warn('[música] no se pudo reproducir', e); }
  }

  /** Cambia de cara: la otra se apaga con fundido y esta sigue donde se quedó. */
  cambiarA(c: Cara) {
    if (c === this.cara) return;
    const otra = this.cara; this.cara = c;
    if (!this.hay[c]) return;  // sin fichero para esa cara: sigue sonando la que había
    if (!this.pistas[otra].paused) this.fundir(otra, 0, true);
    this.tocar(c);
  }

  parar() { for (const c of ['A', 'B'] as Cara[]) if (!this.pistas[c].paused) this.fundir(c, 0, true); }
  alternar() { this.sonando ? this.parar() : this.tocar(); }
  get sonando() { return !this.pistas.A.paused || !this.pistas.B.paused; }

  /** Energía de graves 0..1 (0 si no suena). */
  nivel(): number {
    if (!this.analizador || !this.sonando) return 0;
    this.analizador.getByteFrequencyData(this.datos);
    let s = 0; for (let i = 1; i <= 10; i++) s += this.datos[i];
    return Math.min(1, s / 10 / 255);
  }
}
