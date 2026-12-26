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

/* ---------------- Cesta de lanche (v2) ----------------
 * Categorias clicáveis, itens pré-adicionados, cesta aguardando
 * finalização entre categorias e publicação para o grupo.
 * Continua fora do saldo: sem preço, carrinho ou cobrança. */

export const SLUGS_CATEGORIA_LANCHE: Record<string, string> = {
  salgados: "Salgados",
  doces: "Doces",
  frutas: "Frutas",
  bebidas: "Bebidas",
  paes: "Pães",
  saudavel: "Saudável",
};

export function categoriaDoSlug(slug: string): string | null {
  return SLUGS_CATEGORIA_LANCHE[slug.toLowerCase()] ?? null;
}

export function slugDaCategoria(categoria: string): string {
  const entrada = Object.entries(SLUGS_CATEGORIA_LANCHE).find(
    ([, rotulo]) => rotulo === categoria,
  );
  return entrada?.[0] ?? "salgados";
}

export interface ItemCestaLike {
  id: string;
  categoria: string;
  texto: string;
}

export interface CestaLike {
  id: string;
  casalId: string;
  status: "RASCUNHO" | "PUBLICADA";
  itens: ItemCestaLike[];
}

export const LIMITE_ITENS_CESTA = 40;

/** Só o casal emissor edita a própria cesta (rascunho ou publicada). */
export function podeEditarCesta(
  casalIdSolicitante: string | null,
  cesta: CestaLike,
): boolean {
  return casalIdSolicitante !== null && cesta.casalId === casalIdSolicitante;
}

/** Publicar exige pelo menos um item; republicar não renotifica. */
export function podePublicarCesta(cesta: CestaLike): {
  ok: boolean;
  erro?: string;
  jaPublicada?: boolean;
} {
  if (cesta.itens.length === 0) {
    return {
      ok: false,
      erro: "Adicione pelo menos um item à cesta antes de publicar.",
    };
  }
  return { ok: true, jaPublicada: cesta.status === "PUBLICADA" };
}

export function validarItensCesta(
  categoria: string,
  textos: string[],
  itensAtuais: number,
): { ok: true; itens: { categoria: string; texto: string }[] } | { ok: false; erro: string } {
  if (!Object.values(SLUGS_CATEGORIA_LANCHE).includes(categoria)) {
    return { ok: false, erro: "Categoria de lanche inválida." };
  }
  const itens: { categoria: string; texto: string }[] = [];
  for (const bruto of textos) {
    const validacao = validarTextoLanche(bruto);
    if (!validacao.ok) return validacao;
    itens.push({ categoria, texto: validacao.texto });
  }
  if (itens.length === 0) {
    return { ok: false, erro: "Adicione pelo menos um item nesta categoria." };
  }
  if (itensAtuais + itens.length > LIMITE_ITENS_CESTA) {
    return {
      ok: false,
      erro: `A cesta aceita até ${LIMITE_ITENS_CESTA} itens. Remova algum item antes de adicionar mais.`,
    };
  }
  return { ok: true, itens };
}

/** Alergia: outro casal avisa; o emissor não avisa a si mesmo. */
export function podeAvisarAlergia(
  casalIdSolicitante: string | null,
  cesta: CestaLike,
): boolean {
  return (
    casalIdSolicitante !== null &&
    cesta.status === "PUBLICADA" &&
    cesta.casalId !== casalIdSolicitante
  );
}

/** Mensagens de alergia: só o casal responsável e o admin veem. */
export function podeVerAlergias(
  solicitante: { perfil: "ADMIN" | "CASAL"; casalId: string | null },
  cesta: CestaLike,
): boolean {
  return solicitante.perfil === "ADMIN" || podeEditarCesta(solicitante.casalId, cesta);
}

export function agruparItensPorCategoria(itens: ItemCestaLike[]) {
  return CATEGORIAS_LANCHE.map((categoria) => ({
    categoria: categoria.rotulo,
    icone: categoria.icone,
    itens: itens.filter((i) => i.categoria === categoria.rotulo),
  })).filter((grupo) => grupo.itens.length > 0);
}
