import { Send, Stethoscope } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, ErrorBox, ReportButton, Rich, inputCls } from "../components/ui";
import { api, ApiError, q } from "../lib/api";
import { useAsync } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import type { Subject } from "../lib/types";

interface Msg {
  id?: string;
  role: "user" | "assistant";
  content: string;
  sources?: { ref: string }[];
}

export default function Chat() {
  const [params, setParams] = useSearchParams();
  const subjectId = params.get("materia");
  const mistakeQ = params.get("questao");
  const mistakeA = params.get("resposta") ?? "";

  const subjects = useAsync(() => q(supabase.from("subjects").select("id, name").order("name")) as Promise<Subject[]>, []);
  const history = useAsync(async () => {
    let query = supabase.from("chat_messages").select("id, role, content").order("created_at").limit(60);
    query = subjectId ? query.eq("subject_id", subjectId) : query.is("subject_id", null);
    return (await q(query)) as Msg[];
  }, [subjectId]);

  // Histórico do banco + mensagens desta visita (não sobrescreve o que o aluno acabou de mandar).
  const [local, setLocal] = useState<Msg[]>([]);
  const msgs = [...(history.data ?? []), ...local];
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; upgrade: boolean } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const autoSent = useRef(false);

  useEffect(() => setLocal([]), [subjectId]);
  useEffect(() => bottom.current?.scrollIntoView({ behavior: "smooth" }), [msgs.length, busy]);

  async function send(message: string, mistake?: { questionId: string; answer: string }) {
    if (!message.trim()) return;
    setBusy(true);
    setError(null);
    setLocal((m) => [...m, { role: "user", content: message }]);
    setText("");
    try {
      const r = await api<{ reply: string; sources: { ref: string }[] }>("/chat", { body: { subjectId, message, mistake } });
      setLocal((m) => [...m, { role: "assistant", content: r.reply, sources: r.sources }]);
    } catch (e) {
      setError({ msg: (e as Error).message, upgrade: e instanceof ApiError && e.code === "limit_reached" });
    } finally {
      setBusy(false);
    }
  }

  // "Me explica": abre já com a questão errada.
  useEffect(() => {
    if (mistakeQ && !history.loading && !autoSent.current) {
      autoSent.current = true;
      void send("Errei esta questão. Me explica o raciocínio?", { questionId: mistakeQ, answer: mistakeA }).then(() => {
        params.delete("questao");
        params.delete("resposta");
        setParams(params, { replace: true });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mistakeQ, history.loading]);

  return (
    <div className="mx-auto flex h-dvh max-w-xl flex-col px-4 pt-4 pb-20">
      <header className="mb-3 flex items-center gap-2">
        <div className="flex size-9 items-center justify-center rounded-full bg-brand-700 text-white">
          <Stethoscope className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-bold leading-tight">Preceptor</h1>
          <select
            className="-ml-1 max-w-full bg-transparent text-sm text-muted outline-none"
            value={subjectId ?? ""}
            onChange={(e) => setParams(e.target.value ? { materia: e.target.value } : {})}
          >
            <option value="">Todas as matérias</option>
            {subjects.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto pb-3">
        {!msgs.length && !busy && (
          <div className="rounded-2xl bg-white p-4 text-sm text-muted">
            Pergunte qualquer coisa sobre o seu material. Eu respondo com base nos seus slides e cito a fonte. Ex.: “Por que o betabloqueador reduz mortalidade na IC?”
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand-700 px-4 py-2.5 text-[15px] text-white">
              {m.content}
            </div>
          ) : (
            <div key={i} className="max-w-[92%] rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3">
              <Rich text={m.content} />
              {m.sources && m.sources.length > 0 && (
                <p className="mt-2 text-xs text-muted">Trechos consultados: {[...new Set(m.sources.map((s) => s.ref))].slice(0, 4).join(" ")}</p>
              )}
              <div className="mt-2">
                <ReportButton type="chat" id={m.id ?? `msg-${i}`} />
              </div>
            </div>
          ),
        )}
        {busy && (
          <div className="inline-flex gap-1 rounded-2xl border border-line bg-white px-4 py-3">
            {[0, 1, 2].map((d) => (
              <span key={d} className="size-2 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d * 120}ms` }} />
            ))}
          </div>
        )}
        {error && (
          <ErrorBox message={error.msg} />
        )}
        {error?.upgrade && (
          <Link to="/perfil">
            <Button className="w-full">Ver planos</Button>
          </Link>
        )}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
        className="flex gap-2"
      >
        <input className={inputCls} placeholder="Pergunte ao Preceptor..." value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" aria-label="Enviar" disabled={busy || !text.trim()} className="px-3">
          <Send className="size-4" />
        </Button>
      </form>
      <p className="mt-1 text-center text-[11px] text-muted">Conteúdo educacional. Não use para conduta em pacientes reais.</p>
    </div>
  );
}
