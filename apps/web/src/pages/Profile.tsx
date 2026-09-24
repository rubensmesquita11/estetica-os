import { LIMIT_LABEL, PRICES, type LimitKind } from "@preceptor/shared/client";
import { CheckCircle2, Copy, Crown, LogOut, ShieldAlert, Users } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, Card, Chip, ErrorBox, Field, Page, Progress, Spinner, inputCls } from "../components/ui";
import { api, q } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useAsync } from "../lib/hooks";
import { supabase } from "../lib/supabase";

interface Me {
  plan: "free" | "pro";
  limits: Record<LimitKind, { used: number; max: number; window: string }>;
}

export default function ProfilePage() {
  const { session, profile, refresh } = useAuth();
  const uid = session!.user.id;
  const [params] = useSearchParams();
  const me = useAsync(() => api<Me>("/me"), []);
  const classes = useAsync(
    async () => (await q(supabase.from("class_members").select("role, classes(id, name, invite_code)").eq("user_id", uid))) as unknown as { role: string; classes: { id: string; name: string; invite_code: string } }[],
    [],
  );

  const [form, setForm] = useState({ full_name: profile?.full_name ?? "", university: profile?.university ?? "", semester: profile?.semester ?? 1 });
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState("");

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const saveProfile = () =>
    run("profile", async () => {
      const { error } = await supabase.from("profiles").update(form).eq("id", uid);
      if (error) throw error;
      await refresh();
      setSaved(true);
    });

  const checkout = (interval: "month" | "year", method: "card" | "pix") =>
    run(`${interval}-${method}`, async () => {
      const r = await api<{ url: string }>("/billing/checkout", { body: { interval, method } });
      location.href = r.url;
    });

  const portal = () =>
    run("portal", async () => {
      const r = await api<{ url: string }>("/billing/portal", { body: {} });
      location.href = r.url;
    });

  const join = () =>
    run("join", async () => {
      const { error } = await supabase.rpc("join_class", { p_code: code });
      if (error) throw new Error("Código de turma inválido.");
      setCode("");
      await classes.reload();
    });

  const deleteAccount = () =>
    run("delete", async () => {
      await api("/account", { method: "DELETE", body: { confirm: "EXCLUIR" } });
      await supabase.auth.signOut();
      location.href = "/";
    });

  const isPro = me.data?.plan === "pro";

  return (
    <Page title="Perfil">
      {params.get("checkout") === "ok" && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-900">
          <CheckCircle2 className="size-4" /> Pagamento recebido! O Pro é liberado assim que o banco confirma (no Pix pode levar alguns segundos).
        </div>
      )}
      {error && <div className="mb-4"><ErrorBox message={error} /></div>}

      {/* ------------------------------------------------ plano */}
      <Card className="mb-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold">
            <Crown className="size-5 text-amber-500" /> Plano
          </h2>
          {me.data && <Chip tone={isPro ? "amber" : "gray"}>{isPro ? "Pro" : "Gratuito"}</Chip>}
        </div>
        {me.loading ? (
          <Spinner />
        ) : me.data ? (
          <div className="space-y-2">
            {(Object.keys(me.data.limits) as LimitKind[]).map((k) => {
              const l = me.data!.limits[k];
              return (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{LIMIT_LABEL[k][0]!.toUpperCase() + LIMIT_LABEL[k].slice(1)}</span>
                    <span className="text-muted">
                      {l.used}/{l.max} {l.window === "month" ? "no mês" : ""}
                    </span>
                  </div>
                  <Progress value={(l.used / l.max) * 100} />
                </div>
              );
            })}
          </div>
        ) : null}

        {!isPro ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-muted">Pro: materiais, tutor e simulados sem limite (uso justo), perfil do professor e plano diário completos.</p>
            <div className="grid grid-cols-2 gap-2">
              <PlanBox title="Mensal" price={PRICES.month.label} busy={busy} k="month" onPay={checkout} />
              <PlanBox title="Anual" price={PRICES.year.label} note="sai 44% mais barato" busy={busy} k="year" onPay={checkout} />
            </div>
          </div>
        ) : (
          profile?.stripe_customer_id && (
            <Button variant="secondary" className="mt-4 w-full" loading={busy === "portal"} onClick={portal}>
              Gerenciar assinatura
            </Button>
          )
        )}
      </Card>

      {/* ------------------------------------------------ dados */}
      <Card className="mb-4 space-y-3">
        <h2 className="font-bold">Seus dados</h2>
        <Field label="Nome">
          <input className={inputCls} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Faculdade">
            <input className={inputCls} value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
          </Field>
          <Field label="Semestre">
            <select className={inputCls} value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}º
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Button variant="secondary" className="w-full" loading={busy === "profile"} onClick={saveProfile}>
          {saved ? "Salvo!" : "Salvar"}
        </Button>
      </Card>

      {/* ------------------------------------------------ turma */}
      <Card className="mb-4 space-y-3">
        <h2 className="flex items-center gap-2 font-bold">
          <Users className="size-5 text-brand-700" /> Turma
        </h2>
        {classes.data?.map((c) => (
          <div key={c.classes.id} className="flex items-center justify-between rounded-xl bg-canvas p-3">
            <div>
              <p className="text-sm font-semibold">{c.classes.name}</p>
              <p className="font-mono text-xs text-muted">Convite: {c.classes.invite_code}</p>
            </div>
            <button
              aria-label="Copiar código"
              className="rounded-lg p-2 hover:bg-white"
              onClick={() => navigator.clipboard.writeText(`Entra na nossa turma no Preceptor com o código ${c.classes.invite_code}: ${location.origin}`)}
            >
              <Copy className="size-4" />
            </button>
          </div>
        ))}
        <div className="flex gap-2">
          <input className={`${inputCls} font-mono uppercase`} placeholder="Código da turma" value={code} onChange={(e) => setCode(e.target.value)} />
          <Button variant="secondary" disabled={!code.trim()} loading={busy === "join"} onClick={join}>
            Entrar
          </Button>
        </div>
      </Card>

      {/* ------------------------------------------------ LGPD */}
      <Card className="mb-4 space-y-3">
        <h2 className="flex items-center gap-2 font-bold">
          <ShieldAlert className="size-5 text-red-600" /> Privacidade
        </h2>
        <a href="/privacidade" className="block text-sm font-medium text-brand-700 underline">
          Política de privacidade
        </a>
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-red-700">Excluir minha conta e dados</summary>
          <p className="mt-2 text-sm text-muted">Apaga para sempre sua conta, histórico, mensagens, assinatura e os arquivos que só você usava. Não dá para desfazer.</p>
          <input className={`${inputCls} mt-2`} placeholder="Digite EXCLUIR para confirmar" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <Button variant="danger" className="mt-2 w-full" disabled={confirm !== "EXCLUIR"} loading={busy === "delete"} onClick={deleteAccount}>
            Excluir definitivamente
          </Button>
        </details>
      </Card>

      <Button variant="ghost" className="w-full" onClick={() => supabase.auth.signOut()}>
        <LogOut className="size-4" /> Sair
      </Button>
    </Page>
  );
}

function PlanBox({
  title,
  price,
  note,
  k,
  busy,
  onPay,
}: {
  title: string;
  price: string;
  note?: string;
  k: "month" | "year";
  busy: string | null;
  onPay: (i: "month" | "year", m: "card" | "pix") => void;
}) {
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-base font-extrabold whitespace-nowrap">{price}</p>
      {note && <p className="text-xs font-medium text-brand-700">{note}</p>}
      <div className="mt-2 space-y-1.5">
        <Button className="min-h-9 w-full py-1.5" loading={busy === `${k}-card`} onClick={() => onPay(k, "card")}>
          Cartão
        </Button>
        <Button variant="secondary" className="min-h-9 w-full py-1.5" loading={busy === `${k}-pix`} onClick={() => onPay(k, "pix")}>
          Pix
        </Button>
      </div>
    </div>
  );
}
