import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { imageProps } from './images.ts';

export type Day = { numero: number; titulo: string; resumo: string; posts: string[] };
export type Post = { slug: string; title: string; body: string; day: number; images: string[] };
export type Adr = { slug: string; id: string; title: string; day: number; fields: { name: string; text: string }[] };
const content = path.join(process.cwd(), 'content');
const read = (file: string) => fs.readFileSync(file, 'utf8');
export const dayNumber = (day: number) => String(day).padStart(2, '0');
export const days: Day[] = Object.entries(JSON.parse(read(path.join(content, 'dias.json')))).map(([numero, value]) => ({ numero: Number(numero), ...(value as Omit<Day, 'numero'>) })).sort((a, b) => a.numero - b.numero);
export const posts: Post[] = days.flatMap(day => day.posts.map(slug => {
  if (!/^\d{2}-[a-z0-9-]+$/.test(slug)) throw new Error('Pasta de artigo inválida');
  const directory = path.join(content, 'posts', slug);
  const source = read(path.join(directory, 'post.md')).trim();
  const firstLine = source.split(/\r?\n/)[0];
  return { slug, title: firstLine.replace(/^#+\s*/, ''), body: source.slice(firstLine.length).trim(), day: day.numero, images: fs.readdirSync(directory).filter(file => /\.(png|jpe?g|webp)$/i.test(file)).sort((a, b) => Number(!a.startsWith('capa.')) - Number(!b.startsWith('capa.'))) };
}));
export const adrs: Adr[] = fs.readdirSync(path.join(content, 'adrs')).filter(file => file.endsWith('.md')).sort().map(file => {
  const source = read(path.join(content, 'adrs', file));
  const heading = source.match(/^#{1,2}\s+(ADR-\d{3})\s+[—–-]\s+(.+)/m);
  if (!heading) throw new Error('Título inválido: ' + file);
  const fields = [...source.matchAll(/^- \*\*([^*]+?):\*\*\s*([\s\S]*?)(?=^- \*\*|$(?![\s\S]))/gm)].map(([, name, text]) => ({ name, text: text.trim() }));
  const date = fields.find(field => field.name === 'Data')?.text.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!date) throw new Error('Data ausente em ' + file);
  const day = Math.round((Date.UTC(+date[3], +date[2] - 1, +date[1]) - Date.UTC(2026, 10, 30)) / 86400000) + 1;
  if (day < 1 || day > 7) throw new Error('ADR fora dos sete dias: ' + file);
  return { slug: file.replace(/\.md$/, ''), id: heading[1], title: heading[2], day, fields };
});

export function markdown(text: string, assetBase = '') {
  // Plain ADR references become local links; existing links and code stay intact.
  const renderer = new marked.Renderer();
  let insideLink = false;
  renderer.link = function(token) {
    insideLink = true;
    try { return marked.Renderer.prototype.link.call(this, token); }
    finally { insideLink = false; }
  };
  renderer.text = function(token) {
    if ('tokens' in token && token.tokens) return this.parser.parseInline(token.tokens);
    if (insideLink) return token.text;
    return token.text.replace(/\bADR-\d{3}\b/g, id => adrs.some(adr => adr.id === id) ? `<a href="/adr/${id.toLowerCase()}/">${id}</a>` : id);
  };
  const html = marked.parse(text, { async: false, renderer });
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'srcset', 'sizes', 'width', 'height', 'alt', 'loading', 'decoding'], code: ['class'], pre: ['tabindex', 'role', 'aria-label'], table: ['tabindex', 'role', 'aria-label'] },
    allowedSchemes: ['https', 'http'],
    allowProtocolRelative: false,
    transformTags: {
      pre: () => ({ tagName: 'pre', attribs: { tabindex: '0', role: 'region', 'aria-label': 'Código com rolagem horizontal' } }),
      table: () => ({ tagName: 'table', attribs: { tabindex: '0', role: 'table', 'aria-label': 'Tabela com rolagem horizontal' } }),
      img: (_tag, attrs) => {
        const src = attrs.src || '';
        const local = /^(?:prints\/)?([a-zA-Z0-9._-]+\.(?:png|jpe?g|webp))$/i.exec(src);
        const safe = local && assetBase ? `${assetBase}/${local[1]}` : src.startsWith('/posts/') && !src.includes('..') ? src : '';
        const props = safe ? imageProps(safe) : null;
        return { tagName: 'img', attribs: { src: props?.src || '', ...(props ? { width: String(props.width), height: String(props.height), ...(props.srcSet ? { srcset: props.srcSet, sizes: props.sizes! } : {}) } : {}), alt: attrs.alt || 'Imagem do registro de desenvolvimento', loading: 'lazy', decoding: 'async' } };
      },
    },
    exclusiveFilter: frame => frame.tag === 'img' && !frame.attribs.src,
  });
}
