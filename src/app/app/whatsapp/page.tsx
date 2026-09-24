import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import type { WhatsappConnection } from "@/lib/types";
import { urlDoWebhook } from "@/lib/url";
import { salvarWhatsapp, testarEnvio } from "./actions";

export default async function WhatsappPage() {
  const orgId = await exigirOrgId();
  const supabase = await createClient();
  let { data } = await supabase.from("whatsapp_connections").select("*").eq("organization_id", orgId).maybeSingle();
  if (!data) {
    ({ data } = await supabase.from("whatsapp_connections").insert({ organization_id: orgId }).select().single());
  }
  const conn = data as WhatsappConnection;
  const webhook = await urlDoWebhook(conn.webhook_token);
  const conectado = !!(conn.api_url && conn.api_key && conn.instance);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">WhatsApp</h1>
        <p className="mt-1 text-sm text-muted">
          Conecte o número que vai atender os leads. Usamos a Evolution API (self-hosted, sem custo por
          mensagem).
        </p>
      </div>

      <div className={`card flex items-center gap-3 ${conectado ? "border-success/40" : ""}`}>
        <span className={`h-2.5 w-2.5 rounded-full ${conectado ? "bg-success" : "bg-warning"}`} />
        <span className="text-sm font-medium">{conectado ? "Configurado" : "Ainda não conectado"}</span>
      </div>

      <ActionForm action={salvarWhatsapp} className="card space-y-4">
        <h2 className="font-semibold">1. Dados da Evolution API</h2>
        <div>
          <label className="label" htmlFor="api_url">URL da API</label>
          <input id="api_url" name="api_url" className="input" defaultValue={conn.api_url ?? ""} placeholder="https://evolution.suaempresa.com" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="instance">Nome da instância</label>
            <input id="instance" name="instance" className="input" defaultValue={conn.instance ?? ""} placeholder="vendas" required />
          </div>
          <div>
            <label className="label" htmlFor="api_key">API key</label>
            <input id="api_key" name="api_key" type="password" className="input" defaultValue={conn.api_key ?? ""} required />
          </div>
        </div>
        <SubmitButton pendingText="Conectando…">Salvar e conectar</SubmitButton>
      </ActionForm>

      <div className="card space-y-2">
        <h2 className="font-semibold">2. URL do webhook</h2>
        <p className="text-sm text-muted">
          Configuramos sozinhos ao salvar. Se falhar, cole esta URL na Evolution com o evento{" "}
          <code className="rounded bg-surface-2 px-1">MESSAGES_UPSERT</code>. Ela é secreta: não compartilhe.
        </p>
        <code className="block break-all rounded-lg bg-surface-2 p-3 text-xs">{webhook}</code>
      </div>

      <ActionForm action={testarEnvio} className="card space-y-4">
        <h2 className="font-semibold">3. Teste de envio</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input name="telefone" className="input" placeholder="(11) 99999-9999" required />
          <SubmitButton className="btn-outline shrink-0" pendingText="Enviando…">Enviar teste</SubmitButton>
        </div>
      </ActionForm>

      <div className="rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm text-foreground">
        <b>Evite bloqueio do número:</b> use um chip dedicado, “aqueça” o número por 1-2 semanas com
        conversas reais antes de prospectar em volume e não passe de ~30 abordagens frias por dia.
        Responder quem chamou você (inbound) é sempre seguro.
      </div>
    </div>
  );
}
