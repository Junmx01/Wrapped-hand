# REBOBINA 2026 · v0.3.1

Presentación en directo (16:9, proyector) del año musical de Junjie, controlada con gestos de la mano por la cámara del portátil y siempre también con teclado. Diseño Gráfico, 1r Màrqueting.

Pantallas: 0 portada (túnel de fotos) · 1 minutos · 2 artista n.º 1 · 3 personalidad · 4 clímax 3D (carátulas en abanico y disco flotando en la mano, con la Cara B) · 5 tarjeta resumen con insignias.

## Controles

Sirve cualquier mano, izquierda o derecha. Se sigue la mano más grande del encuadre; las manos muy pequeñas se ignoran (Ajustes › Tamaño mínimo de mano).

| Acción | Gesto | Teclado / mando |
|---|---|---|
| Siguiente (en el clímax: siguiente paso) | Pulgar arriba mantenido ~0,6 s (se llena un anillo) | → · Espacio · AvPág |
| Anterior | — | ← · RePág |
| Revelar (artista n.º 1, abrir las carátulas) | Puño y luego abrir la mano | R |
| Elegir mes / carátula, mover el disco | Mano abierta | ratón |
| Dar la vuelta al disco (Cara A ↔ Cara B, cambia la música) | Girar la mano: palma = Cara B, dorso = Cara A | B |
| Música on/off | — | M |
| Guardar tarjeta (PNG 1080×1920) | — | S · botón «Guardar tarjeta» |
| Pantalla completa · volver al inicio · cerrar Ajustes | — | F · 0 · Esc |

En móvil (sin cámara) se avanza tocando los dos tercios derechos.

## Ficheros personales

No están en el repositorio. Se cargan en Ajustes › Ficheros locales y se guardan solo en ese navegador (IndexedDB): portada, fotos del túnel, carátulas de las 5 canciones (en orden de nombre) y la canción de la Cara B (mp3/m4a) y, opcional, la de la Cara A, con título y artista.

Ajustes también tiene: estilo de la mano en pantalla (contorno / rellena / oculta) y manos a detectar (1 por defecto: más rápido). Quien abra la web sin cargarlos ve carátulas tipográficas.

Los datos (minutos, artistas, canciones, personalidad, insignias) están en `src/datos.ts`.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/ (base relativa: funciona en cualquier subcarpeta)
```

## Publicación

Web: https://junmx01.github.io/Wrapped-hand/

Cada push a `main` la vuelve a publicar sola (GitHub Actions, `.github/workflows/pages.yml`): hace `npm ci` y `npm run build` y sube `dist/`. En el repositorio, Settings › Pages › Source tiene que estar en «GitHub Actions».

## Créditos

- Gestos: [open-source-hands](https://github.com/abouchedidxcode/open-source-hands) (MIT), en `src/hand-gesture-kit/`, con MediaPipe Hand Landmarker (Apache 2.0).
- 3D: three.js (MIT). Tipografías: Anton e Inter (OFL), vía @fontsource.
