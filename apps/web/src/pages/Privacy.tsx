import { Page } from "../components/ui";

export default function Privacy() {
  return (
    <Page title="Política de privacidade" back="/">
      <article className="space-y-4 text-sm leading-relaxed text-ink">
        <p className="text-muted">Última atualização: setembro de 2026.</p>
        <section>
          <h2 className="font-bold">1. Quais dados coletamos</h2>
          <p>Nome, e-mail, faculdade, semestre, matérias e datas de prova; os arquivos que você envia (slides, apostilas, provas); suas respostas, revisões, mensagens com o Preceptor e o uso do app (para limites do plano).</p>
        </section>
        <section>
          <h2 className="font-bold">2. Para que usamos</h2>
          <p>Para gerar resumos, flashcards, questões, simulados e o plano de estudo; para medir seu domínio por tema; para cobrar a assinatura; e para melhorar a qualidade do conteúdo (itens reportados são revisados por médicos).</p>
        </section>
        <section>
          <h2 className="font-bold">3. Com quem compartilhamos</h2>
          <p>
            Processamento por IA: Anthropic (o conteúdo dos seus arquivos e perguntas é enviado só para gerar a resposta). Banco e arquivos: Supabase. Pagamento: Stripe (não guardamos dados de cartão). Material enviado para uma turma fica visível para os membros dela. Não vendemos seus dados.
          </p>
        </section>
        <section>
          <h2 className="font-bold">4. Conteúdo protegido</h2>
          <p>Trabalhamos só com o material que você envia. Não envie livros ou materiais que você não tenha direito de usar para estudo.</p>
        </section>
        <section>
          <h2 className="font-bold">5. Seus direitos (LGPD)</h2>
          <p>
            Você pode acessar, corrigir e apagar seus dados. Em Perfil → “Excluir minha conta e dados”, apagamos sua conta, seu histórico e os arquivos que só você usava. Arquivos que você compartilhou com a turma e que colegas também adicionaram continuam disponíveis para eles, sem vínculo com você.
          </p>
        </section>
        <section>
          <h2 className="font-bold">6. Uso educacional</h2>
          <p>O Preceptor é uma ferramenta de estudo. Não substitui diretrizes oficiais nem deve ser usado para conduta em pacientes reais.</p>
        </section>
        <section>
          <h2 className="font-bold">7. Contato</h2>
          <p>Dúvidas sobre privacidade: privacidade@preceptor.app</p>
        </section>
      </article>
    </Page>
  );
}
