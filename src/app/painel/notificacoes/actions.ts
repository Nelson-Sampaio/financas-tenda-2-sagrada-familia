"use server";

import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth-server";
import { marcarNotificacoesLidas } from "@/lib/notificacoes-server";

export async function marcarLidasAction() {
  const sessao = await exigirSessao("/painel/notificacoes");
  await marcarNotificacoesLidas(sessao);
  revalidatePath("/painel/notificacoes");
  revalidatePath("/painel");
  revalidatePath("/admin");
}
