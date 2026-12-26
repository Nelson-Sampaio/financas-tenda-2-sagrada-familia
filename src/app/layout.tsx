import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Finanças Tenda 2",
  description:
    "Transparência financeira do grupo de casais Tenda 2 Sagrada Família: mensalidades, comprovantes Pix e saldo do grupo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#125947",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="min-h-dvh bg-bg font-sans text-ink antialiased">
        <div className="mx-auto w-full max-w-md px-6 pb-28 pt-10">
          {children}
        </div>
        <BottomNav />
      </body>
    </html>
  );
}
