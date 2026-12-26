import { describe, expect, it } from "vitest";
import {
  formatarData,
  montarVisaoPainel,
  nomeMes,
  resumirMes,
  siglaMes,
  type DadosPainel,
} from "./painel";
import { formatarReais, type StatusPagamento } from "./regras";

/** Cenário das referências v2: 20 casais, 17 confirmados, babá R$ 200. */
function dadosReferencia(): DadosPainel {
  const casais = Array.from({ length: 20 }, (_, i) => ({
    id: `casal-${i + 1}`,
    nome: `Casal Secreto ${i + 1}`,
    ativo: true,
    email: `secreto${i + 1}@exemplo.local`,
  }));
  const pagamentos = casais.map((casal, i) => {
    const status: StatusPagamento =
      i === 0 ? "AGUARDANDO" : i <= 17 ? "CONFIRMADO" : "PENDENTE";
    return {
      id: `pag-${i + 1}`,
      casalId: casal.id,
      status,
      valorCentavos: 5000,
      motivoRecusa: null,
      comprovanteRef: status === "PENDENTE" ? null : "ref",
    };
  });
  return {
    ano: 2026,
    mes: 12,
    meuPagamento: pagamentos[0],
    pagamentos,
    despesas: [
      {
        id: "desp-1",
        descricao: "Babá — reuniões do mês",
        valorCentavos: 20000,
        dataPagamento: new Date(2026, 11, 10, 12),
      },
    ],
    casais,
    historico: [
      { ano: 2026, mes: 10, status: "CONFIRMADO", valorCentavos: 5000, motivoRecusa: null },
      { ano: 2026, mes: 12, status: "AGUARDANDO", valorCentavos: 5000, motivoRecusa: null },
      { ano: 2026, mes: 9, status: "RECUSADO", valorCentavos: 5000, motivoRecusa: "Comprovante ilegível" },
      { ano: 2026, mes: 11, status: "CONFIRMADO", valorCentavos: 5000, motivoRecusa: null },
    ],
    demonstracao: true,
  };
}

describe("resumo do mês (números das referências v2)", () => {
  it("saldo = confirmados − despesas: 850 − 200 = 650", () => {
    const dados = dadosReferencia();
    const resumo = resumirMes("casal-1", dados.pagamentos, dados.despesas, dados.casais);
    expect(resumo.arrecadadoCentavos).toBe(85000);
    expect(resumo.despesasCentavos).toBe(20000);
    expect(resumo.saldoCentavos).toBe(65000);
    expect(resumo.casaisConfirmados).toBe(17);
    expect(resumo.casaisAtivos).toBe(20);
    expect(resumo.meuStatus).toBe("AGUARDANDO");
  });

  it("a receber, meta e progresso: 150, 1000 e 85%", () => {
    const dados = dadosReferencia();
    const resumo = resumirMes("casal-1", dados.pagamentos, dados.despesas, dados.casais);
    expect(resumo.aReceberCentavos).toBe(15000);
    expect(resumo.casaisNaoConfirmados).toBe(3);
    expect(resumo.metaCentavos).toBe(100000);
    expect(resumo.progressoMetaPercentual).toBe(85);
  });

  it("mês vazio não quebra nem inventa número", () => {
    const resumo = resumirMes("casal-1", [], [], []);
    expect(resumo.saldoCentavos).toBe(0);
    expect(resumo.metaCentavos).toBe(0);
    expect(resumo.progressoMetaPercentual).toBe(0);
    expect(resumo.meuStatus).toBe("PENDENTE");
  });

  it("admin sem casal não tem status próprio", () => {
    const dados = dadosReferencia();
    const resumo = resumirMes(null, dados.pagamentos, dados.despesas, dados.casais);
    expect(resumo.meuStatus).toBeNull();
    expect(resumo.saldoCentavos).toBe(65000);
  });
});

describe("privacidade do painel", () => {
  it("visão não carrega nome, e-mail nem status de outro casal", () => {
    const visao = montarVisaoPainel("casal-1", dadosReferencia());
    const texto = JSON.stringify(visao);
    expect(texto).not.toContain("Casal Secreto");
    expect(texto).not.toContain("secreto");
    expect(texto).not.toContain("casal-2");
    expect(visao.meuPagamento?.status).toBe("AGUARDANDO");
    expect(visao.despesas[0].descricao).toContain("Babá");
  });

  it("histórico vem ordenado do mais recente e guarda motivo da recusa", () => {
    const visao = montarVisaoPainel("casal-1", dadosReferencia());
    expect(visao.historico.map((h) => h.mes)).toEqual([12, 11, 10, 9]);
    expect(visao.historico[3].motivoRecusa).toBe("Comprovante ilegível");
  });
});

describe("formatadores pt-BR", () => {
  it("reais a partir de centavos", () => {
    expect(formatarReais(65000)).toContain("650,00");
    expect(formatarReais(5000)).toContain("50,00");
    expect(formatarReais(0)).toContain("0,00");
  });

  it("meses e data", () => {
    expect(nomeMes(12)).toBe("dezembro");
    expect(siglaMes(9)).toBe("SET");
    expect(formatarData(new Date(2026, 11, 10, 12))).toBe("10/12/2026");
  });
});
