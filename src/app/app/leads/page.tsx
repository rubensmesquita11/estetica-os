import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import {
  STATUS,
  STATUS_CLASSE,
  STATUS_LABEL,
  TEMPERATURA,
  formatarTelefone,
  type Lead,
  type LeadStatus,
} from "@/lib/types";
import { tempoRelativo } from "@/lib/tempo";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  await exigirOrgId();
  const supabase = await createClient();

  let query = supabase
    .from("leads")
    .select("*")
    .order("ultima_interacao_at", { ascending: false, nullsFirst: false })
    .limit(200);
  if (status === "humano") query = query.eq("ia_ativa", false).in("status", ["novo", "em_conversa", "qualificado"]);
  else if (status) query = query.eq("status", status);
  if (q) {
    const termo = q.replace(/[%,()]/g, "");
    const digitos = q.replace(/\D/g, "");
    const conds = [`nome.ilike.%${termo}%`, `empresa.ilike.%${termo}%`];
    if (digitos) conds.push(`telefone.ilike.%${digitos}%`);
    query = query.or(conds.join(","));
  }
  const { data } = await query;
  const leads = (data ?? []) as Lead[];

  const filtros: { key?: string; label: string }[] = [
    { label: "Todos" },
    { key: "humano", label: "⚠️ Precisa de humano" },
    ...STATUS.map((s) => ({ key: s.key, label: s.label })),
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Leads e conversas</h1>
          <p className="mt-1 text-sm text-muted">Tudo o que a IA está conversando, qualificando e agendando.</p>
        </div>
        <form className="w-full sm:w-72">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} className="input" placeholder="Buscar nome, telefone, empresa" />
        </form>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {filtros.map((f) => (
          <Link
            key={f.label}
            href={f.key ? `/app/leads?status=${f.key}` : "/app/leads"}
            className={`badge border px-3 py-1 ${status === f.key ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface text-muted"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="card mt-5 overflow-x-auto p-0">
        {leads.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            Nenhum lead aqui ainda. Conecte o WhatsApp ou importe uma lista em Prospecção ativa.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">IA</th>
                <th className="px-4 py-3 font-medium">Última interação</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-surface-2">
                  <td className="px-4 py-3">
                    <Link href={`/app/leads/${l.id}`} className="font-medium hover:text-primary">
                      {l.nome || formatarTelefone(l.telefone)}
                    </Link>
                    <div className="text-xs text-muted">
                      {[l.empresa, formatarTelefone(l.telefone)].filter(Boolean).join(" · ")}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_CLASSE[l.status as LeadStatus]}`}>{STATUS_LABEL[l.status as LeadStatus]}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`badge ${TEMPERATURA[l.temperatura].classe}`}>
                      {TEMPERATURA[l.temperatura].icon} {l.score}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{l.ia_ativa ? "🤖 Ativa" : "👤 Humano"}</td>
                  <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{tempoRelativo(l.ultima_interacao_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
