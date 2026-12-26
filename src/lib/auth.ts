/**
 * Autenticação — funções puras/testáveis (Bloco 3).
 * Senha: scrypt (node:crypto) com salt aleatório, nunca texto puro.
 * Sessão: token assinado com HMAC-SHA256, guardado em cookie httpOnly
 * (ver src/lib/auth-server.ts). Sem dependências externas.
 */
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { MENSAGEM_ERRO_LOGIN } from "./regras";

export type Perfil = "ADMIN" | "CASAL";

export interface UsuarioAutenticavel {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  perfil: Perfil;
  casalId?: string | null;
}

export interface Sessao {
  usuarioId: string;
  nome: string;
  email: string;
  perfil: Perfil;
  casalId: string | null;
  /** epoch em segundos */
  exp: number;
}

export const DURACAO_SESSAO_SEGUNDOS = 60 * 60 * 24 * 7; // 7 dias

export const COOKIE_SESSAO = "tenda2_sessao";

export const TAMANHO_MINIMO_SESSION_SECRET = 32;

export function segredoSessao(): string {
  const segredo = process.env.SESSION_SECRET?.trim();
  if (process.env.NODE_ENV === "production") {
    if (
      !segredo ||
      segredo.length < TAMANHO_MINIMO_SESSION_SECRET ||
      segredo.startsWith("troque-por-")
    ) {
      throw new Error(
        "SESSION_SECRET ausente ou curto demais em produção. " +
          `Defina um segredo aleatório com pelo menos ${TAMANHO_MINIMO_SESSION_SECRET} caracteres ` +
          "(ex.: openssl rand -base64 48). Ver docs/LANCAMENTO.md.",
      );
    }
    return segredo;
  }
  // Apenas desenvolvimento local; produção exige SESSION_SECRET forte.
  return segredo || "segredo-apenas-desenvolvimento-local";
}

/* ---------------- Senha (scrypt) ---------------- */

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const TAMANHO_HASH = 64;

export function hashSenha(senha: string): string {
  if (!senha) throw new Error("Senha é obrigatória.");
  const salt = randomBytes(16);
  const hash = scryptSync(senha, salt, TAMANHO_HASH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64url"),
    hash.toString("base64url"),
  ].join("$");
}

export function verificarSenha(senha: string, senhaHash: string): boolean {
  try {
    const [algoritmo, n, r, p, saltB64, hashB64] = senhaHash.split("$");
    if (algoritmo !== "scrypt" || !saltB64 || !hashB64) return false;
    const esperado = Buffer.from(hashB64, "base64url");
    const calculado = scryptSync(
      senha,
      Buffer.from(saltB64, "base64url"),
      esperado.length,
      { N: Number(n), r: Number(r), p: Number(p) },
    );
    return (
      calculado.length === esperado.length &&
      timingSafeEqual(calculado, esperado)
    );
  } catch {
    return false;
  }
}

/**
 * Hash fictício para verificar mesmo quando o e-mail não existe,
 * reduzindo diferença de tempo entre "e-mail não existe" e "senha errada".
 */
const HASH_FICTICIO =
  "scrypt$16384$8$1$QgdzqTEgkvX6JVVToDzhaA$1zJtjQfFMKjqSsdWV8nNQrhPquqrfX0Ox5rkOsrh2tZQNgt-syLKHn2qD4Mx2TOMWIgTftGV6YJMg6x-8mlGDQ";

/* ---------------- Login ---------------- */

export type ResultadoLogin =
  | { ok: true; usuario: UsuarioAutenticavel }
  | { ok: false; erro: string };

/**
 * Erro sempre genérico: não revela se o e-mail existe (regra 12).
 * `buscarPorEmail` injeta a fonte (Prisma em produção, demo em dev).
 */
export async function autenticar(
  email: string,
  senha: string,
  buscarPorEmail: (
    emailNormalizado: string,
  ) => Promise<UsuarioAutenticavel | null>,
): Promise<ResultadoLogin> {
  const emailNormalizado = email.trim().toLowerCase();
  if (!emailNormalizado || !senha) {
    return { ok: false, erro: MENSAGEM_ERRO_LOGIN };
  }
  const usuario = await buscarPorEmail(emailNormalizado);
  const senhaConfere = verificarSenha(
    senha,
    usuario?.senhaHash ?? HASH_FICTICIO,
  );
  if (!usuario || !senhaConfere) {
    return { ok: false, erro: MENSAGEM_ERRO_LOGIN };
  }
  return { ok: true, usuario };
}

/* ---------------- Sessão assinada ---------------- */

function assinar(payloadB64: string, segredo: string): string {
  return createHmac("sha256", segredo)
    .update(payloadB64)
    .digest("base64url");
}

export function criarTokenSessao(
  usuario: UsuarioAutenticavel,
  segredo: string,
  agoraSegundos = Math.floor(Date.now() / 1000),
): string {
  const sessao: Sessao = {
    usuarioId: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    casalId: usuario.casalId ?? null,
    exp: agoraSegundos + DURACAO_SESSAO_SEGUNDOS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(sessao)).toString(
    "base64url",
  );
  return `${payloadB64}.${assinar(payloadB64, segredo)}`;
}

export function lerTokenSessao(
  token: string | undefined | null,
  segredo: string,
  agoraSegundos = Math.floor(Date.now() / 1000),
): Sessao | null {
  if (!token) return null;
  const [payloadB64, assinatura] = token.split(".");
  if (!payloadB64 || !assinatura) return null;
  const esperada = Buffer.from(assinar(payloadB64, segredo));
  const recebida = Buffer.from(assinatura);
  if (
    esperada.length !== recebida.length ||
    !timingSafeEqual(esperada, recebida)
  ) {
    return null;
  }
  try {
    const sessao = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as Sessao;
    if (
      !sessao.usuarioId ||
      (sessao.perfil !== "ADMIN" && sessao.perfil !== "CASAL") ||
      typeof sessao.exp !== "number" ||
      sessao.exp <= agoraSegundos
    ) {
      return null;
    }
    return sessao;
  } catch {
    return null;
  }
}

/* ---------------- Permissões de rota ---------------- */

export function destinoAposLogin(perfil: Perfil): string {
  return perfil === "ADMIN" ? "/admin" : "/painel";
}

/** Admin acessa /admin e /painel; casal só /painel. */
export function podeAcessarRota(
  perfil: Perfil | null | undefined,
  pathname: string,
): boolean {
  if (!perfil) return false;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return perfil === "ADMIN";
  }
  if (pathname === "/painel" || pathname.startsWith("/painel/")) {
    return perfil === "CASAL" || perfil === "ADMIN";
  }
  return true;
}

/* ---------------- Troca de senha (v2) ---------------- */

export const TAMANHO_MINIMO_SENHA = 8;

export type ResultadoValidacaoSenha =
  | { ok: true }
  | { ok: false; erro: string };

/** Nova senha do primeiro acesso/perfil: tamanho, confirmação e troca real. */
export function validarNovaSenha(entrada: {
  senhaAtual: string;
  novaSenha: string;
  confirmacao: string;
}): ResultadoValidacaoSenha {
  if (entrada.novaSenha.length < TAMANHO_MINIMO_SENHA) {
    return {
      ok: false,
      erro: `A nova senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`,
    };
  }
  if (entrada.novaSenha !== entrada.confirmacao) {
    return { ok: false, erro: "A confirmação não confere com a nova senha." };
  }
  if (entrada.novaSenha === entrada.senhaAtual) {
    return {
      ok: false,
      erro: "A nova senha precisa ser diferente da senha atual.",
    };
  }
  return { ok: true };
}
