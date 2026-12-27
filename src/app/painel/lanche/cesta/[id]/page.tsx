import Link from "next/link";
import { notFound } from "next/navigation";
import { CabecalhoTela } from "@/components/painel-ui";
import { AvisarAlergiaForm } from "@/components/cesta-lanche-forms";
import {
  IconeAdicionar,
  IconeAlergia,
  IconeCategoriaLanche,
  IconeEditar,
  IconeExcluir,
  IconeInfo,
  IconeVoltar,
} from "@/components/icones";
import { removerItemCestaAction } from "@/app/painel/lanche/actions";
import { exigirSessao } from "@/lib/auth-server";
import {
  AVISO_LANCHE,
  agruparItensPorCategoria,
  podeAvisarAlergia,
  podeVerAlergias,
  slugDaCategoria,
} from "@/lib/lanche";
import { carregarCesta } from "@/lib/lanche-server";
import { formatarData, nomeMesCapitalizado } from "@/lib/painel";

/** Cesta publicada (v2): itens, edição só do emissor, aviso de alergia. */
export default async function CestaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessao = await exigirSessao("/painel/lanche");
  const { id } = await params;
  const carregada = await carregarCesta(sessao, id);
  if (!carregada) notFound();
  const { cesta, alergias } = carregada;
  const grupos = agruparItensPorCategoria(cesta.itens);

  return (
    <main className="space-y-6">
      <CabecalhoTela
        titulo="Cesta de lanche"
        subtitulo={`${cesta.ehMinha ? "Do seu casal" : `Por ${cesta.casalNome}`} · ${nomeMesCapitalizado(cesta.mes)} de ${cesta.ano}${cesta.status === "RASCUNHO" ? " · rascunho" : ""}`}
      />

      {grupos.length > 0 ? (
        grupos.map((grupo) => (
          <section key={grupo.categoria} aria-label={grupo.categoria}>
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <IconeCategoriaLanche
                categoria={grupo.categoria}
                tamanho={26}
                className="text-accent"
              />
              {grupo.categoria}
            </h2>
            <ul className="mt-2 space-y-2">
              {grupo.itens.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3"
                >
                  <span className="min-w-0 flex-1 font-medium">{item.texto}</span>
                  {cesta.ehMinha ? (
                    <form action={removerItemCestaAction}>
                      <input type="hidden" name="itemId" value={item.id} />
                      <button
                        type="submit"
                        aria-label={`Remover ${item.texto} da cesta`}
                        className="flex min-h-12 items-center gap-1 px-2 font-bold text-red-700 focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <IconeExcluir tamanho={18} /> Remover
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
            {cesta.ehMinha ? (
              <Link
                href={`/painel/lanche/categoria/${slugDaCategoria(grupo.categoria)}`}
                className="mt-2 inline-flex min-h-12 items-center gap-2 py-3 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <IconeAdicionar tamanho={20} /> Adicionar itens de{" "}
                {grupo.categoria.toLowerCase()}
              </Link>
            ) : null}
          </section>
        ))
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Esta cesta ainda não tem itens.
        </p>
      )}

      {cesta.ehMinha ? (
        <Link
          href="/painel/lanche"
          className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-bold text-primary focus-visible:outline-2 focus-visible:outline-accent"
        >
          <IconeEditar tamanho={20} /> Editar cesta nas categorias
        </Link>
      ) : null}

      {podeAvisarAlergia(sessao.casalId, cesta) ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <AvisarAlergiaForm cestaId={cesta.id} />
        </section>
      ) : null}

      {podeVerAlergias(sessao, cesta) ? (
        <section aria-labelledby="alergias">
          <h2 id="alergias" className="flex items-center gap-2 text-xl font-bold">
            <IconeAlergia tamanho={26} className="text-accent" />
            Avisos de alergia recebidos
          </h2>
          {alergias.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {alergias.map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border border-amber-200 bg-amber-50 p-4"
                >
                  <p className="font-bold">{a.casalNome}</p>
                  <p className="mt-1 text-sm">{a.texto}</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatarData(a.criadoEm)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
              Nenhum aviso de alergia para esta cesta.
            </p>
          )}
        </section>
      ) : null}

      <p className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <IconeInfo tamanho={22} className="mt-0.5 shrink-0 text-accent" />
        <span>{AVISO_LANCHE}</span>
      </p>
      <Link
        href="/painel/lanche"
        className="inline-flex min-h-12 items-center gap-2 py-3 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <IconeVoltar tamanho={20} /> Voltar ao lanche da reunião
      </Link>
    </main>
  );
}
