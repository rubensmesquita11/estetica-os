import type { FastifyReply, FastifyRequest } from "fastify";
import { db } from "./db.js";
import { HttpError } from "./errors.js";

declare module "fastify" {
  interface FastifyRequest {
    user: { id: string; email?: string };
  }
}

// Cache curto do token → usuário para não validar no Supabase a cada request.
const cache = new Map<string, { user: { id: string; email?: string }; exp: number }>();
const TTL = 60_000;

export const authHooks = {
  verify: async (token: string) => {
    const { data, error } = await db().auth.getUser(token);
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email };
  },
};

export async function requireUser(req: FastifyRequest, _reply: FastifyReply) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Faça login para continuar");

  const hit = cache.get(token);
  if (hit && hit.exp > Date.now()) {
    req.user = hit.user;
    return;
  }
  const user = await authHooks.verify(token);
  if (!user) throw new HttpError(401, "Sessão expirada. Entre de novo.");
  cache.set(token, { user, exp: Date.now() + TTL });
  if (cache.size > 5000) cache.clear();
  req.user = user;
}

/** Chave do rate limit: `sub` do JWT (sem verificar, só para agrupar) ou IP. */
export function rateKey(req: FastifyRequest): string {
  const token = req.headers.authorization?.slice(7);
  if (token) {
    try {
      const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());
      if (typeof payload.sub === "string") return `u:${payload.sub}`;
    } catch {
      /* cai no IP */
    }
  }
  return `ip:${req.ip}`;
}
