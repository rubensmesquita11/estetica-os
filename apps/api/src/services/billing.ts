import Stripe from "stripe";
import { PRICES } from "@preceptor/shared";
import { env } from "../env.js";
import { db, must } from "../db.js";
import { HttpError } from "../errors.js";
import { getProfile } from "../limits.js";

// Cartão → assinatura recorrente no Stripe.
// Pix → pagamento avulso que libera 1 mês ou 1 ano de Pro (pro_until),
// porque o Pix não é cobrado automaticamente todo mês pelo Checkout.

let client: Stripe | null = null;
export function stripe(): Stripe | null {
  if (!env().STRIPE_SECRET_KEY) return null;
  client ??= new Stripe(env().STRIPE_SECRET_KEY!);
  return client;
}

function requireStripe(): Stripe {
  const s = stripe();
  if (!s) throw new HttpError(503, "Pagamentos não configurados (STRIPE_SECRET_KEY).");
  return s;
}

export type Interval = "month" | "year";
export type Method = "card" | "pix";

const PIX_DAYS: Record<Interval, number> = { month: 31, year: 366 };

async function ensureCustomer(userId: string, email: string | undefined): Promise<string> {
  const p = await getProfile(userId);
  if (p.stripe_customer_id) return p.stripe_customer_id;
  const c = await requireStripe().customers.create({ email, name: p.full_name ?? undefined, metadata: { userId } });
  must(await db().from("profiles").update({ stripe_customer_id: c.id }).eq("id", userId));
  return c.id;
}

export async function createCheckout(userId: string, email: string | undefined, interval: Interval, method: Method) {
  const s = requireStripe();
  const customer = await ensureCustomer(userId, email);
  const price = PRICES[interval];
  const product_data = { name: `Preceptor Pro (${interval === "month" ? "mensal" : "anual"})` };
  const base = {
    customer,
    client_reference_id: userId,
    success_url: `${env().WEB_URL}/perfil?checkout=ok`,
    cancel_url: `${env().WEB_URL}/perfil?checkout=cancelado`,
    metadata: { userId, interval, method },
    locale: "pt-BR" as const,
  };

  const session =
    method === "card"
      ? await s.checkout.sessions.create({
          ...base,
          mode: "subscription",
          payment_method_types: ["card"],
          line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: price.cents, recurring: { interval }, product_data } }],
          subscription_data: { metadata: { userId, interval } },
        })
      : await s.checkout.sessions.create({
          ...base,
          mode: "payment",
          payment_method_types: ["pix"],
          line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: price.cents, product_data } }],
        });
  return { url: session.url };
}

export async function createPortal(userId: string) {
  const p = await getProfile(userId);
  if (!p.stripe_customer_id) throw new HttpError(400, "Você ainda não tem assinatura.");
  const session = await requireStripe().billingPortal.sessions.create({
    customer: p.stripe_customer_id,
    return_url: `${env().WEB_URL}/perfil`,
  });
  return { url: session.url };
}

// ---------------------------------------------------------------- webhook
export function verifyWebhook(raw: Buffer, signature: string | undefined): Stripe.Event {
  if (!env().STRIPE_WEBHOOK_SECRET) throw new HttpError(503, "STRIPE_WEBHOOK_SECRET ausente");
  if (!signature) throw new HttpError(400, "Assinatura ausente");
  try {
    return requireStripe().webhooks.constructEvent(raw, signature, env().STRIPE_WEBHOOK_SECRET!);
  } catch {
    throw new HttpError(400, "Assinatura inválida");
  }
}

export async function handleStripeEvent(event: Stripe.Event): Promise<string> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId ?? session.client_reference_id;
      const interval = (session.metadata?.interval ?? "month") as Interval;
      if (!userId) return "sem usuário";
      if (session.mode === "subscription" && session.subscription) {
        const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
        await setPlan(userId, { plan: "pro", plan_interval: interval, stripe_subscription_id: subId, pro_until: null });
        return "assinatura ativada";
      }
      if (session.mode === "payment" && session.payment_status === "paid") {
        await extendPix(userId, interval);
        return "pix confirmado";
      }
      return "aguardando pagamento";
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const userId = sub.metadata?.userId ?? (await userByCustomer(String(sub.customer)));
      if (!userId) return "sem usuário";
      const active = event.type === "customer.subscription.updated" && ["active", "trialing", "past_due"].includes(sub.status);
      if (active) {
        await setPlan(userId, { plan: "pro", stripe_subscription_id: sub.id, pro_until: null });
        return "assinatura ativa";
      }
      // Cancelou: volta para free, a menos que ainda tenha Pix pago em vigor.
      const p = await getProfile(userId);
      const pixValid = p.pro_until && new Date(p.pro_until) > new Date();
      await setPlan(userId, { plan: pixValid ? "pro" : "free", stripe_subscription_id: null });
      return "assinatura encerrada";
    }
    default:
      return "ignorado";
  }
}

async function userByCustomer(customerId: string): Promise<string | null> {
  const row = must(await db().from("profiles").select("id").eq("stripe_customer_id", customerId).maybeSingle()) as { id: string } | null;
  return row?.id ?? null;
}

async function setPlan(userId: string, patch: Record<string, unknown>) {
  must(await db().from("profiles").update(patch).eq("id", userId));
}

async function extendPix(userId: string, interval: Interval) {
  const p = await getProfile(userId);
  const start = p.pro_until && new Date(p.pro_until) > new Date() ? new Date(p.pro_until) : new Date();
  const until = new Date(start.getTime() + PIX_DAYS[interval] * 86_400_000);
  // Se já tem assinatura no cartão, o Pix só estende a data de segurança.
  await setPlan(userId, { plan: "pro", plan_interval: interval, pro_until: p.stripe_subscription_id ? null : until.toISOString() });
}
