import type Anthropic from "@anthropic-ai/sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { SummarySchema } from "@preceptor/shared";
import { aiHooks, extractJson, generateJson } from "./client.js";

process.env.SUPABASE_URL = "http://localhost";
process.env.SUPABASE_SERVICE_ROLE_KEY = "x".repeat(20);
process.env.ANTHROPIC_API_KEY = "sk-test";

const valid = JSON.stringify({ topics: [{ title: "IC", conceito: "c", mecanismo: "m", clinica: "cl", oQueCai: "o", sources: [1] }] });

function reply(text: string): Anthropic.Message {
  return {
    id: "m",
    type: "message",
    role: "assistant",
    model: "x",
    content: [{ type: "text", text, citations: null }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 5 },
  } as unknown as Anthropic.Message;
}

let calls: Anthropic.MessageCreateParamsNonStreaming[];
beforeEach(() => {
  calls = [];
  aiHooks.mock = () => false;
  aiHooks.onUsage = async () => {};
});

const base = { task: "summary", tier: "fast" as const, system: "s", content: "c", schema: SummarySchema };

describe("generateJson", () => {
  it("aceita JSON dentro de ```json", async () => {
    aiHooks.create = async (p) => (calls.push(p), reply("Aqui:\n```json\n" + valid + "\n```"));
    const r = await generateJson(base);
    expect(r.topics[0]!.title).toBe("IC");
    expect(calls).toHaveLength(1);
  });

  it("repete UMA vez quando o JSON vem inválido, informando o erro", async () => {
    const outs = ['{"topics": []}', valid];
    aiHooks.create = async (p) => (calls.push(p), reply(outs.shift()!));
    const r = await generateJson(base);
    expect(r.topics).toHaveLength(1);
    expect(calls).toHaveLength(2);
    const last = calls[1]!.messages.at(-1)!;
    expect(String(last.content)).toContain("inválido");
  });

  it("falha após a segunda resposta inválida", async () => {
    aiHooks.create = async (p) => (calls.push(p), reply("não sei"));
    await expect(generateJson(base)).rejects.toThrow("JSON inválido após nova tentativa");
    expect(calls).toHaveLength(2);
  });

  it("não manda effort para Haiku e manda para os demais", async () => {
    process.env.MODEL_FAST = "claude-haiku-4-5";
    aiHooks.create = async (p) => (calls.push(p), reply(valid));
    await generateJson(base);
    expect(calls[0]!.model).toBe("claude-haiku-4-5");
    expect(calls[0]!.output_config).toBeUndefined();
    await generateJson({ ...base, tier: "strong" });
    expect(calls[1]!.output_config?.effort).toBe("medium");
  });

  it("extractJson ignora texto em volta", () => {
    expect(extractJson('ok {"a": {"b": 1}} fim')).toEqual({ a: { b: 1 } });
  });
});
