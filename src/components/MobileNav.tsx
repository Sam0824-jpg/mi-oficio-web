"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Menu, LogOut, User, Search, Bookmark, Users, CreditCard, Bell, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { ModeToggle } from "@/components/mode-toggle";
import { useSession, signOut } from "next-auth/react";

interface MobileNavProps {
  variant?: 'default' | 'bottomNav';
}

export function MobileNav({ variant = 'default' }: MobileNavProps = {}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const isAuthenticated = !!token || status === "authenticated";
    setIsLoggedIn(isAuthenticated);
    
    // Fetch unread notification count when menu opens
    if (isAuthenticated && open) {
      fetchUnreadCount();
    }
    
    // Poll for unread count every 30 seconds when logged in
    if (isAuthenticated) {
      fetchUnreadCount(); // Fetch immediately
      
      const intervalId = setInterval(() => {
        fetchUnreadCount();
      }, 30000); // 30 seconds
      
      return () => clearInterval(intervalId); // Cleanup
    }
  }, [open, status]);

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch('/api/notifications?unreadOnly=true&limit=1');
      const data = await res.json();
      if (res.ok) {
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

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
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {variant === 'bottomNav' ? (
            <button className="flex flex-col items-center justify-center flex-1 h-full gap-1 pt-1 text-muted-foreground hover:text-foreground transition-colors bg-transparent border-none cursor-pointer">
              <Menu className="h-[22px] w-[22px]" />
              <span className="text-[10px]">Más</span>
            </button>
        ) : (
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Menú</span>
            </Button>
        )}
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
                 {/* Saved Section Accordion */}
                <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="item-1" className="border-none">
                        <AccordionTrigger className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground hover:no-underline">
                             <div className="flex items-center gap-2">
                                <Bookmark className="h-4 w-4" /> Guardado
                             </div>
                        </AccordionTrigger>
                        <AccordionContent>
                             <div className="flex flex-col pl-12 gap-2 text-sm text-muted-foreground">
                                <Link href="/saved/posts" onClick={() => setOpen(false)} className="hover:text-foreground">Publicaciones</Link>
                                <Link href="/saved/jobs" onClick={() => setOpen(false)} className="hover:text-foreground">Empleos</Link>
                                <Link href="/saved/items" onClick={() => setOpen(false)} className="hover:text-foreground">Artículos</Link>
                             </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>

                <Link
                  href="/empleos"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"
                >
                  <Briefcase className="h-4 w-4" /> Empleos
                </Link>

                <Link
                  href="/following"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"
                >
                  <Users className="h-4 w-4" /> Mis Seguidos
                </Link>

                <Link
                  href="/notifications"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground relative"
                >
                  <Bell className="h-4 w-4" />
                  Notificaciones
                  {unreadCount > 0 && (
                    <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/profile"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"
                >
                  <User className="h-4 w-4" /> Mi Perfil
                </Link>

                <Link
                  href="/suscripcion"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-muted-foreground"
                >
                  <CreditCard className="h-4 w-4" /> Mi Suscripción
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
  );
}
