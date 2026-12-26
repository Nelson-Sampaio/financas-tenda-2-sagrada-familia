"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { autenticar, criarTokenSessao, destinoAposLogin } from "@/lib/auth";
import {
  COOKIE_SESSAO,
  buscarUsuarioPorEmail,
  opcoesCookieSessao,
  segredoSessao,
} from "@/lib/auth-server";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const senha = String(formData.get("senha") ?? "");

  const resultado = await autenticar(email, senha, buscarUsuarioPorEmail);
  if (!resultado.ok) {
    // Erro genérico na tela, sem revelar se o e-mail existe.
    redirect("/?erro=login");
  }

  const token = criarTokenSessao(resultado.usuario, segredoSessao());
  (await cookies()).set(COOKIE_SESSAO, token, opcoesCookieSessao());
  redirect(destinoAposLogin(resultado.usuario.perfil));
}

export async function logoutAction() {
  (await cookies()).delete(COOKIE_SESSAO);
  redirect("/");
}
