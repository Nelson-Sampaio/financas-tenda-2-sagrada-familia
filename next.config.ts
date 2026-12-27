import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Comprovante Pix: limite de 4 MB validado no servidor
      // (src/lib/comprovante.ts) + folga do multipart, abaixo do
      // limite de corpo das Vercel Functions (4,5 MB).
      bodySizeLimit: "5mb",
    },
  },
  // Headers básicos de segurança em todas as rotas. Sem CSP rígida
  // por enquanto: o Next injeta scripts inline e uma CSP mal feita
  // quebraria o app; frame-ancestors cobre o clique-jacking.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
      {
        // Service worker sempre revalidado: atualização chega sem
        // prender o usuário em versão velha.
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
