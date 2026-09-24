import type { Rating } from "@preceptor/shared/client";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { DIFFICULTY_LABEL, FORMAT_LABEL } from "../lib/format";
import type { AnswerResult, Flashcard, Question } from "../lib/types";
import { Button, Card, Chip, ReportButton, inputCls } from "./ui";

const RATINGS: { r: Rating; label: string; cls: string }[] = [
  { r: "errei", label: "Errei", cls: "bg-red-50 text-red-700 border-red-200" },
  { r: "dificil", label: "Difícil", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  { r: "bom", label: "Bom", cls: "bg-brand-50 text-brand-800 border-brand-200" },
  { r: "facil", label: "Fácil", cls: "bg-sky-50 text-sky-800 border-sky-200" },
];

export function FlashcardView({ card, onRated }: { card: Flashcard; onRated: (r: Rating) => void }) {
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);

  async function rate(r: Rating) {
    setBusy(true);
    try {
      await api(`/flashcards/${card.id}/review`, { body: { rating: r } });
      onRated(r);
    } finally {
      setBusy(false);
      setFlipped(false);
    }
  }

  return (
    <div>
      <button className="relative block h-64 w-full [perspective:1000px]" onClick={() => setFlipped(!flipped)} aria-label="Virar card">
        <div className={`flip relative h-full w-full ${flipped ? "on" : ""}`}>
          <div className="face absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-6 text-center">
            <Chip tone="gray">{card.topic}</Chip>
            <p className="mt-3 text-lg font-semibold">{card.front}</p>
            <p className="mt-4 text-xs text-muted">Toque para ver a resposta</p>
          </div>
          <div className="face face-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center">
            <p className="text-lg font-semibold text-brand-900">{card.back}</p>
            {card.source_ref && <p className="mt-3 text-xs text-brand-700">{card.source_ref}</p>}
          </div>
        </div>
      </button>
      {flipped ? (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {RATINGS.map(({ r, label, cls }) => (
            <button key={r} disabled={busy} onClick={() => rate(r)} className={`min-h-12 rounded-xl border text-sm font-semibold ${cls} disabled:opacity-50`}>
              {label}
            </button>
          ))}
        </div>
      ) : (
        <Button variant="secondary" className="mt-3 w-full" onClick={() => setFlipped(true)}>
          Mostrar resposta
        </Button>
      )}
      <div className="mt-2 text-center">
        <ReportButton type="flashcard" id={card.id} />
      </div>
    </div>
  );
}

export function QuestionCard({
  question,
  subjectId,
  onAnswered,
}: {
  question: Question;
  subjectId?: string | null;
  onAnswered?: (r: AnswerResult) => void;
}) {
  const nav = useNavigate();
  const [choice, setChoice] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const answer = question.format === "mcq" ? choice : text;
      const r = await api<AnswerResult>(`/questions/${question.id}/answer`, { body: { answer } });
      setResult(r);
      onAnswered?.(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const explain = () => {
    const params = new URLSearchParams({ questao: question.id, resposta: question.format === "mcq" ? choice : text });
    if (subjectId) params.set("materia", subjectId);
    nav(`/tutor?${params}`);
  };

  const options = result?.options ?? question.options;
  return (
    <Card>
      <div className="mb-2 flex flex-wrap gap-1.5">
        <Chip tone="gray">{FORMAT_LABEL[question.format]}</Chip>
        <Chip>{question.topic}</Chip>
        {question.difficulty && <Chip tone="gray">{DIFFICULTY_LABEL[question.difficulty]}</Chip>}
      </div>
      <p className="whitespace-pre-line text-[15px] font-medium leading-relaxed">{question.stem}</p>

      {question.format === "mcq" ? (
        <div className="mt-3 space-y-2">
          {options?.map((o) => {
            const isRight = result && o.label === result.correctAnswer;
            const isWrongPick = result && o.label === choice && !result.isCorrect;
            return (
              <button
                key={o.label}
                disabled={!!result}
                onClick={() => setChoice(o.label)}
                className={`block w-full rounded-xl border p-3 text-left text-sm transition ${
                  isRight ? "border-brand-500 bg-brand-50" : isWrongPick ? "border-red-400 bg-red-50" : choice === o.label ? "border-brand-600 bg-brand-50" : "border-line bg-white"
                }`}
              >
                <span className="font-bold">{o.label})</span> {o.text}
                {result && o.explanation && <span className="mt-1 block text-xs text-muted">{o.explanation}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <textarea
          className={`${inputCls} mt-3 min-h-28`}
          placeholder={question.format === "case" ? "Seu raciocínio clínico..." : "Sua resposta..."}
          value={text}
          disabled={!!result}
          onChange={(e) => setText(e.target.value)}
        />
      )}

      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}

      {!result ? (
        <Button className="mt-3 w-full" loading={busy} disabled={question.format === "mcq" ? !choice : text.trim().length < 3} onClick={submit}>
          {question.format === "mcq" ? "Responder" : "Enviar para correção"}
        </Button>
      ) : (
        <div className={`mt-3 rounded-xl p-3 text-sm ${result.isCorrect ? "bg-brand-50 text-brand-900" : "bg-red-50 text-red-900"}`}>
          <p className="flex items-center gap-1.5 font-bold">
            {result.isCorrect ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {question.format === "mcq" ? (result.isCorrect ? "Acertou!" : `Errou. Gabarito: ${result.correctAnswer}`) : `Nota ${result.score.toFixed(1)}/10`}
          </p>
          <p className="mt-1">{question.format === "mcq" ? result.explanation : result.feedback}</p>
          {result.faltou.length > 0 && <p className="mt-1">Faltou: {result.faltou.join("; ")}</p>}
          {question.format !== "mcq" && (
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold">Resposta-modelo</summary>
              <p className="mt-1">{result.correctAnswer}</p>
            </details>
          )}
          {result.sourceRef && <p className="mt-2 text-xs opacity-80">Fonte: {result.sourceRef}</p>}
          {!result.isCorrect && (
            <Button variant="secondary" className="mt-3 w-full" onClick={explain}>
              <HelpCircle className="size-4" /> Me explica
            </Button>
          )}
        </div>
      )}
      <div className="mt-3">
        <ReportButton type="question" id={question.id} />
      </div>
    </Card>
  );
}
