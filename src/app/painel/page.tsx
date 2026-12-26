import { AreaPlaceholder } from "@/components/area-placeholder";
import { exigirSessao } from "@/lib/auth-server";

/** Área do casal (placeholder do Bloco 3; painel real é o Bloco 4). */
export default async function PainelPage() {
  const sessao = await exigirSessao("/painel");
  return (
    <AreaPlaceholder
      titulo="Painel do casal"
      descricao="Aqui entram o seu pagamento do mês e os totais do grupo, no próximo bloco."
      sessao={sessao}
    />
  );
}
