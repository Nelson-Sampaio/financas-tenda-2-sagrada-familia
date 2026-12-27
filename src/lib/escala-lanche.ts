/**
 * Escala do lanche (27/12/2026): o admin define qual casal leva o
 * lanche em cada reunião de quarta-feira, mês a mês, em rodízio.
 * Casais não veem a lista completa — só a notificação na semana
 * da vez deles (seg/ter/qua). Funções puras, datas como ISO
 * "AAAA-MM-DD" para não depender de fuso.
 */

export interface AtribuicaoEscala {
  /** data da reunião (quarta-feira), ISO AAAA-MM-DD */
  data: string;
  casalId: string;
}

function iso(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** Dia da semana de uma data ISO: 0=domingo … 3=quarta … 6=sábado. */
export function diaSemanaIso(dataIso: string): number {
  const [ano, mes, dia] = dataIso.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
}

export function ehQuartaFeira(dataIso: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dataIso) && diaSemanaIso(dataIso) === 3;
}

/** Todas as quartas-feiras do mês (4 ou 5, conforme o calendário). */
export function quartasDoMes(ano: number, mes: number): string[] {
  const datas: string[] = [];
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  for (let dia = 1; dia <= ultimoDia; dia++) {
    const data = iso(ano, mes, dia);
    if (diaSemanaIso(data) === 3) datas.push(data);
  }
  return datas;
}

export function isoDeDataLocal(data: Date): string {
  return iso(data.getFullYear(), data.getMonth() + 1, data.getDate());
}

/**
 * Quarta-feira da semana de uma data (semana segunda–domingo).
 * Segunda → +2 dias; terça → +1; quarta → ela mesma.
 */
export function quartaDaSemana(data: Date): string {
  const diaSemana = data.getDay(); // 0=domingo … 6=sábado
  const deslocamento = 3 - diaSemana;
  const quarta = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate() + deslocamento,
  );
  return isoDeDataLocal(quarta);
}

/**
 * Preenchimento automático em rodízio das datas vazias de um mês.
 * Escolhe, para cada data em ordem, o casal ativo cuja última vez
 * na escala é a mais antiga (quem nunca foi, primeiro; empate pela
 * ordem da lista de casais). Assim ninguém repete antes de todos
 * passarem — janeiro, fevereiro e assim sucessivamente — e o admin
 * pode ajustar manualmente depois. Datas já atribuídas não mudam.
 */
export function preencherRodizio(entrada: {
  /** quartas do mês, em ordem */
  datas: string[];
  /** casais ativos, na ordem de cadastro */
  casaisAtivosIds: string[];
  /** escala existente (histórico + mês), para saber quem já foi */
  existentes: AtribuicaoEscala[];
}): AtribuicaoEscala[] {
  const { datas, casaisAtivosIds, existentes } = entrada;
  if (casaisAtivosIds.length === 0) return [];
  const ocupadas = new Set(existentes.map((a) => a.data));
  const ultimaVez = new Map<string, string>();
  for (const atribuicao of existentes) {
    const atual = ultimaVez.get(atribuicao.casalId);
    if (!atual || atribuicao.data > atual) {
      ultimaVez.set(atribuicao.casalId, atribuicao.data);
    }
  }
  const novas: AtribuicaoEscala[] = [];
  for (const data of datas) {
    if (ocupadas.has(data)) continue;
    let escolhido = casaisAtivosIds[0];
    for (const casalId of casaisAtivosIds) {
      const vez = ultimaVez.get(casalId) ?? "";
      const vezEscolhido = ultimaVez.get(escolhido) ?? "";
      if (vez < vezEscolhido) escolhido = casalId;
    }
    novas.push({ data, casalId: escolhido });
    ultimaVez.set(escolhido, data);
  }
  return novas;
}
