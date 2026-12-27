import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { RegistroPwa } from "@/components/pwa";
import { ToastProvider } from "@/components/toasts";
import { sessaoAtual } from "@/lib/auth-server";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Finanças Tenda 2",
  description:
    "Transparência financeira do grupo de casais Tenda 2 Sagrada Família: mensalidades, comprovantes Pix e saldo do grupo.",
  applicationName: "Finanças Tenda 2",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Tenda 2",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#125947",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="min-h-dvh bg-bg font-sans text-ink antialiased">
        <ToastProvider>
        <div className="mx-auto w-full max-w-md px-6 pb-28 pt-10 md:max-w-3xl md:px-8 md:pb-12 md:pt-12 lg:max-w-5xl lg:px-10 xl:max-w-6xl">
          {children}
        </div>
        <BottomNav perfil={(await sessaoAtual())?.perfil ?? null} />
        </ToastProvider>
        <RegistroPwa />
      </body>
    </html>
  );
}
