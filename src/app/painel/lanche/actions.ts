"use server";

import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth-server";
import {
  apagarAnotacaoLanche,
  salvarAnotacaoLanche,
} from "@/lib/lanche-server";

export interface EstadoFormularioLanche {
  ok: boolean | null;
  mensagem: string | null;
}

export async function salvarLancheAction(
  _estadoAnterior: EstadoFormularioLanche,
  formData: FormData,
): Promise<EstadoFormularioLanche> {
  const sessao = await exigirSessao("/painel/lanche");
  const texto = formData.get("texto");
  const resultado = await salvarAnotacaoLanche(
    sessao,
    typeof texto === "string" ? texto : "",
  );
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  revalidatePath("/painel/lanche");
  revalidatePath("/painel");
  return { ok: true, mensagem: resultado.mensagem };
}

export async function apagarLancheAction(
  _estadoAnterior: EstadoFormularioLanche,
  _formData: FormData,
): Promise<EstadoFormularioLanche> {
  void _formData;
  const sessao = await exigirSessao("/painel/lanche");
  const resultado = await apagarAnotacaoLanche(sessao);
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  revalidatePath("/painel/lanche");
  revalidatePath("/painel");
  return { ok: true, mensagem: resultado.mensagem };
}
