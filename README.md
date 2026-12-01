# Como Usar SP · Blog

Diário estático dos sete dias de construção do Como Usar SP, com artigos e registros de decisão de arquitetura.

Site estático de leitura, com Next.js App Router e TypeScript. O conteúdo e as imagens vivem neste repositório. Sem backend, login, analytics ou chamadas externas automáticas. O estilo é provisório: cores, tipografia, espaçamentos e bordas ficam em `styles/tokens.css`.

## Rodar

Use Node 22 e execute `npm ci`, depois `npm run dev`. Para conferir a versão estática: `npm run build` e `npm run preview` (porta 4173). O build lê somente `content/` e `public/`, sem depender de outro repositório.

Verificações auxiliares: `node scripts/check.mjs` confere links e recursos do export; `node --experimental-strip-types scripts/check-markdown.mjs` confere a sanitização (Node 22.6 ou superior). Com o preview ativo e Chrome instalado no Windows, `node scripts/capture.mjs` faz capturas pela CLI e `node scripts/viewport.mjs` fixa os viewports de 1280 e 390 pixels, verifica imagens/overflow e salva as oito imagens finais em `.preview/`. A segunda etapa evita o recorte da largura mínima da janela do Chrome no Windows.

## Atualizar conteúdo

Execute manualmente `npm run sync`. A origem padrão é `../como-usar-sp`; para outra origem use `npm run sync -- <pasta>` ou a variável `SOURCE_REPO`. O sync copia os artigos, PNGs e logo e divide as decisões em `content/adrs/adr-NNN.md`. Não apaga conteúdo local e preserva `content/dias.json` quando já existe. Arquivos com o mesmo nome são atualizados.

Edite `content/dias.json` para associar novas pastas de artigo ao dia correto e ajustar título/resumo. Dias sem artigos ou ADRs aparecem como “Em breve”. A data da ADR define seu dia: 30/11/2026 é o Dia 01; datas fora dos sete dias causam erro de build. Revise texto e imagens antes de incluir no repositório: o filtro de dados pessoais do sync é apenas uma verificação auxiliar, e não lê o conteúdo das imagens.

Também é possível editar tudo diretamente: `content/posts/NN-titulo/post.md`, `capa.png` e outras imagens na mesma pasta. A primeira linha do Markdown é o título. A capa aparece primeiro; imagens restantes aparecem após o texto, se não estiverem referenciadas no Markdown. Links `prints/nome.png` são aceitos. HTML é sanitizado e imagens externas são removidas. ADRs seguem o título `# ADR-NNN — Título` e campos `- **Data:**`, `- **Contexto:**` etc. Referências ADR-NNN viram links locais.

## Netlify

Envie este repositório por conta própria à Netlify. `netlify.toml` configura Node 22, comando `npm run build` e diretório `out`. O sync não roda no build. Inclua os arquivos de `content/`, `public/logo.png` e `package-lock.json` no repositório; nenhuma pasta irmã é necessária. Não há deploy automático feito por este agente.
