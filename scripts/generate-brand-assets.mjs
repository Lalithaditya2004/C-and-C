import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = resolve(root, 'assets');
mkdirSync(assets, { recursive: true });

const hex = (value) => {
  const clean = value.replace('#', '');
  return [Number.parseInt(clean.slice(0, 2), 16), Number.parseInt(clean.slice(2, 4), 16), Number.parseInt(clean.slice(4, 6), 16), clean.length === 8 ? Number.parseInt(clean.slice(6, 8), 16) : 255];
};

function createCanvas(size, background) {
  const png = new PNG({ width: size, height: size });
  const color = hex(background);
  for (let index = 0; index < png.data.length; index += 4) {
    png.data[index] = color[0]; png.data[index + 1] = color[1]; png.data[index + 2] = color[2]; png.data[index + 3] = color[3];
  }
  return png;
}

function pixel(png, x, y, color) {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return;
  const index = (Math.floor(y) * png.width + Math.floor(x)) * 4;
  const [r, g, b, a] = color;
  const alpha = a / 255;
  png.data[index] = Math.round(r * alpha + png.data[index] * (1 - alpha));
  png.data[index + 1] = Math.round(g * alpha + png.data[index + 1] * (1 - alpha));
  png.data[index + 2] = Math.round(b * alpha + png.data[index + 2] * (1 - alpha));
  png.data[index + 3] = Math.min(255, a + Math.round(png.data[index + 3] * (1 - alpha)));
}

function circle(png, cx, cy, radius, color) {
  const parsed = hex(color);
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) pixel(png, x, y, parsed);
    }
  }
}

function roundedRect(png, x, y, width, height, radius, color) {
  const parsed = hex(color);
  for (let py = y; py < y + height; py += 1) {
    for (let px = x; px < x + width; px += 1) {
      const dx = Math.max(x + radius - px, 0, px - (x + width - radius - 1));
      const dy = Math.max(y + radius - py, 0, py - (y + height - radius - 1));
      if (dx * dx + dy * dy <= radius * radius) pixel(png, px, py, parsed);
    }
  }
}

function strokeCircle(png, cx, cy, radius, width, color) {
  circle(png, cx, cy, radius, color);
  circle(png, cx, cy, Math.max(0, radius - width), '#00000000');
  const clearRadius = Math.max(0, radius - width);
  for (let y = Math.floor(cy - clearRadius); y <= Math.ceil(cy + clearRadius); y += 1) {
    for (let x = Math.floor(cx - clearRadius); x <= Math.ceil(cx + clearRadius); x += 1) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= clearRadius ** 2) {
        const index = (y * png.width + x) * 4;
        png.data[index + 3] = 0;
      }
    }
  }
}

function line(png, x1, y1, x2, y2, width, color) {
  const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    circle(png, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, color);
  }
}

function drawLogo(png, scale = 1, offsetX = 0, offsetY = 0, withBackground = true) {
  const s = (value) => Math.round(value * scale);
  const ox = offsetX;
  const oy = offsetY;
  if (withBackground) {
    circle(png, ox + s(820), oy + s(170), s(250), '#7C3AED10');
    circle(png, ox + s(820), oy + s(170), s(170), '#EEF7FF');
  }
  roundedRect(png, ox + s(190), oy + s(190), s(644), s(644), s(150), '#FFFFFF');
  const terrain = ['#159ACA', '#447FD0', '#6D69D4', '#36A58B', '#7C67D8', '#2A91BF', '#4A8BC1', '#28A47F', '#A15CC1'];
  const cell = s(150); const gap = s(39); const start = s(248); const radius = s(42);
  terrain.forEach((color, index) => roundedRect(png, ox + start + (index % 3) * (cell + gap), oy + start + Math.floor(index / 3) * (cell + gap), cell, cell, radius, color));
  line(png, ox + s(210), oy + s(720), ox + s(210), oy + s(300), s(28), '#16A7D7');
  line(png, ox + s(210), oy + s(210), ox + s(350), oy + s(210), s(28), '#16A7D7');
  line(png, ox + s(674), oy + s(814), ox + s(724), oy + s(814), s(28), '#20A978');
  line(png, ox + s(814), oy + s(724), ox + s(814), oy + s(300), s(28), '#20A978');
  line(png, ox + s(323), oy + s(323), ox + s(512), oy + s(512), s(24), '#FFFFFFBB');
  line(png, ox + s(512), oy + s(512), ox + s(512), oy + s(701), s(24), '#FFFFFFBB');
  roundedRect(png, ox + s(278), oy + s(278), s(90), s(90), s(26), '#1F2937');
  roundedRect(png, ox + s(294), oy + s(294), s(58), s(58), s(15), '#159ACA');
  circle(png, ox + s(512), oy + s(512), s(76), '#F5A70A');
  circle(png, ox + s(512), oy + s(512), s(54), '#7C67D8');
  circle(png, ox + s(512), oy + s(701), s(45), '#1F2937');
  circle(png, ox + s(512), oy + s(701), s(29), '#28A47F');
}

function save(name, size, transparent, logoScale, offset) {
  const png = createCanvas(size, transparent ? '#00000000' : '#EEF3FA');
  drawLogo(png, logoScale, offset, offset, !transparent);
  writeFileSync(resolve(assets, name), PNG.sync.write(png));
}

save('icon.png', 1024, false, 1, 0);
save('adaptive-icon.png', 1024, true, 0.72, 143);
save('splash-icon.png', 1024, true, 0.68, 164);
save('favicon.png', 1024, false, 1, 0);

console.log('Generated Two Oceans: Logic Puzzle icon, adaptive icon, splash icon, and favicon.');
