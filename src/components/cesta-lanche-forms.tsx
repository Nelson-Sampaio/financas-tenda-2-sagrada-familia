"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  adicionarItensCestaAction,
  avisarAlergiaAction,
  publicarCestaAction,
  type EstadoFormularioLanche,
} from "@/app/painel/lanche/actions";
import { LIMITE_TEXTO_LANCHE } from "@/lib/lanche";
import {
  IconeAdicionar,
  IconeAlergia,
  IconeCesta,
  IconeConfirmar,
  IconeAlerta,
  IconeEnviar,
  IconeExcluir,
  IconeVoltar,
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

/**
 * Categoria da cesta (v2): digita item, [Adicionar] zera o input e
 * empilha na lista pré-adicionada; [Adicionar a Cesta] grava tudo.
 */
export function AdicionarItensCategoriaForm({
  categoria,
}: {
  categoria: string;
}) {
  const [estado, acao, salvando] = useActionState(
    adicionarItensCestaAction,
    ESTADO_INICIAL,
  );
  const [texto, setTexto] = useState("");
  const [itens, setItens] = useState<string[]>([]);

  function adicionarItem() {
    const limpo = texto.trim();
    if (!limpo) return;
    setItens((atuais) => [...atuais, limpo]);
    setTexto(""); // input zera e espera o próximo item
  }

  if (estado.ok) {
    return (
      <div className="space-y-4">
        <Mensagem estado={estado} />
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/painel/lanche"
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-center font-bold text-white focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeVoltar tamanho={20} /> Voltar às categorias
          </Link>
          <Link
            href="/painel/lanche"
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-center font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeCesta tamanho={20} /> Ver minha cesta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={acao} className="space-y-4">
      <input type="hidden" name="categoria" value={categoria} />
      {itens.map((item, i) => (
        <input key={`${item}-${i}`} type="hidden" name="itens" value={item} />
      ))}
      <div>
        <label htmlFor="item-lanche" className="text-sm font-semibold text-muted">
          Item de {categoria.toLowerCase()} que seu casal vai levar
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="item-lanche"
            type="text"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                adicionarItem();
              }
            }}
            maxLength={LIMITE_TEXTO_LANCHE}
            placeholder="Ex.: Cachorro-quente"
            className="min-h-14 min-w-0 flex-1 rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40"
          />
          <button
            type="button"
            onClick={adicionarItem}
            disabled={!texto.trim()}
            className="flex min-h-14 shrink-0 items-center gap-1.5 rounded-lg border border-primary bg-surface px-5 font-bold text-primary disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeAdicionar tamanho={20} /> Adicionar
          </button>
        </div>
      </div>

      {itens.length > 0 ? (
        <section aria-label="Itens pré-adicionados">
          <h2 className="font-bold">Pré-adicionados nesta categoria</h2>
          <ul className="mt-2 space-y-2">
            {itens.map((item, i) => (
              <li
                key={`${item}-${i}`}
                className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3"
              >
                <span className="min-w-0 flex-1 font-medium">{item}</span>
                <button
                  type="button"
                  onClick={() =>
                    setItens((atuais) => atuais.filter((_, j) => j !== i))
                  }
                  aria-label={`Remover ${item} da lista`}
                  className="flex min-h-12 shrink-0 items-center gap-1 px-2 font-bold text-red-700 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <IconeExcluir tamanho={18} /> Remover
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-sm text-muted">
          Adicione um item de cada vez. Eles ficam nesta lista até você
          tocar em Adicionar a Cesta.
        </p>
      )}

      <Mensagem estado={estado} />
      <button
        type="submit"
        disabled={salvando || itens.length === 0}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-base font-bold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <IconeCesta tamanho={22} />
        {salvando ? "Adicionando…" : "Adicionar a Cesta"}
      </button>
    </form>
  );
}

export function PublicarCestaForm() {
  const [estado, acao, publicando] = useActionState(
    publicarCestaAction,
    ESTADO_INICIAL,
  );
  return (
    <form action={acao} className="space-y-3">
      <Mensagem estado={estado} />
      <button
        type="submit"
        disabled={publicando}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 text-base font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <IconeEnviar tamanho={22} />
        {publicando ? "Publicando…" : "Publicar Cesta de Lanche"}
      </button>
    </form>
  );
}

export function AvisarAlergiaForm({ cestaId }: { cestaId: string }) {
  const [estado, acao, enviando] = useActionState(
    avisarAlergiaAction,
    ESTADO_INICIAL,
  );
  return (
    <form action={acao} className="space-y-3">
      <input type="hidden" name="cestaId" value={cestaId} />
      <label htmlFor="alergia-texto" className="flex items-center gap-2 font-bold">
        <IconeAlergia tamanho={22} className="text-accent" />
        Avisar sobre alergia dos filhos
      </label>
      <textarea
        id="alergia-texto"
        name="texto"
        required
        rows={3}
        maxLength={LIMITE_TEXTO_LANCHE}
        placeholder="Ex.: nosso filho é alérgico a amendoim"
        className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40"
      />
      <Mensagem estado={estado} />
      <button
        type="submit"
        disabled={enviando}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-accent bg-amber-50 px-4 font-bold text-amber-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <IconeEnviar tamanho={20} />
        {enviando ? "Enviando…" : "Enviar aviso ao casal responsável"}
      </button>
    </form>
  );
}
