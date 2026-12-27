import Link from "next/link";
import { logoutAction } from "@/app/actions";
import {
  CardAguardando,
  CardsMesAnoAdmin,
  FeedbackAdmin,
  TudoConfirmado,
} from "@/components/admin-ui";
import { SinoNotificacoes } from "@/components/sino-notificacoes";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
import {
  IconeCadastrarCasal,
  IconeCasais,
  IconeDespesas,
  IconeSair,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { carregarVisaoAdmin } from "@/lib/admin-server";
import { contarNaoLidas } from "@/lib/notificacoes";
import { carregarNotificacoes } from "@/lib/notificacoes-server";
import { nomeMes } from "@/lib/painel";

/** Confirmar pagamentos (Bloco 6), referências v2 telas 06 e 10. */
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; erro?: string }>;
}) {
  const sessao = await exigirSessao("/admin");
  const visao = await carregarVisaoAdmin();
  const notificacoes = await carregarNotificacoes(sessao, {
    meuStatus: null,
    minhaCestaPublicada: false,
  });
  const { msg, erro } = await searchParams;
  const aguardando = visao.aguardando.length;

  return (
    <main className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <CabecalhoTela
          titulo="Confirmar pagamentos"
          subtitulo={
            aguardando > 0
              ? `${aguardando} aguardando · ${nomeMes(visao.mes)}`
              : `Tudo confirmado · ${nomeMes(visao.mes)}`
          }
        />
        <div className="flex shrink-0 items-center gap-2">
          <SinoNotificacoes naoLidas={contarNaoLidas(notificacoes)} />
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex min-h-12 items-center gap-1.5 rounded-lg border border-line bg-surface px-4 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeSair tamanho={18} /> Sair
            </button>
          </form>
        </div>
      </div>

      <FeedbackAdmin msg={msg} erro={erro} />
      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <CardsMesAnoAdmin visao={visao} />

      <nav aria-label="Área do administrador" className="grid grid-cols-3 gap-2">
        {[
          { rotulo: "Casais do mês", Icone: IconeCasais, href: "/admin/casais" },
          { rotulo: "Despesas", Icone: IconeDespesas, href: "/admin/despesas" },
          {
            rotulo: "Cadastrar casal",
            Icone: IconeCadastrarCasal,
            href: "/admin/casais/novo",
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border border-line bg-surface px-2 py-2 text-center text-sm font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            <item.Icone tamanho={24} />
            {item.rotulo}
          </Link>
        ))}
      </nav>

      {aguardando > 0 ? (
        <section aria-label="Comprovantes aguardando confirmação" className="space-y-3">
          {visao.aguardando.map((item) => (
            <CardAguardando key={item.casalId} item={item} />
          ))}
        </section>
      ) : (
        <TudoConfirmado visao={visao} />
      )}

      <p className="text-sm text-muted">
        Você está como {sessao.nome} (administrador). Confirmar entra no
        saldo uma vez só; recusar exige motivo e o casal pode reenviar.
      </p>
    </main>
  );
}
