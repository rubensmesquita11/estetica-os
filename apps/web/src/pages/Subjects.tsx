import { daysUntil } from "@preceptor/shared/client";
import { BookOpen, Plus, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, Chip, Empty, ErrorBox, Field, Page, Spinner, inputCls } from "../components/ui";
import { q } from "../lib/api";
import { useAuth } from "../lib/auth";
import { examLabel } from "../lib/format";
import { useAsync } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import type { Subject } from "../lib/types";

export default function Subjects() {
  const { session } = useAuth();
  const uid = session!.user.id;
  const data = useAsync(async () => {
    const [subs, classes] = await Promise.all([
      q(supabase.from("subjects").select("*").order("name")),
      q(supabase.from("class_members").select("class_id, classes(name)").eq("user_id", uid)),
    ]);
    return { subjects: subs as Subject[], classes: classes as unknown as { class_id: string; classes: { name: string } }[] };
  }, []);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", professor: "", exam_date: "", class_id: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("subjects").insert({
      owner_id: uid,
      name: form.name.trim(),
      professor: form.professor.trim() || null,
      exam_date: form.exam_date || null,
      class_id: form.class_id || null,
    });
    setBusy(false);
    if (error) return setError(error.message);
    setOpen(false);
    setForm({ name: "", professor: "", exam_date: "", class_id: "" });
    void data.reload();
  }

  return (
    <Page
      title="Matérias"
      action={
        <Button variant="ghost" onClick={() => setOpen(!open)}>
          <Plus className="size-4" /> Nova
        </Button>
      }
    >
      {open && (
        <Card className="mb-4 space-y-3">
          <Field label="Matéria">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Nefrologia" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Professor">
              <input className={inputCls} value={form.professor} onChange={(e) => setForm({ ...form, professor: e.target.value })} />
            </Field>
            <Field label="Data da prova">
              <input type="date" className={inputCls} value={form.exam_date} onChange={(e) => setForm({ ...form, exam_date: e.target.value })} />
            </Field>
          </div>
          {!!data.data?.classes.length && (
            <Field label="Compartilhar com a turma">
              <select className={inputCls} value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}>
                <option value="">Só para mim</option>
                {data.data.classes.map((c) => (
                  <option key={c.class_id} value={c.class_id}>
                    {c.classes.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {error && <ErrorBox message={error} />}
          <Button className="w-full" disabled={!form.name.trim()} loading={busy} onClick={create}>
            Salvar matéria
          </Button>
        </Card>
      )}

      {data.loading ? (
        <Spinner />
      ) : data.error ? (
        <ErrorBox message={data.error} onRetry={data.reload} />
      ) : !data.data!.subjects.length ? (
        <Empty icon={<BookOpen className="size-8" />} title="Nenhuma matéria">
          Toque em “Nova” para adicionar as matérias do semestre.
        </Empty>
      ) : (
        <div className="space-y-2">
          {data.data!.subjects.map((s) => (
            <Link key={s.id} to={`/materias/${s.id}`}>
              <Card className="mb-2 flex items-center justify-between transition hover:border-brand-200">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="truncate text-sm text-muted">{s.professor || "Professor não informado"}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Chip tone="gray">{examLabel(daysUntil(s.exam_date))}</Chip>
                  {s.class_id && (
                    <span className="flex items-center gap-1 text-xs text-muted">
                      <Users className="size-3" /> turma
                    </span>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}
