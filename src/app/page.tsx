/**
 * Tela de login (referência 01) ligada à autenticação real (Bloco 3).
 * Erro sempre genérico, sem revelar se o e-mail existe.
 */
import { redirect } from "next/navigation";
import { destinoAposLogin } from "@/lib/auth";
import { demoDevAtivo, sessaoAtual } from "@/lib/auth-server";
import { loginAction } from "./actions";
import { MENSAGEM_ERRO_LOGIN } from "@/lib/regras";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const sessao = await sessaoAtual();
  if (sessao) redirect(destinoAposLogin(sessao.perfil));
  const { erro } = await searchParams;
  return (
    <main>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight">
        Finanças Tenda 2
      </h1>
      <p className="mt-1 text-[15px] text-muted">
        Queremos participar de todas as suas conquistas
      </p>

      <section
        aria-label="Resumo da mensalidade"
        className="mt-8 rounded-xl bg-primary p-6 text-white"
      >
        <p className="text-sm text-white/80">Grupo de casais</p>
        <p className="mt-1 text-4xl font-bold tracking-tight">
          R$ 50,00 <span className="text-2xl font-semibold">/ mês</span>
        </p>
        <p className="mt-3 max-w-[28ch] text-[15px] leading-snug text-white/90">
          Transparência para cuidar da babá das nossas reuniões.
        </p>
      </section>

      <form action={loginAction} className="mt-10 space-y-6" aria-label="Entrar">
        <div>
          <label
            htmlFor="email"
            className="text-sm font-semibold text-muted"
          >
            E-mail do casal
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="casal@exemplo.com"
            className="mt-2 min-h-14 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40"
          />
        </div>

        <div>
          <label
            htmlFor="senha"
            className="text-sm font-semibold text-muted"
          >
            Senha
          </label>
          <input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="mt-2 min-h-14 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40"
          />
        </div>

        <button
          type="submit"
          className="min-h-14 w-full rounded-lg bg-primary text-base font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Entrar
        </button>

        {erro ? (
          <p
            role="alert"
            className="rounded-lg border border-line bg-surface px-4 py-3 text-center text-sm font-semibold text-ink"
          >
            {MENSAGEM_ERRO_LOGIN}
          </p>
        ) : null}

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
