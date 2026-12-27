import Link from "next/link";
import { FeedbackAdmin } from "@/components/admin-ui";
import {
  AvisoDemonstracao,
  CabecalhoTela,
} from "@/components/painel-ui";
import {
  IconeAnterior,
  IconeAvancar,
  IconeCesta,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { deslocarMes, mesReferenciaAtual } from "@/lib/demo-server";
import { carregarEscalaMes } from "@/lib/escala-server";
import { nomeMesCapitalizado } from "@/lib/painel";
import {
  preencherRodizioAction,
  salvarEscalaAction,
} from "@/app/admin/actions";

/**
 * Escala do lanche (admin): ordem dos casais responsáveis por cada
 * quarta-feira do mês. Casais não veem esta lista; só recebem a
 * notificação na semana da vez deles.
 */
export default async function AdminLanchePage({
  searchParams,
}: {
  searchParams: Promise<{
    ano?: string;
    mes?: string;
    msg?: string;
    erro?: string;
  }>;
}) {
  await exigirSessao("/admin/lanche");
  const params = await searchParams;
  const atual = mesReferenciaAtual();
  const ano = Number(params.ano) || atual.ano;
  const mes = Math.min(12, Math.max(1, Number(params.mes) || atual.mes));
  const visao = await carregarEscalaMes(ano, mes);
  const anterior = deslocarMes(ano, mes, -1);
  const proximo = deslocarMes(ano, mes, 1);
  const hrefMes = (ref: { ano: number; mes: number }) =>
    `/admin/lanche?ano=${ref.ano}&mes=${ref.mes}`;

  return (
    <main className="space-y-6">
      <CabecalhoTela titulo="Escala do lanche" />
      <FeedbackAdmin msg={params.msg} erro={params.erro} />
      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <div className="flex items-center justify-between gap-2">
        <Link
          href={hrefMes(anterior)}
          aria-label="Mês anterior"
          className="flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-line bg-surface text-primary focus-visible:outline-2 focus-visible:outline-accent"
        >
          <IconeAnterior tamanho={22} />
        </Link>
        <h2 className="text-lg font-bold">
          {nomeMesCapitalizado(mes)} de {ano}
        </h2>
        <Link
          href={hrefMes(proximo)}
          aria-label="Próximo mês"
          className="flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-line bg-surface text-primary focus-visible:outline-2 focus-visible:outline-accent"
        >
          <IconeAvancar tamanho={22} />
        </Link>
      </div>

      <form action={preencherRodizioAction}>
        <input type="hidden" name="ano" value={ano} />
        <input type="hidden" name="mes" value={mes} />
        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeCesta tamanho={22} /> Preencher em rodízio
        </button>
      </form>

      <section aria-label={`Quartas-feiras de ${nomeMesCapitalizado(mes)}`} className="space-y-3">
        {visao.quartas.map(({ data, casal }) => {
          const dia = Number(data.slice(8, 10));
          return (
            <form
              key={data}
              action={salvarEscalaAction}
              className="rounded-xl border border-line bg-surface p-4"
            >
              <input type="hidden" name="data" value={data} />
              <input type="hidden" name="ano" value={ano} />
              <input type="hidden" name="mes" value={mes} />
              <label
                htmlFor={`casal-${data}`}
                className="font-bold text-primary"
              >
                Quarta, {dia} de {nomeMesCapitalizado(mes).toLowerCase()}
              </label>
              <div className="mt-2 flex gap-2">
                <select
                  id={`casal-${data}`}
                  name="casalId"
                  defaultValue={casal?.id ?? ""}
                  className="min-h-12 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-ink focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <option value="">— sem casal —</option>
                  {casal && !casal.ativo ? (
                    <option value={casal.id}>{casal.nome} (inativo)</option>
                  ) : null}
                  {visao.casaisAtivos.map((ativo) => (
                    <option key={ativo.id} value={ativo.id}>
                      {ativo.nome}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="min-h-12 shrink-0 rounded-lg border border-primary px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Salvar
                </button>
              </div>
            </form>
          );
        })}
      </section>
    </main>
  );
}
