# REBOBINA 2026 · v0.2.0

Resumen del año en formato story (portada con túnel de fotos + 5 pantallas + tarjeta resumen final), controlado con gestos de la mano por la cámara, con teclado, ratón o toque. Diseño Gráfico, 1r Màrqueting.

## Controles

| Acción | Gesto | Sin cámara |
|---|---|---|
| Siguiente pantalla | Deslizar la mano a la izquierda | → · tocar los dos tercios derechos |
| Pantalla anterior | Deslizar la mano a la derecha | ← · tocar el tercio izquierdo |
| Portada: girar y acelerar el túnel | Mover la mano a los lados · acercarla a la cámara | Ajustes › Velocidad |
| Pantalla 2: ver los minutos de cada mes | Mover la mano por encima de las barras | Pasar el ratón por las barras |
| Pantalla 3: revelar el artista n.º 1 | Cerrar el puño y abrirlo | Espacio · clic en el nombre |
| Pantalla 6: confeti | Aplaudir o pulgar arriba | Espacio |
| Tarjeta final: guardar PNG 1080×1920 | Aplaudir o pulgar arriba | Espacio · botón «Guardar tarjeta» |
| Pantalla completa | — | F |

La cámara se activa con el botón «Activar gestos» de la portada. El vídeo se procesa en el navegador y no sale del dispositivo. Necesita https o localhost (GitHub Pages ya es https).

## Cambiar los datos

Todo está en `src/datos.ts`: minutos, minutos por mes, artistas y horas, canciones, género, personalidad y fotos del túnel. La portada de la tarjeta final es un fotograma del túnel. Los valores entre corchetes son marcadores.

Fotos del túnel: copiarlas a `public/fotos/` y poner las rutas en `fotos: ['fotos/01.jpg', …]`. Para probar sin tocar el código: Ajustes › «Cargar fotos del túnel…» (solo en ese navegador, no se suben).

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
