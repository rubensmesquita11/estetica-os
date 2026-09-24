import { LIMIT_LABEL, PLAN_LIMITS, effectivePlan, monthKey, type LimitKind, type Plan } from "@preceptor/shared";
import { db, must } from "./db.js";
import { HttpError } from "./errors.js";

export interface Profile {
  id: string;
  full_name: string | null;
  university: string | null;
  semester: number | null;
  plan: Plan;
  plan_interval: string | null;
  pro_until: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  streak: number;
  xp: number;
}

export async function getProfile(userId: string): Promise<Profile> {
  return must(await db().from("profiles").select("*").eq("id", userId).single()) as Profile;
}

export async function usedCount(userId: string, kind: LimitKind, window: "total" | "month"): Promise<number> {
  let q = db().from("usage").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", kind);
  if (window === "month") q = q.eq("month", monthKey());
  const { count, error } = await q;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** Bloqueia com 402 quando o plano do aluno estourou o limite. */
export async function checkLimit(userId: string, kind: LimitKind): Promise<Plan> {
  const p = await getProfile(userId);
  const plan = effectivePlan(p.plan, p.pro_until);
  const limit = PLAN_LIMITS[plan][kind];
  const used = await usedCount(userId, kind, limit.window);
  if (used >= limit.max) {
    const msg =
      plan === "free"
        ? `Você atingiu o limite do plano gratuito (${limit.max} ${LIMIT_LABEL[kind]}${limit.window === "month" ? " por mês" : ""}). Assine o Pro para continuar.`
        : `Você atingiu o teto de uso justo do mês (${limit.max} ${LIMIT_LABEL[kind]}). Ele renova no próximo mês.`;
    throw new HttpError(402, msg, "limit_reached");
  }
  return plan;
}

export async function recordUsage(userId: string, kind: LimitKind): Promise<void> {
  must(await db().from("usage").insert({ user_id: userId, month: monthKey(), kind }));
}

export async function usageSummary(userId: string) {
  const p = await getProfile(userId);
  const plan = effectivePlan(p.plan, p.pro_until);
  const out: Record<string, { used: number; max: number; window: string }> = {};
  for (const kind of Object.keys(PLAN_LIMITS[plan]) as LimitKind[]) {
    const l = PLAN_LIMITS[plan][kind];
    out[kind] = { used: await usedCount(userId, kind, l.window), max: l.max, window: l.window };
  }
  return { plan, limits: out };
}
