import {
  AvisoDemonstracao,
  CabecalhoTela,
  SaldoCard,
} from "@/components/painel-ui";
import { exigirSessao } from "@/lib/auth-server";
import { formatarData, nomeMes } from "@/lib/painel";
import { carregarVisaoPainel } from "@/lib/painel-server";
import { formatarReais } from "@/lib/regras";

/** Transparência do mês (Bloco 4), referência v2 tela 05. */
export default async function TransparenciaPage() {
  const sessao = await exigirSessao("/painel/transparencia");
  const visao = await carregarVisaoPainel(sessao.casalId);
  const { resumo } = visao;

  const cartoes = [
    {
      rotulo: "Arrecadado",
      valor: formatarReais(resumo.arrecadadoCentavos),
      detalhe: `${resumo.casaisConfirmados} confirmados`,
    },
    {
      rotulo: "Despesas",
      valor: formatarReais(resumo.despesasCentavos),
      detalhe:
        visao.despesas.length > 0
          ? visao.despesas.map((d) => d.descricao.split("—")[0].trim()).join(", ")
          : "nenhuma neste mês",
    },
    {
      rotulo: "Casais",
      valor: `${resumo.casaisConfirmados}/${resumo.casaisAtivos}`,
      detalhe: "pagaram",
    },
    {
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

      <SaldoCard visao={visao} />

      <section aria-label="Totais do mês" className="grid grid-cols-2 gap-3">
        {cartoes.map((cartao) => (
          <div
            key={cartao.rotulo}
            className="rounded-xl border border-line bg-surface p-4"
          >
            <p className="text-xs font-bold uppercase tracking-wide text-muted">
              {cartao.rotulo}
            </p>
            <p className="mt-1 text-2xl font-bold">{cartao.valor}</p>
            <p className="mt-1 text-sm text-muted">{cartao.detalhe}</p>
          </div>
        ))}
      </section>

      <section aria-label="Progresso da meta do mês">
        <div
          role="progressbar"
          aria-valuenow={resumo.progressoMetaPercentual}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${resumo.progressoMetaPercentual}% da meta do mês`}
          className="h-4 overflow-hidden rounded-full bg-line"
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${resumo.progressoMetaPercentual}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-muted">
          {resumo.progressoMetaPercentual}% da meta do mês (
          {formatarReais(resumo.metaCentavos)})
        </p>
      </section>

      <section aria-labelledby="despesas-do-grupo">
        <h2 id="despesas-do-grupo" className="text-xl font-bold">
          Despesas do grupo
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
