import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import SessionProvider from "@/components/providers/SessionProvider";
import ServiceWorkerRegister from "@/components/shared/ServiceWorkerRegister";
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
    "La communauté des universitaires du monde entier : annuaire des universités et grandes écoles, clubs étudiants et actualités campus. Lancement au Togo.",
  keywords: ["université", "togo", "communauté", "étudiants", "clubs", "formations"],
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "GOULCOMMUNITY",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "GOULCOMMUNITY",
    description: "Connectés pour impacter",
    type: "website",
    locale: "fr_FR",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#202A8D" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Applique le thème avant le premier rendu : évite le flash blanc quand
  // l'utilisateur a choisi le mode nuit.
  const themeScript = `
    (function () {
      try {
        var stored = localStorage.getItem("goul-theme");
        var dark = stored ? stored === "dark"
          : window.matchMedia("(prefers-color-scheme: dark)").matches;
        if (dark) document.documentElement.classList.add("dark");
      } catch (e) {}
    })();
  `;

  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${plusJakarta.variable} font-sans antialiased text-slate-800 bg-[#ffffff] dark:bg-[#0b1220] dark:text-slate-200`}>
        <SessionProvider session={session}>
          {children}
          <ServiceWorkerRegister />
          <Toaster
            position="top-right"
            richColors
            expand={false}
            duration={4000}
            theme="system"
          />
        </SessionProvider>
      </body>
    </html>
  );
}
