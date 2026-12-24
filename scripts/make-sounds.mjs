// 알람음 wav 를 만든다. 소리를 바꾸고 싶을 때만 다시 실행: node scripts/make-sounds.mjs
import { writeFileSync } from 'node:fs';
const rate = 22050;
const tones = {
  // [주파수, 시작, 길이] 를 한 마디(초)마다 반복
  'bell.wav': { bar: 2, notes: [[880, 0, 1.6], [1320, 0.02, 1.2], [1760, 0.04, 0.8]] },
  'chime.wav': { bar: 2.4, notes: [[659, 0, 0.8], [784, 0.4, 0.8], [988, 0.8, 0.8], [1319, 1.2, 1.1]] },
  'beep.wav': { bar: 1, notes: [[1000, 0, 0.12], [1000, 0.2, 0.12], [1000, 0.4, 0.12]] },
};
for (const [file, { bar, notes }] of Object.entries(tones)) {
  const seconds = bar * Math.floor(24 / bar);
  const pcm = Buffer.alloc(Math.round(rate * seconds) * 2);
  for (let i = 0; i < pcm.length / 2; i++) {
    const t = (i / rate) % bar;
    let v = 0;
    for (const [hz, start, len] of notes) {
      const u = t - start;
      if (u < 0 || u > len) continue;
      v += Math.sin(2 * Math.PI * hz * u) * Math.min(1, u / 0.005) * Math.min(1, (len - u) / 0.02) * (file === 'beep.wav' ? 1 : Math.exp(-2.5 * u));
    }
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * 0.6)) * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(new URL(`../assets/sounds/${file}`, import.meta.url), Buffer.concat([h, pcm]));
}
