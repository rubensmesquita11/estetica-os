# Prospecta — SDR de IA no WhatsApp

SaaS multiempresa em que uma IA (Claude) faz o papel de pré-vendedor (SDR): **atende o lead em segundos,
qualifica, faz follow-up, agenda a reunião** e passa para um humano quando precisa.

## O que já funciona

| Módulo | O que faz |
|---|---|
| **Agente de IA** (`/app/agente`) | Playbook da empresa: oferta, ICP, perguntas de qualificação, objeções, tom, objetivo, cadência |
| **Simulador** (`/app/simulador`) | Conversa com a IA sem gravar nem enviar nada; mostra as ferramentas que ela usou |
| **WhatsApp** (`/app/whatsapp`) | Conecta a Evolution API e configura o webhook automaticamente |
| **Atendimento inbound** | Webhook → cria o lead → espera o lead parar de digitar (8s) → IA responde |
| **Qualificação** | A IA dá score 0-100, temperatura, status e resumo para o vendedor |
| **Agendamento** | A IA propõe horários e registra a reunião quando o lead confirma |
| **Handoff humano** | Pedido de humano, dúvida sem resposta ou vendedor respondendo pelo celular → IA pausa |
| **Opt-out** | Lead pede para sair → status perdido e nenhum follow-up nunca mais |
| **Follow-up** (`/api/cron/followups`) | Cadência configurável (padrão D+1, D+3, D+7) com mensagens novas geradas pela IA |
| **Prospecção ativa** (`/app/prospeccao`) | Cola uma lista e a IA manda uma 1ª mensagem personalizada (lotes de até 30, com intervalo) |
| **Leads e Dashboard** | Conversa completa, envio manual, mudança de status, KPIs de resposta/qualificação/reunião |

## Arquitetura

```
WhatsApp ─▶ Evolution API ─▶ POST /api/whatsapp/webhook?token=…
                                   │  (responde 200 na hora; o resto roda em after())
                                   ▼
                        src/lib/sdr/engine.ts   ← banco (Supabase) + envio
                                   │
                                   ▼
                        src/lib/sdr/agent.ts    ← Claude + tools
                           atualizar_qualificacao · agendar_reuniao
                           transferir_para_humano · encerrar_conversa
```

- **Modelos:** `claude-sonnet-5` com `effort: low` conversa e decide (rápido e barato); `claude-haiku-4-5` escreve os follow-ups.
- **Custo:** o playbook fica em cache de prompt, então cada mensagem paga o playbook com ~90% de desconto.
- **Multi-tenant:** toda tabela tem `organization_id` + RLS. Webhook e cron usam a service role e filtram por empresa no código.
- **Trocar de provedor de WhatsApp** (ex.: API oficial da Meta) = reescrever só `src/lib/whatsapp/evolution.ts`.

## Rodar localmente

1. Crie um projeto no [Supabase](https://supabase.com) e rode `supabase/schema.sql` no SQL Editor.
2. Em Authentication → Providers → Email, desative "Confirm email" (para testar mais rápido).
3. `cp .env.example .env.local` e preencha as chaves.
4. `npm install && npm run dev` e abra http://localhost:3000.
5. Crie a conta → preencha o playbook → teste no **Simulador**.

Para testar o WhatsApp localmente, exponha o app (ex.: `ngrok http 3000`) e defina `NEXT_PUBLIC_APP_URL` com a URL pública.

Deploy: ver [DEPLOY.md](./DEPLOY.md).
