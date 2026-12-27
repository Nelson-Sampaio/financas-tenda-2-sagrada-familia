import Link from "next/link";
import { IconeSino } from "./icones";

/** Sino no canto superior direito (v2), para todos os usuários. */
export function SinoNotificacoes({ naoLidas }: { naoLidas: number }) {
  return (
    <Link
      href="/painel/notificacoes"
      aria-label={
        naoLidas > 0
          ? `Notificações, ${naoLidas} não lidas`
          : "Notificações"
      }
      className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-primary focus-visible:outline-2 focus-visible:outline-accent"
    >
      <IconeSino tamanho={26} />
      {naoLidas > 0 ? (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-white"
        >
          {naoLidas > 9 ? "9+" : naoLidas}
        </span>
      ) : null}
    </Link>
  );
}
