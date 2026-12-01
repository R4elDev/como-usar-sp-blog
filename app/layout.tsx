import type { Metadata, Viewport } from 'next';
import '../styles/tokens.css';
import '../styles/global.css';
export const metadata: Metadata = {
  title: { default: 'Como Usar SP · Diário de construção', template: '%s · Como Usar SP' },
  description: 'Sete dias construindo em público um assistente de IA para explicar trajetos de transporte público em São Paulo. Artigos e decisões de arquitetura.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>
    <a className="skip" href="#conteudo">Pular para o conteúdo</a>
    <header className="site-header wrap"><a className="brand" href="/" aria-label="Como Usar SP — início"><img src="/logo.png" width="64" height="64" alt=""/><span>Como Usar SP<small>Diário de construção</small></span></a><a href="https://github.com/R4elDev/como-usar-sp">Projeto no GitHub</a></header>
    <main id="conteudo" className="wrap">{children}</main>
    <footer className="wrap site-footer"><p>Como Usar SP · Feito em público, uma decisão por vez.</p><a href="/">Os sete dias</a></footer>
  </body></html>;
}
