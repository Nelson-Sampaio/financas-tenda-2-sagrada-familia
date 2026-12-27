import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { CabecalhoTela } from "@/components/painel-ui";
import { PerfilForm } from "@/components/perfil-form";
import {
  IconePerfil,
  IconeSair,
  IconeSenha,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { nomeApresentacaoCasal } from "@/lib/perfil";
import { carregarPerfilCasal } from "@/lib/perfil-server";

/** Perfil do casal (v2): personalização de apresentação, um login. */
export default async function PerfilPage() {
  const sessao = await exigirSessao("/painel/perfil");
  const perfil = await carregarPerfilCasal(sessao.casalId);

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Perfil"
        subtitulo="Um acesso por casal; estes dados são a apresentação de vocês no grupo"
      />

      <section className="rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">Vocês aparecem como</p>
        <p className="mt-1 text-xl font-bold">
          {perfil ? nomeApresentacaoCasal(perfil) : sessao.nome}
        </p>
        <p className="mt-1 text-sm text-muted">{sessao.email}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
          <IconePerfil tamanho={16} />
          {sessao.perfil === "ADMIN" ? "Administrador" : "Casal"}
        </p>
      </section>

      {perfil ? (
        <PerfilForm perfil={perfil} />
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Você está como administrador, sem casal vinculado para
          personalizar. Cada casal personaliza nomes e fotos no acesso dele.
        </p>
      )}

      <section className="space-y-3">
        <Link
          href="/trocar-senha"
          className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
        >
          <IconeSenha tamanho={20} /> Trocar minha senha
        </Link>
        <div className="rounded-xl border border-dashed border-line bg-surface p-4 text-sm text-muted">
          <p className="font-bold text-ink">Spotify</p>
          <p className="mt-1">
            Vincular o Spotify fica para uma versão futura, como combinado.
          </p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface text-base font-bold text-ink transition hover:border-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            <IconeSair tamanho={20} /> Sair
          </button>
        </form>
      </section>
    </main>
  );
}
