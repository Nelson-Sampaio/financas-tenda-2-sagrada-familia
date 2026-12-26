import Link from "next/link";
import { CabecalhoTela } from "@/components/painel-ui";
import { exigirSessao } from "@/lib/auth-server";

/** Placeholder honesto: envio do comprovante Pix é o Bloco 5. */
export default async function EnviarPixPage() {
  await exigirSessao("/painel/enviar-pix");
  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Enviar comprovante Pix"
        subtitulo="Mensalidade de R$ 50,00 do mês"
      />
      <section className="rounded-xl border border-line bg-surface p-6">
        <p className="font-bold">Em construção</p>
        <p className="mt-2 text-sm text-muted">
          O envio do comprovante entra no próximo bloco do desenvolvimento.
          Por enquanto, nada é enviado por aqui e nenhum pagamento muda de
          status nesta tela.
        </p>
        <Link
          href="/painel"
          className="mt-5 flex min-h-12 items-center justify-center rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Voltar ao painel
        </Link>
      </section>
    </main>
  );
}
