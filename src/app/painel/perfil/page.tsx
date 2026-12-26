import { AreaPlaceholder } from "@/components/area-placeholder";
import { exigirSessao } from "@/lib/auth-server";

/** Perfil do casal: quem está logado e sair. */
export default async function PerfilPage() {
  const sessao = await exigirSessao("/painel/perfil");
  return (
    <AreaPlaceholder
      titulo="Perfil"
      descricao="Um acesso por casal."
      sessao={sessao}
    />
  );
}
