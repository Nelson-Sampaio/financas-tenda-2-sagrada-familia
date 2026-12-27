/**
 * Escala do lanche no servidor: Prisma quando há DATABASE_URL;
 * sem banco e fora de produção, demonstração fictícia em memória.
 * Só o admin define a lista; casal só recebe a notificação da vez.
 * Casal inativo mantém datas passadas (histórico) e não pode ser
 * atribuído de novo. Nunca importar em componente cliente.
 */
import { demoDevAtivo } from "./auth-server";
import { estadoDemo } from "./demo-server";
import {
  ehQuartaFeira,
  preencherRodizio,
  quartasDoMes,
  type AtribuicaoEscala,
} from "./escala-lanche";

export interface CasalEscala {
  id: string;
  nome: string;
  ativo: boolean;
}

export interface VisaoEscalaMes {
  ano: number;
  mes: number;
  demonstracao: boolean;
  /** quartas do mês em ordem, com o casal responsável (ou null) */
  quartas: { data: string; casal: CasalEscala | null }[];
  /** casais ativos para o seletor, ordem de cadastro */
  casaisAtivos: CasalEscala[];
}

export type ResultadoEscala =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

const SEM_BANCO: ResultadoEscala = {
  ok: false,
  erro: "A escala ainda não está disponível. Configure o banco de dados.",
};

function dataParaBanco(dataIso: string): Date {
  return new Date(`${dataIso}T12:00:00.000Z`);
}

async function todasAtribuicoes(): Promise<AtribuicaoEscala[]> {
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registros = await prismaV2().escalaLanche.findMany({
      orderBy: { data: "asc" },
      select: { data: true, casalId: true },
    });
    return (registros as { data: Date; casalId: string }[]).map((r) => ({
      data: r.data.toISOString().slice(0, 10),
      casalId: r.casalId,
    }));
  }
  if (demoDevAtivo()) {
    return estadoDemo().escala.map((e) => ({ data: e.data, casalId: e.casalId }));
  }
  return [];
}

async function todosCasais(): Promise<CasalEscala[]> {
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registros = await prismaV2().casal.findMany({
      orderBy: { criadoEm: "asc" },
      select: { id: true, nome: true, ativo: true },
    });
    return registros as CasalEscala[];
  }
  if (demoDevAtivo()) {
    return estadoDemo().casais.map((c) => ({
      id: c.id,
      nome: c.nome,
      ativo: c.ativo,
    }));
  }
  return [];
}

export async function carregarEscalaMes(
  ano: number,
  mes: number,
): Promise<VisaoEscalaMes> {
  const [atribuicoes, casais] = await Promise.all([
    todasAtribuicoes(),
    todosCasais(),
  ]);
  const porData = new Map(atribuicoes.map((a) => [a.data, a.casalId]));
  const porId = new Map(casais.map((c) => [c.id, c]));
  return {
    ano,
    mes,
    demonstracao: !process.env.DATABASE_URL && demoDevAtivo(),
    quartas: quartasDoMes(ano, mes).map((data) => ({
      data,
      casal: porId.get(porData.get(data) ?? "") ?? null,
    })),
    casaisAtivos: casais.filter((c) => c.ativo),
  };
}

/** Atribuições para a notificação do casal (só a semana dele importa). */
export async function carregarEscalaParaNotificacao(): Promise<
  AtribuicaoEscala[]
> {
  return todasAtribuicoes();
}

/** Define (ou limpa, com casalId null) o responsável de uma quarta. */
export async function definirResponsavelEscala(
  dataIso: string,
  casalId: string | null,
): Promise<ResultadoEscala> {
  if (!ehQuartaFeira(dataIso)) {
    return { ok: false, erro: "A reunião é na quarta-feira. Data inválida." };
  }
  if (casalId) {
    const casais = await todosCasais();
    const casal = casais.find((c) => c.id === casalId);
    if (!casal) return { ok: false, erro: "Casal não encontrado." };
    const existente = (await todasAtribuicoes()).find(
      (a) => a.data === dataIso,
    );
    if (!casal.ativo && existente?.casalId !== casalId) {
      return {
        ok: false,
        erro: "Casal inativo não entra na escala. Reative ou escolha outro.",
      };
    }
  }
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    if (casalId) {
      await prismaV2().escalaLanche.upsert({
        where: { data: dataParaBanco(dataIso) },
        update: { casalId },
        create: { data: dataParaBanco(dataIso), casalId },
      });
    } else {
      await prismaV2().escalaLanche.deleteMany({
        where: { data: dataParaBanco(dataIso) },
      });
    }
    return { ok: true, mensagem: "Escala atualizada." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    estado.escala = estado.escala.filter((e) => e.data !== dataIso);
    if (casalId) {
      estado.escala.push({
        id: `demo-escala-${estado.proximoId++}`,
        data: dataIso,
        casalId,
      });
    }
    return { ok: true, mensagem: "Escala atualizada." };
  }
  return SEM_BANCO;
}

/** Preenche as quartas vazias do mês em rodízio (ajustável depois). */
export async function preencherRodizioMes(
  ano: number,
  mes: number,
): Promise<ResultadoEscala> {
  const [atribuicoes, casais] = await Promise.all([
    todasAtribuicoes(),
    todosCasais(),
  ]);
  const ativos = casais.filter((c) => c.ativo).map((c) => c.id);
  if (ativos.length === 0) {
    return { ok: false, erro: "Nenhum casal ativo para montar a escala." };
  }
  const novas = preencherRodizio({
    datas: quartasDoMes(ano, mes),
    casaisAtivosIds: ativos,
    existentes: atribuicoes,
  });
  if (novas.length === 0) {
    return { ok: true, mensagem: "Todas as quartas do mês já têm casal." };
  }
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().escalaLanche.createMany({
      data: novas.map((n) => ({
        data: dataParaBanco(n.data),
        casalId: n.casalId,
      })),
      skipDuplicates: true,
    });
    return { ok: true, mensagem: "Rodízio preenchido." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    for (const nova of novas) {
      estado.escala.push({
        id: `demo-escala-${estado.proximoId++}`,
        data: nova.data,
        casalId: nova.casalId,
      });
    }
    return { ok: true, mensagem: "Rodízio preenchido." };
  }
  return SEM_BANCO;
}
