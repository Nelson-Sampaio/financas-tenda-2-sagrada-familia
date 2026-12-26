import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_SESSAO,
  lerTokenSessao,
  podeAcessarRota,
  segredoSessao,
} from "@/lib/auth";

/**
 * Primeira barreira no servidor: sem sessão válida (assinatura e
 * expiração conferidas) ou sem permissão para a rota, volta ao login.
 * As páginas protegidas conferem de novo com exigirSessao().
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_SESSAO)?.value;
  const sessao = lerTokenSessao(token, segredoSessao());
  if (!sessao || !podeAcessarRota(sessao.perfil, pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/painel/:path*", "/admin/:path*"],
};
