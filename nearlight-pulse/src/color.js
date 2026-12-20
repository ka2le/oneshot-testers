// Colour helpers and the lane palettes.

export const LANES = {
  4: ['#ff6f91', '#ffc65c', '#4fe0ff', '#a98bff'],
  6: ['#ff6f91', '#ff9d5c', '#ffd95c', '#5ce8ff', '#6f9bff', '#b98bff'],
};

export function rgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function mix(hex, other, amount) {
  const a = rgb(hex), b = rgb(other);
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * amount));
  return `#${c.map(x => x.toString(16).padStart(2, '0')).join('')}`;
}

export function rgba(hex, alpha) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

// A soft round glow drawn once per colour and reused as a sprite.
const sprites = new Map();
export function glow(hex, size = 96) {
  const key = `${hex}/${size}`;
  if (sprites.has(key)) return sprites.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, rgba(mix(hex, '#ffffff', 0.35), 1));
  g.addColorStop(0.22, rgba(hex, 0.62));
  g.addColorStop(0.55, rgba(hex, 0.16));
  g.addColorStop(1, rgba(hex, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  sprites.set(key, canvas);
  return canvas;
}
