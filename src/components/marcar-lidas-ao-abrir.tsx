"use client";

import { useEffect, useRef } from "react";
import { marcarLidasAction } from "@/app/painel/notificacoes/actions";

/**
 * Abrir a lista de notificações é ler: marca tudo como lido uma
 * vez, sem recarregar a tela — o badge do sino zera na próxima
 * navegação e não volta sem evento novo.
 */
export function MarcarLidasAoAbrir({ temNaoLidas }: { temNaoLidas: boolean }) {
  const jaMarcou = useRef(false);
  useEffect(() => {
    if (!temNaoLidas || jaMarcou.current) return;
    jaMarcou.current = true;
    void marcarLidasAction().catch(() => {
      // Sem rede, o botão manual continua disponível na tela.
      jaMarcou.current = false;
    });
  }, [temNaoLidas]);
  return null;
}
