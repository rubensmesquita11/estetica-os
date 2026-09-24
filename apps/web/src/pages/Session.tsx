import { Flame, PartyPopper, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FlashcardView, QuestionCard } from "../components/StudyItems";
import { Button, Empty, ErrorBox, Progress, Spinner } from "../components/ui";
import { api, q } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useAsync } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import type { Flashcard, Question, Subject } from "../lib/types";

type Item = { type: "flashcard"; card: Flashcard } | { type: "question"; question: Question };

export default function Session() {
  const nav = useNavigate();
  const { refresh, profile } = useAuth();
  const data = useAsync(async () => {
    const t = await api<{ items: { type: string; id: string }[]; focus: Subject | null }>("/today");
    const cardIds = t.items.filter((i) => i.type === "flashcard").map((i) => i.id);
    const qIds = t.items.filter((i) => i.type === "question").map((i) => i.id);
    const [cards, questions] = await Promise.all([
      cardIds.length ? q(supabase.from("flashcards").select("*").in("id", cardIds)) : [],
      qIds.length ? q(supabase.from("questions").select("id, format, stem, options, topic, difficulty, source_ref").in("id", qIds)) : [],
    ]);
    const cm = new Map((cards as Flashcard[]).map((c) => [c.id, c]));
    const qm = new Map((questions as Question[]).map((x) => [x.id, { ...x, options: x.options?.map(({ label, text }) => ({ label, text })) ?? null }]));
    const items: Item[] = t.items.flatMap((i): Item[] => {
      if (i.type === "flashcard" && cm.has(i.id)) return [{ type: "flashcard", card: cm.get(i.id)! }];
      if (i.type === "question" && qm.has(i.id)) return [{ type: "question", question: qm.get(i.id)! }];
      return [];
    });
    return { items, focus: t.focus };
  }, []);

  const [i, setI] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [xp, setXp] = useState(0);
  const items = data.data?.items ?? [];
  const done = data.data && i >= items.length;

  useEffect(() => {
    if (done && items.length) {
      api<{ awarded: number }>("/today/complete", { body: {} }).then((r) => {
        setXp(r.awarded);
        void refresh();
      });
    }
  }, [done, items.length, refresh]);

  if (data.loading) return <Spinner label="Montando sua sessão..." />;
  if (data.error) return <div className="p-4"><ErrorBox message={data.error} onRetry={data.reload} /></div>;

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 py-4">
      <header className="mb-4 flex items-center gap-3">
        <button aria-label="Sair" onClick={() => nav("/")} className="rounded-full p-1.5 hover:bg-white">
          <X className="size-5" />
        </button>
        <Progress value={items.length ? (i / items.length) * 100 : 0} className="flex-1" />
        <span className="text-xs text-muted">
          {Math.min(i + 1, items.length)}/{items.length}
        </span>
      </header>

      {!items.length ? (
        <Empty title="Nada para revisar agora">
          Suba um material na matéria para montar sua sessão. <Link className="font-semibold text-brand-700" to="/materias">Ir para matérias</Link>
        </Empty>
      ) : done ? (
        <div className="flex flex-col items-center py-16 text-center">
          <PartyPopper className="size-14 text-brand-600" />
          <h1 className="mt-4 text-2xl font-extrabold">Sessão concluída!</h1>
          {xp > 0 && <p className="mt-1 text-brand-700">+{xp} XP de bônus</p>}
          <p className="mt-2 flex items-center gap-1 text-amber-700">
            <Flame className="size-4" /> Sequência de {profile?.streak ?? 1} {profile?.streak === 1 ? "dia" : "dias"}
          </p>
          <p className="mt-4 max-w-xs text-sm text-muted">Volte amanhã: os cards que você errou vão reaparecer na hora certa.</p>
          <Button className="mt-6 w-full max-w-xs" onClick={() => nav("/")}>
            Voltar ao início
          </Button>
        </div>
      ) : (
        <>
          {items[i]!.type === "flashcard" ? (
            <FlashcardView key={i} card={(items[i] as { card: Flashcard }).card} onRated={() => setI(i + 1)} />
          ) : (
            <>
              <QuestionCard key={i} question={(items[i] as { question: Question }).question} subjectId={data.data?.focus?.id} onAnswered={() => setAnswered(true)} />
              <Button
                className="mt-3 w-full"
                variant={answered ? "primary" : "ghost"}
                onClick={() => {
                  setAnswered(false);
                  setI(i + 1);
                }}
              >
                {answered ? "Próximo" : "Pular"}
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}
