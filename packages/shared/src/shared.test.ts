import { describe, expect, it } from "vitest";
import { allocate, distribution, predictGrade, daysUntil } from "./study.js";
import { sm2, NEW_CARD } from "./sm2.js";
import { GeneratedQuestionSchema } from "./schemas.js";
import { effectivePlan } from "./plans.js";

describe("sm2", () => {
  const now = new Date("2026-01-01T12:00:00Z");
  it("errei volta em 10 min e zera repetições", () => {
    const r = sm2({ ...NEW_CARD, repetitions: 3, intervalDays: 10 }, "errei", now);
    expect(r.repetitions).toBe(0);
    expect(r.lapses).toBe(1);
    expect(r.dueAt.getTime() - now.getTime()).toBe(600_000);
  });
  it("sequência bom → 1, 6, ~15 dias", () => {
    let s = sm2(NEW_CARD, "bom", now);
    expect(s.intervalDays).toBe(1);
    s = sm2(s, "bom", now);
    expect(s.intervalDays).toBe(6);
    s = sm2(s, "bom", now);
    expect(s.intervalDays).toBe(15);
  });
  it("ease nunca cai abaixo de 1.3", () => {
    let s = { ...NEW_CARD };
    for (let i = 0; i < 20; i++) s = sm2(s, "errei", now);
    expect(s.ease).toBe(1.3);
  });
});

describe("study helpers", () => {
  it("distribution soma ~100", () => {
    const d = distribution(["a", "a", "b", "c"]);
    expect(d[0]).toEqual({ key: "a", pct: 50 });
    expect(d.reduce((s, x) => s + x.pct, 0)).toBe(100);
  });
  it("allocate respeita o total", () => {
    const a = allocate([{ key: "x", pct: 45 }, { key: "y", pct: 35 }, { key: "z", pct: 20 }], 20);
    expect(Object.values(a).reduce((s, n) => s + n, 0)).toBe(20);
    expect(a).toEqual({ x: 9, y: 7, z: 4 });
  });
  it("predictGrade pondera pelo peso do tema", () => {
    expect(predictGrade([{ key: "a", pct: 50 }, { key: "b", pct: 50 }], { a: 100, b: 60 })).toBe(8);
    expect(predictGrade([{ key: "a", pct: 100 }], {}, 7)).toBe(7);
  });
  it("daysUntil", () => {
    expect(daysUntil("2026-01-11", new Date("2026-01-01T15:00:00Z"))).toBe(10);
    expect(daysUntil(null)).toBeNull();
  });
  it("plano pro vencido vira free", () => {
    expect(effectivePlan("pro", "2020-01-01")).toBe("free");
    expect(effectivePlan("pro", null)).toBe("pro");
  });
});

describe("schemas", () => {
  const base = { stem: "Qual a principal causa de IC com FE reduzida?", explanation: "x", topic: "IC", difficulty: "media" };
  it("mcq exige 5 alternativas A–E e gabarito letra", () => {
    const opts = ["A", "B", "C", "D", "E"].map((label) => ({ label, text: "t", explanation: "e" }));
    expect(GeneratedQuestionSchema.safeParse({ ...base, format: "mcq", options: opts, answer: "C" }).success).toBe(true);
    expect(GeneratedQuestionSchema.safeParse({ ...base, format: "mcq", options: opts.slice(0, 4), answer: "C" }).success).toBe(false);
    expect(GeneratedQuestionSchema.safeParse({ ...base, format: "mcq", options: opts, answer: "cardiopatia" }).success).toBe(false);
  });
  it("discursiva não exige alternativas", () => {
    expect(GeneratedQuestionSchema.safeParse({ ...base, format: "short", answer: "Isquemia" }).success).toBe(true);
  });
});
