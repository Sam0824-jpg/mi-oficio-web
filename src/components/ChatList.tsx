import { cn } from "@/lib/utils";
import { User, Briefcase } from "lucide-react";
import { LoadMoreButton } from "@/components/LoadMoreButton";
import { Button } from "@/components/ui/button";

export interface Conversation {
  id: number;
  otherUser: {
    name: string;
    image: string | null;
    role: string;
  };
  lastMessage?: {
    content: string;
    createdAt: string;
  };
}

interface ChatListProps {
  conversations: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  error?: boolean;
  onRetry?: () => void;
}

export function ChatList({ conversations, selectedId, onSelect, hasMore, loadingMore, onLoadMore, error, onRetry }: ChatListProps) {
  return (
    <div className="flex flex-col h-full border-r bg-muted/10">
      <div className="p-4 border-b bg-background/50 backdrop-blur-sm">
        <h2 className="font-semibold text-lg">Mensajes</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {error ? (
            <div className="text-center py-8 text-muted-foreground text-sm space-y-3">
                <p>No se pudieron cargar tus mensajes.</p>
                {onRetry && (
                  <Button variant="outline" size="sm" onClick={onRetry}>
                    Reintentar
                  </Button>
                )}
            </div>
        ) : conversations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
                No tienes conversaciones activas.
            </div>
        ) : (
            conversations.map((chat) => {
                if (!chat.otherUser) return null;
                return (
                <button
                    key={chat.id}
                    onClick={() => onSelect(chat.id)}
                    className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all hover:bg-muted",
                    selectedId === chat.id ? "bg-primary/10 border border-primary/20" : "border border-transparent"
                    )}
                >
                    <div className="relative h-12 w-12 rounded-full overflow-hidden bg-secondary flex items-center justify-center shrink-0 border">
                    {chat.otherUser.image ? (
                        <img src={chat.otherUser.image} alt={chat.otherUser.name} className="h-full w-full object-cover" />
                    ) : (
                        chat.otherUser.role === 'OWNER' ? <Briefcase className="h-6 w-6 text-muted-foreground" /> : <User className="h-6 w-6 text-muted-foreground" />
                    )}
                    </div>
                    <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                        <span className="font-medium truncate">{chat.otherUser.name}</span>
                        {chat.lastMessage && (
                            <span className="text-[10px] text-muted-foreground shrink-0">
                                {new Date(chat.lastMessage.createdAt).toLocaleDateString()}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                        {chat.lastMessage ? chat.lastMessage.content : "Inicia la conversación"}
                    </p>
                    </div>
                </button>
                );
            })
        )}
        {onLoadMore && (
          <LoadMoreButton hasMore={Boolean(hasMore)} loading={Boolean(loadingMore)} onClick={onLoadMore} />
        )}
      </div>
    </div>
  );
}
