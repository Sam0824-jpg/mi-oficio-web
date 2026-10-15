"use client";

import { useFollows } from "@/hooks/use-follows";
import { Button } from "@/components/ui/button";
import { Bell, BellOff, BellRing, Loader2, Briefcase, Megaphone, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { loginWithCallback } from "@/lib/safe-callback-url";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

interface SubscribeButtonProps {
  oficioId: number;
  className?: string;
  variant?: "icon" | "full" | "text";
  /** Píldora solo con contorno, para el perfil público. */
  quiet?: boolean;
  size?: "default" | "sm" | "lg" | "icon";
}

export function SubscribeButton({ oficioId, className, variant = "icon", size = "default", quiet = false }: SubscribeButtonProps) {
  const { isFollowing, toggleFollow, getFollowPrefs, updateFollowPrefs } = useFollows();
  const { status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  
  const following = isFollowing(oficioId);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    if (isLoading) return;

    setIsLoading(true);
    await toggleFollow(oficioId);
    setIsLoading(false);
  };

  const handlePrefChange = (e: Event, prefKey: "notifyJobs" | "notifyPosts", checked: boolean) => {
      e.preventDefault(); // Prevent closing
      updateFollowPrefs(oficioId, { [prefKey]: checked });
  };

  if (variant === "text") {
       return (
            <Button
                onClick={handleClick}
                variant="ghost"
                size="sm"
                className={cn(
                    "h-auto p-0 px-1 text-blue-600 dark:text-blue-500 font-bold hover:bg-transparent hover:text-blue-700 dark:hover:text-blue-400 transition-colors",
                    following ? "text-muted-foreground font-medium hover:text-foreground" : "",
                    className
                )}
                disabled={isLoading}
            >
                 {isLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                 ) : following ? (
                     "Siguiendo"
                 ) : (
                     "Seguir"
                 )}
            </Button>
       );
  }

  if (variant === "full") {
      const prefs = following ? getFollowPrefs(oficioId) : { notifyJobs: false, notifyPosts: false };
      const hasNotifications = prefs.notifyJobs || prefs.notifyPosts;

      return (
        <div className={cn("flex items-center gap-2", className)}>
            <Button 
                onClick={handleClick} 
                variant={quiet || following ? "outline" : "default"}
                className={cn(
                    quiet
                        ? "h-9 shrink-0 rounded-full border-border bg-transparent px-3.5 text-xs font-medium text-foreground shadow-none hover:scale-100 hover:bg-transparent"
                        : "flex-1 rounded-full transition-all duration-300 font-medium",
                    !quiet && (following ? "border-primary/20 bg-primary/5 text-primary hover:bg-primary/10" : "shadow-lg hover:shadow-xl hover:scale-105")
                )}
                disabled={isLoading}
            >
                {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : following ? (
                    <>
                        <Check className="mr-2 h-4 w-4" /> Siguiendo
                    </>
                ) : (
                    "Seguir"
                )}
            </Button>

            {following && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                                "rounded-full shrink-0 h-10 w-10 border transition-all duration-300",
                                hasNotifications 
                                    ? "bg-primary text-primary-foreground border-primary hover:bg-primary/90 shadow-md ring-2 ring-primary/20" 
                                    : "bg-background text-muted-foreground border-input hover:bg-accent hover:text-accent-foreground"
                            )}
                            disabled={isLoading}
                        >
                            {hasNotifications ? (
                                <BellRing className="h-5 w-5 fill-current animate-pulse-slow" />
                            ) : (
                                <BellOff className="h-5 w-5" />
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 p-2 rounded-xl shadow-xl border-border/60 backdrop-blur-sm bg-background/95">
                        <DropdownMenuLabel className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Personalizar Alertas
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="my-1" />
                        
                        <div 
                            className="flex items-center justify-between px-2 py-2.5 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                            onClick={(e) => handlePrefChange(e as any, "notifyJobs", !prefs.notifyJobs)}
                        >
                            <div className="flex items-center gap-3">
                                <div className={cn("p-1.5 rounded-md", prefs.notifyJobs ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground")}>
                                    <Briefcase className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-sm font-medium leading-none">Ofertas de Empleo</span>
                                    <span className="text-[10px] text-muted-foreground mt-0.5">Vacantes nuevas</span>
                                </div>
                            </div>
                            {prefs.notifyJobs && <Check className="h-4 w-4 text-primary" />}
                        </div>

                        <div 
                            className="flex items-center justify-between px-2 py-2.5 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                            onClick={(e) => handlePrefChange(e as any, "notifyPosts", !prefs.notifyPosts)}
                        >
                            <div className="flex items-center gap-3">
                                <div className={cn("p-1.5 rounded-md", prefs.notifyPosts ? "bg-blue-100 text-blue-700" : "bg-muted text-muted-foreground")}>
                                    <Megaphone className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-sm font-medium leading-none">Anuncios y Promos</span>
                                    <span className="text-[10px] text-muted-foreground mt-0.5">Publicaciones del negocio</span>
                                </div>
                            </div>
                            {prefs.notifyPosts && <Check className="h-4 w-4 text-primary" />}
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
      );
  }

  // Icon variant (Bell)
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size={size === "default" ? "icon" : size} // Default to icon size if no specific size passed, or use passed size
            onClick={handleClick}
            className={cn(
              "rounded-full transition-all active:scale-95", 
              following 
                ? "text-primary bg-primary/10 hover:bg-primary/20 ring-1 ring-primary/20 shadow-sm" 
                : "text-muted-foreground hover:bg-primary/5 hover:text-primary",
              className
            )}
            disabled={isLoading}
          >
            {isLoading ? (
               <Loader2 className="h-5 w-5 animate-spin" />
            ) : following ? (
               <BellRing className="h-5 w-5 fill-current animate-in zoom-in duration-300" />
            ) : (
               <Bell className="h-5 w-5" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{following ? "Dejar de seguir" : "Seguir este negocio"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
