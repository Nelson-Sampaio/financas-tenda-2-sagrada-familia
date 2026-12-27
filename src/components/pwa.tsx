"use client";

/**
 * PWA (27/12/2026): registra o service worker em produção e
 * guarda o convite de instalação do navegador (beforeinstallprompt)
 * para o botão discreto "Instalar app" na Ajuda. Sem banner fixo.
 * No iPhone não há esse evento: a instrução fica na Ajuda.
 */
import { useEffect, useState } from "react";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/ssr";

type EventoInstalar = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let convite: EventoInstalar | null = null;
const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function RegistroPwa() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Sem service worker o app continua funcionando como site.
      });
    }

    function aoConvite(evento: Event) {
      evento.preventDefault();
      convite = evento as EventoInstalar;
      avisar();
    }
    function aoInstalar() {
      convite = null;
      avisar();
    }
    window.addEventListener("beforeinstallprompt", aoConvite);
    window.addEventListener("appinstalled", aoInstalar);
    return () => {
      window.removeEventListener("beforeinstallprompt", aoConvite);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, []);

  return null;
}

/** Botão só aparece quando o navegador oferece a instalação. */
export function BotaoInstalarApp() {
  const [disponivel, setDisponivel] = useState(false);

  useEffect(() => {
    function atualizar() {
      setDisponivel(convite !== null);
    }
    atualizar();
    ouvintes.add(atualizar);
    return () => {
      ouvintes.delete(atualizar);
    };
  }, []);

  if (!disponivel) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        if (!convite) return;
        await convite.prompt();
        await convite.userChoice;
        convite = null;
        avisar();
      }}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <DownloadSimpleIcon size={20} weight="duotone" aria-hidden />
      Instalar app
    </button>
  );
}
