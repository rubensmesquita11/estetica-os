import { z } from "zod";

// Schemas das saídas de IA. A API valida toda resposta do modelo com eles;
// se falhar, repete a chamada uma vez (apps/api/src/ai/client.ts).

export const QuestionFormat = z.enum(["mcq", "short", "case"]);
export type QuestionFormat = z.infer<typeof QuestionFormat>;

export const Difficulty = z.enum(["facil", "media", "dificil"]);
export type Difficulty = z.infer<typeof Difficulty>;

export const Cobranca = z.enum(["decoreba", "raciocinio", "caso_clinico", "pegadinha"]);
export type Cobranca = z.infer<typeof Cobranca>;

const pageRef = z.number().int().min(1);

// ---------------------------------------------------------------- resumo
export const SummaryTopic = z.object({
  title: z.string().min(1),
  conceito: z.string().min(1),
  mecanismo: z.string().min(1),
  clinica: z.string().min(1),
  oQueCai: z.string().min(1),
  sources: z.array(pageRef).min(1),
});
export const SummarySchema = z.object({ topics: z.array(SummaryTopic).min(1) });
export type Summary = z.infer<typeof SummarySchema>;

// ---------------------------------------------------------------- flashcards
export const FlashcardSchema = z.object({
  front: z.string().min(3),
  back: z.string().min(1),
  topic: z.string().min(1),
  page: pageRef,
});
export const FlashcardsSchema = z.object({ cards: z.array(FlashcardSchema).min(1) });
export type GeneratedFlashcard = z.infer<typeof FlashcardSchema>;

// ---------------------------------------------------------------- questões
export const OptionLabel = z.enum(["A", "B", "C", "D", "E"]);
export const QuestionOption = z.object({
  label: OptionLabel,
  text: z.string().min(1),
  explanation: z.string().min(1),
});
export type QuestionOption = z.infer<typeof QuestionOption>;

export const GeneratedQuestionSchema = z
  .object({
    format: QuestionFormat,
    stem: z.string().min(10),
    options: z.array(QuestionOption).nullish(),
    answer: z.string().min(1),
    explanation: z.string().min(1),
    topic: z.string().min(1),
    subtopic: z.string().nullish(),
    difficulty: Difficulty,
    cobranca: Cobranca.nullish(),
    page: pageRef.nullish(),
  })
  .superRefine((q, ctx) => {
    if (q.format === "mcq") {
      const labels = (q.options ?? []).map((o) => o.label).join("");
      if (labels !== "ABCDE") ctx.addIssue({ code: "custom", message: "Múltipla escolha precisa de 5 alternativas A–E" });
      if (!OptionLabel.safeParse(q.answer).success) ctx.addIssue({ code: "custom", message: "Gabarito deve ser a letra" });
    }
  });
export const GeneratedQuestionsSchema = z.object({ questions: z.array(GeneratedQuestionSchema).min(1) });
export type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>;

// ---------------------------------------------------------------- provas antigas
export const PastExamQuestionSchema = z.object({
  stem: z.string().min(5),
  format: QuestionFormat,
  options: z.array(z.object({ label: z.string(), text: z.string() })).nullish(),
  answer: z.string().nullish(),
  topic: z.string().min(1),
  subtopic: z.string().nullish(),
  difficulty: Difficulty,
  cobranca: Cobranca,
});
export const PastExamExtractionSchema = z.object({ questions: z.array(PastExamQuestionSchema) });
export type PastExamQuestion = z.infer<typeof PastExamQuestionSchema>;

// Parte qualitativa do perfil (as distribuições são calculadas em código).
export const ProfessorInsightsSchema = z.object({
  resumo: z.string().min(1),
  padroes: z.array(z.string()).min(1),
  pegadinhas: z.array(z.string()),
  dicas: z.array(z.string()).min(1),
});
export type ProfessorInsights = z.infer<typeof ProfessorInsightsSchema>;

export const Share = z.object({ key: z.string(), pct: z.number() });
export type Share = z.infer<typeof Share>;
export const ProfessorProfileSchema = z.object({
  topics: z.array(Share),
  formats: z.array(Share),
  cobrancas: z.array(Share),
  difficulties: z.array(Share),
  topTopics: z.array(z.string()),
  insights: ProfessorInsightsSchema,
});
export type ProfessorProfile = z.infer<typeof ProfessorProfileSchema>;

// ---------------------------------------------------------------- correção discursiva
export const DiscursiveGradeSchema = z.object({
  score: z.number().min(0).max(10),
  feedback: z.string().min(1),
  faltou: z.array(z.string()),
});
export type DiscursiveGrade = z.infer<typeof DiscursiveGradeSchema>;
