/**
 * Seed REAL de administradores (lançamento) — cria/atualiza só os
 * admins, nenhum casal fictício. Diferente de prisma/seed.ts, que é
 * demonstração de desenvolvimento e NUNCA deve rodar em produção.
 *
 * Uso (com DATABASE_URL do banco de produção no ambiente):
 *   ADMIN1_NOME="..." ADMIN1_EMAIL="..." ADMIN1_SENHA="..." \
 *   ADMIN2_NOME="..." ADMIN2_EMAIL="..." ADMIN2_SENHA="..." \
 *   npm run db:seed:admins
 *
 * As senhas vêm do ambiente, são gravadas só como hash scrypt e nunca
 * são impressas. Senha demo ou curta é recusada.
 */
import { PrismaClient } from "@prisma/client";
import { hashSenha } from "../src/lib/auth";

const prisma = new PrismaClient();

const SENHAS_PROIBIDAS = new Set(["admin123", "casal123", "123456", "senha123"]);

function adminDoAmbiente(prefixo: "ADMIN1" | "ADMIN2") {
  const nome = process.env[`${prefixo}_NOME`]?.trim();
  const email = process.env[`${prefixo}_EMAIL`]?.trim().toLowerCase();
  const senha = process.env[`${prefixo}_SENHA`];
  if (!nome && !email && !senha) return null;
  if (!nome || !email || !senha) {
    throw new Error(
      `${prefixo}: defina NOME, EMAIL e SENHA, ou nenhum dos três.`,
    );
  }
  if (!email.includes("@")) {
    throw new Error(`${prefixo}_EMAIL não parece um e-mail válido.`);
  }
  if (senha.length < 10 || SENHAS_PROIBIDAS.has(senha)) {
    throw new Error(
      `${prefixo}_SENHA fraca: use pelo menos 10 caracteres, nada de senha demo.`,
    );
  }
  return { nome, email, senha };
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não definida. Aponte para o banco real.");
  }
  const admins = [adminDoAmbiente("ADMIN1"), adminDoAmbiente("ADMIN2")].filter(
    (a) => a !== null,
  );
  if (admins.length === 0) {
    throw new Error(
      "Nenhum admin definido. Defina ADMIN1_NOME/EMAIL/SENHA (e ADMIN2_* para o segundo admin).",
    );
  }
  for (const admin of admins) {
    await prisma.usuario.upsert({
      where: { email: admin.email },
      update: { nome: admin.nome, perfil: "ADMIN", senhaHash: hashSenha(admin.senha) },
      create: {
        nome: admin.nome,
        email: admin.email,
        perfil: "ADMIN",
        senhaHash: hashSenha(admin.senha),
      },
    });
    console.log(`Admin pronto: ${admin.nome} <${admin.email}>`);
  }
  console.log(
    "Pronto. Entre com um admin e cadastre os casais em /admin/casais/novo.",
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
