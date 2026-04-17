"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Briefcase, Store, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 w-full bg-background/95 backdrop-blur border-t border-border/50 shadow-[0_-5px_15px_-5px_rgba(0,0,0,0.1)] z-50 md:hidden pb-safe">
      <div className="flex items-center justify-around h-16 relative px-1">
        
        <NavItem href="/categorias" icon={<Search className="h-[22px] w-[22px]" />} label="Buscar" active={pathname === '/categorias'} />
        
        <NavItem href="/empleos" icon={<Briefcase className="h-[22px] w-[22px]" />} label="Empleo" active={pathname === '/empleos'} />
        
        {/* CENTER POP-OUT BUTTON: Mi Mercadito */}
        <div className="flex flex-col items-center justify-center relative -top-6 px-2">
            <Link 
                href="/mercado" 
                className={cn(
                    "flex flex-col items-center justify-center h-16 w-16 rounded-full border-[3px] border-background bg-blue-500 shadow-md transition-transform hover:scale-105 active:scale-95 text-white shadow-blue-500/20"
                )}
            >
                <Store className="h-7 w-7" />
            </Link>
            <span className={cn("text-[10px] font-bold mt-1.5 whitespace-nowrap", pathname === '/mercado' ? "text-blue-500" : "text-muted-foreground")}>
                Mi Mercadito
            </span>
        </div>

        <NavItem href="/profile" icon={<User className="h-[22px] w-[22px]" />} label="Perfil" active={pathname === '/profile'} />
        
        <MobileNav variant="bottomNav" />
        
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, active }: { href: string, icon: React.ReactNode, label: string, active: boolean }) {
  return (
    <Link href={href} className={cn("flex flex-col items-center justify-center flex-1 h-full gap-1 pt-1", active ? "text-primary font-semibold" : "text-muted-foreground hover:text-foreground")}>
      <div className={cn("transition-colors", active ? "text-primary" : "")}>
        {icon}
      </div>
      <span className="text-[10px]">{label}</span>
    </Link>
  );
}
