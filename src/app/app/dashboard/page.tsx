import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { TEMPERATURA, formatarTelefone, type Lead } from "@/lib/types";
import { agoraISO, dataHora, diasAtras, tempoRelativo } from "@/lib/tempo";

function pct(a: number, b: number) {
  return b ? Math.round((a / b) * 100) : 0;
}

export default async function DashboardPage() {
  const orgId = await exigirOrgId();
  const supabase = await createClient();
  const desde = diasAtras(30);

  const contar = (fn: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => fn(base()).then((r) => r.count ?? 0);
  function base() {
    return supabase.from("leads").select("id", { count: "exact", head: true }).gte("created_at", desde);
  }

  const [total, responderam, qualificados, reunioes, precisamHumano, msgsIA, { data: quentes }, { data: proximas }, { data: agent }, { data: conn }] =
    await Promise.all([
      contar((q) => q),
      contar((q) => q.not("ultima_resposta_lead_at", "is", null)),
      contar((q) => q.in("status", ["qualificado", "reuniao_agendada", "ganho"])),
      contar((q) => q.in("status", ["reuniao_agendada", "ganho"])),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("ia_ativa", false)
        .in("status", ["novo", "em_conversa", "qualificado"]).then((r) => r.count ?? 0),
      supabase.from("messages").select("id", { count: "exact", head: true }).eq("autor", "ia").gte("created_at", desde)
        .then((r) => r.count ?? 0),
      supabase.from("leads").select("*").in("status", ["em_conversa", "qualificado"]).order("score", { ascending: false }).limit(6),
      supabase.from("meetings").select("id, inicio, notas, lead_id, leads(nome, telefone)").eq("status", "agendada")
        .gte("inicio", agoraISO()).order("inicio").limit(6),
      supabase.from("agents").select("ativo, descricao_empresa").eq("organization_id", orgId).maybeSingle(),
      supabase.from("whatsapp_connections").select("api_url").eq("organization_id", orgId).maybeSingle(),
    ]);

  const kpis = [
    { label: "Leads (30 dias)", valor: total, sub: `${msgsIA} mensagens enviadas pela IA` },
    { label: "Taxa de resposta", valor: `${pct(responderam, total)}%`, sub: `${responderam} responderam` },
    { label: "Qualificados", valor: qualificados, sub: `${pct(qualificados, total)}% dos leads` },
    { label: "Reuniões agendadas", valor: reunioes, sub: `${pct(reunioes, total)}% de conversão` },
  ];

  const pendencias = [
    !agent?.descricao_empresa && { href: "/app/agente", texto: "Complete o playbook do agente (sobre a empresa, objeções)" },
    !conn?.api_url && { href: "/app/whatsapp", texto: "Conecte o WhatsApp para a IA começar a atender" },
    agent && !agent.ativo && { href: "/app/agente", texto: "O agente está desligado" },
  ].filter(Boolean) as { href: string; texto: string }[];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">O que o seu SDR de IA gerou nos últimos 30 dias.</p>
      </div>

      {pendencias.length > 0 && (
        <div className="card space-y-2 border-warning/40 bg-warning-soft">
          {pendencias.map((p) => (
            <Link key={p.texto} href={p.href} className="block text-sm font-medium hover:underline">⚠️ {p.texto} →</Link>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card">
            <div className="text-sm text-muted">{k.label}</div>
            <div className="mt-1 text-3xl font-semibold tabular-nums">{k.valor}</div>
            <div className="mt-1 text-xs text-muted">{k.sub}</div>
          </div>
        ))}
      </div>

      {precisamHumano > 0 && (
        <Link href="/app/leads?status=humano" className="card flex items-center justify-between border-danger/40 bg-danger-soft hover:opacity-90">
          <span className="text-sm font-medium text-danger">👤 {precisamHumano} lead(s) esperando um vendedor humano</span>
          <span className="text-sm text-danger">Ver →</span>
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">🔥 Leads mais quentes</h2>
          <ul className="mt-3 divide-y divide-border">
            {(quentes as Lead[] | null)?.length ? (
              (quentes as Lead[]).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`/app/leads/${l.id}`} className="min-w-0 truncate font-medium hover:text-primary">
                    {l.nome || formatarTelefone(l.telefone)}
                    <span className="ml-2 text-xs font-normal text-muted">{tempoRelativo(l.ultima_interacao_at)}</span>
                  </Link>
                  <span className={`badge shrink-0 ${TEMPERATURA[l.temperatura].classe}`}>{TEMPERATURA[l.temperatura].icon} {l.score}</span>
                </li>
              ))
            ) : (
              <li className="py-6 text-center text-sm text-muted">Nenhuma conversa em andamento.</li>
            )}
          </ul>
        </div>

        <div className="card">
          <h2 className="font-semibold">📅 Próximas reuniões</h2>
          <ul className="mt-3 divide-y divide-border">
            {proximas?.length ? (
              proximas.map((m) => {
                const lead = (Array.isArray(m.leads) ? m.leads[0] : m.leads) as { nome: string | null; telefone: string } | null;
                return (
                  <li key={m.id} className="py-2.5 text-sm">
                    <Link href={`/app/leads/${m.lead_id}`} className="font-medium hover:text-primary">
                      {dataHora(m.inicio)} · {lead?.nome || (lead && formatarTelefone(lead.telefone))}
                    </Link>
                    {m.notas && <p className="truncate text-xs text-muted">{m.notas}</p>}
                  </li>
                );
              })
            ) : (
              <li className="py-6 text-center text-sm text-muted">Nenhuma reunião agendada ainda.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
