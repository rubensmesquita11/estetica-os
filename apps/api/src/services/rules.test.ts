import { describe, expect, it } from "vitest";
import { batchPages, batchTargets } from "./generation.js";
import { isCopy } from "./exams.js";
import { similarity } from "../util.js";

describe("metas de geração", () => {
  it("40 slides → ≥30 flashcards e ≥15 questões", () => {
    const pages = Array.from({ length: 40 }, (_, i) => ({ page: i + 1, content: "texto ".repeat(50) }));
    const batches = batchPages(pages);
    expect(batches).toHaveLength(4);
    const t = batches.map((b) => batchTargets(b.length));
    expect(t.reduce((s, x) => s + x.cards, 0)).toBeGreaterThanOrEqual(30);
    expect(t.reduce((s, x) => s + x.mcq + x.short + x.case, 0)).toBeGreaterThanOrEqual(15);
  });

  it("lote respeita limite de caracteres", () => {
    const pages = Array.from({ length: 4 }, (_, i) => ({ page: i + 1, content: "x".repeat(20_000) }));
    expect(batchPages(pages).length).toBeGreaterThanOrEqual(3);
  });
});

describe("anticópia de prova antiga", () => {
  const past = [{ stem: "Paciente de 60 anos com dispneia aos esforços, ortopneia e edema. Qual a classe NYHA?" }];
  it("barra paráfrase próxima", () => {
    expect(isCopy({ stem: "Paciente de 60 anos com dispneia aos esforços, ortopneia e edema. Qual é a classe NYHA?" }, past)).toBe(true);
  });
  it("aceita questão nova do mesmo tema", () => {
    expect(isCopy({ stem: "Mulher de 45 anos, chagásica, com FEVE 30% em uso de furosemida. Qual droga reduz mortalidade?" }, past)).toBe(false);
  });
  it("similaridade ignora acentos", () => {
    expect(similarity("coração", "coracao")).toBe(1);
  });
});

describe("rate limit", () => {
  it("usa o usuário verificado, nunca o JWT cru", async () => {
    process.env.SUPABASE_URL = "http://localhost";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "x".repeat(20);
    process.env.AI_MOCK = "true";
    const { authHooks } = await import("../auth.js");
    authHooks.verify = async (t) => (t === "ok" ? { id: "11111111-1111-4111-8111-111111111111" } : null);
    const { buildApp } = await import("../app.js");
    const app = await buildApp({ webUrl: "http://x", logger: false });
    // JWT forjado com sub de outra pessoa → 401 antes de tocar no limite de ninguém
    const forged = `x.${Buffer.from(JSON.stringify({ sub: "vitima" })).toString("base64url")}.y`;
    const r = await app.inject({ method: "GET", url: "/today", headers: { authorization: `Bearer ${forged}` } });
    expect(r.statusCode).toBe(401);
    expect(r.headers["x-ratelimit-remaining"]).toBeUndefined();
    await app.close();
  });
});
