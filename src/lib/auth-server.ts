/**
 * Autenticação no servidor (Bloco 3): cookie de sessão httpOnly,
 * leitura da sessão e busca de usuário (Prisma ou demo de dev).
 * Nunca importar em componente cliente.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  COOKIE_SESSAO,
  DURACAO_SESSAO_SEGUNDOS,
  autenticar,
  hashSenha,
  lerTokenSessao,
  podeAcessarRota,
  segredoSessao,
  validarNovaSenha,
  type Sessao,
  type UsuarioAutenticavel,
} from "./auth";
import { MENSAGEM_ERRO_LOGIN } from "./regras";
import { estadoDemo } from "./demo-server";

export { COOKIE_SESSAO, segredoSessao };

export function opcoesCookieSessao() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: DURACAO_SESSAO_SEGUNDOS,
  };
}

export async function sessaoAtual(): Promise<Sessao | null> {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  return lerTokenSessao(token, segredoSessao());
}

/** Exige sessão válida e permissão para a rota; senão volta ao login. */
export async function exigirSessao(pathname: string): Promise<Sessao> {
  const sessao = await sessaoAtual();
  if (!sessao || !podeAcessarRota(sessao.perfil, pathname)) {
    redirect("/");
  }
  return sessao;
}

/**
 * Usuários demo 100% fictícios, SOMENTE em desenvolvimento e apenas
 * enquanto não há DATABASE_URL. Em produção nunca são aceitos.
 * Senhas documentadas no README (admin123 / casal123), guardadas só
 * como hash scrypt.
 */
const USUARIOS_DEMO_DEV: UsuarioAutenticavel[] = [
  {
    id: "demo-admin",
    nome: "Admin Exemplo (dev)",
    email: "admin@exemplo.local",
    senhaHash:
      "scrypt$16384$8$1$QgdzqTEgkvX6JVVToDzhaA$1zJtjQfFMKjqSsdWV8nNQrhPquqrfX0Ox5rkOsrh2tZQNgt-syLKHn2qD4Mx2TOMWIgTftGV6YJMg6x-8mlGDQ",
    perfil: "ADMIN",
    casalId: null,
  },
  {
    id: "demo-casal",
    nome: "Casal Exemplo (dev)",
    email: "casal@exemplo.local",
    senhaHash:
      "scrypt$16384$8$1$LqH8wAbD4u84t2j_lOvjhA$urHvr-XF6yY41PALfokmhu7F-3aezljbhqq6zF2e_g8R68Tt1i5vddyYPncezm1aEJYOaXWPOB3VEvh2ArkYjA",
    perfil: "CASAL",
    casalId: "demo-casal-1",
  },
];

export function demoDevAtivo(): boolean {
  return process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL;
}

export async function buscarUsuarioPorEmail(
  emailNormalizado: string,
): Promise<UsuarioAutenticavel | null> {
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("./prisma");
    const usuario = await prisma.usuario.findUnique({
      where: { email: emailNormalizado },
      include: { casal: true },
    });
    if (!usuario) return null;
    // Casal inativo não entra; admin sempre entra.
    if (usuario.perfil === "CASAL" && usuario.casal && !usuario.casal.ativo) {
      return null;
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      senhaHash: usuario.senhaHash,
      perfil: usuario.perfil,
      casalId: usuario.casal?.id ?? null,
    };
  }
  if (demoDevAtivo()) {
    const fixo = USUARIOS_DEMO_DEV.find((u) => u.email === emailNormalizado);
    if (fixo) {
      const senhaTrocada = estadoDemo().senhasDemo[fixo.email];
      return senhaTrocada ? { ...fixo, senhaHash: senhaTrocada } : fixo;
    }
    // Casal cadastrado pelo admin na demonstração também entra.
    const casal = estadoDemo().casais.find(
      (c) => c.email === emailNormalizado && c.senhaHash,
    );
    if (!casal || !casal.ativo) return null;
    return {
      id: `demo-usuario-${casal.id}`,
      nome: casal.nome,
      email: casal.email,
      senhaHash: casal.senhaHash as string,
      perfil: "CASAL",
      casalId: casal.id,
    };
  }
  return null;
}

/* ---------------- Troca de senha (v2) ----------------
 * Primeiro acesso com a senha gerada pelo admin ou troca pelo
 * perfil: exige e-mail + senha atual. Erro genérico, sem revelar
 * se o e-mail existe (regra 12). */

export type ResultadoTrocaSenha =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

export async function trocarSenha(entrada: {
  email: string;
  senhaAtual: string;
  novaSenha: string;
  confirmacao: string;
}): Promise<ResultadoTrocaSenha> {
  const validacao = validarNovaSenha(entrada);
  if (!validacao.ok) return validacao;
  const resultado = await autenticar(
    entrada.email,
    entrada.senhaAtual,
    buscarUsuarioPorEmail,
  );
  if (!resultado.ok) return { ok: false, erro: MENSAGEM_ERRO_LOGIN };
  const email = resultado.usuario.email;
  const novoHash = hashSenha(entrada.novaSenha);
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().usuario.update({
      where: { email },
      data: { senhaHash: novoHash, primeiroAcesso: false },
    });
  } else if (demoDevAtivo()) {
    const estado = estadoDemo();
    const casal = estado.casais.find((c) => c.email === email);
    if (casal && casal.senhaHash) casal.senhaHash = novoHash;
    else estado.senhasDemo[email] = novoHash;
  } else {
    return {
      ok: false,
      erro: "A troca de senha ainda não está disponível. Fale com o administrador do grupo.",
    };
  }
  return {
    ok: true,
    mensagem: "Senha trocada! Entre com a nova senha.",
  };
}
