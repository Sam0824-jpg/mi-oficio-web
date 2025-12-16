"use client";

import { useFollows } from "@/hooks/use-follows";
import { Button } from "@/components/ui/button";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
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
} from "@/components/ui/dropdown-menu";

interface SubscribeButtonProps {
  oficioId: number;
  className?: string;
  variant?: "icon" | "full";
}

export function SubscribeButton({ oficioId, className, variant = "icon" }: SubscribeButtonProps) {
  const { isFollowing, toggleFollow, getFollowPrefs, updateFollowPrefs } = useFollows();
  const { status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  
  const following = isFollowing(oficioId);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    setIsLoading(true);
    await toggleFollow(oficioId);
    setIsLoading(false);
  };

  if (variant === "full") {
      const prefs = following ? getFollowPrefs(oficioId) : { notifyJobs: false, notifyPosts: false };

      return (
        <div className={cn("flex items-center gap-2", className)}>
            <Button 
                onClick={handleClick} 
                variant={following ? "outline" : "default"}
                className="flex-1 rounded-full"
                disabled={isLoading}
            >
                {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : following ? (
                    "Siguiendo"
                ) : (
                    "Seguir"
                )}
            </Button>

            {following ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="outline"
                            size="icon"
                            className="rounded-full shrink-0"
                            disabled={isLoading}
                        >
                            <BellOff className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Notificaciones</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuCheckboxItem 
                            checked={prefs.notifyJobs}
                            onCheckedChange={(checked) => updateFollowPrefs(oficioId, { notifyJobs: checked })}
                        >
                            Ofertas de Empleo
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                            checked={prefs.notifyPosts}
                            onCheckedChange={(checked) => updateFollowPrefs(oficioId, { notifyPosts: checked })}
                        >
                            Anuncios
                        </DropdownMenuCheckboxItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                 <Button
                    onClick={handleClick} // Clicking logic for non-following bell? Behaves as follow currently
                    variant="secondary"
                    size="icon"
                    className="rounded-full shrink-0"
                    disabled={isLoading}
                >
                    <Bell className="h-4 w-4" />
                </Button>
            )}
        </div>
      );
  }

  // Icon variant (Bell) - Keep simple for now or update similarly? 
  // User mainly asked for the profile page buttons (full variant).
  // I will leave icon variant simple as a toggle to avoid complexity elsewhere unless asked.
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClick}
            className={cn(
              "rounded-full h-8 w-8 transition-all hover:bg-secondary/80", 
              following ? "text-primary bg-primary/10 hover:bg-primary/20" : "text-muted-foreground",
              className
            )}
            disabled={isLoading}
          >
            {isLoading ? (
               <Loader2 className="h-4 w-4 animate-spin" />
            ) : following ? (
               <Bell className="h-5 w-5 fill-current" />
            ) : (
               <Bell className="h-5 w-5" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{following ? "Desactivar notificaciones" : "Activar notificaciones"}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
