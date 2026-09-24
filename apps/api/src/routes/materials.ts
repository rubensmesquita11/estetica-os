import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { materialForDocument, subjectForUser } from "../access.js";
import { db, must } from "../db.js";
import { HttpError } from "../errors.js";
import { PDF_MIME, PPTX_MIME } from "../ingest/extract.js";
import { enqueue } from "../ingest/queue.js";
import { checkLimit, recordUsage } from "../limits.js";
import { rebuildProfessorProfile } from "../services/generation.js";
import { stripExt } from "../util.js";

export const MAX_BYTES = 50 * 1024 * 1024;

const CreateMaterial = z.object({
  subjectId: z.string().uuid(),
  storagePath: z.string().min(3),
  fileName: z.string().min(1).max(200),
  mime: z.enum([PDF_MIME, PPTX_MIME]),
  kind: z.enum(["slides", "past_exam"]).default("slides"),
  title: z.string().max(200).optional(),
});

export async function materialRoutes(app: FastifyInstance) {
  // O navegador sobe o arquivo direto no Storage (pasta do aluno) e chama esta rota.
  app.post("/materials", { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (req) => {
    const body = CreateMaterial.parse(req.body);
    const userId = req.user.id;
    if (!body.storagePath.startsWith(`${userId}/`)) throw new HttpError(403, "Arquivo fora da sua pasta");
    let subject;
    try {
      subject = await subjectForUser(userId, body.subjectId);
      await checkLimit(userId, "material");
    } catch (e) {
      // Não deixa arquivo órfão no Storage quando o cadastro é recusado.
      await db().storage.from("materials").remove([body.storagePath]);
      throw e;
    }

    const file = await db().storage.from("materials").download(body.storagePath);
    if (file.error) throw new HttpError(400, "Arquivo não encontrado no armazenamento");
    const bytes = Buffer.from(await file.data.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new HttpError(413, "Arquivo maior que 50 MB");
    const sha256 = createHash("sha256").update(bytes).digest("hex");

    // Mesmo arquivo já processado (por qualquer aluno): reaproveita, zero IA.
    let doc = must(await db().from("documents").select("*").eq("sha256", sha256).maybeSingle()) as {
      id: string;
      status: string;
      storage_path: string;
      kind: string;
    } | null;
    const reused = Boolean(doc);
    if (doc) {
      if (doc.storage_path !== body.storagePath) await db().storage.from("materials").remove([body.storagePath]);
    } else {
      doc = must(
        await db()
          .from("documents")
          .insert({ sha256, file_name: body.fileName, mime: body.mime, kind: body.kind, storage_path: body.storagePath })
          .select("*")
          .single(),
      );
    }

    const existing = must(
      await db().from("materials").select("*").eq("subject_id", subject.id).eq("document_id", doc!.id).maybeSingle(),
    );
    const material =
      existing ??
      must(
        await db()
          .from("materials")
          .insert({
            document_id: doc!.id,
            subject_id: subject.id,
            uploaded_by: userId,
            class_id: subject.class_id,
            title: body.title?.trim() || stripExt(body.fileName),
            kind: body.kind,
          })
          .select("*")
          .single(),
      );
    if (!existing) await recordUsage(userId, "material");

    if (!reused || doc!.status === "error") enqueue(doc!.id);
    else if (body.kind === "past_exam" && doc!.status === "ready") {
      void rebuildProfessorProfile(subject.id, userId).catch((e) => req.log.error(e, "perfil do professor"));
    }
    return { material, document: doc, reused };
  });

  app.post("/documents/:id/retry", async (req) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    await materialForDocument(req.user.id, id);
    const doc = must(await db().from("documents").select("status").eq("id", id).single()) as { status: string };
    if (doc.status !== "error") throw new HttpError(409, "O documento não está com erro");
    must(await db().from("documents").update({ status: "pending", progress: 0, error: null }).eq("id", id));
    enqueue(id);
    return { ok: true };
  });

  app.post("/subjects/:id/professor-profile/rebuild", { config: { rateLimit: { max: 3, timeWindow: "1 minute" } } }, async (req) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    await subjectForUser(req.user.id, id);
    return { profile: await rebuildProfessorProfile(id, req.user.id) };
  });
}
