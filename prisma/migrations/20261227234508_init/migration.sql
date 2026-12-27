-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('ADMIN', 'CASAL');

-- CreateEnum
CREATE TYPE "StatusPagamento" AS ENUM ('PENDENTE', 'AGUARDANDO', 'CONFIRMADO', 'RECUSADO');

-- CreateEnum
CREATE TYPE "StatusCestaLanche" AS ENUM ('RASCUNHO', 'PUBLICADA');

-- CreateEnum
CREATE TYPE "TipoChavePix" AS ENUM ('CPF_CNPJ', 'EMAIL', 'TELEFONE', 'ALEATORIA');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL,
    "primeiroAcesso" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Casal" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "usuarioId" TEXT NOT NULL,
    "nomeUsuario" TEXT,
    "nomeConjuge" TEXT,
    "fotoUsuarioRef" TEXT,
    "fotoConjugeRef" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Casal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mensalidade" (
    "id" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "valorCentavos" INTEGER NOT NULL DEFAULT 5000,

    CONSTRAINT "Mensalidade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL,
    "casalId" TEXT NOT NULL,
    "mensalidadeId" TEXT NOT NULL,
    "status" "StatusPagamento" NOT NULL DEFAULT 'PENDENTE',
    "valorCentavos" INTEGER NOT NULL DEFAULT 5000,
    "comprovanteRef" TEXT,
    "motivoRecusa" TEXT,
    "enviadoEm" TIMESTAMP(3),
    "confirmadoEm" TIMESTAMP(3),
    "confirmadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Despesa" (
    "id" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "dataPagamento" TIMESTAMP(3) NOT NULL,
    "lancadoPorId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Despesa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnotacaoLanche" (
    "id" TEXT NOT NULL,
    "casalId" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnotacaoLanche_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CestaLanche" (
    "id" TEXT NOT NULL,
    "casalId" TEXT NOT NULL,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "status" "StatusCestaLanche" NOT NULL DEFAULT 'RASCUNHO',
    "publicadaEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CestaLanche_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemCestaLanche" (
    "id" TEXT NOT NULL,
    "cestaId" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ItemCestaLanche_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MensagemAlergia" (
    "id" TEXT NOT NULL,
    "cestaId" TEXT NOT NULL,
    "casalRemetenteId" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MensagemAlergia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notificacao" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "href" TEXT,
    "casalId" TEXT,
    "perfilDestino" "Perfil",
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notificacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificacaoLeitura" (
    "id" TEXT NOT NULL,
    "notificacaoId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "lidaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificacaoLeitura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EscalaLanche" (
    "id" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "casalId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EscalaLanche_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoConta" (
    "id" TEXT NOT NULL DEFAULT 'unica',
    "chavePix" TEXT NOT NULL,
    "tipoChave" "TipoChavePix" NOT NULL,
    "nomeRecebedor" TEXT NOT NULL,
    "banco" TEXT NOT NULL,
    "agencia" TEXT,
    "conta" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoConta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Casal_usuarioId_key" ON "Casal"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Mensalidade_ano_mes_key" ON "Mensalidade"("ano", "mes");

-- CreateIndex
CREATE INDEX "Pagamento_status_idx" ON "Pagamento"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Pagamento_casalId_mensalidadeId_key" ON "Pagamento"("casalId", "mensalidadeId");

-- CreateIndex
CREATE INDEX "Despesa_ano_mes_idx" ON "Despesa"("ano", "mes");

-- CreateIndex
CREATE UNIQUE INDEX "AnotacaoLanche_casalId_ano_mes_key" ON "AnotacaoLanche"("casalId", "ano", "mes");

-- CreateIndex
CREATE INDEX "CestaLanche_ano_mes_status_idx" ON "CestaLanche"("ano", "mes", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CestaLanche_casalId_ano_mes_key" ON "CestaLanche"("casalId", "ano", "mes");

-- CreateIndex
CREATE INDEX "MensagemAlergia_cestaId_idx" ON "MensagemAlergia"("cestaId");

-- CreateIndex
CREATE INDEX "Notificacao_casalId_criadoEm_idx" ON "Notificacao"("casalId", "criadoEm");

-- CreateIndex
CREATE INDEX "Notificacao_perfilDestino_criadoEm_idx" ON "Notificacao"("perfilDestino", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "NotificacaoLeitura_notificacaoId_usuarioId_key" ON "NotificacaoLeitura"("notificacaoId", "usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "EscalaLanche_data_key" ON "EscalaLanche"("data");

-- AddForeignKey
ALTER TABLE "Casal" ADD CONSTRAINT "Casal_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_casalId_fkey" FOREIGN KEY ("casalId") REFERENCES "Casal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_mensalidadeId_fkey" FOREIGN KEY ("mensalidadeId") REFERENCES "Mensalidade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_confirmadoPorId_fkey" FOREIGN KEY ("confirmadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Despesa" ADD CONSTRAINT "Despesa_lancadoPorId_fkey" FOREIGN KEY ("lancadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnotacaoLanche" ADD CONSTRAINT "AnotacaoLanche_casalId_fkey" FOREIGN KEY ("casalId") REFERENCES "Casal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CestaLanche" ADD CONSTRAINT "CestaLanche_casalId_fkey" FOREIGN KEY ("casalId") REFERENCES "Casal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemCestaLanche" ADD CONSTRAINT "ItemCestaLanche_cestaId_fkey" FOREIGN KEY ("cestaId") REFERENCES "CestaLanche"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemAlergia" ADD CONSTRAINT "MensagemAlergia_cestaId_fkey" FOREIGN KEY ("cestaId") REFERENCES "CestaLanche"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemAlergia" ADD CONSTRAINT "MensagemAlergia_casalRemetenteId_fkey" FOREIGN KEY ("casalRemetenteId") REFERENCES "Casal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notificacao" ADD CONSTRAINT "Notificacao_casalId_fkey" FOREIGN KEY ("casalId") REFERENCES "Casal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificacaoLeitura" ADD CONSTRAINT "NotificacaoLeitura_notificacaoId_fkey" FOREIGN KEY ("notificacaoId") REFERENCES "Notificacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificacaoLeitura" ADD CONSTRAINT "NotificacaoLeitura_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalaLanche" ADD CONSTRAINT "EscalaLanche_casalId_fkey" FOREIGN KEY ("casalId") REFERENCES "Casal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
