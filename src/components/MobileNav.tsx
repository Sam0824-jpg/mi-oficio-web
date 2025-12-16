"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Menu, LogOut, User, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ModeToggle } from "@/components/mode-toggle";
import { useSession, signOut } from "next-auth/react";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token || status === "authenticated");
  }, [open, status]); // Re-check when menu opens or session status changes

  const handleLogout = async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    
    await signOut({ redirect: false });
    
    setIsLoggedIn(false);
    setOpen(false);
    router.push("/");
    router.refresh();
  };

  const links = [
    { href: "/", label: "Inicio" },
    { href: "/empleos", label: "Empleos" },
  ];

  return (
    <div className="relative md:hidden flex flex-col items-center">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Menú</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[300px] sm:w-[400px]">
          <SheetHeader>
            <SheetTitle className="text-left flex items-center gap-2">
              <Image src="/3.png" alt="FyNe Logo" width={40} height={40} className="object-contain dark:invert" />
               <div className="flex flex-col leading-none text-left">
                  <span className="font-bold text-xl tracking-tighter">FyNe</span>
                  <span className="text-[10px] font-semibold tracking-wide text-muted-foreground">Find your need</span>
                </div>
            </SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-4 py-4">
            <nav className="flex flex-col gap-2">
              {links.map((link) => {
                const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground",
                      isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t pt-4 space-y-4">
              {isLoggedIn && (
                <>
                  <Link
                    href="/profile"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"
                  >
                    <User className="h-4 w-4" /> Mi Perfil
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-red-50 hover:text-red-600 text-red-500"
                  >
                    <LogOut className="h-4 w-4" /> Cerrar Sesión
                  </button>
                </>
              )}
              
              <div className="flex items-center justify-between px-4 pt-2 border-t">
                <span className="text-sm font-medium text-muted-foreground">Tema</span>
                <ModeToggle />
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      
      {!isLoggedIn && (
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="absolute top-full mt-1"
        >
          <Link href="/categorias">
            <Search className="h-5 w-5" />
            <span className="sr-only">Buscar</span>
          </Link>
        </Button>
      )}
    </div>
  );
}
