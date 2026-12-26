/**
 * Regras de negócio do Finanças Tenda 2 — funções puras, sem banco e sem UI.
 * Dinheiro sempre em centavos (inteiro). Testadas em regras.test.ts.
 */

export const VALOR_MENSALIDADE_CENTAVOS = 5000; // R$ 50,00

export type StatusPagamento =
  | "PENDENTE"
  | "AGUARDANDO"
  | "CONFIRMADO"
  | "RECUSADO";

export interface PagamentoLike {
  id: string;
  casalId: string;
  status: StatusPagamento;
  valorCentavos: number;
  motivoRecusa?: string | null;
  comprovanteRef?: string | null;
}

export interface DespesaLike {
  id: string;
  valorCentavos: number;
  descricao: string;
}

export interface CasalLike {
  id: string;
  nome: string;
  ativo: boolean;
  email: string;
}

export interface AnotacaoLancheLike {
  id: string;
  casalId: string;
  texto: string;
}

/** Regra 1: saldo = confirmados − despesas. Só CONFIRMADO entra. */
export function calcularArrecadado(pagamentos: PagamentoLike[]): number {
  return pagamentos
    .filter((p) => p.status === "CONFIRMADO")
    .reduce((soma, p) => soma + p.valorCentavos, 0);
}

export function calcularDespesas(despesas: DespesaLike[]): number {
  return despesas.reduce((soma, d) => soma + d.valorCentavos, 0);
}

export function calcularSaldo(
  pagamentos: PagamentoLike[],
  despesas: DespesaLike[],
): number {
  return calcularArrecadado(pagamentos) - calcularDespesas(despesas);
}

/**
 * Regra 4: confirmar é idempotente. Confirmar de novo devolve o mesmo
 * pagamento confirmado, sem duplicar lançamento nem somar em dobro.
 */
export function confirmarPagamento(
  pagamento: PagamentoLike,
): PagamentoLike {
  if (pagamento.status === "CONFIRMADO") return pagamento;
  return { ...pagamento, status: "CONFIRMADO", motivoRecusa: null };
}

/** Regra 3: recusar exige motivo não vazio. */
export function recusarPagamento(
  pagamento: PagamentoLike,
  motivo: string,
): PagamentoLike {
  const motivoLimpo = motivo.trim();
  if (!motivoLimpo) {
    throw new Error("Motivo da recusa é obrigatório.");
  }
  return { ...pagamento, status: "RECUSADO", motivoRecusa: motivoLimpo };
}

/** Regra 5: despesa precisa ser maior que zero. */
export function validarDespesa(despesa: DespesaLike): DespesaLike {
  if (!Number.isInteger(despesa.valorCentavos) || despesa.valorCentavos <= 0) {
    throw new Error("Despesa precisa ter valor maior que zero, em centavos.");
  }
  if (!despesa.descricao.trim()) {
    throw new Error("Despesa precisa de descrição.");
  }
  return despesa;
}

/** Regra 6: casal só acessa o próprio pagamento/comprovante. */
export function podeAcessarPagamento(
  casalIdSolicitante: string,
  pagamento: PagamentoLike,
  perfil: "ADMIN" | "CASAL" = "CASAL",
): boolean {
  if (perfil === "ADMIN") return true;
  return pagamento.casalId === casalIdSolicitante;
}

export function pagamentoDoCasal(
  casalId: string,
  pagamentos: PagamentoLike[],
): PagamentoLike | null {
  return pagamentos.find((p) => p.casalId === casalId) ?? null;
}

/**
 * Regra 7: participante vê totais do grupo e o próprio status,
 * nunca nome/status de outro casal.
 */
export function visaoDoParticipante(
  casalId: string,
  pagamentos: PagamentoLike[],
  despesas: DespesaLike[],
  casais: CasalLike[],
) {
  const ativos = casais.filter((c) => c.ativo);
  const confirmados = pagamentos.filter(
    (p) => p.status === "CONFIRMADO",
  ).length;
  return {
    meuStatus: pagamentoDoCasal(casalId, pagamentos)?.status ?? "PENDENTE",
    arrecadadoCentavos: calcularArrecadado(pagamentos),
    despesasCentavos: calcularDespesas(despesas),
    saldoCentavos: calcularSaldo(pagamentos, despesas),
    casaisConfirmados: confirmados,
    casaisAtivos: ativos.length,
  };
}

/** Regra 8: e-mail de acesso é único entre casais (normalizado). */
export function emailJaUsado(email: string, casais: CasalLike[]): boolean {
  const normalizado = email.trim().toLowerCase();
  return casais.some((c) => c.email.trim().toLowerCase() === normalizado);
}

/** Regra 9: casal inativo sai da contagem do mês; histórico permanece. */
export function contarCasaisDoMes(casais: CasalLike[]): number {
  return casais.filter((c) => c.ativo).length;
}

/** Regra 10: substituir comprovante só enquanto não confirmado. */
export function podeSubstituirComprovante(pagamento: PagamentoLike): boolean {
  return pagamento.status !== "CONFIRMADO";
}

export function enviarComprovante(
  pagamento: PagamentoLike,
  comprovanteRef: string,
): PagamentoLike {
  if (!podeSubstituirComprovante(pagamento)) {
    throw new Error("Pagamento confirmado não aceita novo comprovante.");
  }
  if (!comprovanteRef.trim()) {
    throw new Error("Comprovante é obrigatório.");
  }
  return {
    ...pagamento,
    status: "AGUARDANDO",
    comprovanteRef,
    // Reenvio após recusa mantém o motivo anterior visível no
    // histórico até a nova decisão do admin (confirmar limpa).
    motivoRecusa: pagamento.motivoRecusa ?? null,
  };
}

/**
 * Regra 11: anotação de lanche não altera saldo, arrecadado nem despesas.
 * A função existe para o teste provar que lanche fica fora do dinheiro.
 */
export function saldoComLanches(
  pagamentos: PagamentoLike[],
  despesas: DespesaLike[],
  lanches: AnotacaoLancheLike[],
): number {
  void lanches; // lanche fica fora do dinheiro, por regra
  return calcularSaldo(pagamentos, despesas);
}

/** Regra 12: erro de login genérico, sem revelar se o e-mail existe. */
export const MENSAGEM_ERRO_LOGIN = "E-mail ou senha incorretos.";

export function mensagemErroLogin(emailExiste: boolean): string {
  void emailExiste; // mesma mensagem exista ou não o e-mail
  return MENSAGEM_ERRO_LOGIN;
}

/** Valor fixo da mensalidade, em centavos. */
export function valorMensalidadeCentavos(): number {
  return VALOR_MENSALIDADE_CENTAVOS;
}

export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
