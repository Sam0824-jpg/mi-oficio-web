"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { isSameDay, isSameMonth } from "date-fns";
import type { AgendaViewMode, ScheduledService } from "@/components/agenda/types";

function parseLocalDateParam(value: string | null): Date {
  if (!value) return new Date();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
}

export function useAgenda() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oficioId = searchParams.get("oficioId");
  const dateParam = searchParams.get("date");
  const { data: session, status } = useSession();

  const [services, setServices] = useState<ScheduledService[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => parseLocalDateParam(dateParam));
  const [viewMode, setViewMode] = useState<AgendaViewMode>("DAY");

  const [notificationServiceId, setNotificationServiceId] = useState<number | null>(null);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [updating, setUpdating] = useState<number | null>(null);

  const handleUpdateNotifications = async (preferences: string) => {
    if (!notificationServiceId) return;
    setUpdating(notificationServiceId);
    try {
      const service = services.find((s) => s.id === notificationServiceId);
      if (!service) return;

      const res = await fetch(`/api/requests/${notificationServiceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "SCHEDULED",
          scheduledDate: service.scheduledDate,
          notificationPreferences: preferences,
        }),
      });

      if (res.ok) {
        setIsNotificationOpen(false);
        setNotificationServiceId(null);
      }
    } catch (error) {
      console.error("Error updating notifications:", error);
    } finally {
      setUpdating(null);
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(
        `/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`
      );
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userRole = (session?.user as any)?.role;

    if (status === "authenticated" && userRole) {
      const fetchAgenda = async () => {
        try {
          setLoading(true);

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let combinedServices: any[] = [];

          if (!oficioId) {
            const queryParamsUser = new URLSearchParams({ role: "user", status: "SCHEDULED" });
            const resUser = await fetch(`/api/requests?${queryParamsUser.toString()}`);
            if (resUser.ok) {
              const dataUser = await resUser.json();
              combinedServices = [...combinedServices, ...dataUser];
            }
          }

          if (userRole === "OWNER") {
            const queryParamsOwner = new URLSearchParams({ role: "owner", status: "SCHEDULED" });
            if (oficioId) queryParamsOwner.append("oficioId", oficioId);

            const resOwner = await fetch(`/api/requests?${queryParamsOwner.toString()}`);
            if (resOwner.ok) {
              const dataOwner = await resOwner.json();
              const existingIds = new Set(combinedServices.map((s) => s.id));
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const uniqueOwnerData = dataOwner.filter((s: any) => !existingIds.has(s.id));
              combinedServices = [...combinedServices, ...uniqueOwnerData];
            }
          }

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setServices(combinedServices.filter((s: any) => s.scheduledDate && s.status === "SCHEDULED"));
        } catch (error) {
          console.error("Error loading agenda:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchAgenda();
    }
  }, [status, router, session, oficioId]);

  const displayedServices = services
    .filter((s) => {
      if (viewMode === "MONTH") {
        return isSameMonth(new Date(s.scheduledDate), selectedDate);
      }
      return isSameDay(new Date(s.scheduledDate), selectedDate);
    })
    .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const myUserId = parseInt((session?.user as any)?.id || "0");

  return {
    loading,
    services,
    selectedDate,
    setSelectedDate,
    viewMode,
    setViewMode,
    displayedServices,
    myUserId,
    notificationServiceId,
    isNotificationOpen,
    setIsNotificationOpen,
    updating,
    handleUpdateNotifications,
  };
}
