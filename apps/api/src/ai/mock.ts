import type { AiCall } from "./client.js";

// Modo AI_MOCK=true: respostas determinísticas e válidas nos schemas, montadas
// a partir do próprio material. Serve para rodar o app e os testes sem chave.

function textOf(call: AiCall): string {
  if (typeof call.content === "string") return call.content;
  return call.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
}

function pages(text: string): { page: number; content: string }[] {
  const out: { page: number; content: string }[] = [];
  const re = /<(?:slide|pagina) n="(\d+)">\n?([\s\S]*?)\n?<\/(?:slide|pagina)>/g;
  for (let m; (m = re.exec(text)); ) out.push({ page: Number(m[1]), content: m[2]!.trim() });
  return out.length ? out : [{ page: 1, content: text.slice(0, 300) || "Conteúdo" }];
}

const firstSentence = (s: string) => (s.split(/(?<=[.!?])\s/)[0] ?? s).slice(0, 180);
const topicOf = (s: string) => (s.split(/[.:\n]/)[0] ?? "Tema").trim().slice(0, 40) || "Tema";
const num = (re: RegExp, s: string, d: number) => Number(s.match(re)?.[1] ?? d);

function mcq(p: { page: number; content: string }, i: number) {
  const labels = ["A", "B", "C", "D", "E"] as const;
  const correct = labels[i % 5]!;
  return {
    format: "mcq",
    stem: `Segundo o material (slide ${p.page}), qual afirmação está correta sobre ${topicOf(p.content)}?`,
    options: labels.map((label) => ({
      label,
      text: label === correct ? firstSentence(p.content) : `Afirmação incorreta ${label} sobre ${topicOf(p.content)}`,
      explanation: label === correct ? "Correta: é o que diz o material." : "Incorreta: não corresponde ao material.",
    })),
    answer: correct,
    explanation: `Revise o slide ${p.page}.`,
    topic: topicOf(p.content),
    subtopic: null,
    difficulty: (["facil", "media", "dificil"] as const)[i % 3],
    cobranca: (["decoreba", "raciocinio", "caso_clinico", "pegadinha"] as const)[i % 4],
    page: p.page,
  };
}

function open(p: { page: number; content: string }, format: "short" | "case", i: number) {
  return {
    format,
    stem:
      format === "case"
        ? `Paciente de ${40 + i} anos com quadro relacionado a ${topicOf(p.content)}. Explique o raciocínio clínico.`
        : `Explique: ${topicOf(p.content)}.`,
    options: null,
    answer: firstSentence(p.content),
    explanation: `Baseado no slide ${p.page}.`,
    topic: topicOf(p.content),
    subtopic: null,
    difficulty: "media",
    cobranca: format === "case" ? "caso_clinico" : "raciocinio",
    page: p.page,
  };
}

export function mockResponse(call: AiCall): string {
  const text = textOf(call);
  const ps = pages(text);
  switch (call.task) {
    case "ocr":
      return "Texto extraído da imagem da página (modo mock).";
    case "summary":
      return JSON.stringify({
        topics: ps.map((p) => ({
          title: topicOf(p.content),
          conceito: firstSentence(p.content),
          mecanismo: "Não abordado no material.",
          clinica: "Não abordado no material.",
          oQueCai: `Definição de ${topicOf(p.content)}.`,
          sources: [p.page],
        })),
      });
    case "flashcards": {
      const n = num(/criar (\d+) flashcards/, call.system, 5);
      return JSON.stringify({
        cards: Array.from({ length: n }, (_, i) => {
          const p = ps[i % ps.length]!;
          return { front: `O que o slide ${p.page} diz sobre ${topicOf(p.content)}? (${i + 1})`, back: firstSentence(p.content), topic: topicOf(p.content), page: p.page };
        }),
      });
    }
    case "questions":
    case "professor_questions": {
      const m = num(/(\d+) de múltipla escolha/, call.system, 3);
      const s = num(/(\d+) discursiva/, call.system, 0);
      const c = num(/(\d+) caso/, call.system, 0);
      const count = call.task === "professor_questions" ? num(/Crie (\d+) quest/, text, 3) : m + s + c;
      const qs = [];
      for (let i = 0; i < count; i++) {
        const p = ps[i % ps.length]!;
        const kind = call.task === "professor_questions" ? "mcq" : i < m ? "mcq" : i < m + s ? "short" : "case";
        qs.push(kind === "mcq" ? mcq(p, i) : open(p, kind as "short" | "case", i));
      }
      return JSON.stringify({ questions: qs });
    }
    case "past_exam":
      return JSON.stringify({
        questions: ps.flatMap((p, i) =>
          p.content
            .split(/\n(?=\d+[).])/)
            .filter((q) => q.trim().length > 5)
            .map((q, j) => ({
              stem: q.trim(),
              format: (i + j) % 3 === 0 ? "case" : "mcq",
              options: null,
              answer: null,
              topic: topicOf(q.replace(/^\d+[).]\s*/, "")),
              subtopic: null,
              difficulty: "media",
              cobranca: (["caso_clinico", "decoreba", "pegadinha", "raciocinio"] as const)[(i + j) % 4],
            })),
        ),
      });
    case "professor_insights":
      return JSON.stringify({
        resumo: "Professor com foco nos temas mais frequentes das provas enviadas (mock).",
        padroes: ["Repete os mesmos temas em anos diferentes"],
        pegadinhas: ["Alternativas com detalhe trocado"],
        dicas: ["Priorize os temas mais cobrados"],
      });
    case "grade":
      return JSON.stringify({
        score: /\S{3,}/.test(text.split("Resposta do aluno:")[1] ?? "") ? 7 : 0,
        feedback: "Boa parte do raciocínio está certa (mock). O que faltou para chegar à resposta completa?",
        faltou: ["Detalhar o mecanismo"],
      });
    default:
      return "Resposta do Preceptor (modo mock). Segundo o seu material [Material, slide 1], este é o ponto principal. Qual parte ficou menos clara?";
  }
}
