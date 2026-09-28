"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import type { NotificationFilter, NotificationItem } from "@/components/notifications/types";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useNotifications() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const filterParam = searchParams.get("filter") as NotificationFilter | null;
  const [filter, setFilterState] = useState<NotificationFilter>(filterParam === "unread" ? "unread" : "all");
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [demandResponsesId, setDemandResponsesId] = useState<number | null>(null);
  const [showDemandResponsesModal, setShowDemandResponsesModal] = useState(false);
  const pollFailToastRef = useRef(false);
  const mutateBusyRef = useRef(false);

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

  const goLogin = () => {
    window.location.href = loginWithCallback("/notifications");
  };

  const fetchNotifications = async (opts?: { silent?: boolean }) => {
    try {
      if (!opts?.silent) setLoading(true);
      const params = new URLSearchParams({
        unreadOnly: filter === "unread" ? "true" : "false",
        limit: "50",
      });

      const res = await fetch(`/api/notifications?${params}`);
      if (res.status === 401) {
        goLogin();
        return;
      }
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        pollFailToastRef.current = false;
        setError(false);
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      } else {
        if (!opts?.silent) {
          setError(true);
          toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar las notificaciones.");
        } else if (!pollFailToastRef.current) {
          pollFailToastRef.current = true;
          toast.error("No se pudieron actualizar las notificaciones.");
        }
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
      if (!opts?.silent) {
        setError(true);
        toast.error("No se pudieron cargar las notificaciones.");
      } else if (!pollFailToastRef.current) {
        pollFailToastRef.current = true;
        toast.error("No se pudieron actualizar las notificaciones.");
      }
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
    if (mutateBusyRef.current) return;
    mutateBusyRef.current = true;
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds, read }),
      });

      if (res.status === 401) {
        goLogin();
        return;
      }
      if (res.ok) {
        fetchNotifications();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudo actualizar la notificación.");
      }
    } catch (error) {
      console.error("Error marking notification:", error);
      toast.error("No se pudo actualizar la notificación.");
    } finally {
      mutateBusyRef.current = false;
    }
  };

  const markAllAsRead = async () => {
    if (mutateBusyRef.current) return;
    mutateBusyRef.current = true;
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllAsRead: true }),
      });

      if (res.status === 401) {
        goLogin();
        return;
      }
      if (res.ok) {
        fetchNotifications();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron marcar como leídas.");
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
      toast.error("No se pudieron marcar como leídas.");
    } finally {
      mutateBusyRef.current = false;
    }
  };

  const deleteNotification = async (id: number) => {
    if (mutateBusyRef.current) return;
    mutateBusyRef.current = true;
    try {
      const res = await fetch(`/api/notifications?ids=${id}`, {
        method: "DELETE",
      });

      if (res.status === 401) {
        goLogin();
        return;
      }
      if (res.ok) {
        fetchNotifications();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudo eliminar la notificación.");
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
      toast.error("No se pudo eliminar la notificación.");
    } finally {
      mutateBusyRef.current = false;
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
    error,
    refetch: () => fetchNotifications(),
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
