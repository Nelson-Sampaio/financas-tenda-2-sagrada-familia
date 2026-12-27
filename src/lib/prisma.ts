import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Acesso tipado aos modelos da v2. O Prisma Client é regenerado no
 * install/deploy (postinstall); enquanto o client local é anterior
 * ao schema v2, estes acessores são descritos aqui para o TypeScript
 * conferir o uso sem depender da regeneração.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface PrismaV2 {
  cestaLanche: any;
  itemCestaLanche: any;
  mensagemAlergia: any;
  notificacao: any;
  notificacaoLeitura: any;
  casal: any;
  usuario: any;
  pagamento: any;
  mensalidade: any;
  despesa: any;
  escalaLanche: any;
  configuracaoConta: any;
}

export function prismaV2(): PrismaV2 {
  return prisma as unknown as PrismaV2;
}
