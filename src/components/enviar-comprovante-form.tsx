"use client";

import { useActionState, useState } from "react";
import {
  enviarComprovanteAction,
  type EstadoFormularioEnvio,
} from "@/app/painel/enviar-pix/actions";

const ESTADO_INICIAL: EstadoFormularioEnvio = { ok: null, mensagem: null };

export function EnviarComprovanteForm({
  jaEnviou,
}: {
  /** true quando já há comprovante aguardando (botão vira substituir) */
  jaEnviou: boolean;
}) {
  const [estado, acao, enviando] = useActionState(
    enviarComprovanteAction,
    ESTADO_INICIAL,
  );
  const [nomeArquivo, setNomeArquivo] = useState<string | null>(null);

  return (
    <form action={acao} className="space-y-4">
      <label
        htmlFor="comprovante"
        className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface px-6 py-8 text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
      >
        <span aria-hidden className="text-3xl font-bold text-primary">
          ↑
        </span>
        <span className="font-bold">
          {nomeArquivo ?? "Toque para anexar imagem ou PDF"}
        </span>
        <span className="text-sm text-muted">
          Comprovante do Pix · JPG, PNG, WebP ou PDF · até 4 MB
        </span>
        <input
          id="comprovante"
          name="comprovante"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          onChange={(evento) =>
            setNomeArquivo(evento.target.files?.[0]?.name ?? null)
          }
        />
      </label>

      <div aria-live="polite">
        {estado.mensagem ? (
          <p
            role={estado.ok ? "status" : "alert"}
            className={
              estado.ok
                ? "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
                : "rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            }
          >
            {estado.mensagem}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="flex min-h-14 w-full items-center justify-center rounded-lg bg-primary px-4 text-base font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {enviando
          ? "Enviando…"
          : jaEnviou
            ? "Substituir comprovante"
            : "Enviar para confirmação"}
      </button>
    </form>
  );
}
