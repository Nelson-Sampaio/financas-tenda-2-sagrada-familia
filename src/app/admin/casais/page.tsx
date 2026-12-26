import Link from "next/link";
import { FeedbackAdmin, LinhaCasalAdmin } from "@/components/admin-ui";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
import { filtrarCasais } from "@/lib/admin";
import { carregarVisaoAdmin } from "@/lib/admin-server";
import { exigirSessao } from "@/lib/auth-server";
import { nomeMes } from "@/lib/painel";

/** Casais do mês (Bloco 6), referência v2 tela 07. */
export default async function CasaisPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; erro?: string; q?: string }>;
}) {
  await exigirSessao("/admin/casais");
  const visao = await carregarVisaoAdmin();
  const { msg, erro, q = "" } = await searchParams;
  const { contadores } = visao;
  const filtrados = filtrarCasais(
    visao.casais.map((c) => ({ ...c, nome: c.casalNome, email: c.casalEmail })),
    q,
  );

  const contadoresUi = [
    { rotulo: `Pagos ${contadores.pagos}`, icone: "✓" },
    { rotulo: `Aguard. ${contadores.aguardando}`, icone: "◷" },
    { rotulo: `Pend. ${contadores.pendentes}`, icone: "○" },
    { rotulo: `Recus. ${contadores.recusados}`, icone: "✕" },
  ];

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Casais do mês"
        subtitulo={`${contadores.pagos} de ${contadores.ativos} pagaram · ${nomeMes(visao.mes)}`}
      />
      <FeedbackAdmin msg={msg} erro={erro} />
      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <div className="grid grid-cols-4 gap-2" aria-label="Contadores do mês">
        {contadoresUi.map((item) => (
          <div key={item.rotulo} className="flex flex-col items-center gap-2">
            <span
              aria-hidden
              className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-xl font-bold text-primary shadow-sm"
            >
              {item.icone}
            </span>
            <span className="text-xs font-medium">{item.rotulo}</span>
          </div>
        ))}
      </div>

      <form method="get" className="flex gap-2">
        <label className="sr-only" htmlFor="busca-casal">
          Buscar casal por nome ou e-mail
        </label>
        <input
          id="busca-casal"
          name="q"
          defaultValue={q}
          placeholder="Buscar por nome ou e-mail"
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-line bg-surface px-4 focus-visible:outline-2 focus-visible:outline-accent"
        />
        <button
          type="submit"
          className="min-h-12 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Buscar
        </button>
      </form>

      <Link
        href="/admin/casais/novo"
        className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        + Cadastrar casal
      </Link>

      <section aria-label="Lista de casais" className="space-y-3">
        {filtrados.length > 0 ? (
          filtrados.map((item) => (
            <LinhaCasalAdmin key={item.casalId} item={item} />
          ))
        ) : (
          <p className="rounded-xl border border-line bg-surface p-4 text-muted">
            Nenhum casal encontrado para essa busca.
          </p>
        )}
      </section>

      <Link
        href="/admin"
        className="inline-block min-h-12 py-3 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        ← Voltar para confirmar pagamentos
      </Link>
    </main>
  );
}
