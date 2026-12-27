import { sessaoAtual } from "@/lib/auth-server";
import { lerFotoProtegida } from "@/lib/perfil-server";

/** Foto de perfil só para quem está logado; sem sessão, 404. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ref: string }> },
) {
  const sessao = await sessaoAtual();
  if (!sessao) return new Response("Não encontrado.", { status: 404 });
  const { ref } = await params;
  const arquivo = await lerFotoProtegida(sessao, ref);
  if (!arquivo) return new Response("Não encontrado.", { status: 404 });
  return new Response(Buffer.from(arquivo.bytes), {
    headers: {
      "Content-Type": arquivo.mime,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
