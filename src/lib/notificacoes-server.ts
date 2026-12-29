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
  aplicarLeiturasDerivadas,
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

export interface ContextoNotificacoes {
  meuStatus: StatusPagamento | null;
  minhaCestaChave: string | null;
}

/** Chave estável da cesta publicada: republicar gera chave nova. */
export function chaveCestaPublicada(
  cesta: { id: string; status: string; publicadaEm: Date | null } | null,
): string | null {
  if (!cesta || cesta.status !== "PUBLICADA") return null;
  return `${cesta.id}-${cesta.publicadaEm?.getTime() ?? 0}`;
}

/**
 * Marcador de leitura de lembrete derivado, gravado na própria
 * tabela Notificacao (tipo interno, nunca exibido): href guarda a
 * chave do derivado e a leitura fica em NotificacaoLeitura, por
 * usuário. Sem migração de modelo.
 */
const TIPO_LEITURA_DERIVADA = "LEITURA_DERIVADA";

async function derivadasAtuais(
  sessao: Sessao,
  contexto: ContextoNotificacoes,
): Promise<NotificacaoVisao[]> {
  const agora = new Date();
  const derivadas = notificacoesDerivadas({
    meuStatus: contexto.meuStatus,
    mesNome: nomeMes(agora.getMonth() + 1),
    minhaCestaChave: contexto.minhaCestaChave,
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
  return derivadas;
}

export async function carregarNotificacoes(
  sessao: Sessao,
  contexto: ContextoNotificacoes,
): Promise<NotificacaoVisao[]> {
  const derivadas = await derivadasAtuais(sessao, contexto);
  let persistidas: NotificacaoVisao[] = [];
  let chavesLidas = new Set<string>();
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
      take: 100,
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
    const lista = registros as Registro[];
    chavesLidas = new Set(
      lista
        .filter((r) => r.tipo === TIPO_LEITURA_DERIVADA && r.leituras.length > 0 && r.href)
        .map((r) => r.href as string),
    );
    persistidas = lista
      .filter((r) => r.tipo !== TIPO_LEITURA_DERIVADA)
      .slice(0, 50)
      .map((r) => ({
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
    chavesLidas = new Set(
      estadoDemo().leiturasDerivadas[sessao.usuarioId] ?? [],
    );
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
  return ordenarNotificacoes([
    ...aplicarLeiturasDerivadas(derivadas, chavesLidas),
    ...persistidas,
  ]);
}

export async function marcarNotificacoesLidas(
  sessao: Sessao,
  contexto: ContextoNotificacoes,
): Promise<void> {
  const derivadas = await derivadasAtuais(sessao, contexto);
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const destino = sessao.casalId
      ? { casalId: sessao.casalId, perfilDestino: null }
      : { casalId: null, perfilDestino: sessao.perfil };
    // Marcadores de leitura dos derivados atuais (um por chave).
    for (const d of derivadas) {
      const existente = await prismaV2().notificacao.findFirst({
        where: { tipo: TIPO_LEITURA_DERIVADA, href: d.id, ...destino },
        select: { id: true },
      });
      const marcador =
        existente ??
        (await prismaV2().notificacao.create({
          data: {
            tipo: TIPO_LEITURA_DERIVADA,
            titulo: "",
            texto: "",
            href: d.id,
            ...destino,
          },
          select: { id: true },
        }));
      await prismaV2().notificacaoLeitura.createMany({
        data: [{ notificacaoId: marcador.id, usuarioId: sessao.usuarioId }],
        skipDuplicates: true,
      });
    }
    const registros = await prismaV2().notificacao.findMany({
      where: {
        tipo: { not: TIPO_LEITURA_DERIVADA },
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
    const estado = estadoDemo();
    const lidas = new Set(estado.leiturasDerivadas[sessao.usuarioId] ?? []);
    for (const d of derivadas) lidas.add(d.id);
    estado.leiturasDerivadas[sessao.usuarioId] = [...lidas];
    for (const n of estado.notificacoes) {
      if (
        notificacaoParaUsuario(n, sessao) &&
        !n.lidaPor.includes(sessao.usuarioId)
      ) {
        n.lidaPor.push(sessao.usuarioId);
      }
    }
  }
}
