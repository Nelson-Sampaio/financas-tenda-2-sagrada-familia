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

/* ---------------- Cesta de lanche (v2) ---------------- */

import {
  podeAvisarAlergia,
  podeEditarCesta,
  podePublicarCesta,
  podeVerAlergias,
  validarItensCesta,
  type CestaLike,
} from "./lanche";
import { criarNotificacoes } from "./notificacoes-server";
import { nomeApresentacaoCasal } from "./perfil";

export interface CestaVisao extends CestaLike {
  casalNome: string;
  ano: number;
  mes: number;
  publicadaEm: Date | null;
  ehMinha: boolean;
}

export interface MensagemAlergiaVisao {
  id: string;
  casalNome: string;
  texto: string;
  criadoEm: Date;
}

function nomeDemoCasal(casalId: string): string {
  const casal = estadoDemo().casais.find((c) => c.id === casalId);
  if (!casal) return "Casal";
  return nomeApresentacaoCasal({
    nome: casal.nome,
    nomeUsuario: casal.nomeUsuario ?? null,
    nomeConjuge: casal.nomeConjuge ?? null,
  });
}

async function nomeBancoCasal(casalId: string): Promise<string> {
  const { prismaV2 } = await import("./prisma");
  const casal = await prismaV2().casal.findUnique({
    where: { id: casalId },
    select: { nome: true, nomeUsuario: true, nomeConjuge: true },
  });
  return casal ? nomeApresentacaoCasal(casal) : "Casal";
}

type CestaBanco = {
  id: string;
  casalId: string;
  ano: number;
  mes: number;
  status: "RASCUNHO" | "PUBLICADA";
  publicadaEm: Date | null;
  itens: { id: string; categoria: string; texto: string }[];
};

async function cestaBancoParaVisao(
  cesta: CestaBanco,
  sessao: Sessao,
): Promise<CestaVisao> {
  return {
    ...cesta,
    casalNome: await nomeBancoCasal(cesta.casalId),
    ehMinha: cesta.casalId === sessao.casalId,
  };
}

/** Cestas do mês: publicadas de todos + a minha (rascunho inclusive). */
export async function carregarCestasDoMes(
  sessao: Sessao,
): Promise<{ demonstracao: boolean; cestas: CestaVisao[]; minhaCesta: CestaVisao | null }> {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registros = (await prismaV2().cestaLanche.findMany({
      where: {
        ano,
        mes,
        OR: [
          { status: "PUBLICADA" },
          ...(sessao.casalId ? [{ casalId: sessao.casalId }] : []),
        ],
      },
      include: { itens: { orderBy: { criadoEm: "asc" } } },
      orderBy: { publicadaEm: "desc" },
    })) as CestaBanco[];
    const cestas = await Promise.all(
      registros.map((c) => cestaBancoParaVisao(c, sessao)),
    );
    return {
      demonstracao: false,
      cestas,
      minhaCesta: cestas.find((c) => c.ehMinha) ?? null,
    };
  }
  if (demoDevAtivo()) {
    const cestas = estadoDemo()
      .cestas.filter(
        (c) =>
          c.ano === ano &&
          c.mes === mes &&
          (c.status === "PUBLICADA" || c.casalId === sessao.casalId),
      )
      .map((c) => ({
        ...c,
        itens: [...c.itens],
        casalNome: nomeDemoCasal(c.casalId),
        ehMinha: c.casalId === sessao.casalId,
      }));
    return {
      demonstracao: true,
      cestas,
      minhaCesta: cestas.find((c) => c.ehMinha) ?? null,
    };
  }
  return { demonstracao: false, cestas: [], minhaCesta: null };
}

export async function carregarCesta(
  sessao: Sessao,
  cestaId: string,
): Promise<{ cesta: CestaVisao; alergias: MensagemAlergiaVisao[] } | null> {
  const agora = new Date();
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registro = (await prismaV2().cestaLanche.findUnique({
      where: { id: cestaId },
      include: {
        itens: { orderBy: { criadoEm: "asc" } },
        alergias: {
          include: { casalRemetente: true },
          orderBy: { criadoEm: "asc" },
        },
      },
    })) as (CestaBanco & {
      alergias: {
        id: string;
        texto: string;
        criadoEm: Date;
        casalRemetente: { nome: string; nomeUsuario: string | null; nomeConjuge: string | null };
      }[];
    }) | null;
    if (!registro) return null;
    const cesta = await cestaBancoParaVisao(registro, sessao);
    if (cesta.status !== "PUBLICADA" && !cesta.ehMinha && sessao.perfil !== "ADMIN") {
      return null;
    }
    return {
      cesta,
      alergias: podeVerAlergias(sessao, cesta)
        ? registro.alergias.map((a) => ({
            id: a.id,
            casalNome: nomeApresentacaoCasal(a.casalRemetente),
            texto: a.texto,
            criadoEm: a.criadoEm,
          }))
        : [],
    };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const registro = estado.cestas.find((c) => c.id === cestaId);
    if (!registro) return null;
    const cesta: CestaVisao = {
      ...registro,
      itens: [...registro.itens],
      casalNome: nomeDemoCasal(registro.casalId),
      ehMinha: registro.casalId === sessao.casalId,
    };
    if (cesta.status !== "PUBLICADA" && !cesta.ehMinha && sessao.perfil !== "ADMIN") {
      return null;
    }
    void agora;
    return {
      cesta,
      alergias: podeVerAlergias(sessao, cesta)
        ? estado.alergias
            .filter((a) => a.cestaId === cestaId)
            .map((a) => ({
              id: a.id,
              casalNome: nomeDemoCasal(a.casalRemetenteId),
              texto: a.texto,
              criadoEm: a.criadoEm,
            }))
        : [],
    };
  }
  return null;
}

async function obterOuCriarMinhaCesta(sessao: Sessao) {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    return prismaV2().cestaLanche.upsert({
      where: { casalId_ano_mes: { casalId: sessao.casalId, ano, mes } },
      update: {},
      create: { casalId: sessao.casalId, ano, mes },
      include: { itens: true },
    }) as Promise<CestaBanco>;
  }
  const estado = estadoDemo();
  let cesta = estado.cestas.find(
    (c) => c.casalId === sessao.casalId && c.ano === ano && c.mes === mes,
  );
  if (!cesta) {
    cesta = {
      id: `demo-cesta-${estado.proximoId++}`,
      casalId: sessao.casalId as string,
      ano,
      mes,
      status: "RASCUNHO",
      publicadaEm: null,
      itens: [],
    };
    estado.cestas.push(cesta);
  }
  return cesta;
}

/** [Adicionar a Cesta]: itens da categoria entram na cesta do casal. */
export async function adicionarItensCesta(
  sessao: Sessao,
  categoria: string,
  textos: string[],
): Promise<ResultadoLanche> {
  if (!sessao.casalId) return ADMIN_SEM_CASAL;
  if (!process.env.DATABASE_URL && !demoDevAtivo()) return SEM_BANCO;
  const cesta = await obterOuCriarMinhaCesta(sessao);
  const validacao = validarItensCesta(categoria, textos, cesta.itens.length);
  if (!validacao.ok) return validacao;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().itemCestaLanche.createMany({
      data: validacao.itens.map((i) => ({ cestaId: cesta.id, ...i })),
    });
  } else {
    const estado = estadoDemo();
    const alvo = estado.cestas.find((c) => c.id === cesta.id);
    for (const item of validacao.itens) {
      alvo?.itens.push({ id: `demo-item-${estado.proximoId++}`, ...item });
    }
  }
  return {
    ok: true,
    mensagem:
      cesta.status === "PUBLICADA"
        ? "Itens adicionados à sua cesta publicada."
        : "Itens adicionados à cesta. Ela fica aguardando você finalizar ou abrir outra categoria.",
  };
}

export async function removerItemCesta(
  sessao: Sessao,
  itemId: string,
): Promise<ResultadoLanche> {
  if (!sessao.casalId) return ADMIN_SEM_CASAL;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const item = await prismaV2().itemCestaLanche.findUnique({
      where: { id: itemId },
      include: { cesta: true },
    });
    if (!item || !podeEditarCesta(sessao.casalId, item.cesta)) {
      return { ok: false, erro: "Item não encontrado na sua cesta." };
    }
    await prismaV2().itemCestaLanche.delete({ where: { id: itemId } });
    return { ok: true, mensagem: "Item removido da cesta." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const cesta = estado.cestas.find(
      (c) => c.casalId === sessao.casalId && c.itens.some((i) => i.id === itemId),
    );
    if (!cesta) return { ok: false, erro: "Item não encontrado na sua cesta." };
    cesta.itens = cesta.itens.filter((i) => i.id !== itemId);
    return { ok: true, mensagem: "Item removido da cesta." };
  }
  return SEM_BANCO;
}

/** [Publicar Cesta de Lanche]: notifica os outros casais uma vez. */
export async function publicarCesta(sessao: Sessao): Promise<ResultadoLanche> {
  if (!sessao.casalId) return ADMIN_SEM_CASAL;
  if (!process.env.DATABASE_URL && !demoDevAtivo()) return SEM_BANCO;
  const cesta = await obterOuCriarMinhaCesta(sessao);
  const verificacao = podePublicarCesta(cesta);
  if (!verificacao.ok) return { ok: false, erro: verificacao.erro as string };
  if (verificacao.jaPublicada) {
    return { ok: true, mensagem: "Sua cesta já está publicada para o grupo." };
  }
  const agora = new Date();
  let nomeCasal = sessao.nome;
  let outrosCasais: string[] = [];
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().cestaLanche.update({
      where: { id: cesta.id },
      data: { status: "PUBLICADA", publicadaEm: agora },
    });
    nomeCasal = await nomeBancoCasal(sessao.casalId);
    const casais = await prismaV2().casal.findMany({
      where: { ativo: true, id: { not: sessao.casalId } },
      select: { id: true },
    });
    outrosCasais = (casais as { id: string }[]).map((c) => c.id);
  } else {
    const estado = estadoDemo();
    const alvo = estado.cestas.find((c) => c.id === cesta.id);
    if (alvo) {
      alvo.status = "PUBLICADA";
      alvo.publicadaEm = agora;
    }
    nomeCasal = nomeDemoCasal(sessao.casalId);
    outrosCasais = estado.casais
      .filter((c) => c.ativo && c.id !== sessao.casalId)
      .map((c) => c.id);
  }
  await criarNotificacoes([
    ...outrosCasais.map((casalId) => ({
      tipo: "CESTA_PUBLICADA" as const,
      titulo: "Cesta de lanche publicada",
      texto: `${nomeCasal} publicaram a cesta de lanche da reunião. Toque para ver os itens.`,
      href: `/painel/lanche/cesta/${cesta.id}`,
      casalId,
    })),
    {
      tipo: "CESTA_PUBLICADA" as const,
      titulo: "Cesta de lanche publicada",
      texto: `${nomeCasal} publicaram a cesta de lanche da reunião.`,
      href: `/painel/lanche/cesta/${cesta.id}`,
      perfilDestino: "ADMIN" as const,
    },
  ]);
  return {
    ok: true,
    mensagem: "Cesta publicada! Os outros casais foram notificados para ver as opções da semana.",
  };
}

/** Botão de alergia: mensagem ao casal responsável (+ admins). */
export async function avisarAlergia(
  sessao: Sessao,
  cestaId: string,
  textoBruto: string,
): Promise<ResultadoLanche> {
  if (!sessao.casalId) return ADMIN_SEM_CASAL;
  const validacao = validarTextoLanche(textoBruto);
  if (!validacao.ok) {
    return {
      ok: false,
      erro: "Descreva a alergia em poucas palavras (ex.: nosso filho é alérgico a amendoim).",
    };
  }
  const carregada = await carregarCesta(sessao, cestaId);
  if (!carregada || !podeAvisarAlergia(sessao.casalId, carregada.cesta)) {
    return {
      ok: false,
      erro: "Só dá para avisar alergia em cesta publicada de outro casal.",
    };
  }
  const cesta = carregada.cesta;
  let nomeRemetente = sessao.nome;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().mensagemAlergia.create({
      data: {
        cestaId,
        casalRemetenteId: sessao.casalId,
        texto: validacao.texto,
      },
    });
    nomeRemetente = await nomeBancoCasal(sessao.casalId);
  } else if (demoDevAtivo()) {
    const estado = estadoDemo();
    estado.alergias.push({
      id: `demo-alergia-${estado.proximoId++}`,
      cestaId,
      casalRemetenteId: sessao.casalId,
      texto: validacao.texto,
      criadoEm: new Date(),
    });
    nomeRemetente = nomeDemoCasal(sessao.casalId);
  } else {
    return SEM_BANCO;
  }
  await criarNotificacoes([
    {
      tipo: "ALERGIA",
      titulo: "Aviso de alergia",
      texto: `${nomeRemetente} avisaram sobre alergia na sua cesta: ${validacao.texto}`,
      href: `/painel/lanche/cesta/${cestaId}`,
      casalId: cesta.casalId,
    },
    {
      tipo: "ALERGIA",
      titulo: "Aviso de alergia",
      texto: `${nomeRemetente} avisaram sobre alergia na cesta de ${cesta.casalNome}: ${validacao.texto}`,
      href: `/painel/lanche/cesta/${cestaId}`,
      perfilDestino: "ADMIN",
    },
  ]);
  return {
    ok: true,
    mensagem: "Aviso enviado ao casal responsável pelo lanche. Obrigado por cuidar!",
  };
}
