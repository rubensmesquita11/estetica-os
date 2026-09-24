"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import type { FormState } from "@/lib/form";
import { abordarLead } from "@/lib/sdr/engine";
import { normalizarTelefone } from "@/lib/types";

const MAX_POR_LOTE = 30;

// Cola de planilha: uma linha por lead → nome; telefone; empresa; cargo
// Aceita ; , ou TAB como separador (copiar do Excel/Sheets gera TAB).
export async function importarLeads(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = await exigirOrgId();
  const origem = String(fd.get("origem") ?? "").trim() || "importacao";
  const linhas = String(fd.get("lista") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const vistos = new Set<string>();
  const leads = [];
  let invalidos = 0;
  for (const linha of linhas) {
    const sep = linha.includes("\t") ? "\t" : linha.includes(";") ? ";" : ",";
    const [nome, tel, empresa, cargo] = linha.split(sep).map((c) => c?.trim() || null);
    const telefone = normalizarTelefone(tel ?? "");
    if (telefone.length < 12 || vistos.has(telefone)) {
      invalidos++;
      continue;
    }
    vistos.add(telefone);
    leads.push({ organization_id: orgId, nome, telefone, empresa, cargo, origem, status: "novo" });
  }
  if (!leads.length) return { error: "Nenhuma linha válida. Formato: nome; telefone; empresa; cargo" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .upsert(leads, { onConflict: "organization_id,telefone", ignoreDuplicates: true })
    .select("id");
  if (error) return { error: "Erro ao importar: " + error.message };

  revalidatePath("/app/prospeccao");
  const novos = data?.length ?? 0;
  return {
    ok: `${novos} lead(s) importado(s).` +
      (leads.length - novos ? ` ${leads.length - novos} já existiam.` : "") +
      (invalidos ? ` ${invalidos} linha(s) ignorada(s) (telefone inválido ou repetido).` : ""),
  };
}

// A IA escreve e envia a primeira mensagem para os próximos N leads "novos".
export async function abordarLote(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = await exigirOrgId();
  const qtd = Math.min(MAX_POR_LOTE, Math.max(1, parseInt(String(fd.get("quantidade") ?? "10"), 10) || 10));

  const supabase = await createClient();
  const { data } = await supabase
    .from("leads")
    .select("id")
    .eq("status", "novo")
    .is("ultima_interacao_at", null)
    .order("created_at", { ascending: true })
    .limit(qtd);
  if (!data?.length) return { error: "Nenhum lead novo para abordar. Importe uma lista primeiro." };

  const db = createAdminClient();
  let ok = 0;
  const erros: string[] = [];
  for (const [i, l] of data.entries()) {
    try {
      await abordarLead(db, orgId, l.id);
      ok++;
    } catch (e) {
      erros.push(e instanceof Error ? e.message : "erro");
      if (erros.length >= 3) break; // provavelmente WhatsApp/agente mal configurado
    }
    // Intervalo aleatório entre envios: padrão humano, menos risco de bloqueio.
    if (i < data.length - 1) await new Promise((r) => setTimeout(r, 3000 + Math.random() * 4000));
  }

  revalidatePath("/app/prospeccao");
  revalidatePath("/app/leads");
  if (!ok) return { error: "Nenhuma abordagem enviada: " + erros[0] };
  return { ok: `${ok} abordagem(ns) enviada(s).` + (erros.length ? ` ${erros.length} falha(s): ${erros[0]}` : "") };
}
