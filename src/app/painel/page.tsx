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
import { SinoNotificacoes } from "@/components/sino-notificacoes";
import {
  IconeAvancar,
  IconeCesta,
  IconeConfirmar,
  IconeCuidar,
  IconeSair,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { carregarCestasDoMes } from "@/lib/lanche-server";
import { contarNaoLidas } from "@/lib/notificacoes";
import { carregarNotificacoes } from "@/lib/notificacoes-server";
import { DESCRICAO_STATUS, nomeMes } from "@/lib/painel";
import { carregarVisaoPainel } from "@/lib/painel-server";
import { saudacaoDoCasal } from "@/lib/perfil";
import { carregarPerfilCasal } from "@/lib/perfil-server";
import { formatarReais } from "@/lib/regras";

/** Painel do casal (Bloco 4), referência v2 tela 02. */
export default async function PainelPage() {
  const sessao = await exigirSessao("/painel");
  const [visao, perfil, cestas] = await Promise.all([
    carregarVisaoPainel(sessao.casalId),
    carregarPerfilCasal(sessao.casalId),
    carregarCestasDoMes(sessao),
  ]);
  const { resumo, meuPagamento } = visao;
  const notificacoes = await carregarNotificacoes(sessao, {
    meuStatus: resumo.meuStatus,
    minhaCestaPublicada: cestas.minhaCesta?.status === "PUBLICADA",
  });
  const cestaPublicada = cestas.cestas.find(
    (c) => c.status === "PUBLICADA",
  );

  return (
    <main className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <CabecalhoTela
          titulo={saudacaoDoCasal(perfil, sessao.nome)}
          subtitulo={subtituloMes(visao)}
        />
        <div className="flex shrink-0 items-center gap-2">
          <SinoNotificacoes naoLidas={contarNaoLidas(notificacoes)} />
          <form action={logoutAction}>
          <button
            type="submit"
            className="flex min-h-12 items-center gap-1.5 rounded-lg border border-line bg-surface px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
              <IconeSair tamanho={18} /> Sair
            </button>
          </form>
        </div>
      </div>

      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <SaldoCard visao={visao} />

      <AcoesRapidas />

      {cestaPublicada ? (
        <Link
          href={`/painel/lanche/cesta/${cestaPublicada.id}`}
          className="anim-fade-up flex min-h-12 items-center gap-4 rounded-xl border border-accent/60 bg-amber-50 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface text-accent shadow-sm">
            <IconeCesta tamanho={32} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-primary-dark">
              Cesta de lanche da semana
            </span>
            <span className="block truncate text-sm text-muted">
              {cestaPublicada.ehMinha
                ? "Publicada pelo seu casal"
                : `Por ${cestaPublicada.casalNome}`}{" "}
              · {cestaPublicada.itens.length}{" "}
              {cestaPublicada.itens.length === 1 ? "item" : "itens"} · toque
              para ver
            </span>
          </span>
          <IconeAvancar tamanho={22} className="shrink-0 text-primary" />
        </Link>
      ) : null}

      <Link
        href="/painel/lanche"
        className="flex min-h-12 items-center gap-4 rounded-xl bg-gradient-to-r from-emerald-100 via-teal-50 to-orange-100 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface text-accent shadow-sm">
            <IconeCesta tamanho={32} />
          </span>
        <span className="flex-1">
          <span className="block font-bold text-primary-dark">Lanche da reunião</span>
          <span className="block text-sm text-muted">
            Livre escolha de cada casal, combinado por fora
          </span>
        </span>
        <IconeAvancar tamanho={22} className="shrink-0 text-primary" />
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
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
              <IconeConfirmar tamanho={28} />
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
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <IconeCuidar tamanho={28} />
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
