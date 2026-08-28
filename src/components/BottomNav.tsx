"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, User, Home, Search } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[450px]">
      <div className="bg-background/90 backdrop-blur-xl border border-border shadow-lg rounded-full flex items-center justify-around h-[68px] px-2 transition-all">
        
        <NavItem href="/" icon={Home} label="Inicio" active={pathname === '/'} />
        
        <NavItem href="/empleos" icon={Briefcase} label="Empleo" active={pathname.startsWith('/empleos')} />

        {/* Centro: Botón prominente de búsqueda con logo */}
        <Link
          href="/categorias"
          className="relative flex flex-col items-center justify-center -mt-3"
        >
          <div className={cn(
            "flex items-center justify-center w-12 h-12 rounded-full shadow-md border transition-all duration-300",
            pathname.startsWith('/categorias') || pathname.startsWith('/oficios')
              ? "bg-primary border-primary/30 scale-105 shadow-primary/20"
              : "bg-white border-white/80 dark:bg-zinc-900 dark:border-zinc-700 hover:scale-105 active:scale-95 shadow-black/10"
          )}>
            <Image
              src="/3.png"
              alt="Buscar"
              width={38}
              height={38}
              quality={100}
              className={cn(
                "object-contain transition-all",
                pathname.startsWith('/categorias') || pathname.startsWith('/oficios')
                  ? "brightness-0 invert"
                  : "dark:brightness-0 dark:invert"
              )}
            />
          </div>
          <span className={cn(
            "text-[10px] mt-1 font-semibold whitespace-nowrap",
            pathname.startsWith('/categorias') || pathname.startsWith('/oficios')
              ? "text-primary"
              : "text-muted-foreground"
          )}>
            Buscar
          </span>
        </Link>

        <NavItem 
          href="/profile" 
          icon={User} 
          label="Perfil" 
          active={pathname.startsWith('/profile') && !pathname.match(/^\/profile\/\d+$/)} 
        />
        
        <MobileNav variant="bottomNav" />
        
      </div>
    </div>
  );
}

function NavItem({ href, icon: Icon, label, active }: { href: string, icon: React.ElementType, label: string, active: boolean }) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (active) {
      e.preventDefault();
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo(0, 0);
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
