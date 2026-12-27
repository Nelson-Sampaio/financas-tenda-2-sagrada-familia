"use client";

import { useActionState } from "react";
import {
  trocarSenhaAction,
  type EstadoTrocaSenha,
} from "@/app/trocar-senha/actions";
import { IconeAlerta, IconeSenha } from "./icones";
// Espelha TAMANHO_MINIMO_SENHA de src/lib/auth.ts (server).

const ESTADO_INICIAL: EstadoTrocaSenha = { ok: null, mensagem: null };
const CAMPO =
  "mt-2 min-h-14 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40";

export function TrocarSenhaForm({ emailInicial = "" }: { emailInicial?: string }) {
  const [estado, acao, enviando] = useActionState(
    trocarSenhaAction,
    ESTADO_INICIAL,
  );
  return (
    <form action={acao} className="space-y-5" aria-label="Trocar senha">
      <div>
        <label htmlFor="email" className="text-sm font-semibold text-muted">
          E-mail do casal
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={emailInicial}
          placeholder="casal@exemplo.com"
          className={CAMPO}
        />
      </div>
      <div>
        <label htmlFor="senhaAtual" className="text-sm font-semibold text-muted">
          Senha atual (a que o administrador gerou)
        </label>
        <input
          id="senhaAtual"
          name="senhaAtual"
          type="password"
          autoComplete="current-password"
          required
          className={CAMPO}
        />
      </div>
      <div>
        <label htmlFor="novaSenha" className="text-sm font-semibold text-muted">
          Nova senha (pelo menos 8 caracteres)
        </label>
        <input
          id="novaSenha"
          name="novaSenha"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={CAMPO}
        />
      </div>
      <div>
        <label htmlFor="confirmacao" className="text-sm font-semibold text-muted">
          Confirmar nova senha
        </label>
        <input
          id="confirmacao"
          name="confirmacao"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={CAMPO}
        />
      </div>
      <div aria-live="polite">
        {estado.mensagem ? (
          <p
            role="alert"
            className="flex gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          >
            <IconeAlerta tamanho={20} className="mt-0.5 shrink-0" />
            <span>{estado.mensagem}</span>
          </p>
        ) : null}
      </div>
      <button
        type="submit"
        disabled={enviando}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-bold text-white transition hover:bg-primary-dark disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <IconeSenha tamanho={22} />
        {enviando ? "Trocando…" : "Trocar senha"}
      </button>
    </form>
  );
}
