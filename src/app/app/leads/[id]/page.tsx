import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import {
  STATUS,
  STATUS_CLASSE,
  STATUS_LABEL,
  TEMPERATURA,
  formatarTelefone,
  type Lead,
  type Meeting,
  type Message,
} from "@/lib/types";
import { dataHora } from "@/lib/tempo";
import { alternarIA, enviarManual, iaResponderAgora, mudarStatus } from "../actions";

const AUTOR = {
  lead: { label: "Lead", classe: "bg-surface border border-border self-start" },
  ia: { label: "🤖 IA", classe: "bg-primary text-primary-fg self-end" },
  humano: { label: "👤 Vendedor", classe: "bg-success text-white self-end" },
};

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirOrgId();
  const supabase = await createClient();

  const { data } = await supabase.from("leads").select("*").eq("id", id).single();
  if (!data) notFound();
  const lead = data as Lead;

  const [{ data: msgs }, { data: reunioes }] = await Promise.all([
    supabase.from("messages").select("*").eq("lead_id", id).order("created_at", { ascending: true }),
    supabase.from("meetings").select("*").eq("lead_id", id).order("inicio", { ascending: true }),
  ]);
  const mensagens = (msgs ?? []) as Message[];
  const meetings = (reunioes ?? []) as Meeting[];
  const temp = TEMPERATURA[lead.temperatura];

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/app/leads" className="text-sm text-muted hover:text-foreground">← Leads</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{lead.nome || formatarTelefone(lead.telefone)}</h1>
        <span className={`badge ${STATUS_CLASSE[lead.status]}`}>{STATUS_LABEL[lead.status]}</span>
        <span className={`badge ${temp.classe}`}>{temp.icon} {temp.label} · {lead.score}</span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Conversa */}
        <div className="card flex flex-col p-0">
          <div className="flex max-h-[60vh] min-h-[320px] flex-col gap-3 overflow-y-auto p-5">
            {mensagens.length === 0 && <p className="m-auto text-sm text-muted">Nenhuma mensagem ainda.</p>}
            {mensagens.map((m) => (
              <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${AUTOR[m.autor].classe}`}>
                <div className="whitespace-pre-wrap">{m.conteudo}</div>
                <div className="mt-1 text-[11px] opacity-70">{AUTOR[m.autor].label} · {dataHora(m.created_at)}</div>
              </div>
            ))}
          </div>
          <ActionForm action={enviarManual.bind(null, lead.id)} className="border-t border-border p-4">
            <div className="flex gap-2">
              <textarea name="texto" rows={2} className="input" placeholder="Escrever como vendedor (pausa a IA neste lead)" />
              <SubmitButton className="btn-primary shrink-0" pendingText="…">Enviar</SubmitButton>
            </div>
          </ActionForm>
        </div>

        {/* Lateral */}
        <aside className="space-y-4">
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{lead.ia_ativa ? "🤖 IA no controle" : "👤 Humano no controle"}</span>
              <form action={alternarIA.bind(null, lead.id, !lead.ia_ativa)}>
                <button className="btn-outline px-3 py-1.5 text-xs">{lead.ia_ativa ? "Pausar IA" : "Reativar IA"}</button>
              </form>
            </div>
            <ActionForm action={iaResponderAgora.bind(null, lead.id)}>
              <SubmitButton className="btn-ghost w-full text-xs" pendingText="IA pensando…">⚡ IA responder agora</SubmitButton>
            </ActionForm>
          </div>

          <div className="card space-y-2 text-sm">
            <h2 className="font-semibold">Resumo da IA</h2>
            <p className="whitespace-pre-wrap text-muted">{lead.resumo || "A IA ainda não registrou um resumo."}</p>
          </div>

          <div className="card space-y-1.5 text-sm">
            <h2 className="mb-1 font-semibold">Dados</h2>
            <p><span className="text-muted">WhatsApp:</span> {formatarTelefone(lead.telefone)}</p>
            {lead.empresa && <p><span className="text-muted">Empresa:</span> {lead.empresa}</p>}
            {lead.cargo && <p><span className="text-muted">Cargo:</span> {lead.cargo}</p>}
            {lead.email && <p><span className="text-muted">E-mail:</span> {lead.email}</p>}
            <p><span className="text-muted">Origem:</span> {lead.origem}</p>
            <p><span className="text-muted">Follow-ups:</span> {lead.followups_enviados}{lead.proximo_followup_at && ` · próximo ${dataHora(lead.proximo_followup_at)}`}</p>
          </div>

          <form action={mudarStatus.bind(null, lead.id)} className="card space-y-2">
            <label className="label" htmlFor="status">Mover para</label>
            <div className="flex gap-2">
              <select id="status" name="status" defaultValue={lead.status} className="input">
                {STATUS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <button className="btn-outline shrink-0">OK</button>
            </div>
          </form>

          {meetings.length > 0 && (
            <div className="card space-y-2 text-sm">
              <h2 className="font-semibold">📅 Reuniões</h2>
              {meetings.map((m) => (
                <div key={m.id} className="rounded-lg bg-success-soft p-3">
                  <div className="font-medium text-success">{dataHora(m.inicio)}</div>
                  {m.notas && <div className="mt-1 text-muted">{m.notas}</div>}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
