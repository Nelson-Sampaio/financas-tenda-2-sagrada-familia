import Link from "next/link";
import { logoutAction } from "@/app/actions";
import {
  CabecalhoTela,
  SaldoCard,
  StatusBadge,
  subtituloMes,
} from "@/components/painel-ui";
import { SinoNotificacoes } from "@/components/sino-notificacoes";
import { IconeAvancar, IconeSair } from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { carregarCestasDoMes } from "@/lib/lanche-server";
import { contarNaoLidas } from "@/lib/notificacoes";
import {
  carregarNotificacoes,
  chaveCestaPublicada,
} from "@/lib/notificacoes-server";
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
    minhaCestaChave: chaveCestaPublicada(cestas.minhaCesta),
  });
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

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <SaldoCard visao={visao} />

        <section aria-labelledby="meu-pagamento">
        <div className="flex items-center justify-between gap-4">
          <h2 id="meu-pagamento" className="text-xl font-bold">
            Meu pagamento
          </h2>
          <Link
            href="/painel/historico"
            className="inline-flex min-h-12 items-center gap-1 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Ver histórico
            <IconeAvancar tamanho={18} />
          </Link>
        </div>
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
              ? "Acesso de administrador."
              : "Nenhum pagamento neste mês."}
          </p>
        )}
        </section>
      </div>
    </main>
  );
}
