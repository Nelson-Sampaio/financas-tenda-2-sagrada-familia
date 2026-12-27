/**
 * Área do administrador (Bloco 6) — validações e contadores puros.
 * Dinheiro em centavos; textos em pt-BR simples.
 */
import {
  emailJaUsado,
  type CasalLike,
  type StatusPagamento,
} from "./regras";

export interface ContadoresMes {
  pagos: number;
  aguardando: number;
  pendentes: number;
  recusados: number;
  ativos: number;
}

export function contarPorStatus(
  casais: { id: string; ativo: boolean }[],
  statusPorCasal: Map<string, StatusPagamento>,
): ContadoresMes {
  const contadores: ContadoresMes = {
    pagos: 0,
    aguardando: 0,
    pendentes: 0,
    recusados: 0,
    ativos: 0,
  };
  for (const casal of casais) {
    if (!casal.ativo) continue;
    contadores.ativos += 1;
    const status = statusPorCasal.get(casal.id) ?? "PENDENTE";
    if (status === "CONFIRMADO") contadores.pagos += 1;
    else if (status === "AGUARDANDO") contadores.aguardando += 1;
    else if (status === "RECUSADO") contadores.recusados += 1;
    else contadores.pendentes += 1;
  }
  return contadores;
}

/**
 * Converte valor digitado em reais ("200", "200,00", "1.234,56",
 * "R$ 50,00") para centavos inteiros. Null quando inválido.
 */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/R\$\s?/gi, "").trim();
  if (!limpo) return null;
  // pt-BR: ponto é milhar, vírgula é decimal.
  const normalizado = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : limpo;
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;
  const centavos = Math.round(Number(normalizado) * 100);
  return Number.isSafeInteger(centavos) ? centavos : null;
}

export type Validacao<T> = { ok: true; dados: T } | { ok: false; erro: string };

export interface CadastroCasal {
  nome: string;
  email: string;
  senha: string;
  ativo: boolean;
}

export function validarCadastroCasal(
  entrada: { nome: string; email: string; senha: string; ativo: boolean },
  casaisExistentes: CasalLike[],
  emailsReservados: string[] = [],
): Validacao<CadastroCasal> {
  const nome = entrada.nome.trim();
  const email = entrada.email.trim().toLowerCase();
  if (nome.length < 3) {
    return { ok: false, erro: "Informe o nome do casal (ex.: Maria e Carlos)." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, erro: "Informe um e-mail de acesso válido." };
  }
  if (
    emailJaUsado(email, casaisExistentes) ||
    emailsReservados.some((e) => e.trim().toLowerCase() === email)
  ) {
    return {
      ok: false,
      erro: "Já existe um acesso com esse e-mail. Use outro e-mail para este casal.",
    };
  }
  if (entrada.senha.length < 6) {
    return {
      ok: false,
      erro: "A senha inicial precisa ter pelo menos 6 caracteres.",
    };
  }
  return { ok: true, dados: { nome, email, senha: entrada.senha, ativo: entrada.ativo } };
}

export interface LancamentoDespesa {
  descricao: string;
  valorCentavos: number;
  dataPagamento: Date;
  ano: number;
  mes: number;
}

export function validarLancamentoDespesa(entrada: {
  descricao: string;
  valorTexto: string;
  dataTexto: string;
  /** "YYYY-MM" do input de mês de referência (v2); vazio usa a data */
  mesReferenciaTexto?: string;
}): Validacao<LancamentoDespesa> {
  const descricao = entrada.descricao.trim();
  if (!descricao) {
    return { ok: false, erro: "Informe a descrição da despesa (ex.: Babá — reuniões do mês)." };
  }
  const valorCentavos = reaisParaCentavos(entrada.valorTexto);
  if (valorCentavos === null || valorCentavos <= 0) {
    return { ok: false, erro: "Informe um valor maior que zero (ex.: 200,00)." };
  }
  const data = new Date(`${entrada.dataTexto}T12:00:00`);
  if (!entrada.dataTexto || Number.isNaN(data.getTime())) {
    return { ok: false, erro: "Informe a data do pagamento." };
  }
  let ano = data.getFullYear();
  let mes = data.getMonth() + 1;
  const ref = entrada.mesReferenciaTexto?.trim();
  if (ref) {
    const casamento = /^(\d{4})-(\d{2})$/.exec(ref);
    const mesRef = casamento ? Number(casamento[2]) : 0;
    if (!casamento || mesRef < 1 || mesRef > 12) {
      return { ok: false, erro: "Informe o mês de referência da despesa." };
    }
    ano = Number(casamento[1]);
    mes = mesRef;
  }
  return {
    ok: true,
    dados: { descricao, valorCentavos, dataPagamento: data, ano, mes },
  };
}

export function filtrarCasais<T extends { nome: string; email: string }>(
  casais: T[],
  busca: string,
): T[] {
  const termo = busca.trim().toLowerCase();
  if (!termo) return casais;
  return casais.filter(
    (c) =>
      c.nome.toLowerCase().includes(termo) ||
      c.email.toLowerCase().includes(termo),
  );
}

export function iniciais(nome: string): string {
  const partes = nome.replace(/\(.*?\)/g, "").trim().split(/\s+e\s+|\s+/);
  return partes
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
