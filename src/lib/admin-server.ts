/**
 * Área do administrador no servidor (Bloco 6): Prisma quando há
 * DATABASE_URL; sem banco e fora de produção, demonstração fictícia
 * compartilhada (demo-server) que reflete no painel do casal.
 * Nunca importar em componente cliente. Só admin chama estas funções
 * (as páginas/actions conferem a sessão antes).
 */
import { hashSenha, type Sessao } from "./auth";
import { demoDevAtivo } from "./auth-server";
import {
  contarPorStatus,
  validarCadastroCasal,
  validarLancamentoDespesa,
  type ContadoresMes,
} from "./admin";
import { estadoDemo, pagamentoDemoDoCasal } from "./demo-server";
import { resumirMes, type ResumoMes } from "./painel";
import { criarNotificacoes } from "./notificacoes-server";
import {
  VALOR_MENSALIDADE_CENTAVOS,
  confirmarPagamento,
  recusarPagamento,
  type StatusPagamento,
} from "./regras";

export interface PagamentoAdmin {
  pagamentoId: string;
  casalId: string;
  casalNome: string;
  casalEmail: string;
  casalAtivo: boolean;
  status: StatusPagamento;
  valorCentavos: number;
  motivoRecusa: string | null;
  comprovanteRef: string | null;
  enviadoEm: Date | null;
  confirmadoEm: Date | null;
  confirmadoPorNome: string | null;
}

export interface DespesaAdmin {
  id: string;
  descricao: string;
  valorCentavos: number;
  dataPagamento: Date;
  lancadoPorNome: string | null;
}

export interface VisaoAdmin {
  ano: number;
  mes: number;
  demonstracao: boolean;
  resumo: ResumoMes;
  contadores: ContadoresMes;
  aguardando: PagamentoAdmin[];
  casais: PagamentoAdmin[];
  despesas: DespesaAdmin[];
}

export type ResultadoAdmin =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

const SEM_BANCO: ResultadoAdmin = {
  ok: false,
  erro: "A administração ainda não está disponível. Configure o banco de dados.",
};

function montarVisao(
  ano: number,
  mes: number,
  demonstracao: boolean,
  casais: PagamentoAdmin[],
  despesas: DespesaAdmin[],
): VisaoAdmin {
  const pagamentos = casais.map((c) => ({
    id: c.pagamentoId,
    casalId: c.casalId,
    status: c.status,
    valorCentavos: c.valorCentavos,
    motivoRecusa: c.motivoRecusa,
    comprovanteRef: c.comprovanteRef,
  }));
  const casaisLike = casais.map((c) => ({
    id: c.casalId,
    nome: c.casalNome,
    ativo: c.casalAtivo,
    email: c.casalEmail,
  }));
  return {
    ano,
    mes,
    demonstracao,
    resumo: resumirMes(null, pagamentos, despesas, casaisLike),
    contadores: contarPorStatus(
      casaisLike,
      new Map(casais.map((c) => [c.casalId, c.status])),
    ),
    aguardando: casais
      .filter((c) => c.casalAtivo && c.status === "AGUARDANDO")
      .sort(
        (a, b) =>
          (a.enviadoEm?.getTime() ?? 0) - (b.enviadoEm?.getTime() ?? 0),
      ),
    casais: [...casais].sort((a, b) =>
      a.casalNome.localeCompare(b.casalNome, "pt-BR"),
    ),
    despesas: [...despesas].sort(
      (a, b) => b.dataPagamento.getTime() - a.dataPagamento.getTime(),
    ),
  };
}

function visaoDemo(agora: Date): VisaoAdmin {
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  const estado = estadoDemo();
  const casais = estado.casais.map((casal) => {
    const p = pagamentoDemoDoCasal(casal.id);
    return {
      pagamentoId: p.id,
      casalId: casal.id,
      casalNome: casal.nome,
      casalEmail: casal.email,
      casalAtivo: casal.ativo,
      status: p.status,
      valorCentavos: p.valorCentavos,
      motivoRecusa: p.motivoRecusa,
      comprovanteRef: p.comprovanteRef,
      enviadoEm: p.enviadoEm,
      confirmadoEm: p.confirmadoEm,
      confirmadoPorNome: p.confirmadoPorNome,
    };
  });
  return montarVisao(
    ano,
    mes,
    true,
    casais,
    estado.despesas.filter((d) => d.ano === ano && d.mes === mes),
  );
}

async function visaoBanco(agora: Date): Promise<VisaoAdmin> {
  const { prisma } = await import("./prisma");
  const ano = agora.getFullYear();
  const mes = agora.getMonth() + 1;
  const [mensalidade, casaisBanco, despesasBanco] = await Promise.all([
    prisma.mensalidade.findUnique({
      where: { ano_mes: { ano, mes } },
      include: { pagamentos: { include: { confirmadoPor: true } } },
    }),
    prisma.casal.findMany({ include: { usuario: true } }),
    prisma.despesa.findMany({
      where: { ano, mes },
      include: { lancadoPor: true },
      orderBy: { dataPagamento: "desc" },
    }),
  ]);
  type PagamentoBanco = {
    id: string;
    casalId: string;
    status: StatusPagamento;
    valorCentavos: number;
    motivoRecusa: string | null;
    comprovanteRef: string | null;
    enviadoEm: Date | null;
    confirmadoEm: Date | null;
    confirmadoPor: { nome: string } | null;
  };
  const porCasal = new Map(
    ((mensalidade?.pagamentos ?? []) as PagamentoBanco[]).map((p) => [
      p.casalId,
      p,
    ]),
  );
  const casais = (
    casaisBanco as {
      id: string;
      nome: string;
      ativo: boolean;
      usuario: { email: string };
    }[]
  ).map((casal) => {
    const p = porCasal.get(casal.id);
    return {
      pagamentoId: p?.id ?? "",
      casalId: casal.id,
      casalNome: casal.nome,
      casalEmail: casal.usuario.email,
      casalAtivo: casal.ativo,
      status: p?.status ?? ("PENDENTE" as StatusPagamento),
      valorCentavos: p?.valorCentavos ?? VALOR_MENSALIDADE_CENTAVOS,
      motivoRecusa: p?.motivoRecusa ?? null,
      comprovanteRef: p?.comprovanteRef ?? null,
      enviadoEm: p?.enviadoEm ?? null,
      confirmadoEm: p?.confirmadoEm ?? null,
      confirmadoPorNome: p?.confirmadoPor?.nome ?? null,
    };
  });
  const despesas = (
    despesasBanco as {
      id: string;
      descricao: string;
      valorCentavos: number;
      dataPagamento: Date;
      lancadoPor: { nome: string } | null;
    }[]
  ).map((d) => ({
    id: d.id,
    descricao: d.descricao,
    valorCentavos: d.valorCentavos,
    dataPagamento: d.dataPagamento,
    lancadoPorNome: d.lancadoPor?.nome ?? null,
  }));
  return montarVisao(ano, mes, false, casais, despesas);
}

export async function carregarVisaoAdmin(): Promise<VisaoAdmin> {
  const agora = new Date();
  if (process.env.DATABASE_URL) return visaoBanco(agora);
  if (demoDevAtivo()) return visaoDemo(agora);
  return montarVisao(agora.getFullYear(), agora.getMonth() + 1, false, [], []);
}

/* ---------------- Confirmar / recusar ---------------- */

export async function confirmarPagamentoAdmin(
  sessao: Sessao,
  casalId: string,
): Promise<ResultadoAdmin> {
  const agora = new Date();
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const mensalidade = await prisma.mensalidade.findUnique({
      where: {
        ano_mes: { ano: agora.getFullYear(), mes: agora.getMonth() + 1 },
      },
    });
    if (!mensalidade) return { ok: false, erro: "Mensalidade do mês não encontrada." };
    const atual = await prisma.pagamento.findUnique({
      where: {
        casalId_mensalidadeId: { casalId, mensalidadeId: mensalidade.id },
      },
    });
    if (!atual) return { ok: false, erro: "Pagamento não encontrado." };
    if (atual.status === "CONFIRMADO") {
      return { ok: true, mensagem: "Pagamento já estava confirmado. O saldo não mudou de novo." };
    }
    if (atual.status !== "AGUARDANDO") {
      return { ok: false, erro: "Só dá para confirmar comprovante aguardando confirmação." };
    }
    const confirmado = confirmarPagamento(atual);
    // updateMany com status AGUARDANDO: confirmar duas vezes (ou dois
    // admins ao mesmo tempo) entra no saldo uma vez só.
    const resultado = await prisma.pagamento.updateMany({
      where: { id: atual.id, status: "AGUARDANDO" },
      data: {
        status: confirmado.status,
        motivoRecusa: null,
        confirmadoEm: agora,
        confirmadoPorId: sessao.usuarioId,
      },
    });
    if (resultado.count === 0) {
      return { ok: true, mensagem: "Pagamento já estava confirmado. O saldo não mudou de novo." };
    }
    await criarNotificacoes([{
      tipo: "PAGAMENTO_CONFIRMADO",
      titulo: "Pagamento confirmado",
      texto: "Seu comprovante foi confirmado pelo administrador e entrou no saldo do grupo.",
      href: "/painel/historico",
      casalId,
    }]);
    return { ok: true, mensagem: "Pagamento confirmado! Entrou no saldo do grupo." };
  }
  if (demoDevAtivo()) {
    const pagamento = pagamentoDemoDoCasal(casalId);
    if (pagamento.status === "CONFIRMADO") {
      return { ok: true, mensagem: "Pagamento já estava confirmado. O saldo não mudou de novo." };
    }
    if (pagamento.status !== "AGUARDANDO") {
      return { ok: false, erro: "Só dá para confirmar comprovante aguardando confirmação." };
    }
    const confirmado = confirmarPagamento(pagamento);
    pagamento.status = confirmado.status;
    pagamento.motivoRecusa = null;
    pagamento.confirmadoEm = agora;
    pagamento.confirmadoPorNome = sessao.nome;
    await criarNotificacoes([{
      tipo: "PAGAMENTO_CONFIRMADO",
      titulo: "Pagamento confirmado",
      texto: "Seu comprovante foi confirmado pelo administrador e entrou no saldo do grupo.",
      href: "/painel/historico",
      casalId,
    }]);
    return { ok: true, mensagem: "Pagamento confirmado! Entrou no saldo do grupo." };
  }
  return SEM_BANCO;
}

export async function recusarPagamentoAdmin(
  casalId: string,
  motivo: string,
): Promise<ResultadoAdmin> {
  if (!motivo.trim()) {
    return { ok: false, erro: "Informe o motivo da recusa. O casal vai ver esse texto." };
  }
  const agora = new Date();
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const mensalidade = await prisma.mensalidade.findUnique({
      where: {
        ano_mes: { ano: agora.getFullYear(), mes: agora.getMonth() + 1 },
      },
    });
    if (!mensalidade) return { ok: false, erro: "Mensalidade do mês não encontrada." };
    const atual = await prisma.pagamento.findUnique({
      where: {
        casalId_mensalidadeId: { casalId, mensalidadeId: mensalidade.id },
      },
    });
    if (!atual) return { ok: false, erro: "Pagamento não encontrado." };
    if (atual.status !== "AGUARDANDO") {
      return { ok: false, erro: "Só dá para recusar comprovante aguardando confirmação." };
    }
    const recusado = recusarPagamento(atual, motivo);
    await prisma.pagamento.update({
      where: { id: atual.id },
      data: { status: recusado.status, motivoRecusa: recusado.motivoRecusa },
    });
    await criarNotificacoes([{
      tipo: "PAGAMENTO_RECUSADO",
      titulo: "Comprovante recusado",
      texto: `Motivo: ${recusado.motivoRecusa}. Envie um novo comprovante.`,
      href: "/painel/enviar-pix",
      casalId,
    }]);
    return { ok: true, mensagem: "Comprovante recusado. O casal vê o motivo e pode reenviar." };
  }
  if (demoDevAtivo()) {
    const pagamento = pagamentoDemoDoCasal(casalId);
    if (pagamento.status !== "AGUARDANDO") {
      return { ok: false, erro: "Só dá para recusar comprovante aguardando confirmação." };
    }
    const recusado = recusarPagamento(pagamento, motivo);
    pagamento.status = recusado.status;
    pagamento.motivoRecusa = recusado.motivoRecusa ?? null;
    await criarNotificacoes([{
      tipo: "PAGAMENTO_RECUSADO",
      titulo: "Comprovante recusado",
      texto: `Motivo: ${recusado.motivoRecusa}. Envie um novo comprovante.`,
      href: "/painel/enviar-pix",
      casalId,
    }]);
    return { ok: true, mensagem: "Comprovante recusado. O casal vê o motivo e pode reenviar." };
  }
  return SEM_BANCO;
}

/* ---------------- Cadastrar casal ---------------- */

export async function cadastrarCasalAdmin(entrada: {
  nome: string;
  email: string;
  senha: string;
  ativo: boolean;
}): Promise<ResultadoAdmin> {
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const usuarios = await prisma.usuario.findMany({
      select: { email: true },
    });
    const validacao = validarCadastroCasal(
      entrada,
      usuarios.map((u: { email: string }, i: number) => ({
        id: String(i),
        nome: "",
        ativo: true,
        email: u.email,
      })),
    );
    if (!validacao.ok) return validacao;
    const { nome, email, senha, ativo } = validacao.dados;
    try {
      await prisma.usuario.create({
        data: {
          nome,
          email,
          senhaHash: hashSenha(senha),
          perfil: "CASAL",
          casal: { create: { nome, ativo } },
        },
      });
    } catch {
      return { ok: false, erro: "Já existe um acesso com esse e-mail. Use outro e-mail para este casal." };
    }
    return { ok: true, mensagem: `Casal ${nome} cadastrado com acesso próprio.` };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const validacao = validarCadastroCasal(entrada, estado.casais, [
      "admin@exemplo.local",
    ]);
    if (!validacao.ok) return validacao;
    const { nome, email, senha, ativo } = validacao.dados;
    const id = `demo-casal-${estado.proximoId++}`;
    estado.casais.push({ id, nome, email, ativo, senhaHash: hashSenha(senha) });
    pagamentoDemoDoCasal(id);
    return { ok: true, mensagem: `Casal ${nome} cadastrado com acesso próprio.` };
  }
  return SEM_BANCO;
}

/* ---------------- Despesas ---------------- */

export async function lancarDespesaAdmin(
  sessao: Sessao,
  entrada: { descricao: string; valorTexto: string; dataTexto: string },
): Promise<ResultadoAdmin> {
  const validacao = validarLancamentoDespesa(entrada);
  if (!validacao.ok) return validacao;
  const dados = validacao.dados;
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    await prisma.despesa.create({
      data: {
        ano: dados.ano,
        mes: dados.mes,
        descricao: dados.descricao,
        valorCentavos: dados.valorCentavos,
        dataPagamento: dados.dataPagamento,
        lancadoPorId: sessao.usuarioId,
      },
    });
    return { ok: true, mensagem: "Despesa lançada. O saldo do grupo foi recalculado." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    estado.despesas.push({
      id: `demo-despesa-${estado.proximoId++}`,
      ano: dados.ano,
      mes: dados.mes,
      descricao: dados.descricao,
      valorCentavos: dados.valorCentavos,
      dataPagamento: dados.dataPagamento,
      lancadoPorNome: sessao.nome,
    });
    return { ok: true, mensagem: "Despesa lançada. O saldo do grupo foi recalculado." };
  }
  return SEM_BANCO;
}

export async function excluirDespesaAdmin(
  despesaId: string,
): Promise<ResultadoAdmin> {
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const resultado = await prisma.despesa.deleteMany({
      where: { id: despesaId },
    });
    if (resultado.count === 0) return { ok: false, erro: "Despesa não encontrada." };
    return { ok: true, mensagem: "Despesa excluída. O saldo do grupo foi recalculado." };
  }
  if (demoDevAtivo()) {
    const estado = estadoDemo();
    const indice = estado.despesas.findIndex((d) => d.id === despesaId);
    if (indice < 0) return { ok: false, erro: "Despesa não encontrada." };
    estado.despesas.splice(indice, 1);
    return { ok: true, mensagem: "Despesa excluída. O saldo do grupo foi recalculado." };
  }
  return SEM_BANCO;
}
