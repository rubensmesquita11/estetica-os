"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/form";

// Formulário que chama uma Server Action e mostra erro/sucesso embaixo.
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && (
        <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{state.error}</p>
      )}
      {state?.ok && (
        <p className="mt-3 rounded-lg bg-success-soft px-3 py-2 text-sm text-success">{state.ok}</p>
      )}
    </form>
  );
}
