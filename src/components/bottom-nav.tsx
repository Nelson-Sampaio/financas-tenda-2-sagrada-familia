"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import {
  IconeCasais,
  IconeCesta,
  IconeDespesas,
  IconeInicio,
  IconePerfil,
  IconePix,
  IconeTransparencia,
  type IconeProps,
} from "./icones";

interface ItemNav {
  label: string;
  Icone: ComponentType<IconeProps>;
  href: string;
}

const itemsCasal: ItemNav[] = [
  { label: "Início", Icone: IconeInicio, href: "/painel" },
  { label: "Lanche", Icone: IconeCesta, href: "/painel/lanche" },
  { label: "Transpar.", Icone: IconeTransparencia, href: "/painel/transparencia" },
  { label: "Perfil", Icone: IconePerfil, href: "/painel/perfil" },
];

const itemsAdmin: ItemNav[] = [
  { label: "Início", Icone: IconeInicio, href: "/admin" },
  { label: "Casais", Icone: IconeCasais, href: "/admin/casais" },
  { label: "Despesas", Icone: IconeDespesas, href: "/admin/despesas" },
  { label: "Lanche", Icone: IconeCesta, href: "/painel/lanche" },
];

/**
 * Navegação inferior mobile com botão central Pix.
 * Casal: Início/Lanche/Pix/Transpar./Perfil (cesta só por aqui).
 * Admin: Início/Casais/Pix/Despesas/Lanche. Lanche ativo também
 * nas subrotas /painel/lanche/*.
 * Ícones Phosphor duotone; ativo em verde + negrito + indicador,
 * sem depender só da cor.
 */
export function BottomNav() {
  const pathname = usePathname();
  // Login e troca de senha não mostram menu inferior (v2).
  if (pathname === "/" || pathname === "/trocar-senha") return null;
  const pixAtivo = pathname === "/painel/enviar-pix";
  const noAdmin = pathname.startsWith("/admin");
  const items = noAdmin ? itemsAdmin : itemsCasal;
  const estaAtivo = (item: ItemNav) =>
    pathname === item.href ||
    (item.href !== "/admin" &&
      item.href !== "/painel" &&
      pathname.startsWith(`${item.href}/`));

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur"
    >
      <div className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pb-[env(safe-area-inset-bottom)]">
        {items.slice(0, 2).map((item) => (
          <NavItem key={item.label} {...item} ativo={estaAtivo(item)} />
        ))}

        <div className="flex flex-col items-center gap-1 pb-2">
          <Link
            href="/painel/enviar-pix"
            aria-label="Enviar comprovante Pix"
            aria-current={pixAtivo ? "page" : undefined}
            className={`-mt-6 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg shadow-primary/30 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              pixAtivo ? "bg-accent" : "bg-primary hover:bg-primary-dark"
            }`}
          >
            <IconePix tamanho={30} />
          </Link>
          <span
            className={`text-[11px] font-medium ${pixAtivo ? "font-bold text-primary" : "text-muted"}`}
          >
            Pix
          </span>
        </div>

        {items.slice(2).map((item) => (
          <NavItem key={item.label} {...item} ativo={estaAtivo(item)} />
        ))}
      </div>
    </nav>
  );
}

function NavItem({
  label,
  Icone,
  href,
  ativo,
}: ItemNav & { ativo: boolean }) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 transition focus-visible:outline-2 focus-visible:outline-accent ${
        ativo ? "font-bold text-primary" : "text-muted hover:text-primary"
      }`}
    >
      {ativo ? (
        <span
          aria-hidden
          className="absolute top-0 h-1 w-8 rounded-full bg-accent"
        />
      ) : null}
      <Icone tamanho={24} />
      <span className="text-[11px] font-medium">{label}</span>
    </Link>
  );
}
