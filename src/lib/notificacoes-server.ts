/**
 * Notificações no servidor (v2): persistidas (cesta publicada,
 * alergia, pagamento confirmado/recusado) + derivadas do estado
 * (lembrete de contribuição, vez do lanche). Sino para todos.
 * Nunca importar em componente cliente.
 */
import type { Sessao } from "./auth";
import { demoDevAtivo } from "./auth-server";
import { estadoDemo } from "./demo-server";
import { carregarEscalaParaNotificacao } from "./escala-server";
import { carregarPerfilCasal } from "./perfil-server";
import {
  notificacaoDaEscala,
  notificacaoParaUsuario,
  notificacoesDerivadas,
  ordenarNotificacoes,
  type NotificacaoVisao,
  type TipoNotificacao,
} from "./notificacoes";
import { nomeMes } from "./painel";
import type { StatusPagamento } from "./regras";

export interface NovaNotificacao {
  tipo: TipoNotificacao;
  titulo: string;
  texto: string;
  href?: string | null;
  casalId?: string | null;
  perfilDestino?: "ADMIN" | "CASAL" | null;
}

/** Cria notificações para casais específicos e/ou perfil (admins). */
export async function criarNotificacoes(
  novas: NovaNotificacao[],
): Promise<void> {
  if (novas.length === 0) return;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().notificacao.createMany({
      data: novas.map((n) => ({
        tipo: n.tipo,
        titulo: n.titulo,
        texto: n.texto,
        href: n.href ?? null,
        casalId: n.casalId ?? null,
        perfilDestino: n.perfilDestino ?? null,
      })),
    });
    return;
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    for (const n of novas) {
      estado.notificacoes.push({
        id: `demo-notificacao-${estado.proximoId++}`,
        tipo: n.tipo,
        titulo: n.titulo,
        texto: n.texto,
        href: n.href ?? null,
        casalId: n.casalId ?? null,
        perfilDestino: n.perfilDestino ?? null,
        criadoEm: new Date(),
        lidaPor: [],
      });
    }
  }
}

export async function carregarNotificacoes(
  sessao: Sessao,
  contexto: {
    meuStatus: StatusPagamento | null;
    minhaCestaPublicada: boolean;
  },
): Promise<NotificacaoVisao[]> {
  const agora = new Date();
  const derivadas = notificacoesDerivadas({
    meuStatus: contexto.meuStatus,
    mesNome: nomeMes(agora.getMonth() + 1),
    minhaCestaPublicada: contexto.minhaCestaPublicada,
    agora,
  });
  // Escala do lanche: seg/ter/qua só para o casal da vez.
  if (sessao.casalId) {
    const [escala, perfil] = await Promise.all([
      carregarEscalaParaNotificacao(),
      carregarPerfilCasal(sessao.casalId),
    ]);
    const nome =
      perfil?.nomeUsuario?.trim().split(/\s+/)[0] ??
      sessao.nome.trim().split(/\s+/)[0] ??
      null;
    const daEscala = notificacaoDaEscala({
      agora,
      casalId: sessao.casalId,
      escala,
      nome: nome || null,
    });
    if (daEscala) derivadas.unshift(daEscala);
  }
  let persistidas: NotificacaoVisao[] = [];
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registros = await prismaV2().notificacao.findMany({
      where: {
        OR: [
          ...(sessao.casalId ? [{ casalId: sessao.casalId }] : []),
          { perfilDestino: sessao.perfil },
        ],
      },
      include: {
        leituras: { where: { usuarioId: sessao.usuarioId } },
      },
      orderBy: { criadoEm: "desc" },
      take: 50,
    });
    type Registro = {
      id: string;
      tipo: string;
      titulo: string;
      texto: string;
      href: string | null;
      criadoEm: Date;
      leituras: unknown[];
    };
    persistidas = (registros as Registro[]).map((r) => ({
      id: r.id,
      tipo: r.tipo,
      titulo: r.titulo,
      texto: r.texto,
      href: r.href,
      criadoEm: r.criadoEm,
      lida: r.leituras.length > 0,
      derivada: false,
    }));
  } else if (demoDevAtivo()) {
    persistidas = estadoDemo()
      .notificacoes.filter((n) => notificacaoParaUsuario(n, sessao))
      .map((n) => ({
        id: n.id,
        tipo: n.tipo,
        titulo: n.titulo,
        texto: n.texto,
        href: n.href,
        criadoEm: n.criadoEm,
        lida: n.lidaPor.includes(sessao.usuarioId),
        derivada: false,
      }));
  }
  return ordenarNotificacoes([...derivadas, ...persistidas]);
}

export async function marcarNotificacoesLidas(
  sessao: Sessao,
): Promise<void> {
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registros = await prismaV2().notificacao.findMany({
      where: {
        OR: [
          ...(sessao.casalId ? [{ casalId: sessao.casalId }] : []),
          { perfilDestino: sessao.perfil },
        ],
      },
      select: { id: true },
    });
    await prismaV2().notificacaoLeitura.createMany({
      data: (registros as { id: string }[]).map((r) => ({
        notificacaoId: r.id,
        usuarioId: sessao.usuarioId,
      })),
      skipDuplicates: true,
    });
    return;
  }
  if (demoDevAtivo()) {
    for (const n of estadoDemo().notificacoes) {
      if (
        notificacaoParaUsuario(n, sessao) &&
        !n.lidaPor.includes(sessao.usuarioId)
      ) {
        n.lidaPor.push(sessao.usuarioId);
      }
    }
  }
}
