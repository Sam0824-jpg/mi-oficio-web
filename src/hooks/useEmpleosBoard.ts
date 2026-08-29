"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import type { Vacante } from "@/components/empleos/types";

export function useEmpleosBoard() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const vacanteIdParam = searchParams.get("vacanteId");
  const [searchTerm, setSearchTerm] = useState("");
  const [empleos, setEmpleos] = useState<Vacante[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [jobToDelete, setJobToDelete] = useState<number | null>(null);
  const [canPostJobs, setCanPostJobs] = useState(false);
  const [maxJobsPerWeek, setMaxJobsPerWeek] = useState(0);
  const [jobsCreatedCount, setJobsCreatedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/vacantes")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setEmpleos(data);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error loading vacantes:", err);
        setLoading(false);
      });

    if (session?.user) {
      fetch("/api/users/me")
        .then((res) => res.json())
        .then((data) => {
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
        })
        .catch((err) => console.error(err));
    }
  }, [session]);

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
    setDeletingId(id);
    try {
      const res = await fetch(`/api/vacantes/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setEmpleos((prev) => prev.filter((v) => v.id !== id));
        setJobToDelete(null);
      } else {
        toast.error("Error al eliminar el empleo.");
      }
    } catch (error) {
      console.error("Error deleting vacante:", error);
      toast.error("Error de conexión.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleSave = async (e: React.MouseEvent, vacanteId: number) => {
    e.preventDefault();

    setEmpleos((prev) =>
      prev.map((emp) => {
        if (emp.id === vacanteId) {
          const isSaved = emp.savedBy && emp.savedBy.length > 0;
          return {
            ...emp,
            savedBy: isSaved ? [] : [{ id: 0 }],
          };
        }
        return emp;
      })
    );

    try {
      const res = await fetch("/api/vacantes/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vacanteId }),
      });
      if (!res.ok) throw new Error("Failed to save");
    } catch (err) {
      console.error(err);
    }
  };

  const filteredEmpleos = empleos.filter(
    (empleo) =>
      empleo.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      empleo.oficio.titulo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const myUserId = session?.user?.id ? parseInt(session.user.id as string) : null;
  const myJobs = empleos.filter((e) => e.oficio.ownerId === myUserId);
  const myApplicationsCount = myJobs.reduce((acc, job) => acc + (job._count?.applications || 0), 0);

  return {
    session,
    searchTerm,
    setSearchTerm,
    loading,
    deletingId,
    jobToDelete,
    setJobToDelete,
    canPostJobs,
    maxJobsPerWeek,
    jobsCreatedCount,
    filteredEmpleos,
    myUserId,
    myJobs,
    myApplicationsCount,
    handleDelete,
    handleToggleSave,
  };
}
