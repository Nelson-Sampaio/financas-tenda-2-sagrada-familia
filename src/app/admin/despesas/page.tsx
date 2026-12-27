import Link from "next/link";
import {
  excluirDespesaAction,
  lancarDespesaAction,
} from "@/app/admin/actions";
import { FeedbackAdmin, ResumoAdmin } from "@/components/admin-ui";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
import {
  IconeBuscar,
  IconeCuidar,
  IconeDespesas,
  IconeExcluir,
  IconeVoltar,
} from "@/components/icones";
import { carregarVisaoAdmin } from "@/lib/admin-server";
import { exigirSessao } from "@/lib/auth-server";
import { formatarData, nomeMesCapitalizado } from "@/lib/painel";
import { formatarReais } from "@/lib/regras";

const CAMPO =
  "mt-2 min-h-12 w-full rounded-lg border border-line bg-surface px-4 focus-visible:outline-2 focus-visible:outline-accent";

/** Despesa da babá e outras despesas (Bloco 6), referência v2 tela 08. */
export default async function DespesasPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; erro?: string; ref?: string }>;
}) {
  await exigirSessao("/admin/despesas");
  const { msg, erro, ref } = await searchParams;
  const casamentoRef = ref ? /^(\d{4})-(\d{2})$/.exec(ref) : null;
  const despesasRef = casamentoRef
    ? { ano: Number(casamentoRef[1]), mes: Number(casamentoRef[2]) }
    : undefined;
  const visao = await carregarVisaoAdmin(despesasRef);
  const hoje = new Date();
  const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Despesas"
        subtitulo="Lançar saída do mês"
      />
      <FeedbackAdmin msg={msg} erro={erro} />
      {visao.demonstracao ? <AvisoDemonstracao /> : null}
      <ResumoAdmin visao={visao} />

      <form action={lancarDespesaAction} className="space-y-5">
        <label className="block font-bold">
          Mês de referência
          <input
            name="mesReferencia"
            type="month"
            required
            defaultValue={`${visao.despesasRef.ano}-${String(visao.despesasRef.mes).padStart(2, "0")}`}
            className={CAMPO}
          />
        </label>
        <label className="block font-bold">
          Descrição
          <input
            name="descricao"
            required
            defaultValue="Babá — reuniões do mês"
            className={CAMPO}
          />
        </label>
        <label className="block font-bold">
          Valor
          <input
            name="valor"
            required
            inputMode="decimal"
            placeholder="Ex.: 200,00"
            className={CAMPO}
          />
        </label>
        <label className="block font-bold">
          Data do pagamento
          <input
            name="data"
            type="date"
            required
            defaultValue={dataHoje}
            className={CAMPO}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line bg-surface p-4">
            <p className="text-xs font-bold tracking-wide text-muted">
              SALDO ATUAL
            </p>
            <p className="mt-1 text-xl font-bold">
              {formatarReais(visao.resumo.saldoCentavos)}
            </p>
            <p className="text-sm text-muted">antes da despesa</p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4">
            <p className="text-xs font-bold tracking-wide text-muted">
              APÓS LANÇAR
            </p>
            <p className="mt-1 text-xl font-bold">saldo recalculado</p>
            <p className="text-sm text-muted">confira no resumo acima</p>
          </div>
        </div>
        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeDespesas tamanho={22} /> Lançar Despesa
        </button>
      </form>

      <section aria-labelledby="despesas-mes" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            id="despesas-mes"
            className="flex items-center gap-2 text-xl font-bold"
          >
            <IconeCuidar tamanho={24} className="text-primary" />
            Despesas do Mês ·{" "}
            {nomeMesCapitalizado(visao.despesasRef.mes).toLowerCase()} de{" "}
            {visao.despesasRef.ano}
          </h2>
          <form method="get" className="flex items-end gap-2">
            <label className="text-sm font-bold">
              Ver mês
              <input
                name="ref"
                type="month"
                defaultValue={`${visao.despesasRef.ano}-${String(visao.despesasRef.mes).padStart(2, "0")}`}
                className="mt-1 block min-h-12 rounded-lg border border-line bg-surface px-3 focus-visible:outline-2 focus-visible:outline-accent"
              />
            </label>
            <button
              type="submit"
              className="flex min-h-12 items-center gap-1.5 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeBuscar tamanho={20} /> Ver
            </button>
          </form>
        </div>
        {visao.despesas.length > 0 ? (
          visao.despesas.map((despesa) => (
            <article
              key={despesa.id}
              className="rounded-xl border border-line bg-surface p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold">{despesa.descricao}</p>
                  <p className="text-sm text-muted">
                    {formatarData(despesa.dataPagamento)}
                    {despesa.lancadoPorNome
                      ? ` · lançado por ${despesa.lancadoPorNome}`
                      : ""}
                  </p>
                </div>
                <p className="shrink-0 font-bold">
                  −{formatarReais(despesa.valorCentavos)}
                </p>
              </div>
              <details className="mt-2">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-bold text-red-700 focus-visible:outline-2 focus-visible:outline-accent">
                  <IconeExcluir tamanho={20} /> Excluir despesa
                </summary>
                <form
                  action={excluirDespesaAction}
                  className="mt-2 space-y-3 rounded-lg border border-red-200 bg-red-50 p-4"
                >
                  <input type="hidden" name="despesaId" value={despesa.id} />
                  <p className="text-sm text-red-900">
                    Tem certeza? O valor volta para o saldo do grupo.
                  </p>
                  <button
                    type="submit"
                    className="min-h-12 w-full rounded-full bg-red-700 px-5 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    Confirmar exclusão
                  </button>
                </form>
              </details>
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-line bg-surface p-6 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconeDespesas tamanho={36} />
            </span>
            <p className="mt-3 text-muted">
              Nenhuma despesa lançada neste mês.
            </p>
          </div>
        )}
      </section>

      <Link
        href="/admin"
        className="inline-flex min-h-12 items-center gap-2 py-3 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <IconeVoltar tamanho={20} /> Voltar para confirmar pagamentos
      </Link>
    </main>
  );
}
