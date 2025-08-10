import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Oficios de Mi Ciudad",
  description: "Encuentra y publica servicios en tu ciudad",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50 text-gray-900`}>
        {/* HEADER */}
        <header className="bg-white shadow p-4">
          <nav className="max-w-5xl mx-auto flex justify-between items-center">
            <Link href="/" className="font-bold text-lg">Oficios de Mi Ciudad</Link>
            <div className="space-x-4">
              <Link href="/">Inicio</Link>
              <Link href="/oficios/carpintería">Categorías</Link>
              <Link href="/login">Iniciar Sesión</Link>
            </div>
          </nav>
        </header>

        {/* CONTENIDO PRINCIPAL */}
        <main className="max-w-5xl mx-auto p-6">{children}</main>

        {/* FOOTER */}
        <footer className="bg-gray-100 text-center p-4 mt-12 text-sm text-gray-500">
          &copy; 2025 Mi Ciudad - Plataforma de Oficios
        </footer>
      </body>
    </html>
  );
}