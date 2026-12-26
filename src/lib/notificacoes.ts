/**
 * Notificações dentro do app (v2) — sino para todos os usuários.
 * Persistidas: cesta publicada, alergia, pagamento confirmado/recusado.
 * Derivadas do estado atual: lembrete de contribuição e vez do lanche.
 * Sem push no celular nesta versão.
 */
import type { StatusPagamento } from "./regras";

export type TipoNotificacao =
  | "CESTA_PUBLICADA"
  | "ALERGIA"
  | "PAGAMENTO_CONFIRMADO"
  | "PAGAMENTO_RECUSADO"
  | "LEMBRETE_CONTRIBUICAO"
  | "VEZ_DO_LANCHE";

export interface NotificacaoVisao {
  id: string;
  tipo: TipoNotificacao | string;
  titulo: string;
  texto: string;
  href: string | null;
  criadoEm: Date;
  lida: boolean;
  /** true quando calculada do estado atual, sem registro persistido */
  derivada: boolean;
}

/** Quem recebe: casal específico ou todos os admins. */
export function notificacaoParaUsuario(
  notificacao: { casalId: string | null; perfilDestino: string | null },
  usuario: { perfil: "ADMIN" | "CASAL"; casalId: string | null },
): boolean {
  if (notificacao.casalId) return notificacao.casalId === usuario.casalId;
  if (notificacao.perfilDestino) {
    return notificacao.perfilDestino === usuario.perfil;
  }
  return false;
}

export function contarNaoLidas(notificacoes: NotificacaoVisao[]): number {
  return notificacoes.filter((n) => !n.lida).length;
}

/**
 * Lembretes derivados: contribuição ainda não confirmada do próprio
 * casal e cesta própria publicada (vez do lanche). Admin sem casal
 * não recebe lembrete de contribuição.
 */
export function notificacoesDerivadas(entrada: {
  meuStatus: StatusPagamento | null;
  mesNome: string;
  minhaCestaPublicada: boolean;
  agora?: Date;
}): NotificacaoVisao[] {
  const agora = entrada.agora ?? new Date();
  const lista: NotificacaoVisao[] = [];
  if (entrada.meuStatus && entrada.meuStatus !== "CONFIRMADO") {
    lista.push({
      id: "derivada-lembrete-contribuicao",
      tipo: "LEMBRETE_CONTRIBUICAO",
      titulo: "Contribuição mensal",
      texto:
        entrada.meuStatus === "AGUARDANDO"
          ? `Seu comprovante de ${entrada.mesNome} está aguardando confirmação do administrador.`
          : entrada.meuStatus === "RECUSADO"
            ? `Seu comprovante de ${entrada.mesNome} foi recusado. Veja o motivo e envie novamente.`
            : `Está chegando o dia de efetuar o pagamento da contribuição mensal de ${entrada.mesNome}.`,
      href: "/painel/enviar-pix",
      criadoEm: agora,
      lida: false,
      derivada: true,
    });
  }
  if (entrada.minhaCestaPublicada) {
    lista.push({
      id: "derivada-vez-do-lanche",
      tipo: "VEZ_DO_LANCHE",
      titulo: "Lanche da reunião",
      texto: "Essa semana é sua vez de levar o lanche: sua cesta está publicada para o grupo.",
      href: "/painel/lanche",
      criadoEm: agora,
      lida: false,
      derivada: true,
    });
  }
  return lista;
}

export function ordenarNotificacoes(
  notificacoes: NotificacaoVisao[],
): NotificacaoVisao[] {
  return [...notificacoes].sort(
    (a, b) => b.criadoEm.getTime() - a.criadoEm.getTime(),
  );
}
