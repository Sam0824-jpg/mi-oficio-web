"use client";

import { Suspense } from "react";
import { ChatList } from "@/components/ChatList";
import { ChatWindow } from "@/components/ChatWindow";
import { Loader2 } from "lucide-react";
import { useMessages } from "@/hooks/useMessages";

function MessagesContent() {
  const {
    conversations,
    selectedId,
    setSelectedId,
    loading,
    selectedConversation,
    currentUserId,
  } = useMessages();

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto h-[calc(100vh-4rem)] max-w-6xl p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 h-full bg-background border rounded-2xl overflow-hidden shadow-sm">
        <div className={`${selectedId ? "hidden md:block" : "block"} h-full`}>
          <ChatList
            conversations={conversations}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>
        <div className={`col-span-2 ${!selectedId ? "hidden md:block" : "block"} h-full bg-muted/5`}>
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

export default function MessagesPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    }>
      <MessagesContent />
    </Suspense>
  );
}
