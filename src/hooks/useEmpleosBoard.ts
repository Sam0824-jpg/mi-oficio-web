"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import type { Vacante } from "@/components/empleos/types";
import { readPagedItems } from "@/lib/paged-list";

export function useEmpleosBoard() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const vacanteIdParam = searchParams.get("vacanteId");
  const [searchTerm, setSearchTerm] = useState("");
  const [empleos, setEmpleos] = useState<Vacante[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const savingVacanteRef = useRef<number | null>(null);
  const deleteBusyRef = useRef(false);
  const [jobToDelete, setJobToDelete] = useState<number | null>(null);
  const [canPostJobs, setCanPostJobs] = useState(false);
  const [maxJobsPerWeek, setMaxJobsPerWeek] = useState(0);
  const [jobsCreatedCount, setJobsCreatedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [myJobs, setMyJobs] = useState<Vacante[]>([]);
  const [myJobsError, setMyJobsError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/vacantes?limit=20")
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar los empleos.");
        }
        return res.json();
      })
      .then((data) => {
        const page = readPagedItems<Vacante>(data);
        setError(null);
        setEmpleos(page.items);
        setNextCursor(page.nextCursor);
        setHasMore(page.hasMore);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading vacantes:", err);
        setError(err instanceof Error && err.message ? err.message : "No se pudieron cargar los empleos.");
        setLoading(false);
      });

    if (session?.user) {
      fetch("/api/users/me")
        .then(async (res) => {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            return null;
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus datos de empleos.");
          }
          return res.json();
        })
        .then((data) => {
          if (!data) return;
          if (data.user?.subscriptions) {
            const activePlan = getUserActivePlan(data.user);
            const features = getSubscriptionFeatures(activePlan);
            setCanPostJobs(features.canPostJobs);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setMaxJobsPerWeek((features as any).maxJobsPerWeek || 0);
            if (data.usage?.jobsLastWeek !== undefined) {
              setJobsCreatedCount(data.usage.jobsLastWeek);
            }
          }
          const oficioIds = Array.isArray(data.oficios)
            ? data.oficios.map((o: { id: number }) => o.id).filter(Boolean)
            : [];
          if (oficioIds.length > 0) {
            Promise.all(
              oficioIds.map((id: number) =>
                fetch(`/api/vacantes?oficioId=${id}&role=owner&limit=50`).then(async (r) => {
                  if (r.status === 401) {
                    window.location.href = loginWithCallback();
                    throw new Error("unauthorized");
                  }
                  if (!r.ok) {
                    const data = await r.json().catch(() => ({}));
                    throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus empleos.");
                  }
                  return r.json();
                })
              )
            )
              .then((pages) => {
                const jobs = pages.flatMap((p) => readPagedItems<Vacante>(p).items);
                const seen = new Set<number>();
                setMyJobsError(false);
                setMyJobs(jobs.filter((j) => (seen.has(j.id) ? false : (seen.add(j.id), true))));
              })
              .catch((err) => {
                if (err instanceof Error && err.message === "unauthorized") return;
                console.error(err);
                setMyJobs([]);
                setMyJobsError(true);
                toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar tus empleos.");
              });
          }
        })
        .catch((err) => {
          console.error(err);
          toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar tus datos de empleos.");
        });
    }
  }, [session]);

  const loadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/vacantes?limit=20&cursor=${encodeURIComponent(nextCursor)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar más empleos.");
        return;
      }
      const data = await res.json();
      const page = readPagedItems<Vacante>(data);
      setEmpleos((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...page.items.filter((v) => !seen.has(v.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      console.error("Error loading more vacantes:", err);
      toast.error("No se pudieron cargar más empleos.");
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (vacanteIdParam && empleos.length > 0) {
      setTimeout(() => {
        const element = document.getElementById(`vacante-${vacanteIdParam}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.classList.add("ring-2", "ring-primary");
          setTimeout(() => element.classList.remove("ring-2", "ring-primary"), 3000);
        }
      }, 500);
    }
  }, [vacanteIdParam, empleos]);

  const handleDelete = async (id: number) => {
    if (deletingId !== null || deleteBusyRef.current) return;
    deleteBusyRef.current = true;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "DELETE",
      });

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        setEmpleos((prev) => prev.filter((v) => v.id !== id));
        setMyJobs((prev) => prev.filter((v) => v.id !== id));
        setJobToDelete(null);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "Error al eliminar el empleo.");
      }
    } catch (error) {
      console.error("Error deleting vacante:", error);
      toast.error("Error de conexión.");
    } finally {
      deleteBusyRef.current = false;
      setDeletingId(null);
    }
  };

  const handleToggleSave = async (e: React.MouseEvent, vacanteId: number) => {
    e.preventDefault();

    if (!session?.user) {
      window.location.href = loginWithCallback();
      return;
    }
    if (savingVacanteRef.current !== null) return;
    savingVacanteRef.current = vacanteId;

    let previousSaved: Vacante["savedBy"] | undefined;
    setEmpleos((prev) =>
      prev.map((emp) => {
        if (emp.id !== vacanteId) return emp;
        previousSaved = emp.savedBy;
        const isSaved = emp.savedBy && emp.savedBy.length > 0;
        return {
          ...emp,
          savedBy: isSaved ? [] : [{ id: 0 }],
        };
      })
    );

    try {
      const res = await fetch("/api/vacantes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vacanteId }),
      });
      if (res.status === 401) {
        setEmpleos((prev) =>
          prev.map((emp) => (emp.id === vacanteId ? { ...emp, savedBy: previousSaved } : emp))
        );
        window.location.href = loginWithCallback();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.error === "string" ? data.error : "No se pudo guardar el empleo.");
      }
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "No se pudo guardar el empleo.");
      setEmpleos((prev) =>
        prev.map((emp) => (emp.id === vacanteId ? { ...emp, savedBy: previousSaved } : emp))
      );
    } finally {
      savingVacanteRef.current = null;
    }
  };

  const handleApplied = (vacanteId: number) => {
    setEmpleos((prev) =>
      prev.map((emp) =>
        emp.id === vacanteId ? { ...emp, applications: [{ status: "PENDING" }] } : emp
      )
    );
  };

  const filteredEmpleos = empleos.filter(
    (empleo) =>
      empleo.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      empleo.oficio.titulo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const myUserId = session?.user?.id ? parseInt(session.user.id as string) : null;
  const myApplicationsCount = myJobs.reduce((acc, job) => acc + (job._count?.applications || 0), 0);

  return {
    session,
    searchTerm,
    setSearchTerm,
    loading,
    error,
    loadingMore,
    hasMore,
    loadMore,
    deletingId,
    jobToDelete,
    setJobToDelete,
    canPostJobs,
    maxJobsPerWeek,
    jobsCreatedCount,
    filteredEmpleos,
    myUserId,
    myJobs,
    myJobsError,
    myApplicationsCount,
    handleDelete,
    handleToggleSave,
    handleApplied,
  };
}
