import {
  nomeMes,
  nomeMesCapitalizado,
  type VisaoPainel,
} from "@/lib/painel";
import { formatarReais, type StatusPagamento } from "@/lib/regras";
import {
  IconeArrecadado,
  IconeCasais,
  IconeDespesas,
  IconeInfo,
  IconeStatus,
} from "./icones";

const ESTILO_BADGE: Record<StatusPagamento, string> = {
  CONFIRMADO: "bg-emerald-100 text-emerald-800",
  AGUARDANDO: "bg-amber-100 text-amber-800",
  PENDENTE: "bg-stone-200 text-stone-700",
  RECUSADO: "bg-red-100 text-red-800",
};

const ROTULO_BADGE: Record<StatusPagamento, string> = {
  CONFIRMADO: "PAGO",
  AGUARDANDO: "AGUARDANDO",
  PENDENTE: "PENDENTE",
  RECUSADO: "RECUSADO",
};

export function StatusBadge({ status }: { status: StatusPagamento }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold tracking-wide ${ESTILO_BADGE[status]}`}
    >
      <IconeStatus status={status} tamanho={14} />
      {ROTULO_BADGE[status]}
    </span>
  );
}

/** Card principal verde das referências v2 (telas 02 e 05). */
export function SaldoCard({ visao }: { visao: VisaoPainel }) {
  const { resumo } = visao;
  return (
    <section
      aria-label="Saldo do grupo"
      className="overflow-hidden rounded-xl bg-primary text-white shadow-lg shadow-primary/20"
    >
      <div className="flex items-center justify-between bg-primary-dark px-5 py-3 text-sm">
        <span className="font-bold">
          {nomeMesCapitalizado(visao.mes)} de {visao.ano}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <IconeCasais tamanho={18} />
          {resumo.casaisConfirmados}/{resumo.casaisAtivos} casais
        </span>
      </div>
      <div className="px-5 py-5">
        <p className="text-sm text-white/80">Saldo do grupo</p>
        <p className="mt-1 text-4xl font-bold tracking-tight">
          {formatarReais(resumo.saldoCentavos)}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="flex items-center gap-1 text-white/70">
              <IconeArrecadado tamanho={16} /> Arrecadado
            </p>
            <p className="font-bold">{formatarReais(resumo.arrecadadoCentavos)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-white/70">
              <IconeDespesas tamanho={16} /> Gastos
            </p>
            <p className="font-bold">−{formatarReais(resumo.despesasCentavos)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AvisoDemonstracao() {
  return (
    <p className="flex gap-2 rounded-lg border border-accent/50 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <IconeInfo tamanho={20} className="mt-0.5 shrink-0 text-accent" />
      <span>Demonstração: números fictícios.</span>
    </p>
  );
}

export function CabecalhoTela({
  titulo,
  subtitulo,
}: {
  titulo: string;
  subtitulo?: string;
}) {
  return (
    <header>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight">
        {titulo}
      </h1>
      {subtitulo ? (
        <p className="mt-1 text-[15px] text-muted">{subtitulo}</p>
      ) : null}
    </header>
  );
}

export function subtituloMes(visao: VisaoPainel): string {
  return `${nomeMesCapitalizado(visao.mes)} de ${visao.ano}`;
}

export { nomeMes };
