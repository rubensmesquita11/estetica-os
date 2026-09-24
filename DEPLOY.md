# Publicar o Prospecta (Vercel + Supabase + Evolution API)

## 1. Supabase
1. Crie o projeto e rode `supabase/schema.sql` no SQL Editor.
2. Copie `Project URL`, `anon key` e `service_role key` (Project Settings → API).

## 2. Vercel
1. Importe o repositório em vercel.com → Add New → Project.
2. Em **Environment Variables**, adicione todas as variáveis do `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`
   - `CRON_SECRET` (uma string aleatória longa; a Vercel usa para chamar o cron)
   - `NEXT_PUBLIC_APP_URL` (a URL final, ex.: `https://prospecta.vercel.app`)
3. Deploy. O `vercel.json` já agenda o follow-up de segunda a sábado às 10h (Brasília).

> O webhook usa até 60s e a prospecção em lote até 300s. No plano Hobby da Vercel o limite é menor:
> para produção use o plano Pro.

## 3. Evolution API (WhatsApp)
1. Suba uma instância da [Evolution API v2](https://doc.evolution-api.com) (Railway, Render ou VPS; há templates de 1 clique).
2. Crie uma instância e leia o QR Code com o celular do número de vendas.
3. No Prospecta → **WhatsApp**, informe URL, API key e nome da instância → **Salvar e conectar**.
   O webhook é configurado sozinho. Se falhar, copie a URL mostrada na tela para a Evolution
   (evento `MESSAGES_UPSERT`).
4. Mande um "oi" de outro número e veja a IA responder.

## Checklist antes de vender
- [ ] Playbook testado no Simulador com 10+ cenários (preço, objeção, pedido de humano, "pare de mandar mensagem")
- [ ] Número de WhatsApp dedicado e aquecido
- [ ] Termos de uso e política de privacidade (LGPD) no site
