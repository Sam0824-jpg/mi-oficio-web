"use client";

import { DemandResponsesModal } from "@/components/DemandResponsesModal";
import { useNotifications } from "@/hooks/useNotifications";
import { NotificationList } from "@/components/notifications/NotificationList";
import { NotificationDetailDialog } from "@/components/notifications/NotificationDetailDialog";
import { NotificationLoginEmpty } from "@/components/notifications/NotificationLoginEmpty";
import { NotificationToolbar } from "@/components/notifications/NotificationToolbar";

export default function NotificationsPage() {
  const {
    session,
    notifications,
    unreadCount,
    loading,
    error,
    refetch,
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
    return <NotificationLoginEmpty />;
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
          error={error}
          onRetry={refetch}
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
