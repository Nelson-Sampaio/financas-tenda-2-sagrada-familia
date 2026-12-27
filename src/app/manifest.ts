import type { MetadataRoute } from "next";

/**
 * Manifesto PWA (27/12/2026): o grupo instala pela tela inicial,
 * sem lojas da Apple/Google. Ícones gerados do recorte quadrado da
 * Sagrada Família (sagr.familia4.png), legível em tamanho pequeno.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Finanças Tenda 2",
    short_name: "Tenda 2",
    description:
      "Transparência financeira do grupo de casais Tenda 2 Sagrada Família: mensalidades, comprovantes Pix e saldo do grupo.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: "#125947",
    background_color: "#FAF7F0",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
