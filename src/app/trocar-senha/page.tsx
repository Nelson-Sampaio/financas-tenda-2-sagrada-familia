import Link from "next/link";
import { TrocarSenhaForm } from "@/components/trocar-senha-form";
import { IconeSenha, IconeVoltar } from "@/components/icones";
import { sessaoAtual } from "@/lib/auth-server";

/** Troca da senha do primeiro acesso (v2), frame 02 do Figma novo. */
export default async function TrocarSenhaPage() {
  const sessao = await sessaoAtual();
  return (
    <main className="anim-fade-up space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-[32px] font-bold leading-tight tracking-tight">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <IconeSenha tamanho={30} />
          </span>
          Trocar senha
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          No primeiro acesso, troque a senha que o administrador gerou por
          uma senha só do seu casal.
        </p>
      </header>
      <TrocarSenhaForm emailInicial={sessao?.email ?? ""} />
      <p className="text-center text-sm text-muted">
        <Link
          href={sessao ? "/painel/perfil" : "/"}
          className="inline-flex min-h-12 items-center gap-2 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <IconeVoltar tamanho={20} />
          {sessao ? "Voltar ao perfil" : "Voltar para entrar"}
        </Link>
      </p>
    </main>
  );
}
