"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

export type PublicarOficio = {
  id: number;
  name?: string;
  titulo: string;
  logo?: string | null;
  categories?: { slug: string }[];
};

export function usePublicar() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oficios, setOficios] = useState<PublicarOficio[]>([]);
  const [formData, setFormData] = useState({
    content: "",
    imageUrl: "",
    images: [] as string[],
    oficioId: "",
  });
  const [userPlan, setUserPlan] = useState<string>("");
  const submitBusyRef = useRef(false);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const role = (session?.user as any)?.role;

    if (role !== "OWNER") {
      router.push("/");
    }

    if (status === "authenticated") {
      fetch("/api/users/me")
        .then(async (res) => {
          if (res.status === 401) {
            router.push(loginWithCallback());
            return null;
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus perfiles.");
          }
          return res.json();
        })
        .then((data) => {
          if (!data) return;
          if (data.user?.subscriptions) {
            const activePlan = getUserActivePlan(data.user);
            setUserPlan(activePlan);
            const features = getSubscriptionFeatures(activePlan);

            if (!features.canCreatePosts) {
              toast.error("Tu plan no permite crear publicaciones. Actualiza tu suscripción para acceder a esta función.");
              router.push("/profile");
              return;
            }
          }

          if (data.oficios && data.oficios.length > 0) {
            setOficios(data.oficios);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const validProfile = data.oficios.find((o: any) => !o.categories.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug)));

            if (validProfile) {
              setFormData((prev) => ({ ...prev, oficioId: validProfile.id.toString() }));
            } else {
              setFormData((prev) => ({ ...prev, oficioId: data.oficios[0].id.toString() }));
            }
          }
        })
        .catch((err) => {
          console.error("Error fetching profiles:", err);
          const message = err instanceof Error && err.message ? err.message : "No se pudieron cargar tus perfiles.";
          setError(message);
          toast.error(message);
        });
    }
  }, [status, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isImageUploading || submitBusyRef.current) return;
    submitBusyRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          oficioId: formData.oficioId ? parseInt(formData.oficioId) : undefined,
        }),
      });

      if (res.status === 401) {
        router.push(loginWithCallback());
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        throw new Error(typeof data.error === "string" ? data.error : "Error al publicar");
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error desconocido";
      setError(message);
      toast.error(message);
    } finally {
      submitBusyRef.current = false;
      setIsLoading(false);
    }
  };

  const isPostBlocked = () => {
    if (userPlan === "PROFESSIONAL_PREMIUM" || userPlan === "PROFESSIONAL_BASIC") return false;
    return !!oficios.find((o) => o.id.toString() === formData.oficioId)?.categories?.some((c) => ["mi-mercadito", "mercado"].includes(c.slug));
  };

  return {
    formData,
    setFormData,
    oficios,
    error,
    isLoading,
    isImageUploading,
    setIsImageUploading,
    isPostBlocked: isPostBlocked(),
    handleSubmit,
  };
}
