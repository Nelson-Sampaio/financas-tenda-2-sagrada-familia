/**
 * Painel do casal e transparência (Bloco 4) — cálculos e formatação
 * puros/testáveis. Privacidade: a visão do participante carrega só
 * totais do grupo e o próprio pagamento, nunca nome/status de outro
 * casal (regra 7, ver regras.ts).
 */
import {
  VALOR_MENSALIDADE_CENTAVOS,
  visaoDoParticipante,
  type CasalLike,
  type DespesaLike,
  type PagamentoLike,
  type StatusPagamento,
} from "./regras";

export interface DespesaPainel extends DespesaLike {
  dataPagamento: Date;
}

export interface PagamentoHistorico {
  ano: number;
  mes: number;
  status: StatusPagamento;
  valorCentavos: number;
  motivoRecusa: string | null;
}

export interface DadosPainel {
  ano: number;
  mes: number;
  /** null quando quem olha é admin sem casal vinculado */
  meuPagamento: PagamentoLike | null;
  pagamentos: PagamentoLike[];
  despesas: DespesaPainel[];
  casais: CasalLike[];
  historico: PagamentoHistorico[];
  /** true quando os dados são a demonstração fictícia de desenvolvimento */
  demonstracao: boolean;
}

export interface ResumoMes {
  meuStatus: StatusPagamento | null;
  arrecadadoCentavos: number;
  despesasCentavos: number;
  saldoCentavos: number;
  casaisConfirmados: number;
  casaisAtivos: number;
  /** casais ativos ainda não confirmados × mensalidade */
  aReceberCentavos: number;
  casaisNaoConfirmados: number;
  /** meta do mês = casais ativos × mensalidade */
  metaCentavos: number;
  /** 0–100, arrecadado sobre a meta */
  progressoMetaPercentual: number;
}

export function resumirMes(
  casalId: string | null,
  pagamentos: PagamentoLike[],
  despesas: DespesaLike[],
  casais: CasalLike[],
  valorMensalidadeCentavos: number = VALOR_MENSALIDADE_CENTAVOS,
): ResumoMes {
  const visao = visaoDoParticipante(casalId ?? "", pagamentos, despesas, casais);
  const casaisNaoConfirmados = Math.max(
    0,
    visao.casaisAtivos - visao.casaisConfirmados,
  );
  const metaCentavos = visao.casaisAtivos * valorMensalidadeCentavos;
  return {
    meuStatus: casalId ? visao.meuStatus : null,
    arrecadadoCentavos: visao.arrecadadoCentavos,
    despesasCentavos: visao.despesasCentavos,
    saldoCentavos: visao.saldoCentavos,
    casaisConfirmados: visao.casaisConfirmados,
    casaisAtivos: visao.casaisAtivos,
    aReceberCentavos: casaisNaoConfirmados * valorMensalidadeCentavos,
    casaisNaoConfirmados,
    metaCentavos,
    progressoMetaPercentual:
      metaCentavos > 0
        ? Math.min(
            100,
            Math.round((visao.arrecadadoCentavos / metaCentavos) * 100),
          )
        : 0,
  };
}

/**
 * Monta tudo que as telas do casal podem mostrar. De propósito NÃO
 * inclui a lista de pagamentos/casais: só totais, despesas do grupo
 * (descrição/valor/data) e o histórico do próprio casal.
 */
export function montarVisaoPainel(casalId: string | null, dados: DadosPainel) {
  return {
    ano: dados.ano,
    mes: dados.mes,
    demonstracao: dados.demonstracao,
    resumo: resumirMes(casalId, dados.pagamentos, dados.despesas, dados.casais),
    meuPagamento: dados.meuPagamento
      ? {
          status: dados.meuPagamento.status,
          valorCentavos: dados.meuPagamento.valorCentavos,
          motivoRecusa: dados.meuPagamento.motivoRecusa ?? null,
        }
      : null,
    despesas: [...dados.despesas]
      .sort((a, b) => b.dataPagamento.getTime() - a.dataPagamento.getTime())
      .map((d) => ({
        id: d.id,
        descricao: d.descricao,
        valorCentavos: d.valorCentavos,
        dataPagamento: d.dataPagamento,
      })),
    historico: [...dados.historico].sort(
      (a, b) => b.ano - a.ano || b.mes - a.mes,
    ),
  };
}

export type VisaoPainel = ReturnType<typeof montarVisaoPainel>;

/* ---------------- Formatação pt-BR ---------------- */

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function nomeMes(mes: number): string {
  return MESES[mes - 1] ?? "";
}

export function nomeMesCapitalizado(mes: number): string {
  const nome = nomeMes(mes);
  return nome ? nome[0].toUpperCase() + nome.slice(1) : nome;
}

export function siglaMes(mes: number): string {
  return nomeMes(mes).slice(0, 3).toUpperCase();
}

export function formatarData(data: Date): string {
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
}

export const ROTULO_STATUS: Record<StatusPagamento, string> = {
  PENDENTE: "Pendente",
  AGUARDANDO: "Aguardando",
  CONFIRMADO: "Pago",
  RECUSADO: "Recusado",
};

export const DESCRICAO_STATUS: Record<StatusPagamento, string> = {
  PENDENTE: "Comprovante ainda não enviado",
  AGUARDANDO: "Comprovante enviado, aguardando confirmação",
  CONFIRMADO: "Pagamento confirmado",
  RECUSADO: "Comprovante recusado, envie novamente",
};

/* ---------------- Transparência acumulada (v2) ---------------- */

export interface MesFinanceiro {
  ano: number;
  mes: number;
  arrecadadoCentavos: number;
  despesasCentavos: number;
  casaisConfirmados: number;
}

export interface MesAcumulado extends MesFinanceiro {
  saldoMesCentavos: number;
  /** soma de todos os meses até este, inclusive */
  acumuladoCentavos: number;
  arrecadadoAcumuladoCentavos: number;
  despesasAcumuladasCentavos: number;
}

export function chaveMes(ano: number, mes: number): number {
  return ano * 12 + (mes - 1);
}

/** Série cronológica com acumulado; só confirmados já vêm somados. */
export function serieAcumulada(meses: MesFinanceiro[]): MesAcumulado[] {
  let arrecadado = 0;
  let despesas = 0;
  return [...meses]
    .sort((a, b) => chaveMes(a.ano, a.mes) - chaveMes(b.ano, b.mes))
    .map((m) => {
      arrecadado += m.arrecadadoCentavos;
      despesas += m.despesasCentavos;
      return {
        ...m,
        saldoMesCentavos: m.arrecadadoCentavos - m.despesasCentavos,
        acumuladoCentavos: arrecadado - despesas,
        arrecadadoAcumuladoCentavos: arrecadado,
        despesasAcumuladasCentavos: despesas,
      };
    });
}

export interface BarrasAno {
  ano: number;
  /** casais ativos × mensalidade × 12 */
  esperadoCentavos: number;
  arrecadadoCentavos: number;
  despesasCentavos: number;
  saldoCentavos: number;
  /** 0–100 sobre o esperado */
  percentualArrecadado: number;
  percentualDespesas: number;
}

export function barrasDoAno(
  meses: MesFinanceiro[],
  ano: number,
  casaisAtivos: number,
  valorMensalidadeCentavos: number = VALOR_MENSALIDADE_CENTAVOS,
): BarrasAno {
  const doAno = meses.filter((m) => m.ano === ano);
  const arrecadado = doAno.reduce((s, m) => s + m.arrecadadoCentavos, 0);
  const despesas = doAno.reduce((s, m) => s + m.despesasCentavos, 0);
  const esperado = casaisAtivos * valorMensalidadeCentavos * 12;
  const percentual = (valor: number) =>
    esperado > 0
      ? Math.min(100, Math.round((valor / esperado) * 100))
      : 0;
  return {
    ano,
    esperadoCentavos: esperado,
    arrecadadoCentavos: arrecadado,
    despesasCentavos: despesas,
    saldoCentavos: arrecadado - despesas,
    percentualArrecadado: percentual(arrecadado),
    percentualDespesas: percentual(despesas),
  };
}

/**
 * Mês fechado selecionado pelas setas: nunca o mês atual nem futuro;
 * sem seleção válida, o fechado mais recente (null se não houver).
 */
export function selecionarMesFechado(
  serie: MesAcumulado[],
  atual: { ano: number; mes: number },
  pedido?: { ano: number; mes: number } | null,
): MesAcumulado | null {
  const fechados = serie.filter(
    (m) => chaveMes(m.ano, m.mes) < chaveMes(atual.ano, atual.mes),
  );
  if (fechados.length === 0) return null;
  if (pedido) {
    const achado = fechados.find(
      (m) => m.ano === pedido.ano && m.mes === pedido.mes,
    );
    if (achado) return achado;
  }
  return fechados[fechados.length - 1];
}

export function vizinhosMesFechado(
  serie: MesAcumulado[],
  atual: { ano: number; mes: number },
  selecionado: MesAcumulado | null,
): { anterior: MesAcumulado | null; proximo: MesAcumulado | null } {
  if (!selecionado) return { anterior: null, proximo: null };
  const fechados = serie.filter(
    (m) => chaveMes(m.ano, m.mes) < chaveMes(atual.ano, atual.mes),
  );
  const indice = fechados.findIndex(
    (m) => m.ano === selecionado.ano && m.mes === selecionado.mes,
  );
  return {
    anterior: indice > 0 ? fechados[indice - 1] : null,
    proximo:
      indice >= 0 && indice < fechados.length - 1
        ? fechados[indice + 1]
        : null,
  };
}
