/**
 * REBOBINA 2026 · v0.2.0 (2026-12-04)
 * Resumen del año en 6 pantallas tipo story + portada con túnel de fotos.
 * Control: gestos (cámara, opcional), teclado, ratón o toque. Los datos están en src/datos.ts.
 */
import './style.css';
import { createHands, toScreen, drawHand, syntheticHand, SYNTHETIC_POSES, type GestureFrame, type Region } from './hand-gesture-kit';
import { DATOS, CUERPO } from './datos';
import { Tunel } from './tunel';

const VERSION = 'v0.2.0';
console.log(`%cREBOBINA 2026 ${VERSION}`, 'color:#C6FF3D;font-weight:bold');

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const marco = $('#marco');
/** Miles con punto siempre (toLocaleString('es-ES') no agrupa los números de 4 cifras). */
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const MESES_LARGO = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const esMarcador = (s: string) => /^\[.*\]$/.test(s.trim());

/* ---------- Iconos de línea para las pistas (sin emojis) ---------- */
const ICONO = {
  deslizar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8H6l3-3M6 8l3 3"/><path d="M8 21v-6a2 2 0 0 1 4 0v-2a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a5 5 0 0 1-5 5h-3"/></svg>',
  puno: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="8" width="13" height="10" rx="4"/><path d="M9 8v3M12.5 8v3M5 13h4"/></svg>',
  mano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/></svg>',
  aplauso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M6 5l2 2M18 5l-2 2"/><path d="M8 21l-3-6a2 2 0 0 1 3.5-2L10 15V10a2 2 0 0 1 4 0v4l1-1a2 2 0 0 1 3 2.6L15 21"/></svg>',
};
const pista = (icono: string, texto: string) => `<div class="pista">${icono}<span>${texto}</span></div>`;

const blob = (x: number, y: number, t: number, c1: string, c2: string) =>
  `<div class="blob" style="left:${x}cqw;top:${y}cqw;width:${t}cqw;height:${t * 0.8}cqw;background:radial-gradient(circle at 30% 30%,${c1},${c2} 70%,transparent 72%)"></div>`;
const destello = (x: number, y: number, c: string, d = 0) =>
  `<svg class="destello" style="left:${x}cqw;top:${y}cqw;color:${c};animation-delay:${d}s" viewBox="0 0 24 24"><path fill="currentColor" d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z"/></svg>`;

/* ---------- Pantallas ---------- */
const picoIdx = DATOS.minutosPorMes.indexOf(Math.max(...DATOS.minutosPorMes));
const mesPico = esMarcador(DATOS.mesPico) ? MESES_LARGO[picoIdx] : DATOS.mesPico;
const maxMes = Math.max(...DATOS.minutosPorMes);
const maxHoras = DATOS.artistas[0].horas;

const PANTALLAS: string[] = [
  /* 0 · portada */
  `<section class="pantalla p0" data-n="0">
    <div class="gracias">GRACIAS</div>
    <div class="anio">${String(DATOS.anioDesde).slice(0, 3)}<span class="digito"><span class="rueda"><span>${String(DATOS.anioDesde).slice(3)}</span><span>${String(DATOS.anioHasta).slice(3)}</span></span></span></div>
    <div class="sub">Un año entero. Desliza para rebobinar.</div>
    <div class="acciones">
      <button class="btn-prim" id="btnGestos">Activar gestos</button>
      <div class="nota">La cámara solo se usa aquí: el vídeo no sale de tu dispositivo.</div>
      <div class="aviso" id="avisoCamara" hidden></div>
    </div>
  </section>`,

  /* 1 · minutos y meses */
  `<section class="pantalla p1" data-n="1">
    ${blob(62, -6, 48, '#FF5A4E', '#A98BFF')}${destello(8, 18, '#221C2C55')}
    <div class="titular peq">Este año escuchaste</div>
    <div class="cifra" data-contar="${DATOS.minutosTotales}">${DATOS.minutosTotales}</div>
    <div class="titular med">minutos de música</div>
    <div class="frase">Eso son ${DATOS.diasSeguidos} días seguidos sin parar.</div>
    <div class="grafico">
      <div class="etq-pico" id="etqMes">Mes pico: ${mesPico}</div>
      <div class="barras">${DATOS.minutosPorMes.map((m, i) =>
        `<div class="b${i === picoIdx ? ' pico' : ''}" data-h="${(m / maxMes) * 100}" data-i="${i}" title="${MESES_LARGO[i]}: ${fmt(m)} min"></div>`).join('')}</div>
      <div class="meses">${MESES.map((m) => `<span>${m}</span>`).join('')}</div>
    </div>
    ${pista(ICONO.mano, 'Mueve la mano por los meses')}
  </section>`,

  /* 2 · artistas */
  `<section class="pantalla p2" data-n="2">
    ${blob(70, 4, 40, '#A98BFF', '#12081F')}${blob(-20, 160, 50, '#FF5A4E', '#12081F')}${destello(85, 75, '#C6FF3D', .4)}
    <div class="titular peq">Tu artista n.º 1</div>
    <div class="top1">${DATOS.artistas[0].nombre}</div>
    <div class="horas">${DATOS.artistas[0].horas} horas juntos</div>
    <div class="ranking">${DATOS.artistas.slice(1).map((a, i) =>
      `<div class="fila"><span class="n">#${i + 2}</span><div class="barra" data-w="${40 + 60 * (a.horas / maxHoras)}">${a.nombre}</div></div>`).join('')}</div>
    <div class="genero"><b>Género estrella:</b><span>${DATOS.generoEstrella}</span></div>
    ${pista(ICONO.puno, 'Cierra el puño y ábrelo para revelar')}
  </section>`,

  /* 3 · sobreviviste */
  `<section class="pantalla p3" data-n="3">
    ${blob(-25, 40, 55, '#A98BFF', '#FF5A4E')}${blob(75, 120, 45, '#A98BFF', '#FF5A4E')}${destello(86, 20, '#C6FF3D')}
    <div class="titular peq">¡Felicidades!<br>Sobreviviste ${DATOS.anioDesde}</div>
    <div class="cifra" data-contar="${CUERPO.dias}">${CUERPO.dias}</div>
    <div class="unidad">días</div>
    <div class="caja lila"><span data-contar="${CUERPO.horas}">${fmt(CUERPO.horas)}</span> horas</div>
    <div class="caja lima"><span data-contar="${CUERPO.minutos}">${fmt(CUERPO.minutos)}</span> minutos</div>
    <div class="frase">Sin pausa. Ni un solo día libre.</div>
  </section>`,

  /* 4 · cuerpo */
  `<section class="pantalla p4" data-n="4">
    ${blob(-18, -6, 45, '#FF5A4E', '#C6FF3D')}${destello(6, 40, '#FFF4E0')}${destello(88, 150, '#FFF4E0', .8)}
    <div class="tarjeta osc"><b>Latidos del corazón:</b><span class="latido">~${fmt(Math.round(CUERPO.latidos / 1e5) * 1e5)}</span></div>
    <div class="tarjeta cre"><b>Horas durmiendo (o eso dices):</b><span>~${fmt(CUERPO.horasSueno)}</span></div>
    <div class="tarjeta osc2"><b>Respiraciones:</b><span>~${fmt(Math.round(CUERPO.respiraciones / 1e5) * 1e5)}</span></div>
    <div class="cero"><span>0</span><b>días libres para tu corazón</b></div>
  </section>`,

  /* 5 · personalidad */
  `<section class="pantalla p5" data-n="5">
    ${blob(-20, 8, 60, '#A98BFF', '#FF5A4E')}${blob(60, 140, 60, '#FF5A4E', '#A98BFF')}
    <canvas class="nieve"></canvas>
    <div class="titular peq">Tu personalidad ${DATOS.anioDesde}:</div>
    <div class="perso">${DATOS.personalidad}</div>
    <div class="cierre">Feliz Navidad,<br><em>gracias por escuchar.</em><br>Nos vemos en <i>${DATOS.anioHasta}.</i></div>
    ${pista(ICONO.aplauso, 'Aplaude o pulgar arriba')}
  </section>`,

  /* 6 · tarjeta resumen (la que se comparte) */
  `<section class="pantalla p6" data-n="6">
    <div class="circ" style="left:-20cqw;top:-17cqw;width:57cqw;height:57cqw;background:var(--lila)"></div>
    <div class="circ" style="left:72cqw;top:-13cqw;width:39cqw;height:39cqw;background:var(--lima)"></div>
    <div class="circ" style="left:-15cqw;top:152cqw;width:39cqw;height:39cqw;background:var(--lila)"></div>
    <div class="portada"><img id="imgPortada" alt=""></div>
    <div class="cols">
      <div><h4>Top artistas</h4><ol>${DATOS.artistas.map((a) => `<li>${a.nombre}</li>`).join('')}</ol></div>
      <div><h4>Top canciones</h4><ol>${DATOS.canciones.map((c) => `<li>${c}</li>`).join('')}</ol></div>
      <div><h4>Minutos escuchados</h4><b>${DATOS.minutosTotales}</b></div>
      <div><h4>Género top</h4><b>${DATOS.generoEstrella}</b></div>
    </div>
    <div class="pie"><span>REBOBINA ${DATOS.anioDesde}</span><button class="btn-prim peq" id="btnTarjeta">Guardar tarjeta</button></div>
  </section>`,
];

$('#pantallas').innerHTML = PANTALLAS.join('');
const secciones = [...document.querySelectorAll<HTMLElement>('.pantalla')];
$('#progreso').innerHTML = secciones.map(() => '<i></i>').join('');
$('#version').textContent = `REBOBINA 2026 · ${VERSION}`;

/* ---------- Túnel ---------- */
const tunel = new Tunel($<HTMLCanvasElement>('#tunel'), DATOS.fotos);

/* ---------- Navegación ---------- */
let actual = -1;
let revelado = false;

function ir(n: number) {
  n = Math.max(0, Math.min(secciones.length - 1, n));
  if (n === actual) return;
  const antes = actual;
  secciones.forEach((s, i) => {
    s.classList.toggle('activa', i === n);
    s.classList.toggle('sale-izq', i === antes && n > antes);
    s.classList.toggle('sale-der', i === antes && n < antes);
  });
  actual = n;
  [...$('#progreso').children].forEach((el, i) => { el.className = i < n ? 'hecho' : i === n ? 'actual' : ''; });
  marco.classList.toggle('en-portada', n === 0);
  tunel.pausar(n !== 0);
  alEntrar(n);
}

function alEntrar(n: number) {
  const s = secciones[n];
  if (n === 0) {
    const p0 = s; p0.classList.remove('cambiado');
    setTimeout(() => actual === 0 && p0.classList.add('cambiado'), 2200);
  }
  if (n === 1) {
    s.querySelectorAll<HTMLElement>('.b').forEach((b) => { b.style.height = '0'; });
    requestAnimationFrame(() => setTimeout(() => s.querySelectorAll<HTMLElement>('.b').forEach((b, i) =>
      setTimeout(() => { b.style.height = b.dataset.h + '%'; }, i * 45)), 60));
  }
  if (n === 2) {
    s.querySelectorAll<HTMLElement>('.barra').forEach((b) => { b.style.width = '0'; });
    setTimeout(() => s.querySelectorAll<HTMLElement>('.barra').forEach((b, i) =>
      setTimeout(() => { b.style.width = b.dataset.w + '%'; }, i * 120)), 150);
    s.classList.toggle('revelado', revelado);
  }
  s.querySelectorAll<HTMLElement>('[data-contar]').forEach(contar);
  if (n === 5) nieve(s.querySelector('canvas.nieve')!);
  if (n === 6) { $<HTMLImageElement>('#imgPortada').src = portadaURL(); confeti(90); }
}

/** Cuenta desde 0 hasta la cifra (solo si es un número; los marcadores se dejan tal cual). */
function contar(el: HTMLElement) {
  const fin = Number(String(el.dataset.contar).replace(/\./g, ''));
  if (!Number.isFinite(fin)) return;
  const t0 = performance.now(), dur = 1600;
  const paso = (t: number) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(fin * e);
    if (k < 1 && el.closest('.activa')) requestAnimationFrame(paso); else el.textContent = fmt(fin);
  };
  requestAnimationFrame(paso);
}

/** Portada de la tarjeta: recorte cuadrado del último fotograma del túnel. */
let portadaCache = '';
function portadaURL() {
  const t = $<HTMLCanvasElement>('#tunel');
  if (t.width < 2) return portadaCache;
  const lado = Math.min(t.width, t.height), c = document.createElement('canvas');
  c.width = c.height = 860;
  c.getContext('2d')!.drawImage(t, (t.width - lado) / 2, (t.height - lado) / 2, lado, lado, 0, 0, 860, 860);
  return (portadaCache = c.toDataURL('image/jpeg', 0.9));
}

/** Dibuja la tarjeta a 1080×1920 y la descarga como PNG (mismo diseño que la página 7 de Canva). */
async function guardarTarjeta() {
  await document.fonts.ready;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const x = c.getContext('2d')!;
  const circ = (cx: number, cy: number, r: number, col: string) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
  x.fillStyle = '#FF5A4E'; x.fillRect(0, 0, 1080, 1920);
  circ(90, 130, 310, '#A98BFF'); circ(990, 70, 210, '#C6FF3D'); circ(50, 1850, 210, '#A98BFF');
  const img = new Image(); img.src = portadaURL(); await img.decode().catch(() => {});
  x.save(); x.beginPath(); x.roundRect(110, 120, 860, 860, 40); x.clip();
  x.fillStyle = '#12081F'; x.fillRect(110, 120, 860, 860);
  if (img.width) x.drawImage(img, 110, 120, 860, 860);
  x.restore();
  const txt = (t: string, px: number, py: number, size: number, col: string, font = 'Inter', peso = '800', alin: CanvasTextAlign = 'left') => {
    x.font = `${peso} ${size}px ${font}`; x.fillStyle = col; x.textAlign = alin; x.fillText(t, px, py);
  };
  txt('Top artistas', 110, 1080, 40, '#12081F'); txt('Top canciones', 570, 1080, 40, '#12081F');
  DATOS.artistas.forEach((a, i) => txt(`${i + 1}  ${a.nombre}`, 110, 1150 + i * 60, 44, '#FFF4E0'));
  DATOS.canciones.forEach((t, i) => txt(`${i + 1}  ${t}`, 570, 1150 + i * 60, 44, '#FFF4E0'));
  txt('Minutos escuchados', 110, 1520, 40, '#12081F'); txt('Género top', 570, 1520, 40, '#12081F');
  txt(DATOS.minutosTotales, 110, 1620, 88, '#FFF4E0', 'Anton', '400'); txt(DATOS.generoEstrella, 570, 1620, 88, '#FFF4E0', 'Anton', '400');
  txt(`REBOBINA ${DATOS.anioDesde}`, 110, 1830, 46, '#12081F', 'Anton', '400');
  txt('1r Màrqueting · Sagrat Cor', 970, 1828, 30, '#12081F', 'Inter', '800', 'right');
  const a = document.createElement('a');
  a.download = `rebobina${DATOS.anioDesde}_tarjeta_${VERSION}.png`; a.href = c.toDataURL('image/png'); a.click();
  console.log(`[${VERSION}] tarjeta guardada`);
}

/** Acción especial de cada pantalla (gesto o Espacio). */
function accion() {
  if (actual === 2 && !revelado) { revelado = true; secciones[2].classList.add('revelado'); confeti(60); }
  else if (actual === 5) confeti(180);
  else if (actual === 6) guardarTarjeta();
}

/* ---------- Confeti ---------- */
const cConf = $<HTMLCanvasElement>('#confeti'), xConf = cConf.getContext('2d')!;
let piezas: { x: number; y: number; vx: number; vy: number; r: number; c: string; g: number }[] = [];
function confeti(n: number) {
  const w = (cConf.width = marco.clientWidth * devicePixelRatio), h = (cConf.height = marco.clientHeight * devicePixelRatio);
  const cols = ['#C6FF3D', '#FF5A4E', '#A98BFF', '#FFF4E0'];
  for (let i = 0; i < n; i++) piezas.push({ x: w / 2, y: h * 0.45, vx: (Math.random() - .5) * w * .03, vy: -Math.random() * h * .025 - h * .005,
    r: (4 + Math.random() * 6) * devicePixelRatio, c: cols[i % 4], g: Math.random() * 6 });
  if (piezas.length === n) requestAnimationFrame(pintarConfeti);
}
function pintarConfeti() {
  xConf.clearRect(0, 0, cConf.width, cConf.height);
  piezas = piezas.filter((p) => p.y < cConf.height + 20);
  for (const p of piezas) {
    p.vy += cConf.height * 0.0006; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.g += 0.2;
    xConf.fillStyle = p.c; xConf.save(); xConf.translate(p.x, p.y); xConf.rotate(p.g);
    xConf.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); xConf.restore();
  }
  if (piezas.length) requestAnimationFrame(pintarConfeti);
}

/* ---------- Nieve (pantalla 6) ---------- */
let nieveViva = false;
function nieve(c: HTMLCanvasElement) {
  if (nieveViva) return; nieveViva = true;
  const x = c.getContext('2d')!;
  const copos = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 1, v: Math.random() * .0015 + .0007 }));
  const paso = () => {
    if (actual !== 5) { nieveViva = false; return; }
    c.width = c.clientWidth; c.height = c.clientHeight;
    x.fillStyle = 'rgba(255,244,224,.7)';
    for (const f of copos) { f.y += f.v; f.x += Math.sin(f.y * 20) * .0006; if (f.y > 1) f.y = 0;
      x.beginPath(); x.arc(f.x * c.width, f.y * c.height, f.r, 0, Math.PI * 2); x.fill(); }
    requestAnimationFrame(paso);
  };
  paso();
}

/* ---------- Teclado, ratón y toque ---------- */
addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).closest('#panel')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') ir(actual + 1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') ir(actual - 1);
  else if (e.key === ' ') { e.preventDefault(); accion(); }
  else if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : marco.requestFullscreen?.();
});
$('#pantallas').addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('button')) return;
  const r = marco.getBoundingClientRect();
  if (actual === 2 && !revelado && (e.target as HTMLElement).closest('.top1')) { accion(); return; }
  if (e.clientX - r.left < r.width / 3) ir(actual - 1); else ir(actual + 1);
});

/* ---------- Ajustes ---------- */
const panel = $('#panel');
$('#btnAjustes').onclick = () => panel.classList.toggle('abierto');
$<HTMLInputElement>('#selVel').oninput = (e) => { velBase = +(e.target as HTMLInputElement).value; tunel.velocidad = velBase; };
let velBase = 1;
$('#btnReiniciar').onclick = () => { revelado = false; secciones[2].classList.remove('revelado'); panel.classList.remove('abierto'); ir(0); };
const inFotos = $<HTMLInputElement>('#inFotos');
$('#btnFotos').onclick = () => inFotos.click();
inFotos.onchange = () => { if (inFotos.files?.length) tunel.usarFotos([...inFotos.files]); };
$<HTMLInputElement>('#chkCamara').onchange = (e) => { $('#camara').hidden = !(e.target as HTMLInputElement).checked || !camaraActiva; };

/* ---------- Gestos ---------- */
const REGION: Region = { x0: 0.12, x1: 0.88, y0: 0.08, y1: 0.8 };
const video = $<HTMLVideoElement>('#video');
const cEsq = $<HTMLCanvasElement>('#esqueleto'), xEsq = cEsq.getContext('2d')!;
const cursor = $('#cursor');
let camaraActiva = false;
let ultimaNav = 0;
let punoCerrado = false;

const hands = createHands({ video, numHands: 2, config: { pose: { experimental: false } }, onFrame: alFrame });

function navegar(d: number, t: number) {
  if (t - ultimaNav < 650) return;   // evita dobles pasos con un solo gesto
  ultimaNav = t; ir(actual + d);
}

function alFrame(f: GestureFrame) {
  for (const e of f.events) {
    if (e.name === 'swipe-left') navegar(+1, e.t);
    else if (e.name === 'swipe-right') navegar(-1, e.t);
    else if (e.name === 'fist' && e.phase === 'start') punoCerrado = true;
    else if (e.name === 'open' && e.phase === 'start' && punoCerrado) { punoCerrado = false; if (actual === 2) accion(); }
    else if ((e.name === 'clap' || (e.name === 'thumbs-up' && e.phase === 'start')) && actual >= 5) accion();
  }
  const h = f.hands[0];
  // cursor en pantalla
  if (h) {
    const p = toScreen(h.features.center, REGION);
    cursor.style.left = p.x * 100 + '%'; cursor.style.top = p.y * 100 + '%';
    cursor.classList.add('visible'); cursor.classList.toggle('cerrado', h.pose === 'fist' || h.pinch > 0.6);
    if (actual === 0) { tunel.giro = (p.x - 0.5) * 2.4; tunel.velocidad = velBase * (0.5 + Math.min(2.5, h.features.size * 6)); }
    if (actual === 1) resaltarMes(p.x);
  } else {
    cursor.classList.remove('visible');
    if (actual === 0) { tunel.giro += (0.25 - tunel.giro) * 0.05; tunel.velocidad = velBase; }
    if (actual === 1) resaltarMes(null);
  }
  // esqueleto sobre la vista de cámara
  if (!$('#camara').hidden) {
    cEsq.width = cEsq.clientWidth * devicePixelRatio; cEsq.height = cEsq.clientHeight * devicePixelRatio;
    for (const m of f.hands) drawHand(xEsq, m.landmarks, cEsq.width, cEsq.height, { color: '#C6FF3D', lineWidth: 2 * devicePixelRatio, jointRadius: 2 * devicePixelRatio });
  }
}

function resaltarMes(x: number | null) {
  const cont = secciones[1].querySelector('.barras')!, etq = $('#etqMes');
  const barras = [...cont.children] as HTMLElement[];
  if (x === null) { cont.classList.remove('foco'); barras.forEach((b) => b.classList.remove('on')); etq.textContent = `Mes pico: ${mesPico}`; return; }
  const r = marco.getBoundingClientRect(), rc = cont.getBoundingClientRect();
  const i = Math.max(0, Math.min(11, Math.floor(((r.left + x * r.width) - rc.left) / rc.width * 12)));
  cont.classList.add('foco'); barras.forEach((b, k) => b.classList.toggle('on', k === i));
  etq.textContent = `${MESES_LARGO[i]}: ${fmt(DATOS.minutosPorMes[i])} min`;
}
secciones[1].querySelector('.barras')!.addEventListener('pointermove', (e) => {
  const r = marco.getBoundingClientRect(); resaltarMes(((e as PointerEvent).clientX - r.left) / r.width);
});
secciones[1].querySelector('.barras')!.addEventListener('pointerleave', () => resaltarMes(null));

$('#btnGestos').addEventListener('click', async (e) => {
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
    aviso.textContent = 'No se pudo abrir la cámara. Usa las flechas o toca los lados de la pantalla.'; aviso.hidden = false;
  }
});

$('#btnTarjeta').addEventListener('click', (e) => { e.stopPropagation(); guardarTarjeta(); });

ir(0);

/* Ganchos para pruebas automáticas */
(window as any).__app = { ir, accion, guardarTarjeta, hands, syntheticHand, SYNTHETIC_POSES, get actual() { return actual; }, VERSION };
