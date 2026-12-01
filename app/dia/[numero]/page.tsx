import { notFound } from 'next/navigation';
import { imageProps, cardSizes } from '../../../lib/images';
import { days, posts, adrs, dayNumber } from '../../../lib/content';
export const dynamicParams = false;
export function generateStaticParams() { return days.map(day => ({ numero: dayNumber(day.numero) })); }
export async function generateMetadata({ params }: { params: Promise<{ numero: string }> }) { const { numero } = await params; return { title: `Dia ${numero}` }; }
export default async function DayPage({ params }: { params: Promise<{ numero: string }> }) {
  const { numero } = await params;
  const day = days.find(day => dayNumber(day.numero) === numero);
  if (!day) notFound();
  const articles = posts.filter(post => post.day === day.numero);
  const decisions = adrs.filter(adr => adr.day === day.numero);
  return <><nav className="breadcrumbs" aria-label="Navegação"><a href="/">Os sete dias</a><span>/ Dia {numero}</span></nav><section className="page-heading"><p className="eyebrow">Dia {numero} · {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 10, 29 + day.numero)))}</p><h1>{day.titulo}</h1><p className="intro">{day.resumo}</p></section><section aria-labelledby="artigos"><h2 id="artigos">Artigos <span className="number">{articles.length}</span></h2>{articles.length ? <div className="post-grid">{articles.map((post, index) => <a className="post-card" key={post.slug} href={`/artigo/${post.slug}/`}>{post.images[0] && <img {...imageProps(`/posts/${post.slug}/${post.images[0]}`, cardSizes)} alt={`Capa do artigo: ${post.title}`} loading={index < 3 ? "eager" : "lazy"} decoding="async"/>}<div><p className="eyebrow">Dia {numero}</p><h3>{post.title}</h3><span className="text-link">Ler artigo</span></div></a>)}</div> : <p className="empty">Em breve. Os artigos deste dia serão registrados aqui.</p>}</section><section className="decisions" aria-labelledby="decisoes"><h2 id="decisoes">Decisões de arquitetura <span className="number">{decisions.length}</span></h2><p>ADRs registram o contexto, a escolha e as consequências de cada decisão.</p>{decisions.length ? <ul className="adr-list">{decisions.map(adr => <li key={adr.slug}><a href={`/adr/${adr.slug}/`}><span className="eyebrow">{adr.id}</span><span>{adr.title}</span><span className="text-link">Ler decisão</span></a></li>)}</ul> : <p className="empty">Em breve. Ainda não há ADRs neste dia.</p>}</section><nav className="pagination" aria-label="Outros dias">{day.numero > 1 ? <a href={`/dia/${dayNumber(day.numero - 1)}/`}>Dia {dayNumber(day.numero - 1)}</a> : <span/>}{day.numero < 7 && <a href={`/dia/${dayNumber(day.numero + 1)}/`}>Dia {dayNumber(day.numero + 1)}</a>}</nav></>;
}
