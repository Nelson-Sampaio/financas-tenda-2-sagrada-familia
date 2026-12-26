const items = [
  { label: "Início", icon: "⌂" },
  { label: "Histórico", icon: "↺" },
  { label: "Totais", icon: "▦" },
  { label: "Lanche", icon: "♡" },
];

/**
 * Navegação inferior mobile com botão central Pix.
 * Placeholder visual: as rotas entram nos próximos blocos.
 */
export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur"
    >
      <div className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pb-[env(safe-area-inset-bottom)]">
        {items.slice(0, 2).map((item) => (
          <NavItem key={item.label} {...item} />
        ))}

        <div className="flex flex-col items-center gap-1 pb-2">
          <button
            type="button"
            aria-label="Enviar comprovante Pix (em breve)"
            className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            +
          </button>
          <span className="text-[11px] font-medium text-muted">Pix</span>
        </div>

        {items.slice(2).map((item) => (
          <NavItem key={item.label} {...item} />
        ))}
      </div>
    </nav>
  );
}

function NavItem({ label, icon }: { label: string; icon: string }) {
  return (
    <button
      type="button"
      className="flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 text-muted transition hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span aria-hidden className="text-lg leading-none">
        {icon}
      </span>
      <span className="text-[11px] font-medium">{label}</span>
    </button>
  );
}
