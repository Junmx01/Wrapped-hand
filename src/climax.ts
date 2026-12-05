/**
 * Clímax 3D (three.js): carátulas que se abren en abanico, vinilo que gira detrás de la carátula
 * activa y toma su color, y al final el disco de Junjie flotando sobre la mano con la Cara B.
 *
 * Pasos:  0 pila (carátulas juntas) · 1 abanico (la mano elige canción) · 2 tu disco (flota en la mano)
 *         3 salida (el disco se acerca y destella antes de la tarjeta)
 * Las imágenes vienen de Ajustes (IndexedDB). Sin imágenes se generan carátulas tipográficas.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { EstadoMano } from './gestos';

export interface Cancion { titulo: string; artista: string; es?: string }

const PALETA = ['#F2994A', '#4C6FFF', '#C6FF3D', '#FF5A4E', '#A98BFF'];
const FUENTE_ZH = "'Microsoft YaHei','PingFang SC','Noto Sans SC','Noto Sans CJK SC',sans-serif";
/** Zona de la portada usada como etiqueta del disco (auriculares y mano, sin la cara). */
export const RECORTE_ETIQUETA = { cx: 0.72, cy: 0.53, lado: 0.36 };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

interface Carta {
  grupo: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  sombra: THREE.MeshBasicMaterial;
  color: THREE.Color;
  etiqueta: THREE.CanvasTexture;
  obj: { x: number; y: number; z: number; rz: number; ry: number; s: number; o: number };
}

export class Climax {
  paso = 0;
  /** Cara visible del disco en el paso 2; la cambia la mano (palma/dorso) o la tecla B. */
  cara: 'A' | 'B' = 'B';
  onCara: (c: 'A' | 'B') => void = () => {};
  private caraManual: 'A' | 'B' | null = null;
  private manoAlVoltear: 'A' | 'B' | null = null;
  private manoAhora: 'A' | 'B' | null = null;
  activo = 0;              // carátula elegida en el paso 1
  onActivo: (i: number) => void = () => {};
  private renderer: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private cartas: Carta[] = [];
  private vinilo = new THREE.Group();   // posición e inclinación
  private giro = new THREE.Group();     // rotación propia del disco
  private volteo = new THREE.Group();   // dar la vuelta al disco (cara A / cara B)
  private matEtiquetaA = new THREE.MeshBasicMaterial({ toneMapped: false });
  private matDisco: THREE.MeshPhysicalMaterial;
  private matEtiqueta: THREE.MeshBasicMaterial;
  private aro: THREE.Mesh;
  private halo: THREE.Sprite;
  private particulas: THREE.Points;
  private ray = new THREE.Raycaster();
  private plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.2);
  private vel = 0;
  private destello = 0;
  private t = 0;

  constructor(private lienzo: HTMLCanvasElement, private canciones: Cancion[]) {
    this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1); // con bloom, más resolución apenas se nota y cuesta mucho en gráficos integrados
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.escena.background = new THREE.Color('#0B0614');
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.camara.position.set(0, 0, 11);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.escena, this.camara));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 288), 0.5, 0.55, 0.88);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    // luz que pasa por encima del vinilo para que se vea el brillo de los surcos
    const luz = new THREE.PointLight('#ffffff', 40, 30); luz.position.set(3, 4, 6); this.escena.add(luz);
    this.escena.add(new THREE.AmbientLight('#ffffff', 0.4));

    // --- vinilo ---
    const surcos = new THREE.CanvasTexture(texturaSurcos());
    surcos.colorSpace = THREE.SRGBColorSpace; surcos.anisotropy = 8;
    this.matDisco = new THREE.MeshPhysicalMaterial({
      map: surcos, color: '#ffffff', roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.15,
      iridescence: 0.7, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 520], transparent: true, opacity: 0.92,
    });
    const canto = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.5 });
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.035, 128), [canto, this.matDisco, this.matDisco]);
    disco.rotation.x = Math.PI / 2;
    this.matEtiqueta = new THREE.MeshBasicMaterial({ toneMapped: false });
    const etiqueta = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), this.matEtiqueta);
    etiqueta.position.z = 0.02;
    this.aro = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.018, 8, 160), new THREE.MeshBasicMaterial({ color: '#C6FF3D', toneMapped: false, transparent: true, opacity: 0 }));
    const etiquetaA = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), this.matEtiquetaA);
    etiquetaA.position.z = -0.02; etiquetaA.rotation.y = Math.PI;
    this.giro.add(disco, etiqueta, etiquetaA, this.aro);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(texturaHalo()), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
    halo.scale.set(6.5, 6.5, 1); halo.position.z = -0.4; this.halo = halo;
    this.volteo.add(this.giro);
    this.vinilo.add(this.volteo, halo);
    this.escena.add(this.vinilo);

    // --- carátulas: 5 canciones + tu portada (índice 5) ---
    const sombraTex = new THREE.CanvasTexture(texturaSombra());
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, color: '#dcdcdc' });
      const carta = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), mat);
      const sombra = new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, opacity: 0.8 });
      const ms = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9), sombra);
      ms.position.set(0.15, -0.2, -0.03);
      g.add(ms, carta);
      this.escena.add(g);
      this.cartas.push({ grupo: g, mat, sombra, color: new THREE.Color(PALETA[i % 5]),
        etiqueta: new THREE.CanvasTexture(document.createElement('canvas')),
        obj: { x: 0, y: 0, z: 0, rz: 0, ry: 0, s: 1, o: 1 } });
    }

    // --- partículas de fondo ---
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 26; pos[i * 3 + 1] = (Math.random() - 0.5) * 15; pos[i * 3 + 2] = -6 + Math.random() * 6; }
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.particulas = new THREE.Points(gp, new THREE.PointsMaterial({ color: '#C6FF3D', size: 0.045, transparent: true, opacity: 0.7, toneMapped: false }));
    this.escena.add(this.particulas);

    this.usarImagenes(null, []);
    this.reiniciar();
  }

  /** Vuelve a generar las texturas con las imágenes cargadas (o con carátulas tipográficas). */
  usarImagenes(portada: HTMLImageElement | null, caratulas: (HTMLImageElement | null)[]) {
    this.cartas.forEach((c, i) => {
      const esPortada = i === 5;
      const img = esPortada ? portada : caratulas[i] ?? null;
      const lienzo = esPortada ? texturaPortada(img) : texturaCaratula(img, this.canciones[i], i);
      c.mat.map?.dispose();
      const tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      c.mat.map = tex; c.mat.needsUpdate = true;
      c.color.set(esPortada ? '#1a1a1a' : img ? colorDominante(img) : PALETA[i]);
      c.etiqueta.dispose();
      c.etiqueta = new THREE.CanvasTexture(esPortada ? etiquetaPortada(img) : etiquetaCancion(this.canciones[i], c.color.getStyle()));
      c.etiqueta.colorSpace = THREE.SRGBColorSpace;
    });
    this.matEtiquetaA.map?.dispose();
    const ta = new THREE.CanvasTexture(etiquetaPortada(portada, 'A')); ta.colorSpace = THREE.SRGBColorSpace;
    this.matEtiquetaA.map = ta; this.matEtiquetaA.needsUpdate = true;
    this.aplicarDisco(this.paso >= 2 ? 5 : this.activo);
  }

  private discoDe = -1;
  private aplicarDisco(i: number) {
    if (i === this.discoDe) return;
    this.discoDe = i;
    this.matEtiqueta.map = this.cartas[i].etiqueta; this.matEtiqueta.needsUpdate = true;
  }

  /** Tecla B: da la vuelta al disco (manda sobre la mano hasta que la mano cambie de cara). */
  voltear() { this.caraManual = this.cara === 'B' ? 'A' : 'B'; this.manoAlVoltear = this.manoAhora; this.ponerCara(this.caraManual); }
  private ponerCara(c: 'A' | 'B') { if (c !== this.cara) { this.cara = c; this.onCara(c); } }

  reiniciar() {
    this.paso = 0; this.activo = 0; this.destello = 0; this.cara = 'B'; this.caraManual = null; this.volteo.rotation.y = 0;
    this.cartas.forEach((c, i) => {
      c.grupo.position.set(0, -9, -2); c.grupo.rotation.set(0, 0, (i - 2.5) * 0.05);
    });
    this.vinilo.position.set(0, -9, -2.2);
  }

  /** Pasa al paso n (las animaciones se interpolan en actualizar()). */
  irA(n: number) { this.paso = Math.max(0, Math.min(3, n)); }

  redimensionar() {
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h);
    this.camara.aspect = w / h; this.camara.updateProjectionMatrix();
  }

  /** Punto 3D sobre el plano z = z0 bajo una posición de pantalla 0..1. */
  private aMundo(p: { x: number; y: number }, z0: number) {
    this.plano.constant = -z0;
    this.ray.setFromCamera(new THREE.Vector2(p.x * 2 - 1, -(p.y * 2 - 1)), this.camara);
    const v = new THREE.Vector3(); this.ray.ray.intersectPlane(this.plano, v); return v;
  }

  actualizar(e: EstadoMano, nivel: number, dt: number) {
    this.t += dt;
    const k = 1 - Math.exp(-dt * 6), hayMano = !!e.mano;

    // paso 1: la mano elige la carátula (con histéresis para que no tiemble entre dos)
    if (this.paso === 1 && hayMano) {
      const bruto = e.pos.x * 5 - 0.5;
      if (Math.abs(bruto - this.activo) > 0.75) {
        this.activo = Math.max(0, Math.min(4, Math.round(bruto)));
        this.onActivo(this.activo);
      }
    }

    // objetivos de cada carátula
    this.cartas.forEach((c, i) => {
      const o = c.obj;
      if (this.paso === 0) {
        Object.assign(o, { x: 0, y: 0, z: -i * 0.04, rz: (i - 2.5) * 0.06, ry: 0, s: 1, o: i === 5 ? 0 : 1 });
      } else if (this.paso === 1) {
        const d = i - this.activo;
        if (i === 5) Object.assign(o, { x: 0, y: -8, z: -3, rz: 0, ry: 0, s: 1, o: 0 });
        else Object.assign(o, { x: 1.2 + d * 1.35, y: d === 0 ? 0.1 : -0.15 * Math.abs(d), z: d === 0 ? 0.6 : -0.5 - Math.abs(d) * 0.55,
          rz: -d * 0.07, ry: -d * 0.32, s: d === 0 ? 1.12 : 0.9, o: 1 });
      } else {
        if (i === 5) Object.assign(o, { x: -3.2, y: -0.2, z: 0.4, rz: 0.03, ry: 0.22, s: 1.15, o: 1 });
        else { const a = (i / 4 - 0.5) * 1.6; Object.assign(o, { x: Math.sin(a) * 9, y: 3.4 - Math.abs(a) * 1.4, z: -7, rz: -a * 0.4, ry: 0, s: 0.75, o: 0.18 }); }
      }
      const g = c.grupo;
      g.position.set(lerp(g.position.x, o.x, k), lerp(g.position.y, o.y, k), lerp(g.position.z, o.z, k));
      g.rotation.z = lerp(g.rotation.z, o.rz, k); g.rotation.y = lerp(g.rotation.y, o.ry, k);
      g.scale.setScalar(lerp(g.scale.x, o.s, k));
      c.mat.opacity = lerp(c.mat.opacity, o.o, k); c.sombra.opacity = c.mat.opacity * 0.8;
      // opaca cuando se ve entera: así tapa bien el vinilo que tiene detrás
      const transp = c.mat.opacity < 0.995;
      if (transp !== c.mat.transparent) { c.mat.transparent = transp; c.mat.needsUpdate = true; }
    });

    // vinilo
    const fuente = this.paso >= 2 ? 5 : this.activo;
    this.aplicarDisco(fuente);
    const col = this.cartas[fuente].color;
    this.matDisco.color.lerp(col, k);
    this.matDisco.opacity = lerp(this.matDisco.opacity, this.paso >= 2 ? 1 : 0.88, k);
    const aroM = this.aro.material as THREE.MeshBasicMaterial;
    aroM.opacity = lerp(aroM.opacity, this.paso >= 2 ? 0.6 + nivel * 0.4 : 0, k);
    this.halo.material.opacity = lerp(this.halo.material.opacity, this.paso >= 2 ? 0.55 + nivel * 0.45 : 0, k);
    const v = this.vinilo, cf = this.cartas[fuente].grupo;
    let objetivo: THREE.Vector3, inclinar = 0, escala = 1;
    if (this.paso === 0) { objetivo = new THREE.Vector3(0, 0, -0.3); escala = 0.95; }
    else if (this.paso === 1) { objetivo = new THREE.Vector3(cf.position.x - 1.35, cf.position.y + 0.05, cf.position.z - 0.08); escala = 1.12; }
    else if (this.paso === 2 && hayMano) {
      // flota encima de la palma, tumbado como un plato y un poco más grande cuanto más cerca está la mano
      objetivo = this.aMundo({ x: e.pos.x, y: e.pos.y }, 1.2); objetivo.y += 1.7;
      inclinar = -0.55; escala = 0.8 + Math.min(0.45, e.tam * 1.5);
    } else if (this.paso === 2) { objetivo = new THREE.Vector3(-0.6, 0, 0.1); escala = 1.2; }
    else { objetivo = new THREE.Vector3(0, 0, 6.5); escala = 1.6; }
    const kv = this.paso === 2 && hayMano ? 1 - Math.exp(-dt * 12) : k;
    v.position.lerp(objetivo, kv);
    v.rotation.x = lerp(v.rotation.x, inclinar + Math.sin(this.t * 1.3) * 0.05, kv);
    v.rotation.y = lerp(v.rotation.y, this.paso === 1 ? -0.2 : 0, k);
    v.scale.setScalar(lerp(v.scale.x, escala * (1 + nivel * 0.12), 0.5));
    // gira más rápido cuando suena la música
    this.vel = lerp(this.vel, this.paso === 0 ? 0.4 : this.paso >= 2 ? 2.6 + nivel * 3 : 1.8, k);
    this.giro.rotation.z -= this.vel * dt;

    // dar la vuelta: el disco sigue el giro de la mano (palma = cara B, dorso = cara A), con histéresis
    let anguloObj = this.cara === 'A' ? Math.PI : 0;
    if (this.paso === 2 && hayMano) {
      const f = Math.max(-1, Math.min(1, e.cara));
      const deMano: 'A' | 'B' | null = f < -0.25 ? 'A' : f > 0.25 ? 'B' : null;
      // la tecla B manda hasta que la mano cambie de cara respecto a cuando se pulsó
      if (deMano) this.manoAhora = deMano;
      if (this.caraManual && deMano && this.manoAlVoltear && deMano !== this.manoAlVoltear) this.caraManual = null;
      if (!this.caraManual) { if (deMano) this.ponerCara(deMano); anguloObj = ((1 - f) / 2) * Math.PI; }
    }
    if (this.paso < 2) anguloObj = 0;
    this.volteo.rotation.y = lerp(this.volteo.rotation.y, anguloObj, 1 - Math.exp(-dt * 10));

    // partículas: suben despacio y laten con los graves
    const pm = this.particulas.material as THREE.PointsMaterial;
    pm.size = 0.04 + nivel * 0.08;
    pm.color.set(this.paso >= 2 ? '#FFF4E0' : '#C6FF3D');
    this.particulas.rotation.z += dt * 0.01;
    this.particulas.position.y = Math.sin(this.t * 0.2) * 0.3;

    // brillo
    this.destello = this.paso === 3 ? Math.min(1, this.destello + dt * 1.2) : Math.max(0, this.destello - dt * 2);
    this.bloom.strength = 0.45 + nivel * 0.9 + this.destello * 2.5;
    this.composer.render(dt);
  }
}

/* ---------------- texturas generadas en canvas ---------------- */

function lienzo(n: number) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')!] as const; }

function texturaSurcos() {
  const [c, x] = lienzo(1024), r = 512;
  x.fillStyle = '#9a9a9a'; x.beginPath(); x.arc(r, r, r, 0, 7); x.fill();
  for (let i = 180; i < r; i += 2.2) {
    x.strokeStyle = `rgba(0,0,0,${0.12 + Math.random() * 0.22})`; x.lineWidth = 1;
    x.beginPath(); x.arc(r, r, i, 0, 7); x.stroke();
  }
  // pistas: anillos lisos más claros entre canciones
  for (const i of [250, 330, 400, 470]) { x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 3; x.beginPath(); x.arc(r, r, i, 0, 7); x.stroke(); }
  return c;
}

function texturaHalo() {
  const [c, x] = lienzo(256);
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,170,140,.9)'); g.addColorStop(0.35, 'rgba(169,139,255,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return c;
}

function texturaSombra() {
  const [c, x] = lienzo(256);
  const g = x.createRadialGradient(128, 128, 40, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return c;
}

function dibujarCubriendo(x: CanvasRenderingContext2D, img: HTMLImageElement, n: number) {
  const lado = Math.min(img.naturalWidth, img.naturalHeight);
  x.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, n, n);
}

function texturaCaratula(img: HTMLImageElement | null, c: Cancion | undefined, i: number) {
  const [cv, x] = lienzo(1024);
  if (img) { dibujarCubriendo(x, img, 1024); return cv; }
  const col = PALETA[i % 5];
  const g = x.createLinearGradient(0, 0, 1024, 1024); g.addColorStop(0, col); g.addColorStop(1, '#12081F');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  x.fillStyle = 'rgba(255,244,224,.12)'; x.beginPath(); x.arc(780, 260, 330, 0, 7); x.fill();
  x.fillStyle = '#FFF4E0'; x.font = "400 300px Anton, Impact, sans-serif"; x.fillText(`#${i + 1}`, 70, 360);
  x.font = `800 120px ${FUENTE_ZH}`; x.fillText(c?.titulo ?? '', 70, 700, 880);
  if (c?.es) { x.font = 'italic 600 46px Inter, sans-serif'; x.fillText(c.es, 74, 780, 880); }
  x.font = `600 60px ${FUENTE_ZH}`; x.globalAlpha = 0.8; x.fillText(c?.artista ?? '', 74, 870, 880);
  x.globalAlpha = 0.6; x.font = '600 34px Inter, sans-serif'; x.fillText('REBOBINA 2026 · CARA A', 74, 960);
  return cv;
}

export function texturaPortada(img: HTMLImageElement | null) {
  const [cv, x] = lienzo(1024);
  if (img) dibujarCubriendo(x, img, 1024);
  else {
    x.fillStyle = '#E9DFCF'; x.fillRect(0, 0, 1024, 1024);
    x.fillStyle = '#12081F'; x.font = '600 40px Inter, sans-serif'; x.fillText('Carga tu portada en Ajustes', 70, 110);
  }
  // nombre abajo a la izquierda, sobre la chaqueta oscura
  const g = x.createLinearGradient(0, 640, 0, 1024); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
  x.fillStyle = g; x.fillRect(0, 640, 1024, 384);
  x.fillStyle = img ? '#FFF4E0' : '#12081F';
  x.font = "400 190px Anton, Impact, sans-serif"; x.fillText('JUNJIE', 56, 950);
  x.font = `600 54px ${FUENTE_ZH}`; x.fillText('俊杰', 64, 760);
  x.font = '600 30px Inter, sans-serif'; x.globalAlpha = 0.85; x.fillText('REBOBINA 2026', 600, 990);
  return cv;
}

function textoCircular(x: CanvasRenderingContext2D, txt: string, r: number, n: number, col: string) {
  x.save(); x.translate(n / 2, n / 2); x.fillStyle = col; x.font = '700 30px Inter, sans-serif'; x.textAlign = 'center';
  const paso = (Math.PI * 2) / txt.length;
  for (const ch of txt) { x.rotate(paso); x.save(); x.translate(0, -r); x.fillText(ch, 0, 0); x.restore(); }
  x.restore();
}

function etiquetaCancion(c: Cancion | undefined, color: string) {
  const [cv, x] = lienzo(512);
  x.fillStyle = color; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill();
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.arc(256, 256, 150, 0, 7); x.fill();
  textoCircular(x, ` ${c?.artista ?? ''} · CARA A · REBOBINA 2026 ·`, 205, 512, '#12081F');
  x.fillStyle = '#FFF4E0'; x.textAlign = 'center'; x.font = `800 52px ${FUENTE_ZH}`; x.fillText(c?.titulo ?? '', 256, 230, 260);
  x.fillStyle = '#0B0614'; x.beginPath(); x.arc(256, 256, 16, 0, 7); x.fill();
  return cv;
}

export function etiquetaPortada(img: HTMLImageElement | null, cara: 'A' | 'B' = 'B') {
  const [cv, x] = lienzo(512);
  x.save(); x.beginPath(); x.arc(256, 256, 256, 0, 7); x.clip();
  if (img) {
    const R = RECORTE_ETIQUETA, w = img.naturalWidth, h = img.naturalHeight, l = R.lado * Math.min(w, h);
    x.drawImage(img, R.cx * w - l / 2, R.cy * h - l / 2, l, l, 0, 0, 512, 512);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 512, 512);
  } else { x.fillStyle = '#E9DFCF'; x.fillRect(0, 0, 512, 512); }
  x.restore();
  x.fillStyle = 'rgba(11,6,20,.55)'; x.lineWidth = 56; x.strokeStyle = 'rgba(11,6,20,.55)';
  x.beginPath(); x.arc(256, 256, 228, 0, 7); x.stroke();
  textoCircular(x, ` JUNJIE · CARA ${cara} · REBOBINA 2026 ·`, 214, 512, cara === 'A' ? '#C6FF3D' : '#FFF4E0');
  x.fillStyle = '#0B0614'; x.beginPath(); x.arc(256, 256, 16, 0, 7); x.fill();
  return cv;
}

/** Color medio saturado de una imagen (para teñir el vinilo como en QQ Music). */
function colorDominante(img: HTMLImageElement) {
  const [c, x] = lienzo(24); x.drawImage(img, 0, 0, 24, 24);
  const d = x.getImageData(0, 0, 24, 24).data;
  let r = 0, g = 0, b = 0, w = 0;
  for (let i = 0; i < d.length; i += 4) {
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), s = mx - mn + 1;
    r += d[i] * s; g += d[i + 1] * s; b += d[i + 2] * s; w += s;
  }
  const col = new THREE.Color(r / w / 255, g / w / 255, b / w / 255);
  const hsl = { h: 0, s: 0, l: 0 }; col.getHSL(hsl);
  return col.setHSL(hsl.h, Math.min(1, hsl.s * 1.6 + 0.15), Math.min(0.62, Math.max(0.4, hsl.l))).getStyle();
}
