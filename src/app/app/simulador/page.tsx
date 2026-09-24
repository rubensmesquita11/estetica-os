import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { Chat } from "./chat";

export default async function SimuladorPage() {
  const orgId = await exigirOrgId();
  const supabase = await createClient();
  const { data } = await supabase.from("agents").select("nome_agente").eq("organization_id", orgId).maybeSingle();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Simulador</h1>
        <p className="mt-1 text-sm text-muted">
          Converse com o seu SDR antes de ligar no WhatsApp. É o mesmo cérebro, mas nada é gravado nem
          enviado. Não gostou de uma resposta? Ajuste o{" "}
          <Link href="/app/agente" className="text-primary underline">playbook do agente</Link> e teste de novo.
        </p>
      </div>
      <Chat nomeAgente={data?.nome_agente ?? "Ana"} />
    </div>
  );
}
