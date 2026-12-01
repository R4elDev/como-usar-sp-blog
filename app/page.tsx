import { adrs, days, dayNumber } from '../lib/content';
export default function Home() {
  return <><section className="hero"><p className="eyebrow">Build in Public · 30 nov a 06 dez de 2026</p><h1>São Paulo pode ser complexa. <span>Chegar ao seu destino não precisa ser.</span></h1><p className="intro">Estamos construindo um assistente de IA que explica trajetos de transporte público em São Paulo, em linguagem simples.</p><p>Um MVP em sete dias. Aqui ficam os artigos, as escolhas e as mudanças de caminho.</p></section><section aria-labelledby="jornada"><div className="section-heading"><h2 id="jornada">Acompanhe a construção</h2><p>7 dias · um registro aberto</p></div><div className="day-grid">{days.map(day => {
    const count = adrs.filter(adr => adr.day === day.numero).length;
    const empty = !day.posts.length && !count;
    return <a className="day-card" href={`/dia/${dayNumber(day.numero)}/`} key={day.numero}><div className="card-top"><span className="eyebrow">Dia {dayNumber(day.numero)}</span><span className={`badge ${empty ? '' : 'active'}`}>{empty ? 'Em breve' : 'Registros disponíveis'}</span></div><h3>{day.titulo}</h3><p>{day.resumo}</p><span className="card-count">{day.posts.length} {day.posts.length === 1 ? 'artigo' : 'artigos'} · {count} {count === 1 ? 'ADR' : 'ADRs'}</span></a>;
  })}</div></section></>;
}
