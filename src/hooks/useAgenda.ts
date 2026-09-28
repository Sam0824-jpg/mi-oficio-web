"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { AgendaViewMode, ScheduledService } from "@/components/agenda/types";
import { parseLocalDateParam, sameMexicoDay, sameMexicoMonth } from "@/lib/mexico-date";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { toast } from "@/lib/toast";

export function useAgenda() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oficioId = searchParams.get("oficioId");
  const dateParam = searchParams.get("date");
  const { data: session, status } = useSession();

  const [services, setServices] = useState<ScheduledService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => parseLocalDateParam(dateParam));
  const [viewMode, setViewMode] = useState<AgendaViewMode>("DAY");

  useEffect(() => {
    setSelectedDate(parseLocalDateParam(dateParam));
  }, [dateParam]);

  const [notificationServiceId, setNotificationServiceId] = useState<number | null>(null);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [updating, setUpdating] = useState<number | null>(null);
  const updateBusyRef = useRef(false);

  const handleUpdateNotifications = async (preferences: string) => {
    if (!notificationServiceId) return;
    if (updating !== null || updateBusyRef.current) return;
    updateBusyRef.current = true;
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

      if (res.status === 401) {
        router.push(loginWithCallback());
        return;
      }
      if (res.ok) {
        setIsNotificationOpen(false);
        setNotificationServiceId(null);
        toast("Preferencias de aviso guardadas.");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron guardar las preferencias.");
      }
    } catch (error) {
      console.error("Error updating notifications:", error);
      toast.error("No se pudieron guardar las preferencias.");
    } finally {
      updateBusyRef.current = false;
      setUpdating(null);
    }
  };

  const handleComplete = async (serviceId: number) => {
    if (updating !== null || updateBusyRef.current) return;
    updateBusyRef.current = true;
    setUpdating(serviceId);
    try {
      const res = await fetch(`/api/requests/${serviceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      if (res.status === 401) {
        router.push(loginWithCallback());
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudo marcar el servicio.");
        return;
      }
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
      toast("Servicio marcado como realizado.");
    } catch (error) {
      console.error("Error completing service:", error);
      toast.error("No se pudo marcar el servicio.");
    } finally {
      updateBusyRef.current = false;
      setUpdating(null);
    }
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userRole = (session?.user as any)?.role;

    if (status === "authenticated" && userRole) {
      const fetchAgenda = async () => {
        try {
          setLoading(true);
          setError(false);

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let combinedServices: any[] = [];

          if (!oficioId) {
            const queryParamsUser = new URLSearchParams({ role: "user", status: "SCHEDULED" });
            const resUser = await fetch(`/api/requests?${queryParamsUser.toString()}`);
            if (resUser.status === 401) {
              router.push(loginWithCallback());
              return;
            }
            if (!resUser.ok) {
              const data = await resUser.json().catch(() => ({}));
              throw new Error(typeof data.error === "string" ? data.error : "No se pudo cargar la agenda.");
            }
            const dataUser = await resUser.json();
            combinedServices = [...combinedServices, ...dataUser];
          }

          if (userRole === "OWNER") {
            const queryParamsOwner = new URLSearchParams({ role: "owner", status: "SCHEDULED" });
            if (oficioId) queryParamsOwner.append("oficioId", oficioId);

            const resOwner = await fetch(`/api/requests?${queryParamsOwner.toString()}`);
            if (resOwner.status === 401) {
              router.push(loginWithCallback());
              return;
            }
            if (!resOwner.ok) {
              const data = await resOwner.json().catch(() => ({}));
              throw new Error(typeof data.error === "string" ? data.error : "No se pudo cargar la agenda.");
            }
            const dataOwner = await resOwner.json();
            const existingIds = new Set(combinedServices.map((s) => s.id));
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const uniqueOwnerData = dataOwner.filter((s: any) => !existingIds.has(s.id));
            combinedServices = [...combinedServices, ...uniqueOwnerData];
          }

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setServices(combinedServices.filter((s: any) => s.scheduledDate && s.status === "SCHEDULED"));
        } catch (error) {
          console.error("Error loading agenda:", error);
          setServices([]);
          setError(true);
          toast.error(error instanceof Error && error.message ? error.message : "No se pudo cargar la agenda.");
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
        return sameMexicoMonth(s.scheduledDate, selectedDate);
      }
      return sameMexicoDay(s.scheduledDate, selectedDate);
    })
    .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const myUserId = parseInt((session?.user as any)?.id || "0");

  return {
    loading,
    error,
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
    handleComplete,
  };
}
