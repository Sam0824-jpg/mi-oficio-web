"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import type { OficioProfile, UserProfile } from "@/components/public-profile/types";
import { isOpenNow } from "@/lib/schedule";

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
      setIsOpen(isOpenNow(oficio.schedule));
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
          const data = await res.json().catch(() => ({}));
          setError(typeof data.error === "string" ? data.error : "Usuario no encontrado.");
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
