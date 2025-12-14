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

interface SubscribeButtonProps {
  oficioId: number;
  className?: string;
  variant?: "icon" | "full";
}

export function SubscribeButton({ oficioId, className, variant = "icon" }: SubscribeButtonProps) {
  const { isFollowing, toggleFollow } = useFollows();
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
      return (
        <Button 
            onClick={handleClick} 
            variant={following ? "outline" : "default"}
            className={cn("gap-2", className)}
            disabled={isLoading}
        >
            {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
            ) : following ? (
                <>
                  <BellOff className="h-4 w-4" /> Dejar de seguir
                </>
            ) : (
                <>
                  <Bell className="h-4 w-4" /> Suscribirse
                </>
            )}
        </Button>
      );
  }

  // Icon variant (Bell)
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
