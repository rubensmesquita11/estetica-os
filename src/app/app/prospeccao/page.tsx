import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { formatarTelefone, type Lead } from "@/lib/types";
import { abordarLote, importarLeads } from "./actions";

// Lote de até 30 abordagens com intervalo entre envios leva alguns minutos.
export const maxDuration = 300;

export default async function ProspeccaoPage() {
  await exigirOrgId();
  const supabase = await createClient();
  const { data, count } = await supabase
    .from("leads")
    .select("*", { count: "exact" })
    .eq("status", "novo")
    .is("ultima_interacao_at", null)
    .order("created_at", { ascending: true })
    .limit(20);
  const fila = (data ?? []) as Lead[];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Prospecção ativa</h1>
        <p className="mt-1 text-sm text-muted">
          Suba uma lista e a IA manda uma primeira mensagem personalizada para cada lead. Quem responder
          entra na conversa normal: qualificação, follow-up e agendamento.
        </p>
      </div>

      <ActionForm action={importarLeads} className="card space-y-4">
        <h2 className="font-semibold">1. Importar lista</h2>
        <div>
          <label className="label" htmlFor="lista">Cole da planilha: nome; telefone; empresa; cargo</label>
          <textarea id="lista" name="lista" rows={6} className="input font-mono text-xs" required
            placeholder={"João Souza; 11 98888-7777; Padaria Pão Bom; Dono\nMarina Lima; (21) 97777-6666; Studio Fit; Sócia"} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="origem">Origem da lista</label>
            <input id="origem" name="origem" className="input" placeholder="ex.: evento-setembro, base-antiga, google-maps" />
          </div>
          <SubmitButton className="btn-outline" pendingText="Importando…">Importar</SubmitButton>
        </div>
        <p className="text-xs text-muted">
          LGPD: só importe contatos com base legal (clientes antigos, quem deixou o contato, relação
          comercial). Toda abordagem da IA oferece a opção de sair, e quem pede para sair nunca mais recebe mensagem.
        </p>
      </ActionForm>

      <ActionForm action={abordarLote} className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">2. IA aborda a fila</h2>
          <span className="badge bg-primary-soft text-primary">{count ?? 0} na fila</span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <label className="label" htmlFor="quantidade">Quantos agora (máx. 30)</label>
            <input id="quantidade" name="quantidade" type="number" min={1} max={30} defaultValue={10} className="input sm:w-40" />
          </div>
          <SubmitButton pendingText="IA enviando (pode levar alguns minutos)…">🚀 Abordar agora</SubmitButton>
        </div>
        {fila.length > 0 && (
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {fila.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 px-3 py-2">
                <span className="truncate">{l.nome || "Sem nome"}{l.empresa && <span className="text-muted"> · {l.empresa}</span>}</span>
                <span className="shrink-0 text-muted">{formatarTelefone(l.telefone)}</span>
              </li>
            ))}
          </ul>
        )}
      </ActionForm>
    </div>
  );
}
