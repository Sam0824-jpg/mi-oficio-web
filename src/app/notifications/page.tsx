"use client";

import { Bell, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DemandResponsesModal } from "@/components/DemandResponsesModal";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationList } from "@/components/notifications/NotificationList";
import { NotificationDetailDialog } from "@/components/notifications/NotificationDetailDialog";

export default function NotificationsPage() {
  const {
    session,
    notifications,
    unreadCount,
    loading,
    filter,
    setFilter,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    openNotificationDetail,
    selectedNotification,
    showDetailModal,
    setShowDetailModal,
    demandResponsesId,
    setDemandResponsesId,
    showDemandResponsesModal,
    setShowDemandResponsesModal,
  } = useNotifications();

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Inicia sesión para ver tus notificaciones</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-3xl mx-auto">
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
              onClick={() => setFilter("all")}
            >
              Todas
            </Button>
            <Button
              variant={filter === "unread" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("unread")}
            >
              Sin leer ({unreadCount})
            </Button>
          </div>

          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-xs"
            >
              <Check className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Marcar todas como leídas</span>
              <span className="sm:hidden">Todas leídas</span>
            </Button>
          )}
        </div>

        <NotificationList
          loading={loading}
          notifications={notifications}
          filter={filter}
          onOpenDetail={openNotificationDetail}
          onMarkAsRead={markAsRead}
          onDelete={deleteNotification}
          onOpenDemandResponses={(requestId) => {
            setDemandResponsesId(requestId);
            setShowDemandResponsesModal(true);
          }}
        />
      </div>

      <NotificationDetailDialog
        notification={selectedNotification}
        open={showDetailModal}
        onOpenChange={setShowDetailModal}
      />

      <DemandResponsesModal
        open={showDemandResponsesModal}
        onClose={() => setShowDemandResponsesModal(false)}
        demandRequestId={demandResponsesId}
      />
    </div>
  );
}
