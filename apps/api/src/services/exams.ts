import {
  GeneratedQuestionsSchema,
  ProfessorProfileSchema,
  XP,
  allocate,
  predictGrade,
  type GeneratedQuestion,
  type ProfessorProfile,
} from "@preceptor/shared";
import { generateJson } from "../ai/client.js";
import { materialBlock, professorStyleSystem } from "../ai/prompts.js";
import { subjectForUser, type QuestionRow } from "../access.js";
import { db, must } from "../db.js";
import { HttpError, forbidden, notFound } from "../errors.js";
import { checkLimit, recordUsage } from "../limits.js";
import { insertQuestions } from "./generation.js";
import { answerQuestion, awardXp, visibleSlideDocs } from "./study.js";
import { pool, similarity } from "../util.js";

const MIN_PER_QUESTION = 3;
/** Acima disso a questão gerada é considerada cópia de uma questão antiga. */
export const COPY_THRESHOLD = 0.55;

export async function getProfessorProfile(subjectId: string): Promise<ProfessorProfile | null> {
  const row = must(await db().from("professor_profiles").select("profile").eq("subject_id", subjectId).maybeSingle()) as
    | { profile: unknown }
    | null;
  if (!row) return null;
  const parsed = ProfessorProfileSchema.safeParse(row.profile);
  return parsed.success ? parsed.data : null;
}

// ---------------------------------------------------------------- simulado do material (sem IA)
export async function createMaterialExam(userId: string, subjectId: string, count: number) {
  await subjectForUser(userId, subjectId);
  await checkLimit(userId, "exam");
  const docIds = [...new Set((await visibleSlideDocs(userId, subjectId)).map((d) => d.document_id))];
  if (!docIds.length) throw new HttpError(400, "Envie um material desta matéria primeiro.");

  const mastery = must(
    await db().from("topic_mastery").select("topic, mastery").eq("user_id", userId).eq("subject_id", subjectId),
  ) as { topic: string; mastery: number }[];
  const m = new Map(mastery.map((x) => [x.topic, x.mastery]));
  const qs = must(
    await db().from("questions").select("id, topic").in("document_id", docIds).eq("origin", "generated").limit(500),
  ) as { id: string; topic: string }[];
  if (!qs.length) throw new HttpError(400, "O material ainda está sendo processado.");

  const picked = qs
    .map((q) => ({ id: q.id, w: (m.get(q.topic) ?? 50) + Math.random() * 40 }))
    .sort((a, b) => a.w - b.w)
    .slice(0, count)
    .map((q) => q.id);
  return insertExam(userId, subjectId, "material", picked);
}

// ---------------------------------------------------------------- simulado no estilo do professor
export async function createProfessorExam(userId: string, subjectId: string, count: number) {
  const subject = await subjectForUser(userId, subjectId);
  const profile = await getProfessorProfile(subjectId);
  if (!profile) throw new HttpError(400, "Envie provas antigas desta matéria para montar o perfil do professor.");
  await checkLimit(userId, "exam");

  // Trechos dos slides por tema. Tema sem trecho repassa suas questões ao tema mais cobrado que tem trecho.
  const plan = allocate(profile.topics, count);
  const ctx = new Map<string, { document_id: string; file_name: string; page: number; content: string }[]>();
  await Promise.all(
    Object.keys(plan).map(async (topic) => {
      const rows = must(
        await db().rpc("search_chunks", { p_user: userId, p_query: `${topic} ${subject.name}`, p_subject: subjectId, p_limit: 6 }),
      ) as { document_id: string; file_name: string; page: number; content: string }[];
      ctx.set(topic, rows);
    }),
  );
  const withCtx = profile.topics.map((t) => t.key).filter((t) => ctx.get(t)?.length);
  if (!withCtx.length) throw new HttpError(400, "Não achamos nos seus slides os temas que esse professor cobra. Envie os slides da matéria.");
  for (const [topic, n] of Object.entries(plan)) {
    if (n && !ctx.get(topic)?.length) {
      plan[withCtx[0]!] = (plan[withCtx[0]!] ?? 0) + n;
      plan[topic] = 0;
    }
  }

  const past = await pastQuestions(subjectId);
  const profileText = describeProfile(profile);
  const jobs = Object.entries(plan).filter(([, n]) => n > 0);

  const results = await pool(jobs, 5, async ([topic, n]) => {
    const chunks = ctx.get(topic)!;
    const examples = past.filter((p) => p.topic === topic).slice(0, 3);
    const content =
      chunks.map((c) => materialBlock(c.file_name, [{ page: c.page, content: c.content }])).join("\n") +
      (examples.length
        ? `\n\nQuestões antigas do professor sobre o tema (só para imitar o ESTILO, não copie):\n${examples.map((e) => `- ${e.stem.slice(0, 400)}`).join("\n")}`
        : "") +
      `\n\nCrie ${n} questões sobre o tema "${topic}".`;
    const out = await generateJson({
      task: "professor_questions",
      tier: "strong",
      system: professorStyleSystem(profileText),
      content,
      userId,
      schema: GeneratedQuestionsSchema,
      maxTokens: 12000,
    });
    const fresh = out.questions.filter((q) => !isCopy(q, past)).slice(0, n);
    const titleFor = (page: number | null | undefined) => chunks.find((c) => c.page === page)?.file_name ?? chunks[0]?.file_name ?? null;
    return insertQuestions(fresh, { subject_id: subjectId, origin: "professor_style" }, titleFor);
  });

  const ids = results.flatMap((r) => (r.status === "fulfilled" ? r.value.map((x) => x.id) : []));
  if (!ids.length) throw new HttpError(502, "Não conseguimos gerar o simulado agora. Tente de novo em instantes.");
  return insertExam(userId, subjectId, "professor", ids);
}

async function pastQuestions(subjectId: string) {
  const mats = must(
    await db().from("materials").select("document_id").eq("subject_id", subjectId).eq("kind", "past_exam"),
  ) as { document_id: string }[];
  if (!mats.length) return [];
  return must(
    await db().from("questions").select("stem, topic").in("document_id", mats.map((m) => m.document_id)).eq("origin", "past_exam"),
  ) as { stem: string; topic: string }[];
}

export function isCopy(q: Pick<GeneratedQuestion, "stem">, past: { stem: string }[]): boolean {
  return past.some((p) => similarity(q.stem, p.stem) >= COPY_THRESHOLD);
}

function describeProfile(p: ProfessorProfile): string {
  const fmt = (xs: { key: string; pct: number }[]) => xs.map((x) => `${x.key} ${x.pct}%`).join(", ");
  return [
    `Temas: ${fmt(p.topics)}`,
    `Formatos: ${fmt(p.formats)}`,
    `Tipo de cobrança: ${fmt(p.cobrancas)}`,
    `Dificuldade: ${fmt(p.difficulties)}`,
    `Estilo: ${p.insights.resumo}`,
    `Padrões: ${p.insights.padroes.join("; ")}`,
    `Pegadinhas: ${p.insights.pegadinhas.join("; ") || "nenhuma identificada"}`,
  ].join("\n");
}

async function insertExam(userId: string, subjectId: string, mode: "material" | "professor", ids: string[]) {
  const exam = must(
    await db()
      .from("exams")
      .insert({
        user_id: userId,
        subject_id: subjectId,
        mode,
        question_ids: ids,
        duration_min: Math.min(180, Math.max(10, ids.length * MIN_PER_QUESTION)),
      })
      .select("*")
      .single(),
  );
  await recordUsage(userId, "exam");
  return exam as unknown as { id: string };
}

// ---------------------------------------------------------------- correção do simulado
export async function submitExam(userId: string, examId: string, answers: Record<string, string>) {
  const exam = must(await db().from("exams").select("*").eq("id", examId).maybeSingle()) as {
    id: string;
    user_id: string;
    subject_id: string;
    question_ids: string[];
    submitted_at: string | null;
    result: unknown;
  } | null;
  if (!exam) throw notFound("Simulado");
  if (exam.user_id !== userId) throw forbidden();
  if (exam.submitted_at) return exam.result;

  const graded = await pool(exam.question_ids, 6, async (qid) => {
    const r = await answerQuestion(userId, qid, answers[qid] ?? "", exam.id);
    return { questionId: qid, answer: answers[qid] ?? "", ...r };
  });
  const items = graded.map((g, i) =>
    g.status === "fulfilled"
      ? g.value
      : { questionId: exam.question_ids[i]!, answer: answers[exam.question_ids[i]!] ?? "", isCorrect: false, score: 0, feedback: "Não foi possível corrigir esta questão.", error: true },
  );
  const score = Math.round((items.reduce((s, x) => s + (x.score ?? 0), 0) / Math.max(1, items.length)) * 10) / 10;

  const profile = await getProfessorProfile(exam.subject_id);
  const mastery = must(
    await db().from("topic_mastery").select("topic, mastery").eq("user_id", userId).eq("subject_id", exam.subject_id),
  ) as { topic: string; mastery: number }[];
  const predicted = predictGrade(profile?.topics ?? [], Object.fromEntries(mastery.map((m) => [m.topic, m.mastery])), score);

  const result = { score, predicted, correct: items.filter((x) => x.isCorrect).length, total: items.length, items };
  must(
    await db()
      .from("exams")
      .update({ submitted_at: new Date().toISOString(), score, predicted_grade: predicted, result })
      .eq("id", exam.id),
  );
  await awardXp(userId, XP.examFinished + result.correct * 2);
  return result;
}

export type { QuestionRow };
