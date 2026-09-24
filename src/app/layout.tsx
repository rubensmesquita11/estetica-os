import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Prospecta — SDR de IA que atende, qualifica e agenda pelo WhatsApp",
  description:
    "Seu pré-vendedor de IA 24/7: responde leads em segundos no WhatsApp, qualifica, faz follow-up e agenda reuniões para o seu time fechar.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
