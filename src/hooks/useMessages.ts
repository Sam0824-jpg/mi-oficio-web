"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { Conversation } from "@/components/ChatList";
import { readPagedItems } from "@/lib/paged-list";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function useMessages() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oficioId = searchParams.get("oficioId");
  const conversationIdParam = searchParams.get("conversationId");
  const chatWithParam = searchParams.get("chatWith");
  const { data: session, status } = useSession();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push(loginWithCallback());
      return;
    }

    const fetchConversations = async () => {
      try {
        const params = new URLSearchParams({ limit: "30" });
        if (oficioId) params.set("oficioId", oficioId);
        const res = await fetch(`/api/conversations?${params}`);
        if (res.ok) {
          const page = readPagedItems<Conversation>(await res.json());
          setConversations(page.items);
          setNextCursor(page.nextCursor);
          setHasMore(page.hasMore);
          if (conversationIdParam) {
            const wanted = parseInt(conversationIdParam, 10);
            if (Number.isFinite(wanted)) setSelectedId(wanted);
          }
        }

        const targetUserId = chatWithParam ? parseInt(chatWithParam, 10) : NaN;
        if (Number.isFinite(targetUserId) && session?.user?.id) {
          const created = await fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              targetUserId,
              oficioId: oficioId ? parseInt(oficioId, 10) : undefined,
            }),
          });
          if (created.ok) {
            const conv = await created.json();
            if (conv?.id) {
              setSelectedId(conv.id);
              const next = new URLSearchParams(searchParams.toString());
              next.delete("chatWith");
              next.set("conversationId", String(conv.id));
              router.replace(`/messages?${next.toString()}`);
            }
          }
        }
      } catch (error) {
        console.error("Error loading conversations", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [status, router, oficioId, conversationIdParam, chatWithParam, session?.user?.id, searchParams]);

  const loadMore = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: "30",
        cursor: nextCursor,
      });
      if (oficioId) params.set("oficioId", oficioId);
      const res = await fetch(`/api/conversations?${params}`);
      if (!res.ok) return;
      const page = readPagedItems<Conversation>(await res.json());
      setConversations((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...page.items.filter((c) => !seen.has(c.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Error loading more conversations", error);
    } finally {
      setLoadingMore(false);
    }
  };

  const selectedConversation = conversations.find((c) => c.id === selectedId);
  const currentUserId = session?.user?.id ? parseInt(String(session.user.id), 10) : null;

  return {
    conversations,
    selectedId,
    setSelectedId,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    selectedConversation,
    currentUserId,
  };
}
