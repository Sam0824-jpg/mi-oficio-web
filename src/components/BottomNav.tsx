"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Briefcase, Store, User, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileNav } from "./MobileNav";

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:hidden">
      <div className="bg-background/90 backdrop-blur-xl border border-border shadow-lg rounded-full flex items-center justify-around h-[68px] px-2 transition-all">
        
        <NavItem href="/" icon={<Home className="h-[22px] w-[22px]" />} label="Inicio" active={pathname === '/'} />

        <NavItem href="/categorias" icon={<Search className="h-[22px] w-[22px]" />} label="Buscar" active={pathname === '/categorias'} />
        
        <NavItem href="/empleos" icon={<Briefcase className="h-[22px] w-[22px]" />} label="Empleo" active={pathname === '/empleos'} />
        
        <NavItem href="/mercado" icon={<Store className="h-[22px] w-[22px]" />} label="Mercadito" active={pathname === '/mercado'} />

        <NavItem href="/profile" icon={<User className="h-[22px] w-[22px]" />} label="Perfil" active={pathname === '/profile'} />
        
        <MobileNav variant="bottomNav" />
        
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, active }: { href: string, icon: React.ReactNode, label: string, active: boolean }) {
  return (
    <Link href={href} className={cn("flex flex-col items-center justify-center flex-1 h-full gap-1 pt-1", active ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground")}>
      <div className={cn("transition-colors", active ? "text-primary" : "")}>
        {icon}
      </div>
      <span className="text-[10px] whitespace-nowrap">{label}</span>
    </Link>
  );
}
