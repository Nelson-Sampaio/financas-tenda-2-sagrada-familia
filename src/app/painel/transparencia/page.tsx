import Link from "next/link";
import {
  AvisoDemonstracao,
  CabecalhoTela,
  SaldoCard,
} from "@/components/painel-ui";
import {
  IconeAnterior,
  IconeArrecadado,
  IconeCalendario,
  IconeCasais,
  IconeCuidar,
  IconeDespesas,
  IconeProximo,
  IconeSaldo,
  IconeTendencia,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import {
  formatarData,
  nomeMes,
  nomeMesCapitalizado,
  selecionarMesFechado,
  vizinhosMesFechado,
} from "@/lib/painel";
import {
  carregarTransparencia,
  carregarVisaoPainel,
} from "@/lib/painel-server";
import { formatarReais } from "@/lib/regras";

function Barra({
  rotulo,
  valorCentavos,
  percentual,
  cor,
}: {
  rotulo: string;
  valorCentavos: number;
  percentual: number;
  cor: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-bold">{rotulo}</span>
        <span>
          {formatarReais(valorCentavos)} · {percentual}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percentual}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${rotulo}: ${percentual}% do esperado no ano`}
        className="mt-1 h-4 overflow-hidden rounded-full bg-line"
      >
        <div
          className={`h-full rounded-full ${cor}`}
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Transparência (v2): card acumulado navegável entre meses fechados,
 * card do mês atual e barras do ano (esperado × despesas).
 */
export default async function TransparenciaPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string }>;
}) {
  const sessao = await exigirSessao("/painel/transparencia");
  const [visao, transparencia, params] = await Promise.all([
    carregarVisaoPainel(sessao.casalId),
    carregarTransparencia(),
    searchParams,
  ]);
  const { resumo } = visao;
  const pedido =
    params.ano && params.mes
      ? { ano: Number(params.ano), mes: Number(params.mes) }
      : null;
  const selecionado = selecionarMesFechado(
    transparencia.serie,
    transparencia.atual,
    pedido,
  );
  const { anterior, proximo } = vizinhosMesFechado(
    transparencia.serie,
    transparencia.atual,
    selecionado,
  );
  const barras = transparencia.barrasAno;
  const linkMes = (m: { ano: number; mes: number }) =>
    `/painel/transparencia?ano=${m.ano}&mes=${m.mes}`;

  const cartoes = [
    {
      Icone: IconeArrecadado,
      rotulo: "Arrecadado",
      valor: formatarReais(resumo.arrecadadoCentavos),
      detalhe: `${resumo.casaisConfirmados} confirmados`,
    },
    {
      Icone: IconeDespesas,
      rotulo: "Despesas",
      valor: formatarReais(resumo.despesasCentavos),
      detalhe:
        visao.despesas.length > 0
          ? visao.despesas.map((d) => d.descricao.split("—")[0].trim()).join(", ")
          : "nenhuma neste mês",
    },
    {
      Icone: IconeCasais,
      rotulo: "Casais",
      valor: `${resumo.casaisConfirmados}/${resumo.casaisAtivos}`,
      detalhe: "pagaram",
    },
    {
      Icone: IconeSaldo,
      rotulo: "A receber",
      valor: formatarReais(resumo.aReceberCentavos),
      detalhe: `${resumo.casaisNaoConfirmados} não confirmados`,
    },
  ];

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Transparência"
        subtitulo={`Totais do grupo · ${nomeMes(visao.mes)} de ${visao.ano}`}
      />

      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <section
        aria-label="Acumulado dos meses fechados"
        className="overflow-hidden rounded-xl bg-primary text-white shadow-lg shadow-primary/20"
      >
        <div className="flex items-center justify-between bg-primary-dark px-3 py-2 text-sm">
          {anterior ? (
            <Link
              href={linkMes(anterior)}
              aria-label={`Mês anterior: ${nomeMes(anterior.mes)} de ${anterior.ano}`}
              className="flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeAnterior tamanho={26} />
            </Link>
          ) : (
            <span aria-hidden className="flex h-12 w-12 items-center justify-center opacity-30">
              <IconeAnterior tamanho={26} />
            </span>
          )}
          <span className="font-bold">
            {selecionado
              ? `Acumulado até ${nomeMesCapitalizado(selecionado.mes)} de ${selecionado.ano}`
              : "Acumulado dos meses fechados"}
          </span>
          {proximo ? (
            <Link
              href={linkMes(proximo)}
              aria-label={`Próximo mês fechado: ${nomeMes(proximo.mes)} de ${proximo.ano}`}
              className="flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeProximo tamanho={26} />
            </Link>
          ) : (
            <span aria-hidden className="flex h-12 w-12 items-center justify-center opacity-30">
              <IconeProximo tamanho={26} />
            </span>
          )}
        </div>
        <div className="px-5 py-5">
          {selecionado ? (
            <>
              <p className="text-sm text-white/80">
                Saldo acumulado de todos os meses até aqui
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight">
                {formatarReais(selecionado.acumuladoCentavos)}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-white/70">Arrecadado no mês</p>
                  <p className="font-bold">
                    {formatarReais(selecionado.arrecadadoCentavos)}
                  </p>
                </div>
                <div>
                  <p className="text-white/70">Gastos no mês</p>
                  <p className="font-bold">
                    −{formatarReais(selecionado.despesasCentavos)}
                  </p>
                </div>
                <div>
                  <p className="text-white/70">Casais pagos</p>
                  <p className="font-bold">
                    {selecionado.casaisConfirmados}/
                    {transparencia.casaisAtivos}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-white/90">
              Ainda não há mês fechado. Quando o primeiro mês fechar, o
              acumulado aparece aqui e dá para navegar com as setas.
            </p>
          )}
        </div>
      </section>

      <section aria-label="Mês atual">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
          <IconeCalendario tamanho={24} className="text-primary" />
          Mês atual · {nomeMesCapitalizado(visao.mes)} de {visao.ano}
        </h2>
        <SaldoCard visao={visao} />
      </section>

      <section aria-label="Totais do mês" className="grid grid-cols-2 gap-3">
        {cartoes.map((cartao) => (
          <div
            key={cartao.rotulo}
            className="rounded-xl border border-line bg-surface p-4"
          >
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
              <cartao.Icone tamanho={18} className="text-primary" />
              {cartao.rotulo}
            </p>
            <p className="mt-1 text-2xl font-bold">{cartao.valor}</p>
            <p className="mt-1 text-sm text-muted">{cartao.detalhe}</p>
          </div>
        ))}
      </section>

      <section
        aria-label={`Acúmulo do ano de ${barras.ano}`}
        className="space-y-4 rounded-xl border border-line bg-surface p-5"
      >
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <IconeTendencia tamanho={24} className="text-primary" /> Acúmulo
          de {barras.ano}
        </h2>
        <Barra
          rotulo="Arrecadação esperada no ano"
          valorCentavos={barras.esperadoCentavos}
          percentual={100}
          cor="bg-line"
        />
        <Barra
          rotulo="Arrecadado até agora"
          valorCentavos={barras.arrecadadoCentavos}
          percentual={barras.percentualArrecadado}
          cor="bg-primary"
        />
        <Barra
          rotulo="Despesas geradas no ano"
          valorCentavos={barras.despesasCentavos}
          percentual={barras.percentualDespesas}
          cor="bg-accent"
        />
        <p className="text-sm text-muted">
          Saldo do ano: {formatarReais(barras.saldoCentavos)}. Esperado =
          casais ativos × contribuição × 12 meses.
        </p>
      </section>

      <section aria-labelledby="despesas-do-grupo">
        <h2
          id="despesas-do-grupo"
          className="flex items-center gap-2 text-xl font-bold"
        >
          <IconeCuidar tamanho={24} className="text-primary" />
          Despesas do grupo neste mês
        </h2>
        {visao.despesas.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {visao.despesas.map((despesa) => (
              <li
                key={despesa.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4"
              >
                <div>
                  <p className="font-bold">{despesa.descricao}</p>
                  <p className="text-sm text-muted">
                    {formatarData(despesa.dataPagamento)}
                  </p>
                </div>
                <p className="whitespace-nowrap font-bold">
                  −{formatarReais(despesa.valorCentavos)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
            Nenhuma despesa lançada neste mês.
          </p>
        )}
      </section>

      <p className="text-sm text-muted">
        Você vê os totais e o seu status. Status e comprovantes de outros
        casais não são exibidos.
      </p>
    </main>
  );
}
