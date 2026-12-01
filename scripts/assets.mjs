import { readdir, mkdir, copyFile, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const manifest = JSON.parse(await readFile('public/responsive/manifest.json', 'utf8').catch(() => '{}'));
const images = {};
// Only local, committed content is used by dev/build.
for (const entry of await readdir('content/posts', { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const destination = path.join('public/posts', entry.name);
  await mkdir(destination, { recursive: true });
  for (const file of await readdir(path.join('content/posts', entry.name))) {
    if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
    const source = path.join('content/posts', entry.name, file);
    await copyFile(source, path.join(destination, file));
    const bytes = await readFile(source);
    const key = `/posts/${entry.name}/${file}`;
    const optimized = manifest[key];
    if (optimized && optimized.hash === createHash('sha256').update(bytes).digest('hex')) {
      for (const variant of optimized.variants) await stat(path.join('public', variant.src));
      images[key] = optimized;
    } else if (bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
      images[key] = { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), variants: [] };
      console.warn(`Imagem sem variantes atuais: ${key}. Rode node scripts/mobile-images.mjs localmente.`);
    } else throw new Error(`Gere as dimensões/variantes desta imagem com node scripts/mobile-images.mjs: ${key}`);
  }
}
await mkdir('.cache', { recursive: true });
await writeFile('.cache/images.json', JSON.stringify(images));
