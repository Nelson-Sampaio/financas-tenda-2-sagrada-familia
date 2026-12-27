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

/* ---------------- Cesta de lanche (v2) ---------------- */

import {
  adicionarItensCesta,
  avisarAlergia,
  publicarCesta,
  removerItemCesta,
} from "@/lib/lanche-server";

function revalidarLanche() {
  revalidatePath("/painel/lanche");
  revalidatePath("/painel");
  revalidatePath("/painel/notificacoes");
}

export async function adicionarItensCestaAction(
  _estadoAnterior: EstadoFormularioLanche,
  formData: FormData,
): Promise<EstadoFormularioLanche> {
  const sessao = await exigirSessao("/painel/lanche");
  const categoria = String(formData.get("categoria") ?? "");
  const itens = formData
    .getAll("itens")
    .filter((v): v is string => typeof v === "string");
  const resultado = await adicionarItensCesta(sessao, categoria, itens);
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  revalidarLanche();
  return { ok: true, mensagem: resultado.mensagem };
}

export async function publicarCestaAction(
  _estadoAnterior: EstadoFormularioLanche,
  _formData: FormData,
): Promise<EstadoFormularioLanche> {
  void _formData;
  const sessao = await exigirSessao("/painel/lanche");
  const resultado = await publicarCesta(sessao);
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  revalidarLanche();
  return { ok: true, mensagem: resultado.mensagem };
}

export async function removerItemCestaAction(formData: FormData) {
  const sessao = await exigirSessao("/painel/lanche");
  await removerItemCesta(sessao, String(formData.get("itemId") ?? ""));
  revalidarLanche();
}

export async function avisarAlergiaAction(
  _estadoAnterior: EstadoFormularioLanche,
  formData: FormData,
): Promise<EstadoFormularioLanche> {
  const sessao = await exigirSessao("/painel/lanche");
  const resultado = await avisarAlergia(
    sessao,
    String(formData.get("cestaId") ?? ""),
    String(formData.get("texto") ?? ""),
  );
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  revalidarLanche();
  return { ok: true, mensagem: resultado.mensagem };
}
