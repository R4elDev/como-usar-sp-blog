import fs from 'node:fs';
import path from 'node:path';

type ImageInfo = { width: number; height: number; variants: { width: number; src: string }[] };
const images: Record<string, ImageInfo> = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.cache/images.json'), 'utf8'));
export const readingSizes = '(max-width: 768px) calc(100vw - 32px), 736px';
// The day grid has one, two, then three columns; safe-area may only reduce it.
export const cardSizes = '(max-width: 631px) calc(100vw - 32px), (max-width: 943px) calc((100vw - 56px) / 2), (max-width: 1152px) calc((100vw - 80px) / 3), 357px';
export function imageProps(src: string, sizes = readingSizes) {
  const info = images[src];
  if (!info) throw new Error(`Dimensões ausentes: ${src}`);
  return {
    src: info.variants.at(-1)?.src || src,
    width: info.width,
    height: info.height,
    ...(info.variants.length ? { srcSet: info.variants.map(v => `${v.src} ${v.width}w`).join(', '), sizes } : {}),
  };
}
