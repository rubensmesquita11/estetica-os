import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env.js";

// Cliente com service role: ignora RLS. Toda rota precisa checar acesso
// explicitamente (src/access.ts) antes de ler ou escrever em nome do aluno.
let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  if (!client) {
    client = createClient(env().SUPABASE_URL, env().SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Lança erro do Supabase ou devolve o dado. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
