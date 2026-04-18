"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Briefcase, Store, User, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[450px]">
      <div className="bg-background/90 backdrop-blur-xl border border-border shadow-lg rounded-full flex items-center justify-around h-[68px] px-2 transition-all">
        
        <NavItem href="/" icon={Home} label="Inicio" active={pathname === '/'} />
        
        <NavItem href="/empleos" icon={Briefcase} label="Empleo" active={pathname.startsWith('/empleos')} />
        
        <NavItem href="/mercado" icon={Store} label="Mercadito" active={pathname.startsWith('/mercado')} />

        <NavItem href="/profile" icon={User} label="Perfil" active={pathname.startsWith('/profile')} />
        
        <MobileNav variant="bottomNav" />
        
      </div>
    </div>
  );
}

function NavItem({ href, icon: Icon, label, active }: { href: string, icon: React.ElementType, label: string, active: boolean }) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Si el usuario vuelve a presionar el tab activo, lo llevamos hasta arriba y recargamos la vista limpiecita
    if (active) {
      e.preventDefault();
      // Desactivar la restauración de scroll del navegador temporalmente
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      // Forzar el scroll hasta arriba
      window.scrollTo(0, 0);
      // Recargar la página
      window.location.reload();
    }
  };

  return (
    <Link 
      href={href} 
      onClick={handleClick}
      className={cn("flex flex-col items-center justify-center flex-1 h-full gap-1 pt-1", active ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground")}
    >
      <div className={cn("transition-all duration-300 ease-in-out", active ? "text-primary scale-110 drop-shadow-md -translate-y-0.5" : "")}>
        <Icon className={cn("h-[22px] w-[22px] transition-all", active ? "stroke-primary stroke-[2.5px]" : "stroke-[1.5px]")} />
      </div>
      <span className="text-[10px] whitespace-nowrap">{label}</span>
    </Link>
  );
}
