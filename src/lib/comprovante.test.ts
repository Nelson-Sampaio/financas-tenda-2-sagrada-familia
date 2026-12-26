import { describe, expect, it } from "vitest";
import {
  TAMANHO_MAXIMO_COMPROVANTE_BYTES,
  detectarTipoComprovante,
  nomeSeguroComprovante,
  referenciaComprovanteValida,
  validarComprovante,
} from "./comprovante";
import {
  calcularSaldo,
  enviarComprovante,
  podeAcessarPagamento,
  type PagamentoLike,
} from "./regras";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PDF = new TextEncoder().encode("%PDF-1.7 comprovante ficticio");
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 1,
]);

function pag(status: PagamentoLike["status"], extra = {}): PagamentoLike {
  return {
    id: "p1",
    casalId: "c1",
    status,
    valorCentavos: 5000,
    motivoRecusa: null,
    comprovanteRef: null,
    ...extra,
  };
}

describe("validação do arquivo pelo conteúdo real", () => {
  it("aceita JPG, PNG, WebP e PDF verdadeiros", () => {
    expect(validarComprovante(JPG)).toMatchObject({ ok: true, tipo: "jpg" });
    expect(validarComprovante(PNG)).toMatchObject({ ok: true, tipo: "png" });
    expect(validarComprovante(WEBP)).toMatchObject({ ok: true, tipo: "webp" });
    expect(validarComprovante(PDF)).toMatchObject({ ok: true, tipo: "pdf" });
  });

  it("recusa executável ou texto disfarçado de imagem", () => {
    const executavel = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 1, 2]); // MZ
    expect(detectarTipoComprovante(executavel)).toBeNull();
    const resultado = validarComprovante(executavel);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erro).toContain("não é aceito");
    expect(validarComprovante(new TextEncoder().encode("oi")).ok).toBe(false);
  });

  it("recusa arquivo vazio e acima de 5 MB, com mensagem simples", () => {
    const vazio = validarComprovante(new Uint8Array());
    expect(vazio.ok).toBe(false);
    if (!vazio.ok) expect(vazio.erro).toContain("Nenhum arquivo");

    const grande = new Uint8Array(TAMANHO_MAXIMO_COMPROVANTE_BYTES + 1);
    grande.set(PNG);
    const resultado = validarComprovante(grande);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erro).toContain("5 MB");
  });

  it("nome seguro ignora o nome original e referência com caminho é recusada", () => {
    expect(nomeSeguroComprovante("abc-123", "png")).toBe("abc-123.png");
    expect(nomeSeguroComprovante("../../etc/passwd", "pdf")).toBe("etcpasswd.pdf");
    expect(referenciaComprovanteValida("abc-123.png")).toBe(true);
    expect(referenciaComprovanteValida("../abc.png")).toBe(false);
    expect(referenciaComprovanteValida("abc.png.exe")).toBe(false);
    expect(referenciaComprovanteValida("demo")).toBe(false);
  });
});

describe("transições de status no envio", () => {
  it("pendente e aguardando viram aguardando ao enviar/substituir", () => {
    expect(enviarComprovante(pag("PENDENTE"), "a.png").status).toBe("AGUARDANDO");
    const substituido = enviarComprovante(
      pag("AGUARDANDO", { comprovanteRef: "velho.png" }),
      "novo.png",
    );
    expect(substituido.status).toBe("AGUARDANDO");
    expect(substituido.comprovanteRef).toBe("novo.png");
  });

  it("confirmado bloqueia novo envio", () => {
    expect(() => enviarComprovante(pag("CONFIRMADO"), "novo.png")).toThrow(
      "não aceita novo comprovante",
    );
  });

  it("recusado pode reenviar, volta a aguardando e mantém o motivo anterior", () => {
    const reenviado = enviarComprovante(
      pag("RECUSADO", { motivoRecusa: "Comprovante ilegível" }),
      "novo.png",
    );
    expect(reenviado.status).toBe("AGUARDANDO");
    expect(reenviado.motivoRecusa).toBe("Comprovante ilegível");
  });

  it("enviar não muda o saldo: só confirmação do admin muda", () => {
    const despesas = [{ id: "d1", descricao: "Babá", valorCentavos: 20000 }];
    const confirmados = Array.from({ length: 17 }, (_, i) =>
      pag("CONFIRMADO", { id: `p${i}`, casalId: `c${i}` }),
    );
    const antes = calcularSaldo([...confirmados, pag("PENDENTE")], despesas);
    const depois = calcularSaldo(
      [...confirmados, enviarComprovante(pag("PENDENTE"), "pix.png")],
      despesas,
    );
    expect(antes).toBe(65000);
    expect(depois).toBe(65000);
  });
});

describe("privacidade do comprovante", () => {
  it("só o próprio casal e o admin acessam", () => {
    const pagamento = pag("AGUARDANDO", { comprovanteRef: "abc.png" });
    expect(podeAcessarPagamento("c1", pagamento, "CASAL")).toBe(true);
    expect(podeAcessarPagamento("c2", pagamento, "CASAL")).toBe(false);
    expect(podeAcessarPagamento("", pagamento, "ADMIN")).toBe(true);
  });
});
