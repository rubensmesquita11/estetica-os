import { formatSource, type Summary } from "@preceptor/shared/client";
import { Layers, ListChecks, NotebookText } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { FlashcardView, QuestionCard } from "../components/StudyItems";
import { Card, Empty, ErrorBox, Page, Progress, ReportButton, Spinner } from "../components/ui";
import { q } from "../lib/api";
import { useAsync, useInterval } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import type { DocumentRow, Flashcard, Material, Question } from "../lib/types";

type Tab = "resumo" | "flashcards" | "questoes";

export default function MaterialPage() {
  const { id } = useParams();
  const [tab, setTab] = useState<Tab>("resumo");
  const data = useAsync(async () => {
    const m = (await q(supabase.from("materials").select("*, documents(*)").eq("id", id!).single())) as Material & { documents: DocumentRow };
    if (m.documents.status !== "ready") return { m, summary: null, cards: [], questions: [] };
    const [s, cards, questions] = await Promise.all([
      q(supabase.from("summaries").select("content").eq("document_id", m.document_id).maybeSingle()),
      q(supabase.from("flashcards").select("*").eq("document_id", m.document_id).order("source_page")),
      q(supabase.from("questions").select("id, format, stem, options, topic, difficulty, source_ref").eq("document_id", m.document_id).eq("origin", "generated")),
    ]);
    return {
      m,
      summary: (s as { content: Summary } | null)?.content ?? null,
      cards: cards as Flashcard[],
      // alternativas sem explicação até o aluno responder
      questions: (questions as Question[]).map((x) => ({ ...x, options: x.options?.map(({ label, text }) => ({ label, text })) ?? null })),
    };
  }, [id]);

  const doc = data.data?.m.documents;
  useInterval(() => void data.reload(), doc && !["ready", "error"].includes(doc.status) ? 2000 : null);

  if (!data.data) return data.error ? <Page back><ErrorBox message={data.error} /></Page> : <Spinner />;
  const { m, summary, cards, questions } = data.data;

  if (m.documents.status !== "ready") {
    return (
      <Page title={m.title} back={`/materias/${m.subject_id}`}>
        <Card className="text-center">
          {m.documents.status === "error" ? (
            <ErrorBox message={m.documents.error ?? "Falha ao processar"} />
          ) : (
            <>
              <p className="font-semibold">Preparando seu material</p>
              <p className="mt-1 text-sm text-muted">{m.documents.stage ?? "Na fila"}</p>
              <Progress value={m.documents.progress} className="mt-4" />
              <p className="mt-3 text-xs text-muted">Leva cerca de 1 minuto. Pode sair desta tela: o processamento continua.</p>
            </>
          )}
        </Card>
      </Page>
    );
  }

  const tabs: { k: Tab; label: string; icon: React.ReactNode; n?: number }[] = [
    { k: "resumo", label: "Resumo", icon: <NotebookText className="size-4" /> },
    { k: "flashcards", label: "Flashcards", icon: <Layers className="size-4" />, n: cards.length },
    { k: "questoes", label: "Questões", icon: <ListChecks className="size-4" />, n: questions.length },
  ];

  return (
    <Page title={m.title} back={`/materias/${m.subject_id}`}>
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex gap-1 bg-canvas/95 px-4 py-2 backdrop-blur">
        {tabs.map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-xl px-1 py-2 text-[13px] font-semibold sm:gap-1.5 sm:text-sm ${tab === t.k ? "bg-brand-700 text-white" : "bg-white text-muted"}`}
          >
            <span className="hidden sm:inline">{t.icon}</span> {t.label}
            {t.n !== undefined && <span className="text-xs opacity-75">{t.n}</span>}
          </button>
        ))}
      </div>

      {tab === "resumo" &&
        (summary ? (
          <div className="space-y-3">
            {summary.topics.map((t, i) => (
              <Card key={i}>
                <h3 className="text-lg font-bold">{t.title}</h3>
                <p className="mt-0.5 text-xs text-brand-700">{t.sources.map((p) => formatSource(m.title, p)).join(" ")}</p>
                <dl className="mt-3 space-y-3 text-[15px] leading-relaxed">
                  <Section label="Conceito" text={t.conceito} />
                  <Section label="Mecanismo / Fisiopatologia" text={t.mecanismo} />
                  <Section label="Clínica" text={t.clinica} />
                  <div className="rounded-xl bg-amber-50 p-3">
                    <dt className="text-xs font-bold uppercase tracking-wide text-amber-800">O que costuma cair</dt>
                    <dd className="mt-0.5 text-amber-950">{t.oQueCai}</dd>
                  </div>
                </dl>
                <div className="mt-3">
                  <ReportButton type="summary" id={`${m.document_id}#${i}`} />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Empty title="Resumo indisponível" />
        ))}

      {tab === "flashcards" && <CardDeck cards={cards} />}

      {tab === "questoes" && (
        <div className="space-y-3">
          {questions.length ? questions.map((qq) => <QuestionCard key={qq.id} question={qq} subjectId={m.subject_id} />) : <Empty title="Sem questões" />}
        </div>
      )}
    </Page>
  );
}

function Section({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5">{text}</dd>
    </div>
  );
}

function CardDeck({ cards }: { cards: Flashcard[] }) {
  const [i, setI] = useState(0);
  if (!cards.length) return <Empty title="Sem flashcards" />;
  if (i >= cards.length)
    return (
      <Empty title="Você passou por todos os cards!">
        <button className="font-semibold text-brand-700" onClick={() => setI(0)}>
          Recomeçar
        </button>
      </Empty>
    );
  return (
    <div>
      <p className="mb-2 text-center text-sm text-muted">
        {i + 1} de {cards.length}
      </p>
      <FlashcardView key={cards[i]!.id} card={cards[i]!} onRated={() => setI(i + 1)} />
    </div>
  );
}
