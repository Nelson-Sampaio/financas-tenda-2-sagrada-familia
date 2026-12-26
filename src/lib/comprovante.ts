/**
 * Comprovante Pix (Bloco 5) — validação pura/testável.
 * O tipo é conferido pelo conteúdo real do arquivo (assinatura dos
 * primeiros bytes), nunca só pela extensão ou pelo tipo declarado:
 * um executável renomeado para .png é recusado.
 */

// 4 MB: cabe no limite de corpo das Vercel Functions (4,5 MB) com a
// folga do multipart, sem precisar de upload direto do navegador.
export const TAMANHO_MAXIMO_COMPROVANTE_BYTES = 4 * 1024 * 1024; // 4 MB

export const FORMATOS_ACEITOS_TEXTO = "imagem (JPG, PNG ou WebP) ou PDF";

export type TipoComprovante = "jpg" | "png" | "webp" | "pdf";

export const MIME_COMPROVANTE: Record<TipoComprovante, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

export type ResultadoValidacaoComprovante =
  | { ok: true; tipo: TipoComprovante; mime: string }
  | { ok: false; erro: string };

function comecaCom(bytes: Uint8Array, assinatura: number[]): boolean {
  return (
    bytes.length >= assinatura.length &&
    assinatura.every((valor, i) => bytes[i] === valor)
  );
}

/** Detecta o tipo real pelos primeiros bytes; null se não for aceito. */
export function detectarTipoComprovante(
  bytes: Uint8Array,
): TipoComprovante | null {
  if (comecaCom(bytes, [0xff, 0xd8, 0xff])) return "jpg";
  if (comecaCom(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "png";
  }
  if (comecaCom(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  // WebP: "RIFF" + 4 bytes de tamanho + "WEBP"
  if (
    bytes.length >= 12 &&
    comecaCom(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export function validarComprovante(
  bytes: Uint8Array,
): ResultadoValidacaoComprovante {
  if (bytes.length === 0) {
    return {
      ok: false,
      erro: "Nenhum arquivo foi escolhido. Toque em anexar e escolha o comprovante do Pix.",
    };
  }
  if (bytes.length > TAMANHO_MAXIMO_COMPROVANTE_BYTES) {
    return {
      ok: false,
      erro: "Esse arquivo é muito grande. O limite é 4 MB. Tente uma foto ou PDF menor.",
    };
  }
  const tipo = detectarTipoComprovante(bytes);
  if (!tipo) {
    return {
      ok: false,
      erro: `Esse arquivo não é aceito. Envie ${FORMATOS_ACEITOS_TEXTO}.`,
    };
  }
  return { ok: true, tipo, mime: MIME_COMPROVANTE[tipo] };
}

/**
 * Nome seguro gerado pelo servidor: o nome original nunca é usado,
 * então nada de caminho, espaço ou extensão disfarçada no disco.
 */
export function nomeSeguroComprovante(
  identificadorAleatorio: string,
  tipo: TipoComprovante,
): string {
  const limpo = identificadorAleatorio.replace(/[^a-zA-Z0-9-]/g, "");
  if (!limpo) throw new Error("Identificador do comprovante é obrigatório.");
  return `${limpo}.${tipo}`;
}

const PADRAO_REF_COMPROVANTE = /^[a-zA-Z0-9-]+\.(jpg|png|webp|pdf)$/;

/** Referência válida é só o nome gerado; qualquer caminho é recusado. */
export function referenciaComprovanteValida(ref: string): boolean {
  return PADRAO_REF_COMPROVANTE.test(ref);
}

export function tipoDaReferencia(ref: string): TipoComprovante | null {
  if (!referenciaComprovanteValida(ref)) return null;
  return ref.split(".").pop() as TipoComprovante;
}

/* ---------------- Valor digitado do Pix (v2) ----------------
 * O casal digita o valor e o sistema informa acima/abaixo; nesta
 * versão só é aceito o valor definido pelo admin. */

export type ComparacaoValorPix = "IGUAL" | "ACIMA" | "ABAIXO" | "INVALIDO";

export function compararValorPix(
  valorDigitadoCentavos: number | null,
  valorDefinidoCentavos: number,
): ComparacaoValorPix {
  if (
    valorDigitadoCentavos === null ||
    !Number.isInteger(valorDigitadoCentavos) ||
    valorDigitadoCentavos <= 0
  ) {
    return "INVALIDO";
  }
  if (valorDigitadoCentavos === valorDefinidoCentavos) return "IGUAL";
  return valorDigitadoCentavos > valorDefinidoCentavos ? "ACIMA" : "ABAIXO";
}

export function mensagemValorPix(
  comparacao: ComparacaoValorPix,
  valorDefinidoFormatado: string,
): string {
  switch (comparacao) {
    case "IGUAL":
      return `Valor confere com a contribuição definida: ${valorDefinidoFormatado}.`;
    case "ACIMA":
      return `Esse valor está acima do definido pelo administrador (${valorDefinidoFormatado}). Nesta versão só é aceito o valor definido.`;
    case "ABAIXO":
      return `Esse valor está abaixo do definido pelo administrador (${valorDefinidoFormatado}). Nesta versão só é aceito o valor definido.`;
    default:
      return `Digite o valor da contribuição. O valor definido pelo administrador é ${valorDefinidoFormatado}.`;
  }
}

/* ---------------- Foto de perfil (v2) ----------------
 * Mesma validação por assinatura real, só imagens (sem PDF). */

export type TipoFoto = "jpg" | "png" | "webp";

export function validarFotoPerfil(
  bytes: Uint8Array,
): { ok: true; tipo: TipoFoto; mime: string } | { ok: false; erro: string } {
  if (bytes.length === 0) {
    return { ok: false, erro: "Nenhuma foto foi escolhida." };
  }
  if (bytes.length > TAMANHO_MAXIMO_COMPROVANTE_BYTES) {
    return {
      ok: false,
      erro: "Essa foto é muito grande. O limite é 4 MB. Tente uma imagem menor.",
    };
  }
  const tipo = detectarTipoComprovante(bytes);
  if (!tipo || tipo === "pdf") {
    return {
      ok: false,
      erro: "Esse arquivo não é aceito como foto. Envie imagem JPG, PNG ou WebP.",
    };
  }
  return { ok: true, tipo, mime: MIME_COMPROVANTE[tipo] };
}
