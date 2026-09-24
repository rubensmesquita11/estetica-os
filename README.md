# Preceptor

Mentor de IA para estudantes de medicina, com assinatura B2C. O aluno sobe os slides e as provas antigas. O Preceptor devolve:

- resumo com citação de cada slide;
- flashcards com revisão espaçada;
- questões com correção comentada;
- perfil do professor e simulado no estilo dele;
- tutor que ensina a partir do erro;
- plano diário de 10 minutos, com streak e XP.

Tudo em português, mobile-first e instalável como PWA.

```
apps/web         React + Vite + Tailwind v4 + PWA        → Netlify
apps/api         Fastify + TypeScript + Anthropic + Stripe → Railway
packages/shared  Schemas Zod, SM-2, limites de plano (usado pelos dois)
supabase/        Migrations, RLS, seed de demo e testes de RLS
```

## Como funciona

| Parte | Decisão | Por quê |
|---|---|---|
| Arquivo → conteúdo | `documents` tem chave **sha256** do arquivo; cada upload vira um `materials` que aponta para ele | O mesmo PDF nunca é processado duas vezes. A turma inteira reaproveita resumo, flashcards e perfil do professor sem gastar IA |
| Extração | PDF por página (pdf.js), PPTX por slide (XML + notas do professor). Página sem texto vai ao modelo como PDF de 1 página ou como as imagens do slide | Slides de medicina têm muita imagem (ECG, histologia) |
| Geração | Lotes de até 10 slides em paralelo (resumo + flashcards + questões), com o bloco do material em cache de prompt | 40 slides ficam prontos em menos de 2 min, e o cache corta o custo de entrada |
| Validação | Toda saída de IA passa por schema Zod; se vier inválida, repete **1 vez** informando o erro | Nada malformado chega ao banco |
| Perfil do professor | Distribuições (tema, formato, tipo de cobrança, dificuldade) **calculadas em código**; a IA só escreve padrões, pegadinhas e dicas | Número confiável e mais barato |
| Simulado no estilo | Reparte as N questões pelo peso de cada tema (maior resto), busca os slides de cada tema e barra cópia de questão antiga (similaridade ≥ 0,55) | Mesma proporção do professor, conteúdo do aluno, nunca copiado |
| Tutor | Busca `tsvector` em português (8 melhores trechos do aluno e da turma) + histórico + temas fracos no prompt de sistema | Cita `[material, slide N]` e sinaliza o que é complemento |
| Segurança | RLS em todas as tabelas; o cliente só lê. Plano, XP, tentativas e conteúdo gerado só mudam pela API | O aluno não se dá Pro nem forja XP |

## Rodar localmente

Pré-requisitos: Node 22 e um projeto Supabase (ou use o modo mock, abaixo).

```bash
npm ci
npm run build -w packages/shared

cp apps/api/.env.example apps/api/.env   # preencha
cp apps/web/.env.example apps/web/.env   # preencha

npm run dev:api    # http://localhost:8787
npm run dev:web    # http://localhost:5173
```

Sem chave da Anthropic, use `AI_MOCK=true` na API. Ela gera conteúdo falso, mas válido nos schemas, e o app inteiro funciona.

> Se o `npm install` do npm 10 der `Cannot read properties of null (reading 'edgesOut')` (bug do npm com workspaces), use `npm ci` ou `npx npm@11 install`.

### Variáveis de ambiente

**API (`apps/api/.env`, no Railway)**

| Variável | Exemplo | Para quê |
|---|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-...` | Chamadas de IA. Fica só no servidor |
| `MODEL_STRONG` | `claude-sonnet-5` | Ensinar, corrigir, analisar provas, simulados |
| `MODEL_FAST` | `claude-haiku-4-5` | Resumo, flashcards, leitura de página-imagem |
| `AI_MOCK` | `true` | Opcional: roda sem chave |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | Service role. **Nunca** vai para o frontend |
| `STRIPE_SECRET_KEY` | `sk_live_...` | Checkout e portal |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | Valida o webhook |
| `WEB_URL` | `https://preceptor.app` | CORS e URLs de retorno do checkout (aceita lista separada por vírgula) |
| `PORT` | `8787` | O Railway define sozinho |
| `PROCESS_CONCURRENCY` | `2` | Documentos processados ao mesmo tempo |

**Web (`apps/web/.env`, no Netlify)**

| Variável | Exemplo |
|---|---|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` (anon, pública) |
| `VITE_API_URL` | `https://preceptor-api.up.railway.app` |

## Testes

```bash
npm run typecheck
npm test            # unitários: SM-2, distribuição, schemas, extração PDF/PPTX, retry de JSON, anticópia
npm run test:rls    # 48 testes de RLS num Postgres local temporário
POSTGREST_BIN=/caminho/postgrest npm run test:e2e   # critérios de pronto, ponta a ponta
```

O e2e sobe Postgres e PostgREST reais, simula Storage e Auth e roda a IA em modo mock. Ele cobre os critérios do MVP:

- PDF de 40 slides → resumo com fontes, ≥ 30 flashcards e ≥ 15 questões em < 2 min;
- colega da turma reaproveita o material com **zero** chamadas de IA;
- 2 provas antigas → perfil do professor → simulado de 20 questões → correção e nota prevista;
- erro → "Me explica" → tutor responde citando slides;
- usuário gratuito bloqueado no 3º material (HTTP 402) → webhook do Stripe assinado → Pro liberado;
- usuário fora da turma recebe 403 na API;
- excluir conta apaga banco e Storage.

O CI (`.github/workflows/ci.yml`) roda tudo isso a cada PR.

**Ambiente local completo** (app web sem Supabase de verdade):

```bash
DEV_STACK=1 POSTGREST_BIN=/caminho/postgrest npm run test:e2e -w apps/api
# imprime a URL do gateway e a anon key → use em VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
```

Qualquer e-mail entra, a senha é ignorada. Use o código **DEMO2026** no onboarding para cair na turma com Cardiologia pronta.

## Deploy

### 1. Supabase

1. Crie o projeto (região São Paulo, `sa-east-1`, por latência).
2. Rode as migrations em ordem, pelo SQL Editor ou por `supabase db push`: `supabase/migrations/0001_schema.sql` → `0002_rls.sql` → `0003_functions.sql` → `0004_storage.sql`. A `0004` cria o bucket `materials`, privado e com limite de 50 MB.
3. (Opcional, demo) Rode `supabase/seed.sql`. Ele cria a turma **DEMO2026** com Cardiologia processada.
4. **Auth → Providers**: ative Email e Google. No Google Cloud, a URL de callback é `https://xxxx.supabase.co/auth/v1/callback`.
5. **Auth → URL Configuration**: Site URL = domínio do Netlify; adicione-o também em Redirect URLs.
6. Copie `Project URL`, `anon key` e `service_role key`.

### 2. Railway (API)

1. New Project → Deploy from GitHub → este repositório. O `railway.json` na raiz já define build, start e healthcheck em `/health`.
2. Preencha as variáveis da API (tabela acima).
3. Anote a URL pública, por exemplo `https://preceptor-api.up.railway.app`.

### 3. Netlify (web)

1. Add new site → Import from GitHub → este repositório. O `netlify.toml` na raiz já define build, publish e o redirect de SPA.
2. Preencha `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_API_URL`.
3. Coloque o domínio final em `WEB_URL` no Railway e no Site URL do Supabase.

### 4. Stripe

1. Conta Stripe Brasil. Em **Settings → Payment methods**, ative Cartão e **Pix**.
2. **Developers → Webhooks → Add endpoint**: `https://SUA-API/billing/webhook`, com os eventos:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
3. Copie o signing secret para `STRIPE_WEBHOOK_SECRET`.
4. Ative o **Customer Portal**, que alimenta o botão "Gerenciar assinatura".

Não precisa criar produtos: o checkout usa `price_data` com os valores de `packages/shared/src/plans.ts`. O cartão vira assinatura recorrente. O Pix é pagamento avulso que libera 31 dias (mensal) ou 366 dias (anual) de Pro, porque o Checkout não debita Pix sozinho todo mês.

Para testar local: `stripe listen --forward-to localhost:8787/billing/webhook`.

## Custo de IA por aluno

Estimativa com preços de tabela da Anthropic: Sonnet 5 a US$ 2 / US$ 10 e Haiku 4.5 a US$ 1 / US$ 5, por milhão de tokens de entrada / saída. **Confira na tabela `usage`**, que registra os tokens de cada chamada, e ajuste os tetos com dados reais.

| Ação | Tokens aprox. | Custo |
|---|---|---|
| Processar material de 40 slides (uma vez por arquivo) | 4 lotes × (resumo + flashcards no Haiku, questões no Sonnet) | ~US$ 0,30 |
| Mensagem ao tutor | ~6k de entrada, ~1k de saída | ~US$ 0,02 |
| Simulado no estilo do professor (20 questões) | ~6 temas × geração no Sonnet | ~US$ 0,40 |

O que faz a conta fechar:

- **Turma.** O material processado uma vez serve a todos. Com 40 alunos, US$ 0,30 viram menos de 1 centavo por aluno.
- **Tetos do Pro por mês** (`plans.ts`): 25 materiais, 200 mensagens e 15 simulados. Um aluno típico, com uns 8 materiais compartilhados, 60 mensagens e 4 simulados, custa em torno de US$ 3. É bem abaixo dos R$ 29,90 (≈ US$ 5,50) de receita.
- **Gratuito:** 2 materiais no total, 20 mensagens por mês e 1 simulado. O máximo que um usuário free custa é menos de US$ 1.

## Onde mexer

| Quero... | Arquivo |
|---|---|
| Mudar prompts | `apps/api/src/ai/prompts.ts` |
| Mudar quantos flashcards/questões por slide | `batchTargets` em `apps/api/src/services/generation.ts` |
| Mudar limites e preços | `packages/shared/src/plans.ts` |
| Ver itens reportados pelos alunos | tabela `error_reports` (status `open`) |
| Nova tabela | migration nova + RLS + caso em `supabase/tests/rls.sql` |

## Fora do MVP

Paciente virtual, ligas/ranking entre turmas, transcrição de aula gravada e app nativo.
