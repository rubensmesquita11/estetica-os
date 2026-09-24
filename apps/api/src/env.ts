import { z } from "zod";

const Env = z.object({
  PORT: z.coerce.number().default(8787),
  WEB_URL: z.string().default("http://localhost:5173"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10),
  ANTHROPIC_API_KEY: z.string().optional(),
  MODEL_STRONG: z.string().default("claude-sonnet-5"),
  MODEL_FAST: z.string().default("claude-haiku-4-5"),
  AI_MOCK: z
    .string()
    .optional()
    .transform((v) => v === "true" || v === "1"),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  PROCESS_CONCURRENCY: z.coerce.number().default(2),
});

export type Env = z.infer<typeof Env>;

let cached: Env | null = null;
export function env(): Env {
  if (!cached) {
    const parsed = Env.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(`Variáveis de ambiente inválidas: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`);
    }
    if (!parsed.data.AI_MOCK && !parsed.data.ANTHROPIC_API_KEY) {
      throw new Error("Defina ANTHROPIC_API_KEY ou AI_MOCK=true");
    }
    cached = parsed.data;
  }
  return cached;
}
