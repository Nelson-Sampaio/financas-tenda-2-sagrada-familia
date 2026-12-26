/**
 * Lanche da reunião (Bloco 7) — funções puras/testáveis.
 * Regra inegociável: lanche é livre escolha e pessoal, cada casal
 * define o que vai levar, combinado por fora. Sem preço, carrinho,
 * cobrança, vaquinha, confirmação ou mistura com o saldo.
 */
import { saldoComLanches, type AnotacaoLancheLike } from "./regras";

export const LIMITE_TEXTO_LANCHE = 120;

export const AVISO_LANCHE =
  "O lanche é combinado por fora e não entra no valor do grupo. O arrecadado é só para a babá e necessidades de todos.";

export const CATEGORIAS_LANCHE = [
  { rotulo: "Salgados", icone: "🥐", fundo: "bg-orange-100" },
  { rotulo: "Doces", icone: "🍰", fundo: "bg-pink-100" },
  { rotulo: "Frutas", icone: "🍒", fundo: "bg-emerald-100" },
  { rotulo: "Bebidas", icone: "🧃", fundo: "bg-sky-100" },
  { rotulo: "Pães", icone: "🍞", fundo: "bg-amber-100" },
  { rotulo: "Saudável", icone: "🥗", fundo: "bg-lime-100" },
] as const;

export type ResultadoTextoLanche =
  | { ok: true; texto: string }
  | { ok: false; erro: string };

/** Texto livre, curto e legível para a lista da reunião. */
export function validarTextoLanche(textoBruto: string): ResultadoTextoLanche {
  const texto = textoBruto.trim().replace(/\s+/g, " ");
  if (!texto) {
    return {
      ok: false,
      erro: "Escreva o que o seu casal vai levar antes de anotar.",
    };
  }
  if (texto.length > LIMITE_TEXTO_LANCHE) {
    return {
      ok: false,
      erro: `Anotação muito longa. Resuma em até ${LIMITE_TEXTO_LANCHE} caracteres.`,
    };
  }
  return { ok: true, texto };
}

/** Só o próprio casal edita/apaga a sua anotação; admin só vê a lista. */
export function podeEditarAnotacaoLanche(
  casalIdSolicitante: string | null,
  anotacao: AnotacaoLancheLike,
): boolean {
  return casalIdSolicitante !== null && anotacao.casalId === casalIdSolicitante;
}

export interface AnotacaoLancheLista extends AnotacaoLancheLike {
  casalNome: string;
  ehMinha: boolean;
}

/** Lista da reunião: a minha primeiro, depois em ordem alfabética. */
export function ordenarAnotacoesLanche(
  anotacoes: AnotacaoLancheLista[],
): AnotacaoLancheLista[] {
  return [...anotacoes].sort((a, b) => {
    if (a.ehMinha !== b.ehMinha) return a.ehMinha ? -1 : 1;
    return a.casalNome.localeCompare(b.casalNome, "pt-BR");
  });
}

export { saldoComLanches };
