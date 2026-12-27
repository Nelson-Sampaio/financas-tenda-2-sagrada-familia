/**
 * Envio e leitura do comprovante Pix no servidor (Bloco 5).
 * Arquivo fica FORA da pasta pública (Vercel Blob privado em
 * produção; pasta local restrita no desenvolvimento), com nome
 * aleatório gerado aqui e
 * acesso só pela rota protegida /api/comprovante/[ref], que confere
 * sessão e dono. Nunca importar em componente cliente.
 */
import { randomUUID } from "node:crypto";
import { demoDevAtivo } from "./auth-server";
import {
  apagarComprovante,
  lerComprovante,
  salvarComprovante,
} from "./comprovante-storage";
import { estadoDemo, pagamentoDemoDoCasal } from "./demo-server";
import type { Sessao } from "./auth";
import {
  MIME_COMPROVANTE,
  compararValorPix,
  mensagemValorPix,
  nomeSeguroComprovante,
  referenciaComprovanteValida,
  tipoDaReferencia,
  validarComprovante,
} from "./comprovante";
import {
  VALOR_MENSALIDADE_CENTAVOS,
  enviarComprovante,
  formatarReais,
  podeAcessarPagamento,
  type StatusPagamento,
} from "./regras";

// Arquivo mora no Vercel Blob privado em produção, ou em pasta local
// restrita no desenvolvimento (src/lib/comprovante-storage.ts).
const apagarArquivo = apagarComprovante;

/* ---------------- Demonstração de desenvolvimento ----------------
 * Estado compartilhado em demo-server.ts (painel, comprovante e
 * admin veem as mesmas mudanças). */

export type EstadoDemoComprovante = ReturnType<typeof pagamentoDemoDoCasal>;

/** Estado demo do casal; o inicial espelha a tela 02 (AGUARDANDO). */
export function estadoDemoComprovante(casalId: string) {
  return pagamentoDemoDoCasal(casalId);
}

function donoDemoDaReferencia(ref: string): string | null {
  const pagamento = estadoDemo().pagamentos.find(
    (p) => p.comprovanteRef === ref,
  );
  return pagamento?.casalId ?? null;
}

/* ---------------- Estado atual para a tela ---------------- */

export interface EstadoEnvio {
  /** valor definido pelo admin para o mês (v2: input confere com ele) */
  valorDefinidoCentavos: number;
  status: StatusPagamento | null;
  motivoRecusa: string | null;
  /** referência do comprovante atual, se houver arquivo de verdade */
  comprovanteRef: string | null;
  demonstracao: boolean;
  /** admin sem casal vinculado não envia comprovante */
  semCasal: boolean;
}

export async function carregarEstadoEnvio(
  sessao: Sessao,
): Promise<EstadoEnvio> {
  if (!sessao.casalId) {
    return {
      valorDefinidoCentavos: VALOR_MENSALIDADE_CENTAVOS,
      status: null,
      motivoRecusa: null,
      comprovanteRef: null,
      demonstracao: demoDevAtivo(),
      semCasal: true,
    };
  }
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const agora = new Date();
    const [pagamento, mensalidade] = await Promise.all([
      prisma.pagamento.findFirst({
        where: {
          casalId: sessao.casalId,
          mensalidade: { ano: agora.getFullYear(), mes: agora.getMonth() + 1 },
        },
      }),
      prisma.mensalidade.findUnique({
        where: {
          ano_mes: { ano: agora.getFullYear(), mes: agora.getMonth() + 1 },
        },
      }),
    ]);
    return {
      valorDefinidoCentavos:
        mensalidade?.valorCentavos ?? VALOR_MENSALIDADE_CENTAVOS,
      status: pagamento?.status ?? "PENDENTE",
      motivoRecusa: pagamento?.motivoRecusa ?? null,
      comprovanteRef:
        pagamento?.comprovanteRef &&
        referenciaComprovanteValida(pagamento.comprovanteRef)
          ? pagamento.comprovanteRef
          : null,
      demonstracao: false,
      semCasal: false,
    };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemoComprovante(sessao.casalId);
    return {
      ...estado,
      valorDefinidoCentavos: VALOR_MENSALIDADE_CENTAVOS,
      demonstracao: true,
      semCasal: false,
    };
  }
  return {
    valorDefinidoCentavos: VALOR_MENSALIDADE_CENTAVOS,
    status: "PENDENTE",
    motivoRecusa: null,
    comprovanteRef: null,
    demonstracao: false,
    semCasal: false,
  };
}

/* ---------------- Envio ---------------- */

export type ResultadoEnvio =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

export async function enviarComprovanteDoCasal(
  sessao: Sessao,
  bytes: Uint8Array,
  valorDigitadoCentavos: number | null = VALOR_MENSALIDADE_CENTAVOS,
): Promise<ResultadoEnvio> {
  if (!sessao.casalId) {
    return {
      ok: false,
      erro: "Você está como administrador, sem casal vinculado. Quem envia o comprovante é o casal.",
    };
  }

  const validacao = validarComprovante(bytes);
  if (!validacao.ok) return { ok: false, erro: validacao.erro };

  // v2: input de valor com alerta acima/abaixo; só aceita o definido.
  const comparacao = compararValorPix(
    valorDigitadoCentavos,
    VALOR_MENSALIDADE_CENTAVOS,
  );
  if (!process.env.DATABASE_URL && comparacao !== "IGUAL") {
    return {
      ok: false,
      erro: mensagemValorPix(
        comparacao,
        formatarReais(VALOR_MENSALIDADE_CENTAVOS),
      ),
    };
  }

  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;

  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const mensalidade = await prisma.mensalidade.upsert({
      where: { ano_mes: { ano, mes } },
      update: {},
      create: { ano, mes, valorCentavos: VALOR_MENSALIDADE_CENTAVOS },
    });
    const comparacaoBanco = compararValorPix(
      valorDigitadoCentavos,
      mensalidade.valorCentavos,
    );
    if (comparacaoBanco !== "IGUAL") {
      return {
        ok: false,
        erro: mensagemValorPix(
          comparacaoBanco,
          formatarReais(mensalidade.valorCentavos),
        ),
      };
    }
    const atual = await prisma.pagamento.upsert({
      where: {
        casalId_mensalidadeId: {
          casalId: sessao.casalId,
          mensalidadeId: mensalidade.id,
        },
      },
      update: {},
      create: {
        casalId: sessao.casalId,
        mensalidadeId: mensalidade.id,
        valorCentavos: mensalidade.valorCentavos,
      },
    });

    const ref = nomeSeguroComprovante(randomUUID(), validacao.tipo);
    let atualizado;
    try {
      // Regra pura decide a transição (bloqueia CONFIRMADO, mantém
      // motivo da recusa anterior até a nova decisão).
      atualizado = enviarComprovante(atual, ref);
    } catch {
      return {
        ok: false,
        erro: "Seu pagamento deste mês já foi confirmado. Não precisa enviar outro comprovante.",
      };
    }

    await salvarComprovante(bytes, ref, validacao.mime);
    try {
      await prisma.pagamento.update({
        where: { id: atual.id },
        data: {
          status: atualizado.status,
          comprovanteRef: ref,
          motivoRecusa: atualizado.motivoRecusa ?? null,
          enviadoEm: agora,
        },
      });
    } catch (erro) {
      await apagarArquivo(ref);
      throw erro;
    }
    if (atual.comprovanteRef && atual.comprovanteRef !== ref) {
      await apagarArquivo(atual.comprovanteRef);
    }
  } else if (demoDevAtivo()) {
    const estado = estadoDemoComprovante(sessao.casalId);
    const ref = nomeSeguroComprovante(randomUUID(), validacao.tipo);
    let atualizado;
    try {
      atualizado = enviarComprovante(
        {
          id: "demo-pagamento",
          casalId: sessao.casalId,
          status: estado.status,
          valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
          motivoRecusa: estado.motivoRecusa,
          comprovanteRef: estado.comprovanteRef,
        },
        ref,
      );
    } catch {
      return {
        ok: false,
        erro: "Seu pagamento deste mês já foi confirmado. Não precisa enviar outro comprovante.",
      };
    }
    await salvarComprovante(bytes, ref, validacao.mime);
    const refAnterior = estado.comprovanteRef;
    estado.status = atualizado.status;
    estado.comprovanteRef = ref;
    estado.motivoRecusa = atualizado.motivoRecusa ?? null;
    estado.enviadoEm = agora;
    estado.confirmadoEm = null;
    estado.confirmadoPorNome = null;
    if (refAnterior && refAnterior !== ref) {
      await apagarArquivo(refAnterior);
    }
  } else {
    return {
      ok: false,
      erro: "O envio ainda não está disponível. Fale com o administrador do grupo.",
    };
  }

  return {
    ok: true,
    mensagem:
      "Comprovante enviado! Seu status agora é aguardando confirmação. O saldo do grupo só muda quando o administrador confirmar.",
  };
}

/* ---------------- Leitura protegida ---------------- */

export interface ArquivoComprovante {
  bytes: Uint8Array;
  mime: string;
}

/**
 * Só o próprio casal e o admin leem o comprovante. Para qualquer
 * outro, devolve null (a rota responde 404, sem revelar que existe).
 */
export async function lerComprovanteProtegido(
  sessao: Sessao,
  ref: string,
): Promise<ArquivoComprovante | null> {
  if (!referenciaComprovanteValida(ref)) return null;
  const tipo = tipoDaReferencia(ref);
  if (!tipo) return null;

  let donoCasalId: string | null = null;
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const pagamento = await prisma.pagamento.findFirst({
      where: { comprovanteRef: ref },
      select: { casalId: true },
    });
    donoCasalId = pagamento?.casalId ?? null;
  } else if (demoDevAtivo()) {
    donoCasalId = donoDemoDaReferencia(ref);
  }
  if (!donoCasalId) return null;

  const pode = podeAcessarPagamento(
    sessao.casalId ?? "",
    {
      id: ref,
      casalId: donoCasalId,
      status: "AGUARDANDO",
      valorCentavos: VALOR_MENSALIDADE_CENTAVOS,
    },
    sessao.perfil,
  );
  if (!pode) return null;

  const bytes = await lerComprovante(ref);
  return bytes ? { bytes, mime: MIME_COMPROVANTE[tipo] } : null;
}
