// Sobe gateway (Auth/Storage falsos + PostgREST real) e a API em AI_MOCK,
// para testar o app web localmente sem Supabase/Anthropic.
// Uso: (dentro de e2e/run.sh com DEV_STACK=1) → mantém tudo rodando.
import { startGateway, signJwt } from "./gateway.js";

const gw = await startGateway(process.env.PGRST_URL!);
Object.assign(process.env, {
  SUPABASE_URL: gw.url,
  SUPABASE_SERVICE_ROLE_KEY: signJwt({ role: "service_role", exp: Math.floor(Date.now() / 1000) + 86400 * 30 }, process.env.JWT_SECRET!),
  AI_MOCK: "true",
  WEB_URL: process.env.WEB_URL ?? "http://localhost:5173",
  PORT: process.env.PORT ?? "8787",
});
await import("../src/index.js");
console.log(`\ngateway: ${gw.url}\nanon key: ${signJwt({ role: "anon", exp: Math.floor(Date.now() / 1000) + 86400 * 30 }, process.env.JWT_SECRET!)}`);
