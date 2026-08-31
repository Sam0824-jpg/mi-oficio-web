"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import type { NotificationFilter, NotificationItem } from "@/components/notifications/types";

export function useNotifications() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const filterParam = searchParams.get("filter") as NotificationFilter | null;
  const [filter, setFilterState] = useState<NotificationFilter>(filterParam === "unread" ? "unread" : "all");
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [demandResponsesId, setDemandResponsesId] = useState<number | null>(null);
  const [showDemandResponsesModal, setShowDemandResponsesModal] = useState(false);

  const setFilter = (f: NotificationFilter) => {
    setFilterState(f);
    const params = new URLSearchParams(searchParams.toString());
    if (f === "unread") {
      params.set("filter", "unread");
    } else {
      params.delete("filter");
    }
    router.replace(`/notifications?${params.toString()}`, { scroll: false });
  };

  const fetchNotifications = async (opts?: { silent?: boolean }) => {
    try {
      if (!opts?.silent) setLoading(true);
      const params = new URLSearchParams({
        unreadOnly: filter === "unread" ? "true" : "false",
        limit: "50",
      });

      const res = await fetch(`/api/notifications?${params}`);
      const data = await res.json();

      if (res.ok) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!session) return;

    fetchNotifications();

    let interval: ReturnType<typeof setInterval> | undefined;
    const stopPolling = () => {
      if (interval) {
        clearInterval(interval);
        interval = undefined;
      }
    };
    const startPolling = () => {
      stopPolling();
      void fetchNotifications({ silent: true });
      interval = setInterval(() => {
        fetchNotifications({ silent: true });
      }, 30000);
    };
    const onVisibility = () => {
      if (document.hidden) stopPolling();
      else startPolling();
    };

    if (!document.hidden) {
      interval = setInterval(() => {
        fetchNotifications({ silent: true });
      }, 30000);
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session, filter]);

  const markAsRead = async (notificationIds: number[], read: boolean = true) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds, read }),
      });

      if (res.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error marking notification:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllAsRead: true }),
      });

      if (res.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const deleteNotification = async (id: number) => {
    try {
      const res = await fetch(`/api/notifications?ids=${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  const openNotificationDetail = (notification: NotificationItem) => {
    setSelectedNotification(notification);
    setShowDetailModal(true);
    if (!notification.read) {
      markAsRead([notification.id]);
    }
  };

  return {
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
  };
}
