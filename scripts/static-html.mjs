import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// This reading-only export uses native anchors and server components. Hydration
// would download React/Next without adding behavior. Keep independently loaded
// animation scripts intact; only Next's runtime and flight data are removed.
async function files(directory) {
  return (await Promise.all((await readdir(directory, { withFileTypes: true })).map(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : file;
  }))).flat();
}
for (const file of [...await files('app'), ...await files('lib')].filter(f => /\.[jt]sx?$/.test(f))) {
  const source = await readFile(file, 'utf8');
  if (/^[\s;]*['"]use client['"]/m.test(source) || /from\s+['"]next\/(?:link|script)['"]/.test(source)) {
    throw new Error(`Rever export sem hidratação antes de introduzir comportamento cliente: ${file}`);
  }
}
let count = 0;
for (const file of (await files('out')).filter(f => f.endsWith('.html'))) {
  const html = await readFile(file, 'utf8');
  const result = html
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, body) =>
      /\bsrc="\/_next\//.test(attrs) || /\bid="_R_"/.test(attrs) || /^\s*\(?self\.__next_f/.test(body) ? '' : tag)
    .replace(/<link\b[^>]*>/gi, tag => /\bhref="\/_next\/[^\"]+\.js"/.test(tag) ? '' : tag);
  if (/self\.__next_f|<script[^>]+src="\/_next\//.test(result)) throw new Error('Formato Next desconhecido: ' + file);
  await writeFile(file, result);
  count++;
}
console.log(`${count} páginas exportadas sem hidratação desnecessária.`);
