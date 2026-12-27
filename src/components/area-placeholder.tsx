import { logoutAction } from "@/app/actions";
import type { Sessao } from "@/lib/auth";
import { IconePerfil, IconeSair } from "./icones";

/** Placeholder protegido do Bloco 3: prova login, perfil e logout. */
export function AreaPlaceholder({
  titulo,
  descricao,
  sessao,
}: {
  titulo: string;
  descricao: string;
  sessao: Sessao;
}) {
  return (
    <main>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight">
        {titulo}
      </h1>
      <p className="mt-1 text-[15px] text-muted">{descricao}</p>

      <section className="mt-8 rounded-xl border border-line bg-surface p-6">
        <p className="text-sm text-muted">Você entrou como</p>
        <p className="mt-1 text-xl font-bold">{sessao.nome}</p>
        <p className="mt-1 text-sm text-muted">{sessao.email}</p>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
          <IconePerfil tamanho={16} />
          Perfil: {sessao.perfil === "ADMIN" ? "Administrador" : "Casal"}
        </p>
      </section>

      <form action={logoutAction} className="mt-8">
        <button
          type="submit"
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface text-base font-bold text-ink transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeSair tamanho={20} /> Sair
        </button>
      </form>
    </main>
  );
}
