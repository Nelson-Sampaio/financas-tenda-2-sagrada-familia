/**
 * Estado da demonstração de desenvolvimento (sem banco, fora de
 * produção): fonte única em memória para painel do casal, envio de
 * comprovante e área do admin refletirem as mesmas mudanças.
 * 100% fictício; reiniciar o servidor volta ao estado inicial.
 * Nunca importar em componente cliente.
 */
import {
  VALOR_MENSALIDADE_CENTAVOS,
  type StatusPagamento,
} from "./regras";

export interface CasalDemo {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
  /** só para casais cadastrados na demo; nunca exibido */
  senhaHash?: string;
}

export interface PagamentoDemo {
  id: string;
  casalId: string;
  status: StatusPagamento;
  valorCentavos: number;
  motivoRecusa: string | null;
  comprovanteRef: string | null;
  enviadoEm: Date | null;
  confirmadoEm: Date | null;
  confirmadoPorNome: string | null;
}

export interface DespesaDemo {
  id: string;
  ano: number;
  mes: number;
  descricao: string;
  valorCentavos: number;
  dataPagamento: Date;
  lancadoPorNome: string;
}

export interface AnotacaoLancheDemo {
  id: string;
  casalId: string;
  ano: number;
  mes: number;
  texto: string;
}

export interface EstadoDemo {
  casais: CasalDemo[];
  pagamentos: PagamentoDemo[];
  despesas: DespesaDemo[];
  lanches: AnotacaoLancheDemo[];
  proximoId: number;
}

const globalDemo = globalThis as unknown as {
  estadoDemoTenda2: EstadoDemo | undefined;
};

function estadoInicial(): EstadoDemo {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  const nomes = [
    "Maria e Carlos (exemplo)",
    "Ana e Pedro (exemplo)",
    "João e Lúcia (exemplo)",
    "Rita e Samuel (exemplo)",
  ];
  const casais: CasalDemo[] = Array.from({ length: 20 }, (_, i) => ({
    id: `demo-casal-${i + 1}`,
    nome: nomes[i] ?? `Casal Exemplo ${i + 1} (dev)`,
    email: i === 0 ? "casal@exemplo.local" : `casal${i + 1}@exemplo.local`,
    ativo: true,
  }));
  // 17 confirmados, 2 aguardando (o casal demo e outro exemplo),
  // 1 pendente: arrecadado R$ 850, saldo R$ 650 após babá de R$ 200.
  const pagamentos: PagamentoDemo[] = casais.map((casal, i) => {
    const status: StatusPagamento =
      i <= 1 ? "AGUARDANDO" : i <= 18 ? "CONFIRMADO" : "PENDENTE";
    return {
      id: `demo-pagamento-${i + 1}`,
      casalId: casal.id,
      status,
      valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
      motivoRecusa: null,
      comprovanteRef: null,
      enviadoEm: status === "AGUARDANDO" ? agora : null,
      confirmadoEm: status === "CONFIRMADO" ? agora : null,
      confirmadoPorNome: status === "CONFIRMADO" ? "Admin Exemplo (dev)" : null,
    };
  });
  return {
    casais,
    pagamentos,
    despesas: [
      {
        id: "demo-despesa-baba",
        ano,
        mes,
        descricao: "Babá — reuniões do mês (exemplo)",
        valorCentavos: 20000,
        dataPagamento: new Date(ano, mes - 1, 10),
        lancadoPorNome: "Admin Exemplo (dev)",
      },
    ],
    // Lanche fictício de exemplo: livre, por fora, fora do saldo.
    lanches: [
      { id: "demo-lanche-1", casalId: "demo-casal-2", ano, mes, texto: "Bolo de cenoura (exemplo)" },
      { id: "demo-lanche-2", casalId: "demo-casal-3", ano, mes, texto: "Suco de laranja (exemplo)" },
      { id: "demo-lanche-3", casalId: "demo-casal-4", ano, mes, texto: "Frutas picadas (exemplo)" },
    ],
    proximoId: 100,
  };
}

export function estadoDemo(): EstadoDemo {
  globalDemo.estadoDemoTenda2 ??= estadoInicial();
  return globalDemo.estadoDemoTenda2;
}

export function pagamentoDemoDoCasal(casalId: string): PagamentoDemo {
  const estado = estadoDemo();
  let pagamento = estado.pagamentos.find((p) => p.casalId === casalId);
  if (!pagamento) {
    pagamento = {
      id: `demo-pagamento-${estado.proximoId++}`,
      casalId,
      status: "PENDENTE",
      valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
      motivoRecusa: null,
      comprovanteRef: null,
      enviadoEm: null,
      confirmadoEm: null,
      confirmadoPorNome: null,
    };
    estado.pagamentos.push(pagamento);
  }
  return pagamento;
}
