import Link from "next/link";
import { CabecalhoTela } from "@/components/painel-ui";
import { exigirSessao } from "@/lib/auth-server";
import { carregarCestasDoMes } from "@/lib/lanche-server";
import { contarNaoLidas } from "@/lib/notificacoes";
import { carregarNotificacoes } from "@/lib/notificacoes-server";
import { formatarData } from "@/lib/painel";
import { carregarVisaoPainel } from "@/lib/painel-server";
import { marcarLidasAction } from "./actions";

/** Sino de notificações (v2): cesta, alergia, pagamento e lembretes. */
export default async function NotificacoesPage() {
  const sessao = await exigirSessao("/painel/notificacoes");
  const [visao, cestas] = await Promise.all([
    carregarVisaoPainel(sessao.casalId),
    carregarCestasDoMes(sessao),
  ]);
  const notificacoes = await carregarNotificacoes(sessao, {
    meuStatus: visao.resumo.meuStatus,
    minhaCestaPublicada: cestas.minhaCesta?.status === "PUBLICADA",
  });
  const naoLidas = contarNaoLidas(notificacoes);

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Notificações"
        subtitulo={
          naoLidas > 0 ? `${naoLidas} não lidas` : "Tudo lido por aqui"
        }
      />
      {notificacoes.some((n) => !n.lida && !n.derivada) ? (
        <form action={marcarLidasAction}>
          <button
            type="submit"
            className="min-h-12 w-full rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            Marcar todas como lidas
          </button>
        </form>
      ) : null}
      {notificacoes.length > 0 ? (
        <ul className="space-y-3">
          {notificacoes.map((n) => {
            const conteudo = (
              <>
                <span
                  aria-hidden
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl ${
                    n.lida ? "bg-stone-100" : "bg-amber-100"
                  }`}
                >
                  🔔
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{n.titulo}</span>
                  <span className="block text-sm text-muted">{n.texto}</span>
                  <span className="mt-1 block text-xs text-muted">
                    {n.derivada ? "Lembrete do app" : formatarData(n.criadoEm)}
                    {n.lida ? " · lida" : ""}
                  </span>
                </span>
                {n.href ? (
                  <span aria-hidden className="font-bold text-primary">›</span>
                ) : null}
              </>
            );
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link
                    href={n.href}
                    className="flex min-h-12 items-center gap-4 rounded-xl border border-line bg-surface p-4 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {conteudo}
                  </Link>
                ) : (
                  <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
                    {conteudo}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Nenhuma notificação por enquanto. Cestas de lanche, avisos de
          alergia e lembretes da contribuição aparecem aqui.
        </p>
      )}
    </main>
  );
}
