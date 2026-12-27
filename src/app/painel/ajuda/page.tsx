import { CabecalhoTela } from "@/components/painel-ui";
import { BotaoInstalarApp } from "@/components/pwa";
import { IconeCasais, IconePix, IconeStatus } from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";

/** Ajuda simples do casal (Bloco 4). */
export default async function AjudaPage() {
  await exigirSessao("/painel/ajuda");
  const itens = [
    {
      Icone: IconePix,
      pergunta: "Como funciona a mensalidade?",
      resposta:
        "R$ 50,00 por mês, para a babá e necessidades do grupo.",
    },
    {
      Icone: null,
      pergunta: "O que significam os status?",
      resposta:
        "Pendente: não enviado. Aguardando: esperando confirmação. Pago: confirmado. Recusado: motivo no histórico; envie de novo.",
    },
    {
      Icone: IconeCasais,
      pergunta: "Quem vê o meu pagamento?",
      resposta:
        "Você vê seu status e os totais do grupo. Outros casais não são exibidos.",
    },
  ];
  return (
    <main className="space-y-6">
      <CabecalhoTela titulo="Ajuda" />
      <div className="grid items-start gap-3 md:grid-cols-2">
        {itens.map((item) => (
          <section
            key={item.pergunta}
            className="rounded-xl border border-line bg-surface p-5"
          >
            <h2 className="flex items-center gap-2 font-bold">
              {item.Icone ? (
                <item.Icone tamanho={24} className="shrink-0 text-primary" />
              ) : (
                <IconeStatus
                  status="CONFIRMADO"
                  tamanho={24}
                  className="shrink-0 text-primary"
                />
              )}
              {item.pergunta}
            </h2>
            <p className="mt-2 text-sm text-muted">{item.resposta}</p>
          </section>
        ))}
      </div>
      <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 className="font-bold">Instalar no celular</h2>
        <BotaoInstalarApp />
        <p className="text-sm text-muted">
          No iPhone: toque em Compartilhar e depois em Adicionar à Tela de
          Início.
        </p>
      </section>
    </main>
  );
}
