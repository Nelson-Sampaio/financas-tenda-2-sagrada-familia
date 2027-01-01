/**
 * Notificações dentro do app (v2) — sino para todos os usuários.
 * Persistidas: cesta publicada, alergia, pagamento confirmado/recusado.
 * Derivadas do estado atual: lembrete de contribuição e vez do lanche.
 * Sem push no celular nesta versão.
 */
import { quartaDaSemana, type AtribuicaoEscala } from "./escala-lanche";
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
  /** chave da cesta publicada (id + publicação); null sem cesta */
  minhaCestaChave: string | null;
  agora?: Date;
}): NotificacaoVisao[] {
  const periodo = `${(entrada.agora ?? new Date()).getFullYear()}-${(entrada.agora ?? new Date()).getMonth() + 1}`;
  const agora = entrada.agora ?? new Date();
  const lista: NotificacaoVisao[] = [];
  if (entrada.meuStatus && entrada.meuStatus !== "CONFIRMADO") {
    lista.push({
      id: `derivada-lembrete-contribuicao-${periodo}-${entrada.meuStatus}`,
      tipo: "LEMBRETE_CONTRIBUICAO",
      titulo: "Contribuição mensal",
      texto:
        entrada.meuStatus === "AGUARDANDO"
          ? `Comprovante de ${entrada.mesNome} aguardando confirmação.`
          : entrada.meuStatus === "RECUSADO"
            ? `Comprovante de ${entrada.mesNome} recusado. Veja o motivo e reenvie.`
            : `Contribuição de ${entrada.mesNome} ainda não enviada.`,
      href: "/painel/enviar-pix",
      criadoEm: agora,
      lida: false,
      derivada: true,
    });
  }
  if (entrada.minhaCestaChave) {
    lista.push({
      id: `derivada-vez-do-lanche-${entrada.minhaCestaChave}`,
      tipo: "VEZ_DO_LANCHE",
      titulo: "Lanche da reunião",
      texto: "Sua cesta está publicada para o grupo.",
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

/**
 * Notificação da escala do lanche: só para o casal responsável pela
 * quarta-feira desta semana, uma por dia — segunda, terça e quarta.
 * Some depois da quarta; admin (sem casal) nunca recebe.
 */
export function notificacaoDaEscala(entrada: {
  agora: Date;
  casalId: string | null;
  escala: AtribuicaoEscala[];
  /** primeiro nome do perfil, para o texto da quarta */
  nome: string | null;
}): NotificacaoVisao | null {
  const { agora, casalId, escala, nome } = entrada;
  if (!casalId) return null;
  const diaSemana = agora.getDay(); // 1=segunda, 2=terça, 3=quarta
  if (diaSemana < 1 || diaSemana > 3) return null;
  const quarta = quartaDaSemana(agora);
  const vez = escala.find((a) => a.data === quarta);
  if (!vez || vez.casalId !== casalId) return null;
  const texto =
    diaSemana === 1
      ? "Essa semana é sua vez de fazer aquele lanche delicioso para nossas crianças"
      : diaSemana === 2
        ? "Lembre-se: essa semana é você quem vai agradar aqueles anjinhos"
        : nome
          ? `E aí, ${nome}? Já selecionou as guloseimas na cesta de lanche?`
          : "E aí? Já selecionou as guloseimas na cesta de lanche?";
  return {
    id: `derivada-escala-${quarta}-${diaSemana}`,
    tipo: "VEZ_DO_LANCHE",
    titulo: "Lanche da reunião",
    texto,
    href: "/painel/lanche",
    criadoEm: agora,
    lida: false,
    derivada: true,
  };
}

/**
 * Aplica as leituras já registradas aos lembretes derivados: lido
 * uma vez, não volta a notificar. Evento novo gera chave nova
 * (outro mês, outro status, outra publicação, outro dia da escala)
 * e notifica de novo.
 */
export function aplicarLeiturasDerivadas(
  notificacoes: NotificacaoVisao[],
  chavesLidas: ReadonlySet<string>,
): NotificacaoVisao[] {
  return notificacoes.map((n) =>
    n.derivada && chavesLidas.has(n.id) ? { ...n, lida: true } : n,
  );
}
