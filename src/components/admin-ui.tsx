import Link from "next/link";
import {
  confirmarAction,
  reativarCasalAction,
  recusarAction,
  removerCasalAction,
} from "@/app/admin/actions";
import { iniciais } from "@/lib/admin";
import type { PagamentoAdmin, VisaoAdmin } from "@/lib/admin-server";
import { formatarData, nomeMes, nomeMesCapitalizado } from "@/lib/painel";
import { formatarReais } from "@/lib/regras";
import { StatusBadge } from "./painel-ui";
import {
  IconeAlerta,
  IconeArquivo,
  IconeCalendario,
  IconeCasais,
  IconeCheck,
  IconeConfirmar,
  IconeExcluir,
  IconeReativarCasal,
  IconeRemoverCasal,
  IconeSaldo,
  IconeTendencia,
} from "./icones";

export function FeedbackAdmin({
  msg,
  erro,
}: {
  msg?: string;
  erro?: string;
}) {
  if (msg) {
    return (
      <p
        role="status"
        className="flex gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
      >
        <IconeConfirmar tamanho={20} className="mt-0.5 shrink-0" />
        <span>{msg}</span>
      </p>
    );
  }
  if (erro) {
    return (
      <p
        role="alert"
        className="flex gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
      >
        <IconeAlerta tamanho={20} className="mt-0.5 shrink-0" />
        <span>{erro}</span>
      </p>
    );
  }
  return null;
}

/** Card do Mês + Card do Ano da Home do admin (v2). */
export function CardsMesAnoAdmin({ visao }: { visao: VisaoAdmin }) {
  const { resumo, contadores, resumoAno } = visao;
  const faltam = Math.max(0, contadores.ativos - contadores.pagos);
  return (
    <div className="space-y-3">
      <section
        aria-label="Card do mês"
        className="overflow-hidden rounded-xl bg-primary text-white shadow-lg shadow-primary/20"
      >
        <div className="flex items-center justify-between bg-primary-dark px-5 py-3 text-sm">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <IconeCalendario tamanho={18} />
            Card do Mês · {nomeMesCapitalizado(visao.mes)} de {visao.ano}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <IconeCasais tamanho={18} />
            {contadores.pagos}/{contadores.ativos} casais
          </span>
        </div>
        <div className="px-5 py-5">
          <p className="text-sm text-white/80">Saldo do mês</p>
          <p className="mt-1 text-4xl font-bold tracking-tight">
            {formatarReais(resumo.saldoCentavos)}
          </p>
          <p className="mt-2 text-sm text-white/85">
            {contadores.ativos} casais no grupo · {faltam}{" "}
            {faltam === 1 ? "casal faltando" : "casais faltando"} confirmar ·
            arrecadado {formatarReais(resumo.arrecadadoCentavos)} · gastos −
            {formatarReais(resumo.despesasCentavos)}
          </p>
        </div>
      </section>
      <section
        aria-label="Card do ano"
        className="rounded-xl border border-line bg-surface p-5"
      >
        <p className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-muted">
          <IconeTendencia tamanho={18} className="text-primary" />
          Card do Ano · {resumoAno.ano}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight">
          {formatarReais(resumoAno.saldoCentavos)}
        </p>
        <p className="mt-1 text-sm text-muted">
          Saldo acumulado do ano · arrecadado{" "}
          {formatarReais(resumoAno.arrecadadoCentavos)} · despesas pagas
          acumuladas {formatarReais(resumoAno.despesasCentavos)}
        </p>
      </section>
    </div>
  );
}

/** Resumo do mês no topo da área do admin. */
export function ResumoAdmin({ visao }: { visao: VisaoAdmin }) {
  const { resumo, contadores } = visao;
  return (
    <section
      aria-label="Resumo do mês"
      className="overflow-hidden rounded-xl bg-primary text-white shadow-lg shadow-primary/20"
    >
      <div className="flex items-center justify-between bg-primary-dark px-5 py-3 text-sm">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <IconeSaldo tamanho={18} />
          Tenda 2 · {nomeMesCapitalizado(visao.mes)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <IconeCasais tamanho={18} />
          {contadores.pagos}/{contadores.ativos} casais
        </span>
      </div>
      <div className="px-5 py-5">
        <p className="text-sm text-white/80">Saldo do grupo</p>
        <p className="mt-1 text-4xl font-bold tracking-tight">
          {formatarReais(resumo.saldoCentavos)}
        </p>
        <p className="mt-2 text-sm text-white/85">
          Arrecadado {formatarReais(resumo.arrecadadoCentavos)} · Despesas −
          {formatarReais(resumo.despesasCentavos)} · A receber{" "}
          {formatarReais(resumo.aReceberCentavos)}
        </p>
      </div>
    </section>
  );
}

export function AvatarCasal({ nome }: { nome: string }) {
  return (
    <span
      aria-hidden
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
    >
      {iniciais(nome)}
    </span>
  );
}

/** Card de comprovante aguardando, referência v2 tela 06. */
export function CardAguardando({ item }: { item: PagamentoAdmin }) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center gap-4">
        <AvatarCasal nome={item.casalNome} />
        <div className="min-w-0 flex-1">
          <h3 className="font-bold">{item.casalNome}</h3>
          <p className="text-sm text-muted">
            {formatarReais(item.valorCentavos)} · comprovante anexado
            {item.enviadoEm
              ? ` · enviado em ${formatarData(item.enviadoEm)}`
              : ""}
          </p>
          {item.comprovanteRef ? (
            <Link
              href={`/api/comprovante/${item.comprovanteRef}`}
              target="_blank"
              className="mt-1 inline-flex min-h-12 items-center gap-1.5 py-2 text-sm font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeArquivo tamanho={18} /> Ver comprovante
            </Link>
          ) : (
            <p className="mt-1 text-sm text-muted">
              Demonstração: nenhum arquivo real anexado.
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <form action={confirmarAction}>
          <input type="hidden" name="casalId" value={item.casalId} />
          <button
            type="submit"
            className="flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <IconeCheck tamanho={20} /> Confirmar
          </button>
        </form>
        <details className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-full border border-red-300 px-5 font-bold text-red-700 focus-visible:outline-2 focus-visible:outline-accent">
            <IconeExcluir tamanho={20} /> Recusar
          </summary>
          <form
            action={recusarAction}
            className="mt-3 w-full min-w-64 space-y-3 rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <input type="hidden" name="casalId" value={item.casalId} />
            <label className="block text-sm font-bold text-red-900">
              Motivo da recusa (o casal vai ver)
              <textarea
                name="motivo"
                required
                rows={3}
                placeholder="Ex.: comprovante ilegível, envie uma foto mais nítida"
                className="mt-2 w-full rounded-lg border border-line bg-surface px-3 py-3 font-normal text-ink focus-visible:outline-2 focus-visible:outline-accent"
              />
            </label>
            <p className="text-sm text-red-900">
              Tem certeza? O pagamento não entra no saldo e o casal poderá
              reenviar o comprovante.
            </p>
            <button
              type="submit"
              className="min-h-12 w-full rounded-full bg-red-700 px-5 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Confirmar recusa
            </button>
          </form>
        </details>
      </div>
    </article>
  );
}

/** Estado vazio "tudo confirmado", referência v2 tela 10. */
export function TudoConfirmado({ visao }: { visao: VisaoAdmin }) {
  return (
    <section className="py-6 text-center">
      <span className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-primary/10 text-primary">
        <IconeConfirmar tamanho={64} />
      </span>
      <h2 className="mt-6 text-2xl font-bold">Nenhum comprovante aguardando</h2>
      <p className="mx-auto mt-2 max-w-xs text-muted">
        {visao.contadores.pagos} casais confirmados, despesas de{" "}
        {formatarReais(visao.resumo.despesasCentavos)} lançadas e saldo de{" "}
        {formatarReais(visao.resumo.saldoCentavos)} em {nomeMes(visao.mes)}.
      </p>
      <Link
        href="/admin/casais"
        className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <IconeCasais tamanho={22} /> Ver casais do mês
      </Link>
    </section>
  );
}

export function LinhaCasalAdmin({ item }: { item: PagamentoAdmin }) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
     <div className="flex items-center gap-4">
      <AvatarCasal nome={item.casalNome} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{item.casalNome}</p>
        <p className="truncate text-sm text-muted">
          {item.casalEmail}
          {!item.casalAtivo ? " · inativo" : ""}
        </p>
        {item.status === "RECUSADO" && item.motivoRecusa ? (
          <p className="mt-1 text-sm text-red-800">
            Motivo: {item.motivoRecusa}
          </p>
        ) : null}
        {item.status === "CONFIRMADO" && item.confirmadoPorNome ? (
          <p className="mt-1 text-sm text-muted">
            Confirmado por {item.confirmadoPorNome}
            {item.confirmadoEm
              ? ` em ${formatarData(item.confirmadoEm)}`
              : ""}
          </p>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p className="font-bold">{formatarReais(item.valorCentavos)}</p>
        <StatusBadge status={item.status} />
      </div>
     </div>
      {item.casalAtivo ? (
        <details className="mt-2">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-bold text-red-700 focus-visible:outline-2 focus-visible:outline-accent">
            <IconeRemoverCasal tamanho={20} /> Remover casal
          </summary>
          <form
            action={removerCasalAction}
            className="mt-2 space-y-3 rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <input type="hidden" name="casalId" value={item.casalId} />
            <p className="text-sm text-red-900">
              Remover {item.casalNome} do grupo? O casal sai da contagem do
              mês e o acesso é barrado, mas o histórico financeiro é
              mantido. Dá para reativar depois.
            </p>
            <button
              type="submit"
              className="min-h-12 w-full rounded-full bg-red-700 px-5 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Confirmar remoção
            </button>
          </form>
        </details>
      ) : (
        <form action={reativarCasalAction} className="mt-2">
          <input type="hidden" name="casalId" value={item.casalId} />
          <button
            type="submit"
            className="flex min-h-12 items-center gap-2 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeReativarCasal tamanho={20} /> Reativar casal no grupo
          </button>
        </form>
      )}
    </article>
  );
}
