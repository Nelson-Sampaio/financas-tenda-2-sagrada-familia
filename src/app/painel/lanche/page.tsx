import Link from "next/link";
import { AvisoDemonstracao } from "@/components/painel-ui";
import { PublicarCestaForm } from "@/components/cesta-lanche-forms";
import {
  IconeAvancar,
  IconeCategoriaLanche,
  IconeCesta,
  IconeEditar,
  IconeInfo,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import {
  AVISO_LANCHE,
  CATEGORIAS_LANCHE,
  agruparItensPorCategoria,
  slugDaCategoria,
} from "@/lib/lanche";
import { carregarCestasDoMes } from "@/lib/lanche-server";
import { nomeMesCapitalizado } from "@/lib/painel";

/**
 * Lanche da reunião (v2): categorias clicáveis, cesta aguardando
 * finalização, publicação com notificação e cestas do grupo.
 * Livre e por fora: nunca entra no saldo.
 */
export default async function LanchePage() {
  const sessao = await exigirSessao("/painel/lanche");
  const { demonstracao, cestas, minhaCesta } = await carregarCestasDoMes(sessao);
  const publicadas = cestas.filter((c) => c.status === "PUBLICADA");
  const agora = new Date();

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

      {demonstracao ? <AvisoDemonstracao /> : null}

      <section
        aria-label="Compartilhar também é cuidar"
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-emerald-100 via-teal-50 to-orange-100 px-5 py-6"
      >
        <span aria-hidden className="absolute right-6 top-4 h-8 w-8 rounded-full bg-amber-400" />
        <span aria-hidden className="absolute bottom-5 right-16 h-6 w-6 rounded-full bg-violet-400" />
        <span aria-hidden className="absolute bottom-8 right-5 h-8 w-8 rounded-full bg-red-400" />
        <div className="flex items-center gap-4">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-surface/80 text-accent shadow-sm">
            <IconeCesta tamanho={48} />
          </span>
          <p className="text-2xl font-bold leading-snug text-primary-dark">
            Compartilhar
            <br />
            também é <span className="text-accent">cuidar</span>
          </p>
        </div>
      </section>

      <section aria-labelledby="categorias-lanche">
        <h2 id="categorias-lanche" className="text-xl font-bold">
          Monte sua cesta por categoria
        </h2>
        <p className="mt-1 text-sm text-muted">
          Toque numa categoria para adicionar itens.
        </p>
        <ul className="mt-3 grid grid-cols-3 gap-3">
          {CATEGORIAS_LANCHE.map((categoria) => {
            const naCesta =
              minhaCesta?.itens.filter((i) => i.categoria === categoria.rotulo)
                .length ?? 0;
            return (
              <li key={categoria.rotulo}>
                <Link
                  href={`/painel/lanche/categoria/${slugDaCategoria(categoria.rotulo)}`}
                  className="flex min-h-12 flex-col items-center gap-2 rounded-xl border border-line bg-surface px-2 py-4 transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-primary ${categoria.fundo}`}
                  >
                    <IconeCategoriaLanche
                      categoria={categoria.rotulo}
                      tamanho={30}
                    />
                  </span>
                  <span className="text-sm font-bold">{categoria.rotulo}</span>
                  {naCesta > 0 ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {naCesta} na cesta
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {sessao.casalId ? (
        <section
          aria-labelledby="minha-cesta"
          className="rounded-xl border border-line bg-surface p-5"
        >
          <h2 id="minha-cesta" className="text-xl font-bold">
            Minha cesta
          </h2>
          {minhaCesta && minhaCesta.itens.length > 0 ? (
            <>
              <p className="mt-1 text-sm text-muted">
                {minhaCesta.status === "PUBLICADA"
                  ? "Publicada para o grupo. Só o seu casal edita esta lista."
                  : "Aguardando finalização: abra outra categoria ou publique quando terminar."}
              </p>
              <div className="mt-3 space-y-3">
                {agruparItensPorCategoria(minhaCesta.itens).map((grupo) => (
                  <div key={grupo.categoria}>
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                      <IconeCategoriaLanche
                        categoria={grupo.categoria}
                        tamanho={20}
                        className="text-accent"
                      />
                      {grupo.categoria}
                    </p>
                    <ul className="mt-1 list-inside list-disc text-sm text-muted">
                      {grupo.itens.map((item) => (
                        <li key={item.id}>{item.texto}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <Link
                href={`/painel/lanche/cesta/${minhaCesta.id}`}
                className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                <IconeEditar tamanho={20} /> Ver e editar minha cesta
              </Link>
              {minhaCesta.status !== "PUBLICADA" ? (
                <div className="mt-3">
                  <PublicarCestaForm />
                </div>
              ) : null}
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">
              Sua cesta está vazia. Toque numa categoria acima e adicione o
              que seu casal vai levar.
            </p>
          )}
        </section>
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Você está como administrador e pode ver as cestas abaixo. Quem
          monta a cesta é cada casal, no acesso dele.
        </p>
      )}

      <p className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <IconeInfo tamanho={22} className="mt-0.5 shrink-0 text-accent" />
        <span>{AVISO_LANCHE}</span>
      </p>

      <section aria-labelledby="cestas-grupo">
        <h2 id="cestas-grupo" className="text-xl font-bold">
          Cestas publicadas
        </h2>
        <p className="mt-1 text-sm text-muted">
          {nomeMesCapitalizado(agora.getMonth() + 1)} de {agora.getFullYear()}{" "}
          · para ver as opções e avisar sobre alergias
        </p>
        {publicadas.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {publicadas.map((cesta) => (
              <li key={cesta.id}>
                <Link
                  href={`/painel/lanche/cesta/${cesta.id}`}
                  className="flex min-h-12 items-center gap-4 rounded-xl border border-line bg-surface p-4 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-primary">
                    <IconeCesta tamanho={28} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">
                      {cesta.ehMinha ? "Nosso casal" : cesta.casalNome}
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {cesta.itens.map((i) => i.texto).join(" · ")}
                    </span>
                  </span>
                  <IconeAvancar tamanho={22} className="shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
            Nenhuma cesta publicada ainda neste mês.
          </p>
        )}
      </section>
    </main>
  );
}
