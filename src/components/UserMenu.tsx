"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { User, LogOut } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export function UserMenu() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check both localStorage (manual login) and Session (social login)
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token || status === "authenticated");
    setIsLoading(false);
  }, [status]);

  const handleLogout = async () => {
    // Clear local storage
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    
    // Sign out from NextAuth
    await signOut({ redirect: false });
    
    setIsLoggedIn(false);
    router.push("/");
    router.refresh();
  };

  if (isLoading) {
    return <div className="h-9 w-20 bg-muted animate-pulse rounded-md" />;
  }

  if (isLoggedIn) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="rounded-full px-4">
            <Link href="/mercado" className="font-medium text-primary">
                Mercado
            </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2 rounded-full">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Mi Cuenta</span>
            </Button>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile" className="flex items-center cursor-pointer w-full">
                <User className="mr-2 h-4 w-4" />
                <span>Mi Perfil</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Cerrar Sesión</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" asChild className="rounded-full px-2 sm:px-4 text-xs sm:text-sm">
        <Link href="/login">
          Iniciar Sesión
        </Link>
      </Button>
      <Button size="sm" asChild className="rounded-full px-3 sm:px-4 text-xs sm:text-sm">
        <Link href="/register">
          Registrarse
        </Link>
      </Button>
    </div>
  );
}
