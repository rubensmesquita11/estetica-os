import { BookOpen, ChevronLeft, Flag, Home, Loader2, MessageCircle, User } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 disabled:bg-brand-700/50",
  secondary: "bg-white text-ink border border-line hover:bg-brand-50",
  ghost: "text-brand-700 hover:bg-brand-50",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

export function Button({
  variant = "primary",
  loading,
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ children, className = "", tone = "default" }: { children: ReactNode; className?: string; tone?: "default" | "brand" }) {
  const colors = tone === "brand" ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-white";
  return <div className={`rounded-2xl border p-4 ${colors} ${className}`}>{children}</div>;
}

export function Spinner({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
      <Loader2 className="size-5 animate-spin text-brand-600" /> {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      {message}
      {onRetry && (
        <button onClick={onRetry} className="ml-2 font-semibold underline">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-brand-100 ${className}`}>
      <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Chip({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "amber" | "gray" | "red" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-800",
    amber: "bg-amber-50 text-amber-800",
    gray: "bg-gray-100 text-gray-700",
    red: "bg-red-50 text-red-700",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center">
      {icon && <div className="text-brand-600">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Page({ title, back, action, children }: { title?: string; back?: boolean | string; action?: ReactNode; children: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-safe pt-4">
      {(title || back) && (
        <header className="mb-4 flex items-center gap-2">
          {back && (
            <button
              aria-label="Voltar"
              onClick={() => (typeof back === "string" ? nav(back) : nav(-1))}
              className="-ml-2 rounded-full p-2 hover:bg-white"
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{title}</h1>
          {action}
        </header>
      )}
      {children}
    </div>
  );
}

export function BottomNav() {
  const item = (to: string, label: string, icon: ReactNode) => (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? "text-brand-700" : "text-muted"}`
      }
    >
      {icon}
      {label}
    </NavLink>
  );
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto flex max-w-xl">
        {item("/", "Início", <Home className="size-5" />)}
        {item("/materias", "Matérias", <BookOpen className="size-5" />)}
        {item("/tutor", "Preceptor", <MessageCircle className="size-5" />)}
        {item("/perfil", "Perfil", <User className="size-5" />)}
      </div>
    </nav>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

/** "Reportar erro": manda o item para a fila de revisão por médicos. */
export function ReportButton({ type, id }: { type: "summary" | "flashcard" | "question" | "chat"; id: string }) {
  const [state, setState] = useState<"idle" | "open" | "sent">("idle");
  const [reason, setReason] = useState("");
  async function send() {
    const { data } = await supabase.auth.getUser();
    await supabase.from("error_reports").insert({ user_id: data.user?.id, item_type: type, item_id: id, reason: reason || "Sem detalhe" });
    setState("sent");
  }
  if (state === "sent") return <span className="text-xs text-muted">Obrigado! Um médico vai revisar.</span>;
  if (state === "open")
    return (
      <div className="mt-2 flex gap-2">
        <input autoFocus className={`${inputCls} py-1.5 text-sm`} placeholder="O que está errado?" value={reason} onChange={(e) => setReason(e.target.value)} />
        <Button variant="secondary" className="min-h-9 py-1.5" onClick={send}>
          Enviar
        </Button>
      </div>
    );
  return (
    <button onClick={() => setState("open")} className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-700">
      <Flag className="size-3" /> Reportar erro
    </button>
  );
}

/** Markdown mínimo e seguro (negrito, itálico, listas, parágrafos) para respostas da IA. */
export function Rich({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string, k: number) =>
    s.split(/(\*\*[^*]+\*\*|\[[^\]]+, (?:slide|p\.) \d+\])/g).map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={`${k}-${i}`}>{part.slice(2, -2)}</strong>;
      if (/^\[[^\]]+, (?:slide|p\.) \d+\]$/.test(part))
        return (
          <span key={`${k}-${i}`} className="mx-0.5 rounded bg-brand-50 px-1 text-xs font-medium text-brand-800">
            {part}
          </span>
        );
      return part;
    });
  return (
    <div className="space-y-2 text-[15px] leading-relaxed">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*([-*•]|\d+[.)])\s/.test(l)))
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s/, ""), j)}</li>
              ))}
            </ul>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(l.replace(/^#+\s*/, ""), j)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
