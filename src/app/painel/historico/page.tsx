import { AvisoDemonstracao, CabecalhoTela, StatusBadge } from "@/components/painel-ui";
import { IconeHistorico } from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { nomeMesCapitalizado, siglaMes } from "@/lib/painel";
import { carregarVisaoPainel } from "@/lib/painel-server";
import { formatarReais } from "@/lib/regras";

/** Histórico do casal (Bloco 4), referência v2 tela 04. */
export default async function HistoricoPage() {
  const sessao = await exigirSessao("/painel/historico");
  const visao = await carregarVisaoPainel(sessao.casalId);

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Histórico"
        subtitulo="Depósitos: mês de referência, valor e status"
      />

      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      {visao.historico.length > 0 ? (
        <ul className="space-y-3">
          {visao.historico.map((item) => (
            <li
              key={`${item.ano}-${item.mes}`}
              className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4"
            >
              <span
                aria-hidden
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
              >
                {siglaMes(item.mes)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {nomeMesCapitalizado(item.mes)} de {item.ano}{" "}
                  <span className="whitespace-nowrap">
                    {formatarReais(item.valorCentavos)}
                  </span>
                </p>
                <p className="text-sm text-muted">
                  Mensalidade {formatarReais(item.valorCentavos)}
                </p>
                {item.status === "RECUSADO" && item.motivoRecusa ? (
                  <p className="mt-1 text-sm text-red-800">
                    Motivo: {item.motivoRecusa}
                  </p>
                ) : null}
              </div>
              <StatusBadge status={item.status} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-line bg-surface p-6 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <IconeHistorico tamanho={36} />
          </span>
          <p className="mt-3 text-sm text-muted">
            {sessao.perfil === "ADMIN"
            ? "Você está como administrador, sem histórico de casal vinculado."
              : "Nenhum pagamento no seu histórico ainda."}
          </p>
        </div>
      )}
    </main>
  );
}
