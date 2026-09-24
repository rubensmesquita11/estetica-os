import type Anthropic from "@anthropic-ai/sdk";
import {
  FlashcardsSchema,
  GeneratedQuestionsSchema,
  PastExamExtractionSchema,
  ProfessorInsightsSchema,
  SummarySchema,
  distribution,
  formatSource,
  type GeneratedQuestion,
  type ProfessorProfile,
  type Summary,
} from "@preceptor/shared";
import { generateJson, generateText } from "../ai/client.js";
import {
  OCR_SYSTEM,
  PAST_EXAM_SYSTEM,
  PROFESSOR_INSIGHTS_SYSTEM,
  SUMMARY_SYSTEM,
  flashcardsSystem,
  materialBlock,
  questionsSystem,
  type Page,
} from "../ai/prompts.js";
import { db, must } from "../db.js";
import { extractPages, type ExtractedPage } from "../ingest/extract.js";
import { pool, stripExt } from "../util.js";

// Processamento de um documento: extrai → transcreve páginas-imagem →
// indexa trechos → gera resumo, flashcards e questões em lotes paralelos.
// Roda UMA vez por arquivo (sha256); a turma inteira reaproveita.

export interface DocumentRow {
  id: string;
  sha256: string;
  file_name: string;
  mime: string;
  kind: "slides" | "past_exam";
  storage_path: string;
  status: string;
}

const BATCH_PAGES = 10;
const BATCH_CHARS = 30_000;
const AI_CONCURRENCY = 6;

async function setStatus(id: string, patch: Record<string, unknown>) {
  must(await db().from("documents").update(patch).eq("id", id));
}

export async function processDocument(documentId: string): Promise<void> {
  const doc = must(await db().from("documents").select("*").eq("id", documentId).single()) as DocumentRow;
  const payer = await firstUploader(documentId);
  try {
    await setStatus(doc.id, { status: "extracting", progress: 5, stage: "Lendo o arquivo", error: null });
    const file = await db().storage.from("materials").download(doc.storage_path);
    if (file.error) throw new Error(`Falha ao baixar arquivo: ${file.error.message}`);
    const pages = await extractPages(new Uint8Array(await file.data.arrayBuffer()), doc.mime);
    await setStatus(doc.id, { page_count: pages.length, progress: 15, stage: `${pages.length} páginas lidas` });

    const chunks = await transcribeVisualPages(doc.id, pages, payer);
    must(await db().from("document_chunks").delete().eq("document_id", doc.id));
    if (chunks.length) must(await db().from("document_chunks").insert(chunks.map((c) => ({ document_id: doc.id, ...c }))));
    const usable = chunks.filter((c) => c.content.length >= 10);
    if (!usable.length) throw new Error("Não encontramos texto no arquivo.");

    await setStatus(doc.id, { status: "generating", progress: 30, stage: "Gerando conteúdo" });
    if (doc.kind === "slides") await generateSlidesContent(doc, usable, payer);
    else await analyzePastExam(doc, usable, payer);

    await setStatus(doc.id, { status: "ready", progress: 100, stage: "Pronto", processed_at: new Date().toISOString() });
  } catch (e) {
    await setStatus(doc.id, { status: "error", stage: "Erro", error: (e as Error).message.slice(0, 500) });
    throw e;
  }
}

async function firstUploader(documentId: string): Promise<string | null> {
  const rows = must(
    await db().from("materials").select("uploaded_by").eq("document_id", documentId).order("created_at").limit(1),
  ) as { uploaded_by: string }[];
  return rows[0]?.uploaded_by ?? null;
}

// ---------------------------------------------------------------- páginas-imagem
async function transcribeVisualPages(docId: string, pages: ExtractedPage[], payer: string | null) {
  const visual = pages.filter((p) => p.visual);
  let done = 0;
  const results = await pool(visual, 4, async (p) => {
    const content: Anthropic.ContentBlockParam[] =
      p.visual!.kind === "pdf"
        ? [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: p.visual!.data } }]
        : p.visual!.images.map((img) => ({
            type: "image" as const,
            source: { type: "base64" as const, media_type: img.mediaType, data: img.data },
          }));
    content.push({ type: "text", text: `Transcreva a página ${p.page}.` });
    const r = await generateText({ task: "ocr", tier: "fast", system: OCR_SYSTEM, content, maxTokens: 2000, userId: payer });
    done++;
    await setStatus(docId, { progress: 15 + Math.round((15 * done) / visual.length), stage: `Lendo imagens (${done}/${visual.length})` });
    return r.text.trim();
  });
  const ocr = new Map(visual.map((p, i) => [p.page, results[i]!.status === "fulfilled" ? (results[i] as PromiseFulfilledResult<string>).value : ""]));

  return pages.map((p) => {
    const extra = ocr.get(p.page);
    const content = [p.text, extra].filter(Boolean).join("\n").trim();
    return { page: p.page, content, from_image: Boolean(extra) };
  });
}

// ---------------------------------------------------------------- slides
export function batchPages(pages: Page[]): Page[][] {
  const batches: Page[][] = [];
  let cur: Page[] = [];
  let chars = 0;
  for (const p of pages) {
    if (cur.length && (cur.length >= BATCH_PAGES || chars + p.content.length > BATCH_CHARS)) {
      batches.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push({ page: p.page, content: p.content.slice(0, BATCH_CHARS) });
    chars += p.content.length;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

/** Quantidades por lote: 40 slides → ~36 flashcards e 20 questões. */
export function batchTargets(pagesInBatch: number) {
  const cards = Math.min(12, Math.max(4, Math.round(pagesInBatch * 0.9)));
  const big = pagesInBatch >= 5;
  return { cards, mcq: Math.max(2, Math.round(pagesInBatch * 0.3)), short: big ? 1 : 0, case: big ? 1 : 0 };
}

async function generateSlidesContent(doc: DocumentRow, pages: Page[], payer: string | null) {
  const title = stripExt(doc.file_name);
  const batches = batchPages(pages);
  // Reprocessamento (ex.: após falha) não pode duplicar conteúdo.
  must(await db().from("flashcards").delete().eq("document_id", doc.id));
  must(await db().from("questions").delete().eq("document_id", doc.id).eq("origin", "generated"));

  type Task = { kind: "summary" | "flashcards" | "questions"; batch: Page[] };
  const tasks: Task[] = batches.flatMap((batch) => [
    { kind: "summary" as const, batch },
    { kind: "flashcards" as const, batch },
    { kind: "questions" as const, batch },
  ]);

  const summaryTopics: Summary["topics"][] = new Array(batches.length);
  let done = 0;
  const results = await pool(tasks, AI_CONCURRENCY, async (t) => {
    // O bloco do material vem primeiro e é cacheado: as 3 tarefas do lote compartilham o prefixo.
    const content: Anthropic.ContentBlockParam[] = [
      { type: "text", text: materialBlock(title, t.batch), cache_control: { type: "ephemeral" } },
    ];
    if (t.kind === "summary") {
      content.push({ type: "text", text: "Gere o resumo em tópicos deste material." });
      const s = await generateJson({ task: "summary", tier: "fast", system: SUMMARY_SYSTEM, content, userId: payer, schema: SummarySchema });
      summaryTopics[batches.indexOf(t.batch)] = s.topics;
    } else if (t.kind === "flashcards") {
      const target = batchTargets(t.batch.length);
      content.push({ type: "text", text: `Crie ${target.cards} flashcards deste material.` });
      const f = await generateJson({ task: "flashcards", tier: "fast", system: flashcardsSystem(target.cards), content, userId: payer, schema: FlashcardsSchema });
      const valid = f.cards.filter((c) => t.batch.some((p) => p.page === c.page));
      if (valid.length)
        must(
          await db().from("flashcards").insert(
            valid.map((c) => ({
              document_id: doc.id,
              front: c.front,
              back: c.back,
              topic: c.topic,
              source_page: c.page,
              source_ref: formatSource(title, c.page),
            })),
          ),
        );
    } else {
      const target = batchTargets(t.batch.length);
      content.push({ type: "text", text: "Crie as questões deste material." });
      const q = await generateJson({ task: "questions", tier: "strong", system: questionsSystem(target), content, userId: payer, schema: GeneratedQuestionsSchema, maxTokens: 12000 });
      await insertQuestions(q.questions, { document_id: doc.id, origin: "generated" }, title);
    }
    done++;
    await setStatus(doc.id, { progress: 30 + Math.round((65 * done) / tasks.length), stage: stageLabel(done, tasks.length) });
  });

  const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
  const topics = summaryTopics.filter(Boolean).flat();
  if (topics.length) must(await db().from("summaries").upsert({ document_id: doc.id, content: { topics } }));
  if (failed.length === results.length) throw failed[0]!.reason;
  if (failed.length) console.warn(`[doc ${doc.id}] ${failed.length} tarefas falharam:`, failed.map((f) => String(f.reason)).join(" | "));
}

function stageLabel(done: number, total: number) {
  return done < total ? `Gerando resumo, flashcards e questões (${done}/${total})` : "Finalizando";
}

export async function insertQuestions(
  qs: GeneratedQuestion[],
  base: { document_id?: string | null; subject_id?: string | null; origin: string },
  sourceTitle: string | ((page: number | null | undefined) => string | null),
) {
  if (!qs.length) return [];
  const rows = qs.map((q) => {
    const title = typeof sourceTitle === "function" ? sourceTitle(q.page) : sourceTitle;
    return {
      ...base,
      format: q.format,
      stem: q.stem,
      options: q.format === "mcq" ? q.options : null,
      answer: q.answer,
      explanation: q.explanation,
      topic: q.topic,
      subtopic: q.subtopic ?? null,
      difficulty: q.difficulty,
      cobranca: q.cobranca ?? null,
      source_ref: title ? formatSource(title, q.page) : null,
    };
  });
  return must(await db().from("questions").insert(rows).select("id")) as { id: string }[];
}

// ---------------------------------------------------------------- provas antigas
async function analyzePastExam(doc: DocumentRow, pages: Page[], payer: string | null) {
  const subjects = must(
    await db().from("materials").select("subject_id").eq("document_id", doc.id),
  ) as { subject_id: string }[];
  const known = await knownTopics(subjects.map((s) => s.subject_id));

  await setStatus(doc.id, { progress: 40, stage: "Extraindo e classificando questões" });
  const batches = batchPages(pages);
  const results = await pool(batches, AI_CONCURRENCY, (batch) =>
    generateJson({
      task: "past_exam",
      tier: "strong",
      system: PAST_EXAM_SYSTEM.replace("{TEMAS}", known.length ? known.join(", ") : "nenhum ainda"),
      content: materialBlock(stripExt(doc.file_name), batch, "past_exam"),
      userId: payer,
      schema: PastExamExtractionSchema,
      maxTokens: 16000,
    }),
  );
  const questions = results.flatMap((r) => (r.status === "fulfilled" ? r.value.questions : []));
  if (!questions.length) throw new Error("Não encontramos questões nesta prova.");

  must(await db().from("questions").delete().eq("document_id", doc.id));
  must(
    await db().from("questions").insert(
      questions.map((q) => ({
        document_id: doc.id,
        origin: "past_exam",
        format: q.format,
        stem: q.stem,
        options: q.options ?? null,
        answer: q.answer ?? "",
        explanation: "Questão de prova antiga.",
        topic: q.topic,
        subtopic: q.subtopic ?? null,
        difficulty: q.difficulty,
        cobranca: q.cobranca,
      })),
    ),
  );

  await setStatus(doc.id, { progress: 80, stage: "Montando o perfil do professor" });
  for (const s of new Set(subjects.map((x) => x.subject_id))) await rebuildProfessorProfile(s, payer);
}

async function knownTopics(subjectIds: string[]): Promise<string[]> {
  if (!subjectIds.length) return [];
  const mats = must(await db().from("materials").select("document_id").in("subject_id", subjectIds)) as { document_id: string }[];
  if (!mats.length) return [];
  const rows = must(
    await db().from("questions").select("topic").in("document_id", mats.map((m) => m.document_id)).limit(500),
  ) as { topic: string }[];
  return [...new Set(rows.map((r) => r.topic))].slice(0, 40);
}

/** Perfil do professor: distribuições calculadas em código + leitura qualitativa da IA. */
export async function rebuildProfessorProfile(subjectId: string, payer: string | null): Promise<ProfessorProfile | null> {
  const exams = must(
    await db().from("materials").select("document_id").eq("subject_id", subjectId).eq("kind", "past_exam"),
  ) as { document_id: string }[];
  const docIds = [...new Set(exams.map((e) => e.document_id))];
  const qs = docIds.length
    ? (must(
        await db()
          .from("questions")
          .select("stem, format, topic, subtopic, difficulty, cobranca, options")
          .in("document_id", docIds)
          .eq("origin", "past_exam"),
      ) as { stem: string; format: string; topic: string; subtopic: string | null; difficulty: string; cobranca: string; options: unknown }[])
    : [];
  if (!qs.length) {
    must(await db().from("professor_profiles").delete().eq("subject_id", subjectId));
    return null;
  }

  const topics = distribution(qs.map((q) => q.topic));
  const stats = {
    topics,
    formats: distribution(qs.map((q) => q.format)),
    cobrancas: distribution(qs.map((q) => q.cobranca)),
    difficulties: distribution(qs.map((q) => q.difficulty)),
    topTopics: topics.slice(0, 5).map((t) => t.key),
  };
  const sample = qs
    .slice(0, 60)
    .map((q, i) => `${i + 1}. [${q.topic} | ${q.format} | ${q.cobranca} | ${q.difficulty}] ${q.stem.slice(0, 350)}`)
    .join("\n");
  const insights = await generateJson({
    task: "professor_insights",
    tier: "strong",
    system: PROFESSOR_INSIGHTS_SYSTEM,
    content: `Estatísticas (${qs.length} questões de ${docIds.length} prova(s)):\n${JSON.stringify(stats)}\n\nQuestões:\n${sample}`,
    userId: payer,
    schema: ProfessorInsightsSchema,
  });

  const profile: ProfessorProfile = { ...stats, insights };
  must(
    await db().from("professor_profiles").upsert({
      subject_id: subjectId,
      profile,
      exam_count: docIds.length,
      question_count: qs.length,
      updated_at: new Date().toISOString(),
    }),
  );
  return profile;
}
