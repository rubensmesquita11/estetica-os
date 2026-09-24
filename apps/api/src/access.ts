import { db, must } from "./db.js";
import { forbidden, notFound } from "./errors.js";

// A API usa service role (ignora RLS), então toda leitura em nome do aluno
// passa por estas checagens, espelhando as policies do banco.

export interface Subject {
  id: string;
  owner_id: string;
  class_id: string | null;
  name: string;
  professor: string | null;
  exam_date: string | null;
}

export async function userClassIds(userId: string): Promise<string[]> {
  const rows = must(await db().from("class_members").select("class_id").eq("user_id", userId));
  return (rows as { class_id: string }[]).map((r) => r.class_id);
}

export async function subjectForUser(userId: string, subjectId: string): Promise<Subject> {
  const s = must(await db().from("subjects").select("*").eq("id", subjectId).maybeSingle()) as Subject | null;
  if (!s) throw notFound("Matéria");
  if (s.owner_id === userId) return s;
  if (s.class_id && (await userClassIds(userId)).includes(s.class_id)) return s;
  throw forbidden();
}

export async function visibleSubjects(userId: string): Promise<Subject[]> {
  const classes = await userClassIds(userId);
  let q = db().from("subjects").select("*");
  q = classes.length ? q.or(`owner_id.eq.${userId},class_id.in.(${classes.join(",")})`) : q.eq("owner_id", userId);
  return must(await q) as Subject[];
}

/** Material visível ao aluno que aponta para o documento (dá título e matéria). */
export async function materialForDocument(userId: string, documentId: string) {
  const classes = await userClassIds(userId);
  let q = db().from("materials").select("id, title, subject_id, kind").eq("document_id", documentId);
  q = classes.length ? q.or(`uploaded_by.eq.${userId},class_id.in.(${classes.join(",")})`) : q.eq("uploaded_by", userId);
  const rows = must(await q.limit(1)) as { id: string; title: string; subject_id: string; kind: string }[];
  if (!rows[0]) throw forbidden();
  return rows[0];
}

export interface QuestionRow {
  id: string;
  document_id: string | null;
  subject_id: string | null;
  origin: string;
  format: "mcq" | "short" | "case";
  stem: string;
  options: { label: string; text: string; explanation?: string }[] | null;
  answer: string;
  explanation: string;
  topic: string;
  subtopic: string | null;
  difficulty: string;
  cobranca: string | null;
  source_ref: string | null;
}

/** Questão + matéria em que ela conta para o aluno. */
export async function questionForUser(userId: string, questionId: string): Promise<{ q: QuestionRow; subjectId: string }> {
  const q = must(await db().from("questions").select("*").eq("id", questionId).maybeSingle()) as QuestionRow | null;
  if (!q) throw notFound("Questão");
  if (q.subject_id) {
    await subjectForUser(userId, q.subject_id);
    return { q, subjectId: q.subject_id };
  }
  const m = await materialForDocument(userId, q.document_id!);
  return { q, subjectId: m.subject_id };
}
