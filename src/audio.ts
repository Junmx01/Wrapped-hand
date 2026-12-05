/**
 * Cara B: la canción que suena en el clímax. El fichero se carga desde Ajustes (no va al repo).
 * Un AnalyserNode da el nivel de graves para que el vinilo y el brillo sigan el ritmo.
 */
export class CaraB {
  private audio = new Audio();
  private ctx: AudioContext | null = null;
  private analizador: AnalyserNode | null = null;
  private datos = new Uint8Array(0);
  private fundido = 0;
  cargada = false;

  usar(blob: Blob) {
    if (this.audio.src) URL.revokeObjectURL(this.audio.src);
    this.audio.src = URL.createObjectURL(blob);
    this.audio.loop = true;
    this.cargada = true;
  }

  private conectar() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    const fuente = this.ctx.createMediaElementSource(this.audio);
    this.analizador = this.ctx.createAnalyser();
    this.analizador.fftSize = 512;
    this.analizador.smoothingTimeConstant = 0.75;
    fuente.connect(this.analizador).connect(this.ctx.destination);
    this.datos = new Uint8Array(this.analizador.frequencyBinCount);
  }

  async tocar() {
    if (!this.cargada) return;
    try {
      this.conectar(); await this.ctx!.resume();
      this.audio.volume = 0; await this.audio.play();
      clearInterval(this.fundido);
      this.fundido = window.setInterval(() => {
        this.audio.volume = Math.min(1, this.audio.volume + 0.05);
        if (this.audio.volume >= 1) clearInterval(this.fundido);
      }, 80);
    } catch (e) { console.warn('[Cara B] no se pudo reproducir', e); }
  }

  parar() {
    clearInterval(this.fundido);
    this.fundido = window.setInterval(() => {
      this.audio.volume = Math.max(0, this.audio.volume - 0.06);
      if (this.audio.volume <= 0) { clearInterval(this.fundido); this.audio.pause(); }
    }, 60);
  }

  alternar() { this.audio.paused ? this.tocar() : this.parar(); }
  get sonando() { return !this.audio.paused; }

  /** Energía de graves 0..1 (0 si no suena). */
  nivel(): number {
    if (!this.analizador || this.audio.paused) return 0;
    this.analizador.getByteFrequencyData(this.datos);
    let s = 0; const n = 10;
    for (let i = 1; i <= n; i++) s += this.datos[i];
    return Math.min(1, s / n / 255);
  }
}
