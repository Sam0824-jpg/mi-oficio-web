import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import Image from "next/image";
import { Menu } from "lucide-react";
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
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col bg-background text-foreground`}>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
          <AuthProvider session={session}>
            {/* HEADER */}
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container mx-auto flex h-16 items-center justify-between px-4">
                <div className="flex items-center gap-6">
                  <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
                    <Image src="/3.png" alt="FyNe Logo" width={40} height={40} className="object-contain dark:invert" />
                    FyNe
                  </Link>
                  <Navbar />
                </div>

                <div className="flex items-center gap-4">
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
                    <h4 className="font-semibold mb-3">Plataforma</h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li><Link href="/about" className="hover:text-foreground">Sobre Nosotros</Link></li>
                      <li><Link href="/pricing" className="hover:text-foreground">Precios</Link></li>
                      <li><Link href="/blog" className="hover:text-foreground">Blog</Link></li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3">Soporte</h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li><Link href="/help" className="hover:text-foreground">Centro de Ayuda</Link></li>
                      <li><Link href="/terms" className="hover:text-foreground">Términos y Condiciones</Link></li>
                      <li><Link href="/privacy" className="hover:text-foreground">Privacidad</Link></li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3">Contacto</h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>contacto@fyne.com</li>
                      <li>+52 55 1234 5678</li>
                    </ul>
                  </div>
                </div>
                <div className="mt-10 border-t pt-6 text-center text-sm text-muted-foreground">
                  &copy; {new Date().getFullYear()} FyNe. Todos los derechos reservados.
                </div>
              </div>
            </footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}