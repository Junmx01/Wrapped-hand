// Copia el runtime wasm de MediaPipe a public/wasm (el modelo ya está en public/models).
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origen = join(raiz, 'node_modules/@mediapipe/tasks-vision/wasm');
const destino = join(raiz, 'public/wasm');
if (!existsSync(origen)) { console.error('Falta node_modules. Ejecuta npm install.'); process.exit(1); }
mkdirSync(destino, { recursive: true });
for (const f of readdirSync(origen)) cpSync(join(origen, f), join(destino, f));
console.log('wasm de MediaPipe copiado a public/wasm');
