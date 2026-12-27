import { describe, expect, it } from "vitest";
import { validarContaRecebedora } from "./conta-recebedora";

const base = {
  chavePix: "grupo@exemplo.local",
  tipoChave: "EMAIL",
  nomeRecebedor: "Grupo Exemplo",
  banco: "Banco Exemplo",
  agencia: "",
  conta: "",
};

describe("conta recebedora", () => {
  it("aceita e-mail e opcionais vazios viram null", () => {
    const r = validarContaRecebedora(base);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.conta.agencia).toBeNull();
      expect(r.conta.conta).toBeNull();
    }
  });

  it("valida cada tipo de chave", () => {
    expect(
      validarContaRecebedora({ ...base, chavePix: "não-é-email" }).ok,
    ).toBe(false);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "TELEFONE",
        chavePix: "(16) 99999-0000",
      }).ok,
    ).toBe(true);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "TELEFONE",
        chavePix: "123",
      }).ok,
    ).toBe(false);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "CPF_CNPJ",
        chavePix: "123.456.789-00",
      }).ok,
    ).toBe(true);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "CPF_CNPJ",
        chavePix: "12.345.678/0001-90",
      }).ok,
    ).toBe(true);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "CPF_CNPJ",
        chavePix: "12345",
      }).ok,
    ).toBe(false);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "ALEATORIA",
        chavePix: "a1b2c3d4-1234-5678-90ab-cdef12345678",
      }).ok,
    ).toBe(true);
    expect(
      validarContaRecebedora({
        ...base,
        tipoChave: "ALEATORIA",
        chavePix: "com espaço",
      }).ok,
    ).toBe(false);
  });

  it("exige nome do recebedor, banco e tipo válido", () => {
    expect(validarContaRecebedora({ ...base, nomeRecebedor: " " }).ok).toBe(false);
    expect(validarContaRecebedora({ ...base, banco: "" }).ok).toBe(false);
    expect(validarContaRecebedora({ ...base, tipoChave: "OUTRO" }).ok).toBe(false);
    expect(validarContaRecebedora({ ...base, chavePix: "" }).ok).toBe(false);
  });
});
