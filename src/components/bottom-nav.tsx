"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ComponentType } from "react";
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
  const ehAdmin = perfil === "ADMIN";
  const centroHref = ehAdmin ? "/admin/lanche" : "/painel/enviar-pix";
  const centroAtivo = ehAdmin
    ? pathname === "/admin/lanche"
    : pathname === "/painel/enviar-pix";
  const items = ehAdmin ? itemsAdmin : itemsCasal;
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<string, HTMLAnchorElement>());
  const [indicador, setIndicador] = useState<{
    x: number; y: number; largura: number; altura: number; visivel: boolean;
  } | null>(null);

  const estaAtivo = (item: ItemNav) =>
    pathname === item.href ||
    (item.href !== "/admin" &&
      item.href !== "/painel" &&
      pathname.startsWith(`${item.href}/`));

  const hrefAtivo = items.find((item) => estaAtivo(item))?.href ?? null;

  // Morph label: o indicador desliza/morfa até o item ativo (FLIP por
  // medição), em vez de trocar de lugar de uma vez. Sem animação com
  // prefers-reduced-motion (globals.css).
  useLayoutEffect(() => {
    function medir() {
      const container = containerRef.current;
      const ativo = hrefAtivo ? itemRefs.current.get(hrefAtivo) : undefined;
      if (!container || !ativo) {
        setIndicador((atual) => (atual ? { ...atual, visivel: false } : atual));
        return;
      }
      const c = container.getBoundingClientRect();
      const a = ativo.getBoundingClientRect();
      setIndicador({
        x: a.left - c.left,
        y: a.top - c.top,
        largura: a.width,
        altura: a.height,
        visivel: true,
      });
    }
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [hrefAtivo, pathname]);

  // Login e troca de senha não mostram menu inferior (v2).
  if (pathname === "/" || pathname === "/trocar-senha") return null;

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur md:inset-x-auto md:left-0 md:top-0 md:h-dvh md:w-60 md:border-r md:border-t-0"
    >
      <div ref={containerRef} className="relative mx-auto grid max-w-md grid-cols-5 items-end px-2 pb-[env(safe-area-inset-bottom)] md:flex md:h-full md:max-w-none md:flex-col md:items-stretch md:justify-center md:gap-2 md:p-4">
        {indicador ? (
          <span
            aria-hidden
            className="nav-indicador pointer-events-none absolute left-0 top-0 rounded-xl bg-primary/10"
            style={{
              width: indicador.largura,
              height: indicador.altura,
              transform: `translate(${indicador.x}px, ${indicador.y}px)`,
              opacity: indicador.visivel ? 1 : 0,
            }}
          />
        ) : null}
        {items.slice(0, 2).map((item, i) => (
          <NavItem
            key={item.label}
            {...item}
            ativo={estaAtivo(item)}
            ordem={i + 1}
            registrarRef={(el) => {
              if (el) itemRefs.current.set(item.href, el);
            }}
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
            registrarRef={(el) => {
              if (el) itemRefs.current.set(item.href, el);
            }}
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
  registrarRef,
}: ItemNav & {
  ativo: boolean;
  ordem: number;
  registrarRef: (el: HTMLAnchorElement | null) => void;
}) {
  return (
    <Link
      ref={registrarRef}
      href={href}
      aria-current={ativo ? "page" : undefined}
      style={{ order: ordem }}
      className={`nav-item relative flex min-h-12 flex-col items-center justify-center gap-0.5 py-2 focus-visible:outline-2 focus-visible:outline-accent md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-4 ${
        ativo ? "text-primary" : "text-muted hover:text-primary"
      }`}
    >
      <span
        aria-hidden
        className={`nav-item-icone ${ativo ? "nav-item-icone-ativo" : ""}`}
      >
        <Icone tamanho={24} />
      </span>
      <span
        className={`nav-item-rotulo text-[11px] md:text-base ${
          ativo ? "nav-item-rotulo-ativo" : "font-medium"
        }`}
      >
        {label}
      </span>
      {ativo ? (
        <span
          aria-hidden
          className="absolute top-0 h-1 w-8 rounded-full bg-accent md:left-0 md:top-1/2 md:h-8 md:w-1 md:-translate-y-1/2"
        />
      ) : null}
    </Link>
  );
}
