"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  enviarComprovanteAction,
  type EstadoFormularioEnvio,
} from "@/app/painel/enviar-pix/actions";
import { reaisParaCentavos } from "@/lib/admin";
import { compararValorPix, mensagemValorPix } from "@/lib/comprovante";
import { formatarReais } from "@/lib/regras";
import {
  IconeAlerta,
  IconeArquivo,
  IconeConfirmar,
  IconeHistorico,
  IconeInicio,
  IconePix,
  IconeUpload,
  IconeVoltar,
} from "./icones";

const ESTADO_INICIAL: EstadoFormularioEnvio = { ok: null, mensagem: null };

/**
 * Enviar Pix (v2): input de valor com alerta acima/abaixo do definido
 * (só o definido é aceito), revisão antes de enviar (frame 05) e
 * confirmação de enviado (frame 06).
 */
export function EnviarComprovanteForm({
  jaEnviou,
  valorDefinidoCentavos,
  mesNome,
}: {
  jaEnviou: boolean;
  valorDefinidoCentavos: number;
  mesNome: string;
}) {
  const [estado, acao, enviando] = useActionState(
    enviarComprovanteAction,
    ESTADO_INICIAL,
  );
  const [nomeArquivo, setNomeArquivo] = useState<string | null>(null);
  const [valorTexto, setValorTexto] = useState("");
  const [revisando, setRevisando] = useState(false);

  const valorDigitado = reaisParaCentavos(valorTexto);
  const comparacao = compararValorPix(valorDigitado, valorDefinidoCentavos);
  const valorOk = comparacao === "IGUAL";
  const podeRevisar = valorOk && Boolean(nomeArquivo);

  if (estado.ok) {
    return (
      <section
        aria-label="Comprovante enviado"
        className="anim-fade-up rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center"
      >
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
          <IconeConfirmar tamanho={48} />
        </span>
        <h2 className="mt-4 text-2xl font-bold text-emerald-900">
          Comprovante enviado
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-emerald-900">
          {estado.mensagem}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link
            href="/painel"
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeInicio tamanho={20} /> Voltar ao painel
          </Link>
          <Link
            href="/painel/historico"
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeHistorico tamanho={20} /> Ver histórico
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form action={acao} className="space-y-4">
      <div className={revisando ? "hidden" : "space-y-4"}>
        <div>
          <label htmlFor="valor" className="text-sm font-semibold text-muted">
            Valor da contribuição de {mesNome}
          </label>
          <div className="relative mt-2">
            <span
              aria-hidden
              className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted"
            >
              R$
            </span>
            <input
              id="valor"
              name="valor"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              value={valorTexto}
              onChange={(e) => setValorTexto(e.target.value)}
              placeholder="50,00"
              aria-describedby="valor-ajuda"
              className="min-h-14 w-full rounded-lg border border-line bg-surface pl-12 pr-4 text-lg font-bold text-ink placeholder:text-muted/60 focus:border-primary focus:outline-2 focus:outline-primary/40"
            />
          </div>
          <p
            id="valor-ajuda"
            aria-live="polite"
            className={`mt-2 rounded-lg px-3 py-2 text-sm font-medium ${
              valorTexto === ""
                ? "bg-stone-100 text-muted"
                : valorOk
                  ? "bg-emerald-50 text-emerald-900"
                  : "bg-amber-50 text-amber-900"
            }`}
          >
            {mensagemValorPix(comparacao, formatarReais(valorDefinidoCentavos))}
          </p>
        </div>

        <label
          htmlFor="comprovante"
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface px-6 py-8 text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
        >
          <span className="text-primary">
            <IconeUpload tamanho={36} />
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

        <button
          type="button"
          disabled={!podeRevisar}
          onClick={() => setRevisando(true)}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-base font-bold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeArquivo tamanho={22} /> Revisar comprovante
        </button>
        {!podeRevisar ? (
          <p className="text-center text-xs text-muted">
            Digite o valor definido e anexe o comprovante para revisar.
          </p>
        ) : null}
      </div>

      {revisando ? (
        <section
          aria-label="Revisar comprovante"
          className="anim-fade-up space-y-4 rounded-xl border border-line bg-surface p-5"
        >
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <IconePix tamanho={24} className="text-primary" /> Revisar
            comprovante
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Mês de referência</dt>
              <dd className="font-bold capitalize">{mesNome}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Valor</dt>
              <dd className="font-bold">
                {formatarReais(valorDigitado ?? valorDefinidoCentavos)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Arquivo</dt>
              <dd className="min-w-0 truncate font-bold">{nomeArquivo}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Depois de enviar</dt>
              <dd className="font-bold">Aguardando confirmação</dd>
            </div>
          </dl>
          <p className="text-sm text-muted">
            O saldo do grupo só muda quando o administrador confirmar.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRevisando(false)}
              className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeVoltar tamanho={20} /> Voltar e corrigir
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <IconePix tamanho={20} />
              {enviando
                ? "Enviando…"
                : jaEnviou
                  ? "Substituir comprovante"
                  : "Enviar para confirmação"}
            </button>
          </div>
        </section>
      ) : null}

      <div aria-live="polite">
        {estado.mensagem && !estado.ok ? (
          <p
            role="alert"
            className="flex gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          >
            <IconeAlerta tamanho={20} className="mt-0.5 shrink-0" />
            <span>{estado.mensagem}</span>
          </p>
        ) : null}
      </div>
    </form>
  );
}
