import { daysUntil, type ProfessorProfile } from "@preceptor/shared/client";
import { AlertTriangle, ChevronRight, ClipboardList, FileText, GraduationCap, Lightbulb, MessageCircle, Timer } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Upload } from "../components/Upload";
import { Button, Card, Chip, ErrorBox, Page, Progress, Spinner, inputCls } from "../components/ui";
import { api, ApiError, q } from "../lib/api";
import { useAuth } from "../lib/auth";
import { COBRANCA_LABEL, DIFFICULTY_LABEL, FORMAT_LABEL, examLabel } from "../lib/format";
import { useAsync, useInterval } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import type { Material, Subject } from "../lib/types";

export default function SubjectPage() {
  const { id } = useParams();
  const { session } = useAuth();
  const nav = useNavigate();
  const data = useAsync(async () => {
    const [subject, materials, mastery, prof] = await Promise.all([
      q(supabase.from("subjects").select("*").eq("id", id!).single()),
      q(supabase.from("materials").select("*, documents(id, status, progress, stage, error, page_count, kind, file_name)").eq("subject_id", id!).order("created_at", { ascending: false })),
      q(supabase.from("topic_mastery").select("topic, mastery, attempts_count").eq("subject_id", id!).order("mastery")),
      q(supabase.from("professor_profiles").select("profile, exam_count, question_count").eq("subject_id", id!).maybeSingle()),
    ]);
    return {
      subject: subject as unknown as Subject,
      materials: materials as Material[],
      mastery: mastery as { topic: string; mastery: number; attempts_count: number }[],
      professor: prof as { profile: ProfessorProfile; exam_count: number; question_count: number } | null,
    };
  }, [id]);

  const processing = data.data?.materials.some((m) => m.documents && !["ready", "error"].includes(m.documents.status));
  useInterval(() => void data.reload(), processing ? 2500 : null);

  const [examBusy, setExamBusy] = useState<string | null>(null);
  const [examError, setExamError] = useState<string | null>(null);
  async function startExam(mode: "material" | "professor") {
    setExamBusy(mode);
    setExamError(null);
    try {
      const r = await api<{ id: string }>("/exams", { body: { subjectId: id, mode, count: mode === "professor" ? 20 : 10 } });
      nav(`/simulado/${r.id}`);
    } catch (e) {
      setExamError(e instanceof ApiError && e.code === "limit_reached" ? `${e.message}` : (e as Error).message);
    } finally {
      setExamBusy(null);
    }
  }

  const [editDate, setEditDate] = useState(false);
  async function saveDate(value: string) {
    await supabase.from("subjects").update({ exam_date: value || null }).eq("id", id!);
    setEditDate(false);
    void data.reload();
  }

  if (data.loading && !data.data) return <Spinner />;
  if (data.error || !data.data) return <Page back="/materias"><ErrorBox message={data.error ?? "Matéria não encontrada"} /></Page>;
  const { subject, materials, mastery, professor } = data.data;
  const slides = materials.filter((m) => m.kind === "slides");
  const exams = materials.filter((m) => m.kind === "past_exam");
  const d = daysUntil(subject.exam_date);
  const isOwner = subject.owner_id === session!.user.id;

  return (
    <Page title={subject.name} back="/materias">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted">
        {subject.professor && <span>{subject.professor}</span>}
        {editDate ? (
          <input type="date" autoFocus className={`${inputCls} w-auto py-1`} defaultValue={subject.exam_date ?? ""} onBlur={(e) => saveDate(e.target.value)} />
        ) : (
          <button disabled={!isOwner} onClick={() => setEditDate(true)}>
            <Chip tone={d !== null && d >= 0 && d <= 7 ? "red" : "gray"}>
              {subject.exam_date ? `Prova ${new Date(subject.exam_date + "T12:00").toLocaleDateString("pt-BR")} · ${examLabel(d)}` : isOwner ? "Definir data da prova" : "Sem data"}
            </Chip>
          </button>
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-2">
        <Button variant="secondary" loading={examBusy === "material"} disabled={!slides.length} onClick={() => startExam("material")}>
          <ClipboardList className="size-4" /> Simulado
        </Button>
        <Link to={`/tutor?materia=${subject.id}`}>
          <Button variant="secondary" className="w-full">
            <MessageCircle className="size-4" /> Perguntar
          </Button>
        </Link>
      </div>
      {examError && <div className="-mt-4 mb-4"><ErrorBox message={examError} /></div>}

      {/* ------------------------------------------------ materiais */}
      <section className="mb-7">
        <h2 className="mb-2 font-bold">Materiais</h2>
        <div className="space-y-2">
          {slides.map((m) => (
            <MaterialRow key={m.id} m={m} onRetry={async () => { await api(`/documents/${m.document_id}/retry`, { body: {} }); void data.reload(); }} />
          ))}
          <Upload subjectId={subject.id} kind="slides" label="Subir slides ou apostila (PDF/PPTX)" onDone={(mid) => nav(`/material/${mid}`)} />
        </div>
      </section>

      {/* ------------------------------------------------ domínio */}
      {mastery.length > 0 && (
        <section className="mb-7">
          <h2 className="mb-2 font-bold">Domínio por tema</h2>
          <Card className="space-y-3">
            {mastery.map((t) => (
              <div key={t.topic}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{t.topic}</span>
                  <span className={t.mastery < 60 ? "text-red-700" : "text-muted"}>{t.mastery}%</span>
                </div>
                <Progress value={t.mastery} />
              </div>
            ))}
          </Card>
        </section>
      )}

      {/* ------------------------------------------------ perfil do professor */}
      <section className="mb-7">
        <h2 className="mb-2 flex items-center gap-2 font-bold">
          <GraduationCap className="size-5 text-brand-700" /> Perfil do professor
        </h2>
        {professor ? (
          <ProfessorCard p={professor.profile} exams={professor.exam_count} questions={professor.question_count} />
        ) : (
          <Card className="text-sm text-muted">
            Suba provas antigas desta matéria. O Preceptor descobre o que o professor mais cobra, como ele cobra e as pegadinhas preferidas, e monta um simulado no estilo dele.
          </Card>
        )}
        {professor && (
          <Button className="mt-3 w-full" loading={examBusy === "professor"} onClick={() => startExam("professor")}>
            <Timer className="size-4" /> Simulado no estilo do professor (20 questões)
          </Button>
        )}
        <div className="mt-3 space-y-2">
          {exams.map((m) => (
            <MaterialRow key={m.id} m={m} onRetry={async () => { await api(`/documents/${m.document_id}/retry`, { body: {} }); void data.reload(); }} />
          ))}
          <Upload subjectId={subject.id} kind="past_exam" label="Subir prova antiga" onDone={() => void data.reload()} />
        </div>
      </section>
    </Page>
  );
}

function MaterialRow({ m, onRetry }: { m: Material; onRetry: () => void }) {
  const doc = m.documents;
  const ready = doc?.status === "ready";
  const content = (
    <Card className="flex items-center gap-3">
      <FileText className="size-5 shrink-0 text-brand-700" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{m.title}</p>
        {doc && !ready && doc.status !== "error" && (
          <>
            <p className="text-xs text-muted">{doc.stage ?? "Na fila"}</p>
            <Progress value={doc.progress} className="mt-1" />
          </>
        )}
        {doc?.status === "error" && (
          <p className="text-xs text-red-700">
            {doc.error ?? "Falhou"}{" "}
            <button className="font-semibold underline" onClick={(e) => { e.preventDefault(); onRetry(); }}>
              Tentar de novo
            </button>
          </p>
        )}
        {ready && <p className="text-xs text-muted">{doc.page_count} {m.kind === "slides" ? "slides" : "páginas"} · pronto</p>}
      </div>
      {ready && m.kind === "slides" && <ChevronRight className="size-4 text-muted" />}
    </Card>
  );
  return ready && m.kind === "slides" ? <Link to={`/material/${m.id}`}>{content}</Link> : content;
}

function Bars({ title, items, labels }: { title: string; items: { key: string; pct: number }[]; labels?: Record<string, string> }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</p>
      <div className="space-y-1.5">
        {items.slice(0, 8).map((t) => (
          <div key={t.key} className="flex items-center gap-2 text-sm">
            <span className="w-28 shrink-0 truncate">{labels?.[t.key] ?? t.key}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-brand-50">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${t.pct}%` }} />
            </div>
            <span className="w-10 text-right text-xs text-muted">{Math.round(t.pct)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfessorCard({ p, exams, questions }: { p: ProfessorProfile; exams: number; questions: number }) {
  return (
    <Card className="space-y-5">
      <div>
        <p className="text-xs text-muted">
          Baseado em {exams} {exams === 1 ? "prova" : "provas"} · {questions} questões
        </p>
        <p className="mt-1 font-medium">{p.insights.resumo}</p>
      </div>
      <Bars title="Temas mais cobrados" items={p.topics} />
      <Bars title="Formato" items={p.formats} labels={FORMAT_LABEL} />
      <Bars title="Tipo de cobrança" items={p.cobrancas} labels={COBRANCA_LABEL} />
      <Bars title="Dificuldade" items={p.difficulties} labels={DIFFICULTY_LABEL} />
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Padrões</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">{p.insights.padroes.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
      {p.insights.pegadinhas.length > 0 && (
        <div className="rounded-xl bg-amber-50 p-3">
          <p className="mb-1 flex items-center gap-1 text-sm font-semibold text-amber-900">
            <AlertTriangle className="size-4" /> Pegadinhas recorrentes
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">{p.insights.pegadinhas.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      )}
      <div className="rounded-xl bg-brand-50 p-3">
        <p className="mb-1 flex items-center gap-1 text-sm font-semibold text-brand-900">
          <Lightbulb className="size-4" /> Como estudar para ele
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-brand-900">{p.insights.dicas.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
    </Card>
  );
}
