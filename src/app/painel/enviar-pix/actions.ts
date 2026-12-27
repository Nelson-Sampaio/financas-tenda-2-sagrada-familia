"use server";

import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth-server";
import { reaisParaCentavos } from "@/lib/admin";
import { enviarComprovanteDoCasal } from "@/lib/comprovante-server";

export interface EstadoFormularioEnvio {
  ok: boolean | null;
  mensagem: string | null;
}

export async function enviarComprovanteAction(
  _estadoAnterior: EstadoFormularioEnvio,
  formData: FormData,
): Promise<EstadoFormularioEnvio> {
  const sessao = await exigirSessao("/painel/enviar-pix");
  const arquivo = formData.get("comprovante");

  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return {
      ok: false,
      mensagem:
        "Nenhum arquivo foi escolhido. Toque em anexar e escolha o comprovante do Pix.",
    };
  }

  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const valorDigitado = reaisParaCentavos(String(formData.get("valor") ?? ""));
  const resultado = await enviarComprovanteDoCasal(sessao, bytes, valorDigitado);
  if (!resultado.ok) {
    return { ok: false, mensagem: resultado.erro };
  }

  revalidatePath("/painel");
  revalidatePath("/painel/enviar-pix");
  revalidatePath("/painel/historico");
  return { ok: true, mensagem: resultado.mensagem };
}
