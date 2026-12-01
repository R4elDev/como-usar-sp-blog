import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('out');
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? files(path.join(dir, e.name)) : path.join(dir, e.name)))).flat();
}
let count = 0;
for (const file of (await files(root)).filter(file => file.endsWith('.html'))) {
  const html = await readFile(file, 'utf8');
  for (const [, attr, value] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
    if (!value.startsWith('/') || value.startsWith('//')) continue;
    const relative = decodeURIComponent(value.split(/[?#]/)[0]);
    const target = path.resolve(root, '.' + relative + (relative.endsWith('/') ? 'index.html' : ''));
    assert(target.startsWith(root + path.sep), `Caminho inválido: ${value}`);
    assert((await stat(target)).isFile(), `Link quebrado: ${file}: ${attr}=${value}`);
    count++;
  }
  assert(!/<(?:img|script|iframe)[^>]+src="https?:/i.test(html), 'Recurso externo: ' + file);
}
const old = await readFile('out/adr/adr-005/index.html', 'utf8');
const replacement = await readFile('out/adr/adr-011/index.html', 'utf8');
assert(old.includes('href="/adr/adr-011/"'));
assert(replacement.includes('href="/adr/adr-005/"'));
console.log(`${count} referências locais válidas. ADR-005 e ADR-011 conectadas nos dois sentidos. Sem recursos externos embutidos.`);
