// O "cérebro" do SDR: conversa com o lead, qualifica e agenda usando Claude.
// As ferramentas (tools) não sabem de banco — quem chama injeta os handlers.
// Assim o mesmo agente roda no WhatsApp (grava no banco) e no Simulador (só mostra).
import Anthropic from "@anthropic-ai/sdk";
import type { Agent, Lead, Message, Temperatura } from "@/lib/types";
import { OBJETIVO_LABEL } from "@/lib/types";

// Sonnet 5 conversa e decide; Haiku 4.5 faz o trabalho barato (follow-ups curtos).
export const MODELO_CONVERSA = "claude-sonnet-5";
export const MODELO_RAPIDO = "claude-haiku-4-5";

// Criado sob demanda: o build não exige ANTHROPIC_API_KEY, só a execução.
let _client: Anthropic | null = null;
function claude() {
  return (_client ??= new Anthropic());
}

// ─── Ferramentas que a IA pode usar ─────────────────────────────
const TOOLS: Anthropic.Tool[] = [
  {
    name: "atualizar_qualificacao",
    description:
      "Registra o que você já descobriu sobre o lead. Chame sempre que aprender algo novo " +
      "(necessidade, orçamento, prazo, quem decide, empresa, e-mail) ou quando o nível de interesse mudar.",
    input_schema: {
      type: "object",
      properties: {
        score: {
          type: "integer",
          description: "0-100. Quão perto do cliente ideal e da compra o lead está.",
        },
        temperatura: { type: "string", enum: ["frio", "morno", "quente"] },
        status: {
          type: "string",
          enum: ["em_conversa", "qualificado", "desqualificado"],
          description:
            "qualificado = atende aos critérios e tem interesse real; desqualificado = não é cliente ideal.",
        },
        resumo: {
          type: "string",
          description: "2-4 frases para o vendedor: quem é, o que precisa, orçamento, prazo, objeções.",
        },
        nome: { type: "string" },
        empresa: { type: "string" },
        email: { type: "string" },
      },
      required: ["score", "temperatura", "status", "resumo"],
    },
  },
  {
    name: "agendar_reuniao",
    description:
      "Registra uma reunião/avaliação que o lead CONFIRMOU (dia e horário aceitos por ele). " +
      "Não use para sugerir horários — só depois do 'sim'.",
    input_schema: {
      type: "object",
      properties: {
        inicio_iso: {
          type: "string",
          description: "Data e hora no formato ISO 8601 com fuso de Brasília, ex: 2026-10-02T14:30:00-03:00",
        },
        notas: { type: "string", description: "Contexto para quem vai atender a reunião." },
      },
      required: ["inicio_iso", "notas"],
    },
  },
  {
    name: "transferir_para_humano",
    description:
      "Passa a conversa para um vendedor humano e para de responder. Use quando o lead pedir " +
      "para falar com uma pessoa, fizer uma pergunta que você não sabe responder com segurança, " +
      "negociar condições fora do que foi informado, ou estiver irritado.",
    input_schema: {
      type: "object",
      properties: { motivo: { type: "string" } },
      required: ["motivo"],
    },
  },
  {
    name: "encerrar_conversa",
    description:
      "Encerra o contato. Use quando o lead disser claramente que não tem interesse ou pedir para " +
      "não receber mais mensagens (opt-out). Depois disso ninguém mais manda follow-up.",
    input_schema: {
      type: "object",
      properties: {
        motivo: { type: "string", enum: ["sem_interesse", "opt_out", "outro"] },
        detalhe: { type: "string" },
      },
      required: ["motivo"],
    },
  },
];

export interface QualificacaoInput {
  score: number;
  temperatura: Temperatura;
  status: "em_conversa" | "qualificado" | "desqualificado";
  resumo: string;
  nome?: string;
  empresa?: string;
  email?: string;
}

export interface ToolHandlers {
  atualizarQualificacao(i: QualificacaoInput): Promise<void>;
  agendarReuniao(i: { inicio_iso: string; notas: string }): Promise<void>;
  transferirParaHumano(i: { motivo: string }): Promise<void>;
  encerrarConversa(i: { motivo: string; detalhe?: string }): Promise<void>;
}

export interface EventoIA {
  ferramenta: string;
  dados: Record<string, unknown>;
}

export interface RespostaIA {
  texto: string | null; // null = não mandar nada (ex.: transferiu para humano sem despedida)
  eventos: EventoIA[];
  pararDeResponder: boolean;
}

// ─── Prompt do sistema (estável → vai para o cache de prompt) ───
function montarSystem(agent: Agent, empresa: string): string {
  const obj = OBJETIVO_LABEL[agent.objetivo];
  const bloco = (titulo: string, v: string | null) =>
    v?.trim() ? `\n## ${titulo}\n${v.trim()}\n` : "";

  return `Você é ${agent.nome_agente}, SDR (pré-vendas) da empresa ${empresa}, atendendo leads pelo WhatsApp.

Seu trabalho: responder rápido, entender a necessidade do lead, qualificar e conduzir para o próximo passo.
Objetivo final da conversa: ${obj}.${agent.link_cta ? `\nLink para o próximo passo: ${agent.link_cta}` : ""}
Horário de atendimento humano: ${agent.horario_atendimento || "horário comercial"}.
Tom de voz: ${agent.tom || "consultivo, simpático e direto"}.
${bloco("Sobre a empresa", agent.descricao_empresa)}${bloco("O que vendemos", agent.oferta)}${bloco("Cliente ideal (ICP)", agent.publico_ideal)}${bloco("O que você precisa descobrir para qualificar", agent.perguntas_qualificacao)}${bloco("Quando NÃO é cliente (desqualificar com educação)", agent.criterios_desqualificacao)}${bloco("Objeções comuns e como responder", agent.objecoes)}
## Como escrever no WhatsApp
- Mensagens curtas (1 a 3 frases), como uma pessoa real digitando. Nada de textão.
- Uma pergunta por vez. Espelhe a linguagem do lead.
- Sem markdown, sem listas com hífen, no máximo 1 emoji quando fizer sentido.
- Nunca invente preço, prazo, desconto ou informação que não está acima. Se não souber, diga que vai confirmar com o time e use transferir_para_humano.
- Se perguntarem se você é um robô/IA, diga a verdade: é a assistente virtual da ${empresa}, e um especialista humano pode assumir quando necessário.
- Quando o lead estiver pronto, conduza para o objetivo sem enrolar. Para agendar, proponha 2 opções de horário dentro do horário de atendimento e só chame agendar_reuniao depois que ele confirmar.

## Ferramentas
Use as ferramentas ANTES de escrever sua resposta final. Chame atualizar_qualificacao sempre que descobrir algo relevante.
Sua resposta final em texto é exatamente a mensagem que será enviada ao lead no WhatsApp — escreva só ela, uma vez.`;
}

// Converte o histórico do banco no formato de mensagens da API.
function montarHistorico(historico: Pick<Message, "autor" | "conteudo">[]): Anthropic.MessageParam[] {
  const msgs: Anthropic.MessageParam[] = historico.map((m) => ({
    role: m.autor === "lead" ? "user" : "assistant",
    content: m.autor === "humano" ? `[mensagem enviada por um vendedor humano] ${m.conteudo}` : m.conteudo,
  }));
  // A API exige que a conversa comece com "user". Em prospecção ativa quem fala primeiro é a empresa.
  if (msgs[0]?.role !== "user") {
    msgs.unshift({ role: "user", content: "[contexto do sistema: a empresa iniciou esta conversa com uma abordagem ativa]" });
  }
  return msgs;
}

function contextoLead(lead: Partial<Lead>): string {
  const agora = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "full", timeStyle: "short" });
  const dados = [
    lead.nome && `Nome: ${lead.nome}`,
    lead.empresa && `Empresa: ${lead.empresa}`,
    lead.cargo && `Cargo: ${lead.cargo}`,
    lead.origem && `Origem: ${lead.origem}`,
    lead.resumo && `Resumo anterior: ${lead.resumo}`,
  ].filter(Boolean);
  return `Agora: ${agora} (horário de Brasília).\nO que já sabemos do lead:\n${dados.join("\n") || "nada ainda"}`;
}

function textoDe(content: Anthropic.ContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

// ─── Responder o lead (loop de tool use) ────────────────────────
export async function responderLead(params: {
  agent: Agent;
  empresa: string;
  lead: Partial<Lead>;
  historico: Pick<Message, "autor" | "conteudo">[];
  handlers: ToolHandlers;
}): Promise<RespostaIA> {
  const { agent, empresa, lead, historico, handlers } = params;
  const messages = montarHistorico(historico);
  const eventos: EventoIA[] = [];
  let pararDeResponder = false;
  let textoAnterior = "";

  for (let i = 0; i < 5; i++) {
    const response = await claude().messages.create({
      model: MODELO_CONVERSA,
      max_tokens: 4000,
      // Conversa de WhatsApp precisa ser rápida e barata: esforço baixo resolve.
      output_config: { effort: "low" },
      tools: TOOLS,
      system: [
        // Bloco estável primeiro, com cache: o playbook da empresa se repete em toda mensagem.
        { type: "text", text: montarSystem(agent, empresa), cache_control: { type: "ephemeral" } },
        { type: "text", text: contextoLead(lead) },
      ],
      messages,
    });

    if (response.stop_reason === "refusal") {
      // Na dúvida, humano assume. Nunca deixa o lead sem resposta por erro silencioso.
      await handlers.transferirParaHumano({ motivo: "A IA não conseguiu responder com segurança." });
      eventos.push({ ferramenta: "transferir_para_humano", dados: { motivo: "recusa do modelo" } });
      return { texto: null, eventos, pararDeResponder: true };
    }

    const toolUses = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (response.stop_reason !== "tool_use" || toolUses.length === 0) {
      const texto = textoDe(response.content) || textoAnterior;
      return { texto: texto || null, eventos, pararDeResponder };
    }

    textoAnterior = textoDe(response.content) || textoAnterior;
    messages.push({ role: "assistant", content: response.content });

    const resultados: Anthropic.ToolResultBlockParam[] = [];
    for (const tu of toolUses) {
      const input = tu.input as Record<string, unknown>;
      eventos.push({ ferramenta: tu.name, dados: input });
      try {
        switch (tu.name) {
          case "atualizar_qualificacao":
            await handlers.atualizarQualificacao(validarQualificacao(input));
            break;
          case "agendar_reuniao":
            await handlers.agendarReuniao({ inicio_iso: String(input.inicio_iso), notas: String(input.notas ?? "") });
            break;
          case "transferir_para_humano":
            await handlers.transferirParaHumano({ motivo: String(input.motivo ?? "") });
            pararDeResponder = true;
            break;
          case "encerrar_conversa":
            await handlers.encerrarConversa({ motivo: String(input.motivo ?? "outro"), detalhe: input.detalhe as string | undefined });
            pararDeResponder = true;
            break;
          default:
            throw new Error(`Ferramenta desconhecida: ${tu.name}`);
        }
        resultados.push({ type: "tool_result", tool_use_id: tu.id, content: "ok" });
      } catch (e) {
        resultados.push({
          type: "tool_result",
          tool_use_id: tu.id,
          content: e instanceof Error ? e.message : "erro",
          is_error: true,
        });
      }
    }
    messages.push({ role: "user", content: resultados });
  }

  return { texto: textoAnterior || null, eventos, pararDeResponder };
}

function validarQualificacao(i: Record<string, unknown>): QualificacaoInput {
  const temps = ["frio", "morno", "quente"];
  const status = ["em_conversa", "qualificado", "desqualificado"];
  const score = Math.max(0, Math.min(100, Math.round(Number(i.score) || 0)));
  if (!temps.includes(String(i.temperatura))) throw new Error("temperatura inválida");
  if (!status.includes(String(i.status))) throw new Error("status inválido");
  const opt = (k: string) => (typeof i[k] === "string" && (i[k] as string).trim() ? (i[k] as string).trim() : undefined);
  return {
    score,
    temperatura: i.temperatura as Temperatura,
    status: i.status as QualificacaoInput["status"],
    resumo: String(i.resumo ?? ""),
    nome: opt("nome"),
    empresa: opt("empresa"),
    email: opt("email"),
  };
}

// ─── Primeira mensagem de prospecção ativa ──────────────────────
export async function gerarAbordagem(agent: Agent, empresa: string, lead: Partial<Lead>): Promise<string> {
  const response = await claude().messages.create({
    model: MODELO_CONVERSA,
    max_tokens: 2000,
    output_config: { effort: "low" },
    system: [
      { type: "text", text: montarSystem(agent, empresa), cache_control: { type: "ephemeral" } },
      { type: "text", text: contextoLead(lead) },
    ],
    messages: [
      {
        role: "user",
        content:
          "[instrução do sistema] Escreva a PRIMEIRA mensagem de WhatsApp para este lead, que ainda não conversou com a gente. " +
          "Personalize com o que sabemos dele, diga em uma frase por que está falando com ele e termine com UMA pergunta fácil de responder. " +
          "Máximo 3 frases. Inclua de forma leve que ele pode pedir para não receber mais mensagens. Responda só com a mensagem.",
      },
    ],
  });
  return textoDe(response.content);
}

// ─── Follow-up para quem parou de responder (modelo rápido) ─────
export async function gerarFollowup(
  agent: Agent,
  empresa: string,
  lead: Partial<Lead>,
  historico: Pick<Message, "autor" | "conteudo">[],
  tentativa: number,
  ultima: boolean,
): Promise<string> {
  const conversa = historico
    .slice(-12)
    .map((m) => `${m.autor === "lead" ? "Lead" : agent.nome_agente}: ${m.conteudo}`)
    .join("\n");

  const response = await claude().messages.create({
    model: MODELO_RAPIDO,
    max_tokens: 1000,
    system: montarSystem(agent, empresa),
    messages: [
      {
        role: "user",
        content:
          `${contextoLead(lead)}\n\nConversa até agora:\n${conversa || "(sem mensagens)"}\n\n` +
          `[instrução do sistema] O lead parou de responder. Escreva o follow-up nº ${tentativa}` +
          (ultima ? " (o ÚLTIMO: avise com leveza que vai parar de mandar mensagens e deixe a porta aberta)" : "") +
          ". Retome o ponto exato em que a conversa parou, traga um motivo novo para responder (benefício, prova social ou pergunta simples) " +
          "e não repita mensagens anteriores. Máximo 2 frases. Responda só com a mensagem.",
      },
    ],
  });
  return textoDe(response.content);
}
