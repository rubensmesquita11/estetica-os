import { Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Card, ErrorBox, Field, inputCls } from "../components/ui";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import type { ClassRow, Subject } from "../lib/types";

interface NewSubject {
  name: string;
  professor: string;
  exam_date: string;
}

export default function Onboarding() {
  const { session, profile, refresh } = useAuth();
  const uid = session!.user.id;
  const [step, setStep] = useState(profile?.consent_at ? 1 : 0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [consent, setConsent] = useState(false);
  const [name, setName] = useState(profile?.full_name ?? "");
  const [university, setUniversity] = useState(profile?.university ?? "");
  const [semester, setSemester] = useState(profile?.semester ?? 1);

  const [code, setCode] = useState("");
  const [className, setClassName] = useState("");
  const [klass, setKlass] = useState<ClassRow | null>(null);
  const [classSubjects, setClassSubjects] = useState<Subject[]>([]);
  const [rows, setRows] = useState<NewSubject[]>([{ name: "", professor: "", exam_date: "" }]);

  useEffect(() => {
    if (!klass) return;
    supabase
      .from("subjects")
      .select("*")
      .eq("class_id", klass.id)
      .then(({ data }) => setClassSubjects((data ?? []) as Subject[]));
  }, [klass]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const saveConsent = () =>
    run(async () => {
      const { error } = await supabase.from("profiles").update({ consent_at: new Date().toISOString() }).eq("id", uid);
      if (error) throw error;
      setStep(1);
    });

  const saveProfile = () =>
    run(async () => {
      if (!name.trim() || !university.trim()) throw new Error("Preencha nome e faculdade.");
      const { error } = await supabase.from("profiles").update({ full_name: name.trim(), university: university.trim(), semester }).eq("id", uid);
      if (error) throw error;
      setStep(2);
    });

  const joinClass = () =>
    run(async () => {
      const { data, error } = await supabase.rpc("join_class", { p_code: code });
      if (error) throw new Error(error.message.includes("inválido") ? "Código de turma inválido." : error.message);
      const { data: c } = await supabase.from("classes").select("id, name, invite_code").eq("id", data).single();
      setKlass(c as ClassRow);
    });

  const createClass = () =>
    run(async () => {
      if (!className.trim()) throw new Error("Dê um nome para a turma.");
      const { data, error } = await supabase.rpc("create_class", { p_name: className.trim(), p_university: university });
      if (error) throw error;
      setKlass(data as ClassRow);
    });

  const finish = () =>
    run(async () => {
      const valid = rows.filter((r) => r.name.trim());
      if (!valid.length && !classSubjects.length) throw new Error("Adicione pelo menos uma matéria.");
      if (valid.length) {
        const { error } = await supabase.from("subjects").insert(
          valid.map((r) => ({
            owner_id: uid,
            class_id: klass?.id ?? null,
            name: r.name.trim(),
            professor: r.professor.trim() || null,
            exam_date: r.exam_date || null,
          })),
        );
        if (error) throw error;
      }
      const { error } = await supabase.from("profiles").update({ onboarded: true }).eq("id", uid);
      if (error) throw error;
      await refresh();
    });

  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 py-8">
      <div className="mb-6 flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand-600" : "bg-brand-100"}`} />
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <ShieldCheck className="size-10 text-brand-700" />
          <h1 className="text-2xl font-bold">Antes de começar</h1>
          <p className="text-muted">
            O Preceptor usa os seus materiais (slides, apostilas e provas) e o seu desempenho para montar resumos, questões e o seu plano de estudo.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Seus arquivos são processados por IA (Anthropic) só para gerar o seu conteúdo.</li>
            <li>Material enviado para uma turma fica visível para os colegas dela.</li>
            <li>Você pode apagar a conta e todos os dados quando quiser, no Perfil.</li>
            <li>Conteúdo educacional: não use para conduta em pacientes reais.</li>
          </ul>
          <label className="flex items-start gap-3 rounded-xl border border-line bg-white p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 accent-brand-700" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              Li e concordo com a{" "}
              <a href="/privacidade" target="_blank" className="font-semibold text-brand-700 underline">
                política de privacidade
              </a>{" "}
              e com o tratamento dos meus dados conforme a LGPD.
            </span>
          </label>
          {error && <ErrorBox message={error} />}
          <Button className="w-full" disabled={!consent} loading={busy} onClick={saveConsent}>
            Concordo e quero continuar
          </Button>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">Quem é você?</h1>
          <Field label="Nome">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Faculdade">
            <input className={inputCls} value={university} onChange={(e) => setUniversity(e.target.value)} placeholder="Ex.: UFMG" />
          </Field>
          <Field label="Semestre">
            <select className={inputCls} value={semester} onChange={(e) => setSemester(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}º semestre
                </option>
              ))}
            </select>
          </Field>
          {error && <ErrorBox message={error} />}
          <Button className="w-full" loading={busy} onClick={saveProfile}>
            Continuar
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <Users className="size-10 text-brand-700" />
          <h1 className="text-2xl font-bold">Sua turma</h1>
          <p className="text-muted">Na turma, um colega sobe o slide e todo mundo recebe resumo, flashcards e perfil do professor na hora.</p>
          {klass ? (
            <Card>
              <p className="font-semibold">{klass.name}</p>
              <p className="text-sm text-muted">
                Código de convite: <span className="font-mono font-bold text-ink">{klass.invite_code}</span>
              </p>
            </Card>
          ) : (
            <>
              <Card className="space-y-2">
                <Field label="Tenho um código de convite">
                  <input className={`${inputCls} font-mono uppercase`} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ex.: DEMO2026" />
                </Field>
                <Button variant="secondary" className="w-full" disabled={!code.trim()} loading={busy} onClick={joinClass}>
                  Entrar na turma
                </Button>
              </Card>
              <Card className="space-y-2">
                <Field label="Ou crie a turma e convide os colegas">
                  <input className={inputCls} value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Ex.: Medicina UFMG — Turma 112" />
                </Field>
                <Button variant="secondary" className="w-full" disabled={!className.trim()} loading={busy} onClick={createClass}>
                  Criar turma
                </Button>
              </Card>
            </>
          )}
          {error && <ErrorBox message={error} />}
          <Button className="w-full" variant={klass ? "primary" : "ghost"} onClick={() => setStep(3)}>
            {klass ? "Continuar" : "Pular por enquanto"}
          </Button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">Matérias do semestre</h1>
          <p className="text-muted">Com a data da prova, o Preceptor monta o seu plano diário até lá.</p>
          {classSubjects.length > 0 && (
            <Card>
              <p className="mb-1 text-sm font-semibold">Já na sua turma</p>
              <ul className="text-sm text-muted">
                {classSubjects.map((s) => (
                  <li key={s.id}>
                    • {s.name}
                    {s.exam_date && ` — prova ${new Date(s.exam_date + "T12:00").toLocaleDateString("pt-BR")}`}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {rows.map((r, i) => (
            <Card key={i} className="space-y-2">
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Matéria (ex.: Cardiologia)" value={r.name} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                {rows.length > 1 && (
                  <button aria-label="Remover" className="px-2 text-muted" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Professor" value={r.professor} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, professor: e.target.value } : x)))} />
                <input className={inputCls} type="date" aria-label="Data da prova" value={r.exam_date} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, exam_date: e.target.value } : x)))} />
              </div>
            </Card>
          ))}
          <Button variant="ghost" className="w-full" onClick={() => setRows([...rows, { name: "", professor: "", exam_date: "" }])}>
            <Plus className="size-4" /> Adicionar matéria
          </Button>
          {klass && <p className="text-xs text-muted">As matérias novas ficam compartilhadas com a turma {klass.name}.</p>}
          {error && <ErrorBox message={error} />}
          <Button className="w-full" loading={busy} onClick={finish}>
            Começar a estudar
          </Button>
        </div>
      )}
    </div>
  );
}
