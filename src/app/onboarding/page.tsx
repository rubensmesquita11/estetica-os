"use client";

import { useActionState } from "react";
import { criarEmpresa, type OnboardingState } from "./actions";
import { SubmitButton } from "@/components/submit-button";

export default function OnboardingPage() {
  const [state, action] = useActionState<OnboardingState, FormData>(criarEmpresa, undefined);

  return (
    <div className="grid min-h-screen place-items-center px-6 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <span className="badge bg-primary-soft text-primary">Passo 1 de 2</span>
          <h1 className="mt-3 text-2xl font-semibold">Vamos contratar seu SDR de IA 🤖</h1>
          <p className="mt-1 text-sm text-muted">
            Conte o básico da sua empresa. No próximo passo você refina o playbook.
          </p>
        </div>

        <div className="card">
          <form action={action} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="nome_empresa">Nome da empresa</label>
                <input id="nome_empresa" name="nome_empresa" className="input" placeholder="Acme Solar" required />
              </div>
              <div>
                <label className="label" htmlFor="site">Site (opcional)</label>
                <input id="site" name="site" className="input" placeholder="acmesolar.com.br" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="oferta">O que você vende?</label>
              <textarea id="oferta" name="oferta" rows={3} className="input" required
                placeholder="Energia solar residencial. Projeto + instalação a partir de R$ 12 mil, parcelado em até 60x. Economia de até 95% na conta de luz." />
            </div>
            <div>
              <label className="label" htmlFor="publico_ideal">Quem é seu cliente ideal?</label>
              <textarea id="publico_ideal" name="publico_ideal" rows={2} className="input"
                placeholder="Donos de casa própria com conta de luz acima de R$ 300/mês, na Grande SP." />
            </div>
            <div>
              <label className="label" htmlFor="seu_nome">Seu nome</label>
              <input id="seu_nome" name="seu_nome" className="input" placeholder="Maria Silva" required />
            </div>

            {state?.error && (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{state.error}</p>
            )}

            <SubmitButton className="btn-primary w-full" pendingText="Criando seu SDR…">
              Criar empresa e continuar
            </SubmitButton>
          </form>
        </div>
      </div>
    </div>
  );
}
