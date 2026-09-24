import { CheckCircle2, Clock, HelpCircle, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, Chip, ErrorBox, Page, Spinner, inputCls } from "../components/ui";
import { api } from "../lib/api";
import { FORMAT_LABEL } from "../lib/format";
import { useAsync, useInterval } from "../lib/hooks";
import type { Question } from "../lib/types";

interface ExamData {
  id: string;
  subject_id: string;
  mode: "material" | "professor";
  duration_min: number;
  started_at: string;
  submitted_at: string | null;
  result: Result | null;
  questions: Question[];
}
interface Result {
  score: number;
  predicted: number | null;
  correct: number;
  total: number;
  items: { questionId: string; answer: string; isCorrect: boolean; score: number; feedback: string; correctAnswer?: string; explanation?: string; sourceRef?: string | null }[];
}

export default function Exam() {
  const { id } = useParams();
  const nav = useNavigate();
  const exam = useAsync(() => api<ExamData>(`/exams/${id}`), [id]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useInterval(() => setNow(Date.now()), exam.data && !exam.data.submitted_at ? 1000 : null);

  const deadline = useMemo(() => (exam.data ? new Date(exam.data.started_at).getTime() + exam.data.duration_min * 60_000 : 0), [exam.data]);
  const left = Math.max(0, deadline - now);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api(`/exams/${id}/submit`, { body: { answers } });
      await exam.reload();
      window.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Tempo esgotado: entrega automaticamente.
  useEffect(() => {
    if (exam.data && !exam.data.submitted_at && left === 0 && !busy) void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === 0]);

  if (exam.loading && !exam.data) return <Spinner label="Carregando simulado..." />;
  if (!exam.data) return <Page back><ErrorBox message={exam.error ?? "Simulado não encontrado"} /></Page>;
  const e = exam.data;
  const result = e.result;
  const byQ = new Map(result?.items.map((it) => [it.questionId, it]));
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  return (
    <Page
      title={e.mode === "professor" ? "Simulado do professor" : "Simulado"}
      back={`/materias/${e.subject_id}`}
      action={
        !result && (
          <Chip tone={left < 5 * 60_000 ? "red" : "brand"}>
            <Clock className="mr-1 size-3.5" /> {mm}:{ss}
          </Chip>
        )
      }
    >
      {result && (
        <Card tone="brand" className="mb-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-brand-100">Sua nota</p>
              <p className="text-4xl font-extrabold">{result.score.toFixed(1)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-brand-100">Nota prevista na prova</p>
              <p className="text-2xl font-bold">{result.predicted !== null ? result.predicted.toFixed(1) : "—"}</p>
            </div>
          </div>
          <p className="mt-2 text-sm text-brand-100">
            {result.correct} de {result.total} certas. A nota prevista pondera seu domínio de cada tema pelo peso que ele tem na prova do professor.
          </p>
        </Card>
      )}

      <div className="space-y-3">
        {e.questions.map((qq, n) => {
          const r = byQ.get(qq.id);
          return (
            <Card key={qq.id}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold">Questão {n + 1}</span>
                <Chip tone="gray">{FORMAT_LABEL[qq.format]}</Chip>
              </div>
              <p className="whitespace-pre-line text-[15px] leading-relaxed">{qq.stem}</p>
              {qq.format === "mcq" ? (
                <div className="mt-3 space-y-2">
                  {qq.options?.map((o) => {
                    const picked = (r?.answer ?? answers[qq.id]) === o.label;
                    const right = r && o.label === r.correctAnswer;
                    return (
                      <button
                        key={o.label}
                        disabled={!!result}
                        onClick={() => setAnswers({ ...answers, [qq.id]: o.label })}
                        className={`block w-full rounded-xl border p-3 text-left text-sm ${
                          right ? "border-brand-500 bg-brand-50" : picked && r ? "border-red-400 bg-red-50" : picked ? "border-brand-600 bg-brand-50" : "border-line bg-white"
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
                  className={`${inputCls} mt-3 min-h-24`}
                  disabled={!!result}
                  value={r?.answer ?? answers[qq.id] ?? ""}
                  onChange={(ev) => setAnswers({ ...answers, [qq.id]: ev.target.value })}
                  placeholder="Sua resposta..."
                />
              )}
              {r && (
                <div className={`mt-3 rounded-xl p-3 text-sm ${r.isCorrect ? "bg-brand-50 text-brand-900" : "bg-red-50 text-red-900"}`}>
                  <p className="flex items-center gap-1.5 font-bold">
                    {r.isCorrect ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                    {qq.format === "mcq" ? (r.isCorrect ? "Certa" : `Gabarito: ${r.correctAnswer}`) : `Nota ${r.score.toFixed(1)}/10`}
                  </p>
                  <p className="mt-1">{qq.format === "mcq" ? r.explanation : r.feedback}</p>
                  {r.sourceRef && <p className="mt-1 text-xs opacity-80">Fonte: {r.sourceRef}</p>}
                  {!r.isCorrect && (
                    <Button
                      variant="secondary"
                      className="mt-2 w-full"
                      onClick={() => nav(`/tutor?${new URLSearchParams({ questao: qq.id, resposta: r.answer, materia: e.subject_id })}`)}
                    >
                      <HelpCircle className="size-4" /> Me explica
                    </Button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {!result && (
        <div className="sticky bottom-20 mt-4">
          {error && <ErrorBox message={error} />}
          <Button className="w-full shadow-lg" loading={busy} onClick={submit}>
            Entregar ({Object.keys(answers).length}/{e.questions.length} respondidas)
          </Button>
          {busy && <p className="mt-2 text-center text-xs text-muted">Corrigindo as discursivas com o Preceptor...</p>}
        </div>
      )}
    </Page>
  );
}
