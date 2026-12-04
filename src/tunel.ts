/** Túnel de fotos (portada). three.js; los paneles se reciclan al pasar la cámara. */
import * as THREE from 'three';

const PALETA = ['#12081F', '#C6FF3D', '#FF5A4E', '#A98BFF', '#FFF4E0'];
const CONF = { paneles: 14, anillos: 26, radio: 3, separacion: 1.55, altoPanel: 1.45, velBase: 2.2 };

function tarjetaMuestra(i: number): THREE.Texture {
  // Tarjeta generada (sin caras ni datos reales) para maquetar
  const c = document.createElement('canvas'); c.width = 384; c.height = 480;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 384, 480);
  g.addColorStop(0, PALETA[1 + (i % 4)]); g.addColorStop(1, PALETA[1 + ((i + 2) % 4)]);
  x.fillStyle = g; x.fillRect(0, 0, 384, 480);
  x.globalAlpha = .35; x.fillStyle = PALETA[0];
  x.beginPath(); x.arc(80 + (i * 53) % 220, 120 + (i * 97) % 260, 70 + (i % 3) * 30, 0, Math.PI * 2); x.fill();
  x.globalAlpha = 1; x.font = '64px Anton, Impact, sans-serif'; x.fillText(String(i + 1).padStart(2, '0'), 24, 450);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Tunel {
  velocidad = 1;        // multiplicador (lo cambia la mano)
  giro = 0.25;          // rad/s
  private renderer: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(78, 9 / 16, 0.1, 200);
  private grupo = new THREE.Group();
  private anillos: THREE.Group[] = [];
  private texturas: THREE.Texture[] = [];
  private contador = 0;
  private reloj = new THREE.Clock();
  private activo = true;
  private proporcion: number;

  constructor(private lienzo: HTMLCanvasElement, fotos: string[]) {
    this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.escena.background = new THREE.Color(PALETA[0]);
    this.escena.fog = new THREE.Fog(PALETA[0], 8, CONF.anillos * CONF.separacion * 0.9);
    this.escena.add(this.grupo);
    const ancho = (2 * Math.PI * CONF.radio / CONF.paneles) * 0.94;
    this.proporcion = ancho / CONF.altoPanel;
    this.usarFotos(fotos);
    const geo = new THREE.PlaneGeometry(ancho, CONF.altoPanel);
    for (let k = 0; k < CONF.anillos; k++) {
      const a = new THREE.Group();
      a.position.z = -k * CONF.separacion; a.rotation.z = Math.random() * Math.PI * 2;
      for (let i = 0; i < CONF.paneles; i++) {
        const ang = (i / CONF.paneles) * Math.PI * 2;
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.siguiente(), side: THREE.DoubleSide }));
        m.position.set(Math.cos(ang) * CONF.radio, Math.sin(ang) * CONF.radio, 0);
        m.rotation.z = ang + Math.PI / 2; m.rotateX(-Math.PI / 2);
        a.add(m);
      }
      this.grupo.add(a); this.anillos.push(a);
    }
    new ResizeObserver(() => this.redimensionar()).observe(lienzo);
    this.redimensionar();
    this.bucle();
  }

  usarFotos(urls: string[] | File[]) {
    const lista = [...urls] as (string | File)[];
    if (!lista.length) { this.texturas = Array.from({ length: 16 }, (_, i) => tarjetaMuestra(i)); }
    else {
      const carga = new THREE.TextureLoader();
      this.texturas = lista.map((u) => {
        const url = typeof u === 'string' ? u : URL.createObjectURL(u);
        const t = carga.load(url, (tx) => this.cubrir(tx)); t.colorSpace = THREE.SRGBColorSpace; return t;
      });
    }
    for (const a of this.anillos) for (const m of a.children as THREE.Mesh[]) {
      (m.material as THREE.MeshBasicMaterial).map = this.siguiente(); (m.material as THREE.Material).needsUpdate = true;
    }
  }

  pausar(p: boolean) { this.activo = !p; if (!p) this.reloj.getDelta(); }

  private siguiente() { return this.texturas[this.contador++ % this.texturas.length]; }

  private cubrir(t: THREE.Texture) {
    const img = t.image as HTMLImageElement; if (!img?.width) return;
    const p = img.width / img.height;
    if (p > this.proporcion) { t.repeat.set(this.proporcion / p, 1); t.offset.set((1 - t.repeat.x) / 2, 0); }
    else { t.repeat.set(1, p / this.proporcion); t.offset.set(0, (1 - t.repeat.y) / 2); }
    t.needsUpdate = true;
  }

  private redimensionar() {
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight;
    if (w < 2 || h < 2) return;
    this.renderer.setSize(w, h, false);
    this.camara.aspect = w / h; this.camara.updateProjectionMatrix();
  }

  private bucle = () => {
    requestAnimationFrame(this.bucle);
    if (!this.activo || this.lienzo.clientWidth < 2) return;
    const dt = Math.min(this.reloj.getDelta(), 0.05);
    const avance = this.velocidad * CONF.velBase * dt, largo = CONF.anillos * CONF.separacion;
    for (const a of this.anillos) {
      a.position.z += avance;
      if (a.position.z > CONF.separacion) {
        a.position.z -= largo; a.rotation.z = Math.random() * Math.PI * 2;
        for (const m of a.children as THREE.Mesh[]) {
          (m.material as THREE.MeshBasicMaterial).map = this.siguiente(); (m.material as THREE.Material).needsUpdate = true;
        }
      }
    }
    this.grupo.rotation.z += this.giro * dt;
    this.renderer.render(this.escena, this.camara);
  };
}
