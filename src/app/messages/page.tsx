"use client";

import { Suspense } from "react";
import { ChatList } from "@/components/ChatList";
import { ChatWindow } from "@/components/ChatWindow";
import { MessagesEmptyPane, MessagesLoading } from "@/components/messages/MessagesChrome";
import { useMessages } from "@/hooks/useMessages";

function MessagesContent() {
  const {
    conversations,
    selectedId,
    setSelectedId,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    selectedConversation,
    currentUserId,
    error,
    reload,
  } = useMessages();

  if (loading) {
    return <MessagesLoading />;
  }

  return (
    <div className="container mx-auto h-[calc(100vh-4rem)] max-w-6xl p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 h-full bg-background border rounded-2xl overflow-hidden shadow-sm">
        <div className={`${selectedId ? "hidden md:block" : "block"} h-full`}>
          <ChatList
            conversations={conversations}
            selectedId={selectedId}
            onSelect={setSelectedId}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onLoadMore={loadMore}
            error={error}
            onRetry={reload}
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
            <MessagesEmptyPane />
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<MessagesLoading />}>
      <MessagesContent />
    </Suspense>
  );
}
