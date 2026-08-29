"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NotificationFilter } from "./types";

export function NotificationToolbar({
  unreadCount,
  filter,
  onFilterChange,
  onMarkAllAsRead,
}: {
  unreadCount: number;
  filter: NotificationFilter;
  onFilterChange: (filter: NotificationFilter) => void;
  onMarkAllAsRead: () => void;
}) {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Notificaciones</h1>
        <p className="text-muted-foreground">
          {unreadCount > 0
            ? `Tienes ${unreadCount} notificación${unreadCount !== 1 ? "es" : ""} sin leer`
            : "No tienes notificaciones sin leer"}
        </p>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <div className="flex gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => onFilterChange("all")}
          >
            Todas
          </Button>
          <Button
            variant={filter === "unread" ? "default" : "outline"}
            size="sm"
            onClick={() => onFilterChange("unread")}
          >
            Sin leer ({unreadCount})
          </Button>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onMarkAllAsRead}
            className="text-xs"
          >
            <Check className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Marcar todas como leídas</span>
            <span className="sm:hidden">Todas leídas</span>
          </Button>
        )}
      </div>
    </>
  );
}
