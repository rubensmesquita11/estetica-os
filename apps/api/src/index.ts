import { buildApp } from "./app.js";
import { env } from "./env.js";
import { resumePending } from "./ingest/queue.js";

const e = env();
const app = await buildApp({ webUrl: e.WEB_URL });
await app.listen({ port: e.PORT, host: "0.0.0.0" });
if (e.AI_MOCK) app.log.warn("AI_MOCK ativo: conteúdo gerado é falso");
await resumePending().catch((err) => app.log.error(err, "falha ao retomar fila"));
