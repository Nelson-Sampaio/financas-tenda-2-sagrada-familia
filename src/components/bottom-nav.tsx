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
  { label: "Cesta", Icone: IconeCesta, href: "/painel/lanche" },
];

/**
 * Navegação inferior mobile. Decisão de Nelson em 27/12/2026: a
 * troca Pix → Lanche no botão central é SÓ do admin, porque o admin
 * não faz Pix para ele mesmo; o casal mantém o Pix no centro.
 * Casal: Início/Lanche/Pix/Transpar./Perfil (cesta só pelo menu).
 * Admin: Início/Casais/Lanche/Despesas/Cesta — centro abre a escala.
 * O perfil vem da sessão (layout), então o admin mantém o menu dele
 * mesmo ao abrir a cesta em /painel/lanche.
 * Ícones Phosphor duotone; ativo em verde + negrito + indicador,
 * sem depender só da cor.
 */
export function BottomNav({ perfil }: { perfil: "ADMIN" | "CASAL" | null }) {
  const pathname = usePathname();
  // Login e troca de senha não mostram menu inferior (v2).
  if (pathname === "/" || pathname === "/trocar-senha") return null;
  const ehAdmin = perfil === "ADMIN";
  const centroHref = ehAdmin ? "/admin/lanche" : "/painel/enviar-pix";
  const centroAtivo = ehAdmin
    ? pathname === "/admin/lanche"
    : pathname === "/painel/enviar-pix";
  const items = ehAdmin ? itemsAdmin : itemsCasal;
  const estaAtivo = (item: ItemNav) =>
    pathname === item.href ||
    (item.href !== "/admin" &&
      item.href !== "/painel" &&
      pathname.startsWith(`${item.href}/`));

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur md:inset-x-auto md:left-0 md:top-0 md:h-dvh md:w-60 md:border-r md:border-t-0"
    >
      <div className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pb-[env(safe-area-inset-bottom)] md:flex md:h-full md:max-w-none md:flex-col md:items-stretch md:justify-center md:gap-2 md:p-4">
        {items.slice(0, 2).map((item, i) => (
          <NavItem
            key={item.label}
            {...item}
            ativo={estaAtivo(item)}
            ordem={i + 1}
          />
        ))}

        <div className="flex flex-col items-center gap-1 pb-2 md:order-3 md:py-2">
          <Link
            href={centroHref}
            aria-label={ehAdmin ? "Escala do lanche" : "Enviar comprovante Pix"}
            aria-current={centroAtivo ? "page" : undefined}
            className={`-mt-6 flex h-14 w-14 items-center justify-center gap-2 rounded-full text-white shadow-lg shadow-primary/30 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:mt-0 md:h-12 md:w-full md:rounded-xl ${
              centroAtivo ? "bg-accent" : "bg-primary hover:bg-primary-dark"
            }`}
          >
            {ehAdmin ? <IconeCesta tamanho={30} /> : <IconePix tamanho={30} />}
            <span className="hidden font-bold md:inline">
              {ehAdmin ? "Lanche" : "Pix"}
            </span>
          </Link>
          <span
            className={`text-[11px] font-medium md:hidden ${centroAtivo ? "font-bold text-primary" : "text-muted"}`}
          >
            {ehAdmin ? "Lanche" : "Pix"}
          </span>
        </div>

        {items.slice(2).map((item, i) => (
          <NavItem
            key={item.label}
            {...item}
            ativo={estaAtivo(item)}
            ordem={i + 4}
          />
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
  ordem,
}: ItemNav & { ativo: boolean; ordem: number }) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      style={{ order: ordem }}
      className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 transition focus-visible:outline-2 focus-visible:outline-accent md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-4 ${
        ativo
          ? "font-bold text-primary md:bg-primary/10"
          : "text-muted hover:text-primary md:hover:bg-primary/5"
      }`}
    >
      {ativo ? (
        <span
          aria-hidden
          className="absolute top-0 h-1 w-8 rounded-full bg-accent md:left-0 md:top-auto md:h-8 md:w-1"
        />
      ) : null}
      <Icone tamanho={24} />
      <span className="text-[11px] font-medium md:text-base">{label}</span>
    </Link>
  );
}
