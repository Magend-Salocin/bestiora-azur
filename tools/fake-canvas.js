// Minimal 2D canvas for Node: enough for the battle effect animations
// (fillStyle, fillRect, drawImage, createImageData, putImageData).
// installFakeDocument() makes createCanvas() from src/gfx/bitmap.js work outside the browser.

function parseColor(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

export function createFakeCanvas(width, height) {
  const canvas = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  const setPixel = (x, y, r, g, b) => {
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const offset = (y * canvas.width + x) * 4;
    canvas.data.set([r, g, b, 255], offset);
  };
  const context = {
    fillStyle: '#000000',
    fillCount: 0,
    fillRect(x, y, w, h) {
      const [r, g, b] = parseColor(this.fillStyle);
      const left = Math.round(x);
      const top = Math.round(y);
      for (let dy = 0; dy < Math.round(h); dy += 1) {
        for (let dx = 0; dx < Math.round(w); dx += 1) setPixel(left + dx, top + dy, r, g, b);
      }
      this.fillCount += 1;
    },
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(image, x, y) {
      for (let dy = 0; dy < image.height; dy += 1) {
        for (let dx = 0; dx < image.width; dx += 1) {
          const offset = (dy * image.width + dx) * 4;
          if (image.data[offset + 3] > 0) setPixel(x + dx, y + dy, ...image.data.slice(offset, offset + 3));
        }
      }
    },
    drawImage(source, ...args) {
      const [sx, sy, sw, sh, dx, dy] = args.length === 2
        ? [0, 0, source.width, source.height, ...args]
        : args;
      for (let y = 0; y < sh; y += 1) {
        for (let x = 0; x < sw; x += 1) {
          const offset = ((sy + y) * source.width + sx + x) * 4;
          if (source.data[offset + 3] > 0) setPixel(Math.round(dx) + x, Math.round(dy) + y, ...source.data.slice(offset, offset + 3));
        }
      }
      this.fillCount += 1;
    },
  };
  canvas.getContext = () => context;
  return canvas;
}

export function installFakeDocument() {
  globalThis.document ??= { createElement: () => createFakeCanvas(1, 1) };
  const previous = globalThis.document.createElement;
  globalThis.document.createElement = (tag) => {
    if (tag !== 'canvas') return previous(tag);
    // Width and height are set after creation: resize the buffer on first getContext.
    const canvas = createFakeCanvas(1, 1);
    const getContext = canvas.getContext;
    canvas.getContext = () => {
      if (canvas.data.length !== canvas.width * canvas.height * 4) canvas.data = new Uint8ClampedArray(canvas.width * canvas.height * 4);
      return getContext();
    };
    return canvas;
  };
}
