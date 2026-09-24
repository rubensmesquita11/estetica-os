import { db, must } from "../db.js";
import { env } from "../env.js";
import { processDocument } from "../services/generation.js";

// Fila em memória com concorrência limitada. O estado real fica na tabela
// `documents` (status/progress), então um restart só precisa reenfileirar os
// documentos que ficaram no meio do caminho (resumePending).

const waiting: string[] = [];
const active = new Set<string>();

export function enqueue(documentId: string) {
  if (active.has(documentId) || waiting.includes(documentId)) return;
  waiting.push(documentId);
  pump();
}

function pump() {
  while (active.size < env().PROCESS_CONCURRENCY && waiting.length) {
    const id = waiting.shift()!;
    active.add(id);
    const started = Date.now();
    processDocument(id)
      .then(() => console.info(`[fila] documento ${id} pronto em ${((Date.now() - started) / 1000).toFixed(1)}s`))
      .catch((e) => console.error(`[fila] documento ${id} falhou:`, (e as Error).message))
      .finally(() => {
        active.delete(id);
        pump();
      });
  }
}

export async function resumePending() {
  const rows = must(
    await db().from("documents").select("id").in("status", ["pending", "extracting", "generating"]),
  ) as { id: string }[];
  rows.forEach((r) => enqueue(r.id));
  if (rows.length) console.info(`[fila] retomando ${rows.length} documento(s)`);
}

export function queueSize() {
  return { active: active.size, waiting: waiting.length };
}
