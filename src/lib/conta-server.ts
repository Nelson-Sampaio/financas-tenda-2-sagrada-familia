/**
 * Conta recebedora no servidor: Prisma quando há DATABASE_URL;
 * sem banco e fora de produção, demonstração fictícia em memória.
 * Só o admin salva; o casal só lê para depositar.
 * Nunca importar em componente cliente.
 */
import { demoDevAtivo } from "./auth-server";
import {
  validarContaRecebedora,
  type ContaRecebedora,
} from "./conta-recebedora";
import { estadoDemo } from "./demo-server";

export async function carregarContaRecebedora(): Promise<ContaRecebedora | null> {
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const registro = await prismaV2().configuracaoConta.findUnique({
      where: { id: "unica" },
    });
    if (!registro) return null;
    const r = registro as ContaRecebedora;
    return {
      chavePix: r.chavePix,
      tipoChave: r.tipoChave,
      nomeRecebedor: r.nomeRecebedor,
      banco: r.banco,
      agencia: r.agencia ?? null,
      conta: r.conta ?? null,
    };
  }
  if (demoDevAtivo()) return estadoDemo().contaRecebedora;
  return null;
}

export type ResultadoSalvarConta =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

export async function salvarContaRecebedora(entrada: {
  chavePix: string;
  tipoChave: string;
  nomeRecebedor: string;
  banco: string;
  agencia: string;
  conta: string;
}): Promise<ResultadoSalvarConta> {
  const validacao = validarContaRecebedora(entrada);
  if (!validacao.ok) return validacao;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().configuracaoConta.upsert({
      where: { id: "unica" },
      update: validacao.conta,
      create: { id: "unica", ...validacao.conta },
    });
    return { ok: true, mensagem: "Conta recebedora salva." };
  }
  if (demoDevAtivo()) {
    estadoDemo().contaRecebedora = validacao.conta;
    return { ok: true, mensagem: "Conta recebedora salva." };
  }
  return {
    ok: false,
    erro: "A configuração ainda não está disponível. Configure o banco de dados.",
  };
}
