"use client";

import { useState } from "react";
import { IconeCheck, IconeCopiar } from "./icones";

/** Botão de copiar a chave Pix, com confirmação curta. */
export function CopiarChavePix({ chave }: { chave: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(chave);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }
  return (
    <button
      type="button"
      onClick={copiar}
      aria-label="Copiar chave Pix"
      className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-lg border border-primary px-3 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
    >
      {copiado ? <IconeCheck tamanho={20} /> : <IconeCopiar tamanho={20} />}
      {copiado ? "Copiado" : "Copiar"}
    </button>
  );
}
