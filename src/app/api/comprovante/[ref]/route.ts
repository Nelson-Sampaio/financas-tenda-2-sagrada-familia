import { sessaoAtual } from "@/lib/auth-server";
import { lerComprovanteProtegido } from "@/lib/comprovante-server";

/**
 * Comprovante nunca é público: exige sessão e só o próprio casal ou
 * o admin lê. Qualquer outro caso responde 404, sem revelar se o
 * arquivo existe.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ref: string }> },
) {
  const sessao = await sessaoAtual();
  if (!sessao) {
    return new Response("Não encontrado.", { status: 404 });
  }
  const { ref } = await params;
  const arquivo = await lerComprovanteProtegido(sessao, ref);
  if (!arquivo) {
    return new Response("Não encontrado.", { status: 404 });
  }
  return new Response(Buffer.from(arquivo.bytes), {
    headers: {
      "Content-Type": arquivo.mime,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
