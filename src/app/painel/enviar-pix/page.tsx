import Link from "next/link";
import { EnviarComprovanteForm } from "@/components/enviar-comprovante-form";
import {
  AvisoDemonstracao,
  CabecalhoTela,
  StatusBadge,
} from "@/components/painel-ui";
import {
  IconeAlerta,
  IconeArquivo,
  IconeConfirmar,
  IconeInicio,
  IconeInfo,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { carregarEstadoEnvio } from "@/lib/comprovante-server";
import { nomeMes } from "@/lib/painel";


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

      {estado.semCasal ? (
        <section className="rounded-xl border border-line bg-surface p-6">
          <p className="flex items-center gap-2 font-bold">
            <IconeInfo tamanho={22} className="text-primary" /> Você está
            como administrador
          </p>
          <p className="mt-2 text-sm text-muted">
            Quem envia o comprovante é cada casal, no acesso dele. Na sua
            área de administrador você confirma os comprovantes recebidos.
          </p>
          <Link
            href="/admin"
            className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <IconeConfirmar tamanho={20} /> Ir para a área do administrador
          </Link>
        </section>
      ) : estado.status === "CONFIRMADO" ? (
        <section className="rounded-xl border border-line bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="flex items-center gap-2 font-bold">
              <IconeConfirmar tamanho={22} className="text-primary" />
              Pagamento confirmado
            </p>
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
              className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <IconeArquivo tamanho={20} /> Ver meu comprovante
            </a>
          ) : null}
          <Link
            href="/painel"
            className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <IconeInicio tamanho={20} /> Voltar ao painel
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
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                  <p className="flex items-center gap-2 font-bold text-red-900">
                    <IconeAlerta tamanho={20} /> Comprovante recusado
                  </p>
                  <p className="mt-1 text-sm text-red-900">
                    {estado.motivoRecusa
                      ? `Motivo do administrador: ${estado.motivoRecusa}`
                      : "O administrador recusou este comprovante."}{" "}
                    Envie um novo comprovante abaixo para voltar a aguardar
                    confirmação. O valor recusado não entrou no saldo.
                  </p>
                </div>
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
                  className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <IconeArquivo tamanho={20} /> Ver comprovante enviado
                </a>
              ) : null}
            </section>
          ) : null}

          <EnviarComprovanteForm
            jaEnviou={estado.status === "AGUARDANDO"}
            valorDefinidoCentavos={estado.valorDefinidoCentavos}
            mesNome={mes}
          />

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
