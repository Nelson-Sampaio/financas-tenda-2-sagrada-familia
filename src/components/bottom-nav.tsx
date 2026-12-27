"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itemsCasal = [
  { label: "Início", icon: "⌂", href: "/painel" },
  { label: "Histórico", icon: "↺", href: "/painel/historico" },
  { label: "Transpar.", icon: "▦", href: "/painel/transparencia" },
  { label: "Perfil", icon: "○", href: "/painel/perfil" },
];

const itemsAdmin = [
  { label: "Início", icon: "⌂", href: "/admin" },
  { label: "Casais", icon: "○", href: "/admin/casais" },
  { label: "Despesas", icon: "▦", href: "/admin/despesas" },
  { label: "Confirmar", icon: "✓", href: "/admin" },
];

/**
 * Navegação inferior mobile com botão central Pix (referências v2).
 * Na área do admin, os itens são Início/Casais/Despesas/Confirmar.
 */
export function BottomNav() {
  const pathname = usePathname();
  // Login e troca de senha não mostram menu inferior (v2).
  if (pathname === "/" || pathname === "/trocar-senha") return null;
  const pixAtivo = pathname === "/painel/enviar-pix";
  const noAdmin = pathname.startsWith("/admin");
  const items = noAdmin ? itemsAdmin : itemsCasal;

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur"
    >
      <div className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pb-[env(safe-area-inset-bottom)]">
        {items.slice(0, 2).map((item) => (
          <NavItem key={item.href} {...item} ativo={pathname === item.href || (item.href !== "/admin" && item.href !== "/painel" && pathname.startsWith(`${item.href}/`))} />
        ))}

        <div className="flex flex-col items-center gap-1 pb-2">
          <Link
            href="/painel/enviar-pix"
            aria-label="Enviar comprovante Pix"
            aria-current={pixAtivo ? "page" : undefined}
            className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            +
          </Link>
          <span
            className={`text-[11px] font-medium ${pixAtivo ? "font-bold text-primary" : "text-muted"}`}
          >
            Pix
          </span>
        </div>

        {items.slice(2).map((item) => (
          <NavItem key={item.href} {...item} ativo={pathname === item.href || (item.href !== "/admin" && item.href !== "/painel" && pathname.startsWith(`${item.href}/`))} />
        ))}
      </div>
    </nav>
  );
}

function NavItem({
  label,
  icon,
  href,
  ativo,
}: {
  label: string;
  icon: string;
  href: string;
  ativo: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={`flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 transition focus-visible:outline-2 focus-visible:outline-accent ${
        ativo ? "font-bold text-primary" : "text-muted hover:text-primary"
      }`}
    >
      <span aria-hidden className="text-lg leading-none">
        {icon}
      </span>
      <span className="text-[11px] font-medium">{label}</span>
    </Link>
  );
}
