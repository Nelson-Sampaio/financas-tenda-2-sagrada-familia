import { AvisoDemonstracao } from "@/components/painel-ui";
import { LancheForm } from "@/components/lanche-form";
import { exigirSessao } from "@/lib/auth-server";
import { AVISO_LANCHE, CATEGORIAS_LANCHE } from "@/lib/lanche";
import { carregarVisaoLanche } from "@/lib/lanche-server";
import { nomeMesCapitalizado } from "@/lib/painel";

/** Lanche da reunião (Bloco 7), referência v2 tela 16. Livre e por fora. */
export default async function LanchePage() {
  const sessao = await exigirSessao("/painel/lanche");
  const visao = await carregarVisaoLanche(sessao);

  return (
    <main className="space-y-6">
      <header>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">
          Lanche da reunião
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Livre escolha de cada casal
        </p>
      </header>

      {visao.demonstracao ? <AvisoDemonstracao /> : null}

      <section
        aria-label="Compartilhar também é cuidar"
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-emerald-100 via-teal-50 to-orange-100 px-5 py-6"
      >
        <span aria-hidden className="absolute right-6 top-4 h-8 w-8 rounded-full bg-amber-400" />
        <span aria-hidden className="absolute bottom-5 right-16 h-6 w-6 rounded-full bg-violet-400" />
        <span aria-hidden className="absolute bottom-8 right-5 h-8 w-8 rounded-full bg-red-400" />
        <div className="flex items-center gap-4">
          <span aria-hidden className="text-6xl leading-none">
            🧺
          </span>
          <p className="text-2xl font-bold leading-snug text-primary-dark">
            Compartilhar
            <br />
            também é <span className="text-accent">cuidar</span>
          </p>
        </div>
      </section>

      <section aria-labelledby="ideias-lanche">
        <h2 id="ideias-lanche" className="text-xl font-bold">
          Ideias para inspirar
        </h2>
        <ul className="mt-3 grid grid-cols-3 gap-3">
          {CATEGORIAS_LANCHE.map((categoria) => (
            <li
              key={categoria.rotulo}
              className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-2 py-4"
            >
              <span
                aria-hidden
                className={`flex h-14 w-14 items-center justify-center rounded-full text-3xl ${categoria.fundo}`}
              >
                {categoria.icone}
              </span>
              <span className="text-sm font-bold">{categoria.rotulo}</span>
            </li>
          ))}
        </ul>
      </section>

      {sessao.casalId ? (
        <LancheForm anotacaoAtual={visao.minhaAnotacao} />
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Você está como administrador e pode ver a lista abaixo. Quem anota
          o lanche é cada casal, no acesso dele.
        </p>
      )}

      <p className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <span
          aria-hidden
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-white"
        >
          i
        </span>
        <span>{AVISO_LANCHE}</span>
      </p>

      <section aria-labelledby="lista-lanche">
        <h2 id="lista-lanche" className="text-xl font-bold">
          O que os casais anotaram
        </h2>
        <p className="mt-1 text-sm text-muted">
          {nomeMesCapitalizado(visao.mes)} de {visao.ano} · para combinar por
          fora e evitar repetição
        </p>
        {visao.anotacoes.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {visao.anotacoes.map((anotacao) => (
              <li
                key={anotacao.id}
                className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4"
              >
                <span
                  aria-hidden
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xl"
                >
                  🧺
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{anotacao.texto}</p>
                  <p className="text-sm text-muted">
                    {anotacao.ehMinha
                      ? "Nosso casal"
                      : anotacao.casalNome}
                  </p>
                </div>
                {anotacao.ehMinha ? (
                  <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-800">
                    NOSSO
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
            Ninguém anotou ainda. Seja o primeiro casal a compartilhar uma
            ideia.
          </p>
        )}
      </section>
    </main>
  );
}
