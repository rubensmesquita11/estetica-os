import { Stethoscope } from "lucide-react";
import { useState } from "react";
import { Button, ErrorBox, Field, inputCls } from "../components/ui";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res =
      mode === "entrar"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: location.origin } });
    setBusy(false);
    if (res.error) return setError(traduz(res.error.message));
    if (mode === "criar" && !res.data.session) setInfo("Enviamos um link de confirmação para o seu e-mail.");
  }

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } });
    if (error) setError(traduz(error.message));
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-brand-700 text-white">
          <Stethoscope className="size-7" />
        </div>
        <h1 className="text-2xl font-extrabold">Preceptor</h1>
        <p className="mt-1 text-sm text-muted">Seu mentor de medicina. Estuda com o seu material e no estilo do seu professor.</p>
      </div>

      <Button variant="secondary" onClick={google} className="w-full">
        <svg className="size-4" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
        </svg>
        Continuar com Google
      </Button>

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <div className="h-px flex-1 bg-line" /> ou com e-mail <div className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === "criar" && (
          <Field label="Nome">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
          </Field>
        )}
        <Field label="E-mail">
          <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </Field>
        <Field label="Senha">
          <input className={inputCls} type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={mode === "entrar" ? "current-password" : "new-password"} />
        </Field>
        {error && <ErrorBox message={error} />}
        {info && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">{info}</p>}
        <Button type="submit" loading={busy} className="w-full">
          {mode === "entrar" ? "Entrar" : "Criar conta"}
        </Button>
      </form>

      <button className="mt-4 text-sm font-medium text-brand-700" onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")}>
        {mode === "entrar" ? "Não tem conta? Criar agora" : "Já tenho conta"}
      </button>
      <a href="/privacidade" className="mt-6 text-center text-xs text-muted underline">
        Política de privacidade
      </a>
    </div>
  );
}

function traduz(msg: string): string {
  if (/invalid login/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/already registered/i.test(msg)) return "Esse e-mail já tem conta. Entre com ele.";
  if (/email not confirmed/i.test(msg)) return "Confirme seu e-mail pelo link que enviamos.";
  return msg;
}
