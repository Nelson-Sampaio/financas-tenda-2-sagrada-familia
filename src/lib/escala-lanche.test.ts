import { describe, expect, it } from "vitest";
import {
  ehQuartaFeira,
  preencherRodizio,
  quartasDoMes,
  quartaDaSemana,
} from "./escala-lanche";
import { notificacaoDaEscala } from "./notificacoes";

describe("quartas do mês", () => {
  it("mês com 4 quartas (janeiro/2027)", () => {
    expect(quartasDoMes(2027, 1)).toEqual([
      "2027-01-06",
      "2027-01-13",
      "2027-01-20",
      "2027-01-27",
    ]);
  });

  it("mês com 5 quartas (dezembro/2026)", () => {
    expect(quartasDoMes(2026, 12)).toEqual([
      "2026-12-02",
      "2026-12-09",
      "2026-12-16",
      "2026-12-23",
      "2026-12-30",
    ]);
  });

  it("reconhece quarta-feira", () => {
    expect(ehQuartaFeira("2026-12-30")).toBe(true);
    expect(ehQuartaFeira("2026-12-31")).toBe(false);
    expect(ehQuartaFeira("30/12/2026")).toBe(false);
  });

  it("quarta da semana a partir de segunda, terça e quarta", () => {
    expect(quartaDaSemana(new Date(2026, 11, 28))).toBe("2026-12-30"); // seg
    expect(quartaDaSemana(new Date(2026, 11, 29))).toBe("2026-12-30"); // ter
    expect(quartaDaSemana(new Date(2026, 11, 30))).toBe("2026-12-30"); // qua
  });
});

describe("rodízio", () => {
  const casais = ["a", "b", "c", "d", "e", "f", "g", "h"];

  it("janeiro e fevereiro sem repetir antes de todos passarem", () => {
    const janeiro = preencherRodizio({
      datas: quartasDoMes(2027, 1),
      casaisAtivosIds: casais,
      existentes: [],
    });
    expect(janeiro.map((x) => x.casalId)).toEqual(["a", "b", "c", "d"]);
    const fevereiro = preencherRodizio({
      datas: quartasDoMes(2027, 2),
      casaisAtivosIds: casais,
      existentes: janeiro,
    });
    expect(fevereiro.map((x) => x.casalId)).toEqual(["e", "f", "g", "h"]);
    const marco = preencherRodizio({
      datas: quartasDoMes(2027, 3),
      casaisAtivosIds: casais,
      existentes: [...janeiro, ...fevereiro],
    });
    // Todos já passaram: recomeça por quem foi há mais tempo.
    expect(marco.map((x) => x.casalId)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("não altera datas já atribuídas e completa só as vazias", () => {
    const existentes = [{ data: "2027-01-06", casalId: "c" }];
    const novas = preencherRodizio({
      datas: quartasDoMes(2027, 1),
      casaisAtivosIds: casais,
      existentes,
    });
    expect(novas.map((x) => x.data)).toEqual([
      "2027-01-13",
      "2027-01-20",
      "2027-01-27",
    ]);
    expect(novas.map((x) => x.casalId)).not.toContain("c");
  });

  it("com menos casais que datas, repete só depois de todos passarem", () => {
    const novas = preencherRodizio({
      datas: quartasDoMes(2026, 12),
      casaisAtivosIds: ["a", "b"],
      existentes: [],
    });
    expect(novas.map((x) => x.casalId)).toEqual(["a", "b", "a", "b", "a"]);
  });

  it("sem casais ativos, não preenche", () => {
    expect(
      preencherRodizio({
        datas: quartasDoMes(2027, 1),
        casaisAtivosIds: [],
        existentes: [],
      }),
    ).toEqual([]);
  });
});

describe("notificação da escala", () => {
  const escala = [{ data: "2026-12-30", casalId: "casal-1" }];
  const base = { casalId: "casal-1", escala, nome: "Maria" };

  it("segunda, terça e quarta com os textos combinados", () => {
    const seg = notificacaoDaEscala({ ...base, agora: new Date(2026, 11, 28, 9) });
    expect(seg?.texto).toBe(
      "Essa semana é sua vez de fazer aquele lanche delicioso para nossas crianças",
    );
    const ter = notificacaoDaEscala({ ...base, agora: new Date(2026, 11, 29, 9) });
    expect(ter?.texto).toBe(
      "Lembre-se: essa semana é você quem vai agradar aqueles anjinhos",
    );
    const qua = notificacaoDaEscala({ ...base, agora: new Date(2026, 11, 30, 9) });
    expect(qua?.texto).toBe(
      "E aí, Maria? Já selecionou as guloseimas na cesta de lanche?",
    );
    // Sem duplicar: um id por dia.
    expect(new Set([seg?.id, ter?.id, qua?.id]).size).toBe(3);
  });

  it("só para o casal da vez", () => {
    expect(
      notificacaoDaEscala({
        ...base,
        casalId: "casal-2",
        agora: new Date(2026, 11, 28, 9),
      }),
    ).toBeNull();
  });

  it("não aparece domingo, quinta nem depois da quarta", () => {
    for (const dia of [27, 31]) {
      expect(
        notificacaoDaEscala({ ...base, agora: new Date(2026, 11, dia, 9) }),
      ).toBeNull();
    }
    expect(
      notificacaoDaEscala({ ...base, agora: new Date(2027, 0, 1, 9) }),
    ).toBeNull();
  });

  it("quarta usa o nome do perfil; sem nome, texto sem vocativo", () => {
    const semNome = notificacaoDaEscala({
      ...base,
      nome: null,
      agora: new Date(2026, 11, 30, 9),
    });
    expect(semNome?.texto).toBe(
      "E aí? Já selecionou as guloseimas na cesta de lanche?",
    );
  });
});
