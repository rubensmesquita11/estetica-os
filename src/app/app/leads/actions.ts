"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import type { FormState } from "@/lib/form";
import { enviarEGravar, responderAgora } from "@/lib/sdr/engine";
import { STATUS, type Lead, type WhatsappConnection } from "@/lib/types";

// Garante que o lead é da empresa do usuário (RLS) antes de usar o cliente admin.
async function leadDaEmpresa(leadId: string) {
  const orgId = await exigirOrgId();
  const supabase = await createClient();
  const { data } = await supabase.from("leads").select("*").eq("id", leadId).single();
  if (!data) throw new Error("Lead não encontrado.");
  return { orgId, supabase, lead: data as Lead };
}

// Vendedor escreve pelo painel → IA pausa para não atropelar a conversa.
export async function enviarManual(leadId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const texto = String(fd.get("texto") ?? "").trim();
  if (!texto) return { error: "Escreva a mensagem." };
  try {
    const { orgId, supabase, lead } = await leadDaEmpresa(leadId);
    const { data: conn } = await supabase.from("whatsapp_connections").select("*").eq("organization_id", orgId).single();
    const db = createAdminClient();
    await enviarEGravar(db, conn as WhatsappConnection, lead, texto, "humano");
    await supabase.from("leads").update({ ia_ativa: false, proximo_followup_at: null }).eq("id", leadId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Falha no envio." };
  }
  revalidatePath(`/app/leads/${leadId}`);
  return { ok: "Enviado. A IA foi pausada neste lead." };
}

export async function alternarIA(leadId: string, ativar: boolean) {
  const { supabase } = await leadDaEmpresa(leadId);
  await supabase.from("leads").update({ ia_ativa: ativar }).eq("id", leadId);
  revalidatePath(`/app/leads/${leadId}`);
}

export async function iaResponderAgora(leadId: string): Promise<FormState> {
  try {
    const { orgId, supabase } = await leadDaEmpresa(leadId);
    await supabase.from("leads").update({ ia_ativa: true }).eq("id", leadId);
    await responderAgora(createAdminClient(), orgId, leadId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Falha ao responder." };
  }
  revalidatePath(`/app/leads/${leadId}`);
  return { ok: "A IA respondeu o lead." };
}

export async function mudarStatus(leadId: string, fd: FormData) {
  const status = String(fd.get("status"));
  if (!STATUS.some((s) => s.key === status)) return;
  const { supabase } = await leadDaEmpresa(leadId);
  const encerrado = ["ganho", "perdido", "desqualificado"].includes(status);
  await supabase
    .from("leads")
    .update({ status, ...(encerrado && { proximo_followup_at: null }) })
    .eq("id", leadId);
  revalidatePath(`/app/leads/${leadId}`);
  revalidatePath("/app/leads");
}
