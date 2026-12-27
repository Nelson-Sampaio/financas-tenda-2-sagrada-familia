import { CabecalhoTela } from "@/components/painel-ui";
import {
  IconeCesta,
  IconeCasais,
  IconePix,
  IconeStatus,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";

/** Ajuda simples do casal (Bloco 4). */
export default async function AjudaPage() {
  await exigirSessao("/painel/ajuda");
  const itens = [
    {
      Icone: IconePix,
      pergunta: "Como funciona a mensalidade?",
      resposta:
        "Cada casal contribui com R$ 50,00 por mês. O valor arrecadado é usado só para a babá e outras necessidades de todos do grupo.",
    },
    {
      Icone: IconeCesta,
      pergunta: "E o lanche da reunião?",
      resposta:
        "O lanche é livre escolha de cada casal, combinado por fora. Ele não entra no valor do grupo nem no saldo.",
    },
    {
      Icone: null,
      pergunta: "O que significam os status?",
      resposta:
        "Pendente: comprovante ainda não enviado. Aguardando: comprovante enviado, esperando confirmação. Pago: confirmado e já dentro do saldo. Recusado: o motivo aparece no seu histórico para você enviar de novo.",
    },
    {
      Icone: IconeCasais,
      pergunta: "Quem vê o meu pagamento?",
      resposta:
        "Você vê o seu status e os totais do grupo. Status e comprovantes de outros casais não são exibidos para você.",
    },
  ];
  return (
    <main className="space-y-6">
      <CabecalhoTela titulo="Ajuda" subtitulo="Como funciona o Tenda 2" />
      <div className="space-y-3">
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
    </main>
  );
}
