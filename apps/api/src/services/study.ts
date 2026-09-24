import {
  DiscursiveGradeSchema,
  NEW_CARD,
  XP,
  daysUntil,
  sm2,
  todaySP,
  type Rating,
} from "@preceptor/shared";
import { generateJson } from "../ai/client.js";
import { GRADE_SYSTEM } from "../ai/prompts.js";
import { materialForDocument, questionForUser, userClassIds, visibleSubjects, type QuestionRow } from "../access.js";
import { db, must } from "../db.js";
import { notFound } from "../errors.js";

// ---------------------------------------------------------------- correção
export interface GradeResult {
  isCorrect: boolean;
  score: number; // 0..10
  feedback: string;
  faltou: string[];
}

export async function grade(userId: string, q: QuestionRow, answer: string): Promise<GradeResult> {
  if (q.format === "mcq") {
    const ok = answer.trim().toUpperCase() === q.answer.trim().toUpperCase();
    const chosen = q.options?.find((o) => o.label === answer.trim().toUpperCase());
    return {
      isCorrect: ok,
      score: ok ? 10 : 0,
      feedback: ok ? q.explanation : chosen?.explanation ?? q.explanation,
      faltou: [],
    };
  }
  if (answer.trim().length < 3) {
    return { isCorrect: false, score: 0, feedback: "Resposta em branco.", faltou: [] };
  }
  const g = await generateJson({
    task: "grade",
    tier: "strong",
    system: GRADE_SYSTEM,
    content: `Enunciado: ${q.stem}\n\nResposta-modelo: ${q.answer || "(sem gabarito oficial; avalie pelo conhecimento médico)"}\n\nResposta do aluno: ${answer.slice(0, 4000)}`,
    userId,
    schema: DiscursiveGradeSchema,
    maxTokens: 1500,
  });
  return { isCorrect: g.score >= 6, score: g.score, feedback: g.feedback, faltou: g.faltou };
}

/** Corrige, grava a tentativa, atualiza domínio do tema e dá XP. */
export async function answerQuestion(userId: string, questionId: string, answer: string, examId: string | null = null) {
  const { q, subjectId } = await questionForUser(userId, questionId);
  const g = await grade(userId, q, answer);
  must(
    await db().from("attempts").insert({
      user_id: userId,
      question_id: q.id,
      subject_id: subjectId,
      exam_id: examId,
      answer,
      is_correct: g.isCorrect,
      score: q.format === "mcq" ? null : g.score,
      feedback: g.feedback,
      topic: q.topic,
    }),
  );
  const mastery = must(await db().rpc("refresh_mastery", { p_user: userId, p_subject: subjectId, p_topic: q.topic })) as number;
  if (!examId) await awardXp(userId, g.isCorrect ? XP.questionCorrect : XP.questionWrong);
  return {
    ...g,
    mastery,
    correctAnswer: q.answer,
    explanation: q.explanation,
    options: q.options,
    sourceRef: q.source_ref,
    topic: q.topic,
  };
}

export async function awardXp(userId: string, xp: number) {
  must(await db().rpc("award_xp", { p_user: userId, p_xp: xp }));
}

// ---------------------------------------------------------------- flashcards
export async function reviewFlashcard(userId: string, flashcardId: string, rating: Rating) {
  const card = must(await db().from("flashcards").select("id, document_id").eq("id", flashcardId).maybeSingle()) as
    | { id: string; document_id: string }
    | null;
  if (!card) throw notFound("Flashcard");
  await materialForDocument(userId, card.document_id);

  const prev = must(
    await db().from("flashcard_reviews").select("*").eq("user_id", userId).eq("flashcard_id", flashcardId).maybeSingle(),
  ) as { ease: number; interval_days: number; repetitions: number; lapses: number } | null;
  const next = sm2(
    prev ? { ease: prev.ease, intervalDays: prev.interval_days, repetitions: prev.repetitions, lapses: prev.lapses } : NEW_CARD,
    rating,
  );
  must(
    await db().from("flashcard_reviews").upsert({
      user_id: userId,
      flashcard_id: flashcardId,
      ease: next.ease,
      interval_days: next.intervalDays,
      repetitions: next.repetitions,
      lapses: next.lapses,
      due_at: next.dueAt.toISOString(),
      last_reviewed_at: new Date().toISOString(),
    }),
  );
  await awardXp(userId, XP.flashcard);
  return { dueAt: next.dueAt, intervalDays: next.intervalDays };
}

/** IDs dos documentos de slides visíveis ao aluno, por matéria. */
export async function visibleSlideDocs(userId: string, subjectId?: string): Promise<{ document_id: string; subject_id: string }[]> {
  const classes = await userClassIds(userId);
  let q = db().from("materials").select("document_id, subject_id").eq("kind", "slides");
  q = classes.length ? q.or(`uploaded_by.eq.${userId},class_id.in.(${classes.join(",")})`) : q.eq("uploaded_by", userId);
  if (subjectId) q = q.eq("subject_id", subjectId);
  return must(await q) as { document_id: string; subject_id: string }[];
}

// ---------------------------------------------------------------- plano diário
export interface DailyItem {
  type: "flashcard" | "question";
  id: string;
}

const SESSION_CARDS = 10;
const SESSION_QUESTIONS = 5;

/**
 * Sessão de ~10 min: flashcards vencidos (+ novos da matéria foco) e 5
 * questões dos temas mais fracos, priorizando a matéria com prova mais próxima.
 */
export async function todaySession(userId: string) {
  const day = todaySP();
  const subjects = await visibleSubjects(userId);
  const upcoming = subjects
    .map((s) => ({ s, days: daysUntil(s.exam_date) }))
    .filter((x) => x.days !== null && x.days >= 0)
    .sort((a, b) => a.days! - b.days!);
  const focus = upcoming[0]?.s ?? subjects[0] ?? null;
  const focusDays = focus ? daysUntil(focus.exam_date) : null;

  const existing = must(
    await db().from("daily_sessions").select("*").eq("user_id", userId).eq("day", day).maybeSingle(),
  ) as { items: DailyItem[]; completed_at: string | null; subject_id: string | null } | null;
  if (existing && existing.items.length) {
    return { day, focus, daysUntilExam: focusDays, items: existing.items, completed: Boolean(existing.completed_at) };
  }

  const items: DailyItem[] = [];
  const docs = await visibleSlideDocs(userId);
  const docIds = [...new Set(docs.map((d) => d.document_id))];
  const focusDocIds = focus ? [...new Set(docs.filter((d) => d.subject_id === focus.id).map((d) => d.document_id))] : docIds;

  if (docIds.length) {
    // (a) flashcards vencidos
    const due = must(
      await db()
        .from("flashcard_reviews")
        .select("flashcard_id, due_at, flashcards!inner(document_id)")
        .eq("user_id", userId)
        .lte("due_at", new Date().toISOString())
        .in("flashcards.document_id", docIds)
        .order("due_at")
        .limit(SESSION_CARDS),
    ) as { flashcard_id: string }[];
    items.push(...due.map((d) => ({ type: "flashcard" as const, id: d.flashcard_id })));

    // completa com cards novos da matéria foco
    if (items.length < SESSION_CARDS && focusDocIds.length) {
      const seen = must(await db().from("flashcard_reviews").select("flashcard_id").eq("user_id", userId)) as { flashcard_id: string }[];
      const seenIds = new Set(seen.map((s) => s.flashcard_id));
      const fresh = must(
        await db().from("flashcards").select("id").in("document_id", focusDocIds).order("created_at").limit(200),
      ) as { id: string }[];
      for (const c of fresh) {
        if (items.length >= SESSION_CARDS) break;
        if (!seenIds.has(c.id)) items.push({ type: "flashcard", id: c.id });
      }
    }

    // (b) 5 questões dos temas mais fracos da matéria foco
    const qIds = await weakTopicQuestions(userId, focus?.id ?? null, focusDocIds.length ? focusDocIds : docIds, SESSION_QUESTIONS);
    // intercala: 2 cards, 1 questão
    const cards = items.splice(0);
    while (cards.length || qIds.length) {
      items.push(...cards.splice(0, 2));
      const q = qIds.shift();
      if (q) items.push({ type: "question", id: q });
    }
  }

  if (items.length) {
    must(
      await db().from("daily_sessions").upsert({ user_id: userId, day, subject_id: focus?.id ?? null, items }),
    );
  }
  return { day, focus, daysUntilExam: focusDays, items, completed: false };
}

async function weakTopicQuestions(userId: string, subjectId: string | null, docIds: string[], n: number): Promise<string[]> {
  const mastery = subjectId
    ? (must(await db().from("topic_mastery").select("topic, mastery").eq("user_id", userId).eq("subject_id", subjectId)) as {
        topic: string;
        mastery: number;
      }[])
    : [];
  const masteryOf = new Map(mastery.map((m) => [m.topic, m.mastery]));
  const pool = must(
    await db().from("questions").select("id, topic").in("document_id", docIds).eq("origin", "generated").limit(400),
  ) as { id: string; topic: string }[];
  const answered = must(
    await db().from("attempts").select("question_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(500),
  ) as { question_id: string }[];
  const answeredIds = new Set(answered.map((a) => a.question_id));

  // Tema sem histórico conta como 50%; questão nunca respondida vem antes.
  return pool
    .map((q) => ({ q, score: (masteryOf.get(q.topic) ?? 50) + (answeredIds.has(q.id) ? 30 : 0) + Math.random() * 10 }))
    .sort((a, b) => a.score - b.score)
    .slice(0, n)
    .map((x) => x.q.id);
}

export async function completeToday(userId: string) {
  const day = todaySP();
  const row = must(
    await db().from("daily_sessions").update({ completed_at: new Date().toISOString() }).eq("user_id", userId).eq("day", day).is("completed_at", null).select("day"),
  ) as unknown[];
  if (row.length) await awardXp(userId, XP.sessionFinished);
  return { awarded: row.length ? XP.sessionFinished : 0 };
}
