import { createRequire } from 'node:module';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const targets = new Map([
  ['icon.png', 1024],
  ['adaptive-icon.png', 1024],
  ['splash-icon.png', 512],
  ['favicon.png', 256],
  ['continental-connect-icon.png', 1024],
]);

function centeredSquareResize(source, targetSize) {
  const cropSize = Math.min(source.width, source.height);
  const cropX = (source.width - cropSize) / 2;
  const cropY = (source.height - cropSize) / 2;
  const output = new PNG({ width: targetSize, height: targetSize });

  for (let y = 0; y < targetSize; y += 1) {
    const sourceY = cropY + ((y + 0.5) * cropSize) / targetSize - 0.5;
    const y0 = Math.max(0, Math.floor(sourceY));
    const y1 = Math.min(source.height - 1, y0 + 1);
    const yWeight = sourceY - Math.floor(sourceY);

    for (let x = 0; x < targetSize; x += 1) {
      const sourceX = cropX + ((x + 0.5) * cropSize) / targetSize - 0.5;
      const x0 = Math.max(0, Math.floor(sourceX));
      const x1 = Math.min(source.width - 1, x0 + 1);
      const xWeight = sourceX - Math.floor(sourceX);
      const outputOffset = (y * targetSize + x) * 4;
      const topLeft = (y0 * source.width + x0) * 4;
      const topRight = (y0 * source.width + x1) * 4;
      const bottomLeft = (y1 * source.width + x0) * 4;
      const bottomRight = (y1 * source.width + x1) * 4;

      for (let channel = 0; channel < 4; channel += 1) {
        const top = source.data[topLeft + channel] * (1 - xWeight)
          + source.data[topRight + channel] * xWeight;
        const bottom = source.data[bottomLeft + channel] * (1 - xWeight)
          + source.data[bottomRight + channel] * xWeight;
        output.data[outputOffset + channel] = Math.round(
          top * (1 - yWeight) + bottom * yWeight,
        );
      }
    }
  }

  return output;
}

for (const [name, targetSize] of targets) {
  const path = resolve(root, 'assets', name);
  const source = PNG.sync.read(readFileSync(path));
  const output = centeredSquareResize(source, targetSize);
  writeFileSync(path, PNG.sync.write(output, {
    deflateLevel: 9,
    deflateStrategy: 3,
    filterType: -1,
  }));
  const sizeKb = Math.round(statSync(path).size / 1024);
  console.log(`${name}: ${source.width}x${source.height} -> ${targetSize}x${targetSize} (${sizeKb} KB)`);
}
