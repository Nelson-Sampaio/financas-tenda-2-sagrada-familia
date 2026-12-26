import Link from "next/link";
import { logoutAction } from "@/app/actions";
import {
  AcoesRapidas,
  AvisoDemonstracao,
  CabecalhoTela,
  SaldoCard,
  StatusBadge,
  subtituloMes,
} from "@/components/painel-ui";
import { exigirSessao } from "@/lib/auth-server";
import { DESCRICAO_STATUS, nomeMes } from "@/lib/painel";
import { carregarVisaoPainel } from "@/lib/painel-server";
import { formatarReais } from "@/lib/regras";

/** Painel do casal (Bloco 4), referência v2 tela 02. */
export default async function PainelPage() {
  const sessao = await exigirSessao("/painel");
  const visao = await carregarVisaoPainel(sessao.casalId);
  const { resumo, meuPagamento } = visao;
  const primeiroNome = sessao.nome.split(" ")[0];

  return (
    <main className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <CabecalhoTela
          titulo={`Olá, ${primeiroNome.toLowerCase() === "casal" ? "casal" : primeiroNome}`}
          subtitulo={subtituloMes(visao)}
        />
        <form action={logoutAction}>
          <button
            type="submit"
            className="min-h-12 rounded-lg border border-line bg-surface px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            Sair
          </button>
        </form>
      </div>

      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <SaldoCard visao={visao} />

      <AcoesRapidas />

      <Link
        href="/painel/lanche"
        className="flex min-h-12 items-center gap-4 rounded-xl bg-gradient-to-r from-emerald-100 via-teal-50 to-orange-100 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span aria-hidden className="text-4xl leading-none">🧺</span>
        <span className="flex-1">
          <span className="block font-bold text-primary-dark">Lanche da reunião</span>
          <span className="block text-sm text-muted">
            Livre escolha de cada casal, combinado por fora
          </span>
        </span>
        <span aria-hidden className="font-bold text-primary">›</span>
      </Link>

      <section aria-labelledby="meu-pagamento">
        <h2 id="meu-pagamento" className="text-xl font-bold">
          Meu pagamento
        </h2>
        {meuPagamento ? (
          <div className="mt-3 flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
            <span
              aria-hidden
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
            >
              {sessao.nome
                .split(" ")
                .slice(0, 2)
                .map((parte) => parte[0])
                .join("")
                .toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">
                Mensalidade de {nomeMes(visao.mes)}{" "}
                <span className="whitespace-nowrap">
                  {formatarReais(meuPagamento.valorCentavos)}
                </span>
              </p>
              <p className="text-sm text-muted">
                {DESCRICAO_STATUS[meuPagamento.status]}
              </p>
              {meuPagamento.status === "RECUSADO" &&
              meuPagamento.motivoRecusa ? (
                <p className="mt-1 text-sm text-red-800">
                  Motivo: {meuPagamento.motivoRecusa}
                </p>
              ) : null}
            </div>
            <StatusBadge status={meuPagamento.status} />
          </div>
        ) : (
          <p className="mt-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
            {sessao.perfil === "ADMIN"
              ? "Você está como administrador, sem pagamento de casal vinculado. Os totais do grupo estão acima."
              : "Nenhum pagamento lançado para o seu casal neste mês ainda."}
          </p>
        )}
      </section>

      <section aria-labelledby="movimentacoes">
        <h2 id="movimentacoes" className="text-xl font-bold">
          Movimentações do grupo
        </h2>
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
            <span
              aria-hidden
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800"
            >
              ✓
            </span>
            <div className="flex-1">
              <p className="font-bold">
                Arrecadado confirmado{" "}
                <span className="whitespace-nowrap">
                  {formatarReais(resumo.arrecadadoCentavos)}
                </span>
              </p>
              <p className="text-sm text-muted">
                {resumo.casaisConfirmados} de {resumo.casaisAtivos} casais
                confirmados
              </p>
            </div>
          </div>
          {visao.despesas.length > 0 ? (
            visao.despesas.map((despesa) => (
              <div
                key={despesa.id}
                className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4"
              >
                <span
                  aria-hidden
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary"
                >
                  ♡
                </span>
                <div className="flex-1">
                  <p className="font-bold">
                    {despesa.descricao}{" "}
                    <span className="whitespace-nowrap">
                      −{formatarReais(despesa.valorCentavos)}
                    </span>
                  </p>
                  <p className="text-sm text-muted">Despesa do grupo</p>
                </div>
                <span className="shrink-0 rounded-full bg-sky-100 px-3 py-1 text-[11px] font-bold tracking-wide text-sky-800">
                  LANÇADA
                </span>
              </div>
            ))
          ) : (
            <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
              Nenhuma despesa lançada neste mês.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
