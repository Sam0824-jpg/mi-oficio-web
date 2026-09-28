"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface LikeButtonProps {
    id: number | string;
    type?: 'post' | 'item';
    initialIsSaved: boolean;
    className?: string;
}

export function PostLikeButton({ id, type = 'post', initialIsSaved, className }: LikeButtonProps) {
    const { status } = useSession();
    const router = useRouter();
    const [isSaved, setIsSaved] = useState(initialIsSaved);
    const [isLoading, setIsLoading] = useState(false);
    const busyRef = useRef(false);

    useEffect(() => {
        setIsSaved(initialIsSaved);
    }, [initialIsSaved]);

    const toggleSave = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (status === "unauthenticated") {
            router.push(loginWithCallback());
            return;
        }

        if (isLoading || busyRef.current) return;

        const previous = isSaved;
        busyRef.current = true;
        setIsSaved(!isSaved);
        setIsLoading(true);

        try {
            const endpoint = type === 'post' ? "/api/posts/save" : "/api/mercado/items/save";
            const bodyKey = type === 'post' ? "postId" : "itemId";

            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ [bodyKey]: id }),
            });

            if (!res.ok) {
                setIsSaved(previous);
                if (res.status === 401) {
                    router.push(loginWithCallback());
                    return;
                }
                const data = await res.json().catch(() => ({}));
                toast.error(typeof data.error === "string" ? data.error : "No se pudo guardar.");
            }
        } catch (error) {
            console.error(error);
            setIsSaved(previous);
            toast.error("No se pudo guardar.");
        } finally {
            busyRef.current = false;
            setIsLoading(false);
        }
    };

    return (
        <Button 
            size="icon" 
            variant="ghost" 
            className={cn(
                "rounded-full transition-all hover:bg-primary/10 hover:text-primary", 
                isSaved && "text-primary hover:text-primary",
                className
            )}
            onClick={toggleSave}
            disabled={isLoading}
        >
            <Bookmark className={cn("h-6 w-6 transition-all", isSaved && "fill-current scale-110")} />
            <span className="sr-only">{isSaved ? "Quitar de guardados" : "Guardar publicación"}</span>
        </Button>
    );
}
