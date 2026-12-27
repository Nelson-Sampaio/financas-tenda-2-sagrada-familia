/**
 * Tela de login: sem menu inferior, contexto único.
 * A Sagrada Família (src/assets/sagr.familia4.png, escolha visual de
 * Nelson) é o background da página inteira: a mesma imagem ampliada e
 * desfocada preenche a viewport (sem corte lateral em telas largas) e a
 * imagem nítida funde-se a ela por máscara nas bordas. O véu verde/âmbar
 * do design system escurece a parte inferior e o formulário fica sobre
 * vidro creme translúcido, parte do mesmo fundo. Erro sempre genérico,
 * sem revelar se o e-mail existe.
 */
import Image from "next/image";
import Link from "next/link";
import sagradaFamilia2 from "@/assets/sagr.familia4.png";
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
  "mt-2 min-h-14 w-full rounded-lg border border-line bg-white/95 px-4 text-base text-ink placeholder:text-muted/70 focus:border-primary focus:outline-2 focus:outline-primary/40";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; msg?: string }>;
}) {
  const sessao = await sessaoAtual();
  if (sessao) redirect(destinoAposLogin(sessao.perfil));
  const { erro, msg } = await searchParams;

  return (
    <main className="relative -mx-6 -mb-28 -mt-10 flex min-h-dvh flex-col px-6 pb-10">
      {/* Background único da página inteira, atrás de tudo */}
      <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden">
        {/* A própria imagem, ampliada e desfocada, preenche as laterais */}
        <Image
          src={sagradaFamilia2}
          alt=""
          priority
          className="absolute inset-0 h-full w-full scale-125 object-cover object-[50%_18%] opacity-90 blur-2xl saturate-[1.05]"
        />
        {/* Imagem nítida fundida ao fundo, rostos preservados no topo */}
        <div className="anim-zoom-lento absolute inset-x-0 top-0 mx-auto h-[72dvh] w-[min(100%,560px)]">
          <Image
            src={sagradaFamilia2}
            alt=""
            priority
            className="login-fundo-imagem h-full w-full object-cover object-[50%_12%]"
          />
        </div>
        {/* Brilho âmbar + véu verde para título e formulário */}
        <div className="login-fundo-veu absolute inset-0" />
      </div>

      {/* Espaço da imagem; encolhe em telas baixas, com rolagem se preciso */}
      <div aria-hidden className="min-h-[30dvh] flex-1" />

      <div className="anim-fade-up relative text-center text-white [text-shadow:0_1px_14px_rgba(10,61,48,0.65)]">
        <h1 className="text-[34px] font-bold leading-tight tracking-tight">
          Finanças Tenda 2
        </h1>
        <p className="mx-auto mt-1 max-w-[30ch] text-[15px] leading-snug text-white/95">
          Queremos participar de todas as suas conquistas
        </p>
        <span className="sr-only">
          Sagrada Família: Maria com o menino Jesus no colo e José ao lado, em
          aquarela
        </span>
      </div>

      <form
        action={loginAction}
        className="anim-fade-up-1 relative mt-6 space-y-5 rounded-3xl border border-white/40 bg-[#faf7f0]/90 p-6 shadow-[0_24px_48px_rgba(10,61,48,0.35)] backdrop-blur-xl"
        aria-label="Entrar"
      >
        <div>
          <label
            htmlFor="email"
            className="flex items-center gap-1.5 text-sm font-semibold text-primary-dark"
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
            className="flex items-center gap-1.5 text-sm font-semibold text-primary-dark"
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
            className="flex items-center justify-center gap-2 rounded-lg border border-line bg-white/95 px-4 py-3 text-center text-sm font-semibold text-ink"
          >
            <IconeAlerta tamanho={20} className="text-accent" />
            {MENSAGEM_ERRO_LOGIN}
          </p>
        ) : null}

        <p className="text-center text-sm">
          <Link
            href="/trocar-senha"
            className="inline-flex min-h-12 items-center font-bold text-primary-dark underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Trocar minha senha
          </Link>
        </p>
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
