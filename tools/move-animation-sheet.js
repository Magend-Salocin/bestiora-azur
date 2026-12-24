// npm run move-sheet: draws every move animation at 6 moments into out/move-animations.png.
// One row per type, in TYPE_ANIMATIONS order; the left column shows the attacker (bottom left)
// and the target (top right) as boxes. Rendered in Node, without Electron.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

import { createFakeCanvas, installFakeDocument } from './fake-canvas.js';

installFakeDocument();
const { getColor, setActivePalette } = await import('../src/gfx/palette.js');
const { TYPE_ANIMATIONS } = await import('../src/battle/ui/move-animations.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'out', 'move-animations.png');
const FRAME_W = 160;
const FRAME_H = 104;
const MOMENTS = [0.1, 0.25, 0.4, 0.55, 0.7, 0.9];
const FROM = { x: 40, y: 72 };
const TO = { x: 120, y: 40 };
const SCALE = 2;

setActivePalette(process.argv[2] ?? 'classique');
const types = Object.keys(TYPE_ANIMATIONS);
const sheet = createFakeCanvas(FRAME_W * MOMENTS.length + MOMENTS.length - 1, FRAME_H * types.length + types.length - 1);
const ctx = sheet.getContext('2d');
ctx.fillStyle = '#ff00ff';
ctx.fillRect(0, 0, sheet.width, sheet.height);

types.forEach((type, row) => {
  MOMENTS.forEach((t, column) => {
    const frame = createFakeCanvas(FRAME_W, FRAME_H);
    const frameCtx = frame.getContext('2d');
    frameCtx.fillStyle = getColor(0);
    frameCtx.fillRect(0, 0, FRAME_W, FRAME_H);
    frameCtx.fillStyle = getColor(1);
    for (const center of [FROM, TO]) frameCtx.fillRect(center.x - 16, center.y - 16, 32, 32);
    TYPE_ANIMATIONS[type].draw(frameCtx, t, FROM, TO);
    ctx.drawImage(frame, column * (FRAME_W + 1), row * (FRAME_H + 1));
  });
});

const png = new PNG({ width: sheet.width * SCALE, height: sheet.height * SCALE });
for (let y = 0; y < png.height; y += 1) {
  for (let x = 0; x < png.width; x += 1) {
    const source = (Math.floor(y / SCALE) * sheet.width + Math.floor(x / SCALE)) * 4;
    png.data.set(sheet.data.slice(source, source + 4), (y * png.width + x) * 4);
  }
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, PNG.sync.write(png));
console.log(`${types.join(', ')}\n-> ${path.relative(ROOT, OUT)}`);
