import Link from "next/link";
import { EnviarComprovanteForm } from "@/components/enviar-comprovante-form";
import {
  AvisoDemonstracao,
  CabecalhoTela,
  StatusBadge,
} from "@/components/painel-ui";
import { exigirSessao } from "@/lib/auth-server";
import { carregarEstadoEnvio } from "@/lib/comprovante-server";
import { nomeMes } from "@/lib/painel";
import { formatarReais, VALOR_MENSALIDADE_CENTAVOS } from "@/lib/regras";

/** Envio do comprovante Pix (Bloco 5), referência v2 tela 03. */
export default async function EnviarPixPage() {
  const sessao = await exigirSessao("/painel/enviar-pix");
  const estado = await carregarEstadoEnvio(sessao);
  const agora = new Date();
  const mes = nomeMes(agora.getMonth() + 1);

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Enviar comprovante"
        subtitulo={`Mensalidade de ${mes}`}
      />

      {estado.demonstracao ? <AvisoDemonstracao /> : null}

      <section
        aria-label="Valor do mês"
        className="rounded-xl bg-primary px-5 py-5 text-white shadow-lg shadow-primary/20"
      >
        <p className="text-sm text-white/80">Valor fixo do mês</p>
        <p className="mt-1 text-4xl font-bold tracking-tight">
          {formatarReais(VALOR_MENSALIDADE_CENTAVOS)}
        </p>
        <p className="mt-2 text-sm text-white/85">
          Sem digitar valor: menos erro.
        </p>
      </section>

      {estado.semCasal ? (
        <section className="rounded-xl border border-line bg-surface p-6">
          <p className="font-bold">Você está como administrador</p>
          <p className="mt-2 text-sm text-muted">
            Quem envia o comprovante é cada casal, no acesso dele. Na sua
            área de administrador você confirma os comprovantes recebidos.
          </p>
          <Link
            href="/admin"
            className="mt-5 flex min-h-12 items-center justify-center rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Ir para a área do administrador
          </Link>
        </section>
      ) : estado.status === "CONFIRMADO" ? (
        <section className="rounded-xl border border-line bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="font-bold">Pagamento confirmado</p>
            <StatusBadge status="CONFIRMADO" />
          </div>
          <p className="mt-2 text-sm text-muted">
            Seu pagamento de {mes} já foi confirmado pelo administrador.
            Não precisa enviar outro comprovante.
          </p>
          {estado.comprovanteRef ? (
            <a
              href={`/api/comprovante/${estado.comprovanteRef}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 flex min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Ver meu comprovante
            </a>
          ) : null}
          <Link
            href="/painel"
            className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Voltar ao painel
          </Link>
        </section>
      ) : (
        <>
          {estado.status ? (
            <section className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="font-bold">Seu status em {mes}</p>
                <StatusBadge status={estado.status} />
              </div>
              {estado.status === "AGUARDANDO" ? (
                <p className="mt-2 text-sm text-muted">
                  Comprovante enviado, aguardando a confirmação do
                  administrador. Se enviou o arquivo errado, você pode
                  substituir enquanto não for confirmado.
                </p>
              ) : null}
              {estado.status === "RECUSADO" ? (
                <p className="mt-2 text-sm text-red-800">
                  Seu comprovante foi recusado
                  {estado.motivoRecusa ? `: ${estado.motivoRecusa}` : "."}{" "}
                  Envie um novo comprovante para voltar a aguardar
                  confirmação.
                </p>
              ) : null}
              {estado.status === "PENDENTE" ? (
                <p className="mt-2 text-sm text-muted">
                  Ainda não recebemos seu comprovante deste mês.
                </p>
              ) : null}
              {estado.comprovanteRef ? (
                <a
                  href={`/api/comprovante/${estado.comprovanteRef}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Ver comprovante enviado
                </a>
              ) : null}
            </section>
          ) : null}

          <EnviarComprovanteForm jaEnviou={estado.status === "AGUARDANDO"} />

          <p className="text-sm leading-relaxed text-muted">
            Ao enviar, seu status vira aguardando confirmação. Você pode
            substituir enquanto não for confirmado. O saldo do grupo só
            muda depois que o administrador confirmar.
          </p>
        </>
      )}
    </main>
  );
}
