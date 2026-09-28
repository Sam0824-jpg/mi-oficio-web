"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { Conversation } from "@/components/ChatList";
import { readPagedItems } from "@/lib/paged-list";
import { loginWithCallback } from "@/lib/safe-callback-url";
import { toast } from "@/lib/toast";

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
  const [error, setError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const chatWithBusyRef = useRef(false);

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
        if (res.status === 401) {
          router.push(loginWithCallback());
          return;
        }
        if (res.ok) {
          setError(false);
          const page = readPagedItems<Conversation>(await res.json());
          setConversations(page.items);
          setNextCursor(page.nextCursor);
          setHasMore(page.hasMore);
          if (conversationIdParam) {
            const wanted = parseInt(conversationIdParam, 10);
            if (Number.isFinite(wanted)) setSelectedId(wanted);
          }
        } else {
          setError(true);
          const data = await res.json().catch(() => ({}));
          toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar tus mensajes.");
        }

        const targetUserId = chatWithParam ? parseInt(chatWithParam, 10) : NaN;
        if (Number.isFinite(targetUserId) && session?.user?.id && !chatWithBusyRef.current) {
          chatWithBusyRef.current = true;
          const created = await fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              targetUserId,
              oficioId: oficioId ? parseInt(oficioId, 10) : undefined,
            }),
          });
          if (created.status === 401) {
            router.push(loginWithCallback());
            return;
          }
          if (created.ok) {
            const conv = await created.json();
            if (conv?.id) {
              setSelectedId(conv.id);
              const next = new URLSearchParams(searchParams.toString());
              next.delete("chatWith");
              next.set("conversationId", String(conv.id));
              router.replace(`/messages?${next.toString()}`);
            }
          } else {
            chatWithBusyRef.current = false;
            const data = await created.json().catch(() => ({}));
            toast.error(
              typeof data.error === "string"
                ? data.error
                : "No se pudo iniciar la conversación."
            );
          }
        }
      } catch (error) {
        console.error("Error loading conversations", error);
        setError(true);
        toast.error("No se pudieron cargar tus mensajes.");
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [status, router, oficioId, conversationIdParam, chatWithParam, session?.user?.id, searchParams, reloadToken]);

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
      if (res.status === 401) {
        router.push(loginWithCallback());
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar más conversaciones.");
        return;
      }
      const page = readPagedItems<Conversation>(await res.json());
      setConversations((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...page.items.filter((c) => !seen.has(c.id))];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Error loading more conversations", error);
      toast.error("No se pudieron cargar más conversaciones.");
    } finally {
      setLoadingMore(false);
    }
  };

  const selectedConversation = conversations.find((c) => c.id === selectedId);
  const currentUserId = session?.user?.id ? parseInt(String(session.user.id), 10) : null;

  return {
    conversations,
    error,
    reload: () => {
      setLoading(true);
      setReloadToken((n) => n + 1);
    },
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
