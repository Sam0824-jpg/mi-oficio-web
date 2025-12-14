"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useSession } from "next-auth/react";

interface FollowContextType {
  followedIds: number[];
  toggleFollow: (oficioId: number) => Promise<boolean>;
  isFollowing: (oficioId: number) => boolean;
  isLoading: boolean;
}

const FollowContext = createContext<FollowContextType | undefined>(undefined);

export function FollowProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [followedIds, setFollowedIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      setFollowedIds([]);
      setIsLoading(false);
      return;
    }

    // Fetch follows
    fetch("/api/follows")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setFollowedIds(data.map((f: any) => f.oficioId));
        }
      })
      .catch((err) => console.error("Error loading follows:", err))
      .finally(() => setIsLoading(false));
  }, [status, session]);

  const toggleFollow = async (oficioId: number): Promise<boolean> => {
    // Optimistic Update
    const isCurrentlyFollowing = followedIds.includes(oficioId);
    setFollowedIds((prev) => 
      isCurrentlyFollowing 
        ? prev.filter((id) => id !== oficioId) 
        : [...prev, oficioId]
    );

    try {
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oficioId }),
      });

      if (!res.ok) {
        // Revert on error
        setFollowedIds((prev) => 
            isCurrentlyFollowing 
              ? [...prev, oficioId]
              : prev.filter((id) => id !== oficioId)
          );
        return isCurrentlyFollowing; // Return original state
      }

      const data = await res.json();
      return data.isFollowing;
    } catch (error) {
      console.error("Error toggling follow:", error);
      // Revert on error
      setFollowedIds((prev) => 
        isCurrentlyFollowing 
          ? [...prev, oficioId]
          : prev.filter((id) => id !== oficioId)
      );
      return isCurrentlyFollowing;
    }
  };

  const isFollowing = (oficioId: number) => followedIds.includes(oficioId);

  return (
    <FollowContext.Provider value={{ followedIds, toggleFollow, isFollowing, isLoading }}>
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
