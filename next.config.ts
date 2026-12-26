import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Comprovante Pix: limite de 5 MB validado no servidor
      // (src/lib/comprovante.ts) + folga do multipart.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
