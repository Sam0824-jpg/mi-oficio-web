import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { User, Calendar, Loader2 } from "lucide-react";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface Follower {
    id: number;
    name: string;
    image: string | null;
    email: string;
    followedAt: string;
}

interface FollowersListProps {
    oficioId: number;
    followerCount: number;
}

export function FollowersList({ oficioId, followerCount }: FollowersListProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [followers, setFollowers] = useState<Follower[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (isOpen) {
            setLoading(true);
            setError("");
            fetch(`/api/oficios/${oficioId}/followers`)
                .then(async (res) => {
                    if (res.status === 401) {
                        window.location.href = loginWithCallback();
                        throw new Error("unauthorized");
                    }
                    if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        throw new Error(typeof data.error === "string" ? data.error : "Error al cargar seguidores");
                    }
                    return res.json();
                })
                .then(data => {
                    if (Array.isArray(data)) {
                        setFollowers(data);
                    } else {
                        setError("No se pudo cargar la lista.");
                    }
                })
                .catch(err => {
                    if (err instanceof Error && err.message === "unauthorized") return;
                    console.error(err);
                    setError(err instanceof Error ? err.message : "No se pudo cargar la lista.");
                })
                .finally(() => setLoading(false));
        }
    }, [isOpen, oficioId]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-auto p-0 hover:bg-transparent text-muted-foreground hover:text-foreground shadow-none border-none transition-all">
                    <span className="text-xs">{followerCount} seguidores</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Seguidores del Negocio</DialogTitle>
                    <DialogDescription>Personas que se han suscrito a tus actualizaciones.</DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto min-h-[300px] pr-2 space-y-4 py-4">
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : error ? (
                        <div className="text-center text-red-500 py-8">{error}</div>
                    ) : followers.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8">
                            Aún no tienes seguidores.
                        </div>
                    ) : (
                        followers.map(follower => (
                            <div key={follower.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                                <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center shrink-0 overflow-hidden text-secondary-foreground">
                                    {follower.image ? (
                                        <img src={follower.image} alt={follower.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <User className="h-5 w-5" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm truncate">{follower.name}</h4>
                                    <p className="text-xs text-muted-foreground truncate">{follower.email}</p>
                                </div>
                                <div className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {new Date(follower.followedAt).toLocaleDateString()}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
