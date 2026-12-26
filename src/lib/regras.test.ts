import { describe, expect, it } from "vitest";
import {
  VALOR_MENSALIDADE_CENTAVOS,
  calcularArrecadado,
  calcularSaldo,
  confirmarPagamento,
  contarCasaisDoMes,
  emailJaUsado,
  enviarComprovante,
  mensagemErroLogin,
  podeAcessarPagamento,
  podeSubstituirComprovante,
  recusarPagamento,
  saldoComLanches,
  validarDespesa,
  visaoDoParticipante,
  type CasalLike,
  type PagamentoLike,
} from "./regras";

const pag = (
  id: string,
  casalId: string,
  status: PagamentoLike["status"],
  valorCentavos = VALOR_MENSALIDADE_CENTAVOS,
): PagamentoLike => ({ id, casalId, status, valorCentavos });

const casais: CasalLike[] = [
  { id: "c1", nome: "Casal Exemplo 1", ativo: true, email: "c1@exemplo.local" },
  { id: "c2", nome: "Casal Exemplo 2", ativo: true, email: "c2@exemplo.local" },
  { id: "c3", nome: "Casal Exemplo 3", ativo: false, email: "c3@exemplo.local" },
];

describe("12 regras de negócio do planejamento", () => {
  it("1. saldo = confirmados − despesas", () => {
    const pagamentos = [pag("p1", "c1", "CONFIRMADO"), pag("p2", "c2", "CONFIRMADO")];
    const despesas = [{ id: "d1", valorCentavos: 20000, descricao: "Babá" }];
    // 2 × R$ 50 − R$ 200 = −R$ 100, em centavos
    expect(calcularSaldo(pagamentos, despesas)).toBe(-10000);
    expect(calcularArrecadado(pagamentos)).toBe(10000);
  });

  it("2. AGUARDANDO não entra no saldo nem no arrecadado", () => {
    const pagamentos = [pag("p1", "c1", "CONFIRMADO"), pag("p2", "c2", "AGUARDANDO")];
    expect(calcularArrecadado(pagamentos)).toBe(5000);
    expect(calcularSaldo(pagamentos, [])).toBe(5000);
  });

  it("3. RECUSADO não entra e motivo é obrigatório", () => {
    const aguardando = pag("p1", "c1", "AGUARDANDO");
    expect(() => recusarPagamento(aguardando, "  ")).toThrow(/obrigatório/);
    const recusado = recusarPagamento(aguardando, "Comprovante ilegível");
    expect(recusado.status).toBe("RECUSADO");
    expect(recusado.motivoRecusa).toBe("Comprovante ilegível");
    expect(calcularSaldo([recusado], [])).toBe(0);
  });

  it("4. confirmar duas vezes soma uma vez só", () => {
    const uma = confirmarPagamento(pag("p1", "c1", "AGUARDANDO"));
    const duas = confirmarPagamento(uma);
    expect(duas).toEqual(uma);
    expect(calcularSaldo([duas], [])).toBe(5000);
  });

  it("5. despesa zero ou negativa é recusada", () => {
    expect(() =>
      validarDespesa({ id: "d1", valorCentavos: 0, descricao: "Babá" }),
    ).toThrow();
    expect(() =>
      validarDespesa({ id: "d2", valorCentavos: -100, descricao: "Babá" }),
    ).toThrow();
    expect(
      validarDespesa({ id: "d3", valorCentavos: 20000, descricao: "Babá" })
        .valorCentavos,
    ).toBe(20000);
  });

  it("6. casal não acessa pagamento de outro casal; admin acessa", () => {
    const deOutro = pag("p2", "c2", "CONFIRMADO");
    expect(podeAcessarPagamento("c1", deOutro)).toBe(false);
    expect(podeAcessarPagamento("c2", deOutro)).toBe(true);
    expect(podeAcessarPagamento("admin", deOutro, "ADMIN")).toBe(true);
  });

  it("7. participante vê totais e o próprio status, sem dados de outro casal", () => {
    const pagamentos = [pag("p1", "c1", "AGUARDANDO"), pag("p2", "c2", "CONFIRMADO")];
    const visao = visaoDoParticipante("c1", pagamentos, [], casais);
    expect(visao.meuStatus).toBe("AGUARDANDO");
    expect(visao.arrecadadoCentavos).toBe(5000);
    expect(visao.saldoCentavos).toBe(5000);
    expect(visao.casaisConfirmados).toBe(1);
    expect(visao.casaisAtivos).toBe(2);
    expect(JSON.stringify(visao)).not.toContain("Casal Exemplo 2");
  });

  it("8. dois casais não compartilham o mesmo e-mail", () => {
    expect(emailJaUsado(" C1@exemplo.local ", casais)).toBe(true);
    expect(emailJaUsado("novo@exemplo.local", casais)).toBe(false);
  });

  it("9. casal inativo não entra na contagem do mês", () => {
    expect(contarCasaisDoMes(casais)).toBe(2);
  });

  it("10. substituir comprovante só enquanto não confirmado", () => {
    expect(podeSubstituirComprovante(pag("p1", "c1", "PENDENTE"))).toBe(true);
    expect(podeSubstituirComprovante(pag("p1", "c1", "AGUARDANDO"))).toBe(true);
    expect(podeSubstituirComprovante(pag("p1", "c1", "RECUSADO"))).toBe(true);
    expect(podeSubstituirComprovante(pag("p1", "c1", "CONFIRMADO"))).toBe(false);
    expect(() =>
      enviarComprovante(pag("p1", "c1", "CONFIRMADO"), "novo.pdf"),
    ).toThrow();
    const enviado = enviarComprovante(pag("p1", "c1", "PENDENTE"), "pix.png");
    expect(enviado.status).toBe("AGUARDANDO");
  });

  it("11. anotação de lanche não altera o saldo", () => {
    const pagamentos = [pag("p1", "c1", "CONFIRMADO")];
    const despesas = [{ id: "d1", valorCentavos: 2000, descricao: "Babá" }];
    const lanches = [{ id: "l1", casalId: "c1", texto: "bolo de cenoura" }];
    expect(saldoComLanches(pagamentos, despesas, lanches)).toBe(
      calcularSaldo(pagamentos, despesas),
    );
    expect(saldoComLanches(pagamentos, despesas, lanches)).toBe(3000);
  });

  it("12. erro de login não revela se o e-mail existe", () => {
    expect(mensagemErroLogin(true)).toBe(mensagemErroLogin(false));
    expect(mensagemErroLogin(true)).toBe("E-mail ou senha incorretos.");
  });

  it("valor fixo da mensalidade é R$ 50,00 (5000 centavos)", () => {
    expect(VALOR_MENSALIDADE_CENTAVOS).toBe(5000);
  });
});
