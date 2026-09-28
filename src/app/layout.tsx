import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
import Link from "next/link";
import Image from "next/image";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import { UserMenu } from "@/components/UserMenu";
import { NotificationBell } from "@/components/NotificationBell";
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/AuthProvider";
import { FollowProvider } from "@/hooks/use-follows";
import { BottomNav } from "@/components/BottomNav";
import { GracePeriodChecker } from "@/components/GracePeriodChecker";
import { VerifyEmailBanner } from "@/components/VerifyEmailBanner";
import { SessionGuard } from "@/components/SessionGuard";
import { ScrollRestorer } from "@/components/ScrollRestorer";
import { Toaster } from "@/components/Toaster";

export const metadata: Metadata = {
  title: "FyNe - Find your need",
  description: "Encuentra y publica servicios en tu ciudad",
  // Icons are handled by file-based metadata (icon.tsx, apple-icon.tsx)
  manifest: '/manifest.json',
  openGraph: {
    title: "FyNe - Find your need",
    description: "Encuentra y publica servicios en tu ciudad",
    url: "https://fyne.mx",
    siteName: "FyNe",
    images: [
      {
        url: '/3.png',
        width: 800, // Approximate
        height: 800,
        alt: 'FyNe Logo',
      },
    ],
    locale: 'es_MX',
    type: 'website',
  },
};

import { auth } from "@/auth";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-[100dvh] flex flex-col bg-background text-foreground`}>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
          <AuthProvider session={session}>
            <FollowProvider>
              <SessionGuard />
              {/* HEADER */}
              <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container mx-auto flex h-16 items-center justify-between px-4">
                  <div className="flex items-center gap-6">
                    <Link href="/" className="flex items-center gap-1.5 md:gap-2 shrink-0">
                      <div className="relative w-8 h-8 md:w-10 md:h-10">
                          <Image src="/3.png" alt="FyNe Logo" fill className="object-contain dark:invert" />
                      </div>
                      <div className="flex flex-col leading-none">
                        <span className="font-bold text-lg md:text-xl tracking-tighter">FyNe</span>
                        <span className="text-[8px] font-semibold tracking-wide text-foreground/80">Find your need</span>
                      </div>
                    </Link>
                    <Navbar />
                  </div>

                  <div className="flex items-center gap-2 md:gap-3 shrink-0">

                    {/* Mi Mercadito Icon Button - Oculto a petición del usuario ya que está en BottomNav
                    <Button variant="ghost" asChild className="rounded-full bg-background/50 hover:bg-accent text-foreground border border-input/50 h-9 w-9 md:w-10 gap-0 shadow-sm transition-all hover:scale-105 hidden md:inline-flex">
                        <Link href="/mercado">
                          <Store className="h-4 w-4" />
                          <span className="sr-only">Mi Mercadito</span>
                        </Link>
                    </Button> */}

                    <NotificationBell />

                    <div className="md:hidden">
                      <UserMenu />
                    </div>
                    {/* MobileNav (tres barras) oculto en escritorio a petición del usuario
                    <div className="hidden md:block">
                      <MobileNav />
                    </div> */}
                  </div>
                </div>
              </header>

              {/* CONTENIDO PRINCIPAL */}
              <GracePeriodChecker />
              <VerifyEmailBanner />
              <ScrollRestorer />
              <div className="flex-1 flex flex-col pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))]">
              <main className="flex-1 w-full">
                {children}
              </main>

              {/* FOOTER */}
              <footer className="border-t bg-muted/40">
                <div className="container mx-auto py-10 px-4 md:px-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Image src="/3.png" alt="FyNe Logo" width={32} height={32} className="object-contain dark:invert" />
                        <h3 className="text-lg font-bold">FyNe</h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Conectando profesionales con clientes en tu ciudad. Rápido, seguro y confiable.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-3">Legal</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li><Link href="/privacy" className="hover:text-foreground">Política de Privacidad</Link></li>
                        <li><Link href="/terms" className="hover:text-foreground">Términos y Condiciones</Link></li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-3">Contacto</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li><a href="mailto:contacto@fyne.mx" className="hover:text-foreground">contacto@fyne.mx</a></li>
                      </ul>
                    </div>
                  </div>
                  <div className="mt-10 border-t pt-6 text-center text-sm text-muted-foreground">
                    &copy; {new Date().getFullYear()} FyNe. Todos los derechos reservados.
                  </div>
                </div>
              </footer>
              </div>
              <BottomNav />
              <Toaster />
            </FollowProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}