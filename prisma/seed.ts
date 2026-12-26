/**
 * Seed de DESENVOLVIMENTO — dados 100% fictícios, nenhum dado real.
 * Uso: npm run db:seed (exige DATABASE_URL de um PostgreSQL local/dev).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;

  // Admin fictício de desenvolvimento (senha real entra no Bloco 3, com hash).
  const admin = await prisma.usuario.upsert({
    where: { email: "admin@exemplo.local" },
    update: {},
    create: {
      nome: "Admin Exemplo (dev)",
      email: "admin@exemplo.local",
      senhaHash: "DEV_SEM_SENHA_REAL",
      perfil: "ADMIN",
    },
  });

  const mensalidade = await prisma.mensalidade.upsert({
    where: { ano_mes: { ano, mes } },
    update: {},
    create: { ano, mes, valorCentavos: 5000 },
  });

  const statusExemplo = [
    "CONFIRMADO",
    "CONFIRMADO",
    "AGUARDANDO",
    "PENDENTE",
    "RECUSADO",
  ] as const;

  for (let i = 1; i <= 5; i++) {
    const email = `casal${i}@exemplo.local`;
    const usuario = await prisma.usuario.upsert({
      where: { email },
      update: {},
      create: {
        nome: `Casal Exemplo ${i} (dev)`,
        email,
        senhaHash: "DEV_SEM_SENHA_REAL",
        perfil: "CASAL",
      },
    });
    const casal = await prisma.casal.upsert({
      where: { usuarioId: usuario.id },
      update: {},
      create: {
        nome: `Casal Exemplo ${i}`,
        usuarioId: usuario.id,
        ativo: true,
      },
    });
    const status = statusExemplo[i - 1];
    await prisma.pagamento.upsert({
      where: {
        casalId_mensalidadeId: {
          casalId: casal.id,
          mensalidadeId: mensalidade.id,
        },
      },
      update: {},
      create: {
        casalId: casal.id,
        mensalidadeId: mensalidade.id,
        status,
        valorCentavos: 5000,
        motivoRecusa:
          status === "RECUSADO" ? "Comprovante ilegível (exemplo)" : null,
        confirmadoEm: status === "CONFIRMADO" ? agora : null,
        confirmadoPorId: status === "CONFIRMADO" ? admin.id : null,
        enviadoEm: status === "PENDENTE" ? null : agora,
      },
    });
    if (i === 1) {
      await prisma.anotacaoLanche.upsert({
        where: { casalId_ano_mes: { casalId: casal.id, ano, mes } },
        update: {},
        create: { casalId: casal.id, ano, mes, texto: "bolo de cenoura (exemplo)" },
      });
    }
  }

  const despesaExistente = await prisma.despesa.findFirst({
    where: { ano, mes, descricao: "Babá — reunião do mês (exemplo)" },
  });
  if (!despesaExistente) {
    await prisma.despesa.create({
      data: {
        ano,
        mes,
        descricao: "Babá — reunião do mês (exemplo)",
        valorCentavos: 20000,
        dataPagamento: agora,
        lancadoPorId: admin.id,
      },
    });
  }

  console.log(
    `Seed dev pronto: mês ${mes}/${ano}, 5 casais fictícios, 1 despesa de babá fictícia.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
