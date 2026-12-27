"use client";

/**
 * Toasts: avisos momentâneos de ação (sucesso/erro), discretos e
 * empilháveis com limite. As notificações do grupo continuam no sino;
 * o toast é só o retorno imediato do que a pessoa acabou de fazer.
 * Também lê ?msg=/?erro= das ações do admin (redirect) e limpa a URL
 * sem recarregar, substituindo os banners fixos de feedback.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  Suspense,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { IconeAlerta, IconeConfirmar, IconeFechar } from "./icones";

export type TipoToast = "sucesso" | "erro";

interface Toast {
  id: number;
  tipo: TipoToast;
  mensagem: string;
}

const LIMITE = 3;
const DURACAO_MS = 5000;

const ToastContext = createContext<(tipo: TipoToast, mensagem: string) => void>(
  () => {},
);

export function useToast() {
  return useContext(ToastContext);
}

/** Dispara toast quando um estado de formulário (useActionState) muda. */
export function useToastEstado(estado: {
  ok: boolean | null;
  mensagem: string | null;
}) {
  const mostrar = useToast();
  const anterior = useRef(estado);
  useEffect(() => {
    if (estado !== anterior.current && estado.mensagem && estado.ok !== null) {
      mostrar(estado.ok ? "sucesso" : "erro", estado.mensagem);
    }
    anterior.current = estado;
  }, [estado, mostrar]);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const proximoId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const fechar = useCallback((id: number) => {
    setToasts((atuais) => atuais.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const mostrar = useCallback(
    (tipo: TipoToast, mensagem: string) => {
      const id = proximoId.current++;
      setToasts((atuais) => [...atuais.slice(-(LIMITE - 1)), { id, tipo, mensagem }]);
      timers.current.set(id, setTimeout(() => fechar(id), DURACAO_MS));
    },
    [fechar],
  );

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <Suspense fallback={null}><ToastDaUrl mostrar={mostrar} /></Suspense>
      <div
        aria-label="Avisos"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:left-auto md:right-6 md:items-end md:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tipo === "erro" ? "alert" : "status"}
            className={`anim-toast pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.tipo === "sucesso"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-900"
            }`}
          >
            {toast.tipo === "sucesso" ? (
              <IconeConfirmar tamanho={20} className="mt-0.5 shrink-0" />
            ) : (
              <IconeAlerta tamanho={20} className="mt-0.5 shrink-0" />
            )}
            <span className="flex-1">{toast.mensagem}</span>
            <button
              type="button"
              onClick={() => fechar(toast.id)}
              aria-label="Fechar aviso"
              className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
            >
              <IconeFechar tamanho={18} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** ?msg=/?erro= das ações com redirect viram toast; URL é limpa. */
function ToastDaUrl({
  mostrar,
}: {
  mostrar: (tipo: TipoToast, mensagem: string) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const jaMostrou = useRef<string | null>(null);

  useEffect(() => {
    const msg = searchParams.get("msg");
    const erro = searchParams.get("erro");
    if (!msg && !erro) return;
    const chave = `${pathname}?${searchParams.toString()}`;
    if (jaMostrou.current === chave) return;
    jaMostrou.current = chave;
    if (msg) {
      mostrar(
        "sucesso",
        msg === "senha-trocada" ? "Senha trocada! Entre com a nova senha." : msg,
      );
    }
    if (erro && pathname !== "/") mostrar("erro", erro);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("msg");
    if (pathname !== "/") params.delete("erro");
    const resto = params.toString();
    window.history.replaceState(null, "", resto ? `${pathname}?${resto}` : pathname);
  }, [pathname, searchParams, mostrar]);

  return null;
}
