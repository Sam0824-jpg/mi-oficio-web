"use client";

import { Bell, Loader2, Mail, MailOpen, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DemandNotificationCard } from "@/components/DemandNotificationCard";
import { formatNotificationDate, getDemandOficioId, getDemandRequestId, getNotificationIcon } from "./notification-helpers";
import type { NotificationFilter, NotificationItem } from "./types";

export function NotificationList({
  loading,
  error,
  onRetry,
  notifications,
  filter,
  onOpenDetail,
  onMarkAsRead,
  onDelete,
  onOpenDemandResponses,
}: {
  loading: boolean;
  error?: boolean;
  onRetry?: () => void;
  notifications: NotificationItem[];
  filter: NotificationFilter;
  onOpenDetail: (notification: NotificationItem) => void;
  onMarkAsRead: (ids: number[], read?: boolean) => void;
  onDelete: (id: number) => void;
  onOpenDemandResponses: (requestId: number) => void;
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-12 text-center">
        <Bell className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
        <p className="text-lg text-muted-foreground mb-4">
          No se pudieron cargar las notificaciones.
        </p>
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Reintentar
          </Button>
        )}
      </Card>
    );
  }

  if (notifications.length === 0) {
    return (
      <Card className="p-12 text-center">
        <Bell className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
        <p className="text-lg text-muted-foreground">
          {filter === "unread"
            ? "No tienes notificaciones sin leer"
            : "No tienes notificaciones aún"}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((notification) => {
        if (notification.type === "DEMAND_REQUEST") {
          const reqId = getDemandRequestId(notification.link);
          const ofId = getDemandOficioId(notification.link);
          if (reqId && ofId) {
            return (
              <div key={notification.id}>
                <DemandNotificationCard
                  notificationId={notification.id}
                  demandRequestId={reqId}
                  oficioId={ofId}
                  description={notification.message}
                  scope="localidad"
                  locationLabel=""
                  onResponded={() => onMarkAsRead([notification.id])}
                />
              </div>
            );
          }
        }

        if (notification.type === "DEMAND_ACCEPTED") {
          const reqId = getDemandRequestId(notification.link);
          return (
            <Card
              key={notification.id}
              className={`p-4 transition-all hover:shadow-md cursor-pointer ${
                !notification.read
                  ? "bg-green-50/60 border-green-200 dark:bg-green-950/30 dark:border-green-500"
                  : ""
              }`}
              onClick={() => {
                if (!notification.read) onMarkAsRead([notification.id]);
                if (reqId) onOpenDemandResponses(reqId);
              }}
            >
              <div className="flex items-start gap-4">
                <div className="text-2xl flex-shrink-0 mt-1">🎉</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className={`font-semibold ${!notification.read ? "text-green-800 dark:text-green-400" : ""}`}>
                      {notification.title}
                    </h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatNotificationDate(notification.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{notification.message}</p>
                  <p className="text-xs text-primary mt-2 font-medium">Toca para ver quién respondió →</p>
                </div>
              </div>
            </Card>
          );
        }

        return (
          <Card
            key={notification.id}
            className={`p-4 transition-all hover:shadow-md ${
              !notification.read
                ? "bg-blue-50/50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-500"
                : ""
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="text-2xl flex-shrink-0 mt-1">
                {getNotificationIcon(notification.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className={`font-semibold ${!notification.read ? "text-blue-900 dark:text-blue-400" : ""}`}>
                    {notification.title}
                  </h3>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatNotificationDate(notification.createdAt)}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground mb-3">
                  {notification.message}
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs flex-shrink-0"
                    onClick={() => onOpenDetail(notification)}
                  >
                    Ver detalles
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs flex-shrink-0"
                    onClick={() => onMarkAsRead([notification.id], !notification.read)}
                  >
                    {notification.read ? (
                      <><Mail className="h-3 w-3 sm:mr-1" /> <span className="hidden sm:inline">Marcar sin leer</span></>
                    ) : (
                      <><MailOpen className="h-3 w-3 sm:mr-1" /> <span className="hidden sm:inline">Marcar como leída</span></>
                    )}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs flex-shrink-0"
                    onClick={() => onDelete(notification.id)}
                  >
                    <Trash2 className="h-3 w-3 sm:mr-1" />
                    <span className="hidden sm:inline">Eliminar</span>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
