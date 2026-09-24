import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db, must } from "../db.js";
import { forbidden, notFound } from "../errors.js";
import { createMaterialExam, createProfessorExam, submitExam } from "../services/exams.js";
import { answerQuestion, completeToday, reviewFlashcard, todaySession } from "../services/study.js";
import { askTutor } from "../services/tutor.js";

const Id = z.object({ id: z.string().uuid() });
const AI_LIMIT = { config: { rateLimit: { max: 12, timeWindow: "1 minute" } } };

export async function studyRoutes(app: FastifyInstance) {
  app.post("/flashcards/:id/review", async (req) => {
    const { id } = Id.parse(req.params);
    const { rating } = z.object({ rating: z.enum(["errei", "dificil", "bom", "facil"]) }).parse(req.body);
    return reviewFlashcard(req.user.id, id, rating);
  });

  app.post("/questions/:id/answer", AI_LIMIT, async (req) => {
    const { id } = Id.parse(req.params);
    const { answer } = z.object({ answer: z.string().max(5000) }).parse(req.body);
    return answerQuestion(req.user.id, id, answer);
  });

  app.get("/today", async (req) => todaySession(req.user.id));
  app.post("/today/complete", async (req) => completeToday(req.user.id));

  app.post("/exams", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req) => {
    const body = z
      .object({
        subjectId: z.string().uuid(),
        mode: z.enum(["material", "professor"]),
        count: z.number().int().min(5).max(40).default(20),
      })
      .parse(req.body);
    const exam =
      body.mode === "professor"
        ? await createProfessorExam(req.user.id, body.subjectId, body.count)
        : await createMaterialExam(req.user.id, body.subjectId, body.count);
    return { id: exam.id };
  });

  // Questões do simulado SEM gabarito enquanto não entregue.
  app.get("/exams/:id", async (req) => {
    const { id } = Id.parse(req.params);
    const exam = must(await db().from("exams").select("*").eq("id", id).maybeSingle()) as {
      user_id: string;
      question_ids: string[];
      submitted_at: string | null;
    } | null;
    if (!exam) throw notFound("Simulado");
    if (exam.user_id !== req.user.id) throw forbidden();
    const rows = must(
      await db().from("questions").select("id, format, stem, options, topic, source_ref").in("id", exam.question_ids),
    ) as { id: string; options: { label: string; text: string }[] | null }[];
    const byId = new Map(rows.map((r) => [r.id, r]));
    const questions = exam.question_ids
      .map((qid) => byId.get(qid))
      .filter(Boolean)
      .map((q) => ({ ...q!, options: exam.submitted_at ? q!.options : q!.options?.map(({ label, text }) => ({ label, text })) ?? null }));
    return { ...exam, questions };
  });

  app.post("/exams/:id/submit", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req) => {
    const { id } = Id.parse(req.params);
    const { answers } = z.object({ answers: z.record(z.string(), z.string().max(5000)) }).parse(req.body);
    return submitExam(req.user.id, id, answers);
  });

  app.post("/chat", AI_LIMIT, async (req) => {
    const body = z
      .object({
        subjectId: z.string().uuid().nullable().default(null),
        message: z.string().min(1).max(4000),
        mistake: z.object({ questionId: z.string().uuid(), answer: z.string().max(5000) }).nullish(),
      })
      .parse(req.body);
    return askTutor(req.user.id, body);
  });
}
