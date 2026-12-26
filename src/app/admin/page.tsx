import { AreaPlaceholder } from "@/components/area-placeholder";
import { exigirSessao } from "@/lib/auth-server";

/** Área do administrador (placeholder do Bloco 3; admin real é o Bloco 6). */
export default async function AdminPage() {
  const sessao = await exigirSessao("/admin");
  return (
    <AreaPlaceholder
      titulo="Administração"
      descricao="Aqui entram confirmações de pagamento, casais e a despesa da babá, nos próximos blocos."
      sessao={sessao}
    />
  );
}
