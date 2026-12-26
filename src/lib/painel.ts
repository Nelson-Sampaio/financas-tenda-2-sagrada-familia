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
