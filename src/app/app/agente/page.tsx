import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { OBJETIVO_LABEL, type Agent, type Objetivo } from "@/lib/types";
import { salvarAgente } from "./actions";

function Campo({
  name,
  label,
  dica,
  valor,
  rows = 3,
  placeholder,
}: {
  name: string;
  label: string;
  dica?: string;
  valor: string | null | undefined;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {dica && <p className="-mt-1 mb-1.5 text-xs text-muted">{dica}</p>}
      {rows > 1 ? (
        <textarea id={name} name={name} rows={rows} className="input" defaultValue={valor ?? ""} placeholder={placeholder} />
      ) : (
        <input id={name} name={name} className="input" defaultValue={valor ?? ""} placeholder={placeholder} />
      )}
    </div>
  );
}

export default async function AgentePage({
  searchParams,
}: {
  searchParams: Promise<{ novo?: string }>;
}) {
  const { novo } = await searchParams;
  const orgId = await exigirOrgId();
  const supabase = await createClient();
  const { data } = await supabase.from("agents").select("*").eq("organization_id", orgId).maybeSingle();
  const a = (data ?? {}) as Partial<Agent>;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold">Agente de IA</h1>
      <p className="mt-1 text-sm text-muted">
        Este é o playbook do seu SDR. Quanto mais específico, melhor ele vende. Pense no que você
        explicaria a um pré-vendedor no primeiro dia.
      </p>

      {novo && (
        <div className="mt-4 rounded-xl border border-primary/30 bg-primary-soft p-4 text-sm">
          <b>Passo 2 de 2:</b> complete o playbook abaixo, salve e teste no{" "}
          <Link href="/app/simulador" className="font-medium text-primary underline">Simulador</Link>. Depois conecte o{" "}
          <Link href="/app/whatsapp" className="font-medium text-primary underline">WhatsApp</Link>.
        </div>
      )}

      <ActionForm action={salvarAgente} className="mt-6 space-y-6">
        <section className="card space-y-4">
          <h2 className="font-semibold">Identidade</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo name="nome_agente" label="Nome do agente" valor={a.nome_agente ?? "Ana"} rows={1} />
            <Campo name="tom" label="Tom de voz" valor={a.tom ?? "consultivo, simpático e direto"} rows={1} />
          </div>
          <Campo name="descricao_empresa" label="Sobre a empresa" valor={a.descricao_empresa}
            dica="Quem vocês são, há quanto tempo, diferenciais, números e prova social."
            placeholder="Há 8 anos no mercado, +2.000 sistemas instalados, nota 4,9 no Google, garantia de 25 anos nas placas." />
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">Oferta e cliente ideal</h2>
          <Campo name="oferta" label="O que vendemos" valor={a.oferta} rows={4}
            dica="Produtos, faixas de preço, condições de pagamento, prazos. A IA nunca inventa nada fora daqui." />
          <Campo name="publico_ideal" label="Cliente ideal (ICP)" valor={a.publico_ideal} />
          <Campo name="perguntas_qualificacao" label="O que a IA precisa descobrir" valor={a.perguntas_qualificacao} rows={4}
            placeholder={"1. Valor médio da conta de luz\n2. Casa própria ou alugada\n3. Quem decide a compra\n4. Quando quer instalar"} />
          <Campo name="criterios_desqualificacao" label="Quando NÃO é cliente" valor={a.criterios_desqualificacao}
            placeholder="Mora de aluguel, conta abaixo de R$ 200, fora da Grande SP." />
          <Campo name="objecoes" label="Objeções e respostas" valor={a.objecoes} rows={5}
            placeholder={"\"Tá caro\" → a parcela costuma ficar menor que a economia na conta.\n\"Vou pensar\" → ofereça a simulação gratuita, sem compromisso."} />
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">Próximo passo e cadência</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="objetivo">Objetivo da conversa</label>
              <select id="objetivo" name="objetivo" className="input" defaultValue={a.objetivo ?? "agendar_reuniao"}>
                {(Object.keys(OBJETIVO_LABEL) as Objetivo[]).map((k) => (
                  <option key={k} value={k}>{OBJETIVO_LABEL[k]}</option>
                ))}
              </select>
            </div>
            <Campo name="link_cta" label="Link do próximo passo (opcional)" valor={a.link_cta} rows={1}
              placeholder="https://calendly.com/sua-empresa" />
            <Campo name="horario_atendimento" label="Horários para reunião" valor={a.horario_atendimento ?? "Seg a Sex, 9h às 18h"} rows={1} />
            <Campo name="followup_dias" label="Follow-up (dias após silêncio)" valor={(a.followup_dias ?? [1, 3, 7]).join(", ")} rows={1}
              dica="Ex.: 1, 3, 7 = tenta no D+1, D+3 e D+7, depois para." />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="ativo" defaultChecked={a.ativo ?? true} className="h-4 w-4 accent-primary" />
            Agente ativo (responde e faz follow-up automaticamente)
          </label>
        </section>

        <SubmitButton className="btn-primary w-full sm:w-auto">Salvar agente</SubmitButton>
      </ActionForm>
    </div>
  );
}
