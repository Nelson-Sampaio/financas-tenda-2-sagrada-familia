/**
 * Estado da demonstração de desenvolvimento (sem banco, fora de
 * produção): fonte única em memória para painel do casal, envio de
 * comprovante e área do admin refletirem as mesmas mudanças.
 * 100% fictício; reiniciar o servidor volta ao estado inicial.
 * Nunca importar em componente cliente.
 */
import type { ContaRecebedora } from "./conta-recebedora";
import { isoDeDataLocal, quartasDoMes } from "./escala-lanche";
import {
  VALOR_MENSALIDADE_CENTAVOS,
  type StatusPagamento,
} from "./regras";

export interface CasalDemo {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
  senhaHash?: string;
  nomeUsuario?: string | null;
  nomeConjuge?: string | null;
  fotoUsuarioRef?: string | null;
  fotoConjugeRef?: string | null;
}

export interface PagamentoDemo {
  id: string;
  casalId: string;
  ano: number;
  mes: number;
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

export interface ItemCestaDemo {
  id: string;
  categoria: string;
  texto: string;
}

export interface CestaDemo {
  id: string;
  casalId: string;
  ano: number;
  mes: number;
  status: "RASCUNHO" | "PUBLICADA";
  publicadaEm: Date | null;
  itens: ItemCestaDemo[];
}

export interface MensagemAlergiaDemo {
  id: string;
  cestaId: string;
  casalRemetenteId: string;
  texto: string;
  criadoEm: Date;
}

export interface NotificacaoDemo {
  id: string;
  tipo: string;
  titulo: string;
  texto: string;
  href: string | null;
  casalId: string | null;
  perfilDestino: "ADMIN" | "CASAL" | null;
  criadoEm: Date;
  lidaPor: string[];
}

export interface EscalaDemo {
  id: string;
  /** quarta-feira da reunião, ISO AAAA-MM-DD */
  data: string;
  casalId: string;
}

export interface EstadoDemo {
  casais: CasalDemo[];
  pagamentos: PagamentoDemo[];
  despesas: DespesaDemo[];
  lanches: AnotacaoLancheDemo[];
  cestas: CestaDemo[];
  alergias: MensagemAlergiaDemo[];
  notificacoes: NotificacaoDemo[];
  /** chaves de lembretes derivados já lidos, por usuário */
  leiturasDerivadas: Record<string, string[]>;
  escala: EscalaDemo[];
  contaRecebedora: ContaRecebedora | null;
  senhasDemo: Record<string, string>;
  proximoId: number;
}

const globalDemo = globalThis as unknown as {
  estadoDemoTenda2: EstadoDemo | undefined;
};

export function mesReferenciaAtual(agora = new Date()) {
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
}

export function deslocarMes(ano: number, mes: number, deslocamento: number) {
  const indice = ano * 12 + (mes - 1) + deslocamento;
  return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

function estadoInicial(): EstadoDemo {
  const agora = new Date();
  const { ano, mes } = mesReferenciaAtual(agora);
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
    nomeUsuario: i === 0 ? "Maria" : i === 1 ? "Ana" : null,
    nomeConjuge: i === 0 ? "Carlos" : i === 1 ? "Pedro" : null,
  }));
  const pagamentos: PagamentoDemo[] = casais.map((casal, i) => {
    const status: StatusPagamento =
      i <= 1 ? "AGUARDANDO" : i <= 18 ? "CONFIRMADO" : "PENDENTE";
    return {
      id: `demo-pagamento-${i + 1}`,
      casalId: casal.id,
      ano,
      mes,
      status,
      valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
      motivoRecusa: null,
      comprovanteRef: null,
      enviadoEm: status === "AGUARDANDO" ? agora : null,
      confirmadoEm: status === "CONFIRMADO" ? agora : null,
      confirmadoPorNome: status === "CONFIRMADO" ? "Admin Exemplo (dev)" : null,
    };
  });
  const confirmadosPorMesFechado = [18, 19, 17];
  const despesas: DespesaDemo[] = [
    {
      id: "demo-despesa-baba",
      ano,
      mes,
      descricao: "Babá — reuniões do mês (exemplo)",
      valorCentavos: 20000,
      dataPagamento: new Date(ano, mes - 1, 10),
      lancadoPorNome: "Admin Exemplo (dev)",
    },
  ];
  confirmadosPorMesFechado.forEach((confirmados, indice) => {
    const ref = deslocarMes(ano, mes, -(indice + 1));
    casais.forEach((casal, i) => {
      const confirmado = i < confirmados;
      const recusadoDemo = casal.id === "demo-casal-1" && indice === 2;
      pagamentos.push({
        id: `demo-pagamento-${ref.ano}-${ref.mes}-${i + 1}`,
        casalId: casal.id,
        ano: ref.ano,
        mes: ref.mes,
        status: recusadoDemo
          ? "RECUSADO"
          : confirmado
            ? "CONFIRMADO"
            : "PENDENTE",
        valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
        motivoRecusa: recusadoDemo ? "Comprovante ilegível (exemplo)" : null,
        comprovanteRef: null,
        enviadoEm: null,
        confirmadoEm: confirmado && !recusadoDemo ? agora : null,
        confirmadoPorNome:
          confirmado && !recusadoDemo ? "Admin Exemplo (dev)" : null,
      });
    });
    despesas.push({
      id: `demo-despesa-baba-${ref.ano}-${ref.mes}`,
      ano: ref.ano,
      mes: ref.mes,
      descricao: "Babá — reuniões do mês (exemplo)",
      valorCentavos: 20000,
      dataPagamento: new Date(ref.ano, ref.mes - 1, 10),
      lancadoPorNome: "Admin Exemplo (dev)",
    });
  });
  // Escala do lanche demo: quartas deste mês e do próximo em
  // rodízio pelos casais fictícios; o casal demo (Maria e Carlos)
  // fica com a próxima quarta para a notificação seg/ter/qua
  // aparecer ao testar. 100% fictício.
  const proximoMes = deslocarMes(ano, mes, 1);
  const quartasDemo = [
    ...quartasDoMes(ano, mes),
    ...quartasDoMes(proximoMes.ano, proximoMes.mes),
  ];
  const hojeIso = isoDeDataLocal(agora);
  const proximaQuarta =
    quartasDemo.find((data) => data >= hojeIso) ?? quartasDemo[0];
  let indiceRodizio = 1; // começa em demo-casal-2
  const escala: EscalaDemo[] = quartasDemo.map((data, i) => {
    let casalId: string;
    if (data === proximaQuarta) {
      casalId = "demo-casal-1";
    } else {
      casalId = casais[indiceRodizio % casais.length].id;
      if (casalId === "demo-casal-1") {
        indiceRodizio += 1;
        casalId = casais[indiceRodizio % casais.length].id;
      }
      indiceRodizio += 1;
    }
    return { id: `demo-escala-${i + 1}`, data, casalId };
  });
  return {
    casais,
    escala,
    contaRecebedora: {
      chavePix: "tenda2@exemplo.local",
      tipoChave: "EMAIL",
      nomeRecebedor: "Grupo Tenda 2 (exemplo)",
      banco: "Banco Exemplo",
      agencia: null,
      conta: null,
    },
    pagamentos,
    despesas,
    lanches: [
      { id: "demo-lanche-1", casalId: "demo-casal-2", ano, mes, texto: "Bolo de cenoura (exemplo)" },
      { id: "demo-lanche-2", casalId: "demo-casal-3", ano, mes, texto: "Suco de laranja (exemplo)" },
      { id: "demo-lanche-3", casalId: "demo-casal-4", ano, mes, texto: "Frutas picadas (exemplo)" },
    ],
    cestas: [
      {
        id: "demo-cesta-1",
        casalId: "demo-casal-2",
        ano,
        mes,
        status: "PUBLICADA",
        publicadaEm: agora,
        itens: [
          { id: "demo-item-1", categoria: "Salgados", texto: "Cachorro-quente (exemplo)" },
          { id: "demo-item-2", categoria: "Doces", texto: "Bolo de cenoura (exemplo)" },
          { id: "demo-item-3", categoria: "Bebidas", texto: "Suco de laranja (exemplo)" },
        ],
      },
    ],
    alergias: [],
    notificacoes: [
      {
        id: "demo-notificacao-1",
        tipo: "CESTA_PUBLICADA",
        titulo: "Cesta de lanche publicada",
        texto: "Ana e Pedro (exemplo) publicaram a cesta de lanche.",
        href: "/painel/lanche",
        casalId: "demo-casal-1",
        perfilDestino: null,
        criadoEm: agora,
        lidaPor: [],
      },
    ],
    leiturasDerivadas: {},
    senhasDemo: {},
    proximoId: 100,
  };
}

export function estadoDemo(): EstadoDemo {
  globalDemo.estadoDemoTenda2 ??= estadoInicial();
  return globalDemo.estadoDemoTenda2;
}

export function pagamentoDemoDoCasalNoMes(
  casalId: string,
  ano: number,
  mes: number,
): PagamentoDemo {
  const estado = estadoDemo();
  let pagamento = estado.pagamentos.find(
    (p) => p.casalId === casalId && p.ano === ano && p.mes === mes,
  );
  if (!pagamento) {
    pagamento = {
      id: `demo-pagamento-${estado.proximoId++}`,
      casalId,
      ano,
      mes,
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

export function pagamentoDemoDoCasal(casalId: string): PagamentoDemo {
  const { ano, mes } = mesReferenciaAtual();
  return pagamentoDemoDoCasalNoMes(casalId, ano, mes);
}

export function pagamentosDemoDoMes(ano: number, mes: number) {
  return estadoDemo().pagamentos.filter((p) => p.ano === ano && p.mes === mes);
}
