import { daysUntil } from "@preceptor/shared/client";
import { ArrowRight, BookOpen, CheckCircle2, Flame, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Button, Card, Chip, Empty, ErrorBox, Page, Progress, Spinner } from "../components/ui";
import { api, q } from "../lib/api";
import { useAuth } from "../lib/auth";
import { examLabel } from "../lib/format";
import { useAsync } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import type { Subject } from "../lib/types";

interface Today {
  focus: Subject | null;
  daysUntilExam: number | null;
  items: { type: string; id: string }[];
  completed: boolean;
}

export default function Home() {
  const { profile } = useAuth();
  const today = useAsync(() => api<Today>("/today"), []);
  const subjects = useAsync(async () => {
    const [subs, mastery] = await Promise.all([
      q(supabase.from("subjects").select("*").order("exam_date", { nullsFirst: false })),
      q(supabase.from("topic_mastery").select("subject_id, mastery")),
    ]);
    const avg = new Map<string, number[]>();
    for (const m of mastery as { subject_id: string; mastery: number }[]) avg.set(m.subject_id, [...(avg.get(m.subject_id) ?? []), m.mastery]);
    return (subs as Subject[]).map((s) => {
      const xs = avg.get(s.id);
      return { ...s, mastery: xs ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null };
    });
  }, []);

  const first = profile?.full_name?.split(" ")[0] ?? "";
  const t = today.data;
  const minutes = t ? Math.max(5, Math.round(t.items.reduce((s, i) => s + (i.type === "question" ? 60 : 20), 0) / 60)) : 10;

  return (
    <Page>
      <header className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm text-muted">Olá{first && `, ${first}`}</p>
          <h1 className="text-2xl font-extrabold">Bora estudar?</h1>
        </div>
        <div className="flex gap-2">
          <Chip tone="amber">
            <Flame className="mr-1 size-3.5" /> {profile?.streak ?? 0} {profile?.streak === 1 ? "dia" : "dias"}
          </Chip>
          <Chip>
            <Zap className="mr-1 size-3.5" /> {profile?.xp ?? 0} XP
          </Chip>
        </div>
      </header>

      {today.loading ? (
        <Spinner label="Montando sua sessão de hoje..." />
      ) : today.error ? (
        <ErrorBox message={today.error} onRetry={today.reload} />
      ) : t && t.items.length ? (
        <Card tone="brand" className="mb-6">
          <p className="text-sm text-brand-100">
            {t.focus ? (
              <>
                {t.daysUntilExam !== null && t.daysUntilExam >= 0 ? (
                  <>
                    Faltam <strong className="text-white">{t.daysUntilExam} dias</strong> para a prova de <strong className="text-white">{t.focus.name}</strong>
                  </>
                ) : (
                  <>Foco de hoje: {t.focus.name}</>
                )}
              </>
            ) : (
              "Sessão de hoje"
            )}
          </p>
          <p className="mt-1 text-xl font-bold">
            {t.completed ? "Sessão de hoje concluída!" : `Sessão de hoje: ${minutes} min`}
          </p>
          <p className="mt-1 text-sm text-brand-100">
            {t.items.filter((i) => i.type === "flashcard").length} flashcards · {t.items.filter((i) => i.type === "question").length} questões dos seus temas mais fracos
          </p>
          <Link to="/sessao">
            <Button variant="secondary" className="mt-4 w-full border-0">
              {t.completed ? (
                <>
                  <CheckCircle2 className="size-4 text-brand-700" /> Revisar de novo
                </>
              ) : (
                <>
                  Começar agora <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </Link>
        </Card>
      ) : (
        <Card className="mb-6">
          <Sparkles className="mb-2 size-6 text-brand-600" />
          <p className="font-semibold">Suba o primeiro material</p>
          <p className="mt-1 text-sm text-muted">Com um PDF ou PPTX do seu professor o Preceptor já monta resumo, flashcards e questões para a sessão diária.</p>
          <Link to="/materias">
            <Button className="mt-3 w-full">Escolher matéria</Button>
          </Link>
        </Card>
      )}

      <h2 className="mb-2 font-bold">Suas matérias</h2>
      {subjects.loading ? (
        <Spinner />
      ) : !subjects.data?.length ? (
        <Empty icon={<BookOpen className="size-8" />} title="Nenhuma matéria ainda">
          <Link to="/materias" className="font-semibold text-brand-700">
            Adicionar matéria
          </Link>
        </Empty>
      ) : (
        <div className="space-y-2">
          {subjects.data.map((s) => {
            const d = daysUntil(s.exam_date);
            return (
              <Link key={s.id} to={`/materias/${s.id}`}>
                <Card className="mb-2 transition hover:border-brand-200">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{s.name}</p>
                    <Chip tone={d !== null && d >= 0 && d <= 7 ? "red" : "gray"}>{examLabel(d)}</Chip>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Progress value={s.mastery ?? 0} className="flex-1" />
                    <span className="w-24 whitespace-nowrap text-right text-xs text-muted">{s.mastery === null ? "sem dados" : `${s.mastery}% domínio`}</span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </Page>
  );
}
