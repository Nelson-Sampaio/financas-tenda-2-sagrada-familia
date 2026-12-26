import { describe, expect, it } from "vitest";
import {
  LIMITE_TEXTO_LANCHE,
  ordenarAnotacoesLanche,
  podeEditarAnotacaoLanche,
  saldoComLanches,
  validarTextoLanche,
} from "./lanche";
import { calcularSaldo } from "./regras";

const pagamentos = [
  { id: "p1", casalId: "c1", status: "CONFIRMADO" as const, valorCentavos: 5000 },
  { id: "p2", casalId: "c2", status: "AGUARDANDO" as const, valorCentavos: 5000 },
];
const despesas = [{ id: "d1", descricao: "Babá", valorCentavos: 20000 }];

describe("lanche da reunião (Bloco 7)", () => {
  it("anotação de lanche não altera saldo, arrecadado nem despesas", () => {
    const semLanche = calcularSaldo(pagamentos, despesas);
    const comLanches = saldoComLanches(pagamentos, despesas, [
      { id: "l1", casalId: "c1", texto: "Bolo de cenoura" },
      { id: "l2", casalId: "c2", texto: "Suco de laranja" },
    ]);
    expect(comLanches).toBe(semLanche);
    expect(comLanches).toBe(5000 - 20000);
  });

  it("casal só edita/apaga a própria anotação; admin sem casal não edita", () => {
    const anotacao = { id: "l1", casalId: "c1", texto: "Bolo" };
    expect(podeEditarAnotacaoLanche("c1", anotacao)).toBe(true);
    expect(podeEditarAnotacaoLanche("c2", anotacao)).toBe(false);
    expect(podeEditarAnotacaoLanche(null, anotacao)).toBe(false);
  });

  it("recusa texto vazio ou só espaços", () => {
    expect(validarTextoLanche("")).toEqual({
      ok: false,
      erro: "Escreva o que o seu casal vai levar antes de anotar.",
    });
    expect(validarTextoLanche("   ").ok).toBe(false);
  });

  it("recusa texto longo demais e aceita no limite", () => {
    expect(validarTextoLanche("a".repeat(LIMITE_TEXTO_LANCHE + 1)).ok).toBe(false);
    expect(validarTextoLanche("a".repeat(LIMITE_TEXTO_LANCHE)).ok).toBe(true);
  });

  it("limpa espaços repetidos do texto livre", () => {
    expect(validarTextoLanche("  bolo   de  cenoura ")).toEqual({
      ok: true,
      texto: "bolo de cenoura",
    });
  });

  it("lista põe a minha anotação primeiro, sem valores", () => {
    const lista = ordenarAnotacoesLanche([
      { id: "l2", casalId: "c2", casalNome: "Ana e Pedro", texto: "Suco", ehMinha: false },
      { id: "l1", casalId: "c1", casalNome: "Maria e Carlos", texto: "Bolo", ehMinha: true },
    ]);
    expect(lista.map((a) => a.id)).toEqual(["l1", "l2"]);
    expect(lista[0]).not.toHaveProperty("valorCentavos");
  });
});
