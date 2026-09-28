"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface Message {
  id: number;
  content: string;
  senderId: number;
  createdAt: string;
}

interface ChatWindowProps {
  conversationId: number;
  otherUser: { name: string; image: string | null };
  currentUserId: number;
}

export function ChatWindow({ conversationId, otherUser, currentUserId }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Message[]>([]);
  const hasMoreOlderRef = useRef(false);
  const loadingOlderRef = useRef(false);
  const readyRef = useRef(false);
  const stickToBottomRef = useRef(true);
  const pendingScrollRestoreRef = useRef<number | null>(null);
  const fetchNewRef = useRef<() => Promise<void>>(async () => {});
  const onScrollRef = useRef<() => void>(() => {});
  const pollFailToastRef = useRef(false);
  const sendBusyRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const restoreFrom = pendingScrollRestoreRef.current;
    if (restoreFrom != null) {
      el.scrollTop = el.scrollHeight - restoreFrom;
      pendingScrollRestoreRef.current = null;
      return;
    }
    if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    let cancelled = false;
    readyRef.current = false;
    hasMoreOlderRef.current = false;
    stickToBottomRef.current = true;
    setLoadError(false);
    setMessages([]);

    const mergeIncoming = (incoming: Message[]) => {
      if (incoming.length === 0) return;
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const extra = incoming.filter((m) => !seen.has(m.id));
        return extra.length ? [...prev, ...extra] : prev;
      });
    };

    const loadInitial = async () => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}/messages?limit=50`);
        if (!res.ok) {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            return;
          }
          if (!cancelled) setLoadError(true);
          const data = await res.json().catch(() => ({}));
          toast.error(typeof data.error === "string" ? data.error : "No se pudieron cargar los mensajes.");
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        setLoadError(false);
        setMessages(data.messages || []);
        hasMoreOlderRef.current = Boolean(data.hasMore);
      } catch (error) {
        console.error("Error fetching messages", error);
        if (!cancelled) {
          setLoadError(true);
          toast.error("No se pudieron cargar los mensajes.");
        }
      } finally {
        if (!cancelled) {
          readyRef.current = true;
          setLoading(false);
        }
      }
    };

    const fetchNew = async () => {
      if (!readyRef.current || cancelled) return;
      const lastId = messagesRef.current.at(-1)?.id ?? 0;
      try {
        const res = await fetch(
          `/api/conversations/${conversationId}/messages?afterId=${lastId}`
        );
        if (!res.ok) {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            return;
          }
          if (!pollFailToastRef.current) {
            pollFailToastRef.current = true;
            toast.error("No se pudieron actualizar los mensajes.");
          }
          return;
        }
        pollFailToastRef.current = false;
        const data = await res.json();
        if (!cancelled) mergeIncoming(data.messages || []);
      } catch (error) {
        console.error("Error fetching new messages", error);
        if (!pollFailToastRef.current) {
          pollFailToastRef.current = true;
          toast.error("No se pudieron actualizar los mensajes.");
        }
      }
    };
    fetchNewRef.current = fetchNew;

    const fetchOlder = async () => {
      if (!readyRef.current || cancelled || loadingOlderRef.current || !hasMoreOlderRef.current) {
        return;
      }
      const firstId = messagesRef.current[0]?.id;
      if (firstId == null) return;
      const el = scrollRef.current;
      loadingOlderRef.current = true;
      setLoadingOlder(true);
      try {
        const res = await fetch(
          `/api/conversations/${conversationId}/messages?beforeId=${firstId}&limit=50`
        );
        if (!res.ok) {
          if (res.status === 401) {
            window.location.href = loginWithCallback();
            return;
          }
          const errBody = await res.json().catch(() => ({}));
          toast.error(typeof errBody.error === "string" ? errBody.error : "No se pudo cargar el historial.");
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        const older: Message[] = data.messages || [];
        hasMoreOlderRef.current = Boolean(data.hasMore);
        if (older.length && el) {
          pendingScrollRestoreRef.current = el.scrollHeight;
        }
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const extra = older.filter((m) => !seen.has(m.id));
          return extra.length ? [...extra, ...prev] : prev;
        });
      } catch (error) {
        console.error("Error fetching older messages", error);
        toast.error("No se pudo cargar el historial.");
      } finally {
        loadingOlderRef.current = false;
        if (!cancelled) setLoadingOlder(false);
      }
    };

    onScrollRef.current = () => {
      const el = scrollRef.current;
      if (!el) return;
      stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      if (el.scrollTop < 48) void fetchOlder();
    };

    let catchUp: ReturnType<typeof setInterval> | undefined;
    const stopCatchUp = () => {
      if (catchUp) {
        clearInterval(catchUp);
        catchUp = undefined;
      }
    };
    const startCatchUp = () => {
      stopCatchUp();
      catchUp = setInterval(() => {
        if (!document.hidden) void fetchNew();
      }, 30_000);
    };
    const onWake = () => {
      if (document.hidden) {
        stopCatchUp();
        return;
      }
      void fetchNew();
      startCatchUp();
    };

    setLoading(true);
    setMessages([]);
    setLoadingOlder(false);
    void loadInitial().then(() => {
      if (cancelled) return;
      const el = scrollRef.current;
      if (el && hasMoreOlderRef.current && el.scrollHeight <= el.clientHeight + 8) {
        void fetchOlder();
      }
      if (!document.hidden) startCatchUp();
    });

    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    window.addEventListener("pageshow", onWake);

    return () => {
      cancelled = true;
      readyRef.current = false;
      stopCatchUp();
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
      window.removeEventListener("pageshow", onWake);
    };
  }, [conversationId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || sendBusyRef.current || !newMessage.trim()) return;
    sendBusyRef.current = true;
    setSending(true);
    stickToBottomRef.current = true;
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: newMessage })
      });

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        const message = await res.json();
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        setNewMessage("");
        void fetchNewRef.current();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "No se pudo enviar el mensaje.");
      }
    } catch (error) {
      console.error("Error sending message", error);
      toast.error("No se pudo enviar el mensaje.");
    } finally {
      sendBusyRef.current = false;
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b flex items-center gap-3 bg-background/50 backdrop-blur-sm">
        <h3 className="font-bold text-lg">{otherUser.name}</h3>
      </div>

      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        ref={scrollRef}
        onScroll={() => onScrollRef.current()}
      >
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : loadError ? (
          <div className="text-center py-10 text-muted-foreground text-sm">
            No se pudieron cargar los mensajes.
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-sm">
            No hay mensajes aún. ¡Saluda! 👋
          </div>
        ) : (
          <>
            {loadingOlder && (
              <div className="flex justify-center py-2">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            )}
            {messages.map((msg) => {
              const isMe = msg.senderId === currentUserId;
              return (
                <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[75%] px-4 py-2 rounded-2xl text-sm",
                    isMe ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted rounded-bl-none"
                  )}>
                    {msg.content}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t bg-background flex gap-2 items-center">
        <Input 
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Escribe un mensaje..."
          className="rounded-full h-12 px-6 text-base shadow-sm border-muted-foreground/20 focus-visible:ring-primary/20"
        />
        <Button 
          type="submit" 
          size="icon" 
          className="rounded-full h-12 w-12 shrink-0 shadow-sm transition-all hover:scale-105 active:scale-95" 
          disabled={sending || !newMessage.trim()}
        >
          {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 ml-0.5" />}
        </Button>
      </form>
    </div>
  );
}
