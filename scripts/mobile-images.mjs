import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { withBrowser } from './mobile-browser.mjs';

// Run locally after changing artwork. Generated WebP files are shipped with the
// repository; Netlify needs neither Chrome nor a native image dependency.
const manifest = {};
await withBrowser(async ({ evaluate }) => {
  for (const folder of await readdir('content/posts', { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    for (const file of await readdir(`content/posts/${folder.name}`)) {
      if (!/\.(png|jpe?g|webp)$/i.test(file)) continue;
      const bytes = await readFile(`content/posts/${folder.name}/${file}`);
      const mime = /\.png$/i.test(file) ? 'image/png' : /\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg';
      const data = `data:${mime};base64,${bytes.toString('base64')}`;
      const result = await evaluate(`(async()=>{
        const img = new Image(); img.src=${JSON.stringify(data)}; await img.decode();
        const widths=[...new Set([480,800,img.naturalWidth].filter(w=>w<=img.naturalWidth))].sort((a,b)=>a-b);
        return {width:img.naturalWidth,height:img.naturalHeight,variants:widths.map(width=>{
          const canvas=document.createElement('canvas');canvas.width=width;canvas.height=Math.round(width*img.naturalHeight/img.naturalWidth);
          const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,canvas.width,canvas.height);
          return {width,data:canvas.toDataURL('image/webp',.94)};
        })};
      })()`);
      const destination = `public/responsive/${folder.name}`;
      await mkdir(destination, { recursive: true });
      const variants = [];
      for (const variant of result.variants) {
        if (!variant.data.startsWith('data:image/webp;base64,')) throw new Error('Chrome não codificou WebP');
        const name = `${file}-${variant.width}.webp`;
        const encoded = Buffer.from(variant.data.split(',')[1], 'base64');
        await writeFile(`${destination}/${name}`, encoded);
        variants.push({ width: variant.width, src: `/responsive/${folder.name}/${name}`, bytes: encoded.length });
      }
      manifest[`/posts/${folder.name}/${file}`] = { hash: createHash('sha256').update(bytes).digest('hex'), width: result.width, height: result.height, variants };
      console.log(`${folder.name}/${file}: ${bytes.length} B → ${variants.map(v=>`${v.width}px ${v.bytes} B`).join(', ')}`);
    }
  }
});
await mkdir('public/responsive', { recursive: true });
await writeFile('public/responsive/manifest.json', JSON.stringify(manifest, null, 2));
