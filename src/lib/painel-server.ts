/**
 * Dados do painel no servidor (Bloco 4): Prisma quando há
 * DATABASE_URL; sem banco e fora de produção, demonstração fictícia
 * coerente com as regras. Nunca dados reais na demonstração.
 * Nunca importar em componente cliente.
 */
import { demoDevAtivo } from "./auth-server";
import { estadoDemoComprovante } from "./comprovante-server";
import { montarVisaoPainel, type DadosPainel, type VisaoPainel } from "./painel";
import { VALOR_MENSALIDADE_CENTAVOS, type StatusPagamento } from "./regras";

function mesAnterior(ano: number, mes: number, voltar: number) {
  const indice = ano * 12 + (mes - 1) - voltar;
  return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

/**
 * Demonstração fictícia espelhando as referências v2:
 * 20 casais ativos, 17 confirmados (R$ 850), babá R$ 200,
 * saldo R$ 650, a receber R$ 150, meta R$ 1.000 (85%).
 * O casal demo está AGUARDANDO, como na tela 02.
 */
function dadosDemo(casalId: string | null, agora: Date): DadosPainel {
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  const meuId = casalId ?? "demo-casal-1";

  const casais = Array.from({ length: 20 }, (_, i) => ({
    id: i === 0 ? meuId : `demo-casal-${i + 1}`,
    nome: `Casal Exemplo ${i + 1} (dev)`,
    ativo: true,
    email: `casal${i + 1}@exemplo.local`,
  }));

  // O casal demo reflete o envio feito na tela (Bloco 5); os demais
  // seguem o cenário fixo das referências.
  const meuEstado = estadoDemoComprovante(meuId);
  const pagamentos = casais.map((casal, i) => {
    const status: StatusPagamento =
      casal.id === meuId
        ? meuEstado.status
        : i <= 17
          ? "CONFIRMADO"
          : "PENDENTE";
    return {
      id: `demo-pagamento-${i + 1}`,
      casalId: casal.id,
      status,
      valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
      motivoRecusa: casal.id === meuId ? meuEstado.motivoRecusa : null,
      comprovanteRef:
        casal.id === meuId
          ? meuEstado.comprovanteRef
          : status === "PENDENTE"
            ? null
            : "demo",
    };
  });
  // 17 confirmados: índices 1..17 (o casal demo, índice 0, aguarda).

  return {
    ano,
    mes,
    meuPagamento: pagamentos.find((p) => p.casalId === meuId) ?? null,
    pagamentos,
    despesas: [
      {
        id: "demo-despesa-baba",
        descricao: "Babá — reuniões do mês (exemplo)",
        valorCentavos: 20000,
        dataPagamento: new Date(ano, mes - 1, 10),
      },
    ],
    casais,
    historico: [
      {
        ano,
        mes,
        status: meuEstado.status,
        valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
        motivoRecusa: meuEstado.motivoRecusa,
      },
      {
        ...mesAnterior(ano, mes, 1),
        status: "CONFIRMADO",
        valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
        motivoRecusa: null,
      },
      {
        ...mesAnterior(ano, mes, 2),
        status: "CONFIRMADO",
        valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
        motivoRecusa: null,
      },
      {
        ...mesAnterior(ano, mes, 3),
        status: "RECUSADO",
        valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
        motivoRecusa: "Comprovante ilegível (exemplo)",
      },
    ],
    demonstracao: true,
  };
}

async function dadosDoBanco(
  casalId: string | null,
  agora: Date,
): Promise<DadosPainel> {
  const { prisma } = await import("./prisma");
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;

  const [mensalidade, casais, despesas, historico] = await Promise.all([
    prisma.mensalidade.findUnique({
      where: { ano_mes: { ano, mes } },
      include: { pagamentos: true },
    }),
    prisma.casal.findMany({
      select: { id: true, nome: true, ativo: true, usuario: { select: { email: true } } },
    }),
    prisma.despesa.findMany({
      where: { ano, mes },
      orderBy: { dataPagamento: "desc" },
    }),
    casalId
      ? prisma.pagamento.findMany({
          where: { casalId },
          include: { mensalidade: true },
          orderBy: [
            { mensalidade: { ano: "desc" } },
            { mensalidade: { mes: "desc" } },
          ],
        })
      : Promise.resolve([]),
  ]);

  type PagamentoBanco = {
    id: string;
    casalId: string;
    status: StatusPagamento;
    valorCentavos: number;
    motivoRecusa: string | null;
    comprovanteRef: string | null;
  };
  const pagamentos = ((mensalidade?.pagamentos ?? []) as PagamentoBanco[]).map((p) => ({
    id: p.id,
    casalId: p.casalId,
    status: p.status,
    valorCentavos: p.valorCentavos,
    motivoRecusa: p.motivoRecusa,
    comprovanteRef: p.comprovanteRef,
  }));

  return {
    ano,
    mes,
    meuPagamento: casalId
      ? (pagamentos.find((p: { casalId: string }) => p.casalId === casalId) ?? null)
      : null,
    pagamentos,
    despesas: (despesas as { id: string; descricao: string; valorCentavos: number; dataPagamento: Date }[]).map((d) => ({
      id: d.id,
      descricao: d.descricao,
      valorCentavos: d.valorCentavos,
      dataPagamento: d.dataPagamento,
    })),
    casais: (casais as { id: string; nome: string; ativo: boolean; usuario: { email: string } }[]).map((c) => ({
      id: c.id,
      nome: c.nome,
      ativo: c.ativo,
      email: c.usuario.email,
    })),
    historico: (historico as { mensalidade: { ano: number; mes: number }; status: StatusPagamento; valorCentavos: number; motivoRecusa: string | null }[]).map((p) => ({
      ano: p.mensalidade.ano,
      mes: p.mensalidade.mes,
      status: p.status,
      valorCentavos: p.valorCentavos,
      motivoRecusa: p.motivoRecusa,
    })),
    demonstracao: false,
  };
}

export async function carregarVisaoPainel(
  casalId: string | null,
): Promise<VisaoPainel> {
  const agora = new Date();
  if (process.env.DATABASE_URL) {
    return montarVisaoPainel(casalId, await dadosDoBanco(casalId, agora));
  }
  if (demoDevAtivo()) {
    return montarVisaoPainel(casalId, dadosDemo(casalId, agora));
  }
  // Produção sem banco: mês vazio honesto, sem inventar números.
  return montarVisaoPainel(casalId, {
    ano: agora.getFullYear(),
    mes: agora.getMonth() + 1,
    meuPagamento: null,
    pagamentos: [],
    despesas: [],
    casais: [],
    historico: [],
    demonstracao: false,
  });
}
