import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';

// Manual import only. Build never reads the source repository.
const root = process.cwd();
const source = path.resolve(process.argv[2] || process.env.SOURCE_REPO || '../como-usar-sp');
const content = path.join(root, 'content');
const read = (file) => readFile(file, 'utf8');
const save = async (file, value) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, value, 'utf8');
};
const slug = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Reject accidental personal details before copying publishable text.
function validate(text) {
  if (/[A-Z]:[\\/](?:Users|dev)[\\/]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-[a-zA-Z0-9_-]{20,}/i.test(text)) {
    throw new Error('Texto contém possível dado pessoal ou segredo. Revise a origem antes do sync.');
  }
}
const postsRoot = path.join(source, 'build-in-public/posts');
const posts = (await readdir(postsRoot, { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name).sort();
for (const folder of posts) {
  if (!/^\d{2}-[a-z0-9-]+$/.test(folder)) throw new Error('Nome de pasta inválido: ' + folder);
  const text = await read(path.join(postsRoot, folder, 'post.md'));
  validate(text);
  await save(path.join(content, 'posts', folder, 'post.md'), text);
  for (const relative of ['', 'prints']) {
    const dir = path.join(postsRoot, folder, relative);
    const files = await readdir(dir).catch(error => { if (error.code === 'ENOENT') return []; throw error; });
    for (const file of files.filter(f => /\.png$/i.test(f))) {
      await copyFile(path.join(dir, file), path.join(content, 'posts', folder, file));
    }
  }
}
const decisions = await read(path.join(source, 'docs/decisoes.md'));
validate(decisions);
const sections = [...decisions.matchAll(/^## (ADR-\d{3})\s+[—–-]\s+(.+)\r?\n([\s\S]*?)(?=^## ADR-|$(?![\s\S]))/gm)];
if (!sections.length) throw new Error('Nenhuma ADR encontrada.');
for (const [, id, title, body] of sections) {
  await save(path.join(content, 'adrs', `${id.toLowerCase()}.md`), `# ${id} — ${title.trim()}\n\n${body.trim()}\n`);
}
const mapFile = path.join(content, 'dias.json');
let days;
try { days = JSON.parse(await read(mapFile)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
if (!days) {
  const readme = await read(path.join(source, 'README.md'));
  const rows = [...readme.matchAll(/^\| ([1-7]) \|[^|]+\| ([^|]+)\| ([^|]+)\|/gm)];
  if (rows.length !== 7) throw new Error('Cronograma de sete dias não encontrado.');
  days = Object.fromEntries(rows.map(([, number, title, summary]) => [number, { titulo: title.trim(), resumo: summary.trim(), posts: number === '1' ? posts : [] }]));
  await save(mapFile, JSON.stringify(days, null, 2) + '\n');
}
await mkdir(path.join(root, 'public'), { recursive: true });
await copyFile(path.join(source, 'build-in-public/assets/logo.png'), path.join(root, 'public/logo.png'));
console.log(`Sync concluído: ${posts.length} artigos, ${sections.length} ADRs. Mapa existente preservado; associe novos artigos em content/dias.json.`);
