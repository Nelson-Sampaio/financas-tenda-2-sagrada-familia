/**
 * Lanche da reunião no servidor (Bloco 7): Prisma quando há
 * DATABASE_URL; sem banco e fora de produção, demonstração fictícia
 * compartilhada (demo-server). Anotação livre por casal, combinada
 * por fora, nunca entra no saldo. Edição só do próprio casal:
 * salvar/apagar sempre opera sobre o casalId da sessão, sem aceitar
 * id de anotação de fora. Admin vê a lista, não edita.
 * Nunca importar em componente cliente.
 */
import type { Sessao } from "./auth";
import { demoDevAtivo } from "./auth-server";
import { estadoDemo } from "./demo-server";
import {
  ordenarAnotacoesLanche,
  validarTextoLanche,
  type AnotacaoLancheLista,
} from "./lanche";

export interface VisaoLanche {
  ano: number;
  mes: number;
  demonstracao: boolean;
  /** texto atual do próprio casal, null se ainda não anotou (ou admin) */
  minhaAnotacao: string | null;
  anotacoes: AnotacaoLancheLista[];
}

export type ResultadoLanche =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

const SEM_BANCO: ResultadoLanche = {
  ok: false,
  erro: "A anotação do lanche ainda não está disponível. Configure o banco de dados.",
};

const ADMIN_SEM_CASAL: ResultadoLanche = {
  ok: false,
  erro: "Você está como administrador e pode ver a lista. Quem anota o lanche é cada casal, no acesso dele.",
};

function montarVisao(
  sessao: Sessao,
  ano: number,
  mes: number,
  demonstracao: boolean,
  brutas: { id: string; casalId: string; casalNome: string; texto: string }[],
): VisaoLanche {
  const anotacoes = ordenarAnotacoesLanche(
    brutas.map((a) => ({ ...a, ehMinha: a.casalId === sessao.casalId })),
  );
  return {
    ano,
    mes,
    demonstracao,
    minhaAnotacao:
      anotacoes.find((a) => a.ehMinha)?.texto ?? null,
    anotacoes,
  };
}

export async function carregarVisaoLanche(sessao: Sessao): Promise<VisaoLanche> {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const registros = await prisma.anotacaoLanche.findMany({
      where: { ano, mes, casal: { ativo: true } },
      include: { casal: { select: { nome: true } } },
    });
    type Registro = { id: string; casalId: string; texto: string; casal: { nome: string } };
    return montarVisao(
      sessao,
      ano,
      mes,
      false,
      (registros as Registro[]).map((r) => ({
        id: r.id,
        casalId: r.casalId,
        casalNome: r.casal.nome,
        texto: r.texto,
      })),
    );
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const nomePorCasal = new Map(estado.casais.map((c) => [c.id, c.nome]));
    const ativos = new Set(estado.casais.filter((c) => c.ativo).map((c) => c.id));
    return montarVisao(
      sessao,
      ano,
      mes,
      true,
      estado.lanches
        .filter((l) => l.ano === ano && l.mes === mes && ativos.has(l.casalId))
        .map((l) => ({
          id: l.id,
          casalId: l.casalId,
          casalNome: nomePorCasal.get(l.casalId) ?? "Casal",
          texto: l.texto,
        })),
    );
  }
  return montarVisao(sessao, ano, mes, false, []);
}

export async function salvarAnotacaoLanche(
  sessao: Sessao,
  textoBruto: string,
): Promise<ResultadoLanche> {
  if (!sessao.casalId) return ADMIN_SEM_CASAL;
  const validacao = validarTextoLanche(textoBruto);
  if (!validacao.ok) return validacao;
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    await prisma.anotacaoLanche.upsert({
      where: { casalId_ano_mes: { casalId: sessao.casalId, ano, mes } },
      update: { texto: validacao.texto },
      create: { casalId: sessao.casalId, ano, mes, texto: validacao.texto },
    });
    return { ok: true, mensagem: "Anotado para o grupo! Combinem os detalhes por fora." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const existente = estado.lanches.find(
      (l) => l.casalId === sessao.casalId && l.ano === ano && l.mes === mes,
    );
    if (existente) {
      existente.texto = validacao.texto;
    } else {
      estado.lanches.push({
        id: `demo-lanche-${estado.proximoId++}`,
        casalId: sessao.casalId,
        ano,
        mes,
        texto: validacao.texto,
      });
    }
    return { ok: true, mensagem: "Anotado para o grupo! Combinem os detalhes por fora." };
  }
  return SEM_BANCO;
}

export async function apagarAnotacaoLanche(
  sessao: Sessao,
): Promise<ResultadoLanche> {
  if (!sessao.casalId) return ADMIN_SEM_CASAL;
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const resultado = await prisma.anotacaoLanche.deleteMany({
      where: { casalId: sessao.casalId, ano, mes },
    });
    if (resultado.count === 0) {
      return { ok: false, erro: "Seu casal ainda não tem anotação neste mês." };
    }
    return { ok: true, mensagem: "Anotação apagada. Vocês podem anotar outra quando quiserem." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const indice = estado.lanches.findIndex(
      (l) => l.casalId === sessao.casalId && l.ano === ano && l.mes === mes,
    );
    if (indice < 0) {
      return { ok: false, erro: "Seu casal ainda não tem anotação neste mês." };
    }
    estado.lanches.splice(indice, 1);
    return { ok: true, mensagem: "Anotação apagada. Vocês podem anotar outra quando quiserem." };
  }
  return SEM_BANCO;
}
