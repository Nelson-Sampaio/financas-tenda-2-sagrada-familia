import { describe, expect, it } from "vitest";
import { validarLancamentoDespesa } from "./admin";
import { validarNovaSenha } from "./auth";
import {
  compararValorPix,
  mensagemValorPix,
  validarFotoPerfil,
} from "./comprovante";
import {
  categoriaDoSlug,
  podeAvisarAlergia,
  podeEditarCesta,
  podePublicarCesta,
  podeVerAlergias,
  validarItensCesta,
  type CestaLike,
} from "./lanche";
import {
  aplicarLeiturasDerivadas,
  contarNaoLidas,
  notificacaoParaUsuario,
  notificacoesDerivadas,
} from "./notificacoes";
import {
  barrasDoAno,
  selecionarMesFechado,
  serieAcumulada,
  vizinhosMesFechado,
} from "./painel";
import {
  nomeApresentacaoCasal,
  saudacaoDoCasal,
  validarNomesPerfil,
} from "./perfil";
import { saldoComLanches } from "./regras";

const cestaPublicada: CestaLike = {
  id: "cesta-1",
  casalId: "casal-a",
  status: "PUBLICADA",
  itens: [{ id: "i1", categoria: "Salgados", texto: "Cachorro-quente" }],
};

describe("v2 · perfil e saudação", () => {
  it("saudação puxa o nome personalizado do perfil", () => {
    expect(
      saudacaoDoCasal({ nome: "Maria e Carlos", nomeUsuario: "Maria" }, "x"),
    ).toBe("Olá, Maria");
    expect(
      saudacaoDoCasal({ nome: "João e Lúcia", nomeUsuario: null }, "x"),
    ).toBe("Olá, João");
    expect(saudacaoDoCasal(null, "Casal Exemplo")).toBe("Olá, casal");
  });

  it("apresentação junta os dois nomes quando personalizado", () => {
    expect(
      nomeApresentacaoCasal({
        nome: "Maria e Carlos (exemplo)",
        nomeUsuario: "Maria Silva",
        nomeConjuge: "Carlos Silva",
      }),
    ).toBe("Maria e Carlos");
  });

  it("valida nomes do perfil", () => {
    expect(validarNomesPerfil({ nomeUsuario: " Maria ", nomeConjuge: "" })).toEqual({
      ok: true,
      nomeUsuario: "Maria",
      nomeConjuge: null,
    });
    expect(validarNomesPerfil({ nomeUsuario: "M", nomeConjuge: "" }).ok).toBe(false);
  });
});

describe("v2 · troca de senha", () => {
  it("exige tamanho, confirmação e senha diferente", () => {
    expect(
      validarNovaSenha({ senhaAtual: "admin123", novaSenha: "curta", confirmacao: "curta" }).ok,
    ).toBe(false);
    expect(
      validarNovaSenha({ senhaAtual: "admin123", novaSenha: "nova-senha-1", confirmacao: "outra" }).ok,
    ).toBe(false);
    expect(
      validarNovaSenha({ senhaAtual: "admin123", novaSenha: "admin123", confirmacao: "admin123" }).ok,
    ).toBe(false);
    expect(
      validarNovaSenha({ senhaAtual: "admin123", novaSenha: "nova-senha-1", confirmacao: "nova-senha-1" }).ok,
    ).toBe(true);
  });
});

describe("v2 · valor digitado do Pix", () => {
  it("compara acima, abaixo, igual e inválido", () => {
    expect(compararValorPix(5000, 5000)).toBe("IGUAL");
    expect(compararValorPix(6000, 5000)).toBe("ACIMA");
    expect(compararValorPix(4000, 5000)).toBe("ABAIXO");
    expect(compararValorPix(null, 5000)).toBe("INVALIDO");
    expect(compararValorPix(0, 5000)).toBe("INVALIDO");
    expect(mensagemValorPix("ACIMA", "R$ 50,00")).toContain("acima");
    expect(mensagemValorPix("ABAIXO", "R$ 50,00")).toContain("abaixo");
  });

  it("foto de perfil só aceita imagem de verdade, sem PDF", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 1]);
    expect(validarFotoPerfil(png)).toMatchObject({ ok: true, tipo: "png" });
    expect(validarFotoPerfil(pdf).ok).toBe(false);
  });
});

describe("v2 · cesta de lanche", () => {
  it("só o casal emissor edita; publicar exige item", () => {
    expect(podeEditarCesta("casal-a", cestaPublicada)).toBe(true);
    expect(podeEditarCesta("casal-b", cestaPublicada)).toBe(false);
    expect(podeEditarCesta(null, cestaPublicada)).toBe(false);
    expect(podePublicarCesta({ ...cestaPublicada, itens: [] }).ok).toBe(false);
    expect(podePublicarCesta(cestaPublicada)).toMatchObject({
      ok: true,
      jaPublicada: true,
    });
  });

  it("alergia: outro casal avisa, emissor e admin veem", () => {
    expect(podeAvisarAlergia("casal-b", cestaPublicada)).toBe(true);
    expect(podeAvisarAlergia("casal-a", cestaPublicada)).toBe(false);
    expect(
      podeVerAlergias({ perfil: "CASAL", casalId: "casal-a" }, cestaPublicada),
    ).toBe(true);
    expect(
      podeVerAlergias({ perfil: "CASAL", casalId: "casal-b" }, cestaPublicada),
    ).toBe(false);
    expect(
      podeVerAlergias({ perfil: "ADMIN", casalId: null }, cestaPublicada),
    ).toBe(true);
  });

  it("valida itens por categoria e slug", () => {
    expect(categoriaDoSlug("paes")).toBe("Pães");
    expect(categoriaDoSlug("pizza")).toBeNull();
    expect(validarItensCesta("Salgados", ["Cachorro-quente"], 0)).toMatchObject({
      ok: true,
    });
    expect(validarItensCesta("Pizza", ["x"], 0).ok).toBe(false);
    expect(validarItensCesta("Doces", [""], 0).ok).toBe(false);
  });

  it("cesta continua fora do saldo", () => {
    const saldo = saldoComLanches(
      [{ id: "p1", casalId: "a", status: "CONFIRMADO", valorCentavos: 5000 }],
      [{ id: "d1", valorCentavos: 20000, descricao: "Babá" }],
      [{ id: "l1", casalId: "a", texto: "Cachorro-quente" }],
    );
    expect(saldo).toBe(-15000);
  });
});

describe("v2 · notificações", () => {
  it("destino por casal ou por perfil", () => {
    expect(
      notificacaoParaUsuario(
        { casalId: "a", perfilDestino: null },
        { perfil: "CASAL", casalId: "a" },
      ),
    ).toBe(true);
    expect(
      notificacaoParaUsuario(
        { casalId: "a", perfilDestino: null },
        { perfil: "CASAL", casalId: "b" },
      ),
    ).toBe(false);
    expect(
      notificacaoParaUsuario(
        { casalId: null, perfilDestino: "ADMIN" },
        { perfil: "ADMIN", casalId: null },
      ),
    ).toBe(true);
  });

  it("lembretes derivados de contribuição e vez do lanche", () => {
    const lista = notificacoesDerivadas({
      meuStatus: "PENDENTE",
      mesNome: "dezembro",
      minhaCestaChave: "cesta-1-123",
    });
    expect(lista.map((n) => n.tipo)).toEqual([
      "LEMBRETE_CONTRIBUICAO",
      "VEZ_DO_LANCHE",
    ]);
    expect(contarNaoLidas(lista)).toBe(2);
    expect(
      notificacoesDerivadas({
        meuStatus: "CONFIRMADO",
        mesNome: "dezembro",
        minhaCestaChave: null,
      }),
    ).toEqual([]);
  });

  it("derivado lido não volta a notificar; evento novo notifica", () => {
    const agora = new Date(2026, 11, 29);
    const lista = notificacoesDerivadas({
      meuStatus: "PENDENTE",
      mesNome: "dezembro",
      minhaCestaChave: "cesta-1-123",
      agora,
    });
    const lidas = aplicarLeiturasDerivadas(
      lista,
      new Set(lista.map((n) => n.id)),
    );
    expect(contarNaoLidas(lidas)).toBe(0);
    expect(lidas.every((n) => n.lida)).toBe(true);
    // Status novo e mês novo geram chaves novas: notifica de novo.
    const novas = notificacoesDerivadas({
      meuStatus: "RECUSADO",
      mesNome: "dezembro",
      minhaCestaChave: "cesta-1-456",
      agora,
    });
    expect(
      contarNaoLidas(
        aplicarLeiturasDerivadas(novas, new Set(lista.map((n) => n.id))),
      ),
    ).toBe(2);
    const outroMes = notificacoesDerivadas({
      meuStatus: "PENDENTE",
      mesNome: "janeiro",
      minhaCestaChave: null,
      agora: new Date(2027, 0, 5),
    });
    expect(
      contarNaoLidas(
        aplicarLeiturasDerivadas(outroMes, new Set(lista.map((n) => n.id))),
      ),
    ).toBe(1);
  });
});

describe("v2 · transparência acumulada", () => {
  const meses = [
    { ano: 2026, mes: 10, arrecadadoCentavos: 85000, despesasCentavos: 20000, casaisConfirmados: 17 },
    { ano: 2026, mes: 11, arrecadadoCentavos: 90000, despesasCentavos: 20000, casaisConfirmados: 18 },
    { ano: 2026, mes: 12, arrecadadoCentavos: 50000, despesasCentavos: 20000, casaisConfirmados: 10 },
  ];

  it("acumula mês a mês", () => {
    const serie = serieAcumulada(meses);
    expect(serie[0].acumuladoCentavos).toBe(65000);
    expect(serie[1].acumuladoCentavos).toBe(135000);
    expect(serie[2].acumuladoCentavos).toBe(165000);
  });

  it("setas navegam só meses fechados", () => {
    const serie = serieAcumulada(meses);
    const atual = { ano: 2026, mes: 12 };
    const selecionado = selecionarMesFechado(serie, atual, null);
    expect(selecionado?.mes).toBe(11);
    const vizinhos = vizinhosMesFechado(serie, atual, selecionado);
    expect(vizinhos.anterior?.mes).toBe(10);
    expect(vizinhos.proximo).toBeNull();
    // Pedir o mês atual cai no fechado mais recente.
    expect(selecionarMesFechado(serie, atual, atual)?.mes).toBe(11);
  });

  it("barras do ano: esperado, arrecadado e despesas", () => {
    const barras = barrasDoAno(meses, 2026, 20, 5000);
    expect(barras.esperadoCentavos).toBe(20 * 5000 * 12);
    expect(barras.arrecadadoCentavos).toBe(225000);
    expect(barras.despesasCentavos).toBe(60000);
    expect(barras.saldoCentavos).toBe(165000);
    expect(barras.percentualArrecadado).toBe(19);
    expect(barras.percentualDespesas).toBe(5);
  });
});

describe("v2 · despesa com mês de referência", () => {
  it("mês de referência manda no lançamento, data é o pagamento", () => {
    const resultado = validarLancamentoDespesa({
      descricao: "Babá",
      valorTexto: "200,00",
      dataTexto: "2027-01-05",
      mesReferenciaTexto: "2026-12",
    });
    expect(resultado).toMatchObject({
      ok: true,
      dados: { ano: 2026, mes: 12, valorCentavos: 20000 },
    });
    expect(
      validarLancamentoDespesa({
        descricao: "Babá",
        valorTexto: "200,00",
        dataTexto: "2027-01-05",
        mesReferenciaTexto: "2026-13",
      }).ok,
    ).toBe(false);
  });
});
