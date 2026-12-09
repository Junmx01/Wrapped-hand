/**
 * REBOBINA 2026 · v0.3.1 (2026-12-05)
 * v0.3.3: cámara a 640×480/30 fps y vista previa a 15 fps (rendimiento).
 * v0.3.2: datos reales Spotify + QQ; contador por escalones (como Spotify Wrapped).
 * v0.3.1: mano en contorno (no tapa) y sin bajar FPS; transiciones con dirección; traducciones;
 *         dar la vuelta al disco (palma = Cara B, dorso = Cara A) con su música.
 * Presentación en directo para clase, 16:9, controlada con gestos (y siempre con teclado).
 * Pantallas: 0 portada · 1 minutos · 2 artistas · 3 personalidad · 4 clímax 3D · 5 tarjeta.
 * Los ficheros personales (portada, fotos, carátulas, Cara B) se cargan en Ajustes y se guardan
 * solo en este navegador (IndexedDB). El repositorio público no contiene ninguno.
 */
import './style.css';
import QRCode from 'qrcode';
import { createHands, drawHand, syntheticHand, SYNTHETIC_POSES, fromScreen, type GestureFrame } from './hand-gesture-kit';
import { DATOS } from './datos';
import { Tunel } from './tunel';
import { Gestos, REGION } from './gestos';
import { ManoGrande, type EstiloMano } from './mano';
import { Musica } from './audio';
import { Climax, texturaPortada, etiquetaPortada } from './climax';
import * as almacen from './almacen';

const VERSION = 'v0.3.3';
console.log(`%cREBOBINA 2026 ${VERSION}`, 'color:#C6FF3D;font-weight:bold');

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const escenario = $('#escenario');
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const MESES_LARGO = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const tactil = matchMedia('(pointer: coarse)').matches;
const pista = (txt: string) => `<div class="pista">${tactil ? 'Toca a la derecha para seguir' : txt}</div>`;

const horas = DATOS.minutosTotales / 60, dias = horas / 24;
const coma = (n: number, d = 1) => (Number.isInteger(n) ? String(n) : n.toFixed(d).replace('.', ','));

/* ---------- Pantallas ---------- */
const PANTALLAS = [
  `<section class="pantalla p0">
    <div class="marca">REBOBINA</div>
    <div class="anio">202<span class="digito"><span class="rueda"><span>5</span><span>6</span></span></span></div>
    <div class="sub">Un año entero de música, rebobinado.</div>
    <div class="acciones">
      ${tactil ? '' : '<button class="btn-prim" id="btnGestos">Activar gestos</button>'}
      <div class="nota">La cámara solo se usa aquí: el vídeo no sale de este ordenador.</div>
      <div class="aviso" id="avisoCamara" hidden></div>
    </div>
    ${pista('<b>Pulgar arriba</b> para empezar')}
  </section>`,

  `<section class="pantalla p1">
    <div class="izq">
      <div class="titular">Este año escuché</div>
      <div class="elogio" id="elogio">&nbsp;</div>
      <div class="cifra" id="cifraMin">0</div>
      <div class="titular">minutos de música</div>
      <div class="frase" id="fraseMin">≈ ${Math.round(horas)} horas · ${coma(dias)} días sin parar · top ${DATOS.percentil} % de oyentes</div>
    </div>
    <div class="der">
      ${DATOS.fuentes.map((f) => `<div class="fuente f-${f.color}" data-w="${(f.minutos / DATOS.minutosTotales) * 100}">
        <div class="barra-f"></div><b>${f.nombre}</b><span>${f.periodo} · ${fmt(f.minutos)} min</span></div>`).join('')}
      <div class="nota">${DATOS.fuente}</div>
    </div>
    ${pista('<b>Pulgar arriba</b> para seguir')}
  </section>`,

  `<section class="pantalla p2">
    <div class="izq">
      <div class="titular peq">Mi artista n.º 1</div>
      <div class="top1">${DATOS.artistas[0].nombre}</div>
      <div class="veces">${DATOS.artistas[0].dato}</div>
    </div>
    <div class="ranking">${DATOS.artistas.slice(1).map((a, i) =>
      `<div class="fila-r"><span class="n">#${i + 2}</span><div class="barra" data-w="${92 - i * 9}"><span>${a.nombre}${a.pinyin ? `<em>${a.pinyin}</em>` : ''}</span><small>${a.dato}</small></div></div>`).join('')}</div>
    ${pista('<b>Puño</b> y luego <b>abre la mano</b> para revelar')}
  </section>`,

  `<section class="pantalla p3">
    <div class="titular peq">Mi personalidad musical</div>
    <div class="perso">${DATOS.personalidad}</div>
    <div class="edades">
      <div>Edad musical<b>${coma(DATOS.edadMusical)}</b></div>
      <div>Edad real<b>${DATOS.edadReal}</b></div>
    </div>
    <div class="chiste">Mi oído va ${coma(DATOS.edadMusical - DATOS.edadReal)} años por delante de mí (y escuché ${DATOS.generos} géneros).</div>
    ${pista('<b>Pulgar arriba</b> para seguir')}
  </section>`,

  `<section class="pantalla p4">
    <div class="tit" id="climaxTit"><small>CARA A</small>Mis 5 canciones</div>
    <div class="cancion" id="climaxCancion"></div>
    <div class="pista" id="climaxPista"></div>
  </section>`,

  `<section class="pantalla p5">
    <div class="lado">
      <div class="titular">Rebobina ${DATOS.anioDesde}</div>
      <p>Gracias por escuchar.<br>Feliz Navidad y nos vemos en ${DATOS.anioHasta}.</p>
      <button class="btn-prim" id="btnTarjeta">Guardar tarjeta</button>
      <p class="nota">S guarda la tarjeta como imagen.</p>
    </div>
    <div class="tarjeta" id="tarjeta">
      <div class="circ" style="left:-12%;top:-7%;width:55%;aspect-ratio:1;background:var(--lila)"></div>
      <div class="circ" style="right:-10%;top:-4%;width:36%;aspect-ratio:1;background:var(--lima)"></div>
      <div class="tapa"><div class="disco"><img id="imgEtiqueta" alt=""></div><img id="imgPortada" alt=""></div>
      <div class="cols">
        <div><h4>Top artistas</h4><ol>${DATOS.artistas.map((a, i) => `<li><span>${i + 1}</span>${a.nombre}</li>`).join('')}</ol></div>
        <div><h4>Top canciones</h4><ol>${DATOS.canciones.map((c, i) => `<li title="${c.es}"><span>${i + 1}</span>${c.titulo}<em>${c.es}</em></li>`).join('')}</ol></div>
        <div><h4>Minutos</h4><div class="grande">${fmt(DATOS.minutosTotales)}</div></div>
        <div><h4>Personalidad</h4><div class="grande">${DATOS.personalidad}</div></div>
      </div>
      <div class="insignias">${DATOS.insignias.map((s) => `<div class="insignia"><b>${s.titulo}</b><span>${s.valor}</span></div>`).join('')}</div>
      <div class="caraB" id="tarjetaCaraB"></div>
      <div class="pie"><div><div class="marca">REBOBINA ${DATOS.anioDesde}</div><small>${DATOS.fuente} · ${VERSION}</small></div><img id="imgQR" alt=""></div>
    </div>
    <div class="lado"></div>
  </section>`,
];

$('#pantallas').innerHTML = PANTALLAS.join('');
const secciones = [...document.querySelectorAll<HTMLElement>('.pantalla')];
const CLIMAX = 4, TARJETA = 5;
$('#progreso').innerHTML = secciones.map(() => '<i></i>').join('');
$('#version').textContent = `REBOBINA 2026 · ${VERSION}`;
$('#versionBtn').textContent = VERSION;

/* ---------- Motores ---------- */
const tunel = new Tunel($<HTMLCanvasElement>('#tunel'), []);
const climax = new Climax($<HTMLCanvasElement>('#c3d'), DATOS.canciones);
const mano = new ManoGrande($<HTMLCanvasElement>('#mano'));
const musica = new Musica();
let imgPortada: HTMLImageElement | null = null;

/* ---------- Navegación ---------- */
let actual = -1;
let revelado = false;

function ir(n: number) {
  n = Math.max(0, Math.min(secciones.length - 1, n));
  if (n === actual) return;
  const antes = actual;
  transicion(antes, n);
  actual = n;
  escenario.dataset.p = String(n);
  [...$('#progreso').children].forEach((el, i) => { el.className = i < n ? 'hecho' : i === n ? 'actual' : ''; });
  tunel.pausar(n !== 0);
  if (antes === CLIMAX && n < CLIMAX) { musica.parar(); climax.reiniciar(); }
  alEntrar(n, antes);
  console.log(`[${VERSION}] pantalla ${n}`);
}

/**
 * Transición con dirección: al avanzar, la pantalla que sale se va hacia la izquierda y la nueva entra
 * por la derecha (al volver, al revés). Dentro, cada bloque sube y aparece escalonado (80 ms).
 * Solo transform/opacity (regla de la guía de interfaz).
 */
const SUAVE = 'cubic-bezier(.2,.8,.2,1)';
function transicion(antes: number, n: number) {
  const dir = antes < 0 ? 0 : n > antes ? 1 : -1;
  const sale = secciones[antes], entra = secciones[n];
  if (sale) {
    sale.classList.remove('activa');
    sale.getAnimations().forEach((a) => a.cancel());
    sale.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 6}%) scale(.97)` }],
      { duration: 420, easing: 'cubic-bezier(.4,0,.6,1)' });
  }
  entra.classList.add('activa');
  entra.getAnimations().forEach((a) => a.cancel());
  entra.animate([{ opacity: 0, transform: `translateX(${dir * 6}%) scale(1.02)` }, { opacity: 1, transform: 'none' }],
    { duration: 650, easing: SUAVE, delay: sale ? 120 : 0, fill: 'backwards' });
  [...entra.children].filter((c) => !c.matches('.pista, canvas, .tarjeta')).forEach((c, i) => {
    (c as HTMLElement).animate([{ opacity: 0, transform: 'translateY(4cqh)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, easing: SUAVE, delay: 250 + i * 80, fill: 'backwards' });
  });
  const pista = entra.querySelector('.pista') as HTMLElement | null;
  pista?.animate([{ opacity: 0 }, { opacity: 0.75 }], { duration: 600, delay: 900, fill: 'backwards' });
}

/** «Siguiente»: pulgar arriba, flecha, espacio o mando de presentación. En el clímax avanza por pasos. */
function siguiente() {
  if (actual === CLIMAX) {
    if (climax.paso < 2) { climax.irA(climax.paso + 1); pasoClimax(); return; }
    if (climax.paso === 2) { climax.irA(3); pasoClimax(); setTimeout(() => actual === CLIMAX && ir(TARJETA), 900); return; }
    return;
  }
  if (actual === TARJETA) { confeti(160); encenderInsignias(); return; }
  ir(actual + 1);
}
function anterior() {
  if (actual === CLIMAX && climax.paso > 0 && climax.paso < 3) { climax.irA(climax.paso - 1); pasoClimax(); return; }
  if (actual === TARJETA) { ir(CLIMAX); climax.irA(2); pasoClimax(); return; }
  ir(actual - 1);
}
function revelar() {
  if (actual === 2 && !revelado) { revelado = true; secciones[2].classList.add('revelado'); confeti(80); }
  else if (actual === CLIMAX && climax.paso === 0) { climax.irA(1); pasoClimax(); }
}

function alEntrar(n: number, antes: number) {
  const s = secciones[n];
  if (n === 0) { s.classList.remove('cambiado'); setTimeout(() => actual === 0 && s.classList.add('cambiado'), 1800); }
  if (n === 1) {
    s.querySelectorAll<HTMLElement>('.fuente').forEach((f) => { f.style.setProperty('--w', '0%'); });
    contarEscalones();
  }
  if (n === 2) {
    s.querySelectorAll<HTMLElement>('.barra').forEach((b) => { b.style.width = '0'; });
    setTimeout(() => s.querySelectorAll<HTMLElement>('.barra').forEach((b, i) => setTimeout(() => { b.style.width = b.dataset.w + '%'; }, i * 130)), 200);
  }
  if (n === CLIMAX && antes < CLIMAX) { climax.reiniciar(); climax.redimensionar(); pasoClimax(); }
  if (n !== CLIMAX) mano.alfaMax = 0.85;
  if (n === TARJETA) { prepararTarjeta(); setTimeout(encenderInsignias, 1300); setTimeout(() => confeti(120), 900); }
  s.querySelectorAll<HTMLElement>('[data-contar]').forEach(contar);
}

/**
 * Contador por escalones (medido en el Wrapped de Spotify: ~6 s, pausas en 500 / 2.000 / 10.000,
 * el elogio y el color suben de nivel, frenada final y destello). Las barras de fuentes salen al final.
 */
const ELOGIOS: [number, string, string][] = [[0, 'No está mal', '#7FE7E0'], [470, 'Bien hecho', '#4FD1C5'], [1000, '¡Bravo!', '#A98BFF'], [5000, 'Increíble', '#C6FF3D']];
let contadorId = 0;
function contarEscalones() {
  const id = ++contadorId, fin = DATOS.minutosTotales, el = $('#cifraMin'), eg = $('#elogio'), fr = $('#fraseMin');
  el.classList.remove('brilla'); fr.style.opacity = '0';
  const tramos: [number, number, number][] = []; // [desde, hasta, ms]
  let v = 0;
  for (const p of [500, 2000, 10000]) if (p < fin) { tramos.push([v, p, v === 0 ? 900 : 800]); tramos.push([p, p, 350]); v = p; }
  tramos.push([v, fin, 2000]);
  let i = 0, t0 = -1, ultimo = '';
  const paso = (t: number) => {
    if (id !== contadorId) return;
    if (t0 < 0) t0 = t;
    const [a, b, d] = tramos[i], k = Math.max(0, Math.min(1, (t - t0) / d)), e = i === tramos.length - 1 ? 1 - Math.pow(1 - k, 3) : 1 - Math.pow(1 - k, 2);
    const val = a + (b - a) * e;
    el.textContent = fmt(val);
    const [, txt, col] = ELOGIOS.filter(([u]) => val >= u).pop() ?? ELOGIOS[0];
    if (txt !== ultimo) { ultimo = txt; eg.textContent = txt; eg.style.color = col; el.style.color = col;
      eg.animate([{ opacity: 0, transform: 'translateY(1cqh)' }, { opacity: 1, transform: 'none' }], { duration: 250 }); }
    if (k >= 1) { i++; t0 = t; }
    if (i < tramos.length) requestAnimationFrame(paso);
    else {
      el.classList.add('brilla');
      setTimeout(() => { if (id !== contadorId) return; fr.style.opacity = '1';
        secciones[1].querySelectorAll<HTMLElement>('.fuente').forEach((f, j) => setTimeout(() => f.style.setProperty('--w', f.dataset.w + '%'), j * 200)); }, 900);
    }
  };
  requestAnimationFrame(paso);
}

function contar(el: HTMLElement) {
  const fin = Number(el.dataset.contar); if (!Number.isFinite(fin)) return;
  const t0 = performance.now(), dur = 1800;
  const paso = (t: number) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(fin * e);
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/* ---------- Clímax: textos de cada paso ---------- */
function leerLS(k: string) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }
/** Título y artista de cada cara (Ajustes). La Cara A, si no se escribe nada, es tu n.º 1. */
function cara(c: 'A' | 'B') {
  const t = leerLS(`cara${c}.titulo`), a = leerLS(`cara${c}.artista`);
  if (t) return { t, a };
  return c === 'A' ? { t: DATOS.canciones[0].titulo, a: DATOS.canciones[0].artista } : { t: '', a: '' };
}
function caraBTexto() { const { t, a } = cara('B'); return t ? `${t}${a ? ' — ' + a : ''}` : ''; }
function pasoClimax() {
  const tit = $('#climaxTit'), can = $('#climaxCancion'), pi = $('#climaxPista');
  const p = climax.paso;
  secciones[CLIMAX].classList.toggle('derecha', p >= 2);
  mano.alfaMax = p >= 2 ? 0.6 : 0.85;
  if (p === 0) {
    tit.innerHTML = '<small>CARA A</small>Mis 5 canciones'; can.innerHTML = '';
    pi.innerHTML = tactil ? 'Toca para seguir' : '<b>Puño</b> y <b>abre la mano</b> (o pulgar arriba) para abrirlas';
  } else if (p === 1) {
    tit.innerHTML = '<small>CARA A</small>Mis 5 canciones'; mostrarCancion(climax.activo);
    pi.innerHTML = 'Mueve la <b>mano</b> para elegir · <b>pulgar arriba</b> para seguir';
  } else {
    tit.innerHTML = '<small>MI DISCO</small>Junjie';
    pintarCara();
    pi.innerHTML = 'Abre la <b>mano</b>: el disco es tuyo · <b>gira la mano</b> para darle la vuelta · <b>pulgar arriba</b> para la tarjeta';
    if (p === 2) musica.tocar();
  }
  $('#climaxPista').style.opacity = p === 3 ? '0' : '';
}
function mostrarCancion(i: number) {
  const c = DATOS.canciones[i], pin = DATOS.artistas.find((a) => a.nombre === c.artista)?.pinyin;
  cambiarTexto($('#climaxCancion'), `<i>#${i + 1}</i><b>${c.titulo}</b><em>${c.es}</em><span>${c.artista}${pin ? ' · ' + pin : ''}</span>`);
}
function pintarCara() {
  const c = climax.cara, { t, a } = cara(c);
  cambiarTexto($('#climaxCancion'), t ? `<i>CARA ${c}</i><b>${t}</b><span>${a}</span>` : `<i>CARA ${c}</i>`);
}
/** Cambia un texto con salida hacia arriba y entrada desde abajo (no de golpe). */
function cambiarTexto(el: HTMLElement, html: string) {
  if (el.innerHTML === html) return;
  el.getAnimations().forEach((a) => a.cancel());
  el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-1.5cqh)' }], { duration: 160, easing: 'ease-in' }).onfinish = () => {
    el.innerHTML = html;
    el.animate([{ opacity: 0, transform: 'translateY(2cqh)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
}
climax.onCara = (c) => { musica.cambiarA(c); if (climax.paso === 2) pintarCara(); console.log(`[${VERSION}] cara ${c}`); };
climax.onActivo = (i) => { if (climax.paso === 1) mostrarCancion(i); };

/* ---------- Tarjeta ---------- */
let qrURL = '';
QRCode.toDataURL(DATOS.web, { margin: 0, width: 300, color: { dark: '#12081F', light: '#0000' } }).then((u) => { qrURL = u; $<HTMLImageElement>('#imgQR').src = u; });

function prepararTarjeta() {
  $<HTMLImageElement>('#imgPortada').src = texturaPortada(imgPortada).toDataURL('image/jpeg', 0.9);
  $<HTMLImageElement>('#imgEtiqueta').src = etiquetaPortada(imgPortada).toDataURL('image/png');
  const cb = caraBTexto();
  $('#tarjetaCaraB').textContent = cb ? `Cara B: ${cb}` : '';
  document.querySelectorAll('.insignia').forEach((el) => el.classList.remove('on'));
}
function encenderInsignias() {
  document.querySelectorAll('.insignia').forEach((el, i) => {
    el.classList.remove('on');
    setTimeout(() => actual === TARJETA && el.classList.add('on'), 150 + i * 450);
  });
}

/** Dibuja la tarjeta a 1080×1920 y la descarga como PNG. */
async function guardarTarjeta() {
  await document.fonts.ready;
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const zh = "'Microsoft YaHei','PingFang SC','Noto Sans SC','Noto Sans CJK SC',sans-serif";
  const circ = (cx: number, cy: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const txt = (t: string, px: number, py: number, f: string, col: string, alin: CanvasTextAlign = 'left', max?: number) => {
    x.font = f; x.fillStyle = col; x.textAlign = alin; x.fillText(t, px, py, max);
  };
  x.fillStyle = '#FF5A4E'; x.fillRect(0, 0, W, H);
  circ(170, 160, 300, '#A98BFF'); circ(1000, 120, 200, '#C6FF3D');
  // vinilo asomando por la derecha de la portada
  const cx = 110 + 400 + 330, cy = 100 + 400, R = 360;
  circ(cx, cy, R, '#151515');
  for (let r = 140; r < R; r += 5) { x.strokeStyle = r % 10 ? '#202020' : '#262626'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
  const etq = etiquetaPortada(imgPortada); x.drawImage(etq, cx - 125, cy - 125, 250, 250);
  // portada
  x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 40; x.shadowOffsetY = 16;
  x.drawImage(texturaPortada(imgPortada), 110, 100, 800, 800); x.restore();
  // listas
  txt('TOP ARTISTAS', 110, 990, '800 34px Inter', '#12081F'); txt('TOP CANCIONES', 570, 990, '800 34px Inter', '#12081F');
  DATOS.artistas.forEach((a, i) => { txt(String(i + 1), 110, 1052 + i * 66, '800 36px Inter', 'rgba(18,8,31,.6)'); txt(a.nombre, 150, 1052 + i * 66, `800 38px ${zh}`, '#FFF4E0', 'left', 380); });
  DATOS.artistas.forEach((a, i) => { if (a.pinyin) txt(a.pinyin, 150, 1052 + i * 66 + 26, 'italic 600 20px Inter', 'rgba(18,8,31,.75)'); });
  DATOS.canciones.forEach((s, i) => {
    txt(String(i + 1), 570, 1052 + i * 66, '800 36px Inter', 'rgba(18,8,31,.6)'); txt(s.titulo, 610, 1052 + i * 66, `800 38px ${zh}`, '#FFF4E0', 'left', 380);
    txt(s.es, 610, 1052 + i * 66 + 26, 'italic 600 20px Inter', 'rgba(18,8,31,.75)', 'left', 380);
  });
  txt('MINUTOS', 110, 1400, '800 34px Inter', '#12081F'); txt('PERSONALIDAD', 570, 1400, '800 34px Inter', '#12081F');
  txt(fmt(DATOS.minutosTotales), 110, 1490, '400 96px Anton', '#FFF4E0'); txt(DATOS.personalidad, 570, 1490, '400 96px Anton', '#FFF4E0');
  // insignias
  DATOS.insignias.forEach((s, i) => {
    const bx = 220 + i * 320, by = 1640;
    x.save(); x.shadowColor = 'rgba(198,255,61,.8)'; x.shadowBlur = 30; circ(bx, by, 105, '#12081F'); x.restore();
    txt(s.titulo.toUpperCase(), bx, by - 10, '800 22px Inter', '#C6FF3D', 'center'); txt(s.valor, bx, by + 38, '400 38px Anton', '#FFF4E0', 'center');
  });
  const cb = caraBTexto(); if (cb) txt(`Cara B: ${cb}`, 110, 1785, `600 30px ${zh}`, '#12081F');
  txt(`REBOBINA ${DATOS.anioDesde}`, 110, 1840, '400 60px Anton', '#12081F');
  txt(`${DATOS.fuente} · ${VERSION}`, 110, 1880, '600 22px Inter', 'rgba(18,8,31,.75)');
  if (qrURL) { const q = new Image(); q.src = qrURL; await q.decode().catch(() => {}); x.drawImage(q, 850, 1755, 130, 130); }
  const a = document.createElement('a');
  a.download = `rebobina${DATOS.anioDesde}_tarjeta_${VERSION}.png`; a.href = c.toDataURL('image/png'); a.click();
  console.log(`[${VERSION}] tarjeta guardada`);
}

/* ---------- Confeti ---------- */
const cConf = $<HTMLCanvasElement>('#confeti'), xConf = cConf.getContext('2d')!;
let piezas: { x: number; y: number; vx: number; vy: number; r: number; c: string; g: number }[] = [];
function confeti(n: number) {
  const w = (cConf.width = escenario.clientWidth), h = (cConf.height = escenario.clientHeight);
  const cols = ['#C6FF3D', '#FF5A4E', '#A98BFF', '#FFF4E0'];
  const vacio = !piezas.length;
  for (let i = 0; i < n; i++) piezas.push({ x: w / 2, y: h * 0.5, vx: (Math.random() - 0.5) * w * 0.02, vy: -Math.random() * h * 0.03 - h * 0.006, r: 4 + Math.random() * 6, c: cols[i % 4], g: Math.random() * 6 });
  if (vacio) requestAnimationFrame(pintarConfeti);
}
function pintarConfeti() {
  xConf.clearRect(0, 0, cConf.width, cConf.height);
  piezas = piezas.filter((p) => p.y < cConf.height + 20);
  for (const p of piezas) {
    p.vy += cConf.height * 0.0007; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.g += 0.2;
    xConf.fillStyle = p.c; xConf.save(); xConf.translate(p.x, p.y); xConf.rotate(p.g); xConf.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); xConf.restore();
  }
  if (piezas.length) requestAnimationFrame(pintarConfeti);
}

/* ---------- Teclado y toque ---------- */
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('#panel').classList.remove('abierto'); return; }
  if ((e.target as HTMLElement).closest('#panel')) return;
  const k = e.key;
  if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); siguiente(); }
  else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); anterior(); }
  else if (k === 'r' || k === 'R') revelar();
  else if (k === 'm' || k === 'M') musica.alternar();
  else if ((k === 'b' || k === 'B') && actual === CLIMAX && climax.paso === 2) climax.voltear();
  else if (k === 's' || k === 'S') { if (actual === TARJETA) guardarTarjeta(); }
  else if (k === '0') reiniciar();
  else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
});
$('#pantallas').addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('button')) return;
  if (actual === 2 && !revelado && t.closest('.top1')) { revelar(); return; }
  const r = escenario.getBoundingClientRect();
  if (e.clientX - r.left < r.width / 3) anterior(); else siguiente();
});
// el clímax deja pasar los clics al escenario
$('#c3d').addEventListener('click', (e) => {
  const r = escenario.getBoundingClientRect();
  if (e.clientX - r.left < r.width / 3) anterior(); else siguiente();
});

function reiniciar() {
  revelado = false; secciones[2].classList.remove('revelado'); $('#panel').classList.remove('abierto');
  musica.parar(); ir(0);
}

/* ---------- Ajustes ---------- */
const panel = $('#panel');
$('#btnAjustes').onclick = () => panel.classList.toggle('abierto');
let velBase = 1;
$<HTMLInputElement>('#selVel').oninput = (e) => { velBase = +(e.target as HTMLInputElement).value; tunel.velocidad = velBase; };
$<HTMLInputElement>('#selPulgar').oninput = (e) => { gestos.o.pulgarMs = +(e.target as HTMLInputElement).value; $('#outPulgar').textContent = String(gestos.o.pulgarMs); };
$<HTMLInputElement>('#selTam').oninput = (e) => { gestos.o.tamMin = +(e.target as HTMLInputElement).value; $('#outTam').textContent = String(gestos.o.tamMin); };
$<HTMLInputElement>('#chkCamara').onchange = (e) => { $('#camara').hidden = !(e.target as HTMLInputElement).checked || !camaraActiva; };
$<HTMLInputElement>('#chkFps').onchange = (e) => { $('#fps').hidden = !(e.target as HTMLInputElement).checked; };
$('#btnReiniciar').onclick = reiniciar;
const selMano = $<HTMLSelectElement>('#selMano');
selMano.value = leerLS('mano.estilo') || 'contorno';
const ponerEstilo = () => { mano.estilo = selMano.value as EstiloMano; try { localStorage.setItem('mano.estilo', selMano.value); } catch { /* nada */ } };
selMano.onchange = ponerEstilo; ponerEstilo();
const selManos = $<HTMLSelectElement>('#selManos');
selManos.value = String(leerLS('manos.num') === '2' ? 2 : 1);
selManos.onchange = () => { try { localStorage.setItem('manos.num', selManos.value); } catch { /* nada */ } location.reload(); };
for (const [id, clave] of [['#txtCaraBTitulo', 'caraB.titulo'], ['#txtCaraBArtista', 'caraB.artista'], ['#txtCaraATitulo', 'caraA.titulo'], ['#txtCaraAArtista', 'caraA.artista']] as const) {
  const el = $<HTMLInputElement>(id); el.value = localStorage.getItem(clave) ?? '';
  el.oninput = () => { try { localStorage.setItem(clave, el.value.trim()); } catch { /* nada */ } };
}

const inFichero = $<HTMLInputElement>('#inFichero');
let cargando = '';
const ACEPTA: Record<string, [string, boolean]> = { portada: ['image/*', false], fotos: ['image/*', true], caratulas: ['image/*', true], caraB: ['audio/*,.mp3,.m4a', false], caraA: ['audio/*,.mp3,.m4a', false] };
document.querySelectorAll<HTMLButtonElement>('[data-carga]').forEach((b) => b.onclick = () => {
  cargando = b.dataset.carga!; inFichero.accept = ACEPTA[cargando][0]; inFichero.multiple = ACEPTA[cargando][1]; inFichero.value = ''; inFichero.click();
});
inFichero.onchange = async () => {
  const fs = [...(inFichero.files ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
  if (!fs.length) return;
  if (cargando === 'portada' || cargando === 'caraB' || cargando === 'caraA') await almacen.guardar(cargando, fs[0]);
  else await almacen.guardar(cargando, cargando === 'caratulas' ? fs.slice(0, 5) : fs);
  await cargarLocales();
};
$('#btnBorrar').onclick = async () => { await almacen.borrarTodo(); location.reload(); };

const aImagen = (b: Blob) => new Promise<HTMLImageElement | null>((ok) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = URL.createObjectURL(b);
});
async function cargarLocales() {
  const [portada, fotos, caratulas, cb] = await Promise.all([
    almacen.leer<Blob>('portada'), almacen.leer<Blob[]>('fotos'), almacen.leer<Blob[]>('caratulas'), almacen.leer<Blob>('caraB')]);
  const ca = await almacen.leer<Blob>('caraA');
  imgPortada = portada ? await aImagen(portada) : null;
  const imgsCar = caratulas ? await Promise.all(caratulas.map(aImagen)) : [];
  // el túnel usa tus fotos; si no hay, la portada; si tampoco, tarjetas de muestra
  const fotosTunel = fotos?.length ? fotos : portada ? [portada] : [];
  if (fotosTunel.length) tunel.usarFotos(fotosTunel);
  await document.fonts.ready;
  climax.usarImagenes(imgPortada, imgsCar);
  if (cb) musica.usar('B', cb);
  if (ca) musica.usar('A', ca);
  $('#estadoFicheros').innerHTML = [
    `Portada: ${portada ? 'cargada' : 'no'}`, `Fotos del túnel: ${fotos?.length ?? 0}`,
    `Carátulas: ${caratulas?.length ?? 0} de 5`, `Cara B: ${cb ? 'cargada' : 'no'}`, `Cara A: ${ca ? 'cargada' : 'no'}`].join('<br>');
  console.log(`[${VERSION}] ficheros locales: portada=${!!portada} fotos=${fotos?.length ?? 0} caratulas=${caratulas?.length ?? 0} caraB=${!!cb}`);
}

/* ---------- Gestos ---------- */
const video = $<HTMLVideoElement>('#video');
const cEsq = $<HTMLCanvasElement>('#esqueleto'), xEsq = cEsq.getContext('2d')!;
let camaraActiva = false;
let ultimaVista = -Infinity;
const gestos = new Gestos({ pulgarMs: 600, enfriamientoMs: 900, tamMin: 0.06, onSiguiente: siguiente, onRevelar: revelar });
// 1 mano por defecto: con 2, MediaPipe sigue buscando la segunda mano en cada fotograma (detector de palmas)
// mientras solo hay una, y eso es lo que bajaba los FPS al aparecer la mano. Se cambia en Ajustes (recarga la página).
const NUM_MANOS = leerLS('manos.num') === '2' ? 2 : 1;
// 640×480 a 30 fps: con 1280×720/60 (valor por defecto del kit) el reconocimiento trabaja 5–6 veces más
// y compite con la 3D por la misma GPU integrada (skill webcam-hand-gestures, apartado de rendimiento).
const CAMARA: MediaStreamConstraints = { audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } };
const hands = createHands({ video, numHands: NUM_MANOS, camera: CAMARA, config: { pose: { experimental: false } }, onFrame: alFrame });

function alFrame(f: GestureFrame) {
  gestos.actualizar(f);
  // vista previa: como mucho 15 fps y el lienzo solo se redimensiona si cambia de tamaño
  if (!$('#camara').hidden && f.t - ultimaVista >= 66) {
    ultimaVista = f.t;
    if (cEsq.width !== cEsq.clientWidth || cEsq.height !== cEsq.clientHeight) { cEsq.width = cEsq.clientWidth; cEsq.height = cEsq.clientHeight; }
    else xEsq.clearRect(0, 0, cEsq.width, cEsq.height);
    for (const m of f.hands) drawHand(xEsq, m.landmarks, cEsq.width, cEsq.height, { color: m === gestos.estado.mano ? '#C6FF3D' : '#888', lineWidth: 2, jointRadius: 2 });
  }
}

$('#btnGestos')?.addEventListener('click', async (e) => {
  e.stopPropagation();
  const btn = e.currentTarget as HTMLButtonElement, aviso = $('#avisoCamara');
  btn.disabled = true; btn.textContent = 'Cargando…'; aviso.hidden = true;
  try {
    await hands.startCamera();
    camaraActiva = true; btn.textContent = 'Gestos activados';
    $('#camara').hidden = !$<HTMLInputElement>('#chkCamara').checked;
    console.log(`[${VERSION}] cámara y modelo listos`);
  } catch (err) {
    console.warn(`[${VERSION}] cámara no disponible`, err);
    btn.disabled = false; btn.textContent = 'Activar gestos';
    aviso.textContent = 'No se pudo abrir la cámara. Usa el teclado: → siguiente, ← anterior.'; aviso.hidden = false;
  }
});
$('#btnTarjeta').addEventListener('click', (e) => { e.stopPropagation(); guardarTarjeta(); });

/* ---------- Bucle principal ---------- */
/** Con la mano en la pantalla de minutos, se resalta la fuente (Spotify / QQ) que queda debajo. */
function resaltarFuente(y: number | null) {
  const fs = [...secciones[1].querySelectorAll<HTMLElement>('.fuente')];
  const r = escenario.getBoundingClientRect();
  fs.forEach((f) => {
    const b = f.getBoundingClientRect(), py = y === null ? -1 : r.top + y * r.height;
    f.classList.toggle('on', y !== null && py >= b.top - b.height * 0.4 && py <= b.bottom + b.height * 0.4);
  });
}

let tPrev = performance.now(), fpsN = 0, fpsT = 0;
new ResizeObserver(() => climax.redimensionar()).observe($('#c3d'));
function bucle(t: number) {
  requestAnimationFrame(bucle);
  const dt = Math.min(0.05, (t - tPrev) / 1000); tPrev = t;
  const e = gestos.estado;
  mano.visible = !(actual === CLIMAX && climax.paso === 3);
  mano.pintar(e);
  if (actual === 0) {
    if (e.mano) { tunel.giro = (e.pos.x - 0.5) * 2.4; tunel.velocidad = velBase * (0.5 + Math.min(2.5, e.tam * 6)); }
    else { tunel.giro += (0.25 - tunel.giro) * 0.05; tunel.velocidad = velBase; }
  }
  if (actual === 1) resaltarFuente(e.mano && e.pos.x > 0.5 ? e.pos.y : null);
  if (actual === CLIMAX) climax.actualizar(e, musica.nivel(), dt);
  fpsN++; fpsT += dt;
  if (fpsT >= 0.5) { $('#fps').textContent = `${Math.round(fpsN / fpsT)} fps`; fpsN = 0; fpsT = 0; }
}
requestAnimationFrame(bucle);
ir(0);
cargarLocales();

/* Ganchos para pruebas automáticas */
(window as any).__app = {
  ir, siguiente, anterior, revelar, guardarTarjeta, hands, gestos, climax, musica, syntheticHand, SYNTHETIC_POSES, fromScreen, REGION,
  get actual() { return actual; }, VERSION,
};
