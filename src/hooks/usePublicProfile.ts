"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import type { OficioProfile, UserProfile } from "@/components/public-profile/types";

function computeIsOpen(scheduleJson: string | null): boolean {
  if (!scheduleJson) return false;
  try {
    const schedule = JSON.parse(scheduleJson);
    const now = new Date();
    const mxTime = new Date(now.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
    const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const currentDay = dayMap[mxTime.getDay()];
    const todaySchedule = schedule[currentDay];

    if (todaySchedule && todaySchedule.active && todaySchedule.open && todaySchedule.close) {
      const [openHour, openMin] = todaySchedule.open.split(":").map(Number);
      const [closeHour, closeMin] = todaySchedule.close.split(":").map(Number);

      const currentHour = mxTime.getHours();
      const currentMin = mxTime.getMinutes();

      const timeInMinutes = currentHour * 60 + currentMin;
      const openInMinutes = openHour * 60 + openMin;
      const closeInMinutes = closeHour * 60 + closeMin;

      return timeInMinutes >= openInMinutes && timeInMinutes < closeInMinutes;
    }
    return false;
  } catch {
    return false;
  }
}

export function usePublicProfile() {
  const params = useParams();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [oficio, setOficio] = useState<OficioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [canReceiveReviews, setCanReceiveReviews] = useState(false);
  const [enableServiceRequest, setEnableServiceRequest] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (oficio?.schedule) {
      setIsOpen(computeIsOpen(oficio.schedule));
    }
  }, [oficio]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const oficioId = searchParams.get("oficioId");
        const url = oficioId
          ? `/api/users/${params.id}?oficioId=${oficioId}`
          : `/api/users/${params.id}`;

        const res = await fetch(url);

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setOficio(data.oficio);
          setCanReceiveReviews(data.canReceiveReviews || false);
          setEnableServiceRequest(data.enableServiceRequest || false);
        } else {
          setError("Usuario no encontrado.");
        }
      } catch (err) {
        console.error(err);
        setError("Error de conexión.");
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchProfile();
    }
  }, [params.id, searchParams]);

  return {
    searchParams,
    user,
    oficio,
    loading,
    error,
    canReceiveReviews,
    enableServiceRequest,
    isOpen,
  };
}
