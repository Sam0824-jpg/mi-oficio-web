"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function NotificationBell() {
  const { status } = useSession();
  const [unreadCount, setUnreadCount] = useState(0);
  const pollFailToastRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (status !== "authenticated") return;

    fetchUnreadCount();

    let interval: ReturnType<typeof setInterval> | undefined;
    const stopPolling = () => {
      if (interval) {
        clearInterval(interval);
        interval = undefined;
      }
    };
    const startPolling = () => {
      stopPolling();
      void fetchUnreadCount();
      interval = setInterval(fetchUnreadCount, 30000);
    };
    const onVisibility = () => {
      if (document.hidden) stopPolling();
      else startPolling();
    };

    if (!document.hidden) {
      interval = setInterval(fetchUnreadCount, 30000);
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [status]);

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch('/api/notifications?unreadOnly=true&limit=1');
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (!res.ok) {
        if (!pollFailToastRef.current) {
          pollFailToastRef.current = true;
          toast.error("No se pudieron actualizar las notificaciones.");
        }
        return;
      }
      pollFailToastRef.current = false;
      const data = await res.json();
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
      if (!pollFailToastRef.current) {
        pollFailToastRef.current = true;
        toast.error("No se pudieron actualizar las notificaciones.");
      }
    }
  };

  // No mostrar campana si el usuario no ha iniciado sesión
  if (status !== "authenticated") {
    return null;
  }

  return (
    <Button 
        variant="ghost" 
        asChild 
        className="rounded-full bg-background/50 hover:bg-accent text-foreground border border-input/50 h-9 w-9 p-0 shadow-sm transition-all hover:scale-105 inline-flex relative overflow-visible"
    >
        <Link href="/notifications">
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] px-[4px] items-center justify-center rounded-full bg-red-500 border-2 border-background text-[9px] font-bold text-white shadow-sm leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                </span>
            )}
            <span className="sr-only">Notificaciones</span>
        </Link>
    </Button>
  );
}
