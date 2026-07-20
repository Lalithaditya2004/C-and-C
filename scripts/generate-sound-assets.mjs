import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'assets', 'sounds');
const sampleRate = 44_100;
mkdirSync(output, { recursive: true });

function writeWav(name, duration, synth) {
  const sampleCount = Math.floor(sampleRate * duration);
  const dataSize = sampleCount * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let index = 0; index < sampleCount; index += 1) {
    const time = index / sampleRate;
    const value = Math.max(-1, Math.min(1, synth(time, duration)));
    buffer.writeInt16LE(Math.round(value * 32_767), 44 + index * 2);
  }
  writeFileSync(join(output, name), buffer);
}

const smoothEnvelope = (time, duration, attack = 0.012) => Math.min(1, time / attack) * Math.pow(Math.max(0, 1 - time / duration), 2.4);

writeWav('marker-step.wav', 0.105, (time, duration) => {
  const frequency = 360 - 105 * (time / duration);
  const tone = Math.sin(Math.PI * 2 * frequency * time) + 0.22 * Math.sin(Math.PI * 4 * frequency * time);
  return tone * smoothEnvelope(time, duration, 0.006) * 0.22;
});

writeWav('continent-found.wav', 0.68, (time, duration) => {
  const notes = [523.25, 659.25, 783.99];
  const shimmer = notes.reduce((sum, frequency, index) => {
    const local = time - index * 0.075;
    if (local < 0) return sum;
    const envelope = Math.min(1, local / 0.018) * Math.exp(-local * 4.3);
    return sum + Math.sin(Math.PI * 2 * frequency * local) * envelope;
  }, 0);
  const sparkle = Math.sin(Math.PI * 2 * (1_120 + time * 420) * time) * Math.exp(-time * 6.5);
  return (shimmer * 0.18 + sparkle * 0.045) * Math.min(1, (duration - time) / 0.08);
});

writeWav('blocked-step.wav', 0.16, (time, duration) => {
  const frequency = 145 - 38 * (time / duration);
  return Math.sin(Math.PI * 2 * frequency * time) * smoothEnvelope(time, duration, 0.004) * 0.2;
});

console.log(`Generated original gameplay sounds in ${output}`);
