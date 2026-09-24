import type Anthropic from "@anthropic-ai/sdk";
import { daysUntil, formatSource } from "@preceptor/shared";
import { generateText } from "../ai/client.js";
import { preceptorSystem } from "../ai/prompts.js";
import { questionForUser, subjectForUser, type Subject } from "../access.js";
import { db, must } from "../db.js";
import { checkLimit, getProfile, recordUsage } from "../limits.js";

export interface TutorInput {
  subjectId: string | null;
  message: string;
  /** "Me explica": questão errada + resposta do aluno. */
  mistake?: { questionId: string; answer: string } | null;
}

interface Chunk {
  document_id: string;
  file_name: string;
  page: number;
  content: string;
}

const HISTORY = 10;
const TOP_CHUNKS = 8;

export async function askTutor(userId: string, input: TutorInput) {
  await checkLimit(userId, "tutor");
  const subject: Subject | null = input.subjectId ? await subjectForUser(userId, input.subjectId) : null;
  const profile = await getProfile(userId);

  let mistakeText = "";
  let query = input.message;
  if (input.mistake) {
    const { q } = await questionForUser(userId, input.mistake.questionId);
    const opts = q.options?.map((o) => `${o.label}) ${o.text}`).join("\n") ?? "";
    mistakeText = `\n\nO aluno errou esta questão e pediu explicação.\nQuestão: ${q.stem}\n${opts}\nResposta do aluno: ${input.mistake.answer || "(em branco)"}\nGabarito: ${q.answer}\nComentário: ${q.explanation}${q.source_ref ? `\nFonte: ${q.source_ref}` : ""}`;
    query = `${q.stem} ${q.topic} ${input.message}`;
  }

  // Busca textual (tsvector 'portuguese') nos materiais do aluno e da turma.
  const chunks = must(
    await db().rpc("search_chunks", { p_user: userId, p_query: query.slice(0, 500), p_subject: subject?.id ?? null, p_limit: TOP_CHUNKS }),
  ) as Chunk[];

  const weak = subject
    ? (must(
        await db().from("topic_mastery").select("topic").eq("user_id", userId).eq("subject_id", subject.id).lt("mastery", 60).order("mastery").limit(5),
      ) as { topic: string }[]).map((t) => t.topic)
    : [];

  const system = preceptorSystem({
    nome: profile.full_name ?? "",
    semestre: profile.semester,
    faculdade: profile.university,
    materia: subject?.name ?? null,
    dias: daysUntil(subject?.exam_date),
    temasFracos: weak,
  });

  let hq = db().from("chat_messages").select("role, content").eq("user_id", userId).order("created_at", { ascending: false }).limit(HISTORY);
  hq = subject ? hq.eq("subject_id", subject.id) : hq.is("subject_id", null);
  const history = (must(await hq) as { role: "user" | "assistant"; content: string }[]).reverse();
  // A API exige alternância começando por "user".
  while (history.length && history[0]!.role !== "user") history.shift();

  const context = chunks.length
    ? chunks.map((c) => `<trecho fonte="${formatSource(c.file_name, c.page)}">\n${c.content}\n</trecho>`).join("\n")
    : "(nenhum trecho do material encontrado para esta pergunta — se responder, sinalize como complemento)";

  const content = `Trechos do material do aluno:\n${context}${mistakeText}\n\nPergunta do aluno: ${input.message}`;
  const r = await generateText({
    task: "tutor",
    tier: "strong",
    system,
    history: history.map((h) => ({ role: h.role, content: h.content }) as Anthropic.MessageParam),
    content,
    userId,
    maxTokens: 2500,
  });

  must(
    await db().from("chat_messages").insert([
      { user_id: userId, subject_id: subject?.id ?? null, role: "user", content: input.message },
      { user_id: userId, subject_id: subject?.id ?? null, role: "assistant", content: r.text },
    ]),
  );
  await recordUsage(userId, "tutor");
  return {
    reply: r.text,
    sources: chunks.map((c) => ({ ref: formatSource(c.file_name, c.page), documentId: c.document_id, page: c.page })),
  };
}
