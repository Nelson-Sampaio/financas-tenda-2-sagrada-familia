/**
 * Conta recebedora dos depósitos (27/12/2026): o admin configura
 * para onde os casais fazem o Pix; o casal só visualiza e copia a
 * chave na tela de enviar comprovante. Funções puras de validação.
 */

export type TipoChavePix = "CPF_CNPJ" | "EMAIL" | "TELEFONE" | "ALEATORIA";

export const ROTULO_TIPO_CHAVE: Record<TipoChavePix, string> = {
  CPF_CNPJ: "CPF/CNPJ",
  EMAIL: "E-mail",
  TELEFONE: "Telefone",
  ALEATORIA: "Chave aleatória",
};

export interface ContaRecebedora {
  chavePix: string;
  tipoChave: TipoChavePix;
  nomeRecebedor: string;
  banco: string;
  agencia: string | null;
  conta: string | null;
}

export type ResultadoConta =
  | { ok: true; conta: ContaRecebedora }
  | { ok: false; erro: string };

function limpar(valor: string): string {
  return valor.trim().replace(/\s+/g, " ");
}

function validarChave(tipo: TipoChavePix, chave: string): string | null {
  if (!chave) return "Informe a chave Pix.";
  if (chave.length > 140) return "Chave Pix muito longa.";
  const digitos = chave.replace(/\D/g, "");
  switch (tipo) {
    case "EMAIL":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chave)
        ? null
        : "Chave de e-mail inválida. Confira o endereço.";
    case "TELEFONE":
      return digitos.length >= 10 && digitos.length <= 13
        ? null
        : "Chave de telefone inválida. Use DDD + número.";
    case "CPF_CNPJ":
      return digitos.length === 11 || digitos.length === 14
        ? null
        : "Chave CPF/CNPJ inválida. CPF tem 11 dígitos, CNPJ tem 14.";
    case "ALEATORIA":
      return /^[A-Za-z0-9-]{8,}$/.test(chave)
        ? null
        : "Chave aleatória inválida. Cole a chave completa do banco.";
  }
}

export function validarContaRecebedora(entrada: {
  chavePix: string;
  tipoChave: string;
  nomeRecebedor: string;
  banco: string;
  agencia: string;
  conta: string;
}): ResultadoConta {
  const tipos: TipoChavePix[] = ["CPF_CNPJ", "EMAIL", "TELEFONE", "ALEATORIA"];
  if (!tipos.includes(entrada.tipoChave as TipoChavePix)) {
    return { ok: false, erro: "Escolha o tipo da chave Pix." };
  }
  const tipoChave = entrada.tipoChave as TipoChavePix;
  const chavePix = limpar(entrada.chavePix);
  const erroChave = validarChave(tipoChave, chavePix);
  if (erroChave) return { ok: false, erro: erroChave };
  const nomeRecebedor = limpar(entrada.nomeRecebedor);
  if (nomeRecebedor.length < 2) {
    return { ok: false, erro: "Informe o nome do recebedor." };
  }
  const banco = limpar(entrada.banco);
  if (banco.length < 2) return { ok: false, erro: "Informe o banco." };
  const agencia = limpar(entrada.agencia) || null;
  const conta = limpar(entrada.conta) || null;
  if ((agencia && agencia.length > 20) || (conta && conta.length > 30)) {
    return { ok: false, erro: "Agência ou conta muito longa." };
  }
  return {
    ok: true,
    conta: { chavePix, tipoChave, nomeRecebedor, banco, agencia, conta },
  };
}
