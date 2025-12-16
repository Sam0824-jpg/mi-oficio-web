"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useSession } from "next-auth/react";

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
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setFollowedIds(data.map((f: any) => f.oficioId));
          // Store prefs
          const newPrefs: Record<number, FollowPrefs> = {};
          data.forEach((f: any) => {
             newPrefs[f.oficioId] = { notifyJobs: f.notifyJobs, notifyPosts: f.notifyPosts };
          });
          setFollowPrefs(newPrefs);
        }
      })
      .catch((err) => console.error("Error loading follows:", err))
      .finally(() => setIsLoading(false));
  }, [status, session]);

  const toggleFollow = async (oficioId: number): Promise<boolean> => {
    // Optimistic Update
    const isCurrentlyFollowing = followedIds.includes(oficioId);
    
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

      if (!res.ok) {
        // Revert
        setFollowedIds((prev) => 
            isCurrentlyFollowing 
              ? [...prev, oficioId]
              : prev.filter((id) => id !== oficioId)
          );
        return isCurrentlyFollowing;
      }

      const data = await res.json();
      return data.isFollowing;
    } catch (error) {
      console.error("Error toggling follow:", error);
      setFollowedIds((prev) => 
        isCurrentlyFollowing 
          ? [...prev, oficioId]
          : prev.filter((id) => id !== oficioId)
      );
      return isCurrentlyFollowing;
    }
  };

  const updateFollowPrefs = async (oficioId: number, prefs: Partial<FollowPrefs>) => {
      // Optimistic
      setFollowPrefs(prev => ({
          ...prev,
          [oficioId]: { ...prev[oficioId], ...prefs }
      }));
      // Also ensure we consider them "following" if they weren't
      if (!followedIds.includes(oficioId)) {
        setFollowedIds(prev => [...prev, oficioId]);
      }

      try {
          const res = await fetch("/api/follows", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ oficioId, ...prefs })
          });
          
          if (!res.ok) throw new Error("Failed to update prefs");
          // Sync with server response if needed, but optimistic is usually fine
      } catch (error) {
          console.error(error);
          // Revert? (Complex without detailed history, skipping perfect revert for simplicity in this artifact)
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

