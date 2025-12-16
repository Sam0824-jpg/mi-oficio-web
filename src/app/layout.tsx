import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import Image from "next/image";
import { Menu, Search, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/theme-provider";
import { MobileNav } from "@/components/MobileNav";
import { AuthProvider } from "@/components/AuthProvider";
import { FollowProvider } from "@/hooks/use-follows";

export const metadata: Metadata = {
  title: "FyNe - Find your need",
  description: "Encuentra y publica servicios en tu ciudad",
  icons: {
    icon: [
      { url: '/icon-light.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark.png', media: '(prefers-color-scheme: dark)' },
    ],
    shortcut: ['/icon-light.png'],
    apple: [
      { url: '/icon-light.png' }, // Apple touch icon doesn't support dark mode media queries reliably, sticking to light/standard
    ],
  },
  manifest: '/manifest.json',
  openGraph: {
    title: "FyNe - Find your need",
    description: "Encuentra y publica servicios en tu ciudad",
    url: "https://fyne.mx",
    siteName: "FyNe",
    images: [
      {
        url: '/3.png',
        width: 800,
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
              {/* HEADER */}
              <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container mx-auto flex h-16 items-center justify-between px-4">
                  <div className="flex items-center gap-6">
                    <Link href="/" className="flex items-center gap-1.5 md:gap-2">
                      <div className="relative w-8 h-8 md:w-12 md:h-12">
                          <Image src="/icon-light.png" alt="FyNe Logo" fill className="object-cover rounded-full" />
                      </div>
                      <div className="flex flex-col leading-none">
                        <span className="font-bold text-lg md:text-2xl tracking-tighter">FyNe</span>
                        <span className="text-[8px] md:text-[10px] font-semibold tracking-wide text-foreground/80">Find your need</span>
                      </div>
                    </Link>
                    <Navbar />
                  </div>

                    <div className="flex items-center gap-3">
                    <Button variant="ghost" asChild className={`rounded-full bg-background/50 hover:bg-accent text-foreground border border-input/50 h-9 w-9 md:w-auto md:px-4 gap-2 shadow-sm transition-all hover:scale-105 ${!session ? 'hidden md:inline-flex' : ''}`}>
                      <Link href="/categorias">
                        <Search className="h-4 w-4" />
                        <span className="hidden md:inline">Buscar</span>
                      </Link>
                    </Button>

                    {session && (
                      <Button variant="ghost" asChild className="rounded-full bg-background/50 hover:bg-accent text-foreground border border-input/50 h-9 w-9 md:w-auto md:px-4 gap-2 shadow-sm transition-all hover:scale-105">
                        <Link href="/empleos">
                          <Briefcase className="h-4 w-4" />
                          <span className="hidden md:inline">Empleo</span>
                        </Link>
                      </Button>
                    )}

                    <UserMenu />
                    <MobileNav />
                  </div>
                </div>
              </header>

              {/* CONTENIDO PRINCIPAL */}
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
            </FollowProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}