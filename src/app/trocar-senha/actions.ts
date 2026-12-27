"use server";

import { redirect } from "next/navigation";
import { trocarSenha } from "@/lib/auth-server";

export interface EstadoTrocaSenha {
  ok: boolean | null;
  mensagem: string | null;
}

export async function trocarSenhaAction(
  _estadoAnterior: EstadoTrocaSenha,
  formData: FormData,
): Promise<EstadoTrocaSenha> {
  const resultado = await trocarSenha({
    email: String(formData.get("email") ?? ""),
    senhaAtual: String(formData.get("senhaAtual") ?? ""),
    novaSenha: String(formData.get("novaSenha") ?? ""),
    confirmacao: String(formData.get("confirmacao") ?? ""),
  });
  if (!resultado.ok) return { ok: false, mensagem: resultado.erro };
  redirect("/?msg=senha-trocada");
}
