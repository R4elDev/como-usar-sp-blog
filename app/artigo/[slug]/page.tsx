import { notFound } from 'next/navigation';
import { imageProps } from '../../../lib/images';
import { posts, dayNumber, markdown } from '../../../lib/content';
export const dynamicParams = false;
export function generateStaticParams() { return posts.map(post => ({ slug: post.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; return { title: posts.find(post => post.slug === slug)?.title }; }
export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = posts.findIndex(post => post.slug === slug);
  const post = posts[index];
  if (!post) notFound();
  return <><nav className="breadcrumbs" aria-label="Navegação"><a href="/">Início</a><span>/</span><a href={`/dia/${dayNumber(post.day)}/`}>Dia {dayNumber(post.day)}</a><span>/ Artigo</span></nav><article className="reading"><header className="page-heading"><p className="eyebrow">Build in Public · Dia {dayNumber(post.day)}</p><h1>{post.title}</h1></header>{post.images[0] && <a className="image-original article-cover" href={`/posts/${slug}/${post.images[0]}`} aria-label="Abrir capa original para ampliar"><img {...imageProps(`/posts/${slug}/${post.images[0]}`)} alt={`Capa: ${post.title}`} fetchPriority="high"/></a>}<div className="prose" dangerouslySetInnerHTML={{ __html: markdown(post.body, `/posts/${slug}`) }}/>{post.images.slice(1).filter(file => !post.body.includes(file)).map(file => <figure key={file}><a className="image-original" href={`/posts/${slug}/${file}`} aria-label="Abrir registro original para ampliar"><img {...imageProps(`/posts/${slug}/${file}`)} alt={`Registro visual do artigo ${post.title}`} loading="lazy" decoding="async"/></a><figcaption>Registro do desenvolvimento · Dia {dayNumber(post.day)}</figcaption></figure>)}</article><nav className="pagination" aria-label="Artigos"><div>{posts[index - 1] && <a href={`/artigo/${posts[index - 1].slug}/`}>Anterior: {posts[index - 1].title}</a>}</div><div>{posts[index + 1] && <a href={`/artigo/${posts[index + 1].slug}/`}>Próximo: {posts[index + 1].title}</a>}</div></nav></>;
}
