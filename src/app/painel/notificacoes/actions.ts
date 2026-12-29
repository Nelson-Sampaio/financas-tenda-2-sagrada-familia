"use server";

import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth-server";
import { carregarCestasDoMes } from "@/lib/lanche-server";
import {
  chaveCestaPublicada,
  marcarNotificacoesLidas,
} from "@/lib/notificacoes-server";
import { carregarVisaoPainel } from "@/lib/painel-server";

export async function marcarLidasAction() {
  const sessao = await exigirSessao("/painel/notificacoes");
  const [visao, cestas] = await Promise.all([
    carregarVisaoPainel(sessao.casalId),
    carregarCestasDoMes(sessao),
  ]);
  await marcarNotificacoesLidas(sessao, {
    meuStatus: visao.resumo.meuStatus,
    minhaCestaChave: chaveCestaPublicada(cestas.minhaCesta),
  });
  revalidatePath("/painel/notificacoes");
  revalidatePath("/painel");
  revalidatePath("/admin");
}
