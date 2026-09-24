"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import type { FormState } from "@/lib/form";

export async function salvarAgente(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = await exigirOrgId();
  const val = (k: string) => String(fd.get(k) ?? "").trim() || null;

  const dias = String(fd.get("followup_dias") ?? "")
    .split(/[,\s]+/)
    .map((d) => parseInt(d, 10))
    .filter((d) => d > 0 && d <= 60)
    .sort((a, b) => a - b);

  const supabase = await createClient();
  const { error } = await supabase
    .from("agents")
    .upsert(
      {
        organization_id: orgId,
        nome_agente: val("nome_agente") ?? "Ana",
        descricao_empresa: val("descricao_empresa"),
        oferta: val("oferta"),
        publico_ideal: val("publico_ideal"),
        perguntas_qualificacao: val("perguntas_qualificacao"),
        criterios_desqualificacao: val("criterios_desqualificacao"),
        objecoes: val("objecoes"),
        tom: val("tom"),
        objetivo: val("objetivo") ?? "agendar_reuniao",
        link_cta: val("link_cta"),
        horario_atendimento: val("horario_atendimento"),
        followup_dias: dias.length ? dias : [1, 3, 7],
        ativo: fd.get("ativo") === "on",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "organization_id" },
    );
  if (error) return { error: "Erro ao salvar: " + error.message };

  revalidatePath("/app/agente");
  return { ok: "Agente salvo. Teste no Simulador antes de ligar no WhatsApp." };
}
