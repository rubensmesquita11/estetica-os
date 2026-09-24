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
