"use client";

import { useActionState } from "react";
import {
  apagarLancheAction,
  salvarLancheAction,
  type EstadoFormularioLanche,
} from "@/app/painel/lanche/actions";
import { LIMITE_TEXTO_LANCHE } from "@/lib/lanche";
import {
  IconeAlerta,
  IconeCesta,
  IconeConfirmar,
  IconeExcluir,
} from "./icones";

const ESTADO_INICIAL: EstadoFormularioLanche = { ok: null, mensagem: null };

function Mensagem({ estado }: { estado: EstadoFormularioLanche }) {
  return (
    <div aria-live="polite">
      {estado.mensagem ? (
        <p
          role={estado.ok ? "status" : "alert"}
          className={
            estado.ok
              ? "flex gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
              : "flex gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          }
        >
          {estado.ok ? (
            <IconeConfirmar tamanho={20} className="mt-0.5 shrink-0" />
          ) : (
            <IconeAlerta tamanho={20} className="mt-0.5 shrink-0" />
          )}
          <span>{estado.mensagem}</span>
        </p>
      ) : null}
    </div>
  );
}

export function LancheForm({ anotacaoAtual }: { anotacaoAtual: string | null }) {
  const [estadoSalvar, acaoSalvar, salvando] = useActionState(
    salvarLancheAction,
    ESTADO_INICIAL,
  );
  const [estadoApagar, acaoApagar, apagando] = useActionState(
    apagarLancheAction,
    ESTADO_INICIAL,
  );

  return (
    <div className="space-y-3">
      <form action={acaoSalvar} className="space-y-3">
        <label htmlFor="lanche-texto" className="block text-xl font-bold">
          O que nosso casal vai levar
        </label>
        <input
          id="lanche-texto"
          name="texto"
          type="text"
          defaultValue={anotacaoAtual ?? ""}
          maxLength={LIMITE_TEXTO_LANCHE}
          placeholder="Ex.: bolo de cenoura e suco de laranja"
          className="min-h-14 w-full rounded-xl border border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <Mensagem estado={estadoSalvar} />
        <button
          type="submit"
          disabled={salvando}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-base font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeCesta tamanho={22} />
          {salvando
            ? "Anotando…"
            : anotacaoAtual
              ? "Atualizar anotação"
              : "Anotar para o grupo"}
        </button>
      </form>

      {anotacaoAtual ? (
        <form action={acaoApagar} className="space-y-3">
          <Mensagem estado={estadoApagar} />
          <button
            type="submit"
            disabled={apagando}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-bold text-red-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <IconeExcluir tamanho={20} />
            {apagando ? "Apagando…" : "Apagar minha anotação"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
