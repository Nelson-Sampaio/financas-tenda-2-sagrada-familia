"use server";

import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/auth-server";
import {
  cadastrarCasalAdmin,
  confirmarPagamentoAdmin,
  definirCasalAtivoAdmin,
  excluirDespesaAdmin,
  lancarDespesaAdmin,
  recusarPagamentoAdmin,
  type ResultadoAdmin,
} from "@/lib/admin-server";
import { salvarContaRecebedora } from "@/lib/conta-server";
import {
  definirResponsavelEscala,
  preencherRodizioMes,
} from "@/lib/escala-server";

function voltar(destino: string, resultado: ResultadoAdmin): never {
  const parametro = resultado.ok
    ? `msg=${encodeURIComponent(resultado.mensagem)}`
    : `erro=${encodeURIComponent(resultado.erro)}`;
  redirect(`${destino}?${parametro}`);
}

export async function confirmarAction(formData: FormData) {
  const sessao = await exigirSessao("/admin");
  const casalId = String(formData.get("casalId") ?? "");
  voltar("/admin", await confirmarPagamentoAdmin(sessao, casalId));
}

export async function recusarAction(formData: FormData) {
  await exigirSessao("/admin");
  const casalId = String(formData.get("casalId") ?? "");
  const motivo = String(formData.get("motivo") ?? "");
  voltar("/admin", await recusarPagamentoAdmin(casalId, motivo));
}

export async function cadastrarCasalAction(formData: FormData) {
  await exigirSessao("/admin/casais/novo");
  const resultado = await cadastrarCasalAdmin({
    nome: String(formData.get("nome") ?? ""),
    email: String(formData.get("email") ?? ""),
    senha: String(formData.get("senha") ?? ""),
    ativo: formData.get("ativo") === "on",
  });
  voltar(resultado.ok ? "/admin/casais" : "/admin/casais/novo", resultado);
}

export async function lancarDespesaAction(formData: FormData) {
  const sessao = await exigirSessao("/admin/despesas");
  const resultado = await lancarDespesaAdmin(sessao, {
    descricao: String(formData.get("descricao") ?? ""),
    valorTexto: String(formData.get("valor") ?? ""),
    dataTexto: String(formData.get("data") ?? ""),
    mesReferenciaTexto: String(formData.get("mesReferencia") ?? ""),
  });
  voltar("/admin/despesas", resultado);
}

export async function excluirDespesaAction(formData: FormData) {
  await exigirSessao("/admin/despesas");
  const despesaId = String(formData.get("despesaId") ?? "");
  voltar("/admin/despesas", await excluirDespesaAdmin(despesaId));
}

export async function removerCasalAction(formData: FormData) {
  await exigirSessao("/admin/casais");
  const casalId = String(formData.get("casalId") ?? "");
  voltar("/admin/casais", await definirCasalAtivoAdmin(casalId, false));
}

export async function reativarCasalAction(formData: FormData) {
  await exigirSessao("/admin/casais");
  const casalId = String(formData.get("casalId") ?? "");
  voltar("/admin/casais", await definirCasalAtivoAdmin(casalId, true));
}

function voltarEscala(
  ano: string,
  mes: string,
  resultado: { ok: true; mensagem: string } | { ok: false; erro: string },
): never {
  const parametro = resultado.ok
    ? `msg=${encodeURIComponent(resultado.mensagem)}`
    : `erro=${encodeURIComponent(resultado.erro)}`;
  redirect(`/admin/lanche?ano=${ano}&mes=${mes}&${parametro}`);
}

export async function salvarEscalaAction(formData: FormData) {
  await exigirSessao("/admin/lanche");
  const data = String(formData.get("data") ?? "");
  const casalId = String(formData.get("casalId") ?? "") || null;
  voltarEscala(
    String(formData.get("ano") ?? ""),
    String(formData.get("mes") ?? ""),
    await definirResponsavelEscala(data, casalId),
  );
}

export async function preencherRodizioAction(formData: FormData) {
  await exigirSessao("/admin/lanche");
  const ano = Number(formData.get("ano"));
  const mes = Number(formData.get("mes"));
  voltarEscala(
    String(ano),
    String(mes),
    await preencherRodizioMes(ano, mes),
  );
}

export async function salvarContaAction(formData: FormData) {
  await exigirSessao("/admin/configuracoes");
  voltar(
    "/admin/configuracoes",
    await salvarContaRecebedora({
      chavePix: String(formData.get("chavePix") ?? ""),
      tipoChave: String(formData.get("tipoChave") ?? ""),
      nomeRecebedor: String(formData.get("nomeRecebedor") ?? ""),
      banco: String(formData.get("banco") ?? ""),
      agencia: String(formData.get("agencia") ?? ""),
      conta: String(formData.get("conta") ?? ""),
    }),
  );
}
