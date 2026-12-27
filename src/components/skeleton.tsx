/**
 * Skeletons de carregamento fiéis ao layout: título, card principal e
 * listas ocupam o mesmo espaço do conteúdo, sem salto nem menu piscando
 * (o menu fica no layout, fora do loading). Pulse suave; com
 * prefers-reduced-motion a animação para (globals.css).
 */

function Bloco({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skeleton rounded-xl bg-line/70 ${className}`} />;
}

function Cabecalho() {
  return (
    <div className="space-y-3">
      <Bloco className="h-9 w-56 max-w-full" />
      <Bloco className="h-4 w-36" />
    </div>
  );
}

function Linhas({ quantidade = 4 }: { quantidade?: number }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {Array.from({ length: quantidade }, (_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4"
        >
          <div className="skeleton h-11 w-11 shrink-0 rounded-full bg-line/70" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/3 rounded bg-line/70" />
            <div className="skeleton h-3 w-1/3 rounded bg-line/70" />
          </div>
          <div className="skeleton h-6 w-16 rounded-full bg-line/70" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonPagina({
  variante = "lista",
}: {
  variante?: "home" | "lista" | "formulario" | "grade";
}) {
  return (
    <main aria-busy="true" aria-label="Carregando" className="space-y-6">
      <span className="sr-only" role="status">
        Carregando…
      </span>
      <Cabecalho />
      {variante === "home" ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Bloco className="h-44 !bg-primary/25" />
          <div className="space-y-3">
            <Bloco className="h-6 w-40" />
            <Bloco className="h-28" />
          </div>
        </div>
      ) : variante === "formulario" ? (
        <div className="mx-auto w-full max-w-2xl space-y-4">
          <Bloco className="h-14" />
          <Bloco className="h-14" />
          <Bloco className="h-32" />
          <Bloco className="h-14 !bg-primary/25" />
        </div>
      ) : variante === "grade" ? (
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Bloco key={i} className="h-24" />
          ))}
        </div>
      ) : null}
      {variante !== "formulario" ? <Linhas /> : null}
    </main>
  );
}
