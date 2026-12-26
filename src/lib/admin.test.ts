import { describe, expect, it } from "vitest";
import {
  contarPorStatus,
  filtrarCasais,
  reaisParaCentavos,
  validarCadastroCasal,
  validarLancamentoDespesa,
} from "./admin";
import { hashSenha, podeAcessarRota, verificarSenha } from "./auth";
import {
  calcularSaldo,
  confirmarPagamento,
  recusarPagamento,
  type PagamentoLike,
} from "./regras";

const aguardando: PagamentoLike = {
  id: "p1",
  casalId: "c1",
  status: "AGUARDANDO",
  valorCentavos: 5000,
  comprovanteRef: "ref.png",
};
const confirmado: PagamentoLike = {
  id: "p2",
  casalId: "c2",
  status: "CONFIRMADO",
  valorCentavos: 5000,
};
const despesas = [{ id: "d1", descricao: "Babá", valorCentavos: 20000 }];

describe("admin: confirmar e recusar", () => {
  it("confirmar entra no saldo uma vez só, mesmo confirmando de novo", () => {
    const uma = confirmarPagamento(aguardando);
    const duas = confirmarPagamento(uma);
    expect(calcularSaldo([confirmado, aguardando], despesas)).toBe(-15000);
    expect(calcularSaldo([confirmado, uma], despesas)).toBe(-10000);
    expect(calcularSaldo([confirmado, duas], despesas)).toBe(-10000);
  });

  it("recusar exige motivo e não entra no saldo", () => {
    expect(() => recusarPagamento(aguardando, "  ")).toThrow(/obrigatório/);
    const recusado = recusarPagamento(aguardando, "Foto ilegível");
    expect(recusado.motivoRecusa).toBe("Foto ilegível");
    expect(calcularSaldo([confirmado, recusado], despesas)).toBe(-15000);
  });
});

describe("admin: despesa", () => {
  it("converte reais digitados para centavos", () => {
    expect(reaisParaCentavos("200")).toBe(20000);
    expect(reaisParaCentavos("200,00")).toBe(20000);
    expect(reaisParaCentavos("R$ 1.234,56")).toBe(123456);
    expect(reaisParaCentavos("abc")).toBeNull();
    expect(reaisParaCentavos("")).toBeNull();
  });

  it("despesa válida altera o saldo; zero ou negativa é recusada", () => {
    const valida = validarLancamentoDespesa({
      descricao: "Babá — reuniões do mês",
      valorTexto: "200,00",
      dataTexto: "2026-12-20",
    });
    expect(valida.ok).toBe(true);
    if (valida.ok) {
      expect(valida.dados.valorCentavos).toBe(20000);
      expect(valida.dados.ano).toBe(2026);
      expect(valida.dados.mes).toBe(12);
      const saldo = calcularSaldo(
        [confirmado, confirmarPagamento(aguardando)],
        [{ id: "d2", descricao: valida.dados.descricao, valorCentavos: valida.dados.valorCentavos }],
      );
      expect(saldo).toBe(-10000);
    }
    expect(
      validarLancamentoDespesa({ descricao: "Babá", valorTexto: "0", dataTexto: "2026-12-20" }).ok,
    ).toBe(false);
    expect(
      validarLancamentoDespesa({ descricao: "", valorTexto: "10,00", dataTexto: "2026-12-20" }).ok,
    ).toBe(false);
  });
});

describe("admin: cadastrar casal", () => {
  const existentes = [
    { id: "c1", nome: "Maria e Carlos", ativo: true, email: "maria@exemplo.local" },
  ];

  it("valida e-mail único, formato e senha inicial", () => {
    expect(
      validarCadastroCasal(
        { nome: "Ana e Pedro", email: "MARIA@exemplo.local", senha: "segredo1", ativo: true },
        existentes,
      ).ok,
    ).toBe(false);
    expect(
      validarCadastroCasal(
        { nome: "Ana e Pedro", email: "sem-arroba", senha: "segredo1", ativo: true },
        existentes,
      ).ok,
    ).toBe(false);
    expect(
      validarCadastroCasal(
        { nome: "Ana e Pedro", email: "ana@exemplo.local", senha: "123", ativo: true },
        existentes,
      ).ok,
    ).toBe(false);
    const valida = validarCadastroCasal(
      { nome: " Ana e Pedro ", email: " ANA@exemplo.local ", senha: "segredo1", ativo: false },
      existentes,
    );
    expect(valida.ok).toBe(true);
    if (valida.ok) {
      expect(valida.dados.email).toBe("ana@exemplo.local");
      expect(valida.dados.ativo).toBe(false);
    }
  });

  it("senha inicial é guardada só como hash", () => {
    const hash = hashSenha("segredo1");
    expect(hash).not.toContain("segredo1");
    expect(verificarSenha("segredo1", hash)).toBe(true);
    expect(verificarSenha("outra", hash)).toBe(false);
  });
});

describe("admin: contadores, busca e permissão", () => {
  it("conta por status só entre casais ativos", () => {
    const contadores = contarPorStatus(
      [
        { id: "c1", ativo: true },
        { id: "c2", ativo: true },
        { id: "c3", ativo: true },
        { id: "c4", ativo: false },
      ],
      new Map([
        ["c1", "CONFIRMADO"],
        ["c2", "AGUARDANDO"],
        ["c4", "CONFIRMADO"],
      ]),
    );
    expect(contadores).toEqual({
      pagos: 1,
      aguardando: 1,
      pendentes: 1,
      recusados: 0,
      ativos: 3,
    });
  });

  it("busca filtra por nome ou e-mail", () => {
    const casais = [
      { nome: "Maria e Carlos", email: "maria@exemplo.local" },
      { nome: "Ana e Pedro", email: "ana@exemplo.local" },
    ];
    expect(filtrarCasais(casais, "pedro")).toHaveLength(1);
    expect(filtrarCasais(casais, "MARIA@")).toHaveLength(1);
    expect(filtrarCasais(casais, "")).toHaveLength(2);
  });

  it("só admin acessa a área do admin", () => {
    expect(podeAcessarRota("ADMIN", "/admin")).toBe(true);
    expect(podeAcessarRota("ADMIN", "/admin/casais")).toBe(true);
    expect(podeAcessarRota("CASAL", "/admin")).toBe(false);
    expect(podeAcessarRota("CASAL", "/admin/despesas")).toBe(false);
    expect(podeAcessarRota(null, "/admin")).toBe(false);
  });
});
