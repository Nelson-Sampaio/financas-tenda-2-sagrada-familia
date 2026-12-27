import Link from "next/link";
import { cadastrarCasalAction } from "@/app/admin/actions";
import { FeedbackAdmin } from "@/components/admin-ui";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
import {
  IconeCadastrarCasal,
  IconeVoltar,
} from "@/components/icones";
import { demoDevAtivo, exigirSessao } from "@/lib/auth-server";
import { nomeMes } from "@/lib/painel";

const CAMPO =
  "mt-2 min-h-12 w-full rounded-lg border border-line bg-surface px-4 focus-visible:outline-2 focus-visible:outline-accent";

/** Cadastrar casal (Bloco 6), referência v2 tela 09. */
export default async function NovoCasalPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  await exigirSessao("/admin/casais/novo");
  const { erro } = await searchParams;
  const agora = new Date();

  return (
    <main className="space-y-6">
      <CabecalhoTela titulo="Cadastrar casal" subtitulo="Novo acesso ao grupo" />
      <FeedbackAdmin erro={erro} />
      {demoDevAtivo() ? <AvisoDemonstracao /> : null}

      <form action={cadastrarCasalAction} className="space-y-5">
        <label className="block font-bold">
          Nome do casal
          <input
            name="nome"
            required
            placeholder="Ex.: Maria e Carlos"
            autoComplete="off"
            className={CAMPO}
          />
        </label>
        <label className="block font-bold">
          E-mail de acesso
          <input
            name="email"
            type="email"
            required
            placeholder="casal@exemplo.com"
            autoComplete="off"
            className={CAMPO}
          />
        </label>
        <label className="block font-bold">
          Senha inicial
          <input
            name="senha"
            type="password"
            required
            minLength={6}
            placeholder="Pelo menos 6 caracteres"
            autoComplete="new-password"
            className={CAMPO}
          />
          <span className="mt-1 block text-sm font-normal text-muted">
            Combine a senha com o casal e peça para trocarem depois. Ela é
            guardada só como hash e nunca aparece de novo na tela.
          </span>
        </label>
        <label className="flex min-h-12 items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4">
          <span>
            <span className="block font-bold">Casal ativo neste mês</span>
            <span className="text-sm text-muted">
              Entra na mensalidade de {nomeMes(agora.getMonth() + 1)}
            </span>
          </span>
          <input
            name="ativo"
            type="checkbox"
            defaultChecked
            className="h-7 w-7 shrink-0 accent-[#125947]"
          />
        </label>
        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeCadastrarCasal tamanho={22} /> Salvar casal
        </button>
      </form>

      <p className="text-sm text-muted">
        Não é possível cadastrar dois acessos com o mesmo e-mail. Um login
        por casal.
      </p>
      <Link
        href="/admin/casais"
        className="inline-flex min-h-12 items-center gap-2 py-3 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <IconeVoltar tamanho={20} /> Voltar para casais do mês
      </Link>
    </main>
  );
}
