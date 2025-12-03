"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ModeToggle } from "@/components/mode-toggle";

export function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Inicio" },
    { href: "/categorias", label: "Buscar" },
    { href: "/empleos", label: "Empleos" },
  ];

  return (
    <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
      {links.map((link) => {
        const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "transition-colors hover:text-primary",
              isActive && "text-primary font-bold"
            )}
          >
            {link.label}
          </Link>
        );
      })}
      <div className="ml-2">
        <ModeToggle />
      </div>
    </nav>
  );
}
