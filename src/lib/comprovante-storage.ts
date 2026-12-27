/**
 * Armazenamento dos comprovantes Pix (Bloco 8).
 *
 * Produção recomendada: Vercel Blob em store PRIVADA. O arquivo nunca
 * ganha URL pública: a leitura continua passando pela rota protegida
 * /api/comprovante/[ref], que confere sessão e dono antes de buscar
 * os bytes aqui. A referência guardada no banco continua sendo só o
 * nome aleatório gerado pelo servidor (ex.: "<uuid>.jpg"); no Blob ela
 * vira o pathname "comprovantes/<uuid>.jpg".
 *
 * Sem Blob configurado, usa pasta local restrita (COMPROVANTES_DIR ou
 * .data/comprovantes/) — desenvolvimento e servidores com volume
 * persistente. Em produção na Vercel o disco é efêmero, então salvar
 * sem Blob e sem COMPROVANTES_DIR falha com erro claro em vez de
 * gravar num lugar que some no próximo deploy.
 *
 * Nunca importar em componente cliente.
 */
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { referenciaComprovanteValida } from "./comprovante";

export type BackendComprovantes = "vercel-blob" | "pasta-local";

/** Blob ativo quando a store está conectada (OIDC) ou há token. */
export function backendComprovantes(
  env: Record<string, string | undefined> = process.env,
): BackendComprovantes {
  return env.BLOB_STORE_ID || env.BLOB_READ_WRITE_TOKEN
    ? "vercel-blob"
    : "pasta-local";
}

function pastaComprovantes(subpasta = "comprovantes"): string {
  if (process.env.COMPROVANTES_DIR) {
    return subpasta === "comprovantes"
      ? process.env.COMPROVANTES_DIR
      : path.join(path.dirname(process.env.COMPROVANTES_DIR), subpasta);
  }
  return path.join(process.cwd(), ".data", subpasta);
}

function exigirArmazenamentoPersistente(): void {
  if (
    process.env.NODE_ENV === "production" &&
    backendComprovantes() === "pasta-local" &&
    !process.env.COMPROVANTES_DIR
  ) {
    throw new Error(
      "Armazenamento de comprovantes não configurado em produção. " +
        "Conecte uma store privada do Vercel Blob ao projeto " +
        "(BLOB_STORE_ID/BLOB_READ_WRITE_TOKEN) ou defina COMPROVANTES_DIR " +
        "para um volume persistente. Ver docs/LANCAMENTO.md.",
    );
  }
}

export async function salvarComprovante(
  bytes: Uint8Array,
  ref: string,
  mime: string,
  subpasta = "comprovantes",
): Promise<void> {
  if (!referenciaComprovanteValida(ref)) {
    throw new Error("Referência de comprovante inválida.");
  }
  exigirArmazenamentoPersistente();
  if (backendComprovantes() === "vercel-blob") {
    const { put } = await import("@vercel/blob");
    await put(`${subpasta}/${ref}`, Buffer.from(bytes), {
      access: "private",
      contentType: mime,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return;
  }
  const pasta = pastaComprovantes(subpasta);
  await mkdir(/*turbopackIgnore: true*/ pasta, { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ path.join(pasta, ref), bytes);
}

export async function lerComprovante(
  ref: string,
  subpasta = "comprovantes",
): Promise<Uint8Array | null> {
  if (!referenciaComprovanteValida(ref)) return null;
  if (backendComprovantes() === "vercel-blob") {
    try {
      const { get } = await import("@vercel/blob");
      const resultado = await get(`${subpasta}/${ref}`, {
        access: "private",
        useCache: false,
      });
      if (!resultado || resultado.statusCode !== 200 || !resultado.stream) {
        return null;
      }
      return new Uint8Array(
        await new Response(resultado.stream).arrayBuffer(),
      );
    } catch {
      return null;
    }
  }
  try {
    const bytes = await readFile(
      /*turbopackIgnore: true*/ path.join(pastaComprovantes(subpasta), ref),
    );
    return new Uint8Array(bytes);
  } catch {
    return null;
  }
}

export async function apagarComprovante(
  ref: string | null,
  subpasta = "comprovantes",
): Promise<void> {
  if (!ref || !referenciaComprovanteValida(ref)) return;
  if (backendComprovantes() === "vercel-blob") {
    try {
      const { del } = await import("@vercel/blob");
      await del(`${subpasta}/${ref}`);
    } catch {
      // Apagar o antigo é limpeza; falha aqui não desfaz o envio novo.
    }
    return;
  }
  await unlink(
    /*turbopackIgnore: true*/ path.join(pastaComprovantes(subpasta), ref),
  ).catch(() => undefined);
}

/* Fotos de perfil (v2): mesmo backend privado, pasta própria. */
export const SUBPASTA_FOTOS = "fotos-perfil";
export const salvarFotoPerfil = (bytes: Uint8Array, ref: string, mime: string) =>
  salvarComprovante(bytes, ref, mime, SUBPASTA_FOTOS);
export const lerFotoPerfil = (ref: string) => lerComprovante(ref, SUBPASTA_FOTOS);
export const apagarFotoPerfil = (ref: string | null) =>
  apagarComprovante(ref, SUBPASTA_FOTOS);
