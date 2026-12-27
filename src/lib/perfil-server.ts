/**
 * Perfil/apresentação do casal no servidor (v2): Prisma quando há
 * DATABASE_URL; demonstração fictícia fora de produção.
 * Fotos validadas por assinatura real, fora da pasta pública,
 * leitura só com sessão pela rota /api/foto/[ref].
 * Nunca importar em componente cliente.
 */
import { randomUUID } from "node:crypto";
import type { Sessao } from "./auth";
import { demoDevAtivo } from "./auth-server";
import {
  MIME_COMPROVANTE,
  nomeSeguroComprovante,
  referenciaComprovanteValida,
  tipoDaReferencia,
  validarFotoPerfil,
} from "./comprovante";
import {
  apagarFotoPerfil,
  lerFotoPerfil,
  salvarFotoPerfil,
} from "./comprovante-storage";
import { estadoDemo } from "./demo-server";
import { validarNomesPerfil, type PerfilCasal } from "./perfil";

export type { PerfilCasal };

export async function carregarPerfilCasal(
  casalId: string | null,
): Promise<PerfilCasal | null> {
  if (!casalId) return null;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const casal = await prismaV2().casal.findUnique({
      where: { id: casalId },
      select: {
        nome: true,
        nomeUsuario: true,
        nomeConjuge: true,
        fotoUsuarioRef: true,
        fotoConjugeRef: true,
      },
    });
    return casal ?? null;
  }
  if (demoDevAtivo()) {
    const casal = estadoDemo().casais.find((c) => c.id === casalId);
    if (!casal) return null;
    return {
      nome: casal.nome,
      nomeUsuario: casal.nomeUsuario ?? null,
      nomeConjuge: casal.nomeConjuge ?? null,
      fotoUsuarioRef: casal.fotoUsuarioRef ?? null,
      fotoConjugeRef: casal.fotoConjugeRef ?? null,
    };
  }
  return null;
}

export type ResultadoPerfilServer =
  | { ok: true; mensagem: string }
  | { ok: false; erro: string };

async function prepararFoto(
  bytes: Uint8Array | null,
): Promise<
  | { ok: true; ref: string | null }
  | { ok: false; erro: string }
> {
  if (!bytes || bytes.length === 0) return { ok: true, ref: null };
  const validacao = validarFotoPerfil(bytes);
  if (!validacao.ok) return validacao;
  const ref = nomeSeguroComprovante(randomUUID(), validacao.tipo);
  await salvarFotoPerfil(bytes, ref, validacao.mime);
  return { ok: true, ref };
}

export async function salvarPerfilCasal(
  sessao: Sessao,
  entrada: {
    nomeUsuario: string;
    nomeConjuge: string;
    fotoUsuario: Uint8Array | null;
    fotoConjuge: Uint8Array | null;
    removerFotoUsuario: boolean;
    removerFotoConjuge: boolean;
  },
): Promise<ResultadoPerfilServer> {
  if (!sessao.casalId) {
    return {
      ok: false,
      erro: "Você está como administrador, sem casal vinculado para personalizar.",
    };
  }
  const nomes = validarNomesPerfil(entrada);
  if (!nomes.ok) return nomes;
  const atual = await carregarPerfilCasal(sessao.casalId);
  if (!atual) return { ok: false, erro: "Casal não encontrado." };

  const fotoUsuario = await prepararFoto(entrada.fotoUsuario);
  if (!fotoUsuario.ok) return fotoUsuario;
  const fotoConjuge = await prepararFoto(entrada.fotoConjuge);
  if (!fotoConjuge.ok) {
    if (fotoUsuario.ref) await apagarFotoPerfil(fotoUsuario.ref);
    return fotoConjuge;
  }

  const dados = {
    nomeUsuario: nomes.nomeUsuario,
    nomeConjuge: nomes.nomeConjuge,
    fotoUsuarioRef: entrada.removerFotoUsuario
      ? null
      : (fotoUsuario.ref ?? atual.fotoUsuarioRef),
    fotoConjugeRef: entrada.removerFotoConjuge
      ? null
      : (fotoConjuge.ref ?? atual.fotoConjugeRef),
  };

  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    await prismaV2().casal.update({
      where: { id: sessao.casalId },
      data: dados,
    });
  } else if (demoDevAtivo()) {
    const casal = estadoDemo().casais.find((c) => c.id === sessao.casalId);
    if (!casal) return { ok: false, erro: "Casal não encontrado." };
    Object.assign(casal, dados);
  } else {
    return {
      ok: false,
      erro: "A personalização ainda não está disponível. Configure o banco de dados.",
    };
  }

  // Limpeza das fotos substituídas/removidas.
  if (atual.fotoUsuarioRef && atual.fotoUsuarioRef !== dados.fotoUsuarioRef) {
    await apagarFotoPerfil(atual.fotoUsuarioRef);
  }
  if (atual.fotoConjugeRef && atual.fotoConjugeRef !== dados.fotoConjugeRef) {
    await apagarFotoPerfil(atual.fotoConjugeRef);
  }
  return {
    ok: true,
    mensagem: "Perfil atualizado! A saudação e a apresentação já usam esses dados.",
  };
}

/** Foto de perfil: qualquer usuário logado do grupo pode ver. */
export async function lerFotoProtegida(
  sessao: Sessao,
  ref: string,
): Promise<{ bytes: Uint8Array; mime: string } | null> {
  void sessao; // sessão exigida pela rota; apresentação é do grupo
  if (!referenciaComprovanteValida(ref)) return null;
  const tipo = tipoDaReferencia(ref);
  if (!tipo || tipo === "pdf") return null;
  let existe = false;
  if (process.env.DATABASE_URL) {
    const { prismaV2 } = await import("./prisma");
    const casal = await prismaV2().casal.findFirst({
      where: {
        OR: [{ fotoUsuarioRef: ref }, { fotoConjugeRef: ref }],
      },
      select: { id: true },
    });
    existe = Boolean(casal);
  } else if (demoDevAtivo()) {
    existe = estadoDemo().casais.some(
      (c) => c.fotoUsuarioRef === ref || c.fotoConjugeRef === ref,
    );
  }
  if (!existe) return null;
  const bytes = await lerFotoPerfil(ref);
  return bytes ? { bytes, mime: MIME_COMPROVANTE[tipo] } : null;
}
