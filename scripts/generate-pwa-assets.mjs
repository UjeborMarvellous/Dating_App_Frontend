import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'public', 'icons', 'source.png');
const out = path.join(root, 'public', 'icons');

await fs.mkdir(out, { recursive: true });

const opaqueBg = { r: 0, g: 0, b: 0, alpha: 1 };
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

function circleMaskSvg(size) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
}

// Circular icon with transparent corners — used everywhere the OS doesn't apply its own mask.
async function writeCircle(size, filename) {
  const base = await sharp(src)
    .resize(size, size, { fit: 'contain', background: opaqueBg })
    .png()
    .toBuffer();
  await sharp(base)
    .composite([{ input: circleMaskSvg(size), blend: 'dest-in' }])
    .png()
    .toFile(path.join(out, filename));
}

// Maskable icon — Android adaptive icons apply their own mask, so we keep a full
// square with the lotus padded into the 80% safe zone on solid #000.
async function writeMaskable(size, filename, safePct = 0.8) {
  const inner = Math.round(size * safePct);
  const lotus = await sharp(src)
    .resize(inner, inner, { fit: 'contain', background: opaqueBg })
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: opaqueBg },
  })
    .composite([{ input: lotus, gravity: 'center' }])
    .png()
    .toFile(path.join(out, filename));
}

await writeCircle(192, 'icon-192.png');
await writeCircle(512, 'icon-512.png');
await writeMaskable(512, 'icon-maskable-512.png', 0.8);
await writeCircle(180, 'apple-touch-icon.png');

// favicon.ico — circular 32x32 PNG payload wrapped in an ICO container.
const png32Square = await sharp(src)
  .resize(32, 32, { fit: 'contain', background: opaqueBg })
  .png()
  .toBuffer();
const png32 = await sharp(png32Square)
  .composite([{ input: circleMaskSvg(32), blend: 'dest-in' }])
  .png()
  .toBuffer();

function pngToIco(pngBuffer) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = icon
  header.writeUInt16LE(1, 4); // count
  const entry = Buffer.alloc(16);
  entry.writeUInt8(32, 0); // width
  entry.writeUInt8(32, 1); // height
  entry.writeUInt8(0, 2);  // color palette
  entry.writeUInt8(0, 3);  // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuffer.length, 8); // size
  entry.writeUInt32LE(6 + 16, 12); // offset
  return Buffer.concat([header, entry, pngBuffer]);
}

await fs.writeFile(path.join(out, 'favicon.ico'), pngToIco(png32));

console.log('Generated PWA assets:');
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.ico']) {
  const st = await fs.stat(path.join(out, f));
  console.log(`  ${f}  ${st.size} bytes`);
}
