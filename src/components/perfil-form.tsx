"use client";

import { useActionState } from "react";
import {
  salvarPerfilAction,
  type EstadoFormularioPerfil,
} from "@/app/painel/perfil/actions";
import type { PerfilCasal } from "@/lib/perfil";
import {
  IconeAlerta,
  IconeConfirmar,
  IconeFoto,
  IconePerfil,
} from "./icones";

const ESTADO_INICIAL: EstadoFormularioPerfil = { ok: null, mensagem: null };
const CAMPO =
  "mt-2 min-h-14 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40";

function CampoFoto({
  rotulo,
  nome,
  refAtual,
  nomeRemover,
}: {
  rotulo: string;
  nome: string;
  refAtual: string | null;
  nomeRemover: string;
}) {
  return (
    <div>
      <span className="text-sm font-semibold text-muted">{rotulo}</span>
      <div className="mt-2 flex items-center gap-4">
        {refAtual ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/foto/${refAtual}`}
            alt=""
            className="h-16 w-16 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <IconeFoto tamanho={32} />
          </span>
        )}
        <input
          name={nome}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={rotulo}
          className="min-w-0 flex-1 text-sm"
        />
      </div>
      <p className="mt-1 text-xs text-muted">JPG, PNG ou WebP, até 4 MB. Opcional.</p>
      {refAtual ? (
        <label className="mt-2 flex min-h-12 items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            name={nomeRemover}
            className="h-6 w-6 accent-[#125947]"
          />
          Remover esta foto
        </label>
      ) : null}
    </div>
  );
}

export function PerfilForm({ perfil }: { perfil: PerfilCasal }) {
  const [estado, acao, salvando] = useActionState(
    salvarPerfilAction,
    ESTADO_INICIAL,
  );
  return (
    <form action={acao} className="grid gap-6 md:grid-cols-2" aria-label="Personalizar perfil">
      <div>
        <label htmlFor="nomeUsuario" className="text-sm font-semibold text-muted">
          Seu nome
        </label>
        <input
          id="nomeUsuario"
          name="nomeUsuario"
          type="text"
          defaultValue={perfil.nomeUsuario ?? ""}
          placeholder="Ex.: Maria"
          className={CAMPO}
        />
      </div>
      <CampoFoto
        rotulo="Sua foto de perfil"
        nome="fotoUsuario"
        refAtual={perfil.fotoUsuarioRef}
        nomeRemover="removerFotoUsuario"
      />
      <div>
        <label htmlFor="nomeConjuge" className="text-sm font-semibold text-muted">
          Nome do cônjuge
        </label>
        <input
          id="nomeConjuge"
          name="nomeConjuge"
          type="text"
          defaultValue={perfil.nomeConjuge ?? ""}
          placeholder="Ex.: Carlos"
          className={CAMPO}
        />
      </div>
      <CampoFoto
        rotulo="Foto de perfil do cônjuge"
        nome="fotoConjuge"
        refAtual={perfil.fotoConjugeRef}
        nomeRemover="removerFotoConjuge"
      />
      <div aria-live="polite" className="md:col-span-2">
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
      <button
        type="submit"
        disabled={salvando}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary md:col-span-2 text-base font-bold text-white transition hover:bg-primary-dark disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <IconePerfil tamanho={22} />
        {salvando ? "Salvando…" : "Salvar perfil"}
      </button>
    </form>
  );
}
