/**
 * Dados do painel no servidor (Bloco 4): Prisma quando há
 * DATABASE_URL; sem banco e fora de produção, demonstração fictícia
 * coerente com as regras. Nunca dados reais na demonstração.
 * Nunca importar em componente cliente.
 */
import { demoDevAtivo } from "./auth-server";
import { estadoDemo, pagamentoDemoDoCasal, pagamentosDemoDoMes } from "./demo-server";
import { montarVisaoPainel, type DadosPainel, type VisaoPainel } from "./painel";
import type { StatusPagamento } from "./regras";

/**
 * Demonstração fictícia espelhando as referências v2:
 * 20 casais ativos, 17 confirmados (R$ 850), babá R$ 200,
 * saldo R$ 650, a receber R$ 150, meta R$ 1.000 (85%).
 * Estado compartilhado com admin/comprovante (demo-server), então
 * confirmar/recusar/lançar despesa reflete aqui na hora.
 */
function dadosDemo(casalId: string | null, agora: Date): DadosPainel {
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  const meuId = casalId ?? "demo-casal-1";
  const estado = estadoDemo();
  const meuPagamento = pagamentoDemoDoCasal(meuId);
  return {
    ano,
    mes,
    meuPagamento: casalId ? meuPagamento : null,
    pagamentos: pagamentosDemoDoMes(ano, mes),
    despesas: estado.despesas.filter((d) => d.ano === ano && d.mes === mes),
    casais: estado.casais,
    historico: estado.pagamentos
      .filter((p) => p.casalId === meuId)
      .map((p) => ({
        ano: p.ano,
        mes: p.mes,
        status: p.status,
        valorCentavos: p.valorCentavos,
        motivoRecusa: p.motivoRecusa,
      })),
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

/* ---------------- Transparência acumulada (v2) ---------------- */

import {
  barrasDoAno,
  serieAcumulada,
  type BarrasAno,
  type MesAcumulado,
  type MesFinanceiro,
} from "./painel";

export interface VisaoTransparencia {
  demonstracao: boolean;
  atual: { ano: number; mes: number };
  serie: MesAcumulado[];
  barrasAno: BarrasAno;
  casaisAtivos: number;
}

function agruparMeses(
  pagamentos: { ano: number; mes: number; status: string; valorCentavos: number }[],
  despesas: { ano: number; mes: number; valorCentavos: number }[],
): MesFinanceiro[] {
  const mapa = new Map<string, MesFinanceiro>();
  const obter = (ano: number, mes: number) => {
    const chave = `${ano}-${mes}`;
    let item = mapa.get(chave);
    if (!item) {
      item = { ano, mes, arrecadadoCentavos: 0, despesasCentavos: 0, casaisConfirmados: 0 };
      mapa.set(chave, item);
    }
    return item;
  };
  for (const p of pagamentos) {
    if (p.status !== "CONFIRMADO") continue; // só confirmado entra
    const item = obter(p.ano, p.mes);
    item.arrecadadoCentavos += p.valorCentavos;
    item.casaisConfirmados += 1;
  }
  for (const d of despesas) {
    obter(d.ano, d.mes).despesasCentavos += d.valorCentavos;
  }
  return [...mapa.values()];
}

export async function carregarTransparencia(): Promise<VisaoTransparencia> {
  const agora = new Date();
  const atual = { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const [pagamentos, despesas, casaisAtivos, mensalidadeAtual] =
      await Promise.all([
        prismaV2().pagamento.findMany({
          where: { status: "CONFIRMADO" },
          include: { mensalidade: true },
        }),
        prismaV2().despesa.findMany(),
        prismaV2().casal.count({ where: { ativo: true } }),
        prismaV2().mensalidade.findUnique({
          where: { ano_mes: atual },
        }),
      ]);
    type Pag = { status: string; valorCentavos: number; mensalidade: { ano: number; mes: number } };
    const serie = serieAcumulada(
      agruparMeses(
        (pagamentos as Pag[]).map((p) => ({
          ano: p.mensalidade.ano,
          mes: p.mensalidade.mes,
          status: p.status,
          valorCentavos: p.valorCentavos,
        })),
        despesas as { ano: number; mes: number; valorCentavos: number }[],
      ),
    );
    return {
      demonstracao: false,
      atual,
      serie,
      barrasAno: barrasDoAno(
        serie,
        atual.ano,
        casaisAtivos as number,
        mensalidadeAtual?.valorCentavos,
      ),
      casaisAtivos: casaisAtivos as number,
    };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const casaisAtivos = estado.casais.filter((c) => c.ativo).length;
    const serie = serieAcumulada(
      agruparMeses(estado.pagamentos, estado.despesas),
    );
    return {
      demonstracao: true,
      atual,
      serie,
      barrasAno: barrasDoAno(serie, atual.ano, casaisAtivos),
      casaisAtivos,
    };
  }
  return {
    demonstracao: false,
    atual,
    serie: [],
    barrasAno: barrasDoAno([], atual.ano, 0),
    casaisAtivos: 0,
  };
}
