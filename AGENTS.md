# Preceptor — guia para agentes

Monorepo npm workspaces:

- `packages/shared` — schemas Zod, tipos e lógica pura (SM-2, domínio, limites de plano). Usado pela API e pelo web.
- `apps/api` — Fastify + TypeScript (Railway). Toda chamada de IA, Stripe e checagem de limite fica aqui. Usa a service role do Supabase.
- `apps/web` — React + Vite + Tailwind v4 + PWA (Netlify). Lê dados via Supabase com RLS; ações pesadas via API.
- `supabase/migrations` — schema, RLS e funções. `supabase/tests` — testes de RLS rodando em Postgres local.

Regras:
- Nenhuma chave secreta no frontend. Só `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`.
- Toda tabela nova precisa de RLS e de caso no teste `supabase/tests/rls.sql`.
- Saídas de IA sempre validadas com Zod (`apps/api/src/ai/client.ts` → `generateJson`).
- Rode `npm run typecheck && npm test && npm run test:rls` antes de commitar.
