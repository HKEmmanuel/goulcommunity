import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import SessionProvider from "@/components/providers/SessionProvider";
import { auth } from "@/lib/auth";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "GOULCOMMUNITY — Connectés pour impacter",
    template: "%s | GOULCOMMUNITY",
  },
  description:
    "La plateforme numérique des communautés universitaires au Togo. Découvrez les établissements, clubs et restez connecté à votre communauté.",
  keywords: ["université", "togo", "communauté", "étudiants", "clubs", "formations"],
  openGraph: {
    title: "GOULCOMMUNITY",
    description: "Connectés pour impacter",
    type: "website",
    locale: "fr_FR",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`${plusJakarta.variable} font-sans antialiased text-slate-800 bg-[#ffffff]`}>
        <SessionProvider session={session}>
          {children}
          <Toaster
            position="top-right"
            richColors
            expand={false}
            duration={4000}
          />
        </SessionProvider>
      </body>
    </html>
  );
}
