import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, utimesSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const target = join(root, 'public', 'wasm');

if (!existsSync(source)) {
  console.error('The MediaPipe wasm folder was not found. Run npm install first.');
  process.exit(1);
}

function upToDate(from, to) {
  if (!existsSync(to)) return false;
  const a = statSync(from);
  const b = statSync(to);
  return a.size === b.size && Math.floor(a.mtimeMs) === Math.floor(b.mtimeMs);
}

function sync(from, to) {
  mkdirSync(to, { recursive: true });
  const names = new Set(readdirSync(from));
  for (const name of readdirSync(to)) {
    if (!names.has(name)) rmSync(join(to, name), { recursive: true, force: true });
  }
  for (const name of names) {
    const fromPath = join(from, name);
    const toPath = join(to, name);
    if (statSync(fromPath).isDirectory()) {
      sync(fromPath, toPath);
    } else if (!upToDate(fromPath, toPath)) {
      copyFileSync(fromPath, toPath);
      const stat = statSync(fromPath);
      utimesSync(toPath, stat.atime, stat.mtime);
    }
  }
}

sync(source, target);