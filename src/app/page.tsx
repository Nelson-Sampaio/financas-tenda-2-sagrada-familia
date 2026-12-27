/**
 * Tela de login (v2): sem menu inferior, sem card de valor.
 * A imagem da Sagrada Família (src/assets/sagr.familia.png, a aquarela
 * mais nítida das que Nelson subiu) funde-se ao background por máscara
 * de desvanecimento nas bordas e degradês verde/âmbar/creme do design
 * system; atrás, a pintura difusa (sagr.familia3.png) entra desfocada
 * e translúcida como textura atmosférica. Erro sempre genérico, sem
 * revelar se o e-mail existe.
 */
import Image from "next/image";
import Link from "next/link";
import sagradaFamilia from "@/assets/sagr.familia.png";
import texturaFamilia from "@/assets/sagr.familia3.png";
import { redirect } from "next/navigation";
import { destinoAposLogin } from "@/lib/auth";
import { demoDevAtivo, sessaoAtual } from "@/lib/auth-server";
import { loginAction } from "./actions";
import {
  IconeAlerta,
  IconeCadeado,
  IconeConfirmar,
  IconeEmail,
  IconeSenha,
} from "@/components/icones";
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

  return (
    <main>
      <section
        aria-label="Sagrada Família"
        className="anim-fade-up relative -mx-6 -mt-10 overflow-hidden"
      >
        {/* Textura atmosférica difusa, desfocada e translúcida */}
        <Image
          src={texturaFamilia}
          alt=""
          aria-hidden
          priority
          className="login-fusao-textura pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover object-[50%_30%] opacity-45 blur-md saturate-[0.85]"
        />
        {/* Brilho âmbar atrás da auréola */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(217,148,46,0.42),transparent_58%)]"
        />
        {/* Imagem principal nítida, bordas desvanecidas na máscara */}
        <div className="anim-zoom-lento relative mx-auto w-[min(88%,370px)]">
          <Image
            src={sagradaFamilia}
            alt="Sagrada Família: Maria com o menino Jesus no colo e José ao lado, em aquarela"
            priority
            className="login-fusao-imagem h-auto w-full"
          />
        </div>
        {/* Véu quente + transição verde para o título */}
        <div aria-hidden className="login-fusao-veu pointer-events-none absolute inset-0" />
        <div className="relative -mt-28 px-6 pb-9 pt-2 text-center text-white [text-shadow:0_1px_12px_rgba(10,61,48,0.55)]">
          <p className="text-sm font-semibold uppercase tracking-wide text-white/90">
            Grupo de casais
          </p>
          <h1 className="mt-1 text-[34px] font-bold leading-tight tracking-tight">
            Finanças Tenda 2
          </h1>
          <p className="mx-auto mt-1 max-w-[30ch] text-[15px] leading-snug text-white/95">
            Queremos participar de todas as suas conquistas
          </p>
        </div>
        {/* Fusão da base da seção com o fundo creme da página */}
        <div
          aria-hidden
          className="login-fusao-base pointer-events-none absolute inset-x-0 bottom-0 h-10"
        />
      </section>

      <form
        action={loginAction}
        className="anim-fade-up-1 mt-8 space-y-6"
        aria-label="Entrar"
      >
        <div>
          <label
            htmlFor="email"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted"
          >
            <IconeEmail tamanho={18} className="text-primary" /> E-mail do
            casal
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
          <label
            htmlFor="senha"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted"
          >
            <IconeCadeado tamanho={18} className="text-primary" /> Senha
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
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-bold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <IconeSenha tamanho={22} /> Entrar
        </button>

        {msg === "senha-trocada" ? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-900"
          >
            <IconeConfirmar tamanho={20} /> Senha trocada! Entre com a nova
            senha.
          </p>
        ) : null}

        {erro ? (
          <p
            role="alert"
            className="flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-center text-sm font-semibold text-ink"
          >
            <IconeAlerta tamanho={20} className="text-accent" />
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
