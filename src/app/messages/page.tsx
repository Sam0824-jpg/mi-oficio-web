"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChatList, Conversation } from "@/components/ChatList";
import { ChatWindow } from "@/components/ChatWindow";
import { Loader2 } from "lucide-react";

export default function MessagesPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");
    
    if (!token || !userId) {
      router.push("/login");
      return;
    }
    setCurrentUserId(parseInt(userId));

    const fetchConversations = async () => {
      try {
        const res = await fetch("/api/conversations", {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setConversations(data);
          if (data.length > 0 && !selectedId) {
            // Optional: Auto-select first conversation
            // setSelectedId(data[0].id);
          }
        }
      } catch (error) {
        console.error("Error loading conversations", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [router]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const selectedConversation = conversations.find(c => c.id === selectedId);

  return (
    <div className="container mx-auto h-[calc(100vh-4rem)] max-w-6xl p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 h-full bg-background border rounded-2xl overflow-hidden shadow-sm">
        <div className={`${selectedId ? 'hidden md:block' : 'block'} h-full`}>
          <ChatList 
            conversations={conversations} 
            selectedId={selectedId} 
            onSelect={setSelectedId} 
          />
        </div>
        <div className={`col-span-2 ${!selectedId ? 'hidden md:block' : 'block'} h-full bg-muted/5`}>
          {selectedConversation && currentUserId ? (
            <ChatWindow 
              conversationId={selectedConversation.id}
              otherUser={selectedConversation.otherUser}
              currentUserId={currentUserId}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              Selecciona una conversación para comenzar
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
