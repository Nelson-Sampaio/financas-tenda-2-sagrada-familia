import Link from "next/link";
import {
  excluirDespesaAction,
  lancarDespesaAction,
} from "@/app/admin/actions";
import { FeedbackAdmin, ResumoAdmin } from "@/components/admin-ui";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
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
  searchParams: Promise<{ msg?: string; erro?: string }>;
}) {
  await exigirSessao("/admin/despesas");
  const visao = await carregarVisaoAdmin();
  const { msg, erro } = await searchParams;
  const hoje = new Date();
  const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Despesa da babá"
        subtitulo="Lançar saída do mês"
      />
      <FeedbackAdmin msg={msg} erro={erro} />
      {visao.demonstracao ? <AvisoDemonstracao /> : null}
      <ResumoAdmin visao={visao} />

      <form action={lancarDespesaAction} className="space-y-5">
        <div>
          <p className="font-bold">Mês de referência</p>
          <p className="mt-2 flex min-h-12 items-center rounded-lg border border-line bg-surface px-4">
            {nomeMesCapitalizado(visao.mes)} de {visao.ano}
          </p>
        </div>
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
          className="min-h-12 w-full rounded-xl bg-primary px-5 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Lançar despesa
        </button>
      </form>

      <section aria-labelledby="despesas-mes" className="space-y-3">
        <h2 id="despesas-mes" className="text-xl font-bold">
          Despesas de {nomeMesCapitalizado(visao.mes).toLowerCase()}
        </h2>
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
                <summary className="flex min-h-12 cursor-pointer list-none items-center font-bold text-red-700 focus-visible:outline-2 focus-visible:outline-accent">
                  Excluir despesa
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
          <p className="rounded-xl border border-line bg-surface p-4 text-muted">
            Nenhuma despesa lançada neste mês.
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
