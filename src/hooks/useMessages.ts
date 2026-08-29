"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { Conversation } from "@/components/ChatList";

export function useMessages() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oficioId = searchParams.get("oficioId");
  const { data: session, status } = useSession();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    const fetchConversations = async () => {
      try {
        const query = oficioId ? `?oficioId=${oficioId}` : "";
        const res = await fetch(`/api/conversations${query}`);
        if (res.ok) {
          const data = await res.json();
          setConversations(data);
        }
      } catch (error) {
        console.error("Error loading conversations", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [status, router, oficioId]);

  const selectedConversation = conversations.find((c) => c.id === selectedId);
  const currentUserId = session?.user?.id ? parseInt(String(session.user.id), 10) : null;

  return {
    conversations,
    selectedId,
    setSelectedId,
    loading,
    selectedConversation,
    currentUserId,
  };
}
