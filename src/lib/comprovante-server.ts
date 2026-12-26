/**
 * Envio e leitura do comprovante Pix no servidor (Bloco 5).
 * Arquivo fica FORA da pasta pública (`.data/comprovantes/`, ou
 * COMPROVANTES_DIR em produção), com nome aleatório gerado aqui e
 * acesso só pela rota protegida /api/comprovante/[ref], que confere
 * sessão e dono. Nunca importar em componente cliente.
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { demoDevAtivo } from "./auth-server";
import type { Sessao } from "./auth";
import {
  MIME_COMPROVANTE,
  nomeSeguroComprovante,
  referenciaComprovanteValida,
  tipoDaReferencia,
  validarComprovante,
} from "./comprovante";
import {
  VALOR_MENSALIDADE_CENTAVOS,
  enviarComprovante,
  podeAcessarPagamento,
  type StatusPagamento,
} from "./regras";

function pastaComprovantes(): string {
  return (
    process.env.COMPROVANTES_DIR ??
    path.join(process.cwd(), ".data", "comprovantes")
  );
}

async function salvarArquivo(bytes: Uint8Array, ref: string): Promise<void> {
  const pasta = pastaComprovantes();
  await mkdir(/*turbopackIgnore: true*/ pasta, { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ path.join(pasta, ref), bytes);
}

async function apagarArquivo(ref: string | null): Promise<void> {
  if (!ref || !referenciaComprovanteValida(ref)) return;
  await unlink(/*turbopackIgnore: true*/ path.join(pastaComprovantes(), ref)).catch(() => undefined);
}

/* ---------------- Demonstração de desenvolvimento ----------------
 * Sem banco e fora de produção: estado em memória do processo,
 * claramente fictício, só para o fluxo ser testável de ponta a
 * ponta. Reiniciar o servidor volta ao estado inicial. */

export interface EstadoDemoComprovante {
  status: StatusPagamento;
  comprovanteRef: string | null;
  motivoRecusa: string | null;
  enviadoEm: Date | null;
}

const globalDemo = globalThis as unknown as {
  demoComprovantes: Map<string, EstadoDemoComprovante> | undefined;
};

function mapaDemo(): Map<string, EstadoDemoComprovante> {
  globalDemo.demoComprovantes ??= new Map();
  return globalDemo.demoComprovantes;
}

/** Estado demo do casal; o inicial espelha a tela 02 (AGUARDANDO). */
export function estadoDemoComprovante(
  casalId: string,
): EstadoDemoComprovante {
  const mapa = mapaDemo();
  let estado = mapa.get(casalId);
  if (!estado) {
    estado = {
      status: "AGUARDANDO",
      comprovanteRef: null,
      motivoRecusa: null,
      enviadoEm: null,
    };
    mapa.set(casalId, estado);
  }
  return estado;
}

function donoDemoDaReferencia(ref: string): string | null {
  for (const [casalId, estado] of mapaDemo()) {
    if (estado.comprovanteRef === ref) return casalId;
  }
  return null;
}

/* ---------------- Estado atual para a tela ---------------- */

export interface EstadoEnvio {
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
    const pagamento = await prisma.pagamento.findFirst({
      where: {
        casalId: sessao.casalId,
        mensalidade: { ano: agora.getFullYear(), mes: agora.getMonth() + 1 },
      },
    });
    return {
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
    return { ...estado, demonstracao: true, semCasal: false };
  }
  return {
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
): Promise<ResultadoEnvio> {
  if (!sessao.casalId) {
    return {
      ok: false,
      erro: "Você está como administrador, sem casal vinculado. Quem envia o comprovante é o casal.",
    };
  }

  const validacao = validarComprovante(bytes);
  if (!validacao.ok) return { ok: false, erro: validacao.erro };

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

    await salvarArquivo(bytes, ref);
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
    await salvarArquivo(bytes, ref);
    const refAnterior = estado.comprovanteRef;
    estado.status = atualizado.status;
    estado.comprovanteRef = ref;
    estado.motivoRecusa = atualizado.motivoRecusa ?? null;
    estado.enviadoEm = agora;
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

  try {
    const bytes = await readFile(
      /*turbopackIgnore: true*/ path.join(pastaComprovantes(), ref),
    );
    return { bytes: new Uint8Array(bytes), mime: MIME_COMPROVANTE[tipo] };
  } catch {
    return null;
  }
}
