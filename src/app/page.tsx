/**
 * Tela de login (v2): sem menu inferior, sem card de valor; área de
 * background preparada para a imagem da Sagrada Família que Nelson
 * vai gerar — basta salvar como public/sagrada-familia.jpg. Sem o
 * arquivo, mostra placeholder elegante em gradiente verde/âmbar.
 * Erro sempre genérico, sem revelar se o e-mail existe.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { redirect } from "next/navigation";
import { destinoAposLogin } from "@/lib/auth";
import { demoDevAtivo, sessaoAtual } from "@/lib/auth-server";
import { loginAction } from "./actions";
import { MENSAGEM_ERRO_LOGIN } from "@/lib/regras";

const CAMPO =
  "mt-2 min-h-14 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; msg?: string }>;
}) {
  const sessao = await sessaoAtual();
  if (sessao) redirect(destinoAposLogin(sessao.perfil));
  const { erro, msg } = await searchParams;
  const temImagem = existsSync(
    path.join(process.cwd(), "public", "sagrada-familia.jpg"),
  );

  return (
    <main>
      <section
        aria-label="Sagrada Família"
        className="anim-fade-up relative overflow-hidden rounded-xl shadow-lg shadow-primary/20"
      >
        <div
          aria-hidden
          className="anim-zoom-lento absolute inset-0 bg-cover bg-center"
          style={
            temImagem
              ? { backgroundImage: "url(/sagrada-familia.jpg)" }
              : {
                  backgroundImage:
                    "radial-gradient(circle at 78% 22%, rgba(217,148,46,0.85), transparent 42%), radial-gradient(circle at 18% 85%, rgba(217,148,46,0.35), transparent 45%), linear-gradient(150deg, #0a3d30 0%, #125947 55%, #1d7a5f 100%)",
                }
          }
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-primary-dark/85 via-primary-dark/25 to-transparent"
        />
        <div className="relative px-6 pb-7 pt-24 text-white">
          <p className="text-sm font-semibold uppercase tracking-wide text-white/85">
            Grupo de casais
          </p>
          <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight">
            Finanças Tenda 2
          </h1>
          <p className="mt-1 max-w-[30ch] text-[15px] leading-snug text-white/90">
            Queremos participar de todas as suas conquistas
          </p>
          {!temImagem ? (
            <p className="mt-3 text-xs text-white/70">
              Imagem da Sagrada Família em breve neste espaço.
            </p>
          ) : null}
        </div>
      </section>

      <form
        action={loginAction}
        className="anim-fade-up-1 mt-8 space-y-6"
        aria-label="Entrar"
      >
        <div>
          <label htmlFor="email" className="text-sm font-semibold text-muted">
            E-mail do casal
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="casal@exemplo.com"
            className={CAMPO}
          />
        </div>

        <div>
          <label htmlFor="senha" className="text-sm font-semibold text-muted">
            Senha
          </label>
          <input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className={CAMPO}
          />
        </div>

        <button
          type="submit"
          className="min-h-14 w-full rounded-lg bg-primary text-base font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Entrar
        </button>

        {msg === "senha-trocada" ? (
          <p
            role="status"
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-900"
          >
            Senha trocada! Entre com a nova senha.
          </p>
        ) : null}

        {erro ? (
          <p
            role="alert"
            className="rounded-lg border border-line bg-surface px-4 py-3 text-center text-sm font-semibold text-ink"
          >
            {MENSAGEM_ERRO_LOGIN}
          </p>
        ) : null}

        <p className="text-center text-sm text-muted">
          Primeiro acesso com a senha do administrador?{" "}
          <Link
            href="/trocar-senha"
            className="font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Trocar minha senha
          </Link>
        </p>
        <p className="text-center text-sm text-muted">Um acesso por casal</p>
        {demoDevAtivo() ? (
          <p className="text-center text-xs text-muted">
            Desenvolvimento: admin@exemplo.local / admin123 ou
            casal@exemplo.local / casal123
          </p>
        ) : null}
      </form>
    </main>
  );
}
