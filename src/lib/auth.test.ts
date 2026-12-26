import { describe, expect, it } from "vitest";
import {
  autenticar,
  criarTokenSessao,
  destinoAposLogin,
  hashSenha,
  lerTokenSessao,
  podeAcessarRota,
  verificarSenha,
  type UsuarioAutenticavel,
} from "./auth";
import { MENSAGEM_ERRO_LOGIN } from "./regras";

const SEGREDO = "segredo-de-teste";

function usuarioExemplo(
  perfil: "ADMIN" | "CASAL" = "CASAL",
): UsuarioAutenticavel {
  return {
    id: "u1",
    nome: "Casal Exemplo",
    email: "casal@exemplo.local",
    senhaHash: hashSenha("senha-certa"),
    perfil,
    casalId: perfil === "CASAL" ? "c1" : null,
  };
}

describe("senha com hash scrypt", () => {
  it("gera hash diferente do texto puro e verifica a senha certa", () => {
    const hash = hashSenha("senha-certa");
    expect(hash).not.toContain("senha-certa");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verificarSenha("senha-certa", hash)).toBe(true);
  });

  it("recusa senha errada e hash inválido", () => {
    const hash = hashSenha("senha-certa");
    expect(verificarSenha("senha-errada", hash)).toBe(false);
    expect(verificarSenha("senha-certa", "DEV_SEM_SENHA_REAL")).toBe(false);
    expect(verificarSenha("senha-certa", "")).toBe(false);
  });

  it("salt aleatório: dois hashes da mesma senha são diferentes", () => {
    expect(hashSenha("abc")).not.toBe(hashSenha("abc"));
  });
});

describe("login com erro genérico", () => {
  it("aceita e-mail normalizado e senha certa", async () => {
    const usuario = usuarioExemplo();
    const resultado = await autenticar(
      "  CASAL@exemplo.local ",
      "senha-certa",
      async (email) => (email === usuario.email ? usuario : null),
    );
    expect(resultado.ok).toBe(true);
  });

  it("mesma mensagem para e-mail inexistente e senha errada", async () => {
    const usuario = usuarioExemplo();
    const buscar = async (email: string) =>
      email === usuario.email ? usuario : null;
    const semEmail = await autenticar("ninguem@exemplo.local", "x", buscar);
    const senhaErrada = await autenticar(
      "casal@exemplo.local",
      "errada",
      buscar,
    );
    expect(semEmail).toEqual({ ok: false, erro: MENSAGEM_ERRO_LOGIN });
    expect(senhaErrada).toEqual({ ok: false, erro: MENSAGEM_ERRO_LOGIN });
  });
});

describe("sessão assinada", () => {
  it("cria e lê token válido com perfil e casal", () => {
    const token = criarTokenSessao(usuarioExemplo(), SEGREDO, 1_000);
    const sessao = lerTokenSessao(token, SEGREDO, 1_001);
    expect(sessao?.perfil).toBe("CASAL");
    expect(sessao?.casalId).toBe("c1");
  });

  it("recusa token adulterado, segredo errado e expirado", () => {
    const token = criarTokenSessao(usuarioExemplo(), SEGREDO, 1_000);
    const [payload] = token.split(".");
    expect(lerTokenSessao(`${payload}.assinatura-falsa`, SEGREDO, 1_001)).toBeNull();
    expect(lerTokenSessao(token, "outro-segredo", 1_001)).toBeNull();
    expect(
      lerTokenSessao(token, SEGREDO, 1_000 + 60 * 60 * 24 * 7 + 1),
    ).toBeNull();
    expect(lerTokenSessao(undefined, SEGREDO)).toBeNull();
  });
});

describe("permissões de rota", () => {
  it("casal só acessa /painel; admin acessa /admin e /painel", () => {
    expect(podeAcessarRota("CASAL", "/painel")).toBe(true);
    expect(podeAcessarRota("CASAL", "/admin")).toBe(false);
    expect(podeAcessarRota("ADMIN", "/admin")).toBe(true);
    expect(podeAcessarRota("ADMIN", "/painel")).toBe(true);
    expect(podeAcessarRota(null, "/painel")).toBe(false);
    expect(podeAcessarRota(undefined, "/admin")).toBe(false);
  });

  it("destino após login por perfil", () => {
    expect(destinoAposLogin("ADMIN")).toBe("/admin");
    expect(destinoAposLogin("CASAL")).toBe("/painel");
  });
});

describe("segredo de sessão em produção (Bloco 8)", () => {
  it("falha claro sem SESSION_SECRET ou com segredo curto; aceita forte", async () => {
    const { segredoSessao } = await import("./auth");
    const envOriginal = { ...process.env };
    try {
      (process.env as Record<string, string>).NODE_ENV = "production";
      delete process.env.SESSION_SECRET;
      expect(() => segredoSessao()).toThrow(/SESSION_SECRET/);
      process.env.SESSION_SECRET = "curto";
      expect(() => segredoSessao()).toThrow(/SESSION_SECRET/);
      process.env.SESSION_SECRET = "x".repeat(48);
      expect(segredoSessao()).toHaveLength(48);
    } finally {
      process.env = envOriginal;
    }
  });
});
