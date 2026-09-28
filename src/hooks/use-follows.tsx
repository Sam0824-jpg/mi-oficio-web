"use client";

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface FollowPrefs {
  notifyJobs: boolean;
  notifyPosts: boolean;
}

interface FollowContextType {
  followedIds: number[];
  followPrefs: Record<number, FollowPrefs>;
  toggleFollow: (oficioId: number) => Promise<boolean>;
  updateFollowPrefs: (oficioId: number, prefs: Partial<FollowPrefs>) => Promise<void>;
  isFollowing: (oficioId: number) => boolean;
  getFollowPrefs: (oficioId: number) => FollowPrefs;
  isLoading: boolean;
}

const FollowContext = createContext<FollowContextType | undefined>(undefined);

export function FollowProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [followedIds, setFollowedIds] = useState<number[]>([]);
  const [followPrefs, setFollowPrefs] = useState<Record<number, FollowPrefs>>({});
  const [isLoading, setIsLoading] = useState(true);
  const followBusyRef = useRef(new Set<number>());
  const prefsBusyRef = useRef(new Set<number>());

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      setFollowedIds([]);
      setFollowPrefs({});
      setIsLoading(false);
      return;
    }

    // Fetch follows
    fetch("/api/follows")
      .then(async (res) => {
        if (res.status === 401) {
          window.location.href = loginWithCallback();
          throw new Error("unauthorized");
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus seguidos.");
        }
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setFollowedIds(data.map((f: any) => f.oficioId));
          const newPrefs: Record<number, FollowPrefs> = {};
          data.forEach((f: any) => {
             newPrefs[f.oficioId] = { notifyJobs: f.notifyJobs, notifyPosts: f.notifyPosts };
          });
          setFollowPrefs(newPrefs);
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.message === "unauthorized") return;
        console.error("Error loading follows:", err);
        toast.error(err instanceof Error && err.message ? err.message : "No se pudieron cargar tus seguidos.");
      })
      .finally(() => setIsLoading(false));
  }, [status, session]);

  const toggleFollow = async (oficioId: number): Promise<boolean> => {
    const isCurrentlyFollowing = followedIds.includes(oficioId);
    if (followBusyRef.current.has(oficioId)) return isCurrentlyFollowing;
    followBusyRef.current.add(oficioId);
    
    // If unfollowing, remove from prefs? Or keep?
    // Remove from followedIds
    setFollowedIds((prev) => 
      isCurrentlyFollowing 
        ? prev.filter((id) => id !== oficioId) 
        : [...prev, oficioId]
    );

    // If following, set default prefs?
    if (!isCurrentlyFollowing) {
        setFollowPrefs(prev => ({ ...prev, [oficioId]: { notifyJobs: false, notifyPosts: false } }));
    }

    try {
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oficioId }),
      });

      if (res.status === 401) {
        setFollowedIds((prev) =>
          isCurrentlyFollowing
            ? [...prev, oficioId]
            : prev.filter((id) => id !== oficioId)
        );
        window.location.href = loginWithCallback();
        return isCurrentlyFollowing;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFollowedIds((prev) => 
            isCurrentlyFollowing 
              ? [...prev, oficioId]
              : prev.filter((id) => id !== oficioId)
          );
        toast.error(
          typeof data.error === "string"
            ? data.error
            : "No se pudo actualizar el seguimiento."
        );
        return isCurrentlyFollowing;
      }

      const data = await res.json();
      return data.isFollowing;
    } catch (error) {
      console.error("Error toggling follow:", error);
      toast.error("No se pudo actualizar el seguimiento.");
      setFollowedIds((prev) => 
        isCurrentlyFollowing 
          ? [...prev, oficioId]
          : prev.filter((id) => id !== oficioId)
      );
      return isCurrentlyFollowing;
    } finally {
      followBusyRef.current.delete(oficioId);
    }
  };

  const updateFollowPrefs = async (oficioId: number, prefs: Partial<FollowPrefs>) => {
      if (prefsBusyRef.current.has(oficioId)) return;
      prefsBusyRef.current.add(oficioId);
      const previousPrefs = followPrefs[oficioId];
      const wasFollowing = followedIds.includes(oficioId);
      setFollowPrefs(prev => ({
          ...prev,
          [oficioId]: { ...prev[oficioId], ...prefs }
      }));
      if (!wasFollowing) {
        setFollowedIds(prev => [...prev, oficioId]);
      }

      try {
          const res = await fetch("/api/follows", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ oficioId, ...prefs })
          });
          
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            throw new Error("unauthorized");
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(typeof data.error === "string" ? data.error : "Failed to update prefs");
          }
      } catch (error) {
          if (error instanceof Error && error.message === "unauthorized") return;
          console.error(error);
          toast.error(error instanceof Error && error.message !== "Failed to update prefs" ? error.message : "No se pudieron guardar las alertas.");
          setFollowPrefs(prev => {
            if (previousPrefs) {
              return { ...prev, [oficioId]: previousPrefs };
            }
            const next = { ...prev };
            delete next[oficioId];
            return next;
          });
          if (!wasFollowing) {
            setFollowedIds(prev => prev.filter((id) => id !== oficioId));
          }
      } finally {
          prefsBusyRef.current.delete(oficioId);
      }
  };

  const isFollowing = (oficioId: number) => followedIds.includes(oficioId);
  const getFollowPrefs = (oficioId: number) => followPrefs[oficioId] || { notifyJobs: false, notifyPosts: false };

  return (
    <FollowContext.Provider value={{ followedIds, followPrefs, toggleFollow, updateFollowPrefs, isFollowing, getFollowPrefs, isLoading }}>
      {children}
    </FollowContext.Provider>
  );
}

export function useFollows() {
  const context = useContext(FollowContext);
  if (context === undefined) {
    throw new Error("useFollows must be used within a FollowProvider");
  }
  return context;
}

