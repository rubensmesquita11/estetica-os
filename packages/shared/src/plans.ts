// Limites por plano. Conferidos SEMPRE no backend (apps/api/src/limits.ts);
// o frontend só usa para mostrar ao aluno quanto falta.

export type Plan = "free" | "pro";
export type LimitKind = "material" | "tutor" | "exam";

export interface PlanLimit {
  /** "total" = desde sempre; "month" = por mês corrente */
  window: "total" | "month";
  max: number;
}

export const PLAN_LIMITS: Record<Plan, Record<LimitKind, PlanLimit>> = {
  free: {
    material: { window: "total", max: 2 },
    tutor: { window: "month", max: 20 },
    exam: { window: "total", max: 1 },
  },
  // Pro é "ilimitado" dentro de um teto de uso justo que protege a margem
  // (conta no README, seção "Custo de IA por aluno").
  pro: {
    material: { window: "month", max: 25 },
    tutor: { window: "month", max: 200 },
    exam: { window: "month", max: 15 },
  },
};

export const PRICES = {
  month: { cents: 2990, label: "R$ 29,90/mês" },
  year: { cents: 19900, label: "R$ 199/ano" },
} as const;

export const LIMIT_LABEL: Record<LimitKind, string> = {
  material: "materiais",
  tutor: "mensagens com o Preceptor",
  exam: "simulados",
};

export function monthKey(d = new Date()): string {
  return d.toISOString().slice(0, 7);
}

export function effectivePlan(plan: Plan, proUntil: string | null | undefined, now = new Date()): Plan {
  if (plan !== "pro") return "free";
  if (proUntil && new Date(proUntil) < now) return "free";
  return "pro";
}
