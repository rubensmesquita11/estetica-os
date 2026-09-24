import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { monthKey } from "@preceptor/shared";
import { env } from "../env.js";
import { db } from "../db.js";
import { mockResponse } from "./mock.js";

export type Tier = "strong" | "fast";

export interface AiCall {
  /** Nome da tarefa (usado em logs e no modo mock). */
  task: string;
  tier: Tier;
  system: string;
  content: string | Anthropic.ContentBlockParam[];
  history?: Anthropic.MessageParam[];
  maxTokens?: number;
  /** Usuário que paga a chamada (null = processamento compartilhado). */
  userId?: string | null;
}

export interface AiResult {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export class AiError extends Error {}

// Pontos de injeção para testes.
export const aiHooks = {
  create: async (params: Anthropic.MessageCreateParamsNonStreaming): Promise<Anthropic.Message> => {
    client ??= new Anthropic({ apiKey: env().ANTHROPIC_API_KEY, maxRetries: 3 });
    return client.messages.create(params);
  },
  onUsage: async (userId: string | null | undefined, r: AiResult): Promise<void> => {
    if (!userId) return;
    await db().from("usage").insert({
      user_id: userId,
      month: monthKey(),
      kind: "ai_call",
      model: r.model,
      input_tokens: r.inputTokens,
      output_tokens: r.outputTokens,
    });
  },
  mock: (): boolean => env().AI_MOCK,
};
let client: Anthropic | null = null;

export function modelFor(tier: Tier): string {
  return tier === "strong" ? env().MODEL_STRONG : env().MODEL_FAST;
}

export async function generateText(call: AiCall): Promise<AiResult> {
  if (aiHooks.mock()) {
    const r = { text: mockResponse(call), model: "mock", inputTokens: 0, outputTokens: 0 };
    await aiHooks.onUsage(call.userId, r);
    return r;
  }

  const model = modelFor(call.tier);
  const params: Anthropic.MessageCreateParamsNonStreaming = {
    model,
    max_tokens: call.maxTokens ?? 8000,
    // O prompt de sistema é fixo por tarefa: cacheável entre alunos.
    system: [{ type: "text", text: call.system, cache_control: { type: "ephemeral" } }],
    messages: [...(call.history ?? []), { role: "user", content: call.content }],
  };
  // Haiku 4.5 não aceita `effort`; nos demais, esforço médio equilibra custo e qualidade.
  if (!model.includes("haiku")) params.output_config = { effort: call.tier === "strong" ? "medium" : "low" };

  const msg = await aiHooks.create(params);
  if (msg.stop_reason === "refusal") throw new AiError("O modelo recusou a solicitação.");

  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const r: AiResult = {
    text,
    model,
    inputTokens:
      msg.usage.input_tokens + (msg.usage.cache_read_input_tokens ?? 0) + (msg.usage.cache_creation_input_tokens ?? 0),
    outputTokens: msg.usage.output_tokens,
  };
  await aiHooks.onUsage(call.userId, r);
  if (msg.stop_reason === "max_tokens") r.text += "\n[TRUNCADO]";
  return r;
}

/** Extrai o primeiro objeto JSON do texto (tolera ```json e comentários em volta). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1]! : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AiError("Resposta sem JSON");
  return JSON.parse(body.slice(start, end + 1));
}

const JSON_RULE =
  "\n\nResponda APENAS com um objeto JSON válido, sem texto antes ou depois, sem markdown.";

/**
 * Chama o modelo pedindo JSON e valida com Zod. Se vier inválido, repete a
 * chamada UMA vez informando o erro ao modelo.
 */
export async function generateJson<S extends z.ZodType>(call: AiCall & { schema: S }): Promise<z.infer<S>> {
  const { schema, ...rest } = call;
  const first = await generateText({ ...rest, system: rest.system + JSON_RULE });
  const ok = tryParse(schema, first.text);
  if (ok.success) return ok.data;

  const retry = await generateText({
    ...rest,
    system: rest.system + JSON_RULE,
    history: [
      ...(rest.history ?? []),
      { role: "user", content: rest.content },
      { role: "assistant", content: first.text.slice(0, 20_000) || "{}" },
    ],
    content: `Seu JSON anterior era inválido: ${ok.error}. Gere novamente o JSON completo e válido.`,
  });
  const second = tryParse(schema, retry.text);
  if (second.success) return second.data;
  throw new AiError(`JSON inválido após nova tentativa (${call.task}): ${second.error}`);
}

function tryParse<S extends z.ZodType>(schema: S, text: string):
  | { success: true; data: z.infer<S> }
  | { success: false; error: string } {
  try {
    const parsed = schema.safeParse(extractJson(text));
    if (parsed.success) return { success: true, data: parsed.data };
    return {
      success: false,
      error: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}
