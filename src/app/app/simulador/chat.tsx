"use client";

import { useState, useTransition } from "react";
import type { EventoIA } from "@/lib/sdr/agent";
import { simular, simularAbordagem, type MsgSimulada } from "./actions";

const ROTULO: Record<string, string> = {
  atualizar_qualificacao: "📊 Qualificou",
  agendar_reuniao: "📅 Agendou reunião",
  transferir_para_humano: "👤 Passou para humano",
  encerrar_conversa: "⛔ Encerrou conversa",
};

type Item = MsgSimulada & { eventos?: EventoIA[] };

export function Chat({ nomeAgente }: { nomeAgente: string }) {
  const [itens, setItens] = useState<Item[]>([]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [encerrou, setEncerrou] = useState(false);
  const [pendente, iniciar] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const t = texto.trim();
    if (!t || pendente) return;
    const novos: Item[] = [...itens, { autor: "lead", conteudo: t }];
    setItens(novos);
    setTexto("");
    setErro(null);
    iniciar(async () => {
      const r = await simular(novos.map(({ autor, conteudo }) => ({ autor, conteudo })));
      if (r.error) return setErro(r.error);
      setItens([...novos, { autor: "ia", conteudo: r.texto || "(a IA não enviou mensagem)", eventos: r.eventos }]);
      if (r.encerrou) setEncerrou(true);
    });
  }

  function abordagem() {
    setErro(null);
    iniciar(async () => {
      const r = await simularAbordagem("Carlos", "Mercado Bom Preço");
      if (r.error) return setErro(r.error);
      setItens([{ autor: "ia", conteudo: r.texto || "" }]);
      setEncerrou(false);
    });
  }

  return (
    <div className="card flex flex-col p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <span className="text-sm font-medium">Você é o lead · {nomeAgente} é a IA</span>
        <div className="flex gap-2">
          <button onClick={abordagem} disabled={pendente} className="btn-outline px-3 py-1.5 text-xs">
            Simular abordagem ativa
          </button>
          <button onClick={() => { setItens([]); setEncerrou(false); setErro(null); }} className="btn-ghost px-3 py-1.5 text-xs">
            Reiniciar
          </button>
        </div>
      </div>

      <div className="flex min-h-[360px] flex-col gap-3 overflow-y-auto p-5">
        {itens.length === 0 && (
          <p className="m-auto max-w-sm text-center text-sm text-muted">
            Escreva como se fosse um cliente chegando no WhatsApp. Ex.: “oi, vi o anúncio de vocês, quanto custa?”
          </p>
        )}
        {itens.map((m, i) => (
          <div key={i} className={`flex max-w-[80%] flex-col gap-1 ${m.autor === "lead" ? "self-end items-end" : "self-start"}`}>
            <div className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.autor === "lead" ? "bg-success text-white" : "border border-border bg-surface-2"}`}>
              {m.conteudo}
            </div>
            {m.eventos?.map((ev, j) => (
              <details key={j} className="text-xs text-muted">
                <summary className="cursor-pointer">{ROTULO[ev.ferramenta] ?? ev.ferramenta}</summary>
                <pre className="mt-1 whitespace-pre-wrap rounded bg-surface-2 p-2">{JSON.stringify(ev.dados, null, 2)}</pre>
              </details>
            ))}
          </div>
        ))}
        {pendente && <div className="self-start text-sm text-muted">{nomeAgente} está digitando…</div>}
        {encerrou && <div className="self-center badge bg-warning-soft text-warning">A IA parou de responder (transferiu ou encerrou)</div>}
        {erro && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{erro}</p>}
      </div>

      <form onSubmit={enviar} className="flex gap-2 border-t border-border p-4">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} className="input" placeholder="Mensagem do lead…" />
        <button className="btn-primary shrink-0" disabled={pendente}>Enviar</button>
      </form>
    </div>
  );
}
