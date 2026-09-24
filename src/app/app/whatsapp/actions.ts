"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import type { FormState } from "@/lib/form";
import { normalizarTelefone, type WhatsappConnection } from "@/lib/types";
import { configurarWebhook, enviarTexto } from "@/lib/whatsapp/evolution";
import { urlDoWebhook } from "@/lib/url";

export async function salvarWhatsapp(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = await exigirOrgId();
  const val = (k: string) => String(fd.get(k) ?? "").trim() || null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("whatsapp_connections")
    .upsert(
      { organization_id: orgId, api_url: val("api_url"), api_key: val("api_key"), instance: val("instance") },
      { onConflict: "organization_id" },
    )
    .select()
    .single();
  if (error || !data) return { error: "Erro ao salvar: " + error?.message };
  revalidatePath("/app/whatsapp");

  // Já tenta apontar o webhook sozinho: um passo manual a menos para o cliente.
  try {
    const conn = data as WhatsappConnection;
    await configurarWebhook(conn, await urlDoWebhook(conn.webhook_token));
    return { ok: "Conectado! Webhook configurado automaticamente. Mande um 'oi' para o número e veja a IA responder." };
  } catch (e) {
    return {
      error:
        "Dados salvos, mas não consegui configurar o webhook automaticamente (" +
        (e instanceof Error ? e.message : "erro") +
        "). Cole a URL do webhook manualmente no painel da Evolution.",
    };
  }
}

export async function testarEnvio(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = await exigirOrgId();
  const telefone = normalizarTelefone(String(fd.get("telefone") ?? ""));
  if (telefone.length < 12) return { error: "Informe um número com DDD." };

  const supabase = await createClient();
  const { data } = await supabase.from("whatsapp_connections").select("*").eq("organization_id", orgId).single();
  try {
    await enviarTexto(data as WhatsappConnection, telefone, "✅ Teste do Prospecta: seu WhatsApp está conectado!");
    return { ok: "Mensagem enviada. Confira o WhatsApp." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Falha no envio." };
  }
}
