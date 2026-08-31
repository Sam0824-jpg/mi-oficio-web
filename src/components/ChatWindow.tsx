"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Message[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    let cancelled = false;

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
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setMessages(data.messages || []);
      } catch (error) {
        console.error("Error fetching messages", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const pollNew = async () => {
      const lastId = messagesRef.current.at(-1)?.id ?? 0;
      try {
        const res = await fetch(
          `/api/conversations/${conversationId}/messages?afterId=${lastId}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) mergeIncoming(data.messages || []);
      } catch (error) {
        console.error("Error polling messages", error);
      }
    };

    setLoading(true);
    setMessages([]);
    void loadInitial();

    let interval: ReturnType<typeof setInterval> | undefined;
    const stopPolling = () => {
      if (interval) {
        clearInterval(interval);
        interval = undefined;
      }
    };
    const startPolling = () => {
      stopPolling();
      void pollNew();
      interval = setInterval(pollNew, 5000);
    };
    const onVisibility = () => {
      if (document.hidden) stopPolling();
      else startPolling();
    };

    if (!document.hidden) {
      interval = setInterval(pollNew, 5000);
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      stopPolling();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [conversationId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: newMessage })
      });

      if (res.ok) {
        const message = await res.json();
        setMessages((prev) => [...prev, message]);
        setNewMessage("");
      }
    } catch (error) {
      console.error("Error sending message", error);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b flex items-center gap-3 bg-background/50 backdrop-blur-sm">
        <h3 className="font-bold text-lg">{otherUser.name}</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-sm">
            No hay mensajes aún. ¡Saluda! 👋
          </div>
        ) : (
          messages.map((msg) => {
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
          })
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
