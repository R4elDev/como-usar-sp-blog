import { notFound } from 'next/navigation';
import { adrs, dayNumber, markdown } from '../../../lib/content';
export const dynamicParams = false;
export function generateStaticParams() { return adrs.map(adr => ({ slug: adr.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const adr = adrs.find(adr => adr.slug === slug); return { title: adr ? `${adr.id} · ${adr.title}` : 'Decisão' }; }
export default async function Decision({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const adr = adrs.find(adr => adr.slug === slug);
  if (!adr) notFound();
  return <><nav className="breadcrumbs" aria-label="Navegação"><a href="/">Início</a><span>/</span><a href={`/dia/${dayNumber(adr.day)}/`}>Dia {dayNumber(adr.day)}</a><span>/ {adr.id}</span></nav><article className="reading"><header className="page-heading"><p className="eyebrow">{adr.id} · Dia {dayNumber(adr.day)} · Decisão de arquitetura</p><h1>{adr.title}</h1></header><dl className="adr-fields">{adr.fields.map(field => <div key={field.name}><dt>{field.name}</dt><dd className="prose" dangerouslySetInnerHTML={{ __html: markdown(field.text) }}/></div>)}</dl></article><nav className="pagination" aria-label="Voltar ao dia"><a href={`/dia/${dayNumber(adr.day)}/`}>Todos os registros do Dia {dayNumber(adr.day)}</a></nav></>;
}
