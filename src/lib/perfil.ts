/**
 * Perfil/apresentação do casal (v2) — funções puras.
 * Um login por casal mantido: nome/foto do usuário e do cônjuge são
 * dados de apresentação que alimentam saudação e telas do grupo.
 */

export interface PerfilCasal {
  nome: string;
  nomeUsuario: string | null;
  nomeConjuge: string | null;
  fotoUsuarioRef: string | null;
  fotoConjugeRef: string | null;
}

export const LIMITE_NOME_PERFIL = 60;

export type ResultadoPerfil =
  | { ok: true; nomeUsuario: string | null; nomeConjuge: string | null }
  | { ok: false; erro: string };

function limparNome(valor: string): string | null {
  const limpo = valor.trim().replace(/\s+/g, " ");
  return limpo ? limpo : null;
}

export function validarNomesPerfil(entrada: {
  nomeUsuario: string;
  nomeConjuge: string;
}): ResultadoPerfil {
  const nomeUsuario = limparNome(entrada.nomeUsuario);
  const nomeConjuge = limparNome(entrada.nomeConjuge);
  for (const [rotulo, nome] of [
    ["seu nome", nomeUsuario],
    ["o nome do cônjuge", nomeConjuge],
  ] as const) {
    if (nome && nome.length > LIMITE_NOME_PERFIL) {
      return {
        ok: false,
        erro: `Resuma ${rotulo} em até ${LIMITE_NOME_PERFIL} caracteres.`,
      };
    }
    if (nome && nome.length < 2) {
      return { ok: false, erro: `Informe ${rotulo} com pelo menos 2 letras.` };
    }
  }
  return { ok: true, nomeUsuario, nomeConjuge };
}

function primeiroNome(nome: string | null | undefined): string | null {
  const limpo = nome?.trim();
  if (!limpo) return null;
  return limpo.split(/\s+/)[0];
}

/**
 * Saudação da Home: puxa a personalização do perfil. Com nome do
 * usuário, "Olá, Maria"; sem personalização, cai para o nome do
 * casal cadastrado pelo admin (sem inventar nome).
 */
export function saudacaoDoCasal(
  perfil: Pick<PerfilCasal, "nome" | "nomeUsuario"> | null,
  nomeSessao: string,
): string {
  const doPerfil = primeiroNome(perfil?.nomeUsuario);
  if (doPerfil) return `Olá, ${doPerfil}`;
  const base = perfil?.nome ?? nomeSessao;
  const primeiro = primeiroNome(base.replace(/\(.*?\)/g, ""));
  if (!primeiro || primeiro.toLowerCase() === "casal") return "Olá, casal";
  return `Olá, ${primeiro}`;
}

/** Nome de apresentação do casal: "Maria e Carlos" quando personalizado. */
export function nomeApresentacaoCasal(
  perfil: Pick<PerfilCasal, "nome" | "nomeUsuario" | "nomeConjuge">,
): string {
  const usuario = primeiroNome(perfil.nomeUsuario);
  const conjuge = primeiroNome(perfil.nomeConjuge);
  if (usuario && conjuge) return `${usuario} e ${conjuge}`;
  if (usuario) return usuario;
  return perfil.nome;
}
