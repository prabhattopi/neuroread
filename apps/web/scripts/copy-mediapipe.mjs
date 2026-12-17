import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(__dirname, '../node_modules/@mediapipe/tasks-vision/wasm');
const destDir = resolve(__dirname, '../public/mediapipe/wasm');

if (existsSync(srcDir)) {
  mkdirSync(destDir, { recursive: true });
  for (const file of readdirSync(srcDir)) {
    copyFileSync(resolve(srcDir, file), resolve(destDir, file));
  }
}
