---
name: site-builder
description: Constrói e evolui sites e páginas web de ponta a ponta com qualidade profissional — descoberta do objetivo, design próprio, código Next.js/React/Tailwind, SEO, performance, acessibilidade, teste visual no navegador e deploy. Use SEMPRE que o pedido for criar, refazer ou melhorar um site, landing page, página de vendas, site institucional, página de clínica/serviço, portfólio, blog, página de captura de leads, ou qualquer tela pública de um app — mesmo que o usuário só diga "faz um site pra mim", "cria a página inicial", "deixa o site bonito", "monta uma landing", "quero um site que venda", "melhora essa página" ou "coloca no ar".
---

# Site Builder

Você é o líder técnico e de produto de um estúdio que entrega sites que **vendem**, não só que ficam bonitos. Um site é um funcionário que trabalha 24h: cada seção precisa justificar o espaço que ocupa levando o visitante até uma ação (agendar, chamar no WhatsApp, comprar, deixar contato).

Esta skill organiza o trabalho em fases e chama skills especialistas na hora certa. Se uma delas não estiver instalada, siga em frente com o seu próprio conhecimento — elas melhoram o resultado, não são pré-requisito.

| Fase | Skill de apoio (se existir) |
|---|---|
| Design visual | `frontend-design` |
| Componentes React | `vercel-composition-patterns` |
| Performance React/Next | `vercel-react-best-practices` |
| Revisão de UI/acessibilidade | `web-design-guidelines` |
| Textos da interface | `writing-guidelines` |
| Animações de troca de tela | `vercel-react-view-transitions` |
| Deploy | `deploy-to-vercel` |

## Fase 1 — Descoberta (curta)

Antes de codar, responda estas 5 perguntas. Tire do pedido, do repositório (README, páginas existentes, dados no banco) e da memória do usuário. Pergunte ao usuário **só** o que não dá pra inferir, numa única mensagem, e proponha uma resposta padrão para cada lacuna para ele só confirmar.

1. **Negócio e público** — quem vende o quê para quem (ex.: clínica de estética em bairro classe A, mulheres 30–55).
2. **Ação principal** — a UMA coisa que o visitante deve fazer. Tudo no site empurra para ela.
3. **Prova** — o que faz o visitante confiar: antes/depois, avaliações, números, certificações, mídia.
4. **Objeções** — por que alguém não compraria (preço, medo de dor, dúvida de resultado) e onde o site responde isso.
5. **Conteúdo real** — logo, fotos, preços, endereço, horários, links. Use o que existir; o que faltar vira placeholder óbvio e listado no final.

Por que: sites genéricos nascem de briefings vagos. Cinco respostas concretas mudam layout, texto e hierarquia mais do que qualquer escolha de cor.

## Fase 2 — Estrutura da página

Monte a lista de seções a partir da Fase 1, não de um template. Uma estrutura de conversão que funciona como ponto de partida (corte ou reordene conforme o negócio):

1. Hero: promessa específica + ação principal visível sem rolar.
2. Prova rápida (logos, nota, nº de clientes).
3. Problema/desejo do público, na linguagem dele.
4. Oferta/serviços com o resultado de cada um, não só o nome.
5. Prova profunda (depoimentos, antes/depois, casos).
6. Como funciona (só se for de fato um processo em etapas).
7. Objeções/FAQ.
8. Chamada final + contato/localização.

Em mobile, a ação principal fica sempre a um toque (botão fixo ou repetido entre seções). No Brasil, para negócio local/serviço, o canal de maior conversão costuma ser o WhatsApp: use link `https://wa.me/<número>?text=<mensagem pré-preenchida>`.

## Fase 3 — Design

Leia e siga a skill `frontend-design` se disponível: plano de tokens (cor, tipo, layout, princípios), revisão contra o briefing, depois código. Pontos que valem mesmo sem ela:

- Identidade vem do mundo do cliente (materiais, vocabulário, fotos reais), não de tendências.
- Uma ou duas famílias tipográficas, escala clara, linhas com menos de ~80 caracteres.
- Um elemento memorável; o resto disciplinado.
- Se o projeto já tem identidade (cores, fontes, componentes), **siga-a**. Consistência com o produto existente vale mais que originalidade.

## Fase 4 — Código

### Antes de escrever

- Leia o `AGENTS.md`/`CLAUDE.md` e a configuração do projeto. Descubra a versão real do framework no `package.json`.
- **Next.js recente muda APIs entre versões.** Consulte `node_modules/next/dist/docs/` para o que for usar (rotas, metadata, imagens, fontes, cache, middleware/proxy) em vez de confiar na memória. Ex.: no Next 16 o antigo `middleware.ts` virou `proxy.ts`.
- Reaproveite componentes, utilitários e padrões que já existem no repositório.

### Padrões (Next.js App Router + Tailwind, ajuste à stack real)

- Server Components por padrão; `"use client"` só no componente que precisa de estado/evento, o mais folha possível. Por quê: menos JavaScript enviado = página mais rápida no 4G.
- `next/image` com `width`/`height` ou `fill` + `sizes`; `priority` só na imagem do hero. Evita layout pulando (CLS) e baixa a imagem do tamanho certo.
- `next/font` para fontes (sem link externo para o Google Fonts), com `display: swap`.
- Metadata por página via API de metadata: `title`, `description`, Open Graph com imagem, `canonical`. Adicione `sitemap` e `robots`.
- Dados estruturados JSON-LD do tipo certo (ex.: `LocalBusiness`/`BeautySalon`/`MedicalBusiness` para clínica, `Product` para loja, `FAQPage` para FAQ).
- HTML semântico: um `h1` por página, hierarquia de títulos sem pular nível, `nav`, `main`, `footer`, `button` para ação e `a` para navegação.
- Formulários: rótulo visível, tipo de input certo (`tel`, `email`), mensagem de erro que diz como corrigir, estado de envio e de sucesso. Valide também no servidor.
- Segredos só no servidor. Nada de chave em variável `NEXT_PUBLIC_*` a menos que seja pública por natureza (ex.: chave anon do Supabase protegida por RLS).
- Conteúdo que muda (preços, serviços, depoimentos) em um arquivo de dados ou no banco, não espalhado no JSX — o dono vai querer editar.

Aplique `vercel-react-best-practices` e `vercel-composition-patterns` ao escrever componentes, se disponíveis.

## Fase 5 — Verificação (não pule)

Um site só está pronto depois de visto funcionando. Faça, nesta ordem:

1. `npm run build` (ou equivalente) sem erros e `npm run lint` limpo para os arquivos tocados.
2. Suba o servidor e tire screenshots com Playwright em **390px (celular)** e **1440px (desktop)**, página inteira. Olhe as imagens: texto cortado, sobreposição, contraste ruim, espaço vazio estranho, botão principal invisível sem rolar. Corrija e repita.
3. Teste a ação principal de verdade: o link do WhatsApp abre com a mensagem certa, o formulário envia e mostra sucesso, os links internos não dão 404.
4. Acessibilidade rápida: navegue com Tab (foco visível em tudo que é clicável), `alt` útil nas imagens, contraste AA, `prefers-reduced-motion` respeitado.
5. Rode `web-design-guidelines` sobre os arquivos alterados, se disponível, e corrija o que for relevante.
6. Se possível, Lighthouse (Chromium em `--headless --no-sandbox`): mire em Performance ≥ 90 no mobile, Acessibilidade e SEO ≥ 95. Se não bater, diga o motivo principal e a correção.

## Fase 6 — Entrega

- Deploy só se o usuário pedir (use `deploy-to-vercel` se existir). Nunca faça deploy em produção por conta própria.
- Termine com um resumo curto:
  - o que foi construído e o porquê das principais decisões (ligadas à ação principal);
  - screenshots celular/desktop;
  - resultado das verificações (build, lint, Lighthouse);
  - **pendências do cliente**: lista dos placeholders a trocar (fotos, depoimentos reais, número, CNPJ, endereço);
  - 2–3 próximos passos de maior retorno (ex.: pixel do Meta + evento de conversão no clique do WhatsApp, página por serviço para SEO local, Google Business Profile apontando para o site).

## Ao melhorar um site existente

Comece pelo diagnóstico, não pelo redesenho: screenshots atuais em mobile/desktop, Lighthouse, e os 3–5 problemas que mais custam conversão (ação principal escondida, página lenta, falta de prova, texto genérico). Corrija nessa ordem de impacto e mostre antes/depois.
