import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyError } from "fastify";
import { ZodError } from "zod";
import { AiError } from "./ai/client.js";
import { rateKey, requireUser } from "./auth.js";
import { HttpError } from "./errors.js";
import { queueSize } from "./ingest/queue.js";
import { accountRoutes, webhookRoutes } from "./routes/account.js";
import { materialRoutes } from "./routes/materials.js";
import { studyRoutes } from "./routes/study.js";

export async function buildApp(opts: { webUrl: string; logger?: boolean }) {
  const app = Fastify({ logger: opts.logger ?? true, bodyLimit: 1_000_000, trustProxy: true });

  await app.register(cors, {
    origin: opts.webUrl.split(",").map((s) => s.trim()),
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
  });
  // Rate limit por usuário já autenticado (roda no preHandler, depois do auth
  // no onRequest) ou por IP nas rotas públicas. Rotas de IA têm limites próprios.
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute", hook: "preHandler", keyGenerator: rateKey });

  app.setErrorHandler((err: FastifyError | Error, req, reply) => {
    if (err instanceof HttpError) return reply.status(err.status).send({ error: err.message, code: err.code });
    if (err instanceof ZodError) return reply.status(400).send({ error: "Dados inválidos", issues: err.issues });
    if (err instanceof AiError) {
      req.log.error(err);
      return reply.status(502).send({ error: "A IA não respondeu direito agora. Tente de novo." });
    }
    const status = (err as FastifyError).statusCode;
    if (status && status < 500) return reply.status(status).send({ error: err.message });
    req.log.error(err);
    return reply.status(500).send({ error: "Erro interno" });
  });

  app.get("/health", async () => ({ ok: true, queue: queueSize() }));

  await app.register(webhookRoutes);
  await app.register(async (authed) => {
    authed.addHook("onRequest", requireUser);
    await authed.register(materialRoutes);
    await authed.register(studyRoutes);
    await authed.register(accountRoutes);
  });

  return app;
}
