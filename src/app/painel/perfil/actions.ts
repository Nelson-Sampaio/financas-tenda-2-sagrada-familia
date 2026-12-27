"use server";

import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth-server";
import { salvarPerfilCasal } from "@/lib/perfil-server";

export interface EstadoFormularioPerfil {
  ok: boolean | null;
  mensagem: string | null;
}

async function bytesDoArquivo(formData: FormData, nome: string) {
  const arquivo = formData.get(nome);
  if (!(arquivo instanceof File) || arquivo.size === 0) return null;
  return new Uint8Array(await arquivo.arrayBuffer());
}

export async function salvarPerfilAction(
  _estadoAnterior: EstadoFormularioPerfil,
  formData: FormData,
): Promise<EstadoFormularioPerfil> {
  const sessao = await exigirSessao("/painel/perfil");
  const resultado = await salvarPerfilCasal(sessao, {
    nomeUsuario: String(formData.get("nomeUsuario") ?? ""),
    nomeConjuge: String(formData.get("nomeConjuge") ?? ""),
    fotoUsuario: await bytesDoArquivo(formData, "fotoUsuario"),
    fotoConjuge: await bytesDoArquivo(formData, "fotoConjuge"),
    removerFotoUsuario: formData.get("removerFotoUsuario") === "on",
    removerFotoConjuge: formData.get("removerFotoConjuge") === "on",
  });
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  revalidatePath("/painel");
  revalidatePath("/painel/perfil");
  revalidatePath("/painel/lanche");
  return { ok: true, mensagem: resultado.mensagem };
}
