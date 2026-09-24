import Link from "next/link";

const RECURSOS = [
  { icon: "⚡", titulo: "Responde em segundos, 24/7", texto: "Lead que espera esfria. A IA atende na hora, inclusive de madrugada e no fim de semana." },
  { icon: "🎯", titulo: "Qualifica de verdade", texto: "Faz as perguntas do seu playbook, dá nota de 0 a 100 e separa curioso de comprador." },
  { icon: "📅", titulo: "Agenda a reunião", texto: "Conduz o lead até o próximo passo e entrega a reunião marcada para o seu vendedor." },
  { icon: "🔁", titulo: "Follow-up que não esquece", texto: "Retoma quem sumiu no D+1, D+3 e D+7 com mensagens novas, sem parecer robô." },
  { icon: "🚀", titulo: "Prospecção ativa", texto: "Suba uma lista e a IA aborda cada contato com uma mensagem personalizada." },
  { icon: "👤", titulo: "Humano assume quando precisa", texto: "Pedido de humano, negociação ou dúvida difícil: a IA passa o bastão e avisa o time." },
];

const PASSOS = [
  { n: "1", t: "Conte o que você vende", d: "Oferta, cliente ideal, objeções. Em 10 minutos o seu SDR está treinado." },
  { n: "2", t: "Teste no simulador", d: "Converse com a IA como se fosse um cliente e ajuste até ficar do seu jeito." },
  { n: "3", t: "Conecte o WhatsApp", d: "A IA passa a atender, qualificar e agendar. Você só entra para fechar." },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary font-semibold text-primary-fg">P</span>
          <span className="text-lg font-semibold tracking-tight">Prospecta</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="btn-ghost">Entrar</Link>
          <Link href="/cadastro" className="btn-primary">Testar grátis</Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-16 pt-12 text-center">
        <span className="badge bg-primary-soft text-primary">SDR de IA no WhatsApp</span>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
          Seu pré-vendedor que nunca dorme e nunca deixa lead no vácuo
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
          A IA atende cada lead em segundos, qualifica, faz follow-up e agenda a reunião. Seu time
          só entra para fechar a venda.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/cadastro" className="btn-primary px-6 py-3 text-base">Criar meu SDR de IA</Link>
          <Link href="/login" className="btn-outline px-6 py-3 text-base">Já tenho conta</Link>
        </div>
        <p className="mt-4 text-xs text-muted">Pronto em 10 minutos · sem cartão · teste no simulador antes de ligar</p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-16 sm:grid-cols-2 lg:grid-cols-3">
        {RECURSOS.map((r) => (
          <div key={r.titulo} className="card">
            <div className="text-2xl">{r.icon}</div>
            <h3 className="mt-3 font-semibold">{r.titulo}</h3>
            <p className="mt-1 text-sm text-muted">{r.texto}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <h2 className="text-center text-2xl font-semibold">Como funciona</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {PASSOS.map((p) => (
            <div key={p.n} className="card">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-fg">{p.n}</span>
              <h3 className="mt-3 font-semibold">{p.t}</h3>
              <p className="mt-1 text-sm text-muted">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-xs text-muted">
        © {new Date().getFullYear()} Prospecta
      </footer>
    </div>
  );
}
