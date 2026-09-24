import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { getProfile, usageSummary } from "../limits.js";
import { deleteAccount } from "../services/account.js";
import { createCheckout, createPortal, handleStripeEvent, verifyWebhook } from "../services/billing.js";

export async function accountRoutes(app: FastifyInstance) {
  app.get("/me", async (req) => ({ profile: await getProfile(req.user.id), ...(await usageSummary(req.user.id)) }));

  app.post("/billing/checkout", async (req) => {
    const body = z.object({ interval: z.enum(["month", "year"]), method: z.enum(["card", "pix"]).default("card") }).parse(req.body);
    return createCheckout(req.user.id, req.user.email, body.interval, body.method);
  });

  app.post("/billing/portal", async (req) => createPortal(req.user.id));

  app.delete("/account", { config: { rateLimit: { max: 2, timeWindow: "1 minute" } } }, async (req) => {
    const { confirm } = z.object({ confirm: z.literal("EXCLUIR") }).parse(req.body);
    void confirm;
    return deleteAccount(req.user.id);
  });
}

/** Webhook do Stripe: sem auth de usuário e com corpo cru para validar a assinatura. */
export async function webhookRoutes(app: FastifyInstance) {
  app.addContentTypeParser("application/json", { parseAs: "buffer" }, (_req, body, done) => done(null, body));
  app.post("/billing/webhook", async (req) => {
    const event = verifyWebhook(req.body as Buffer, req.headers["stripe-signature"] as string | undefined);
    const result = await handleStripeEvent(event);
    req.log.info({ type: event.type, result }, "stripe webhook");
    return { received: true, result };
  });
}
