import type { Share } from "./schemas.js";

export const XP = {
  flashcard: 2,
  questionCorrect: 10,
  questionWrong: 3,
  examFinished: 50,
  sessionFinished: 30,
} as const;

/** Dias inteiros até a prova no fuso de São Paulo (0 = hoje, negativo = já passou). */
export function daysUntil(examDate: string | null | undefined, now = new Date()): number | null {
  if (!examDate) return null;
  const today = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = examDate.slice(0, 10).split("-").map(Number);
  const exam = new Date(y!, m! - 1, d!);
  return Math.round((exam.getTime() - today.getTime()) / 86_400_000);
}

export function todaySP(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** Distribuição percentual (soma 100, arredondada) de uma lista de chaves. */
export function distribution(keys: string[]): Share[] {
  const counts = new Map<string, number>();
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  const total = keys.length || 1;
  return [...counts.entries()]
    .map(([key, n]) => ({ key, pct: Math.round((n / total) * 1000) / 10 }))
    .sort((a, b) => b.pct - a.pct);
}

/**
 * Reparte `total` questões seguindo uma distribuição (método do maior resto),
 * para o simulado no estilo do professor manter a mesma proporção de temas.
 */
export function allocate(shares: Share[], total: number): Record<string, number> {
  const sum = shares.reduce((s, x) => s + x.pct, 0) || 1;
  const raw = shares.map((s) => ({ key: s.key, exact: (s.pct / sum) * total }));
  const out: Record<string, number> = {};
  let used = 0;
  for (const r of raw) {
    out[r.key] = Math.floor(r.exact);
    used += out[r.key]!;
  }
  const byRemainder = [...raw].sort((a, b) => (b.exact % 1) - (a.exact % 1));
  for (let i = 0; used < total && byRemainder.length; i = (i + 1) % byRemainder.length) {
    out[byRemainder[i]!.key]! += 1;
    used += 1;
  }
  return out;
}

/**
 * Nota prevista (0–10): domínio de cada tema ponderado pelo peso do tema na
 * prova do professor. Temas sem histórico contam como 50%.
 */
export function predictGrade(topics: Share[], mastery: Record<string, number>, fallback: number | null = null): number | null {
  if (!topics.length) return fallback;
  const sum = topics.reduce((s, t) => s + t.pct, 0) || 1;
  const hasData = topics.some((t) => mastery[t.key] !== undefined);
  if (!hasData) return fallback;
  const weighted = topics.reduce((s, t) => s + (t.pct / sum) * (mastery[t.key] ?? 50), 0);
  return Math.round(weighted) / 10;
}

export function formatSource(material: string, page: number | null | undefined, kind: "slides" | "past_exam" = "slides"): string {
  if (!page) return `[${material}]`;
  return `[${material}, ${kind === "slides" ? "slide" : "p."} ${page}]`;
}
