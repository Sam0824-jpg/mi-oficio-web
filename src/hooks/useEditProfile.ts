"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toMenuItems, type MenuItem } from "@/components/menu/types";
import type { ProfileCategory as Category } from "@/components/profile/category-types";
import { getUserActivePlan } from "@/lib/permissions";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

const DEFAULT_SCHEDULE = {
  mon: { open: "09:00", close: "18:00", active: true },
  tue: { open: "09:00", close: "18:00", active: true },
  wed: { open: "09:00", close: "18:00", active: true },
  thu: { open: "09:00", close: "18:00", active: true },
  fri: { open: "09:00", close: "18:00", active: true },
  sat: { open: "10:00", close: "14:00", active: true },
  sun: { open: "00:00", close: "00:00", active: false },
};

function parseSchedule(raw: unknown): typeof DEFAULT_SCHEDULE {
  if (!raw) return DEFAULT_SCHEDULE;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (parsed && typeof parsed === "object" && "mon" in parsed) {
      return parsed as typeof DEFAULT_SCHEDULE;
    }
  } catch {
    // Horario corrupto: usar el default en lugar de romper el form.
  }
  return DEFAULT_SCHEDULE;
}

export type EditOficioData = {
  categorySlugs: string[];
  titulo: string;
  direccionText: string;
  googleMapsUrl: string;
  facebook: string;
  instagram: string;
  whatsapp: string;
  telefono: string;
  descripcion: string;
  logo: string;
  lat: string;
  lng: string;
  localidad: string;
  estado: string;
  schedule: typeof DEFAULT_SCHEDULE;
  servicioDomicilio: boolean;
  paymentMethods: string[];
  factura: boolean;
  aceptaVales: boolean;
  catalog: MenuItem[];
  showOwnerName: boolean;
  showContact: boolean;
  showLocation: boolean;
  showSchedule: boolean;
  showSocial: boolean;
  showGallery: boolean;
  showCatalog: boolean;
  reviewsVisible: boolean;
  fotos: { id: number; url: string; category?: string }[];
};

const EMPTY_OFICIO: EditOficioData = {
  categorySlugs: [],
  titulo: "",
  direccionText: "",
  googleMapsUrl: "",
  facebook: "",
  instagram: "",
  whatsapp: "",
  telefono: "",
  descripcion: "",
  logo: "",
  lat: "",
  lng: "",
  localidad: "",
  estado: "",
  schedule: DEFAULT_SCHEDULE,
  servicioDomicilio: false,
  paymentMethods: [],
  factura: false,
  aceptaVales: false,
  catalog: [],
  showOwnerName: true,
  showContact: true,
  showLocation: true,
  showSchedule: true,
  showSocial: true,
  showGallery: true,
  showCatalog: true,
  reviewsVisible: true,
  fotos: [],
};

export function useEditProfile(id: string | undefined) {
  const router = useRouter();
  const { status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [availableGroups, setAvailableGroups] = useState<string[]>([]);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [oficioData, setOficioData] = useState<EditOficioData>(EMPTY_OFICIO);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    if (!id) return;

    const fetchData = async () => {
      try {
        const catRes = await fetch("/api/categories");
        if (!catRes.ok) {
          const data = await catRes.json().catch(() => ({}));
          setError(typeof data.error === "string" ? data.error : "No se pudieron cargar las categorías.");
          return;
        }
        const catData = await catRes.json();
        if (Array.isArray(catData)) {
          const availableCategories = catData.filter((c: Category) => c.slug !== "mi-mercadito");
          setCategories(availableCategories);

          const groups = Array.from(new Set(availableCategories.map((c) => c.group).filter(Boolean))) as string[];
          groups.sort((a, b) => a.localeCompare(b));
          setAvailableGroups(groups);
        }

        const userRes = await fetch("/api/users/me");
        if (userRes.status === 401) {
          router.push(loginWithCallback());
          return;
        }
        if (!userRes.ok) {
          const data = await userRes.json().catch(() => ({}));
          setError(typeof data.error === "string" ? data.error : "No se pudo cargar tu perfil.");
          return;
        }
        const userData = await userRes.json();
        if (userData.user) {
          setUserPlan(getUserActivePlan(userData.user));
        }

        const oficioRes = await fetch(`/api/oficios/${id}`);
        if (oficioRes.status === 401) {
          router.push(loginWithCallback());
          return;
        }
        if (oficioRes.ok) {
          const data = await oficioRes.json();
          setError("");
          setOficioData({
            categorySlugs: data.categories?.map((c: { slug: string }) => c.slug) || [],
            titulo: data.titulo || "",
            direccionText: data.direccionText || "",
            googleMapsUrl: data.googleMapsUrl || "",
            facebook: data.facebook || "",
            instagram: data.instagram || "",
            whatsapp: data.whatsapp || "",
            telefono: data.telefono || "",
            descripcion: data.descripcion || "",
            logo: data.logo || "",
            lat: data.latitud?.toString() || "",
            lng: data.longitud?.toString() || "",
            localidad: data.localidad || "",
            estado: data.estado || "",
            schedule: parseSchedule(data.schedule),
            servicioDomicilio: data.servicioDomicilio || false,
            paymentMethods: data.paymentMethods || [],
            factura: data.factura || false,
            aceptaVales: data.aceptaVales || false,
            catalog: toMenuItems(data.catalog),
            showOwnerName: data.showOwnerName ?? true,
            showContact: data.showContact ?? true,
            showLocation: data.showLocation ?? true,
            showSchedule: data.showSchedule ?? true,
            showSocial: data.showSocial ?? true,
            showGallery: data.showGallery ?? true,
            showCatalog: data.showCatalog ?? true,
            reviewsVisible: data.reviewsVisible ?? true,
            fotos: data.fotos || [],
          });
        } else {
          const data = await oficioRes.json().catch(() => ({}));
          if (oficioRes.status === 404) {
            toast.error(typeof data.error === "string" ? data.error : "Perfil no encontrado o no tienes permiso");
            router.push("/profile");
          } else {
            const message = typeof data.error === "string" ? data.error : "Error al cargar perfil";
            setError(message);
            toast.error(message);
          }
        }
      } catch (error) {
        console.error(error);
        setError("No se pudo cargar el perfil.");
        toast.error("Error al cargar los datos");
      } finally {
        setIsLoading(false);
      }
    };

    if (status === "authenticated") {
      fetchData();
    }
  }, [status, router, id]);

  return {
    status,
    isLoading,
    error,
    userPlan,
    categories,
    setCategories,
    availableGroups,
    oficioData,
    setOficioData,
  };
}
