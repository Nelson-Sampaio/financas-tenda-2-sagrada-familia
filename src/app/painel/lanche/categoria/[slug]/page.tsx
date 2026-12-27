import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
import { AdicionarItensCategoriaForm } from "@/components/cesta-lanche-forms";
import {
  IconeCategoriaLanche,
  IconeInfo,
  IconeVoltar,
} from "@/components/icones";
import { exigirSessao } from "@/lib/auth-server";
import { AVISO_LANCHE, categoriaDoSlug } from "@/lib/lanche";
import { carregarCestasDoMes } from "@/lib/lanche-server";

/** Adicionar itens de uma categoria à cesta (v2). */
export default async function CategoriaLanchePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const sessao = await exigirSessao("/painel/lanche");
  const { slug } = await params;
  const categoria = categoriaDoSlug(slug);
  if (!categoria) notFound();
  const { demonstracao, minhaCesta } = await carregarCestasDoMes(sessao);
  const itensDaCategoria =
    minhaCesta?.itens.filter((i) => i.categoria === categoria) ?? [];

  return (
    <main className="space-y-6">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-amber-100 text-primary">
          <IconeCategoriaLanche categoria={categoria} tamanho={36} />
        </span>
        <CabecalhoTela
          titulo={categoria}
          subtitulo="Itens que o seu casal vai levar, livre escolha"
        />
      </div>
      {demonstracao ? <AvisoDemonstracao /> : null}

      {sessao.casalId ? (
        <AdicionarItensCategoriaForm categoria={categoria} />
      ) : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Você está como administrador. Quem monta a cesta é cada casal, no
          acesso dele.
        </p>
      )}

      {itensDaCategoria.length > 0 ? (
        <section aria-label="Já na sua cesta nesta categoria">
          <h2 className="font-bold">Já na sua cesta</h2>
          <ul className="mt-2 space-y-2">
            {itensDaCategoria.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-line bg-surface px-4 py-3 font-medium"
              >
                {item.texto}
              </li>
            ))}
          </ul>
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
        <IconeVoltar tamanho={20} /> Voltar às categorias
      </Link>
    </main>
  );
}
