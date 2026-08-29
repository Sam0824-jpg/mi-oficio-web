"use client";

import { Bell } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DemandResponsesModal } from "@/components/DemandResponsesModal";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationList } from "@/components/notifications/NotificationList";
import { NotificationDetailDialog } from "@/components/notifications/NotificationDetailDialog";
import { NotificationToolbar } from "@/components/notifications/NotificationToolbar";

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
        <NotificationToolbar
          unreadCount={unreadCount}
          filter={filter}
          onFilterChange={setFilter}
          onMarkAllAsRead={markAllAsRead}
        />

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
