// Motor do SDR: liga o agente de IA ao banco e ao WhatsApp.
// Roda no servidor com o cliente admin (webhook e cron não têm usuário logado),
// por isso TODA consulta aqui filtra por organization_id explicitamente.
import { createAdminClient } from "@/lib/supabase/server";
import { enviarTexto, type MensagemRecebida } from "@/lib/whatsapp/evolution";
import { gerarAbordagem, gerarFollowup, responderLead, type ToolHandlers } from "@/lib/sdr/agent";
import {
  STATUS_ABERTOS,
  type Agent,
  type Lead,
  type Message,
  type WhatsappConnection,
} from "@/lib/types";

type Admin = ReturnType<typeof createAdminClient>;

const DIA_MS = 24 * 60 * 60 * 1000;
// Espera o lead terminar de digitar (ele costuma mandar 2-3 mensagens seguidas).
const ESPERA_DIGITACAO_MS = 8000;

export async function carregarContexto(db: Admin, orgId: string) {
  const [{ data: agent }, { data: org }, { data: conn }] = await Promise.all([
    db.from("agents").select("*").eq("organization_id", orgId).maybeSingle(),
    db.from("organizations").select("nome").eq("id", orgId).single(),
    db.from("whatsapp_connections").select("*").eq("organization_id", orgId).maybeSingle(),
  ]);
  return {
    agent: agent as Agent | null,
    empresa: (org?.nome as string) ?? "nossa empresa",
    conn: conn as WhatsappConnection | null,
  };
}

async function historico(db: Admin, leadId: string) {
  const { data } = await db
    .from("messages")
    .select("autor, conteudo, whatsapp_id, direcao, created_at")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: true })
    .limit(60);
  return (data ?? []) as Message[];
}

// Próximo follow-up a partir da cadência (ex.: [1,3,7] = D+1, D+3, D+7 após a última msg).
function proximoFollowup(agent: Agent, enviados: number): string | null {
  const dias = agent.followup_dias?.length ? agent.followup_dias : [1, 3, 7];
  if (enviados >= dias.length) return null;
  const intervalo = dias[enviados] - (enviados > 0 ? dias[enviados - 1] : 0);
  return new Date(Date.now() + Math.max(intervalo, 1) * DIA_MS).toISOString();
}

// Envia pelo WhatsApp e grava a mensagem.
export async function enviarEGravar(
  db: Admin,
  conn: WhatsappConnection,
  lead: Pick<Lead, "id" | "organization_id" | "telefone">,
  texto: string,
  autor: "ia" | "humano",
) {
  // Grava ANTES de enviar: o webhook do próprio envio (fromMe) pode chegar antes do
  // fim do fetch, e sem o registro ele acharia que um humano respondeu.
  const { data: msg, error } = await db
    .from("messages")
    .insert({ organization_id: lead.organization_id, lead_id: lead.id, direcao: "out", autor, conteudo: texto })
    .select("id")
    .single();
  if (error) throw error;
  try {
    const { id } = await enviarTexto(conn, lead.telefone, texto);
    if (id) await db.from("messages").update({ whatsapp_id: id }).eq("id", msg.id);
  } catch (e) {
    await db.from("messages").delete().eq("id", msg.id);
    throw e;
  }
  await db.from("leads").update({ ultima_interacao_at: new Date().toISOString() }).eq("id", lead.id);
}

function handlersDoBanco(db: Admin, lead: Lead): ToolHandlers {
  return {
    async atualizarQualificacao(i) {
      await db
        .from("leads")
        .update({
          score: i.score,
          temperatura: i.temperatura,
          status: i.status,
          resumo: i.resumo,
          ...(i.nome && { nome: i.nome }),
          ...(i.empresa && { empresa: i.empresa }),
          ...(i.email && { email: i.email }),
        })
        .eq("id", lead.id);
    },
    async agendarReuniao(i) {
      const inicio = new Date(i.inicio_iso);
      if (isNaN(inicio.getTime())) throw new Error("Data inválida. Use ISO 8601.");
      await db.from("meetings").insert({
        organization_id: lead.organization_id,
        lead_id: lead.id,
        inicio: inicio.toISOString(),
        notas: i.notas,
      });
      await db
        .from("leads")
        .update({ status: "reuniao_agendada", temperatura: "quente", proximo_followup_at: null })
        .eq("id", lead.id);
    },
    async transferirParaHumano(i) {
      await db
        .from("leads")
        .update({
          ia_ativa: false,
          proximo_followup_at: null,
          resumo: [lead.resumo, `⚠️ Pediu humano: ${i.motivo}`].filter(Boolean).join("\n"),
        })
        .eq("id", lead.id);
    },
    async encerrarConversa(i) {
      await db
        .from("leads")
        .update({
          status: "perdido",
          ia_ativa: false,
          proximo_followup_at: null,
          resumo: [lead.resumo, `Encerrado: ${i.motivo}${i.detalhe ? ` — ${i.detalhe}` : ""}`]
            .filter(Boolean)
            .join("\n"),
        })
        .eq("id", lead.id);
    },
  };
}

// A IA lê a conversa inteira e responde o lead (se ainda estiver ativa).
export async function responderAgora(db: Admin, orgId: string, leadId: string) {
  const { agent, empresa, conn } = await carregarContexto(db, orgId);
  if (!agent?.ativo || !conn) return;

  const { data } = await db.from("leads").select("*").eq("id", leadId).eq("organization_id", orgId).single();
  const lead = data as Lead | null;
  if (!lead?.ia_ativa) return;

  const msgs = await historico(db, lead.id);
  const resposta = await responderLead({ agent, empresa, lead, historico: msgs, handlers: handlersDoBanco(db, lead) });

  if (resposta.texto) await enviarEGravar(db, conn, lead, resposta.texto, "ia");

  // Mandou mensagem e a conversa segue aberta → agenda o próximo follow-up.
  const { data: atual } = await db.from("leads").select("status, ia_ativa").eq("id", lead.id).single();
  if (!resposta.pararDeResponder && atual?.ia_ativa && STATUS_ABERTOS.includes(atual.status)) {
    await db
      .from("leads")
      .update({ followups_enviados: 0, proximo_followup_at: proximoFollowup(agent, 0) })
      .eq("id", lead.id);
  }
}

// Chegou mensagem pelo webhook do WhatsApp.
export async function processarRecebida(db: Admin, conn: WhatsappConnection, msg: MensagemRecebida) {
  const orgId = conn.organization_id;
  const agora = new Date().toISOString();

  // Ignora duplicatas (a Evolution pode reenviar o mesmo evento).
  if (msg.whatsappId) {
    const { data: dup } = await db.from("messages").select("id").eq("whatsapp_id", msg.whatsappId).limit(1);
    if (dup?.length) return { responder: false as const };
  }

  let { data: lead } = await db
    .from("leads")
    .select("*")
    .eq("organization_id", orgId)
    .eq("telefone", msg.telefone)
    .maybeSingle();

  // Mensagem enviada pelo próprio celular da empresa = um humano respondeu → IA sai de cena.
  if (msg.fromMe) {
    if (!lead) return { responder: false as const };
    // Nossa própria mensagem ainda sendo gravada (webhook chegou antes do insert).
    const { data: recente } = await db
      .from("messages")
      .select("id")
      .eq("lead_id", lead.id)
      .eq("direcao", "out")
      .eq("conteudo", msg.texto)
      .gte("created_at", new Date(Date.now() - 2 * 60 * 1000).toISOString())
      .limit(1);
    if (recente?.length) return { responder: false as const };
    await db.from("messages").insert({
      organization_id: orgId,
      lead_id: lead.id,
      direcao: "out",
      autor: "humano",
      conteudo: msg.texto,
      whatsapp_id: msg.whatsappId,
    });
    await db.from("leads").update({ ia_ativa: false, proximo_followup_at: null, ultima_interacao_at: agora }).eq("id", lead.id);
    return { responder: false as const };
  }

  if (!lead) {
    const { data: novo, error } = await db
      .from("leads")
      .insert({ organization_id: orgId, telefone: msg.telefone, nome: msg.nome, origem: "whatsapp_inbound", status: "em_conversa" })
      .select()
      .single();
    if (error) throw error;
    lead = novo;
  }

  const { data: inserida } = await db
    .from("messages")
    .insert({ organization_id: orgId, lead_id: lead.id, direcao: "in", autor: "lead", conteudo: msg.texto, whatsapp_id: msg.whatsappId })
    .select("id")
    .single();

  // Lead respondeu → zera a cadência de follow-up.
  await db
    .from("leads")
    .update({
      ultima_resposta_lead_at: agora,
      ultima_interacao_at: agora,
      followups_enviados: 0,
      proximo_followup_at: null,
      ...(lead.status === "novo" && { status: "em_conversa" }),
      ...(!lead.nome && msg.nome && { nome: msg.nome }),
    })
    .eq("id", lead.id);

  return { responder: lead.ia_ativa as boolean, orgId, leadId: lead.id as string, mensagemId: inserida?.id as string };
}

// Espera o lead parar de digitar; só responde se esta ainda for a última mensagem dele.
export async function responderComDebounce(db: Admin, orgId: string, leadId: string, mensagemId: string) {
  await new Promise((r) => setTimeout(r, ESPERA_DIGITACAO_MS));
  const { data: ultima } = await db
    .from("messages")
    .select("id")
    .eq("lead_id", leadId)
    .eq("direcao", "in")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (ultima?.id !== mensagemId) return; // chegou outra depois; aquela vai responder tudo junto
  await responderAgora(db, orgId, leadId);
}

// Prospecção ativa: IA escreve e envia a primeira mensagem.
export async function abordarLead(db: Admin, orgId: string, leadId: string) {
  const { agent, empresa, conn } = await carregarContexto(db, orgId);
  if (!agent) throw new Error("Configure o agente antes de prospectar.");
  if (!conn?.api_url) throw new Error("Conecte o WhatsApp antes de prospectar.");

  const { data } = await db.from("leads").select("*").eq("id", leadId).eq("organization_id", orgId).single();
  const lead = data as Lead | null;
  if (!lead) throw new Error("Lead não encontrado.");

  const texto = await gerarAbordagem(agent, empresa, lead);
  if (!texto) throw new Error("A IA não gerou a mensagem.");
  await enviarEGravar(db, conn, lead, texto, "ia");
  await db
    .from("leads")
    .update({ status: "em_conversa", followups_enviados: 0, proximo_followup_at: proximoFollowup(agent, 0) })
    .eq("id", lead.id);
}

// Cron: manda follow-up para quem parou de responder.
export async function rodarFollowups(db: Admin, limite = 50) {
  const { data } = await db
    .from("leads")
    .select("*")
    .lte("proximo_followup_at", new Date().toISOString())
    .eq("ia_ativa", true)
    .in("status", STATUS_ABERTOS)
    .order("proximo_followup_at", { ascending: true })
    .limit(limite);

  const resultado = { enviados: 0, erros: 0 };
  const contextos = new Map<string, Awaited<ReturnType<typeof carregarContexto>>>();

  for (const lead of (data ?? []) as Lead[]) {
    try {
      if (!contextos.has(lead.organization_id)) {
        contextos.set(lead.organization_id, await carregarContexto(db, lead.organization_id));
      }
      const { agent, empresa, conn } = contextos.get(lead.organization_id)!;
      if (!agent?.ativo || !conn?.api_url) {
        await db.from("leads").update({ proximo_followup_at: null }).eq("id", lead.id);
        continue;
      }
      const dias = agent.followup_dias?.length ? agent.followup_dias : [1, 3, 7];
      const tentativa = lead.followups_enviados + 1;
      const msgs = await historico(db, lead.id);
      const texto = await gerarFollowup(agent, empresa, lead, msgs, tentativa, tentativa >= dias.length);
      if (texto) await enviarEGravar(db, conn, lead, texto, "ia");
      await db
        .from("leads")
        .update({ followups_enviados: tentativa, proximo_followup_at: proximoFollowup(agent, tentativa) })
        .eq("id", lead.id);
      resultado.enviados++;
    } catch (e) {
      console.error("[followup]", lead.id, e);
      resultado.erros++;
    }
  }
  return resultado;
}
