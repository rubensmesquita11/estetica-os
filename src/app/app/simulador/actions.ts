"use server";

import { createClient } from "@/lib/supabase/server";
import { exigirOrgId } from "@/lib/auth";
import { gerarAbordagem, responderLead, type EventoIA } from "@/lib/sdr/agent";
import type { Agent, Message } from "@/lib/types";

export interface MsgSimulada {
  autor: Message["autor"];
  conteudo: string;
}

export interface ResultadoSimulacao {
  texto?: string | null;
  eventos?: EventoIA[];
  encerrou?: boolean;
  error?: string;
}

async function contexto() {
  const orgId = await exigirOrgId();
  const supabase = await createClient();
  const [{ data: agent }, { data: org }] = await Promise.all([
    supabase.from("agents").select("*").eq("organization_id", orgId).maybeSingle(),
    supabase.from("organizations").select("nome").eq("id", orgId).single(),
  ]);
  if (!agent) throw new Error("Configure o agente primeiro.");
  return { agent: agent as Agent, empresa: (org?.nome as string) ?? "nossa empresa" };
}

// Roda o MESMO agente do WhatsApp, mas as ferramentas só registram o que fariam.
export async function simular(historico: MsgSimulada[]): Promise<ResultadoSimulacao> {
  try {
    const { agent, empresa } = await contexto();
    const r = await responderLead({
      agent,
      empresa,
      lead: { nome: "Lead de teste", origem: "simulador" },
      historico: historico.slice(-40),
      handlers: {
        async atualizarQualificacao() {},
        async agendarReuniao(i) {
          if (isNaN(new Date(i.inicio_iso).getTime())) throw new Error("Data inválida. Use ISO 8601.");
        },
        async transferirParaHumano() {},
        async encerrarConversa() {},
      },
    });
    return { texto: r.texto, eventos: r.eventos, encerrou: r.pararDeResponder };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro ao simular." };
  }
}

export async function simularAbordagem(nome: string, empresaLead: string): Promise<ResultadoSimulacao> {
  try {
    const { agent, empresa } = await contexto();
    const texto = await gerarAbordagem(agent, empresa, { nome: nome || null, empresa: empresaLead || null, origem: "lista importada" });
    return { texto, eventos: [] };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro ao simular." };
  }
}
